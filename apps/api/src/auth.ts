import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type {
  ProfileUpdateRequest,
  RegisterRequest,
} from "@lifecost/contracts";
import { getCurrency } from "./data/currencies.js";
import { formatMinorAsMajor, parseAmountToMinor } from "./salary.js";

/**
 * Account service.
 *
 * - Passwords: scrypt with a per-user random salt, compared in constant time.
 * - Sessions: stateless HMAC-signed token in an HttpOnly, SameSite=Lax cookie.
 *   The token carries the user's `sessionVersion`, so resetting a password
 *   signs out every existing session.
 * - Email verification and password reset use random single-use tokens. Only
 *   the SHA-256 hash of a token is kept, with an expiry; the token itself
 *   exists only in the email.
 * - Salary is stored as integer minor units plus an ISO 4217 currency code.
 *
 * Data lives in memory in this build, so accounts are lost when the API
 * restarts. The method set is what a PostgreSQL-backed store will implement.
 */

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  fullName: string;
  nickname: string;
  originCity: string;
  originCountry: string;
  salaryMinor: number;
  salaryCurrency: string;
  salaryUpdatedAt: string;
  emailVerifiedAt: string | null;
  sessionVersion: number;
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

export interface PublicSalary {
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
  salary: PublicSalary;
  emailVerified: boolean;
}

export type AuthFailure = {
  ok: false;
  code: string;
  message: string;
  field?: string;
};

export type RegisterOutcome =
  | { kind: "created"; user: UserRecord; token: string }
  /** Existing but unverified: details replaced, new verification link issued. */
  | { kind: "pending"; user: UserRecord; token: string }
  | { kind: "exists"; user: UserRecord }
  | ({ kind: "invalid" } & Omit<AuthFailure, "ok">);

export const VERIFY_TOKEN_TTL_HOURS = 24;
export const RESET_TOKEN_TTL_MINUTES = 60;

type TokenPurpose = "verify-email" | "reset-password";

const SESSION_COOKIE = "lifecost_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const DEFAULT_SECRET = "lifecost-dev-secret-change-me";

const TOKEN_TTL_MS: Record<TokenPurpose, number> = {
  "verify-email": VERIFY_TOKEN_TTL_HOURS * 60 * 60 * 1000,
  "reset-password": RESET_TOKEN_TTL_MINUTES * 60 * 1000,
};

export function parseCookies(
  header: string | undefined,
): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

export function sessionCookieName(): string {
  return SESSION_COOKIE;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, digest] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

/** Checked when the email is unknown so login takes about as long either way. */
const DUMMY_HASH = hashPassword("lifecost-timing-equaliser");

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface AuthServiceOptions {
  secret?: string;
  now?: () => number;
}

export class AuthService {
  private readonly secret: string;
  private readonly now: () => number;
  private readonly usersById = new Map<string, UserRecord>();
  private readonly userIdByEmail = new Map<string, string>();
  private readonly actionTokens = new Map<
    string,
    { userId: string; purpose: TokenPurpose; expiresAt: number }
  >();
  private readonly locations = new Map<string, SavedLocation[]>();
  private readonly simulations = new Map<string, SavedSimulation[]>();

  constructor(options: AuthServiceOptions = {}) {
    this.secret = options.secret ?? DEFAULT_SECRET;
    this.now = options.now ?? (() => Date.now());
  }

  isUsingDefaultSecret(): boolean {
    return this.secret === DEFAULT_SECRET;
  }

  // ---- sessions -----------------------------------------------------------

  private sign(payload: string): string {
    return createHmac("sha256", this.secret)
      .update(payload)
      .digest("base64url");
  }

  private issueToken(user: UserRecord): string {
    const payload = Buffer.from(
      JSON.stringify({
        uid: user.id,
        sv: user.sessionVersion,
        exp: this.now() + SESSION_TTL_MS,
      }),
    ).toString("base64url");
    return `${payload}.${this.sign(payload)}`;
  }

  verifyToken(token: string | undefined): string | null {
    if (!token) return null;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const expected = this.sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(
        Buffer.from(payload, "base64url").toString(),
      ) as { uid?: string; sv?: number; exp?: number };
      if (!parsed.uid || !parsed.exp || parsed.exp < this.now()) return null;
      const user = this.usersById.get(parsed.uid);
      if (!user || parsed.sv !== user.sessionVersion) return null;
      return user.id;
    } catch {
      return null;
    }
  }

  // ---- one-time email tokens ---------------------------------------------

  private issueActionToken(userId: string, purpose: TokenPurpose): string {
    // A new link replaces any older link of the same kind for this user.
    for (const [hash, entry] of this.actionTokens) {
      if (entry.userId === userId && entry.purpose === purpose) {
        this.actionTokens.delete(hash);
      }
    }
    const token = randomBytes(32).toString("base64url");
    this.actionTokens.set(hashToken(token), {
      userId,
      purpose,
      expiresAt: this.now() + TOKEN_TTL_MS[purpose],
    });
    return token;
  }

  /** Returns the user for a valid token and burns the token either way. */
  private consumeActionToken(
    token: string,
    purpose: TokenPurpose,
  ): UserRecord | null {
    const key = hashToken(token);
    const entry = this.actionTokens.get(key);
    if (!entry || entry.purpose !== purpose) return null;
    this.actionTokens.delete(key);
    if (entry.expiresAt < this.now()) return null;
    return this.usersById.get(entry.userId) ?? null;
  }

  // ---- profile helpers ----------------------------------------------------

  private resolveSalary(
    amount: string,
    currencyCode: string,
  ): { ok: true; minor: number; currency: string } | AuthFailure {
    const currency = getCurrency(currencyCode);
    if (!currency) {
      return {
        ok: false,
        code: "UNSUPPORTED_CURRENCY",
        message: `Currency ${currencyCode} is not supported.`,
        field: "salary.currency",
      };
    }
    const minor = parseAmountToMinor(amount, currency.minorUnit);
    if (minor === null) {
      return {
        ok: false,
        code: "INVALID_SALARY",
        message:
          currency.minorUnit === 0
            ? `${currency.code} has no decimals. Enter a whole number.`
            : `Enter the salary with at most ${currency.minorUnit} decimals.`,
        field: "salary.amount",
      };
    }
    return { ok: true, minor, currency: currency.code };
  }

  toPublic(user: UserRecord): PublicUser {
    const minorUnit = getCurrency(user.salaryCurrency)?.minorUnit ?? 2;
    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
      fullName: user.fullName,
      nickname: user.nickname,
      originCity: user.originCity,
      originCountry: user.originCountry,
      salary: {
        amountMinor: user.salaryMinor,
        amountMajor: formatMinorAsMajor(user.salaryMinor, minorUnit),
        currency: user.salaryCurrency,
        period: "monthly",
        updatedAt: user.salaryUpdatedAt,
      },
      emailVerified: user.emailVerifiedAt !== null,
    };
  }

  // ---- registration and verification -------------------------------------

  register(input: RegisterRequest): RegisterOutcome {
    const salary = this.resolveSalary(
      input.salary.amount,
      input.salary.currency,
    );
    if (!salary.ok) {
      return {
        kind: "invalid",
        code: salary.code,
        message: salary.message,
        ...(salary.field ? { field: salary.field } : {}),
      };
    }

    const nowIso = new Date(this.now()).toISOString();
    const existingId = this.userIdByEmail.get(input.email);
    const existing = existingId ? this.usersById.get(existingId) : undefined;

    if (existing?.emailVerifiedAt) {
      // Same work as a real registration so timing does not reveal the account.
      hashPassword(input.password);
      return { kind: "exists", user: existing };
    }

    if (existing) {
      // Not verified yet: the latest registration wins.
      existing.passwordHash = hashPassword(input.password);
      existing.fullName = input.fullName;
      existing.nickname = input.nickname;
      existing.originCity = input.originCity;
      existing.originCountry = input.originCountry;
      existing.salaryMinor = salary.minor;
      existing.salaryCurrency = salary.currency;
      existing.salaryUpdatedAt = nowIso;
      return {
        kind: "pending",
        user: existing,
        token: this.issueActionToken(existing.id, "verify-email"),
      };
    }

    const user: UserRecord = {
      id: randomUUID(),
      email: input.email,
      passwordHash: hashPassword(input.password),
      createdAt: nowIso,
      fullName: input.fullName,
      nickname: input.nickname,
      originCity: input.originCity,
      originCountry: input.originCountry,
      salaryMinor: salary.minor,
      salaryCurrency: salary.currency,
      salaryUpdatedAt: nowIso,
      emailVerifiedAt: null,
      sessionVersion: 0,
    };
    this.usersById.set(user.id, user);
    this.userIdByEmail.set(user.email, user.id);
    return {
      kind: "created",
      user,
      token: this.issueActionToken(user.id, "verify-email"),
    };
  }

  /** Marks the address as verified. Returns false for a bad or expired link. */
  verifyEmail(token: string): boolean {
    const user = this.consumeActionToken(token, "verify-email");
    if (!user) return false;
    user.emailVerifiedAt ??= new Date(this.now()).toISOString();
    return true;
  }

  /** New verification link for an existing, unverified account. */
  issueVerificationFor(
    email: string,
  ): { user: UserRecord; token: string } | null {
    const user = this.findByEmail(email);
    if (!user || user.emailVerifiedAt) return null;
    return { user, token: this.issueActionToken(user.id, "verify-email") };
  }

  // ---- sign in ------------------------------------------------------------

  login(
    email: string,
    password: string,
  ): { ok: true; user: PublicUser; token: string } | AuthFailure {
    const user = this.findByEmail(email);
    const passwordOk = verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !passwordOk) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect.",
      };
    }
    if (!user.emailVerifiedAt) {
      return {
        ok: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email before signing in.",
      };
    }
    return {
      ok: true,
      user: this.toPublic(user),
      token: this.issueToken(user),
    };
  }

  // ---- password reset -----------------------------------------------------

  requestPasswordReset(
    email: string,
  ): { user: UserRecord; token: string } | null {
    const user = this.findByEmail(email);
    if (!user) return null;
    return { user, token: this.issueActionToken(user.id, "reset-password") };
  }

  /** Sets a new password, signs out every session, and burns the link. */
  resetPassword(token: string, newPassword: string): boolean {
    const user = this.consumeActionToken(token, "reset-password");
    if (!user) return false;
    user.passwordHash = hashPassword(newPassword);
    user.sessionVersion += 1;
    // Receiving the reset email proves control of the mailbox.
    user.emailVerifiedAt ??= new Date(this.now()).toISOString();
    return true;
  }

  // ---- profile ------------------------------------------------------------

  updateProfile(
    userId: string,
    patch: ProfileUpdateRequest,
  ): { ok: true; user: PublicUser } | AuthFailure {
    const user = this.usersById.get(userId);
    if (!user) {
      return { ok: false, code: "UNAUTHORIZED", message: "Sign in required." };
    }

    let salary: { minor: number; currency: string } | undefined;
    if (patch.salary) {
      const resolved = this.resolveSalary(
        patch.salary.amount,
        patch.salary.currency,
      );
      if (!resolved.ok) return resolved;
      salary = { minor: resolved.minor, currency: resolved.currency };
    }

    if (patch.fullName !== undefined) user.fullName = patch.fullName;
    if (patch.nickname !== undefined) user.nickname = patch.nickname;
    if (patch.originCity !== undefined) user.originCity = patch.originCity;
    if (patch.originCountry !== undefined) {
      user.originCountry = patch.originCountry;
    }
    if (salary) {
      user.salaryMinor = salary.minor;
      user.salaryCurrency = salary.currency;
      user.salaryUpdatedAt = new Date(this.now()).toISOString();
    }
    return { ok: true, user: this.toPublic(user) };
  }

  // ---- lookups ------------------------------------------------------------

  private findByEmail(email: string): UserRecord | undefined {
    const id = this.userIdByEmail.get(email.trim().toLowerCase());
    return id ? this.usersById.get(id) : undefined;
  }

  getUser(userId: string): PublicUser | undefined {
    const user = this.usersById.get(userId);
    return user ? this.toPublic(user) : undefined;
  }

  // ---- saved locations and simulations -----------------------------------

  addLocation(userId: string, citySlug: string, label: string): SavedLocation {
    const entry: SavedLocation = {
      id: randomUUID(),
      userId,
      citySlug,
      label,
      createdAt: new Date(this.now()).toISOString(),
    };
    const list = this.locations.get(userId) ?? [];
    list.push(entry);
    this.locations.set(userId, list);
    return entry;
  }

  listLocations(userId: string): SavedLocation[] {
    return (this.locations.get(userId) ?? []).slice();
  }

  removeLocation(userId: string, locationId: string): boolean {
    const list = this.locations.get(userId) ?? [];
    const next = list.filter((entry) => entry.id !== locationId);
    this.locations.set(userId, next);
    return next.length !== list.length;
  }

  saveSimulation(
    userId: string,
    citySlug: string,
    title: string,
    payload: unknown,
  ): SavedSimulation {
    const entry: SavedSimulation = {
      id: randomUUID(),
      userId,
      citySlug,
      title,
      payload,
      createdAt: new Date(this.now()).toISOString(),
    };
    const list = this.simulations.get(userId) ?? [];
    list.push(entry);
    this.simulations.set(userId, list);
    return entry;
  }

  listSimulations(userId: string): SavedSimulation[] {
    return (this.simulations.get(userId) ?? []).slice();
  }

  removeSimulation(userId: string, simulationId: string): boolean {
    const list = this.simulations.get(userId) ?? [];
    const next = list.filter((entry) => entry.id !== simulationId);
    this.simulations.set(userId, next);
    return next.length !== list.length;
  }
}
