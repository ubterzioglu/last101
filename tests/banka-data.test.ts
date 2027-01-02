import { describe, expect, it } from 'vitest';

import { BANKS, BANK_DATA_REVIEW } from '@/app/(site)/banka-secim/data';

describe('banka-secim data', () => {
  it('has a checked note for every bank, without emoji or em-dash', () => {
    for (const bank of BANKS) {
      expect(bank.note, bank.id).toBeTruthy();
      const text = `${bank.name} ${bank.type} ${bank.note}`;
      expect(text, bank.id).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(text, bank.id).not.toContain('\u2014');
    }
    expect(new Set(BANKS.map((b) => b.id)).size).toBe(BANKS.length);
  });

  it('records when the notes were checked and links the non-price sources', () => {
    expect(BANK_DATA_REVIEW.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(BANK_DATA_REVIEW.sources.length).toBeGreaterThan(0);
    for (const source of BANK_DATA_REVIEW.sources) expect(source.url).toMatch(/^https:\/\//);
  });

  it('uses the facts checked on 2 January 2027', () => {
    const note = (id: string) => BANKS.find((b) => b.id === id)?.note ?? '';
    // Santander Germany trades as Openbank by Santander since September 2026.
    expect(BANKS.find((b) => b.id === 'santander')?.name).toBe('Openbank by Santander');
    expect(note('santander')).not.toContain('1Plus');
    // Commerzbank dropped the income-based free account in May 2025.
    expect(note('commerzbank')).toContain('gelire bağlı ücretsiz hesap yok');
    // N26 charges 0,90 € per trade since September 2026.
    expect(note('n26')).toContain('0,90 €');
    expect(note('sparkasse')).not.toContain('13.000');
    expect(note('volksbank')).toContain('646');
  });
});
