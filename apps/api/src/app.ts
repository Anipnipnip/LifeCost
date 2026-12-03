import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import type { ApiErrorResponse, HealthPayload } from "@lifecost/contracts";
import { checkDatabase } from "@lifecost/db";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { AuthService, parseCookies, sessionCookieName } from "./auth.js";
import { calculate } from "./calculator.js";
import type { ApiConfig } from "./config.js";
import { createSampleRepository, SAMPLE_PROVENANCE } from "./repository.js";
import { sampleFxRates } from "./data/sample.js";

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
          "Synthetic illustrative sample dataset (not real market prices). See /api/v1/meta/provenance.",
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

function unauthorized(reply: FastifyReply, request: FastifyRequest): FastifyReply {
  return reply
    .code(401)
    .send(toErrorEnvelope("UNAUTHORIZED", "Sign in required.", String(request.id)));
}

export async function buildApp(config: ApiConfig): Promise<FastifyInstance> {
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
  const auth = new AuthService({ secret: process.env.SESSION_SECRET });
  const secureCookie = config.environment === "production";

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
      reply.header("strict-transport-security", "max-age=31536000; includeSubDomains");
    }
  });

  if (config.webOrigin) {
    await app.register(cors, {
      origin: config.webOrigin,
      credentials: true,
      methods: ["GET", "POST", "DELETE"],
    });
  }

  app.setNotFoundHandler((request, reply) => {
    reply
      .code(404)
      .send(toErrorEnvelope("NOT_FOUND", "Route not found", String(request.id)));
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
        .send(toErrorEnvelope("INTERNAL_ERROR", "Internal server error", requestId));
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
      status: dbStatus as "ok" | "degraded" | "unavailable" | "not_configured" | "not_checked",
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
   * Illustrative FX table used for the supplementary IDR column.
   * These are sample conversion rates, not market quotes.
   */
  app.get("/api/v1/meta/fx", async (request, reply) => {
    return reply.send({
      data: {
        base: "USD",
        rates: sampleFxRates,
        datasetKind: SAMPLE_PROVENANCE.datasetKind,
        quality: SAMPLE_PROVENANCE.quality,
        note: "Illustrative sample conversion rates (local currency units per 1 USD). Not market quotes.",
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
        .send(toErrorEnvelope("COUNTRY_NOT_FOUND", `Unknown country "${params.iso2}".`, String(request.id)));
    }
    return reply.send({ data: country, meta: { requestId: String(request.id) } });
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
        .send(toErrorEnvelope("CITY_NOT_FOUND", `Unknown city "${params.slug}".`, String(request.id)));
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
      return validationError(reply, request, "Provide both `base` and `target` city slugs.");
    }
    if (query.base.toLowerCase() === query.target.toLowerCase()) {
      return validationError(reply, request, "Choose two different cities to compare.");
    }
    const result = repository.compare(query.base, query.target);
    if (!result) {
      return reply
        .code(404)
        .send(toErrorEnvelope("CITY_NOT_FOUND", "One or both cities are unknown.", String(request.id)));
    }
    return reply.send({ data: result, meta: { requestId: String(request.id) } });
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
    if (typeof body.monthlyNetIncome !== "number" || !Number.isFinite(body.monthlyNetIncome)) {
      return validationError(reply, request, "`monthlyNetIncome` must be a number.");
    }
    const householdSize =
      body.householdSize === undefined ? 1 : typeof body.householdSize === "number" ? body.householdSize : NaN;
    if (!Number.isFinite(householdSize)) {
      return validationError(reply, request, "`householdSize` must be a number.");
    }

    let categoryOverrides: Record<string, number> | undefined;
    if (body.categoryOverrides !== undefined) {
      if (typeof body.categoryOverrides !== "object" || body.categoryOverrides === null) {
        return validationError(reply, request, "`categoryOverrides` must be an object.");
      }
      categoryOverrides = {};
      for (const [key, value] of Object.entries(body.categoryOverrides as Record<string, unknown>)) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
          return validationError(reply, request, `Override for ${key} must be a non-negative number.`);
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
        .send(toErrorEnvelope(outcome.code, outcome.message, String(request.id)));
    }

    return reply.send({ data: outcome.result, meta: { requestId: String(request.id) } });
  });

  // M6: accounts.
  app.post("/api/v1/auth/register", async (request, reply) => {
    const body = request.body as { email?: unknown; password?: unknown } | undefined;
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      return validationError(reply, request, "`email` and `password` are required.");
    }
    const outcome = auth.register(body.email, body.password);
    if (!outcome.ok) {
      return reply
        .code(outcome.code === "EMAIL_TAKEN" ? 409 : 400)
        .send(toErrorEnvelope(outcome.code, outcome.message, String(request.id)));
    }
    setSessionCookie(reply, outcome.token);
    return reply.send({
      data: { user: outcome.user },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/login", async (request, reply) => {
    const body = request.body as { email?: unknown; password?: unknown } | undefined;
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
      return validationError(reply, request, "`email` and `password` are required.");
    }
    const outcome = auth.login(body.email, body.password);
    if (!outcome.ok) {
      return reply
        .code(401)
        .send(toErrorEnvelope(outcome.code, outcome.message, String(request.id)));
    }
    setSessionCookie(reply, outcome.token);
    return reply.send({
      data: { user: outcome.user },
      meta: { requestId: String(request.id) },
    });
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    clearSessionCookie(reply);
    return reply.send({ data: { ok: true }, meta: { requestId: String(request.id) } });
  });

  app.get("/api/v1/auth/me", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const user = auth.getUser(userId);
    if (!user) return unauthorized(reply, request);
    return reply.send({ data: { user }, meta: { requestId: String(request.id) } });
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
    const body = request.body as { citySlug?: unknown; label?: unknown } | undefined;
    if (!body || typeof body.citySlug !== "string") {
      return validationError(reply, request, "`citySlug` is required.");
    }
    if (!repository.getCityDetail(body.citySlug)) {
      return reply
        .code(404)
        .send(toErrorEnvelope("CITY_NOT_FOUND", "Unknown city.", String(request.id)));
    }
    const label = typeof body.label === "string" && body.label.trim().length > 0
      ? body.label.trim()
      : body.citySlug;
    const entry = auth.addLocation(userId, body.citySlug, label);
    return reply.code(201).send({ data: entry, meta: { requestId: String(request.id) } });
  });

  app.delete("/api/v1/me/locations/:id", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const params = request.params as { id: string };
    const removed = auth.removeLocation(userId, params.id);
    if (!removed) {
      return reply
        .code(404)
        .send(toErrorEnvelope("NOT_FOUND", "Saved location not found.", String(request.id)));
    }
    return reply.send({ data: { ok: true }, meta: { requestId: String(request.id) } });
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
        .send(toErrorEnvelope("CITY_NOT_FOUND", "Unknown city.", String(request.id)));
    }
    const title = typeof body.title === "string" && body.title.trim().length > 0
      ? body.title.trim()
      : `Simulation for ${body.citySlug}`;
    const entry = auth.saveSimulation(userId, body.citySlug, title, body.payload ?? null);
    return reply.code(201).send({ data: entry, meta: { requestId: String(request.id) } });
  });

  app.delete("/api/v1/me/simulations/:id", async (request, reply) => {
    const userId = currentUserId(request);
    if (!userId) return unauthorized(reply, request);
    const params = request.params as { id: string };
    const removed = auth.removeSimulation(userId, params.id);
    if (!removed) {
      return reply
        .code(404)
        .send(toErrorEnvelope("NOT_FOUND", "Saved simulation not found.", String(request.id)));
    }
    return reply.send({ data: { ok: true }, meta: { requestId: String(request.id) } });
  });

  return app;
}
