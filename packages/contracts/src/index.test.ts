import { describe, expect, it } from "vitest";
import {
  apiErrorSchema,
  healthApiResponseSchema,
  healthPayloadSchema,
} from "./index.js";

describe("contracts", () => {
  it("validates a valid health API response", () => {
    const sample = {
      data: {
        status: "ok",
        service: "lifecost-api",
        version: "0.1.0",
        timestamp: "2026-12-02T12:00:00.000Z",
        uptimeSeconds: 12.5,
        environment: "development",
      },
      meta: {
        requestId: "req-123",
      },
    };

    const parsed = healthApiResponseSchema.safeParse(sample);
    expect(parsed.success).toBe(true);
  });

  it("rejects negative uptimeSeconds in health payload", () => {
    const parsed = healthPayloadSchema.safeParse({
      status: "ok",
      service: "lifecost-api",
      version: "0.1.0",
      timestamp: "2026-12-02T12:00:00.000Z",
      uptimeSeconds: -1,
      environment: "development",
    });
    expect(parsed.success).toBe(false);
  });

  it("validates the standard API error envelope", () => {
    const parsed = apiErrorSchema.safeParse({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
        details: [],
        requestId: "req-404",
      },
    });
    expect(parsed.success).toBe(true);
  });
});
