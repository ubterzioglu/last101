import { describe, expect, it } from 'vitest';

import { calculateSalary } from '@/lib/salary/calculator';
import { calcLohnsteuerPap, tarifEinkommensteuer, type PapInput } from '@/lib/salary/lohnsteuer-pap';
import { PAP_2026, SALARY_PARAMS, getDefaultSalaryYear, type SalaryYear } from '@/lib/salary/parameters';
import { calcPrivateInsuranceSubsidy, calcSocialInsurance } from '@/lib/salary/social-insurance';
import { calcChurchTax, calcTax, type TaxParams } from '@/lib/salary/tax-calculator';
import type { SalaryInput } from '@/lib/salary/types';

/*
 * Golden values for the Lohnsteuer.
 *
 * Reference: BMF Lohn- und Einkommensteuerrechner, external test interface
 * (https://www.bmf-steuerrechner.de/interface/2026Version1.xhtml, code LSt2026ext,
 * "Die Berechnung ist nach dem PAP 2026 erfolgt"), queried 2026-12-30. The interface
 * is published by the BMF exactly for checking own implementations. Values are in
 * cent, as returned (LSTLZZ, SOLZLZZ, BK).
 *
 * Tolerance: lib/salary/lohnsteuer-pap.ts reproduces the PAP rounding with integer
 * arithmetic, so the PAP cases must match to the cent (tolerance 0). Only the
 * comparison "12 x monthly withholding" against the yearly table value allows a
 * difference of up to 1 EUR per year, because the PAP rounds each Lohnzahlungszeitraum
 * down to full cents.
 *
 * 2027: there is no PAP 2027 yet (Einkommensteuerreformgesetz 2027 not promulgated).
 * BMF letter of 04.12.2026 (IV C 5 - S 2361/00025/017/034): from January 2027 employers
 * keep calculating with the PAP 2026 until further notice. The 2027 dataset therefore
 * has to produce the same Lohnsteuer as these PAP 2026 references (and is flagged
 * provisional), while social insurance uses the 2027 values.
 */

const BASE: PapInput = {
  lzz: 1,
  re4Cents: 0,
  stkl: 1,
  zkf: 0,
  kvz: 2.9,
  pkv: 0,
  pkpvCents: 0,
  pkpvagzCents: 0,
  pvs: 0,
  pvz: 1,
  pva: 0,
  r: 0,
};

interface GoldenCase {
  name: string;
  input: Partial<PapInput>;
  lst: number;
  solz: number;
  bk?: number;
}

const BMF_PAP_2026_CASES: GoldenCase[] = [
  // Jahreslohn (LZZ = 1), Steuerklasse I, kinderlos ab 23 (PVZ = 1), Zusatzbeitrag 2,9 %
  { name: 'I, 30.000 €/Jahr', input: { re4Cents: 3_000_000 }, lst: 224_800, solz: 0 },
  { name: 'I, 50.000 €/Jahr, Kirche', input: { re4Cents: 5_000_000, r: 1 }, lst: 678_800, solz: 0, bk: 678_800 },
  { name: 'I, 80.000 €/Jahr (über BBG KV)', input: { re4Cents: 8_000_000 }, lst: 1_569_400, solz: 0 },
  { name: 'I, 80.000 €/Jahr, Kirche', input: { re4Cents: 8_000_000, r: 1 }, lst: 1_569_400, solz: 0, bk: 1_569_400 },
  { name: 'I, 120.000 €/Jahr (über BBG RV), Soli-Milderungszone', input: { re4Cents: 12_000_000, r: 1 }, lst: 3_159_300, solz: 133_791, bk: 3_159_300 },
  { name: 'I, 300.000 €/Jahr (45-%-Zone)', input: { re4Cents: 30_000_000 }, lst: 10_731_000, solz: 590_205 },
  { name: 'I, 15.000 €/Jahr ohne PV-Zuschlag', input: { re4Cents: 1_500_000, pvz: 0 }, lst: 0, solz: 0 },
  { name: 'I, 50.000 €/Jahr, 2 Kinder (PVA 1, ZKF 2), Kirche', input: { re4Cents: 5_000_000, pvz: 0, pva: 1, zkf: 2, r: 1 }, lst: 692_100, solz: 0, bk: 146_500 },
  { name: 'I, 50.000 €/Jahr, Sachsen', input: { re4Cents: 5_000_000, pvs: 1 }, lst: 671_000, solz: 0 },
  { name: 'I, 90.000 €/Jahr, PKV 600 €/Monat, AG-Zuschuss 300 €', input: { re4Cents: 9_000_000, kvz: 0, pvz: 0, pkv: 1, pkpvCents: 60_000, pkpvagzCents: 30_000 }, lst: 2_110_500, solz: 8_984 },
  { name: 'II, 40.000 €/Jahr, 1 Kind', input: { re4Cents: 4_000_000, stkl: 2, pvz: 0, zkf: 1 }, lst: 329_300, solz: 0 },
  { name: 'III, 60.000 €/Jahr, 1 Kind, Kirche', input: { re4Cents: 6_000_000, stkl: 3, pvz: 0, zkf: 1, r: 1 }, lst: 491_600, solz: 0, bk: 246_600 },
  { name: 'III, 60.000 €/Jahr, kinderlos', input: { re4Cents: 6_000_000, stkl: 3 }, lst: 482_200, solz: 0 },
  { name: 'III, 250.000 €/Jahr, Kirche', input: { re4Cents: 25_000_000, stkl: 3, r: 1 }, lst: 7_505_600, solz: 408_836, bk: 7_505_600 },
  { name: 'IV, 50.000 €/Jahr', input: { re4Cents: 5_000_000, stkl: 4 }, lst: 678_800, solz: 0 },
  { name: 'V, 30.000 €/Jahr', input: { re4Cents: 3_000_000, stkl: 5 }, lst: 558_800, solz: 0 },
  { name: 'V, 100.000 €/Jahr, Kirche', input: { re4Cents: 10_000_000, stkl: 5, r: 1 }, lst: 3_015_700, solz: 116_703, bk: 3_015_700 },
  { name: 'VI, 20.000 €/Jahr', input: { re4Cents: 2_000_000, stkl: 6 }, lst: 276_600, solz: 0 },
  // Monatslohn (LZZ = 2)
  { name: 'I, 2.500 €/Monat', input: { lzz: 2, re4Cents: 250_000 }, lst: 18_733, solz: 0 },
  { name: 'I, 4.000 €/Monat, Kirche', input: { lzz: 2, re4Cents: 400_000, r: 1 }, lst: 52_450, solz: 0, bk: 52_450 },
  { name: 'I, 4.166,67 €/Monat, ZB 2,5 %, ohne PV-Zuschlag', input: { lzz: 2, re4Cents: 416_667, kvz: 2.5, pvz: 0 }, lst: 57_608, solz: 0 },
  { name: 'I, 5.000 €/Monat', input: { lzz: 2, re4Cents: 500_000 }, lst: 78_241, solz: 0 },
  { name: 'I, 5.000 €/Monat, Kirche', input: { lzz: 2, re4Cents: 500_000, r: 1 }, lst: 78_241, solz: 0, bk: 78_241 },
  { name: 'I, 5.000 €/Monat, Sachsen', input: { lzz: 2, re4Cents: 500_000, pvs: 1 }, lst: 77_391, solz: 0 },
  { name: 'I, 6.666,67 €/Monat, Kirche', input: { lzz: 2, re4Cents: 666_667, r: 1 }, lst: 130_783, solz: 0, bk: 130_783 },
  { name: 'I, 9.000 €/Monat, PKV 700 €, AG-Zuschuss 350 €', input: { lzz: 2, re4Cents: 900_000, kvz: 0, pvz: 0, pkv: 1, pkpvCents: 70_000, pkpvagzCents: 35_000 }, lst: 233_058, solz: 7_553 },
  { name: 'I, 12.000 €/Monat, Kirche', input: { lzz: 2, re4Cents: 1_200_000, r: 1 }, lst: 347_275, solz: 19_100, bk: 347_275 },
  { name: 'I, 1.400 €/Monat', input: { lzz: 2, re4Cents: 140_000, pvz: 0 }, lst: 0, solz: 0 },
  { name: 'II, 3.000 €/Monat, 1 Kind', input: { lzz: 2, re4Cents: 300_000, stkl: 2, pvz: 0, zkf: 1 }, lst: 20_341, solz: 0 },
  { name: 'III, 7.000 €/Monat, ZB 2,5 %, 3 Kinder (PVA 2, ZKF 3), Kirche', input: { lzz: 2, re4Cents: 700_000, stkl: 3, kvz: 2.5, pvz: 0, pva: 2, zkf: 3, r: 1 }, lst: 90_183, solz: 0, bk: 24_100 },
  { name: 'III, 10.000 €/Monat, 2 Kinder (PVA 1, ZKF 2), Kirche', input: { lzz: 2, re4Cents: 1_000_000, stkl: 3, pvz: 0, pva: 1, zkf: 2, r: 1 }, lst: 182_650, solz: 0, bk: 127_633 },
  { name: 'IV, 5.000 €/Monat, 1 Kind (ZKF 1), Kirche', input: { lzz: 2, re4Cents: 500_000, stkl: 4, pvz: 0, zkf: 1, r: 1 }, lst: 79_258, solz: 0, bk: 65_750 },
  { name: 'V, 4.000 €/Monat', input: { lzz: 2, re4Cents: 400_000, stkl: 5 }, lst: 94_491, solz: 0 },
  { name: 'VI, 2.000 €/Monat', input: { lzz: 2, re4Cents: 200_000, stkl: 6 }, lst: 34_233, solz: 0 },
];

describe('PAP 2026 port vs. BMF Lohnsteuerrechner (exact to the cent)', () => {
  for (const c of BMF_PAP_2026_CASES) {
    it(c.name, () => {
      const out = calcLohnsteuerPap({ ...BASE, ...c.input }, PAP_2026);
      expect(out.lstLzzCents).toBe(c.lst);
      expect(out.solzLzzCents).toBe(c.solz);
      expect(out.bkCents).toBe(c.bk ?? 0);
    });
  }

  it('12 x monthly withholding stays within 1 EUR/year of the yearly table value', () => {
    const pairs: [number, number][] = [
      [250_000, 3_000_000],
      [666_667, 8_000_000],
    ];
    for (const [monthly, yearly] of pairs) {
      const m = calcLohnsteuerPap({ ...BASE, lzz: 2, re4Cents: monthly }, PAP_2026).lstLzzCents * 12;
      const y = calcLohnsteuerPap({ ...BASE, lzz: 1, re4Cents: yearly }, PAP_2026).lstLzzCents;
      expect(Math.abs(m - y)).toBeLessThanOrEqual(100);
    }
  });
});

describe('§ 32a EStG tariff 2026 (UPTAB26)', () => {
  const t = PAP_2026.tariff;
  it('is zero up to the Grundfreibetrag of 12.348 €', () => {
    expect(tarifEinkommensteuer(12_348, t)).toBe(0);
    expect(tarifEinkommensteuer(12_349, t)).toBe(0);
    expect(tarifEinkommensteuer(12_400, t)).toBe(7);
  });
  it('matches the zone boundaries of the 2026 tariff', () => {
    // Zone 2 end 17.799 €, zone 3 end 69.878 €, zone 4 end 277.825 €.
    expect(tarifEinkommensteuer(17_799, t)).toBe(1_034);
    expect(tarifEinkommensteuer(69_878, t)).toBe(18_213);
    expect(tarifEinkommensteuer(69_879, t)).toBe(18_213);
    expect(tarifEinkommensteuer(277_825, t)).toBe(105_550);
    expect(tarifEinkommensteuer(300_000, t)).toBe(115_529);
  });
});

function taxParams(overrides: Partial<TaxParams>): TaxParams {
  return {
    grossMonthly: 5000,
    taxClass: '1',
    kvZusatz: 2.9,
    hasChildren: false,
    age23Plus: true,
    churchTaxEnabled: false,
    state: 'NW',
    childAllowance: 0,
    childrenUnder25Count: 0,
    insuranceType: 'gkv',
    ...overrides,
  };
}

describe('calcTax maps the calculator input to the PAP (2026 and 2027)', () => {
  const years: SalaryYear[] = [2026, 2027];
  for (const year of years) {
    it(`${year}: Steuerklasse I, 5.000 €/Monat, kinderlos`, () => {
      expect(calcTax(taxParams({ year }))).toEqual({ lohnsteuer: 782.41, soli: 0, kirchensteuerBase: null, source: 'pap' });
    });
    it(`${year}: Steuerklasse I, 12.000 €/Monat, Kirche`, () => {
      const r = calcTax(taxParams({ year, grossMonthly: 12_000, churchTaxEnabled: true }));
      expect(r.lohnsteuer).toBe(3472.75);
      expect(r.soli).toBe(191);
      expect(r.kirchensteuerBase).toBe(3472.75);
    });
    it(`${year}: Steuerklasse III, 10.000 €/Monat, 2 Kinder unter 25 (ZKF 2), Kirche`, () => {
      const r = calcTax(
        taxParams({ year, grossMonthly: 10_000, taxClass: '3', hasChildren: true, childrenUnder25Count: 2, childAllowance: 2, churchTaxEnabled: true })
      );
      expect(r.lohnsteuer).toBe(1826.5);
      expect(r.kirchensteuerBase).toBe(1276.33);
    });
    it(`${year}: Steuerklasse V und VI`, () => {
      expect(calcTax(taxParams({ year, grossMonthly: 4000, taxClass: '5' })).lohnsteuer).toBe(944.91);
      expect(calcTax(taxParams({ year, grossMonthly: 2000, taxClass: '6' })).lohnsteuer).toBe(342.33);
    });
    it(`${year}: Sachsen and private insurance`, () => {
      expect(calcTax(taxParams({ year, state: 'SN' })).lohnsteuer).toBe(773.91);
      const pkv = calcTax(
        taxParams({
          year,
          grossMonthly: 9000,
          hasChildren: true,
          insuranceType: 'pkv',
          pkvEmployeePremiumMonthly: 600,
          ppvEmployeePremiumMonthly: 100,
          pkvEmployerSubsidyMonthly: 350,
        })
      );
      expect(pkv.lohnsteuer).toBe(2330.58);
      expect(pkv.soli).toBe(75.53);
    });
  }

  it('2027 dataset is flagged provisional and reuses the PAP 2026 parameters', () => {
    expect(SALARY_PARAMS[2027].provisional).toBe(true);
    expect(SALARY_PARAMS[2027].provisionalNote).toMatch(/2027 gelir vergisi değerleri resmî olarak yayımlandığında güncellenecek/);
    expect(SALARY_PARAMS[2027].tax).toBe(PAP_2026);
    expect(SALARY_PARAMS[2026].provisional).toBe(false);
  });
});

describe('church tax', () => {
  it('uses 9 % (8 % in Bayern/Baden-Württemberg) of the PAP base, rounded down to cents', () => {
    expect(calcChurchTax({ base: 782.41, lohnsteuer: 782.41, state: 'NW', enabled: true })).toBe(70.41);
    expect(calcChurchTax({ base: 782.41, lohnsteuer: 782.41, state: 'BY', enabled: true })).toBe(62.59);
    expect(calcChurchTax({ base: 782.41, lohnsteuer: 782.41, state: 'BY', enabled: false })).toBe(0);
  });
});

/*
 * Social insurance golden values, derived by hand from the official values:
 * 2026: BBG KV/PV 5.812,50 €, BBG RV/AV 8.450 €; 2027: BBG KV/PV 6.375 €, BBG RV/AV 8.850 €
 * (SV-Rechengrößenverordnungen). KV 14,6 % + Ø-Zusatzbeitrag 2,9 % (employee 8,75 %),
 * RV 18,6 % (9,3 %), AV 2,6 % (1,3 %), PV 3,6 % (1,8 %; Sachsen 2,3 %), Kinderlosenzuschlag
 * 0,6 % (2026) / 0,9 % (2027), Abschlag 0,25 % je Kind ab dem 2. Kind unter 25.
 */
describe('social insurance per year', () => {
  const base = { kvBase: 14.6, kvZusatz: 2.9, hasChildren: false, state: 'NW', age23Plus: true, childrenUnder25Count: 0 };

  it('5.000 €/Monat, kinderlos: only the PV surcharge differs between 2026 and 2027', () => {
    expect(calcSocialInsurance({ ...base, grossMonthly: 5000, year: 2026 })).toMatchObject({ kv: 437.5, pv: 120, rv: 465, av: 65 });
    expect(calcSocialInsurance({ ...base, grossMonthly: 5000, year: 2027 })).toMatchObject({ kv: 437.5, pv: 135, rv: 465, av: 65 });
  });

  it('8.000 €/Monat: capped at the KV/PV BBG of the year', () => {
    expect(calcSocialInsurance({ ...base, grossMonthly: 8000, year: 2026 })).toMatchObject({ kv: 508.59, pv: 139.5, rv: 744, av: 104 });
    expect(calcSocialInsurance({ ...base, grossMonthly: 8000, year: 2027 })).toMatchObject({ kv: 557.81, pv: 172.13, rv: 744, av: 104 });
  });

  it('10.000 €/Monat: capped at the RV/AV BBG of the year', () => {
    expect(calcSocialInsurance({ ...base, grossMonthly: 10_000, year: 2026 })).toMatchObject({ rv: 785.85, av: 109.85 });
    expect(calcSocialInsurance({ ...base, grossMonthly: 10_000, year: 2027 })).toMatchObject({ rv: 823.05, av: 115.05 });
  });

  it('PV: Sachsen, children and age', () => {
    const y = 2027;
    expect(calcSocialInsurance({ ...base, grossMonthly: 4000, state: 'SN', hasChildren: true, childrenUnder25Count: 1, year: y }).pv).toBe(92);
    expect(calcSocialInsurance({ ...base, grossMonthly: 4000, state: 'SN', year: y }).pv).toBe(128);
    expect(calcSocialInsurance({ ...base, grossMonthly: 4000, hasChildren: true, childrenUnder25Count: 3, year: y }).pv).toBe(52);
    expect(calcSocialInsurance({ ...base, grossMonthly: 4000, hasChildren: true, childrenUnder25Count: 7, year: y }).pv).toBe(32);
    expect(calcSocialInsurance({ ...base, grossMonthly: 4000, age23Plus: false, year: y }).pv).toBe(72);
    const r = calcSocialInsurance({ ...base, grossMonthly: 4000, state: 'SN', year: y });
    expect(r.pvEmployeeRate).toBe(0.032);
    expect(r.pvTotalRate).toBe(0.045);
  });

  it('PKV employer subsidy is half the premium, capped at the GKV employer share at the BBG', () => {
    expect(calcPrivateInsuranceSubsidy({ pkvPremium: 600, ppvPremium: 100, state: 'NW', year: 2027 })).toEqual({ kv: 300, pv: 50, total: 350 });
    expect(calcPrivateInsuranceSubsidy({ pkvPremium: 1400, ppvPremium: 300, state: 'NW', year: 2027 })).toEqual({ kv: 557.81, pv: 114.75, total: 672.56 });
    expect(calcPrivateInsuranceSubsidy({ pkvPremium: 1400, ppvPremium: 300, state: 'SN', year: 2026 })).toEqual({ kv: 508.59, pv: 75.56, total: 584.15 });
  });
});

function salaryInput(overrides: Partial<SalaryInput>): SalaryInput {
  return {
    amount: 5000,
    period: 'monthly',
    type: 'gross',
    taxClass: '1',
    state: 'NRW',
    hasChildren: false,
    childrenCount: 0,
    childrenUnder25Count: 0,
    age23Plus: true,
    churchTax: false,
    childAllowance: 0,
    insuranceType: 'gkv',
    kvBase: 14.6,
    kvZusatz: 2.9,
    pkvPremium: 0,
    ppvPremium: 0,
    ...overrides,
  };
}

describe('calculateSalary end to end', () => {
  it('2026: 5.000 € brut, Steuerklasse I, kinderlos, NRW', () => {
    const r = calculateSalary(salaryInput({ year: 2026 }));
    expect(r.year).toBe(2026);
    expect(r.tax.lohnsteuer).toBe(782.41);
    expect(r.social).toEqual({ kv: 437.5, pv: 120, rv: 465, av: 65, total: 1087.5 });
    expect(r.deductionsMonthly).toBe(1869.91);
    expect(r.netMonthly).toBe(3130.09);
  });

  it('2027: same input, only the PV surcharge (0,9 %) changes the net', () => {
    const r = calculateSalary(salaryInput({ year: 2027 }));
    expect(r.year).toBe(2027);
    expect(r.tax.lohnsteuer).toBe(782.41);
    expect(r.social).toEqual({ kv: 437.5, pv: 135, rv: 465, av: 65, total: 1102.5 });
    expect(r.netMonthly).toBe(3115.09);
  });

  it('2027: church tax in NRW (9 %)', () => {
    const r = calculateSalary(salaryInput({ year: 2027, churchTax: true }));
    expect(r.kirchensteuer).toBe(70.41);
    expect(r.netMonthly).toBe(3044.68);
  });

  it('2027: yearly input above both BBGs (144.000 €), Steuerklasse I', () => {
    const r = calculateSalary(salaryInput({ year: 2027, amount: 144_000, period: 'yearly', churchTax: true }));
    expect(r.grossMonthly).toBe(12_000);
    expect(r.tax.lohnsteuer).toBe(3472.75);
    expect(r.tax.soli).toBe(191);
    expect(r.social).toEqual({ kv: 557.81, pv: 172.13, rv: 823.05, av: 115.05, total: 1668.04 });
  });

  it('2027: PKV nets out the employer subsidy', () => {
    const r = calculateSalary(salaryInput({ year: 2027, amount: 9000, hasChildren: true, insuranceType: 'pkv', pkvPremium: 600, ppvPremium: 100 }));
    expect(r.pkvEmployerSubsidy).toBe(350);
    expect(r.social.kv).toBe(300);
    expect(r.social.pv).toBe(50);
    expect(r.tax.lohnsteuer).toBe(2330.58);
    expect(r.tax.soli).toBe(75.53);
  });

  it('net to gross finds a gross that yields the target net (2027)', () => {
    // The PAP rounds the yearly zvE to whole euros, so the net is flat over small gross
    // ranges; the search may land a few cents next to 5.000 €.
    const r = calculateSalary(salaryInput({ year: 2027, type: 'net', amount: 3115.09 }));
    expect(Math.abs(r.grossMonthly - 5000)).toBeLessThan(0.5);
  });
});

describe('default calculation year', () => {
  it('follows the calendar year in Europe/Berlin, clamped to the available years', () => {
    expect(getDefaultSalaryYear(new Date('2026-12-30T12:00:00Z'))).toBe(2026);
    // 31.12.2026 23:30 UTC is already 1 January 2027 in Berlin.
    expect(getDefaultSalaryYear(new Date('2026-12-31T23:30:00Z'))).toBe(2027);
    expect(getDefaultSalaryYear(new Date('2025-06-01T12:00:00Z'))).toBe(2026);
    expect(getDefaultSalaryYear(new Date('2029-06-01T12:00:00Z'))).toBe(2027);
  });
});
