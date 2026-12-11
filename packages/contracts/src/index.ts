import { z } from "zod";

export const apiMetaSchema = z.object({
  requestId: z.string().min(1),
});

export type ApiMeta = z.infer<typeof apiMetaSchema>;

export const apiErrorDetailSchema = z.object({
  field: z.string().optional(),
  message: z.string(),
  code: z.string().optional(),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.array(apiErrorDetailSchema).default([]),
    requestId: z.string().min(1),
  }),
});

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;

export function createApiSuccessSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    meta: apiMetaSchema,
  });
}

export const healthStatusSchema = z.enum(["ok", "degraded"]);

export const dependencyStatusSchema = z.object({
  name: z.string().min(1),
  status: z.enum([
    "ok",
    "degraded",
    "unavailable",
    "not_configured",
    "not_checked",
  ]),
  detail: z.string().optional(),
});

export type DependencyStatus = z.infer<typeof dependencyStatusSchema>;

export const healthPayloadSchema = z.object({
  status: healthStatusSchema,
  service: z.string().min(1),
  version: z.string().min(1),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  environment: z.enum(["development", "test", "production"]),
  dependencies: z.array(dependencyStatusSchema).default([]),
});

export type HealthPayload = z.infer<typeof healthPayloadSchema>;

export const healthApiResponseSchema =
  createApiSuccessSchema(healthPayloadSchema);

export type HealthApiResponse = z.infer<typeof healthApiResponseSchema>;

export * from "./auth.js";
export * from "./countries.js";
