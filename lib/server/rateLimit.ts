export type RateLimitConfig = {
  windowMs: number;
  maxRequests: number;
  cooldownMs?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

export class SlidingWindowRateLimiter {
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly cooldownMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(config: RateLimitConfig) {
    this.windowMs = config.windowMs;
    this.maxRequests = config.maxRequests;
    this.cooldownMs = config.cooldownMs ?? 0;
  }

  check(key: string, now = Date.now()): RateLimitResult {
    this.pruneStale(now);

    const cutoff = now - this.windowMs;
    const timestamps = (this.buckets.get(key) ?? []).filter((t) => t > cutoff);

    if (this.cooldownMs > 0 && timestamps.length > 0) {
      const lastTimestamp = timestamps[timestamps.length - 1];
      const elapsed = now - lastTimestamp;
      if (elapsed < this.cooldownMs) {
        const retryAfterSec = Math.max(1, Math.ceil((this.cooldownMs - elapsed) / 1000));
        this.buckets.set(key, timestamps);
        return {
          allowed: false,
          remaining: Math.max(0, this.maxRequests - timestamps.length),
          retryAfterSec,
        };
      }
    }

    if (timestamps.length >= this.maxRequests) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, timestamps);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec,
      };
    }

    timestamps.push(now);
    this.buckets.set(key, timestamps);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - timestamps.length),
      retryAfterSec: 0,
    };
  }

  reset(key?: string) {
    if (key === undefined) {
      this.buckets.clear();
      return;
    }
    this.buckets.delete(key);
  }

  private pruneStale(now: number) {
    if (this.buckets.size < 256) return;
    const cutoff = now - this.windowMs;
    for (const [bucketKey, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        this.buckets.delete(bucketKey);
      } else {
        this.buckets.set(bucketKey, active);
      }
    }
  }
}

export function getClientIp(headers: Record<string, string | undefined>): string {
  const forwarded = headers["x-forwarded-for"] || headers["X-Forwarded-For"];
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp =
    headers["cf-connecting-ip"] ||
    headers["CF-Connecting-IP"] ||
    headers["x-real-ip"] ||
    headers["X-Real-IP"];
  if (realIp?.trim()) {
    return realIp.trim();
  }

  return "unknown";
}

export const otpRequestIpLimiter = new SlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  cooldownMs: 30 * 1000,
});

export const otpRequestGlobalLimiter = new SlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  cooldownMs: 15 * 1000,
});

export const otpValidateIpLimiter = new SlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

export const otpValidateGlobalLimiter = new SlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
});

export const contactIpLimiter = new SlidingWindowRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  cooldownMs: 15 * 1000,
});

export function resetAllRateLimiters() {
  otpRequestIpLimiter.reset();
  otpRequestGlobalLimiter.reset();
  otpValidateIpLimiter.reset();
  otpValidateGlobalLimiter.reset();
  contactIpLimiter.reset();
}
