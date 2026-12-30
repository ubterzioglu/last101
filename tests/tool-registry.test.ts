import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DRAWER_ITEMS } from '@/constants/navigation';
import { FREE_QUESTION_LIMIT, resolveGateState, toolSessionKey } from '@/lib/tools/gate';
import { getHomeTools, getNavTools, TOOL_REGISTRY } from '@/lib/tools/registry';
import { LOGIN_TOOL_PREFIXES, SOFT_GATED_TOOL_PREFIXES, TOOL_PREFIXES } from '@/lib/utils/gated-routes';

const root = path.resolve(__dirname, '..');

function pageFile(href: string): string | null {
  for (const group of ['(site)', '(marketing)']) {
    const file = path.join(root, 'app', group, href.slice(1), 'page.tsx');
    if (existsSync(file)) return file;
  }
  return null;
}

function e2eList(name: string): string[] {
  const source = readFileSync(path.join(root, 'e2e/smoke/tool-intro.spec.ts'), 'utf8');
  const block = source.match(new RegExp(`const ${name} = \\[([^\\]]*)\\]`))?.[1] ?? '';
  return [...block.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

describe('tool registry', () => {
  it('lists every tool once, each with a page', () => {
    const hrefs = TOOL_REGISTRY.map((entry) => entry.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(pageFile(href), href).not.toBeNull();
    }
  });

  it('keeps years out of the navigation labels', () => {
    for (const entry of TOOL_REGISTRY) {
      expect(entry.navLabel, entry.slug).not.toMatch(/20\d\d/);
    }
  });

  it('derives the gated prefixes from the access level', () => {
    expect([...TOOL_PREFIXES].sort()).toEqual([...LOGIN_TOOL_PREFIXES, ...SOFT_GATED_TOOL_PREFIXES].sort());
    expect(LOGIN_TOOL_PREFIXES).toEqual(
      TOOL_REGISTRY.filter((entry) => entry.kind === 'calculator').map((entry) => entry.href),
    );
  });

  it('matches the e2e smoke lists', () => {
    expect(e2eList('LOGIN_TOOLS').sort()).toEqual([...LOGIN_TOOL_PREFIXES].sort());
    expect(e2eList('SOFT_GATED_TOOLS').sort()).toEqual([...SOFT_GATED_TOOL_PREFIXES].sort());
  });

  it('feeds the drawer tool group in registry order', () => {
    const tools = DRAWER_ITEMS.filter((item) => item.category === 'tools');
    expect(tools.map((item) => item.href)).toEqual(getNavTools().map((entry) => entry.href));
  });

  it('curates six to eight home tools', () => {
    const home = getHomeTools();
    expect(home.length).toBeGreaterThanOrEqual(6);
    expect(home.length).toBeLessThanOrEqual(8);
  });

  it('gates calculators on the server and questionnaires on the client', () => {
    for (const href of LOGIN_TOOL_PREFIXES) {
      expect(readFileSync(pageFile(href)!, 'utf8'), href).toContain('ToolAccessGate');
    }
    for (const href of SOFT_GATED_TOOL_PREFIXES) {
      const source = readFileSync(pageFile(href)!, 'utf8');
      expect(source, href).not.toContain('ToolAccessGate');
      expect(source, href).not.toContain('getToolUser');
    }
  });
});

describe('questionnaire gate', () => {
  it('opens the first three questions to everyone', () => {
    for (let answered = 0; answered < FREE_QUESTION_LIMIT; answered += 1) {
      expect(resolveGateState({ status: 'anon', answeredCount: answered, finished: false })).toBe('open');
    }
  });

  it('locks the fourth step and the result for visitors', () => {
    expect(resolveGateState({ status: 'anon', answeredCount: 3, finished: false })).toBe('locked');
    expect(resolveGateState({ status: 'anon', answeredCount: 1, finished: true })).toBe('locked');
  });

  it('waits while the session is being read, and opens everything for members', () => {
    expect(resolveGateState({ status: 'loading', answeredCount: 3, finished: false })).toBe('checking');
    expect(resolveGateState({ status: 'loading', answeredCount: 1, finished: false })).toBe('open');
    expect(resolveGateState({ status: 'authed', answeredCount: 12, finished: true })).toBe('open');
  });

  it('stores answers per tool under a versioned key', () => {
    expect(toolSessionKey('vize-secim')).toBe('a101-arac-v1:vize-secim');
  });
});
