import { z } from "zod";

const logLevelSchema = z.enum([
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
]);

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  LOG_LEVEL: logLevelSchema.default("info"),
  API_HOST: z.string().min(1).default("0.0.0.0"),
  API_PORT: z.coerce.number().int().positive().max(65535).default(4000),
  WEB_ORIGIN: z.string().min(1).optional(),
  DATABASE_URL: z.string().min(1).optional(),
});

export interface ApiConfig {
  environment: "development" | "test" | "production";
  logLevel: z.infer<typeof logLevelSchema>;
  host: string;
  port: number;
  webOrigin?: string;
  databaseUrl?: string;
}

/**
 * Validates process configuration at startup. Fails fast with a readable
 * message instead of letting the process run with a half-valid config.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const parsed = envSchema.safeParse(env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid API configuration: ${issues}`);
  }

  return {
    environment: parsed.data.NODE_ENV,
    logLevel: parsed.data.LOG_LEVEL,
    host: parsed.data.API_HOST,
    port: parsed.data.API_PORT,
    ...(parsed.data.WEB_ORIGIN ? { webOrigin: parsed.data.WEB_ORIGIN } : {}),
    ...(parsed.data.DATABASE_URL
      ? { databaseUrl: parsed.data.DATABASE_URL }
      : {}),
  };
}
