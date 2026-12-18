// Load .env before any validation (does not override variables already set)
import "dotenv/config";
import { z } from "zod";

/** Duration strings like "15m", "2h", "30d" (used by jose for JWT lifetimes). */
const ttlString = z
  .string()
  .regex(/^\d+[smhd]$/, 'must be a duration such as "15m", "2h" or "30d"');

/** Secrets must be long enough to be resistant to brute force. */
const secret = z.string().min(32, "must be at least 32 characters");

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

    // Authentication (Phase 3)
    JWT_ACCESS_SECRET: secret,
    JWT_REFRESH_SECRET: secret,
    ACCESS_TOKEN_TTL: ttlString.default("15m"),
    REFRESH_TOKEN_TTL: ttlString.default("30d"),
    ACCESS_COOKIE_NAME: z.string().min(1).default("tt_access"),
    REFRESH_COOKIE_NAME: z.string().min(1).default("tt_refresh"),
    AUTH_COOKIE_PATH: z.string().min(1).default("/api/auth"),
    AUTH_COOKIE_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AUTH_COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  })
  .superRefine((value, ctx) => {
    if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_REFRESH_SECRET"],
        message: "must differ from JWT_ACCESS_SECRET",
      });
    }
    if (value.AUTH_COOKIE_SAMESITE === "none" && !value.AUTH_COOKIE_SECURE) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_COOKIE_SECURE"],
        message: 'must be "true" when AUTH_COOKIE_SAMESITE is "none"',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Parse and validate a raw environment. Fails fast with a clear report
 * when configuration is missing or invalid — never prints secret values.
 */
export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(raw);

  if (!parsed.success) {
    console.error("Invalid environment configuration:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    process.exit(1);
  }

  return parsed.data;
}

/** Validated application environment (singleton, validated at startup). */
export const env: AppEnv = loadEnv();
