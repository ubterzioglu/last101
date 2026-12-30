// Official yearly parameters for the salary calculator (2026 and 2027).
//
// Every figure carries its source URL and the date it was checked. A 2027 figure
// that is not officially published is never guessed: the calculation keeps the
// latest verified year's values and the dataset is flagged `provisional: true`.

import type { DataReview, DataSource } from '@/lib/data-review';

export type { DataSource };

export const SALARY_YEARS = [2026, 2027] as const;
export type SalaryYear = (typeof SALARY_YEARS)[number];

/** Steuertarif nach § 32a EStG, so wie ihn der PAP rechnet (Grenzen in Euro, inklusive). */
export interface IncomeTaxTariff {
  /** Grundfreibetrag */
  gfb: number;
  /** Letzter Euro der ersten Progressionszone. */
  zone2End: number;
  zone2: { a: number; b: number };
  /** Letzter Euro der zweiten Progressionszone. */
  zone3End: number;
  zone3: { a: number; b: number; c: number };
  /** Letzter Euro der 42-%-Zone. */
  zone4End: number;
  zone4: { rate: number; minus: number };
  zone5: { rate: number; minus: number };
}

/**
 * Werte aus dem Programmablaufplan (PAP) für die maschinelle Lohnsteuerberechnung.
 * Sätze sind Arbeitnehmeranteile als Dezimalzahl (0.093 = 9,3 %).
 */
export interface LohnsteuerPapParams {
  /** Jahr des PAP, nach dem gerechnet wird. */
  papYear: number;
  tariff: IncomeTaxTariff;
  /** Freigrenze Solidaritätszuschlag (Grundtabelle; Splitting = doppelt). */
  soliFreigrenze: number;
  arbeitnehmerPauschbetrag: number;
  sonderausgabenPauschbetrag: number;
  entlastungsbetragAlleinerziehende: number;
  /** Freibeträge für Kinder je Zähler 1,0 (Steuerklassen I-III) bzw. 0,5-Anteil (IV). */
  kinderfreibetragFull: number;
  kinderfreibetragHalf: number;
  /** Grenzwerte Steuerklasse V/VI (W1STKL5-W3STKL5). */
  stkl5: { w1: number; w2: number; w3: number };
  /** Vorsorgepauschale (BBG in Euro/Jahr). */
  vorsorge: {
    bbgRvAlv: number;
    bbgKvPv: number;
    rvRate: number;
    avRate: number;
    /** Halber ermäßigter KV-Satz (14,0 % / 2). */
    kvReducedHalfRate: number;
    pvRate: number;
    pvRateSaxony: number;
    pvChildlessSurcharge: number;
    pvChildReduction: number;
    /** Höchstbetrag für AV + KV/PV (Mindestvorsorge-Vergleich). */
    vsphbCap: number;
  };
}

/** Sozialversicherung (Arbeitnehmeranteile, Monatswerte in Euro). */
export interface SocialInsuranceParams {
  bbgKvPvMonthly: number;
  bbgRvAvMonthly: number;
  /** Allgemeiner KV-Beitragssatz (gesamt, %). */
  kvGeneralRate: number;
  /** Durchschnittlicher Zusatzbeitragssatz (gesamt, %). */
  kvAverageZusatz: number;
  /** RV-Beitragssatz gesamt (%). */
  rvRate: number;
  /** AV-Beitragssatz gesamt (%). */
  avRate: number;
  /** PV-Beitragssatz gesamt (%), Eltern mit einem Kind. */
  pvRate: number;
  /** Arbeitgeberanteil PV in Sachsen (%). */
  pvEmployerShareSaxony: number;
  /** Kinderlosenzuschlag (%), trägt der Arbeitnehmer allein. */
  pvChildlessSurcharge: number;
  /** Abschlag je Kind ab dem 2. Kind unter 25 (bis zum 5. Kind), %. */
  pvChildReduction: number;
}

export interface SalaryYearParams extends DataReview {
  year: SalaryYear;
  /** true when part of this year's values is not officially published yet. */
  provisional: boolean;
  /** Visible note (Turkish), only when provisional. */
  provisionalNote?: string;
  /** ISO date of the last check against the sources. */
  reviewedAt: string;
  tax: LohnsteuerPapParams;
  social: SocialInsuranceParams;
  sources: DataSource[];
}

// ---------------------------------------------------------------------------
// Lohnsteuer: PAP 2026
// Quelle: BMF, Programmablaufplan für die maschinelle Berechnung der Lohnsteuer 2026
// (BMF-Schreiben vom 12.11.2025, BStBl I S. 1948), XML-Pseudocode "Lohnsteuer2026.xml"
// https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml (geprüft 2026-12-30)
// Tarif = § 32a EStG ab VZ 2026: https://www.gesetze-im-internet.de/estg/__32a.html (geprüft 2026-12-30)
// ---------------------------------------------------------------------------
export const PAP_2026: LohnsteuerPapParams = {
  papYear: 2026,
  tariff: {
    gfb: 12348,
    zone2End: 17799,
    zone2: { a: 914.51, b: 1400 },
    zone3End: 69878,
    zone3: { a: 173.1, b: 2397, c: 1034.87 },
    zone4End: 277825,
    zone4: { rate: 0.42, minus: 11135.63 },
    zone5: { rate: 0.45, minus: 19470.38 },
  },
  soliFreigrenze: 20350,
  arbeitnehmerPauschbetrag: 1230,
  sonderausgabenPauschbetrag: 36,
  entlastungsbetragAlleinerziehende: 4260,
  kinderfreibetragFull: 9756,
  kinderfreibetragHalf: 4878,
  stkl5: { w1: 14071, w2: 34939, w3: 222260 },
  vorsorge: {
    bbgRvAlv: 101400,
    bbgKvPv: 69750,
    rvRate: 0.093,
    avRate: 0.013,
    kvReducedHalfRate: 0.07,
    pvRate: 0.018,
    pvRateSaxony: 0.023,
    pvChildlessSurcharge: 0.006,
    pvChildReduction: 0.0025,
    vsphbCap: 1900,
  },
};

// ---------------------------------------------------------------------------
// Sozialversicherung 2026
// BBG: Sozialversicherungsrechengrößen-Verordnung 2026
// https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/beitragsbemessungsgrenzen-2027-2454638
// (Vergleichsspalte 2026, geprüft 2026-12-30)
// Beitragssätze: KV 14,6 % (§ 241 SGB V), Ø-Zusatzbeitrag 2026 2,9 % (BMG),
// RV 18,6 %, AV 2,6 %, PV 3,6 % + Kinderlosenzuschlag 0,6 % (identisch mit PAP 2026).
// ---------------------------------------------------------------------------
const SOCIAL_2026: SocialInsuranceParams = {
  bbgKvPvMonthly: 5812.5,
  bbgRvAvMonthly: 8450,
  kvGeneralRate: 14.6,
  kvAverageZusatz: 2.9,
  rvRate: 18.6,
  avRate: 2.6,
  pvRate: 3.6,
  pvEmployerShareSaxony: 1.3,
  pvChildlessSurcharge: 0.6,
  pvChildReduction: 0.25,
};

// ---------------------------------------------------------------------------
// Sozialversicherung 2027 (all values officially published)
// BBG KV/PV 6.375 €/Monat, BBG RV/AV 8.850 €/Monat: Sozialversicherungsrechengrößen-Verordnung 2027
//   (Kabinett 12.10.2026, Bundesrat 20.11.2026, BGBl. 18.12.2026)
//   https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/beitragsbemessungsgrenzen-2027-2454638
//   https://www.tk.de/firmenkunden/versicherung/beitraege-faq-und-mehr/zahlen-und-grenzwerte/sv-rechengroessen-2027-2227000
// Ø-Zusatzbeitrag 2027 2,9 %: BMG-Pressemitteilung vom 30.10.2026
//   https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt.html
// RV 18,6 % (DRV "Das gilt 2027"): https://www.deutsche-rentenversicherung.de/Hessen/DE/Magazine/nachrichten/2026/Winter_2026/04_das-gilt-2027
// AV 2,6 %, KV 14,6 %: https://lohn-info.de/sozialversicherungsbeitraege2027.html
// PV 3,6 %, Kinderlosenzuschlag 0,9 % ab 01.01.2027 (Pflegeneuordnungsgesetz, Bundestag 11.12.2026,
//   Bundesrat 18.12.2026), Abschläge 0,25 je Kind unverändert, Sachsen AG-Anteil 1,3 %:
//   https://www.tk.de/firmenkunden/versicherung/jahreswechsel/jw-beitraee-und-rechengroessen/pv-beitrag-2027-2148006
//   https://www.aok.de/fk/jahreswechsel/pflegeversicherung/
// Alle geprüft 2026-12-30.
// ---------------------------------------------------------------------------
const SOCIAL_2027: SocialInsuranceParams = {
  bbgKvPvMonthly: 6375,
  bbgRvAvMonthly: 8850,
  kvGeneralRate: 14.6,
  kvAverageZusatz: 2.9,
  rvRate: 18.6,
  avRate: 2.6,
  pvRate: 3.6,
  pvEmployerShareSaxony: 1.3,
  pvChildlessSurcharge: 0.9,
  pvChildReduction: 0.25,
};

const PAP_SOURCE: DataSource = {
  label: 'BMF Programmablaufplan Lohnsteuer 2026',
  url: 'https://www.bmf-steuerrechner.de/interface/pseudocodes.xhtml',
};

export const SALARY_PARAMS: Record<SalaryYear, SalaryYearParams> = {
  2026: {
    year: 2026,
    provisional: false,
    reviewedAt: '2026-12-30',
    tax: PAP_2026,
    social: SOCIAL_2026,
    sources: [
      PAP_SOURCE,
      {
        label: 'Bundesregierung: Rechengrößen der Sozialversicherung',
        url: 'https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/beitragsbemessungsgrenzen-2027-2454638',
      },
    ],
  },
  2027: {
    year: 2027,
    // Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235) ist noch nicht verkündet; es gibt
    // keinen PAP 2027. Laut BMF-Schreiben vom 04.12.2026 (IV C 5 - S 2361/00025/017/034)
    // rechnen Arbeitgeber ab Januar 2027 bis auf Weiteres nach dem PAP 2026 und korrigieren
    // später rückwirkend. Daher: Lohnsteuer 2027 = PAP 2026, Sozialversicherung = Werte 2027.
    // https://www.datev.de/web/de/berufsgruppenuebergreifend/nachrichten/ndsr/steuern/Berechnung-beziehungsweise-Ermittlung-der-Lohnsteuer-ab-Januar-2027
    // (geprüft 2026-12-30)
    provisional: true,
    provisionalNote:
      '2027 gelir vergisi değerleri resmî olarak yayımlandığında güncellenecek; Lohnsteuer hesaplaması, Federal Maliye Bakanlığının (BMF) 4 Aralık 2026 tarihli geçiş kuralı gereği 2026 değerleriyle yapılıyor. Sosyal sigorta kesintileri 2027 değerleriyle hesaplanır.',
    reviewedAt: '2026-12-30',
    tax: PAP_2026,
    social: SOCIAL_2027,
    sources: [
      PAP_SOURCE,
      {
        label: 'BMF geçiş kuralı (DATEV özeti)',
        url: 'https://www.datev.de/web/de/berufsgruppenuebergreifend/nachrichten/ndsr/steuern/Berechnung-beziehungsweise-Ermittlung-der-Lohnsteuer-ab-Januar-2027',
      },
      {
        label: 'Bundesregierung: Beitragsbemessungsgrenzen 2027',
        url: 'https://www.bundesregierung.de/breg-de/service/newsletter-und-abos/newsletter-verbraucherschutz/beitragsbemessungsgrenzen-2027-2454638',
      },
      {
        label: 'BMG: Ortalama ek prim 2027',
        url: 'https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt.html',
      },
      {
        label: 'TK: Bakım sigortası primi 2027',
        url: 'https://www.tk.de/firmenkunden/versicherung/jahreswechsel/jw-beitraee-und-rechengroessen/pv-beitrag-2027-2148006',
      },
    ],
  },
};

export function isSalaryYear(value: unknown): value is SalaryYear {
  return SALARY_YEARS.includes(value as SalaryYear);
}

/** Parameters for the given year; without a year the current (Berlin) calendar year is used. */
export function getSalaryParams(year?: SalaryYear): SalaryYearParams {
  if (year !== undefined && isSalaryYear(year)) return SALARY_PARAMS[year];
  return SALARY_PARAMS[getDefaultSalaryYear()];
}

/** Calendar year in Europe/Berlin for the given instant. */
export function berlinYear(now: Date = new Date()): number {
  const year = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric' }).format(now);
  return Number(year);
}

/** Current Berlin year, clamped to the years the calculator has data for. */
export function getDefaultSalaryYear(now: Date = new Date()): SalaryYear {
  const year = berlinYear(now);
  const first = SALARY_YEARS[0];
  const last = SALARY_YEARS[SALARY_YEARS.length - 1];
  if (year <= first) return first;
  if (year >= last) return last;
  return isSalaryYear(year) ? year : last;
}
