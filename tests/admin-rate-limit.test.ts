import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_LOGIN_RATE_LIMIT,
  LoginRateLimiter,
  MemoryAttemptStore,
  ResilientAttemptStore,
  type AttemptStore,
} from '@/lib/admin/rateLimit';
import { getClientIp } from '@/lib/admin/clientIp';

const NOW = Date.UTC(2026, 11, 30, 12, 0, 0);
const MINUTE = 60 * 1000;

function limiter(store: AttemptStore = new MemoryAttemptStore()) {
  return new LoginRateLimiter('admin', store, DEFAULT_LOGIN_RATE_LIMIT);
}

describe('LoginRateLimiter', () => {
  it('keys buckets by IP only (no username in the key)', () => {
    const subject = limiter();
    expect(subject.ipKey('1.2.3.4')).toBe('admin:ip:1.2.3.4');
    expect(subject.globalKey()).toBe('admin:global');
  });

  it('blocks an IP for 30 minutes after 12 failures within 15 minutes', async () => {
    const subject = limiter();
    for (let i = 0; i < 11; i += 1) await subject.registerFailure('1.2.3.4', NOW + i * 1000);
    expect((await subject.check('1.2.3.4', NOW + 20 * 1000)).allowed).toBe(true);

    await subject.registerFailure('1.2.3.4', NOW + 30 * 1000);
    const blocked = await subject.check('1.2.3.4', NOW + 31 * 1000);
    expect(blocked).toMatchObject({ allowed: false, reason: 'ip' });
    expect(blocked.retryAfterSeconds).toBeGreaterThan(29 * 60);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(30 * 60);

    expect((await subject.check('5.6.7.8', NOW + 31 * 1000)).allowed).toBe(true);
    expect((await subject.check('1.2.3.4', NOW + 30 * 1000 + 30 * MINUTE + 1000)).allowed).toBe(true);
  });

  it('starts a new window when failures are spread out', async () => {
    const subject = limiter();
    for (let i = 0; i < 11; i += 1) await subject.registerFailure('1.2.3.4', NOW);
    await subject.registerFailure('1.2.3.4', NOW + 16 * MINUTE);
    expect((await subject.check('1.2.3.4', NOW + 16 * MINUTE + 1000)).allowed).toBe(true);
  });

  it('blocks every IP once the global failure counter trips', async () => {
    const subject = limiter();
    for (let i = 0; i < DEFAULT_LOGIN_RATE_LIMIT.globalMaxFailures; i += 1) {
      await subject.registerFailure(`10.0.${Math.floor(i / 250)}.${i % 250}`, NOW + i * 100);
    }
    const decision = await subject.check('192.168.1.1', NOW + 10 * 1000);
    expect(decision).toMatchObject({ allowed: false, reason: 'global' });
  });

  it('clears the IP counter after a successful login but keeps the global counter', async () => {
    const store = new MemoryAttemptStore();
    const subject = limiter(store);
    for (let i = 0; i < 5; i += 1) await subject.registerFailure('1.2.3.4', NOW);
    await subject.reset('1.2.3.4');
    expect(await store.get(subject.ipKey('1.2.3.4'))).toBeNull();
    expect((await store.get(subject.globalKey()))?.attempts).toBe(5);
  });
});

describe('ResilientAttemptStore', () => {
  it('falls back to memory when the database store fails', async () => {
    const failing: AttemptStore = {
      get: vi.fn(async () => {
        throw new Error('relation does not exist');
      }),
      set: vi.fn(async () => {
        throw new Error('relation does not exist');
      }),
      delete: vi.fn(async () => {
        throw new Error('relation does not exist');
      }),
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const subject = limiter(new ResilientAttemptStore(failing));
    for (let i = 0; i < 12; i += 1) await subject.registerFailure('1.2.3.4', NOW);
    expect((await subject.check('1.2.3.4', NOW + 1000)).allowed).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('getClientIp', () => {
  it('uses the right-most X-Forwarded-For entry (added by the trusted proxy)', () => {
    expect(getClientIp(new Headers({ 'x-forwarded-for': '6.6.6.6, 203.0.113.7' }))).toBe('203.0.113.7');
    expect(getClientIp(new Headers({ 'x-forwarded-for': ' 203.0.113.7 ' }))).toBe('203.0.113.7');
  });

  it('falls back to X-Real-IP, then "unknown"', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});
