// Port of the BMF Programmablaufplan (PAP) for the machine calculation of the
// Lohnsteuer, laufender Arbeitslohn only.
//
// Source: BMF XML pseudo code "Lohnsteuer2026.xml" (Stand 2025-10-23, ITZBund),
// https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml (checked 2026-12-30).
// The method names in the comments (MPARA, MZTABFB, UPEVP, MST5_6, UPTAB26, MSOLZ)
// refer to that file.
//
// Scope: Steuerklassen I-VI, Lohnzahlungszeitraum Jahr or Monat, Kinderfreibeträge,
// gesetzliche oder private Kranken-/Pflegeversicherung (incl. Sachsen and PV
// surcharge/discounts) and church tax base. Not covered: Versorgungsbezüge,
// Altersentlastungsbetrag, Freibeträge/Hinzurechnungen, Faktorverfahren, sonstige
// Bezüge. Those inputs are fixed to 0 (f = 1).
//
// All amounts are integer cents (or integer euros where the PAP rounds to euros),
// so the BigDecimal rounding of the PAP is reproduced exactly; the golden tests in
// tests/salary-golden.test.ts compare against the BMF Lohnsteuerrechner.

import type { IncomeTaxTariff, LohnsteuerPapParams } from './parameters';

export interface PapInput {
  /** Lohnzahlungszeitraum: 1 = Jahr, 2 = Monat. */
  lzz: 1 | 2;
  /** Steuerpflichtiger Arbeitslohn für den Lohnzahlungszeitraum in Cent. */
  re4Cents: number;
  stkl: 1 | 2 | 3 | 4 | 5 | 6;
  /** Zahl der Kinderfreibeträge (eine Dezimalstelle). */
  zkf: number;
  /** Kassenindividueller Zusatzbeitragssatz in Prozent (z. B. 2.9). */
  kvz: number;
  /** 1 = ausschließlich privat krankenversichert. */
  pkv: 0 | 1;
  /** Monatlicher Beitrag private Basis-KV/PV in Cent. */
  pkpvCents: number;
  /** Monatlicher Arbeitgeberzuschuss zur privaten KV/PV in Cent. */
  pkpvagzCents: number;
  /** 1 = Besonderheiten Sachsen in der PV. */
  pvs: 0 | 1;
  /** 1 = Kinderlosenzuschlag in der PV. */
  pvz: 0 | 1;
  /** Zahl der PV-Beitragsabschläge (0-4). */
  pva: number;
  /** 1 = Kirchensteuerpflicht (nur für BK). */
  r: 0 | 1;
}

export interface PapResult {
  /** Lohnsteuer für den Lohnzahlungszeitraum in Cent. */
  lstLzzCents: number;
  /** Solidaritätszuschlag für den Lohnzahlungszeitraum in Cent. */
  solzLzzCents: number;
  /** Bemessungsgrundlage Kirchenlohnsteuer in Cent (0 ohne Kirchensteuerpflicht). */
  bkCents: number;
}

const PPM = 1_000_000;

/** Rate (decimal) to integer parts per million, e.g. 0.093 -> 93000. */
function toPpm(rate: number): number {
  return Math.round(rate * PPM);
}

/** floor(cents * ppm / 1e6), i.e. BigDecimal multiply + setScale(2, ROUND_DOWN). */
function mulRateDown(cents: number, ppm: number): number {
  return Math.floor((cents * ppm) / PPM);
}

/** Value with up to 2 decimals as integer hundredths (914.51 -> 91451). */
function hundredths(value: number): bigint {
  return BigInt(Math.round(value * 100));
}

// BigInt() calls instead of literals: the TS target is below ES2020.
const MICRO = BigInt(1000000);
const HUNDRED = BigInt(100);

/** UPTAB26: tarifliche Einkommensteuer for X (whole euros), without the KZTAB factor. */
export function tarifEinkommensteuer(x: number, t: IncomeTaxTariff): number {
  if (x < t.gfb + 1) return 0;

  if (x < t.zone2End + 1) {
    // Y = (X - GFB) / 10000 with 6 decimals -> yMicro = (X - GFB) * 100 (exact).
    const y = BigInt((x - t.gfb) * 100);
    const num = (hundredths(t.zone2.a) * y + hundredths(t.zone2.b) * MICRO) * y;
    return Number(num / (HUNDRED * MICRO * MICRO));
  }

  if (x < t.zone3End + 1) {
    const y = BigInt((x - t.zone2End) * 100);
    const num =
      (hundredths(t.zone3.a) * y + hundredths(t.zone3.b) * MICRO) * y + hundredths(t.zone3.c) * MICRO * MICRO;
    return Number(num / (HUNDRED * MICRO * MICRO));
  }

  const zone = x < t.zone4End + 1 ? t.zone4 : t.zone5;
  const rate = Math.round(zone.rate * 100);
  const minus = Math.round(zone.minus * 100);
  return Math.floor((x * rate - minus) / 100);
}

/** floor(st + amount * pct / 100) for integer st/amount (PAP: setScale(0, ROUND_DOWN)). */
function addPercentDown(st: number, amount: number, pct: number): number {
  return Math.floor((st * 100 + amount * pct) / 100);
}

/** UP5_6 */
function up56(zx: number, t: IncomeTaxTariff): number {
  const st1 = tarifEinkommensteuer(Math.floor((zx * 125) / 100), t);
  const st2 = tarifEinkommensteuer(Math.floor((zx * 75) / 100), t);
  const diff = (st1 - st2) * 2;
  const mist = Math.floor((zx * 14) / 100);
  return mist > diff ? mist : diff;
}

/** MST5_6: Steuer für die Steuerklassen V und VI. */
function mst56(zzx: number, p: LohnsteuerPapParams): number {
  const { w1, w2, w3 } = p.stkl5;
  const t = p.tariff;

  if (zzx > w2) {
    let st = up56(w2, t);
    if (zzx > w3) {
      st = addPercentDown(st, w3 - w2, 42);
      st = addPercentDown(st, zzx - w3, 45);
    } else {
      st = addPercentDown(st, zzx - w2, 42);
    }
    return st;
  }

  let st = up56(zzx, t);
  if (zzx > w1) {
    const vergl = st;
    const hoch = addPercentDown(up56(w1, t), zzx - w1, 42);
    st = hoch < vergl ? hoch : vergl;
  }
  return st;
}

/** UPANTEIL: share of a yearly cent amount for the Lohnzahlungszeitraum (rounded down). */
function anteil(jwCents: number, lzz: 1 | 2): number {
  return lzz === 1 ? jwCents : Math.floor(jwCents / 12);
}

/** UPEVP + MVSPKVPV + MVSPHB: Vorsorgepauschale in whole euros. */
function vorsorgepauschale(zre4vpCents: number, input: PapInput, p: LohnsteuerPapParams): number {
  const v = p.vorsorge;
  const bbgRvCents = v.bbgRvAlv * 100;
  const bbgKvCents = v.bbgKvPv * 100;

  // KRV = 0: allgemeine Rentenversicherung.
  const rvBase = Math.min(zre4vpCents, bbgRvCents);
  const vspr = mulRateDown(rvBase, toPpm(v.rvRate));

  let vspkvpv: number;
  if (input.pkv > 0) {
    if (input.stkl === 6) {
      vspkvpv = 0;
    } else {
      // Werte sind Monatsbeträge in Cent -> Jahr in Euro mit 2 Nachkommastellen (= Cent).
      const agzJ = input.pkpvagzCents * 12;
      vspkvpv = Math.max(0, input.pkpvCents * 12 - agzJ);
    }
  } else {
    const kvBase = Math.min(zre4vpCents, bbgKvCents);
    // KVSATZAN = KVZ / 2 / 100 + 0,07 (KVZ mit 2 Nachkommastellen).
    const kvPpm = Math.round(input.kvz * 100) * 50 + toPpm(v.kvReducedHalfRate);
    let pvPpm = toPpm(input.pvs === 1 ? v.pvRateSaxony : v.pvRate);
    if (input.pvz === 1) pvPpm += toPpm(v.pvChildlessSurcharge);
    else pvPpm -= Math.round(input.pva) * toPpm(v.pvChildReduction);
    vspkvpv = mulRateDown(kvBase, kvPpm + pvPpm);
  }

  let vsp = Math.ceil((vspkvpv + vspr) / 100);

  // ALV = 0 (arbeitslosenversichert); in Steuerklasse VI entfällt MVSPHB.
  if (input.stkl !== 6) {
    const vspalv = mulRateDown(rvBase, toPpm(v.avRate));
    const vsphb = Math.min(v.vsphbCap * 100, vspalv + vspkvpv);
    const vspn = Math.ceil((vspr + vsphb) / 100);
    if (vspn > vsp) vsp = vspn;
  }

  return vsp;
}

interface TabFb {
  /** ZTABFB ohne Kinderfreibeträge, ganze Euro. */
  ztabfb: number;
  /** KFB, ganze Euro. */
  kfb: number;
  kztab: 1 | 2;
}

/** MZTABFB (ohne Versorgungsbezüge). */
function tabellenfreibetraege(zre4Cents: number, input: PapInput, p: LohnsteuerPapParams): TabFb {
  let anp = 0;
  if (input.stkl < 6 && zre4Cents > 0) {
    anp = zre4Cents < p.arbeitnehmerPauschbetrag * 100 ? Math.ceil(zre4Cents / 100) : p.arbeitnehmerPauschbetrag;
  }

  const zkfTenths = Math.round(input.zkf * 10);
  let efa = 0;
  let sap = 0;
  let kfb = 0;
  let kztab: 1 | 2 = 1;

  switch (input.stkl) {
    case 1:
      sap = p.sonderausgabenPauschbetrag;
      kfb = Math.floor((zkfTenths * p.kinderfreibetragFull) / 10);
      break;
    case 2:
      efa = p.entlastungsbetragAlleinerziehende;
      sap = p.sonderausgabenPauschbetrag;
      kfb = Math.floor((zkfTenths * p.kinderfreibetragFull) / 10);
      break;
    case 3:
      kztab = 2;
      sap = p.sonderausgabenPauschbetrag;
      kfb = Math.floor((zkfTenths * p.kinderfreibetragFull) / 10);
      break;
    case 4:
      sap = p.sonderausgabenPauschbetrag;
      kfb = Math.floor((zkfTenths * p.kinderfreibetragHalf) / 10);
      break;
    case 5:
      sap = p.sonderausgabenPauschbetrag;
      break;
    default:
      break;
  }

  return { ztabfb: efa + anp + sap, kfb, kztab };
}

/** MLSTJAHR + UPMLST: tarifliche Jahressteuer ST (ganze Euro). */
function jahressteuer(zveCents: number, kztab: 1 | 2, input: PapInput, p: LohnsteuerPapParams): number {
  const x = zveCents < 100 ? 0 : Math.floor(zveCents / (100 * kztab));
  if (input.stkl < 5) {
    return tarifEinkommensteuer(x, p.tariff) * kztab;
  }
  return mst56(x, p);
}

/** MAIN for laufenden Arbeitslohn (MPARA, MRE4JL, MRE4ABZ, MBERECH, MSOLZ). */
export function calcLohnsteuerPap(input: PapInput, p: LohnsteuerPapParams): PapResult {
  const re4 = Math.max(0, Math.round(input.re4Cents));
  // MRE4JL: Jahresarbeitslohn (Cent).
  const zre4j = input.lzz === 1 ? re4 : re4 * 12;
  // MRE4ABZ: ohne Versorgungs-/Altersfreibeträge und Freibeträge gilt ZRE4 = ZRE4VP = ZRE4J.
  const zre4 = zre4j;
  const zre4vp = zre4j;

  const { ztabfb, kfb, kztab } = tabellenfreibetraege(zre4, input, p);
  const vsp = vorsorgepauschale(zre4vp, input, p);

  // MBERECH
  const st = jahressteuer(zre4 - ztabfb * 100 - vsp * 100, kztab, input, p);
  const lstJahr = st; // f = 1
  const lstLzzCents = anteil(lstJahr * 100, input.lzz);

  let jbmg = lstJahr;
  if (input.zkf > 0) {
    jbmg = jahressteuer(zre4 - (ztabfb + kfb) * 100 - vsp * 100, kztab, input, p);
  }

  // MSOLZ
  const solzfrei = p.soliFreigrenze * kztab;
  let solzLzzCents = 0;
  if (jbmg > solzfrei) {
    const solzj = Math.floor((jbmg * 55) / 10); // 5,5 % in Cent
    const solzmin = Math.floor(((jbmg - solzfrei) * 119) / 10); // 11,9 % in Cent
    solzLzzCents = anteil(Math.min(solzj, solzmin), input.lzz);
  }

  const bkCents = input.r > 0 ? anteil(jbmg * 100, input.lzz) : 0;

  return { lstLzzCents, solzLzzCents, bkCents };
}
