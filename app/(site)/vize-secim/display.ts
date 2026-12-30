/**
 * Display clean-up for the visa data (data.ts is maintained elsewhere):
 * leading emoji and symbols are dropped from labels, and spaced em-dashes
 * become a colon, so page text follows the site rules.
 */
export function cleanVizeText(value: string): string {
  return value
    .replace(/^[^\p{L}\p{N}(§"'„]+/u, '')
    .replace(/\s+—\s+/g, ': ')
    .replace(/—/g, '-')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
