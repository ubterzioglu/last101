// Almanya Lohnsteuer hesaplaması (yıl bazlı parametrelerle BMF PAP).
//
// Monthly withholding (Lohnzahlungszeitraum Monat) is calculated with the port of
// the official BMF Programmablaufplan in ./lohnsteuer-pap.ts. The parameters per
// year (tariff, Soli-Freigrenze, Vorsorgepauschale values) live in ./parameters.ts.

import { calcLohnsteuerPap, type PapInput } from './lohnsteuer-pap';
import { getSalaryParams, type SalaryYear } from './parameters';

export interface TaxParams {
  /** Steuerpflichtiger Monatslohn in Euro (incl. geldwerter Vorteil). */
  grossMonthly: number;
  taxClass: string;
  /** Kassenindividueller Zusatzbeitrag in % (GKV). */
  kvZusatz: number;
  hasChildren: boolean;
  age23Plus: boolean;
  churchTaxEnabled: boolean;
  state: string;
  /** Zahl der Kinderfreibeträge (ZKF). */
  childAllowance: number;
  childrenUnder25Count: number;
  insuranceType: 'gkv' | 'pkv';
  /** Monatlicher PKV-Beitrag (Basisabsicherung, gesamt) in Euro. */
  pkvEmployeePremiumMonthly?: number;
  /** Monatlicher PPV-Beitrag (gesamt) in Euro. */
  ppvEmployeePremiumMonthly?: number;
  /** Monatlicher Arbeitgeberzuschuss zu PKV + PPV in Euro. */
  pkvEmployerSubsidyMonthly?: number;
  /** Berechnungsjahr (Standard: aktuelles Kalenderjahr in Berlin, auf verfügbare Jahre begrenzt). */
  year?: SalaryYear;
}

export interface TaxResult {
  lohnsteuer: number;
  soli: number;
  /** Bemessungsgrundlage der Kirchensteuer (Monat, Euro); null ohne Kirchensteuerpflicht. */
  kirchensteuerBase: number | null;
  source: 'pap' | 'legacy';
}

function safeNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function clampNonNegative(v: unknown): number {
  return Math.max(0, safeNumber(v, 0));
}

function toCents(euro: number): number {
  return Math.round(clampNonNegative(euro) * 100);
}

const TAX_CLASS_VALUES = [1, 2, 3, 4, 5, 6] as const;

function toTaxClass(value: string): PapInput['stkl'] {
  const n = Number(value);
  return (TAX_CLASS_VALUES as readonly number[]).includes(n) ? (n as PapInput['stkl']) : 1;
}

/** Number of PV discounts (2nd to 5th child under 25). */
export function pvDiscountCount(childrenUnder25Count: number): number {
  const under25 = Math.max(0, Math.floor(safeNumber(childrenUnder25Count, 0)));
  return under25 >= 2 ? Math.min(under25, 5) - 1 : 0;
}

/** Kinderlosenzuschlag: ab 23 Jahren ohne Kinder. */
export function hasChildlessSurcharge(params: { age23Plus: boolean; hasChildren: boolean }): boolean {
  return Boolean(params.age23Plus) && !params.hasChildren;
}

/** Maps the calculator input to the PAP input for a monthly payroll. */
export function toPapInput(params: TaxParams): PapInput {
  const stkl = toTaxClass(params.taxClass);
  const childless = hasChildlessSurcharge(params);
  const isPkv = params.insuranceType === 'pkv';

  return {
    lzz: 2,
    re4Cents: toCents(params.grossMonthly),
    stkl,
    // Kinderfreibeträge are only used in Steuerklassen I-IV.
    zkf: stkl <= 4 ? Math.max(0, Math.round(safeNumber(params.childAllowance) * 10) / 10) : 0,
    kvz: isPkv ? 0 : clampNonNegative(params.kvZusatz),
    pkv: isPkv ? 1 : 0,
    pkpvCents: isPkv ? toCents(safeNumber(params.pkvEmployeePremiumMonthly) + safeNumber(params.ppvEmployeePremiumMonthly)) : 0,
    pkpvagzCents: isPkv ? toCents(safeNumber(params.pkvEmployerSubsidyMonthly)) : 0,
    pvs: params.state === 'SN' ? 1 : 0,
    pvz: childless ? 1 : 0,
    pva: childless ? 0 : pvDiscountCount(params.childrenUnder25Count),
    r: params.churchTaxEnabled ? 1 : 0,
  };
}

/** Kirchensteuersatz: 8 % in Bayern und Baden-Württemberg, sonst 9 % (unverändert 2026/2027). */
export function churchTaxRate(state: string): number {
  return state === 'BY' || state === 'BW' ? 0.08 : 0.09;
}

// Calculate church tax (monthly, Euro). Rounded down to full cents like payroll software.
export function calcChurchTax(params: { base: number | null; lohnsteuer: number; state: string; enabled: boolean }): number {
  const { base, lohnsteuer, state, enabled } = params;
  if (!enabled) return 0;

  const basis = base !== null && Number.isFinite(base) && base >= 0 ? base : lohnsteuer;
  if (!basis || basis <= 0) return 0;

  return Math.floor(Math.round(basis * 100) * churchTaxRate(state)) / 100;
}

// Main tax calculation function (BMF PAP, monthly).
export function calcTax(params: TaxParams): TaxResult {
  const yearParams = getSalaryParams(params.year);
  const out = calcLohnsteuerPap(toPapInput(params), yearParams.tax);

  return {
    lohnsteuer: out.lstLzzCents / 100,
    soli: out.solzLzzCents / 100,
    kirchensteuerBase: params.churchTaxEnabled ? out.bkCents / 100 : null,
    source: 'pap',
  };
}

/** @deprecated Kept for callers of the old API; identical to {@link calcTax}. */
export const calcTaxLegacy = calcTax;
