export class RateLimiter {
  private cache = new Map<string, { count: number; expiresAt: number }>();

  /**
   * Simple rate limiter using a sliding window.
   * @param key Identifier for the user/IP/API key
   * @param limit Max requests allowed within the window
   * @param windowMs Window duration in milliseconds
   * @returns boolean true if allowed, false if rate limited
   */
  public isAllowed(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const record = this.cache.get(key);

    if (record) {
      if (now > record.expiresAt) {
        // Window expired, reset
        this.cache.set(key, { count: 1, expiresAt: now + windowMs });
        return true;
      }
      
      if (record.count >= limit) {
        return false; // Rate limited
      }

      record.count++;
      return true;
    }

    // New record
    this.cache.set(key, { count: 1, expiresAt: now + windowMs });
    
    // Cleanup periodically to prevent memory leaks in the map
    if (this.cache.size > 1000) {
      this.cleanup(now);
    }

    return true;
  }

  private cleanup(now: number) {
    for (const [key, record] of this.cache.entries()) {
      if (now > record.expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}

export const globalRateLimiter = new RateLimiter();
