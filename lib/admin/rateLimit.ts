/**
 * Login rate limiting for the admin panel and the corner author panel.
 *
 * Two counters per scope:
 *  - per client IP (only the IP: a key that also contains the path would allow unlimited guesses
 *    by varying the URL), blocked for `blockMs` after `maxAttemptsPerIp` failures in `windowMs`;
 *  - one global counter across all IPs, a temporary lockout after `globalMaxFailures` failures in
 *    `globalWindowMs` (stops a distributed guessing run).
 * Only login attempts consume attempts; checking an existing session cookie is free.
 *
 * Storage is pluggable: `DbAttemptStore` (table admin_auth_attempts) behind a
 * `ResilientAttemptStore` that falls back to process memory whenever the database is unavailable.
 */

export interface AttemptBucket {
  attempts: number;
  windowStartedAt: number;
  blockedUntil: number;
}

export interface AttemptStore {
  get(key: string): Promise<AttemptBucket | null>;
  set(key: string, bucket: AttemptBucket): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface LoginRateLimitConfig {
  maxAttemptsPerIp: number;
  windowMs: number;
  blockMs: number;
  globalMaxFailures: number;
  globalWindowMs: number;
  globalBlockMs: number;
}

export const DEFAULT_LOGIN_RATE_LIMIT: LoginRateLimitConfig = {
  maxAttemptsPerIp: 12,
  windowMs: 15 * 60 * 1000,
  blockMs: 30 * 60 * 1000,
  globalMaxFailures: 50,
  globalWindowMs: 15 * 60 * 1000,
  globalBlockMs: 15 * 60 * 1000,
};

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
  reason?: 'ip' | 'global';
}

export class MemoryAttemptStore implements AttemptStore {
  private readonly buckets = new Map<string, AttemptBucket>();

  constructor(private readonly maxEntries = 5000) {}

  async get(key: string): Promise<AttemptBucket | null> {
    const bucket = this.buckets.get(key);
    return bucket ? { ...bucket } : null;
  }

  async set(key: string, bucket: AttemptBucket): Promise<void> {
    if (!this.buckets.has(key) && this.buckets.size >= this.maxEntries) this.prune();
    this.buckets.set(key, { ...bucket });
  }

  async delete(key: string): Promise<void> {
    this.buckets.delete(key);
  }

  /** Drops expired buckets first, then the oldest ones, so memory stays bounded. */
  private prune(): void {
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (bucket.blockedUntil < now && bucket.windowStartedAt + 60 * 60 * 1000 < now) this.buckets.delete(key);
    }
    while (this.buckets.size >= this.maxEntries) {
      const oldest = this.buckets.keys().next().value;
      if (oldest === undefined) break;
      this.buckets.delete(oldest);
    }
  }
}

/** Uses `primary` while it works; on any error falls back to `fallback` for that call. */
export class ResilientAttemptStore implements AttemptStore {
  private warned = false;

  constructor(
    private readonly primary: AttemptStore,
    private readonly fallback: AttemptStore = new MemoryAttemptStore(),
  ) {}

  private warn(error: unknown) {
    if (this.warned) return;
    this.warned = true;
    console.warn('[admin-rate-limit] attempt store unavailable, using memory fallback:', (error as Error)?.message || error);
  }

  async get(key: string) {
    try {
      return await this.primary.get(key);
    } catch (error) {
      this.warn(error);
      return this.fallback.get(key);
    }
  }

  async set(key: string, bucket: AttemptBucket) {
    try {
      await this.primary.set(key, bucket);
    } catch (error) {
      this.warn(error);
      await this.fallback.set(key, bucket);
    }
  }

  async delete(key: string) {
    try {
      await this.primary.delete(key);
    } catch (error) {
      this.warn(error);
      await this.fallback.delete(key);
    }
  }
}

function freshBucket(now: number): AttemptBucket {
  return { attempts: 0, windowStartedAt: now, blockedUntil: 0 };
}

function retryAfter(until: number, now: number): number {
  return Math.max(1, Math.ceil((until - now) / 1000));
}

export class LoginRateLimiter {
  constructor(
    private readonly scope: string,
    private readonly store: AttemptStore,
    private readonly config: LoginRateLimitConfig = DEFAULT_LOGIN_RATE_LIMIT,
    private readonly keyForIp: (ip: string) => string = (ip) => ip,
  ) {}

  ipKey(ip: string): string {
    return `${this.scope}:ip:${this.keyForIp(ip)}`;
  }

  globalKey(): string {
    return `${this.scope}:global`;
  }

  /** Whether a login attempt from `ip` may be evaluated right now. Does not consume an attempt. */
  async check(ip: string, now: number = Date.now()): Promise<RateLimitDecision> {
    const [globalBucket, ipBucket] = await Promise.all([this.store.get(this.globalKey()), this.store.get(this.ipKey(ip))]);
    if (globalBucket && globalBucket.blockedUntil > now) {
      return { allowed: false, retryAfterSeconds: retryAfter(globalBucket.blockedUntil, now), reason: 'global' };
    }
    if (ipBucket && ipBucket.blockedUntil > now) {
      return { allowed: false, retryAfterSeconds: retryAfter(ipBucket.blockedUntil, now), reason: 'ip' };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  /** Counts a failed login for the IP and for the global counter; may start a block. */
  async registerFailure(ip: string, now: number = Date.now()): Promise<void> {
    await Promise.all([
      this.bump(this.ipKey(ip), now, this.config.windowMs, this.config.maxAttemptsPerIp, this.config.blockMs),
      this.bump(this.globalKey(), now, this.config.globalWindowMs, this.config.globalMaxFailures, this.config.globalBlockMs),
    ]);
  }

  /** A successful login clears the IP counter (the global counter keeps running). */
  async reset(ip: string): Promise<void> {
    await this.store.delete(this.ipKey(ip));
  }

  private async bump(key: string, now: number, windowMs: number, max: number, blockMs: number) {
    const current = await this.store.get(key);
    const bucket = !current || current.windowStartedAt + windowMs <= now ? freshBucket(now) : current;
    if (current && current.blockedUntil > now) bucket.blockedUntil = current.blockedUntil;
    bucket.attempts += 1;
    if (bucket.attempts >= max) {
      bucket.blockedUntil = Math.max(bucket.blockedUntil, now + blockMs);
    }
    await this.store.set(key, bucket);
  }
}
