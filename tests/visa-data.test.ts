import { describe, expect, it } from 'vitest';

import { QUESTIONS, RESULTS, VISA_DATA_REVIEW } from '@/app/(site)/vize-secim/data';

const PICTOGRAPH = /\p{Extended_Pictographic}/u;
const SYMBOLS = /[✓✗❌⚠\uFE0F]/u;
const EM_DASH = '\u2014';

function userFacingStrings(): string[] {
  const out: string[] = [];
  for (const q of QUESTIONS) {
    out.push(q.text, q.hint ?? '', ...q.options.map((o) => o.label));
  }
  for (const r of RESULTS) {
    out.push(r.title, r.subtitle, r.note ?? '', ...r.requirements, ...r.steps);
  }
  return out.filter(Boolean);
}

describe('vize-secim data', () => {
  it('has no emoji, check-mark symbols or em-dashes in user-facing text', () => {
    for (const text of userFacingStrings()) {
      expect(text, text).not.toMatch(PICTOGRAPH);
      expect(text, text).not.toMatch(SYMBOLS);
      expect(text, text).not.toContain(EM_DASH);
      expect(text, text).not.toMatch(/^\s|\s$/);
    }
  });

  it('asks the salary question with the official 2027 Blue Card thresholds', () => {
    const q05 = QUESTIONS.find((q) => q.id === 'Q05');
    expect(q05?.options.map((o) => o.label)).toEqual([
      '53.100 € ve üzeri',
      '48.108,60 € – 53.100 € arası',
      '48.108,60 € altında',
    ]);
    expect(q05?.hint).toContain('2027');
    // BMI Bekanntmachung, BAnz AT 22.12.2026 B2.
    expect(VISA_DATA_REVIEW.sources.some((s) => s.url.includes('BAnz%20AT%2022.12.2026%20B2'))).toBe(true);
    expect(VISA_DATA_REVIEW.provisional).toBeFalsy();
  });

  it('derives the other salary floors from the 2027 pension ceiling (106.200 €)', () => {
    const all = userFacingStrings().join('\n');
    expect(all).toContain('47.790 €'); // IT specialist without degree: 45 %
    expect(all).toContain('58.410 €'); // first permit at 45+: 55 %
    expect(all).not.toMatch(/50\.700|45\.934|45\.630|55\.770/);
    expect(all).not.toMatch(/2026/);
  });

  it('uses the current fees and rules', () => {
    const all = userFacingStrings().join('\n');
    expect(all).toContain('90 €');
    expect(all).not.toContain('80 €');
    expect(all).not.toMatch(/2025/);
    expect(all).not.toContain('Maaş eşiği yoktur');
    expect(all).not.toContain('800–1.000 €');
    const blueCard = RESULTS.find((r) => r.id === 'BLUE_CARD');
    expect(blueCard?.note).toContain('27 ay');
    expect(blueCard?.note).toContain('21 ay');
  });

  it('reaches every question and result from Q02 without cycles', () => {
    const questions = new Map(QUESTIONS.map((q) => [q.id, q]));
    const seenQuestions = new Set<string>();
    const seenResults = new Set<string>();

    const walk = (id: string, path: string[]) => {
      expect(path, `cycle at ${id}`).not.toContain(id);
      seenQuestions.add(id);
      for (const option of questions.get(id)?.options ?? []) {
        if (option.next.startsWith('RESULT:')) seenResults.add(option.next.slice(7));
        else walk(option.next, [...path, id]);
      }
    };
    walk('Q02', []);

    expect([...questions.keys()].filter((id) => !seenQuestions.has(id))).toEqual([]);
    expect(RESULTS.map((r) => r.id).filter((id) => !seenResults.has(id))).toEqual([]);
  });
});
