import { Redis as UpstashRedis } from "@upstash/redis";
import Redis from "ioredis";
import { hasRedis } from "@/lib/config/env";

export interface RedisClient {
  ping(): Promise<string>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, options?: { ex?: number }): Promise<void>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
  del(key: string): Promise<void>;
}

class UpstashAdapter implements RedisClient {
  constructor(private client: UpstashRedis) {}

  async ping(): Promise<string> {
    const result = await this.client.ping();
    return typeof result === "string" ? result : "PONG";
  }

  async get(key: string): Promise<string | null> {
    const value = await this.client.get<string>(key);
    return value ?? null;
  }

  async set(key: string, value: string, options?: { ex?: number }): Promise<void> {
    if (options?.ex) {
      await this.client.set(key, value, { ex: options.ex });
      return;
    }
    await this.client.set(key, value);
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, seconds: number): Promise<void> {
    await this.client.expire(key, seconds);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }
}

class IoredisAdapter implements RedisClient {
  constructor(private client: Redis) {}

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, options?: { ex?: number }): Promise<void> {
    if (options?.ex) {
      await this.client.set(key, value, "EX", options.ex);
      return;
    }
    await this.client.set(key, value);
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, seconds: number): Promise<void> {
    await this.client.expire(key, seconds);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }
}

class NoopRedis implements RedisClient {
  async ping(): Promise<string> {
    throw new Error("Redis is not configured");
  }
  async get(): Promise<string | null> {
    return null;
  }
  async set(): Promise<void> {}
  async incr(): Promise<number> {
    return 0;
  }
  async expire(): Promise<void> {}
  async del(): Promise<void> {}
}

let cachedClient: RedisClient | null = null;

export function getRedis(): RedisClient {
  if (cachedClient) return cachedClient;

  const restUrl = process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (restUrl && restToken) {
    cachedClient = new UpstashAdapter(new UpstashRedis({ url: restUrl, token: restToken }));
    return cachedClient;
  }

  const redisUrl = process.env.REDIS_URL;
  if (redisUrl?.startsWith("redis://") || redisUrl?.startsWith("rediss://")) {
    cachedClient = new IoredisAdapter(new Redis(redisUrl, { maxRetriesPerRequest: 1, lazyConnect: true }));
    return cachedClient;
  }

  cachedClient = new NoopRedis();
  return cachedClient;
}

export function isRedisConfigured(): boolean {
  return hasRedis();
}
