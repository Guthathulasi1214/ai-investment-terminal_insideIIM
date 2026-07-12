import { env } from '../../config/env.js';
import { logger } from '../logger.js';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

// Simple TTL cache used across all data tools to avoid repeat Yahoo Finance / Tavily calls
export class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private readonly ttlMs: number;

  constructor(ttlMs?: number) {
    this.ttlMs = ttlMs ?? env.CACHE_TTL_MS;
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    logger.debug({ key }, 'Cache hit');
    return entry.value;
  }

  set<T>(key: string, value: T): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  invalidate(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

export const globalCache = new MemoryCache();
