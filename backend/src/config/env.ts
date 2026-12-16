// Load .env before any validation (does not override variables already set)
import "dotenv/config";
import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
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
