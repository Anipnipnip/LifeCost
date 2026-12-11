import { z } from "zod";
import { isCountryCode } from "./countries.js";

/**
 * Request contracts for accounts. The API validates every request with these
 * schemas and the web app reuses them for client-side checks, so both sides
 * agree on the rules.
 */

export const languageSchema = z.enum(["en", "id"]);
export type Language = z.infer<typeof languageSchema>;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email is too long.");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be at most 128 characters.");

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Enter your full name.")
  .max(100, "Full name is too long.");

export const nicknameSchema = z
  .string()
  .trim()
  .min(1, "Enter a nickname.")
  .max(40, "Nickname is too long.");

export const originCitySchema = z
  .string()
  .trim()
  .min(1, "Enter your city.")
  .max(100, "City name is too long.");

export const originCountrySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine(isCountryCode, "Choose a country from the list.");

/**
 * Salary as typed by the user: a plain decimal string (no float on the wire)
 * and an ISO 4217 code. The API checks the code against the supported
 * currencies and the number of decimals against the currency's minor unit.
 */
export const salaryInputSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,13}(\.\d{1,4})?$/, "Enter the salary as a plain number."),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Choose a currency."),
});

export type SalaryInput = z.infer<typeof salaryInputSchema>;

export const registerRequestSchema = z.object({
  fullName: fullNameSchema,
  nickname: nicknameSchema,
  email: emailSchema,
  password: passwordSchema,
  originCity: originCitySchema,
  originCountry: originCountrySchema,
  salary: salaryInputSchema,
  language: languageSchema.default("en"),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const verifyEmailRequestSchema = z.object({
  token: z.string().min(20).max(200),
});

export const emailOnlyRequestSchema = z.object({
  email: emailSchema,
  language: languageSchema.default("en"),
});

export const resetPasswordRequestSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

export const profileUpdateRequestSchema = z
  .object({
    fullName: fullNameSchema,
    nickname: nicknameSchema,
    originCity: originCitySchema,
    originCountry: originCountrySchema,
    salary: salaryInputSchema,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update.",
  });

export type ProfileUpdateRequest = z.infer<typeof profileUpdateRequestSchema>;
