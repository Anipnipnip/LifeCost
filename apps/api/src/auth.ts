import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * Demo-grade authentication for M6.
 *
 * Passwords are hashed with scrypt + a per-user random salt and compared in
 * constant time. Sessions are stateless HMAC-signed tokens sent as an HttpOnly,
 * SameSite=Lax cookie. Data is kept in an in-memory store for this build; the
 * service interface is what a Postgres-backed store will implement next.
 *
 * Explicit non-goals for this build (tracked in docs/SECURITY.md):
 * - production secret management (SESSION_SECRET must be set in any real deploy)
 * - email verification, password reset, MFA
 * - distributed session revocation
 *
 * These limits are stated rather than hidden; the routes that rely on this
 * service enforce ownership on every read and write.
 */

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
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

export interface PublicUser {
  id: string;
  email: string;
  createdAt: string;
}

const SESSION_COOKIE = "lifecost_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function parseCookies(header: string | undefined): Record<string, string> {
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

export interface AuthServiceOptions {
  secret?: string;
  now?: () => number;
}

export class AuthService {
  private readonly secret: string;
  private readonly now: () => number;
  private readonly usersById = new Map<string, UserRecord>();
  private readonly userIdByEmail = new Map<string, string>();
  private readonly locations = new Map<string, SavedLocation[]>();
  private readonly simulations = new Map<string, SavedSimulation[]>();

  constructor(options: AuthServiceOptions = {}) {
    this.secret = options.secret ?? "lifecost-dev-secret-change-me";
    this.now = options.now ?? (() => Date.now());
  }

  isUsingDefaultSecret(): boolean {
    return this.secret === "lifecost-dev-secret-change-me";
  }

  private sign(payload: string): string {
    return createHmac("sha256", this.secret).update(payload).digest("base64url");
  }

  private issueToken(userId: string): string {
    const payload = Buffer.from(
      JSON.stringify({ uid: userId, exp: this.now() + SESSION_TTL_MS }),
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
      const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
        uid?: string;
        exp?: number;
      };
      if (!parsed.uid || !parsed.exp || parsed.exp < this.now()) return null;
      if (!this.usersById.has(parsed.uid)) return null;
      return parsed.uid;
    } catch {
      return null;
    }
  }

  register(email: string, password: string):
    | { ok: true; user: PublicUser; token: string }
    | { ok: false; code: string; message: string } {
    const normalized = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
      return { ok: false, code: "INVALID_EMAIL", message: "Enter a valid email address." };
    }
    if (password.length < 8) {
      return { ok: false, code: "WEAK_PASSWORD", message: "Password must be at least 8 characters." };
    }
    if (this.userIdByEmail.has(normalized)) {
      return { ok: false, code: "EMAIL_TAKEN", message: "An account with that email already exists." };
    }
    const user: UserRecord = {
      id: randomUUID(),
      email: normalized,
      passwordHash: hashPassword(password),
      createdAt: new Date(this.now()).toISOString(),
    };
    this.usersById.set(user.id, user);
    this.userIdByEmail.set(normalized, user.id);
    return {
      ok: true,
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      token: this.issueToken(user.id),
    };
  }

  login(email: string, password: string):
    | { ok: true; user: PublicUser; token: string }
    | { ok: false; code: string; message: string } {
    const normalized = email.trim().toLowerCase();
    const id = this.userIdByEmail.get(normalized);
    const user = id ? this.usersById.get(id) : undefined;
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { ok: false, code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." };
    }
    return {
      ok: true,
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      token: this.issueToken(user.id),
    };
  }

  getUser(userId: string): PublicUser | undefined {
    const user = this.usersById.get(userId);
    return user ? { id: user.id, email: user.email, createdAt: user.createdAt } : undefined;
  }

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

  saveSimulation(userId: string, citySlug: string, title: string, payload: unknown): SavedSimulation {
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
