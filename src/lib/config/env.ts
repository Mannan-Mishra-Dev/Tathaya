import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  PROVIDER_MODE: z.enum(["live", "mock", "auto"]).default("auto"),
  JWT_SECRET: z.string().min(32).optional(),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(15).max(30).default(20),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(14),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_AI_API_KEY: z.string().optional(),
  GEMINI_MODEL_FAST: z.string().default("gemini-2.0-flash"),
  GEMINI_MODEL_QUALITY: z.string().default("gemini-2.0-pro"),
  GOOGLE_FACT_CHECK_API_KEY: z.string().optional(),
  CROSSREF_EVIDENCE_ENABLED: z.enum(["true", "false"]).default("false"),
  NEWS_API_KEY: z.string().optional(),
  SEARCH_API_KEY: z.string().optional(),
  YOUTUBE_DATA_API_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().email().default("verify@tathya.io"),
  SCORING_VERSION: z.string().default("1.0.0"),
  RATE_LIMIT_ANONYMOUS_DAILY: z.coerce.number().int().positive().default(5),
  RATE_LIMIT_REGISTERED_DAILY: z.coerce.number().int().positive().default(30),
  NEXT_PUBLIC_GA_ID: z.string().optional(),
  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;
  cachedEnv = envSchema.parse(process.env);
  return cachedEnv;
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function hasRedis(): boolean {
  return Boolean(
    process.env.REDIS_URL ||
      (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}
