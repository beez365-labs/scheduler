import { Injectable, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Memory management service for optimizing performance and preventing memory leaks
 */
@Injectable({
  providedIn: 'root'
})
export class MemoryManagementService implements OnDestroy {
  private static readonly CACHE_SIZE_LIMIT = 100;
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private cacheRegistry = new Map<string, {
    data: any;
    timestamp: number;
    ttl: number;
  }>();

  private destroy$ = new Subject<void>();

  constructor() {
    // Run cleanup every minute
    setInterval(() => this.cleanupExpiredCache(), 60000);
  }

  /**
   * Cache data with TTL (Time To Live)
   */
  setCache<T>(key: string, data: T, ttl: number = MemoryManagementService.CACHE_TTL): void {
    // Remove oldest entries if cache is full
    if (this.cacheRegistry.size >= MemoryManagementService.CACHE_SIZE_LIMIT) {
      this.removeOldestCacheEntry();
    }

    this.cacheRegistry.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  /**
   * Get cached data if not expired
   */
  getCache<T>(key: string): T | null {
    const entry = this.cacheRegistry.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cacheRegistry.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Clear specific cache entry
   */
  clearCache(key: string): void {
    this.cacheRegistry.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clearAllCache(): void {
    this.cacheRegistry.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.cacheRegistry.size,
      maxSize: MemoryManagementService.CACHE_SIZE_LIMIT
    };
  }

  /**
   * Throttle function execution
   */
  throttle<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let lastExecTime = 0;

    return (...args: Parameters<T>) => {
      const currentTime = Date.now();

      if (currentTime - lastExecTime > delay) {
        func(...args);
        lastExecTime = currentTime;
      } else {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
          func(...args);
          lastExecTime = Date.now();
        }, delay - (currentTime - lastExecTime));
      }
    };
  }

  /**
   * Debounce function execution
   */
  debounce<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    return (...args: Parameters<T>) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      timeoutId = setTimeout(() => func(...args), delay);
    };
  }

  /**
   * Create a destroyer subject for subscription cleanup
   */
  createDestroyer(): Subject<void> {
    return new Subject<void>();
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupExpiredCache(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    this.cacheRegistry.forEach((entry, key) => {
      if (now - entry.timestamp > entry.ttl) {
        expiredKeys.push(key);
      }
    });

    expiredKeys.forEach(key => this.cacheRegistry.delete(key));
  }

  /**
   * Remove oldest cache entry when cache is full
   */
  private removeOldestCacheEntry(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    this.cacheRegistry.forEach((entry, key) => {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.cacheRegistry.delete(oldestKey);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.clearAllCache();
  }
}
