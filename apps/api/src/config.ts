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
  SESSION_SECRET: z.string().min(32).optional(),
  EMAIL_TRANSPORT: z.enum(["console", "smtp"]).optional(),
  EMAIL_FROM: z.string().min(3).default("LifeCost <no-reply@lifecost.local>"),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).default(587),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
});

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
}

export interface ApiConfig {
  environment: "development" | "test" | "production";
  logLevel: z.infer<typeof logLevelSchema>;
  host: string;
  port: number;
  webOrigin?: string;
  databaseUrl?: string;
  /** Base URL used for links in emails (verification, password reset). */
  publicWebUrl: string;
  sessionSecret?: string;
  /** "console" writes emails to the log (development only); "smtp" sends them. */
  emailTransport: "console" | "smtp";
  emailFrom: string;
  smtp?: SmtpConfig;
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

  const data = parsed.data;
  const emailTransport =
    data.EMAIL_TRANSPORT ?? (data.SMTP_HOST ? "smtp" : "console");

  if (emailTransport === "smtp" && !data.SMTP_HOST) {
    throw new Error(
      "Invalid API configuration: SMTP_HOST is required when EMAIL_TRANSPORT=smtp",
    );
  }
  if (data.NODE_ENV === "production") {
    if (emailTransport !== "smtp") {
      throw new Error(
        "Invalid API configuration: production needs EMAIL_TRANSPORT=smtp (the console transport prints verification links to the log).",
      );
    }
    if (!data.SESSION_SECRET) {
      throw new Error(
        "Invalid API configuration: SESSION_SECRET (32+ characters) is required in production.",
      );
    }
  }

  return {
    environment: data.NODE_ENV,
    logLevel: data.LOG_LEVEL,
    host: data.API_HOST,
    port: data.API_PORT,
    publicWebUrl: (data.WEB_ORIGIN ?? "http://localhost:5173").replace(
      /\/+$/,
      "",
    ),
    emailTransport,
    emailFrom: data.EMAIL_FROM,
    ...(data.WEB_ORIGIN ? { webOrigin: data.WEB_ORIGIN } : {}),
    ...(data.DATABASE_URL ? { databaseUrl: data.DATABASE_URL } : {}),
    ...(data.SESSION_SECRET ? { sessionSecret: data.SESSION_SECRET } : {}),
    ...(emailTransport === "smtp" && data.SMTP_HOST
      ? {
          smtp: {
            host: data.SMTP_HOST,
            port: data.SMTP_PORT,
            secure: data.SMTP_SECURE,
            ...(data.SMTP_USER ? { user: data.SMTP_USER } : {}),
            ...(data.SMTP_PASSWORD ? { password: data.SMTP_PASSWORD } : {}),
          },
        }
      : {}),
  };
}
