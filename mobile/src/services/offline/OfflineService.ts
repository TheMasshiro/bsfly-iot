import { network } from "@/platform/network";
import { storage } from "@/platform/storage";

const CACHE_PREFIX = "bsfly_cache_";
const CACHE_EXPIRY = 24 * 60 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export const offlineService = {
  getOnlineStatus(): boolean {
    return network.isOnline();
  },

  subscribe(callback: (online: boolean) => void): () => void {
    return network.subscribe(callback);
  },

  set<T>(key: string, data: T): void {
    try {
      const entry: CacheEntry<T> = { data, timestamp: Date.now() };
      storage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
    } catch {
      return;
    }
  },

  get<T>(key: string): T | null {
    try {
      const item = storage.getItem(CACHE_PREFIX + key);
      if (!item) return null;

      const entry: CacheEntry<T> = JSON.parse(item);
      if (Date.now() - entry.timestamp > CACHE_EXPIRY) {
        storage.removeItem(CACHE_PREFIX + key);
        return null;
      }
      return entry.data;
    } catch {
      return null;
    }
  },

  remove(key: string): void {
    storage.removeItem(CACHE_PREFIX + key);
  },

  clear(): void {
    storage.keys()
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => storage.removeItem(key));
  },
};
