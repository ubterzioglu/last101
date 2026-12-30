import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEMBER_AREA_PREFIXES, TOOL_PREFIXES } from '@/lib/utils/gated-routes';

// scripts/verify-seo.mjs runs under plain Node and cannot import the TS
// registry, so it keeps a copy of the route lists. This test keeps it in sync.
const script = readFileSync(new URL('../scripts/verify-seo.mjs', import.meta.url), 'utf8');

function readList(name: string): string[] {
  const match = script.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  if (!match) throw new Error(`${name} not found in scripts/verify-seo.mjs`);
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

describe('scripts/verify-seo.mjs route lists', () => {
  it('lists the same tool routes as the tool registry', () => {
    expect([...readList('TOOL_PREFIXES')].sort()).toEqual([...TOOL_PREFIXES].sort());
  });

  it('lists the same member-area routes as gated-routes', () => {
    expect(readList('MEMBER_AREA_PREFIXES')).toEqual([...MEMBER_AREA_PREFIXES]);
  });
});
