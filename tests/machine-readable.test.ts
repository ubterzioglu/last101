import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildAiFaq,
  buildAiService,
  buildAiSummary,
  buildLlmsTxt,
  toolsByCategory,
} from '@/lib/seo/machine-readable';
import { TOOL_ACCESS_LABELS, TOOL_REGISTRY } from '@/lib/tools/registry';

const SITE = 'https://almanya101.de';
const options = { siteUrl: SITE };

function markdownLinks(text: string): string[] {
  return [...text.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
}

function pageExists(url: string): boolean {
  const pathname = new URL(url).pathname;
  if (pathname === '/') return true;
  if (pathname.startsWith('/blog/yazar/')) {
    return existsSync(path.resolve(__dirname, '../app/(marketing)/blog/yazar/[authorSlug]/page.tsx'));
  }
  if (/\.(json|xml|txt)$/.test(pathname)) return true;
  return ['(site)', '(marketing)'].some((group) =>
    existsSync(path.resolve(__dirname, '../app', group, pathname.slice(1), 'page.tsx')),
  );
}

describe('llms.txt', () => {
  const text = buildLlmsTxt(options);

  it('lists every registry tool once, with its access label', () => {
    for (const tool of TOOL_REGISTRY) {
      const line = text.split('\n').find((entry) => entry.includes(`](${SITE}${tool.href})`));
      expect(line, tool.href).toBeDefined();
      expect(line).toContain(`(${TOOL_ACCESS_LABELS[tool.access]})`);
    }
    expect(toolsByCategory().flatMap((group) => group.tools)).toHaveLength(TOOL_REGISTRY.length);
  });

  it('uses only absolute links to pages that exist', () => {
    const links = markdownLinks(text);
    expect(links.length).toBeGreaterThan(TOOL_REGISTRY.length);
    for (const link of links) {
      expect(link.startsWith(`${SITE}/`), link).toBe(true);
      expect(pageExists(link), link).toBe(true);
    }
  });

  it('leaves empty hubs out', () => {
    const hidden = buildLlmsTxt({ ...options, hiddenHrefs: ['/blog', '/rehber'] });
    expect(hidden).not.toContain(`](${SITE}/blog)`);
    expect(hidden).not.toContain(`](${SITE}/rehber)`);
    expect(text).toContain(`](${SITE}/blog)`);
  });

  it('starts with the llms.txt header and has no em-dash', () => {
    expect(text.startsWith('# almanya101\n\n> ')).toBe(true);
    expect(text).not.toContain('\u2014');
  });
});

describe('/ai json files', () => {
  it('service.json lists every tool with category and access', () => {
    const service = buildAiService(options);
    expect(service.services).toHaveLength(TOOL_REGISTRY.length);
    expect(new Set(service.services.map((entry) => entry.url)).size).toBe(TOOL_REGISTRY.length);
    for (const entry of service.services) {
      expect(['login', 'after-3', 'none']).toContain(entry.access);
      expect(pageExists(entry.url), entry.url).toBe(true);
    }
  });

  it('summary.json points at real sections and drops hidden ones', () => {
    const summary = buildAiSummary(options);
    for (const url of Object.values(summary.sections)) {
      expect(pageExists(url), url).toBe(true);
    }
    expect(summary.tool_count).toBe(TOOL_REGISTRY.length);

    const hidden = buildAiSummary({ ...options, hiddenHrefs: ['/blog'] });
    expect(Object.values(hidden.sections)).not.toContain(`${SITE}/blog`);
    expect(hidden.feeds).not.toHaveProperty('blog_rss');
  });

  it('faq.json states the current tool count and access rules', () => {
    const faq = buildAiFaq(options).faq;
    const tools = faq.find((entry) => entry.question === 'Hangi araçlar var?');
    expect(tools?.answer).toContain(`${TOOL_REGISTRY.length} araç`);
    expect(faq.find((entry) => entry.question === 'almanya101 ücretli mi?')?.answer).toContain('ilk 3 sorusu');
    expect(buildAiFaq({ ...options, hiddenHrefs: ['/blog'] }).faq.some((entry) => entry.url === `${SITE}/blog`)).toBe(false);
  });
});
