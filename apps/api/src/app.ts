import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import {
  type ApiErrorResponse,
  emailOnlyRequestSchema,
  type HealthPayload,
  loginRequestSchema,
  profileUpdateRequestSchema,
  registerRequestSchema,
  resetPasswordRequestSchema,
  verifyEmailRequestSchema,
} from "@lifecost/contracts";
import { checkDatabase } from "@lifecost/db";
import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import { ZodError } from "zod";
import {
  AuthService,
  parseCookies,
  RESET_TOKEN_TTL_MINUTES,
  sessionCookieName,
  VERIFY_TOKEN_TTL_HOURS,
} from "./auth.js";
import { calculate } from "./calculator.js";
import type { ApiConfig } from "./config.js";
import { currencies } from "./data/currencies.js";
import { sampleFxRates } from "./data/sample.js";
import {
  alreadyRegisteredEmail,
  passwordResetEmail,
  verificationEmail,
} from "./email-templates.js";
import { createMailer, type Mailer } from "./mailer.js";
import { RateLimiter } from "./rate-limit.js";
import { createSampleRepository, SAMPLE_PROVENANCE } from "./repository.js";

export interface BuildAppOptions {
  /** Replaces the configured mailer (tests read emails from a MemoryMailer). */
  mailer?: Mailer;
  /** Clock for sessions and email links (tests move time forward). */
  now?: () => number;
  /** Set to false to switch off rate limiting (tests only). */
  rateLimit?: boolean;
}

export const SERVICE_NAME = "lifecost-api";
export const SERVICE_VERSION = "0.2.0";

function toErrorEnvelope(
  code: string,
  message: string,
  requestId: string,
  details: ApiErrorResponse["error"]["details"] = [],
): ApiErrorResponse {
  return { error: { code, message, details, requestId } };
}

function readStatusCode(error: unknown): number {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const value = (error as { statusCode?: unknown }).statusCode;
    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 400 &&
      value <= 599
    ) {
      return value;
    }
  }
  return 500;
}

function readErrorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const value = (error as { code?: unknown }).code;
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  }
  return "REQUEST_ERROR";
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return "Request failed";
}

function buildHealthPayload(config: ApiConfig): HealthPayload {
  return {
    status: "ok",
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(3)),
    environment: config.environment,
    dependencies: [
      {
        name: "database",
        status: config.databaseUrl ? "not_checked" : "not_configured",
        detail: config.databaseUrl
          ? "DATABASE_URL is set; API routes currently serve the committed sample dataset."
          : "DATABASE_URL is not set; serving the committed sample dataset.",
      },
      {
        name: "dataset",
        status: "ok",
        detail:
          "Editorial cost estimates (not observed market prices). See /api/v1/meta/provenance.",
      },
    ],
  };
}

function validationError(
  reply: FastifyReply,
  request: FastifyRequest,
  message: string,
): FastifyReply {
  return reply
    .code(400)
    .send(toErrorEnvelope("VALIDATION_ERROR", message, String(request.id)));
}

function unauthorized(
  reply: FastifyReply,
  request: FastifyRequest,
): FastifyReply {
  return reply
    .code(401)
    .send(
      toErrorEnvelope("UNAUTHORIZED", "Sign in required.", String(request.id)),
    );
}

export async function buildApp(
  config: ApiConfig,
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      config.environment === "test"
        ? false
        : {
            level: config.logLevel,
            redact: ["req.headers.authorization", "req.headers.cookie"],
          },
    genReqId: (request) => {
      const header = request.headers["x-request-id"];
      if (typeof header === "string" && header.trim().length > 0) {
        return header;
      }
      return randomUUID();
    },
    bodyLimit: 1024 * 1024,
  });

  const repository = createSampleRepository();
  const auth = new AuthService({
    ...(config.sessionSecret ? { secret: config.sessionSecret } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  const mailer =
    options.mailer ??
    createMailer(config, (obj, message) => app.log.info(obj, message));
  const secureCookie = config.environment === "production";

  // Development convenience: with the console mailer the API also returns the
  // link it just "emailed", so the flow can be tried without a mail server.
  const exposeDevLinks =
    config.environment === "development" && mailer.kind === "console";

  const rateLimitEnabled = options.rateLimit !== false;
  const clock = options.now ? { now: options.now } : {};
  const limiters = {
    loginByIp: new RateLimiter({ windowMs: 15 * 60_000, max: 40, ...clock }),
    loginByEmail: new RateLimiter({ windowMs: 15 * 60_000, max: 10, ...clock }),
    register: new RateLimiter({ windowMs: 60 * 60_000, max: 10, ...clock }),
    emailByIp: new RateLimiter({ windowMs: 60 * 60_000, max: 8, ...clock }),
    emailByAddress: new RateLimiter({
      windowMs: 60 * 60_000,
      max: 3,
      ...clock,
    }),
    tokens: new RateLimiter({ windowMs: 60 * 60_000, max: 30, ...clock }),
  };

  /** Returns a 429 reply when any limiter is exceeded, otherwise null. */
  function rateLimited(
    request: FastifyRequest,
    reply: FastifyReply,
    checks: [RateLimiter, string][],
  ): FastifyReply | null {
    if (!rateLimitEnabled) return null;
    for (const [limiter, key] of checks) {
      const result = limiter.hit(key);
      if (!result.allowed) {
        reply.header("retry-after", String(result.retryAfterSeconds));
        return reply
          .code(429)
          .send(
            toErrorEnvelope(
              "RATE_LIMITED",
              "Too many attempts. Please wait a while and try again.",
              String(request.id),
            ),
          );
      }
    }
    return null;
  }

  function webLink(path: string, token?: string): string {
    const url = `${config.publicWebUrl}${path}`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  }

  function emailFailed(
    request: FastifyRequest,
    reply: FastifyReply,
    error: unknown,
  ): FastifyReply {
    request.log.error(
      { err: error instanceof Error ? error : new Error(String(error)) },
      "Could not send email",
    );
    return reply
      .code(503)
      .send(
        toErrorEnvelope(
          "EMAIL_DELIVERY_FAILED",
          "We could not send the email. Please try again in a moment.",
          String(request.id),
        ),
      );
  }

  function currentUserId(request: FastifyRequest): string | null {
    const cookies = parseCookies(request.headers.cookie);
    return auth.verifyToken(cookies[sessionCookieName()]);
  }

  function setSessionCookie(reply: FastifyReply, token: string): void {
    const parts = [
      `${sessionCookieName()}=${token}`,
      "HttpOnly",
      "SameSite=Lax",
      "Path=/",
      "Max-Age=604800",
    ];
    if (secureCookie) parts.push("Secure");
    reply.header("set-cookie", parts.join("; "));
  }

  function clearSessionCookie(reply: FastifyReply): void {
    const parts = [
      `${sessionCookieName()}=`,
      "HttpOnly",
      "SameSite=Lax",
      "Path=/",
      "Max-Age=0",
    ];
    if (secureCookie) parts.push("Secure");
    reply.header("set-cookie", parts.join("; "));
  }

  app.addHook("onSend", async (request, reply) => {
    reply.header("x-request-id", request.id);
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
    if (config.environment === "production") {
      reply.header(
        "strict-transport-security",
        "max-age=31536000; includeSubDomains",
      );
    }
  });

  if (config.webOrigin) {
    await app.register(cors, {
      origin: config.webOrigin,
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE"],
    });
  }

  app.setNotFoundHandler((request, reply) => {
    reply
      .code(404)
      .send(
        toErrorEnvelope("NOT_FOUND", "Route not found", String(request.id)),
      );
  });

  app.setErrorHandler((error: unknown, request, reply) => {
    const requestId = String(request.id);

    if (error instanceof ZodError) {
      const details = error.issues.map((issue) => ({
        field: issue.path.join(".") || undefined,
        message: issue.message,
        code: issue.code,
      }));
      reply
        .code(400)
        .send(
          toErrorEnvelope(
            "VALIDATION_ERROR",
            "Request validation failed",
            requestId,
            details,
          ),
        );
      return;
    }

    const statusCode = readStatusCode(error);

    if (statusCode >= 500) {
      request.log.error(
        { err: error instanceof Error ? error : new Error(String(error)) },
        "Unhandled request error",
      );
      reply
        .code(statusCode)
        .send(
          toErrorEnvelope("INTERNAL_ERROR", "Internal server error", requestId),
        );
      return;
    }

    reply
      .code(statusCode)
      .send(
        toErrorEnvelope(
          readErrorCode(error),
          statusCode === 404 ? "Route not found" : readErrorMessage(error),
          requestId,
        ),
      );
  });

  // Container/process health probe.
  app.get("/health", async (request, reply) => {
    reply.header("cache-control", "no-store");
    return reply.send({
      data: buildHealthPayload(config),
      meta: { requestId: String(request.id) },
    });
  });

  // Versioned API health with dependency status.
  app.get("/api/v1/health", async (request, reply) => {
    reply.header("cache-control", "no-store");
    let dbStatus = "not_checked";
    let dbDetail: string | undefined;
    if (config.databaseUrl) {
      const check = await checkDatabase();
      dbStatus = check.status;
      dbDetail = check.detail;
    }
    const payload = buildHealthPayload(config);
    payload.dependencies[0] = {
      name: "database",
      status: dbStatus as
        | "ok"
        | "degraded"
        | "unavailable"
        | "not_configured"
        | "not_checked",
      detail: dbDetail ?? "Connected to PostgreSQL database.",
    };
    return reply.send({
      data: payload,
      meta: { requestId: String(request.id) },
    });
  });

  app.get("/api/v1/meta/provenance", async (request, reply) => {
    return reply.send({
      data: {
        provenance: SAMPLE_PROVENANCE,
        datasetKind: SAMPLE_PROVENANCE.datasetKind,
        sourceName: SAMPLE_PROVENANCE.sourceName,
        quality: SAMPLE_PROVENANCE.quality,
        collectedAt: SAMPLE_PROVENANCE.collectedAt,
        note: SAMPLE_PROVENANCE.note,
        isSample: SAMPLE_PROVENANCE.isSample,
      },
      meta: { requestId: String(request.id) },
    });
  });

  /**
   * FX snapshot (dated 2026-12-03) used for the supplementary IDR column.
   * These are snapshot conversion rates, not live market quotes.
   */
  app.get("/api/v1/meta/fx", async (request, reply) => {
    return reply.send({
      data: {
        base: "USD",
        rates: sampleFxRates,
        datasetKind: SAMPLE_PROVENANCE.datasetKind,
        quality: SAMPLE_PROVENANCE.quality,
        asOf: "2026-12-03",
        note: "Snapshot conversion rates dated 2026-12-03 (local currency units per 1 USD; ECB reference rates via Frankfurter, plus open.er-api.com for VND/NGN/KES/EGP). Not live market quotes.",
      },
      meta: { requestId: String(request.id) },
    });
  });

  // M2: geography and explorer.
  app.get("/api/v1/countries", async (request, reply) => {
    const query = request.query as { q?: string };
    const data = repository.listCountries(query.q);
    return reply.send({
      data,
      meta: { requestId: String(request.id), count: data.length },
    });
  });

  app.get("/api/v1/countries/:iso2", async (request, reply) => {
    const params = request.params as { iso2: string };
    const country = repository.getCountryDetail(params.iso2);
    if (!country) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "COUNTRY_NOT_FOUND",
            `Unknown country "${params.iso2}".`,
            String(request.id),
          ),
        );
    }
    return reply.send({
      data: country,
      meta: { requestId: String(request.id) },
    });
  });

  app.get("/api/v1/cities", async (request, reply) => {
    const query = request.query as { q?: string; country?: string };
    const data = repository.listCities(query.q, query.country);
    return reply.send({
      data,
      meta: { requestId: String(request.id), count: data.length },
    });
  });

  app.get("/api/v1/cities/:slug", async (request, reply) => {
    const params = request.params as { slug: string };
    const city = repository.getCityDetail(params.slug);
    if (!city) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "CITY_NOT_FOUND",
            `Unknown city "${params.slug}".`,
            String(request.id),
          ),
        );
    }
    return reply.send({ data: city, meta: { requestId: String(request.id) } });
  });

  app.get("/api/v1/categories", async (request, reply) => {
    const data = repository.listCategories();
    return reply.send({
      data,
      meta: { requestId: String(request.id), count: data.length },
    });
  });

  app.get("/api/v1/measurements", async (request, reply) => {
    const data = repository.listMeasurements();
    return reply.send({
      data,
      meta: { requestId: String(request.id), count: data.length },
    });
  });

  // M4: comparison.
  app.get("/api/v1/compare", async (request, reply) => {
    const query = request.query as { base?: string; target?: string };
    if (!query.base || !query.target) {
      return validationError(
        reply,
        request,
        "Provide both `base` and `target` city slugs.",
      );
    }
    if (query.base.toLowerCase() === query.target.toLowerCase()) {
      return validationError(
        reply,
        request,
        "Choose two different cities to compare.",
      );
    }
    const result = repository.compare(query.base, query.target);
    if (!result) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "CITY_NOT_FOUND",
            "One or both cities are unknown.",
            String(request.id),
          ),
        );
    }
    return reply.send({
      data: result,
      meta: { requestId: String(request.id) },
    });
  });

  // M5: salary simulation.
  app.post("/api/v1/calculate", async (request, reply) => {
    const body = request.body as
      | {
          citySlug?: unknown;
          monthlyNetIncome?: unknown;
          householdSize?: unknown;
          categoryOverrides?: unknown;
        }
      | undefined;

    if (!body || typeof body.citySlug !== "string") {
      return validationError(reply, request, "`citySlug` is required.");
    }
    if (
      typeof body.monthlyNetIncome !== "number" ||
      !Number.isFinite(body.monthlyNetIncome)
    ) {
      return validationError(
        reply,
        request,
        "`monthlyNetIncome` must be a number.",
      );
    }
    const householdSize =
      body.householdSize === undefined
        ? 1
        : typeof body.householdSize === "number"
          ? body.householdSize
          : NaN;
    if (!Number.isFinite(householdSize)) {
      return validationError(
        reply,
        request,
        "`householdSize` must be a number.",
      );
    }

    let categoryOverrides: Record<string, number> | undefined;
    if (body.categoryOverrides !== undefined) {
      if (
        typeof body.categoryOverrides !== "object" ||
        body.categoryOverrides === null
      ) {
        return validationError(
          reply,
          request,
          "`categoryOverrides` must be an object.",
        );
      }
      categoryOverrides = {};
      for (const [key, value] of Object.entries(
        body.categoryOverrides as Record<string, unknown>,
      )) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          return validationError(
            reply,
            request,
            `Override for ${key} must be a non-negative number.`,
          );
        }
        categoryOverrides[key] = value;
      }
    }

    const outcome = calculate(
      {
        citySlug: body.citySlug,
        monthlyNetIncome: body.monthlyNetIncome,
        householdSize,
        ...(categoryOverrides ? { categoryOverrides } : {}),
      },
      repository,
    );

    if (!outcome.ok) {
      return reply
        .code(outcome.code === "CITY_NOT_FOUND" ? 404 : 400)
        .send(
          toErrorEnvelope(outcome.code, outcome.message, String(request.id)),
        );
    }

    return reply.send({
      data: outcome.result,
      meta: { requestId: String(request.id) },
    });
  });

  // M6: accounts.
  // Supported salary currencies (ISO 4217).
  app.get("/api/v1/meta/currencies", async (request, reply) => {
    return reply.send({
      data: currencies.map((c) => ({
        code: c.code,
        name: c.name,
        minorUnit: c.minorUnit,
        symbol: c.symbol,
      })),
      meta: { requestId: String(request.id) },
    });
  });

  /**
   * Registration never signs the user in and never says whether the address
   * was already known: the response is the same either way. The account must
   * verify its email before it can sign in.
   */
  app.post("/api/v1/auth/register", async (request, reply) => {
    const limited = rateLimited(request, reply, [
      [limiters.register, request.ip],
    ]);
    if (limited) return limited;

    const body = registerRequestSchema.parse(request.body);
    const outcome = auth.register(body);

    if (outcome.kind === "invalid") {
      return reply.code(400).send(
        toErrorEnvelope(
          outcome.code,
          outcome.message,
          String(request.id),
          outcome.field
            ? [
                {
                  field: outcome.field,
                  message: outcome.message,
                  code: outcome.code,
                },
              ]
            : [],
        ),
      );
    }

    let devLink: string | undefined;
    try {
      if (outcome.kind === "exists") {
        await mailer.send({
          to: outcome.user.email,
          ...alreadyRegisteredEmail({
            language: body.language,
            nickname: outcome.user.nickname,
            loginUrl: webLink("/login"),
            forgotUrl: webLink("/forgot-password"),
          }),
        });
      } else {
        devLink = webLink("/verify-email", outcome.token);
        await mailer.send({
          to: outcome.user.email,
          ...verificationEmail({
            language: body.language,
            nickname: outcome.user.nickname,
            url: devLink,
            hours: VERIFY_TOKEN_TTL_HOURS,
          }),
        });
      }
    } catch (error) {
      return emailFailed(request, reply, error);
    }

    return reply.code(202).send({
      data: {
        accepted: true,
        ...(exposeDevLinks && devLink ? { devLink } : {}),
      },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/verify-email", async (request, reply) => {
    const limited = rateLimited(request, reply, [
      [limiters.tokens, request.ip],
    ]);
    if (limited) return limited;

    const body = verifyEmailRequestSchema.parse(request.body);
    if (!auth.verifyEmail(body.token)) {
      return reply
        .code(400)
        .send(
          toErrorEnvelope(
            "TOKEN_INVALID",
            "This verification link is invalid or has expired.",
            String(request.id),
          ),
        );
    }
    return reply.send({
      data: { ok: true },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/resend-verification", async (request, reply) => {
    const body = emailOnlyRequestSchema.parse(request.body);
    const limited = rateLimited(request, reply, [
      [limiters.emailByIp, request.ip],
      [limiters.emailByAddress, body.email],
    ]);
    if (limited) return limited;

    let devLink: string | undefined;
    const issued = auth.issueVerificationFor(body.email);
    if (issued) {
      devLink = webLink("/verify-email", issued.token);
      try {
        await mailer.send({
          to: issued.user.email,
          ...verificationEmail({
            language: body.language,
            nickname: issued.user.nickname,
            url: devLink,
            hours: VERIFY_TOKEN_TTL_HOURS,
          }),
        });
      } catch (error) {
        return emailFailed(request, reply, error);
      }
    }
    return reply.code(202).send({
      data: {
        accepted: true,
        ...(exposeDevLinks && devLink ? { devLink } : {}),
      },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/login", async (request, reply) => {
    const body = loginRequestSchema.parse(request.body);
    const limited = rateLimited(request, reply, [
      [limiters.loginByIp, request.ip],
      [limiters.loginByEmail, body.email],
    ]);
    if (limited) return limited;

    const outcome = auth.login(body.email, body.password);
    if (!outcome.ok) {
      return reply
        .code(outcome.code === "EMAIL_NOT_VERIFIED" ? 403 : 401)
        .send(
          toErrorEnvelope(outcome.code, outcome.message, String(request.id)),
        );
    }
    setSessionCookie(reply, outcome.token);
    return reply.send({
      data: { user: outcome.user },
      meta: { requestId: String(request.id) },
    });
  });

  /** Always answers the same way so it cannot be used to find registered emails. */
  app.post("/api/v1/auth/forgot-password", async (request, reply) => {
    const body = emailOnlyRequestSchema.parse(request.body);
    const limited = rateLimited(request, reply, [
      [limiters.emailByIp, request.ip],
      [limiters.emailByAddress, body.email],
    ]);
    if (limited) return limited;

    let devLink: string | undefined;
    const issued = auth.requestPasswordReset(body.email);
    if (issued) {
      devLink = webLink("/reset-password", issued.token);
      try {
        await mailer.send({
          to: issued.user.email,
          ...passwordResetEmail({
            language: body.language,
            nickname: issued.user.nickname,
            url: devLink,
            minutes: RESET_TOKEN_TTL_MINUTES,
          }),
        });
      } catch (error) {
        return emailFailed(request, reply, error);
      }
    }
    return reply.code(202).send({
      data: {
        accepted: true,
        ...(exposeDevLinks && devLink ? { devLink } : {}),
      },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/reset-password", async (request, reply) => {
    const limited = rateLimited(request, reply, [
      [limiters.tokens, request.ip],
    ]);
    if (limited) return limited;

    const body = resetPasswordRequestSchema.parse(request.body);
    if (!auth.resetPassword(body.token, body.password)) {
      return reply
        .code(400)
        .send(
          toErrorEnvelope(
            "TOKEN_INVALID",
            "This reset link is invalid or has expired.",
            String(request.id),
          ),
        );
    }
    clearSessionCookie(reply);
    return reply.send({
      data: { ok: true },
      meta: { requestId: String(request.id) },
    });
  });

  app.patch("/api/v1/me/profile", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);

    const patch = profileUpdateRequestSchema.parse(request.body);
    const outcome = auth.updateProfile(userId, patch);
    if (!outcome.ok) {
      return reply.code(400).send(
        toErrorEnvelope(
          outcome.code,
          outcome.message,
          String(request.id),
          outcome.field
            ? [
                {
                  field: outcome.field,
                  message: outcome.message,
                  code: outcome.code,
                },
              ]
            : [],
        ),
      );
    }
    return reply.send({
      data: { user: outcome.user },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    clearSessionCookie(reply);
    return reply.send({
      data: { ok: true },
      meta: { requestId: String(request.id) },
    });
  });

  app.get("/api/v1/auth/me", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const user = auth.getUser(userId);
    if (!user) return unauthorized(reply, request);
    return reply.send({
      data: { user },
      meta: { requestId: String(request.id) },
    });
  });

  app.get("/api/v1/me/locations", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    return reply.send({
      data: auth.listLocations(userId),
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/me/locations", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const body = request.body as
      | { citySlug?: unknown; label?: unknown }
      | undefined;
    if (!body || typeof body.citySlug !== "string") {
      return validationError(reply, request, "`citySlug` is required.");
    }
    if (!repository.getCityDetail(body.citySlug)) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "CITY_NOT_FOUND",
            "Unknown city.",
            String(request.id),
          ),
        );
    }
    const label =
      typeof body.label === "string" && body.label.trim().length > 0
        ? body.label.trim()
        : body.citySlug;
    const entry = auth.addLocation(userId, body.citySlug, label);
    return reply
      .code(201)
      .send({ data: entry, meta: { requestId: String(request.id) } });
  });

  app.delete("/api/v1/me/locations/:id", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const params = request.params as { id: string };
    const removed = auth.removeLocation(userId, params.id);
    if (!removed) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "NOT_FOUND",
            "Saved location not found.",
            String(request.id),
          ),
        );
    }
    return reply.send({
      data: { ok: true },
      meta: { requestId: String(request.id) },
    });
  });

  app.get("/api/v1/me/simulations", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    return reply.send({
      data: auth.listSimulations(userId),
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/me/simulations", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const body = request.body as
      | { citySlug?: unknown; title?: unknown; payload?: unknown }
      | undefined;
    if (!body || typeof body.citySlug !== "string") {
      return validationError(reply, request, "`citySlug` is required.");
    }
    if (!repository.getCityDetail(body.citySlug)) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "CITY_NOT_FOUND",
            "Unknown city.",
            String(request.id),
          ),
        );
    }
    const title =
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title.trim()
        : `Simulation for ${body.citySlug}`;
    const entry = auth.saveSimulation(
      userId,
      body.citySlug,
      title,
      body.payload ?? null,
    );
    return reply
      .code(201)
      .send({ data: entry, meta: { requestId: String(request.id) } });
  });

  app.delete("/api/v1/me/simulations/:id", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const params = request.params as { id: string };
    const removed = auth.removeSimulation(userId, params.id);
    if (!removed) {
      return reply
        .code(404)
        .send(
          toErrorEnvelope(
            "NOT_FOUND",
            "Saved simulation not found.",
            String(request.id),
          ),
        );
    }
    return reply.send({
      data: { ok: true },
      meta: { requestId: String(request.id) },
    });
  });

  return app;
}
