// Sosyal sigorta kesintileri (çalışan payı), yıl bazlı parametrelerle.
// Values per year: ./parameters.ts (BBG, Beitragssätze, PV surcharge/discounts).

import { getSalaryParams, type SalaryYear } from './parameters';

export interface SocialInsuranceParams {
  grossMonthly: number;
  /** Allgemeiner KV-Beitragssatz in % (gesamt). */
  kvBase: number;
  /** Kassenindividueller Zusatzbeitrag in % (gesamt). */
  kvZusatz: number;
  hasChildren: boolean;
  state: string;
  age23Plus: boolean;
  childrenUnder25Count: number;
  year?: SalaryYear;
}

export interface SocialInsuranceResult {
  kv: number;
  pv: number;
  rv: number;
  av: number;
  total: number;
  pvEmployeeRate: number;
  pvTotalRate: number;
  childlessSurchargeApplied: boolean;
  pvReductionChildrenCount: number;
}

function roundCent(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function safeNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Percent to decimal without float noise (2.9 -> 0.029). */
function pct(value: number): number {
  return Math.round(value * 10000) / 1000000;
}

/** PV employee and total rate (decimal) for the given situation and year. */
export function pvRates(params: {
  year?: SalaryYear;
  state: string;
  age23Plus: boolean;
  hasChildren: boolean;
  childrenUnder25Count: number;
}): { employee: number; total: number; childlessSurchargeApplied: boolean; reductionChildren: number } {
  const s = getSalaryParams(params.year).social;
  const childlessSurchargeApplied = Boolean(params.age23Plus) && !params.hasChildren;
  const under25 = Math.max(0, Math.floor(safeNumber(params.childrenUnder25Count, 0)));
  const reductionChildren = !childlessSurchargeApplied && under25 >= 2 ? Math.min(under25, 5) - 1 : 0;

  // Sachsen: Arbeitgeber trägt nur 1,3 %, der Arbeitnehmer den Rest des Grundsatzes.
  const employerShare = params.state === 'SN' ? s.pvEmployerShareSaxony : s.pvRate / 2;
  let employeePct = s.pvRate - employerShare;
  let totalPct = s.pvRate;

  if (childlessSurchargeApplied) {
    employeePct += s.pvChildlessSurcharge;
    totalPct += s.pvChildlessSurcharge;
  }
  employeePct -= reductionChildren * s.pvChildReduction;
  totalPct -= reductionChildren * s.pvChildReduction;

  return {
    employee: Math.max(0, pct(employeePct)),
    total: Math.max(0, pct(totalPct)),
    childlessSurchargeApplied,
    reductionChildren,
  };
}

// Main social insurance calculation (monthly employee share).
export function calcSocialInsurance(params: SocialInsuranceParams): SocialInsuranceResult {
  const { grossMonthly, kvBase, kvZusatz, year } = params;
  const s = getSalaryParams(year).social;
  const gross = Math.max(0, safeNumber(grossMonthly, 0));

  const kvEmployeeRate = pct((Math.max(0, safeNumber(kvBase)) + Math.max(0, safeNumber(kvZusatz))) / 2);
  const pv = pvRates(params);

  const kvPvBase = Math.min(gross, s.bbgKvPvMonthly);
  const rvAvBase = Math.min(gross, s.bbgRvAvMonthly);

  const kv = roundCent(kvPvBase * kvEmployeeRate);
  const pvAmount = roundCent(kvPvBase * pv.employee);
  const rv = roundCent(rvAvBase * pct(s.rvRate / 2));
  const av = roundCent(rvAvBase * pct(s.avRate / 2));

  return {
    kv,
    pv: pvAmount,
    rv,
    av,
    total: roundCent(kv + pvAmount + rv + av),
    pvEmployeeRate: pv.employee,
    pvTotalRate: pv.total,
    childlessSurchargeApplied: pv.childlessSurchargeApplied,
    pvReductionChildrenCount: pv.reductionChildren,
  };
}

/**
 * Arbeitgeberzuschuss zur privaten KV/PV (§ 257 SGB V, § 61 SGB XI): half of the premium,
 * at most what the employer would pay for a statutory insured employee at the BBG
 * (KV: half of the general rate plus half of the average Zusatzbeitrag; PV: employer share).
 */
export function calcPrivateInsuranceSubsidy(params: {
  pkvPremium: number;
  ppvPremium: number;
  state: string;
  year?: SalaryYear;
}): { kv: number; pv: number; total: number } {
  const s = getSalaryParams(params.year).social;
  const kvMax = roundCent(s.bbgKvPvMonthly * pct((s.kvGeneralRate + s.kvAverageZusatz) / 2));
  const pvEmployerPct = params.state === 'SN' ? s.pvEmployerShareSaxony : s.pvRate / 2;
  const pvMax = roundCent(s.bbgKvPvMonthly * pct(pvEmployerPct));

  const kv = Math.min(roundCent(Math.max(0, safeNumber(params.pkvPremium)) / 2), kvMax);
  const pv = Math.min(roundCent(Math.max(0, safeNumber(params.ppvPremium)) / 2), pvMax);
  return { kv, pv, total: roundCent(kv + pv) };
}
