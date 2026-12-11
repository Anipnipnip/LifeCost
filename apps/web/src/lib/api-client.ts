import {
  type HealthPayload,
  healthApiResponseSchema,
} from "@lifecost/contracts";

/**
 * Client-side API access. Responses are validated against the shared
 * contract package so a backend drift surfaces as a visible error instead
 * of silently corrupting the UI.
 */
export async function fetchHealth(
  signal?: AbortSignal,
): Promise<HealthPayload> {
  const response = await fetch("/api/v1/health", {
    signal,
    headers: { accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Health request failed with status ${response.status}`);
  }

  const parsed = healthApiResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Health response did not match the shared API contract");
  }

  return parsed.data.data;
}
