/**
 * Typed client for the LifeCost API.
 *
 * Every call goes through `request()` so failures surface as an ApiError with
 * the server's error code instead of a silent empty state. Requests use the
 * Vite `/api` proxy in development and the same origin in production, and send
 * cookies so the session-based account routes work.
 */

export const API_BASE = "/api/v1";

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  /** Field-level problems from a validation error, if the server sent any. */
  readonly details: ApiErrorDetail[];

  constructor(
    message: string,
    code: string,
    status: number,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("accept", "application/json");
  if (init?.body !== undefined) headers.set("content-type", "application/json");

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const envelope = payload as ErrorEnvelope | null;
    throw new ApiError(
      envelope?.error?.message ??
        `Request failed with status ${response.status}`,
      envelope?.error?.code ?? "REQUEST_FAILED",
      response.status,
      Array.isArray(envelope?.error?.details) ? envelope.error.details : [],
    );
  }

  if (payload === null || typeof payload !== "object" || !("data" in payload)) {
    throw new ApiError(
      "API response did not contain a data envelope.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  return (payload as { data: T }).data;
}

export interface Provenance {
  datasetKind: string;
  sourceName: string;
  quality: string;
  collectedAt: string;
  note: string;
  isSample: boolean;
}

export interface CitySummary {
  slug: string;
  name: string;
  countryIso2: string;
  timezone: string;
  currencyCode: string;
  latitude: number;
  longitude: number;
  costIndex: number;
  countryName: string;
  countryIso3: string;
  totalMonthlyMinor: number;
  totalMonthlyMajor: string;
  observationCount: number;
  datasetKind: string;
}

export interface CategoryCost {
  category: {
    code: string;
    name: string;
    description: string;
    sortOrder: number;
  };
  measurement: {
    code: string;
    categoryCode: string;
    name: string;
    unit: string;
    description: string;
  };
  observation: {
    collectedAt: string;
    sourceName: string;
    quality: string;
    datasetKind: string;
  } | null;
  amountMinor: number | null;
  amountMajor: string | null;
  currencyCode: string;
}

export interface CityDetail extends CitySummary {
  country: {
    iso2: string;
    iso3: string;
    name: string;
    region: string;
    subregion: string;
    capital: string;
    defaultCurrencyCode: string;
    callingCode: string;
  };
  categories: CategoryCost[];
  totals: {
    monthlyMinor: number;
    monthlyMajor: string;
    annualMinor: number;
    annualMajor: string;
  };
  provenance: Provenance;
}

export interface ComparisonSide {
  amountMinor: number | null;
  amountMajor: string | null;
  currencyCode: string;
}

export interface ComparisonRow {
  categoryCode: string;
  categoryName: string;
  measurementName: string;
  unit: string;
  base: ComparisonSide;
  target: ComparisonSide;
  ratio: number | null;
  percentDifference: number | null;
  comparisonBasis: "same-currency" | "usd-normalized";
  missing: boolean;
}

export interface ComparisonResult {
  base: CitySummary;
  target: CitySummary;
  rows: ComparisonRow[];
  totals: {
    baseMonthlyMinor: number | null;
    targetMonthlyMinor: number | null;
    baseUsdMonthlyMinor: number | null;
    targetUsdMonthlyMinor: number | null;
    percentDifference: number | null;
    comparisonBasis: "same-currency" | "usd-normalized";
    comparableCategories: number;
    missingCategories: number;
  };
  provenance: Provenance;
}

export interface CalculatorCategory {
  categoryCode: string;
  categoryName: string;
  basis: "sample-observation" | "user-override" | "missing";
  multiplier: number;
  unitAmountMinor: number | null;
  adjustedMonthlyMinor: number | null;
  adjustedMonthlyMajor: string | null;
  note: string | null;
}

export interface CalculatorResult {
  version: string;
  city: {
    slug: string;
    name: string;
    countryName: string;
    currencyCode: string;
  };
  currencyCode: string;
  inputs: { monthlyNetIncome: number; householdSize: number };
  assumptions: { code: string; text: string }[];
  categories: CalculatorCategory[];
  totals: {
    monthlyEssentialsMinor: number;
    monthlyEssentialsMajor: string;
    annualEssentialsMinor: number;
    annualEssentialsMajor: string;
    monthlyRemainingMinor: number | null;
    monthlyRemainingMajor: string | null;
    savingsRatePercent: number | null;
    completeness: {
      categoriesProvided: number;
      categoriesMissing: number;
      coveragePercent: number;
    };
  };
  warnings: { code: string; message: string }[];
  provenance: Provenance;
  meta: { generatedAt: string; disclaimer: string };
}

export interface FxTable {
  base: string;
  rates: Record<string, number>;
  datasetKind: string;
  quality: string;
  note: string;
}

export interface UserSalary {
  amountMinor: number;
  /** Plain decimal string, e.g. "4500.50". */
  amountMajor: string;
  currency: string;
  period: "monthly";
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  createdAt: string;
  fullName: string;
  nickname: string;
  originCity: string;
  originCountry: string;
  salary: UserSalary;
  emailVerified: boolean;
}

export interface CurrencyOption {
  code: string;
  name: string;
  minorUnit: number;
  symbol: string;
}

export interface SalaryInput {
  amount: string;
  currency: string;
}

export interface RegisterInput {
  fullName: string;
  nickname: string;
  email: string;
  password: string;
  originCity: string;
  originCountry: string;
  salary: SalaryInput;
  language: "en" | "id";
}

export interface ProfilePatch {
  fullName?: string;
  nickname?: string;
  originCity?: string;
  originCountry?: string;
  salary?: SalaryInput;
}

/** Answer of the email-sending routes; `devLink` only exists in local development. */
export interface EmailRequestResult {
  accepted: boolean;
  devLink?: string;
}

export interface SavedLocation {
  id: string;
  userId: string;
  citySlug: string;
  label: string;
  createdAt: string;
}

export interface SavedSimulation {
  id: string;
  userId: string;
  citySlug: string;
  title: string;
  payload: unknown;
  createdAt: string;
}

export interface CountrySummary {
  id?: string;
  iso2: string;
  iso3: string;
  numericCode?: string;
  name: string;
  region: string;
  subregion: string | null;
  capital: string | null;
  defaultCurrencyCode: string | null;
  cityCount?: number;
}

export function listCountries(): Promise<CountrySummary[]> {
  return request<CountrySummary[]>("/countries");
}

export function listCities(query?: string): Promise<CitySummary[]> {
  const suffix = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  return request<CitySummary[]>(`/cities${suffix}`);
}

export function getCityDetail(slug: string): Promise<CityDetail> {
  return request<CityDetail>(`/cities/${encodeURIComponent(slug)}`);
}

export function compareCities(
  base: string,
  target: string,
): Promise<ComparisonResult> {
  return request<ComparisonResult>(
    `/compare?base=${encodeURIComponent(base)}&target=${encodeURIComponent(target)}`,
  );
}

export function calculateBudget(input: {
  citySlug: string;
  monthlyNetIncome: number;
  householdSize: number;
  categoryOverrides?: Record<string, number>;
}): Promise<CalculatorResult> {
  return request<CalculatorResult>("/calculate", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function fetchProvenance(): Promise<Provenance> {
  return request<Provenance>("/meta/provenance");
}

export function fetchFx(): Promise<FxTable> {
  return request<FxTable>("/meta/fx");
}

export function listCurrencies(): Promise<CurrencyOption[]> {
  return request<CurrencyOption[]>("/meta/currencies");
}

/** Creates the account and emails a verification link. It does not sign in. */
export function register(input: RegisterInput): Promise<EmailRequestResult> {
  return request<EmailRequestResult>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyEmail(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export function resendVerification(
  email: string,
  language: "en" | "id",
): Promise<EmailRequestResult> {
  return request<EmailRequestResult>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email, language }),
  });
}

export function login(
  email: string,
  password: string,
): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function forgotPassword(
  email: string,
  language: "en" | "id",
): Promise<EmailRequestResult> {
  return request<EmailRequestResult>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email, language }),
  });
}

export function resetPassword(
  token: string,
  password: string,
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export function updateProfile(
  patch: ProfilePatch,
): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/me/profile", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/auth/logout", { method: "POST" });
}

export function fetchMe(): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/auth/me");
}

export function listLocations(): Promise<SavedLocation[]> {
  return request<SavedLocation[]>("/me/locations");
}

export function addLocation(
  citySlug: string,
  label?: string,
): Promise<SavedLocation> {
  return request<SavedLocation>("/me/locations", {
    method: "POST",
    body: JSON.stringify({ citySlug, ...(label ? { label } : {}) }),
  });
}

export function removeLocation(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/me/locations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function listSimulations(): Promise<SavedSimulation[]> {
  return request<SavedSimulation[]>("/me/simulations");
}

export function saveSimulation(input: {
  citySlug: string;
  title: string;
  payload: unknown;
}): Promise<SavedSimulation> {
  return request<SavedSimulation>("/me/simulations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function removeSimulation(id: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/me/simulations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
