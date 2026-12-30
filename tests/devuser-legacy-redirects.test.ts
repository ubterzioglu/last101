import { describe, expect, it } from 'vitest';
import { removedDevuserRedirects } from '@/lib/seo/devuser-legacy-redirects';

describe('removed DevUser page redirects', () => {
  it('sends every removed page and its .html variant to a live page in one hop', () => {
    const sources = removedDevuserRedirects.map((rule) => rule.source);
    for (const slug of ['ubt', 'dad', 'devuseradmin', 'disad', 'devuser', 'devuserlist', 'e1', 'e1a', 'e2', 'e2a', 'tavla', 'typing', 'vct']) {
      expect(sources).toContain(`/devuser/${slug}`);
      expect(sources).toContain(`/devuser/${slug}.html`);
    }
    for (const rule of removedDevuserRedirects) {
      expect(rule.permanent).toBe(true);
      expect(sources).not.toContain(rule.destination);
    }
  });

  it('never points at the broken /devuser/devuser/* paths', () => {
    for (const rule of removedDevuserRedirects) {
      expect(rule.destination.startsWith('/devuser/devuser/')).toBe(false);
    }
  });
});
