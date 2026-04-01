import type { CacheEntry } from "./types.js";

// ─── Rate Limiter ────────────────────────────────────────────────────────────

interface RateLimiterConfig {
    maxRequestsPerSecond: number;
}

class RateLimiter {
    private tokens: number;
    private maxTokens: number;
    private lastRefill: number;
    private refillRate: number; // tokens per ms

    constructor(config: RateLimiterConfig) {
        this.maxTokens = config.maxRequestsPerSecond;
        this.tokens = this.maxTokens;
        this.lastRefill = Date.now();
        this.refillRate = config.maxRequestsPerSecond / 1000;
    }

    async acquire(): Promise<void> {
        this.refill();
        if (this.tokens >= 1) {
            this.tokens -= 1;
            return;
        }
        // Wait for a token to become available
        const waitMs = Math.ceil((1 - this.tokens) / this.refillRate);
        await sleep(waitMs);
        this.refill();
        this.tokens -= 1;
    }

    private refill(): void {
        const now = Date.now();
        const elapsed = now - this.lastRefill;
        this.tokens = Math.min(this.maxTokens, this.tokens + elapsed * this.refillRate);
        this.lastRefill = now;
    }
}

// ─── Cache ───────────────────────────────────────────────────────────────────

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

class MemoryCache {
    private store = new Map<string, CacheEntry<unknown>>();

    get<T>(key: string): T | undefined {
        const entry = this.store.get(key) as CacheEntry<T> | undefined;
        if (!entry) return undefined;
        if (Date.now() - entry.timestamp > entry.ttl_ms) {
            this.store.delete(key);
            return undefined;
        }
        return entry.data;
    }

    set<T>(key: string, data: T, ttlMs: number = DEFAULT_CACHE_TTL_MS): void {
        this.store.set(key, { data, timestamp: Date.now(), ttl_ms: ttlMs });
    }

    clear(): void {
        this.store.clear();
    }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildCacheKey(url: string, params?: Record<string, string>): string {
    const sortedParams = params
        ? Object.entries(params)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join("&")
        : "";
    return `${url}?${sortedParams}`;
}

// ─── HTTP Client ─────────────────────────────────────────────────────────────

export interface HttpClientConfig {
    maxRequestsPerSecond: number;
    maxRetries: number;
    timeoutMs: number;
    cacheTtlMs: number;
}

const SNCF_CONFIG: HttpClientConfig = {
    maxRequestsPerSecond: 10,
    maxRetries: 3,
    timeoutMs: 30_000,
    cacheTtlMs: DEFAULT_CACHE_TTL_MS,
};

const TRENITALIA_CONFIG: HttpClientConfig = {
    maxRequestsPerSecond: 1,
    maxRetries: 3,
    timeoutMs: 30_000,
    cacheTtlMs: DEFAULT_CACHE_TTL_MS,
};

export class HttpClient {
    private rateLimiter: RateLimiter;
    private cache: MemoryCache;
    private config: HttpClientConfig;

    constructor(config: HttpClientConfig) {
        this.config = config;
        this.rateLimiter = new RateLimiter({ maxRequestsPerSecond: config.maxRequestsPerSecond });
        this.cache = new MemoryCache();
    }

    async get<T>(url: string, params?: Record<string, string>, useCache = true): Promise<T> {
        const cacheKey = buildCacheKey(url, params);

        if (useCache) {
            const cached = this.cache.get<T>(cacheKey);
            if (cached !== undefined) {
                return cached;
            }
        }

        let lastError: Error | null = null;

        for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
            if (attempt > 0) {
                const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 10_000);
                await sleep(backoffMs);
            }

            await this.rateLimiter.acquire();

            try {
                const queryString = params
                    ? "?" + new URLSearchParams(params).toString()
                    : "";
                const fullUrl = `${url}${queryString}`;

                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

                try {
                    const response = await fetch(fullUrl, {
                        method: "GET",
                        headers: {
                            Accept: "application/json",
                            "User-Agent": "mcp-vacation-planner/1.0",
                        },
                        signal: controller.signal,
                    });

                    if (response.status === 429 || response.status === 503) {
                        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
                        continue; // retry
                    }

                    if (!response.ok) {
                        const body = await response.text().catch(() => "");
                        throw new Error(`HTTP ${response.status}: ${body || response.statusText}`);
                    }

                    const data = (await response.json()) as T;
                    if (useCache) {
                        this.cache.set(cacheKey, data, this.config.cacheTtlMs);
                    }
                    return data;
                } finally {
                    clearTimeout(timeout);
                }
            } catch (error) {
                if (error instanceof DOMException && error.name === "AbortError") {
                    lastError = new Error(`Request timed out after ${this.config.timeoutMs}ms`);
                } else if (error instanceof Error) {
                    lastError = error;
                } else {
                    lastError = new Error(String(error));
                }

                // Only retry on retryable errors
                const isRetryable =
                    lastError.message.includes("429") ||
                    lastError.message.includes("503") ||
                    lastError.message.includes("timed out") ||
                    lastError.message.includes("ECONNRESET") ||
                    lastError.message.includes("ECONNREFUSED");

                if (!isRetryable) {
                    throw lastError;
                }
            }
        }

        throw lastError ?? new Error("Request failed after all retries");
    }

    async post<T>(url: string, body: unknown): Promise<T> {
        await this.rateLimiter.acquire();

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "User-Agent": "mcp-vacation-planner/1.0",
                },
                body: JSON.stringify(body),
                signal: controller.signal,
            });

            if (!response.ok) {
                const text = await response.text().catch(() => "");
                throw new Error(`HTTP ${response.status}: ${text || response.statusText}`);
            }

            return (await response.json()) as T;
        } finally {
            clearTimeout(timeout);
        }
    }

    clearCache(): void {
        this.cache.clear();
    }
}

// ─── Singleton Instances ─────────────────────────────────────────────────────

let sncfClient: HttpClient | null = null;
let trenitaliaClient: HttpClient | null = null;

export function getSncfHttpClient(): HttpClient {
    if (!sncfClient) {
        sncfClient = new HttpClient(SNCF_CONFIG);
    }
    return sncfClient;
}

export function getTrenitaliaHttpClient(): HttpClient {
    if (!trenitaliaClient) {
        trenitaliaClient = new HttpClient(TRENITALIA_CONFIG);
    }
    return trenitaliaClient;
}
