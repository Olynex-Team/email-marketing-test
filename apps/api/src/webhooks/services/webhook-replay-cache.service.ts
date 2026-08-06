import { Injectable, Logger } from '@nestjs/common';

interface CacheEntry {
  expiresAt: number;
}

@Injectable()
export class WebhookReplayCacheService {
  private readonly logger = new Logger(WebhookReplayCacheService.name);
  private readonly memoryCache = new Map<string, CacheEntry>();
  private readonly defaultTtlSeconds = 3600; // 1 hour TTL for webhook deduplication/replay check

  constructor() {
    // Periodic sweep of expired memory entries every 5 minutes
    setInterval(() => this.sweepExpired(), 5 * 60 * 1000).unref();
  }

  /**
   * Generates a cache key for an incoming provider event
   */
  private buildKey(provider: string, eventId: string): string {
    return `webhook:replay:${provider.toLowerCase()}:${eventId}`;
  }

  /**
   * Checks if an event ID has already been seen.
   * If not seen, records it with the specified TTL and returns false (not duplicate).
   * If already seen and not expired, returns true (is replay/duplicate).
   */
  async isReplay(
    provider: string,
    eventId: string,
    ttlSeconds = this.defaultTtlSeconds,
  ): Promise<boolean> {
    if (!eventId) {
      return false; // Cannot check replay without an event ID
    }

    const key = this.buildKey(provider, eventId);
    const now = Date.now();

    const existing = this.memoryCache.get(key);
    if (existing) {
      if (existing.expiresAt > now) {
        this.logger.warn(`Replay detected for ${provider} event: ${eventId}`);
        return true;
      }
      this.memoryCache.delete(key);
    }

    // Set new entry
    this.memoryCache.set(key, {
      expiresAt: now + ttlSeconds * 1000,
    });

    return false;
  }

  /**
   * Manually record an event ID as processed
   */
  async recordSeen(
    provider: string,
    eventId: string,
    ttlSeconds = this.defaultTtlSeconds,
  ): Promise<void> {
    if (!eventId) return;
    const key = this.buildKey(provider, eventId);
    this.memoryCache.set(key, {
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Sweep expired memory keys to prevent memory leak
   */
  private sweepExpired() {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.expiresAt <= now) {
        this.memoryCache.delete(key);
      }
    }
  }

  /**
   * Clear cache (useful in tests)
   */
  clear() {
    this.memoryCache.clear();
  }

  /**
   * Get total cached items count
   */
  get size(): number {
    return this.memoryCache.size;
  }
}
