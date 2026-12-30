import { describe, expect, it } from 'vitest';
import {
  SESSION_TTL_SECONDS,
  credentialFingerprint,
  getSessionSecret,
  sessionCookieOptions,
  signSessionToken,
  verifySessionToken,
} from '@/lib/admin/session';

const secret = getSessionSecret({ ADMIN_SESSION_SECRET: 'test-secret' } as NodeJS.ProcessEnv);
const NOW = Date.UTC(2026, 11, 30, 12, 0, 0);

describe('getSessionSecret', () => {
  it('prefers ADMIN_SESSION_SECRET, derives from the service key otherwise, and fails closed', () => {
    const explicit = getSessionSecret({ ADMIN_SESSION_SECRET: 'a', SUPABASE_SERVICE_ROLE_KEY: 'b' } as NodeJS.ProcessEnv);
    const derived = getSessionSecret({ SUPABASE_SERVICE_ROLE_KEY: 'b' } as NodeJS.ProcessEnv);
    expect(explicit).not.toBeNull();
    expect(derived).not.toBeNull();
    expect(explicit!.equals(derived!)).toBe(false);
    expect(getSessionSecret({} as NodeJS.ProcessEnv)).toBeNull();
  });

  it('does not use the raw service key as the signing key', () => {
    const derived = getSessionSecret({ SUPABASE_SERVICE_ROLE_KEY: 'service-key' } as NodeJS.ProcessEnv);
    expect(derived!.toString('utf8')).not.toContain('service-key');
  });
});

describe('signSessionToken / verifySessionToken', () => {
  it('round-trips an admin session with an 8 hour lifetime', () => {
    const token = signSessionToken({ kind: 'admin', sub: 'admin', scope: 'admin' }, { secret, now: NOW });
    const payload = verifySessionToken(token, 'admin', { secret, now: NOW + 1000 });
    expect(payload).toMatchObject({ v: 1, kind: 'admin', sub: 'admin', scope: 'admin' });
    expect(payload!.exp - payload!.iat).toBe(SESSION_TTL_SECONDS);
  });

  it('rejects an expired token', () => {
    const token = signSessionToken({ kind: 'admin', sub: 'admin' }, { secret, now: NOW });
    expect(verifySessionToken(token, 'admin', { secret, now: NOW + SESSION_TTL_SECONDS * 1000 - 1000 })).not.toBeNull();
    expect(verifySessionToken(token, 'admin', { secret, now: NOW + SESSION_TTL_SECONDS * 1000 })).toBeNull();
  });

  it('rejects a token issued in the future', () => {
    const token = signSessionToken({ kind: 'admin', sub: 'admin' }, { secret, now: NOW + 10 * 60 * 1000 });
    expect(verifySessionToken(token, 'admin', { secret, now: NOW })).toBeNull();
  });

  it('rejects a tampered payload or signature', () => {
    const token = signSessionToken({ kind: 'admin', sub: 'corner-admin', scope: 'corner' }, { secret, now: NOW })!;
    const [body, signature] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString('utf8')), scope: 'admin' }),
    ).toString('base64url');
    expect(verifySessionToken(`${forged}.${signature}`, 'admin', { secret, now: NOW })).toBeNull();
    expect(verifySessionToken(`${body}.${signature.slice(0, -2)}xx`, 'admin', { secret, now: NOW })).toBeNull();
    expect(verifySessionToken(`${body}.${signature}.extra`, 'admin', { secret, now: NOW })).toBeNull();
  });

  it('never accepts an author token as an admin token', () => {
    const token = signSessionToken({ kind: 'author', sub: 'author-id', slug: 'didem' }, { secret, now: NOW });
    expect(verifySessionToken(token, 'author', { secret, now: NOW })).not.toBeNull();
    expect(verifySessionToken(token, 'admin', { secret, now: NOW })).toBeNull();
  });

  it('rejects tokens signed with another secret, and signs nothing without a secret', () => {
    const other = getSessionSecret({ ADMIN_SESSION_SECRET: 'other' } as NodeJS.ProcessEnv);
    const token = signSessionToken({ kind: 'admin', sub: 'admin' }, { secret: other, now: NOW });
    expect(verifySessionToken(token, 'admin', { secret, now: NOW })).toBeNull();
    expect(signSessionToken({ kind: 'admin', sub: 'admin' }, { secret: null })).toBeNull();
    expect(verifySessionToken(token, 'admin', { secret: null, now: NOW })).toBeNull();
  });

  it('rejects empty and oversized input', () => {
    expect(verifySessionToken('', 'admin', { secret })).toBeNull();
    expect(verifySessionToken(null, 'admin', { secret })).toBeNull();
    expect(verifySessionToken('a'.repeat(5000), 'admin', { secret })).toBeNull();
  });
});

describe('credentialFingerprint', () => {
  it('changes with the credential and is empty without one', () => {
    const a = credentialFingerprint('password-one', secret);
    expect(a).toHaveLength(22);
    expect(credentialFingerprint('password-two', secret)).not.toBe(a);
    expect(credentialFingerprint('password-one', secret)).toBe(a);
    expect(credentialFingerprint('', secret)).toBe('');
    expect(a).not.toContain('password');
  });
});

describe('sessionCookieOptions', () => {
  it('is HttpOnly, SameSite=Strict, root path, 8 hours by default', () => {
    expect(sessionCookieOptions()).toMatchObject({ httpOnly: true, sameSite: 'strict', path: '/', maxAge: SESSION_TTL_SECONDS });
    expect(sessionCookieOptions(0).maxAge).toBe(0);
  });
});
