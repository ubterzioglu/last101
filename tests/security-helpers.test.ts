import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase/admin', () => ({ tryCreateServiceClient: () => null }));

import { getClientIp, hashIp } from '@/lib/security/client-ip';
import { founderVoteToken, verifyFounderVoteToken } from '@/lib/security/founder-token';
import { hitRateLimit } from '@/lib/security/rate-limit';

const FOUNDER_ID = '7d3f2a10-6c1b-4b1e-9f55-0a6c2e8d9b41';

function headers(init: Record<string, string>): Headers {
  return new Headers(init);
}

describe('getClientIp', () => {
  it('uses the right-most X-Forwarded-For entry added by the proxy', () => {
    expect(getClientIp(headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.7' }))).toBe('203.0.113.7');
  });

  it('ignores a client-forged first entry', () => {
    const forged = headers({ 'x-forwarded-for': '6.6.6.6, 198.51.100.4' });
    expect(getClientIp(forged)).not.toBe('6.6.6.6');
  });

  it('falls back to x-real-ip and then unknown', () => {
    expect(getClientIp(headers({ 'x-real-ip': '192.0.2.1' }))).toBe('192.0.2.1');
    expect(getClientIp(headers({}))).toBe('unknown');
  });
});

describe('hashIp', () => {
  it('is deterministic, one-way and does not contain the IP', () => {
    const a = hashIp('203.0.113.7');
    expect(a).toBe(hashIp('203.0.113.7'));
    expect(a).not.toBe(hashIp('203.0.113.8'));
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toContain('203');
    expect(a).not.toBe(Buffer.from('203.0.113.7').toString('base64').slice(0, 16));
  });
});

describe('founder vote token', () => {
  const previous = process.env.FOUNDER_VOTE_SECRET;

  beforeEach(() => {
    process.env.FOUNDER_VOTE_SECRET = 'test-secret';
  });

  afterEach(() => {
    if (previous === undefined) delete process.env.FOUNDER_VOTE_SECRET;
    else process.env.FOUNDER_VOTE_SECRET = previous;
  });

  it('accepts the token issued for the same founder', () => {
    const token = founderVoteToken(FOUNDER_ID);
    expect(token).toHaveLength(32);
    expect(verifyFounderVoteToken(FOUNDER_ID, token)).toBe(true);
  });

  it('rejects missing, malformed or other founders’ tokens', () => {
    const other = founderVoteToken('11111111-2222-4333-8444-555555555555');
    expect(verifyFounderVoteToken(FOUNDER_ID, undefined)).toBe(false);
    expect(verifyFounderVoteToken(FOUNDER_ID, '')).toBe(false);
    expect(verifyFounderVoteToken(FOUNDER_ID, 'x'.repeat(32))).toBe(false);
    expect(verifyFounderVoteToken(FOUNDER_ID, other)).toBe(false);
  });

  it('fails closed without any server secret', () => {
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.FOUNDER_VOTE_SECRET;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      expect(founderVoteToken(FOUNDER_ID)).toBeNull();
      expect(verifyFounderVoteToken(FOUNDER_ID, 'a'.repeat(32))).toBe(false);
    } finally {
      if (service !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = service;
    }
  });
});

describe('hitRateLimit (in-memory fallback)', () => {
  it('blocks after max hits per IP and scope, and keeps IPs separate', async () => {
    const rule = { scope: `test-${Date.now()}`, max: 2, windowSeconds: 60 };
    const ipA = headers({ 'x-forwarded-for': '203.0.113.10' });
    const ipB = headers({ 'x-forwarded-for': '203.0.113.11' });

    expect((await hitRateLimit(ipA, rule)).allowed).toBe(true);
    expect((await hitRateLimit(ipA, rule)).allowed).toBe(true);
    const third = await hitRateLimit(ipA, rule);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBe(60);
    expect((await hitRateLimit(ipB, rule)).allowed).toBe(true);
  });
});
