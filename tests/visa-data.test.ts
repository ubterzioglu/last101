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

  it('asks the salary question with the official 2026 Blue Card thresholds and a visible 2027 note', () => {
    const q05 = QUESTIONS.find((q) => q.id === 'Q05');
    expect(q05?.options.map((o) => o.label)).toEqual([
      '50.700 € ve üzeri',
      '45.934,20 € – 50.700 € arası',
      '45.934,20 € altında',
    ]);
    expect(q05?.hint).toContain('2027 değerleri resmî olarak yayımlandığında güncellenecek');
    expect(q05?.hint).toContain('53.100 €');
    expect(VISA_DATA_REVIEW.provisional).toBe(true);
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
