import { apiErrorSchema, healthApiResponseSchema } from "@lifecost/contracts";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";

describe("API config", () => {
  it("loads defaults for development", () => {
    const config = loadConfig({ NODE_ENV: "test" });
    expect(config.environment).toBe("test");
    expect(config.port).toBe(4000);
    expect(config.host).toBe("0.0.0.0");
  });

  it("rejects invalid API_PORT", () => {
    expect(() =>
      loadConfig({ NODE_ENV: "test", API_PORT: "not-a-port" }),
    ).toThrow(/Invalid API configuration/);
  });
});

describe("API integration", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const config = loadConfig({
      NODE_ENV: "test",
      DATABASE_URL:
        "postgresql://lifecost:secret_password@localhost:5432/lifecost",
    });
    app = await buildApp(config);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health returns valid health payload without leaking secrets", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.body).not.toContain("secret_password");

    const parsed = healthApiResponseSchema.safeParse(response.json());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.data.status).toBe("ok");
      expect(parsed.data.data.service).toBe("lifecost-api");
    }
  });

  it("GET /api/v1/health echoes x-request-id and reports database status in M0", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/health",
      headers: { "x-request-id": "test-req-42" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["x-request-id"]).toBe("test-req-42");

    const parsed = healthApiResponseSchema.safeParse(response.json());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.meta.requestId).toBe("test-req-42");
      expect(parsed.data.data.dependencies[0]?.status).toBe("unavailable");
    }
  });

  it("returns consistent error envelope on 404", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/does-not-exist",
    });
    expect(response.statusCode).toBe(404);

    const parsed = apiErrorSchema.safeParse(response.json());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.error.code).toBe("NOT_FOUND");
      expect(parsed.data.error.requestId.length).toBeGreaterThan(0);
    }
  });
});
