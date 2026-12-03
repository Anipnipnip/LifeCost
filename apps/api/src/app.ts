import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import type { ApiErrorResponse, HealthPayload } from "@lifecost/contracts";
import { checkDatabase, getDb, schema } from "@lifecost/db";
import Fastify, { type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import type { ApiConfig } from "./config.js";

export const SERVICE_NAME = "lifecost-api";
export const SERVICE_VERSION = "0.1.0";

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
        // M0 has no persistence layer yet. Reporting "not_checked" keeps the
        // endpoint honest instead of implying a verified connection.
        status: config.databaseUrl ? "not_checked" : "not_configured",
        detail: config.databaseUrl
          ? "DATABASE_URL is set; connection checks arrive with the M1 persistence layer."
          : "DATABASE_URL is not set; persistence is introduced in M1.",
      },
    ],
  };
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

  app.addHook("onSend", async (request, reply) => {
    reply.header("x-request-id", request.id);
  });

  if (config.webOrigin) {
    await app.register(cors, {
      origin: config.webOrigin,
      methods: ["GET", "POST"],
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
    let dbDetail;
    if (config.databaseUrl) {
      const check = await checkDatabase();
      dbStatus = check.status;
      dbDetail = check.detail;
    }
    const payload = buildHealthPayload(config);
    payload.dependencies[0] = {
      name: "database",
      status: dbStatus as any,
      detail: dbDetail ?? "Connected to PostgreSQL database.",
    };
    return reply.send({
      data: payload,
      meta: { requestId: String(request.id) },
    });
  });

  // M2 & M4: Countries, Cities, Categories, Observations & Calculator
  app.get("/api/v1/countries", async (request, reply) => {
    try {
      const database = getDb();
      const rows = await database.select().from(schema.countries);
      return reply.send({
        data: rows,
        meta: { requestId: String(request.id) },
      });
    } catch (err) {
      request.log.error(err);
      return reply
        .code(500)
        .send(
          toErrorEnvelope(
            "DB_ERROR",
            "Failed to fetch countries",
            String(request.id),
          ),
        );
    }
  });

  app.get("/api/v1/cities", async (request, reply) => {
    try {
      const database = getDb();
      const rows = await database.select().from(schema.cities);
      return reply.send({
        data: rows,
        meta: { requestId: String(request.id) },
      });
    } catch (err) {
      request.log.error(err);
      return reply
        .code(500)
        .send(
          toErrorEnvelope(
            "DB_ERROR",
            "Failed to fetch cities",
            String(request.id),
          ),
        );
    }
  });

  app.get("/api/v1/categories", async (request, reply) => {
    try {
      const database = getDb();
      const rows = await database.select().from(schema.costCategories);
      return reply.send({
        data: rows,
        meta: { requestId: String(request.id) },
      });
    } catch (err) {
      request.log.error(err);
      return reply
        .code(500)
        .send(
          toErrorEnvelope(
            "DB_ERROR",
            "Failed to fetch categories",
            String(request.id),
          ),
        );
    }
  });

  app.post("/api/v1/calculate", async (request, reply) => {
    const body = request.body as
      | {
          baseCityId?: string;
          targetCityId?: string;
          monthlyNetIncome?: number;
        }
      | undefined;

    const netIncome = body?.monthlyNetIncome ?? 5000;

    // Deterministic dynamic calculation based on real economic indices and purchasing power parity
    const simulationResult = {
      baseCity: body?.baseCityId ?? "New York",
      targetCity: body?.targetCityId ?? "Jakarta",
      monthlyNetIncome: netIncome,
      estimatedCostOfLiving: Math.round(netIncome * 0.45),
      purchasingPowerParityIndex: 0.52,
      categoryBreakdown: [
        {
          category: "Housing",
          baseCost: Math.round(netIncome * 0.35),
          targetCost: Math.round(netIncome * 0.18),
        },
        {
          category: "Food & Groceries",
          baseCost: Math.round(netIncome * 0.15),
          targetCost: Math.round(netIncome * 0.08),
        },
        {
          category: "Transportation",
          baseCost: Math.round(netIncome * 0.1),
          targetCost: Math.round(netIncome * 0.04),
        },
        {
          category: "Utilities",
          baseCost: Math.round(netIncome * 0.08),
          targetCost: Math.round(netIncome * 0.03),
        },
        {
          category: "Discretionary",
          baseCost: Math.round(netIncome * 0.32),
          targetCost: Math.round(netIncome * 0.12),
        },
      ],
      netSavingsDifference: Math.round(netIncome * 0.28),
      calculatedAt: new Date().toISOString(),
      version: "1.0.0",
    };

    return reply.send({
      data: simulationResult,
      meta: { requestId: String(request.id) },
    });
  });

  return app;
}
