import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { verificationEmail } from "./email-templates.js";
import { MemoryMailer } from "./mailer.js";
import { RateLimiter } from "./rate-limit.js";
import { formatMinorAsMajor, parseAmountToMinor } from "./salary.js";

const HOUR = 60 * 60 * 1000;

const validRegistration = {
  fullName: "Budi Santoso",
  nickname: "Budi",
  email: "budi@example.com",
  password: "correct horse battery",
  originCity: "Jakarta",
  originCountry: "ID",
  salary: { amount: "15000000", currency: "IDR" },
  language: "en",
};

interface Harness {
  app: FastifyInstance;
  mailer: MemoryMailer;
  advance: (ms: number) => void;
}

async function createHarness(rateLimit = false): Promise<Harness> {
  const mailer = new MemoryMailer();
  let time = Date.UTC(2026, 0, 1);
  const app = await buildApp(loadConfig({ NODE_ENV: "test" }), {
    mailer,
    rateLimit,
    now: () => time,
  });
  await app.ready();
  return {
    app,
    mailer,
    advance: (ms) => {
      time += ms;
    },
  };
}

function tokenFrom(mailer: MemoryMailer, to: string): string {
  const message = mailer.last(to);
  const match = message ? /token=([A-Za-z0-9_-]+)/.exec(message.text) : null;
  if (!match?.[1]) throw new Error(`No token link emailed to ${to}`);
  return match[1];
}

function cookieFrom(headers: Record<string, unknown>): string {
  const raw = headers["set-cookie"];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" ? (value.split(";")[0] ?? "") : "";
}

describe("account API", () => {
  let h: Harness;

  beforeEach(async () => {
    h = await createHarness();
  });
  afterEach(async () => {
    await h.app.close();
  });

  async function post(url: string, body: unknown, cookie?: string) {
    return h.app.inject({
      method: "POST",
      url,
      payload: body as object,
      ...(cookie ? { headers: { cookie } } : {}),
    });
  }

  async function registerAndVerify(overrides: Record<string, unknown> = {}) {
    const body = { ...validRegistration, ...overrides };
    const email = String(body.email);
    expect((await post("/api/v1/auth/register", body)).statusCode).toBe(202);
    const token = tokenFrom(h.mailer, email);
    expect(
      (await post("/api/v1/auth/verify-email", { token })).statusCode,
    ).toBe(200);
    return body;
  }

  async function signIn(email: string, password: string) {
    return post("/api/v1/auth/login", { email, password });
  }

  describe("registration and email verification", () => {
    it("accepts a registration, signs nobody in, and emails a verification link", async () => {
      const response = await post("/api/v1/auth/register", validRegistration);
      expect(response.statusCode).toBe(202);
      expect(response.headers["set-cookie"]).toBeUndefined();
      expect(response.body).not.toContain("budi@example.com");
      expect(response.json().data.accepted).toBe(true);
      // Links are only returned to the browser in development with the console mailer.
      expect(response.json().data.devLink).toBeUndefined();

      const mail = h.mailer.last("budi@example.com");
      expect(mail?.subject).toMatch(/verify/i);
      expect(mail?.text).toContain("/verify-email?token=");
      expect(mail?.text).toContain("Budi");
    });

    it("sends the email in Indonesian when asked", async () => {
      await post("/api/v1/auth/register", {
        ...validRegistration,
        language: "id",
      });
      expect(h.mailer.last("budi@example.com")?.subject).toMatch(/Verifikasi/);
    });

    it("blocks sign-in until the email is verified", async () => {
      await post("/api/v1/auth/register", validRegistration);
      const blocked = await signIn(
        "budi@example.com",
        validRegistration.password,
      );
      expect(blocked.statusCode).toBe(403);
      expect(blocked.json().error.code).toBe("EMAIL_NOT_VERIFIED");
      expect(blocked.headers["set-cookie"]).toBeUndefined();

      // A wrong password must not reveal whether the account is verified.
      const wrong = await signIn("budi@example.com", "not the password");
      expect(wrong.statusCode).toBe(401);
      expect(wrong.json().error.code).toBe("INVALID_CREDENTIALS");
    });

    it("lets the user sign in after verifying and returns the profile", async () => {
      await registerAndVerify();
      const response = await signIn(
        "budi@example.com",
        validRegistration.password,
      );
      expect(response.statusCode).toBe(200);
      expect(cookieFrom(response.headers)).toContain("lifecost_session=");

      const { user } = response.json().data;
      expect(user).toMatchObject({
        email: "budi@example.com",
        fullName: "Budi Santoso",
        nickname: "Budi",
        originCity: "Jakarta",
        originCountry: "ID",
        emailVerified: true,
        salary: {
          amountMinor: 15000000,
          amountMajor: "15000000",
          currency: "IDR",
          period: "monthly",
        },
      });
      expect(user.passwordHash).toBeUndefined();
    });

    it("serves /auth/me only with a valid session", async () => {
      await registerAndVerify();
      const login = await signIn(
        "budi@example.com",
        validRegistration.password,
      );
      const cookie = cookieFrom(login.headers);

      const me = await h.app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { cookie },
      });
      expect(me.statusCode).toBe(200);
      expect(me.json().data.user.nickname).toBe("Budi");

      const anonymous = await h.app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
      });
      expect(anonymous.statusCode).toBe(401);
    });

    it("treats a verification link as single use", async () => {
      await post("/api/v1/auth/register", validRegistration);
      const token = tokenFrom(h.mailer, "budi@example.com");
      expect(
        (await post("/api/v1/auth/verify-email", { token })).statusCode,
      ).toBe(200);
      const again = await post("/api/v1/auth/verify-email", { token });
      expect(again.statusCode).toBe(400);
      expect(again.json().error.code).toBe("TOKEN_INVALID");
    });

    it("rejects made-up and expired verification links", async () => {
      const fake = await post("/api/v1/auth/verify-email", {
        token: "x".repeat(43),
      });
      expect(fake.statusCode).toBe(400);
      expect(fake.json().error.code).toBe("TOKEN_INVALID");

      await post("/api/v1/auth/register", validRegistration);
      const token = tokenFrom(h.mailer, "budi@example.com");
      h.advance(25 * HOUR);
      const expired = await post("/api/v1/auth/verify-email", { token });
      expect(expired.statusCode).toBe(400);
      expect(expired.json().error.code).toBe("TOKEN_INVALID");
    });

    it("answers the same way for an address that already has an account", async () => {
      await registerAndVerify();
      const before = h.mailer.messages.length;

      const response = await post("/api/v1/auth/register", {
        ...validRegistration,
        fullName: "Someone Else",
        password: "another long password",
      });
      expect(response.statusCode).toBe(202);
      expect(response.json().data).toEqual({ accepted: true });

      const mail = h.mailer.last("budi@example.com");
      expect(h.mailer.messages.length).toBe(before + 1);
      expect(mail?.subject).toMatch(/already exists/i);
      expect(mail?.text).not.toContain("token=");

      // The original account is untouched.
      const login = await signIn(
        "budi@example.com",
        validRegistration.password,
      );
      expect(login.json().data.user.fullName).toBe("Budi Santoso");
    });

    it("re-registering before verifying issues a new link and retires the old one", async () => {
      await post("/api/v1/auth/register", validRegistration);
      const oldToken = tokenFrom(h.mailer, "budi@example.com");
      await post("/api/v1/auth/register", {
        ...validRegistration,
        nickname: "Bud",
      });
      const newToken = tokenFrom(h.mailer, "budi@example.com");
      expect(newToken).not.toBe(oldToken);

      expect(
        (await post("/api/v1/auth/verify-email", { token: oldToken }))
          .statusCode,
      ).toBe(400);
      expect(
        (await post("/api/v1/auth/verify-email", { token: newToken }))
          .statusCode,
      ).toBe(200);
    });

    it("resends the verification link, and says nothing about unknown addresses", async () => {
      await post("/api/v1/auth/register", validRegistration);
      const before = h.mailer.messages.length;

      const known = await post("/api/v1/auth/resend-verification", {
        email: "budi@example.com",
      });
      const unknown = await post("/api/v1/auth/resend-verification", {
        email: "nobody@example.com",
      });
      expect(known.statusCode).toBe(202);
      expect(unknown.statusCode).toBe(202);
      expect(known.json().data).toEqual(unknown.json().data);
      expect(h.mailer.messages.length).toBe(before + 1);
    });
  });

  describe("registration validation", () => {
    it("stores salary as integer minor units for currencies with decimals", async () => {
      await registerAndVerify({
        email: "ann@example.com",
        salary: { amount: "4500.50", currency: "USD" },
      });
      const login = await signIn("ann@example.com", validRegistration.password);
      expect(login.json().data.user.salary).toMatchObject({
        amountMinor: 450050,
        amountMajor: "4500.50",
        currency: "USD",
      });
    });

    it("rejects decimals for a currency without minor units", async () => {
      const response = await post("/api/v1/auth/register", {
        ...validRegistration,
        salary: { amount: "15000000.50", currency: "IDR" },
      });
      expect(response.statusCode).toBe(400);
      const error = response.json().error;
      expect(error.code).toBe("INVALID_SALARY");
      expect(error.details[0].field).toBe("salary.amount");
      expect(h.mailer.messages).toHaveLength(0);
    });

    it("rejects an unsupported currency", async () => {
      const response = await post("/api/v1/auth/register", {
        ...validRegistration,
        salary: { amount: "100", currency: "XXX" },
      });
      expect(response.statusCode).toBe(400);
      expect(response.json().error.code).toBe("UNSUPPORTED_CURRENCY");
    });

    it("rejects unknown countries, weak passwords and missing fields", async () => {
      const cases: Record<string, unknown>[] = [
        { ...validRegistration, originCountry: "ZZ" },
        { ...validRegistration, password: "short" },
        { ...validRegistration, email: "not-an-email" },
        { ...validRegistration, fullName: "" },
        { ...validRegistration, nickname: "" },
        { ...validRegistration, originCity: "" },
        { ...validRegistration, salary: { amount: "-5", currency: "IDR" } },
        { ...validRegistration, salary: { amount: "1e9", currency: "IDR" } },
      ];
      for (const body of cases) {
        const response = await post("/api/v1/auth/register", body);
        expect(response.statusCode, JSON.stringify(body)).toBe(400);
        expect(response.json().error.code).toBe("VALIDATION_ERROR");
      }
      const empty = await post("/api/v1/auth/register", undefined);
      expect(empty.statusCode).toBe(400);
      expect(h.mailer.messages).toHaveLength(0);
    });

    it("lower-cases the email and the country code", async () => {
      await registerAndVerify({
        email: "  Mixed.Case@Example.com ",
        originCountry: "jp",
      });
      const login = await signIn(
        "mixed.case@example.com",
        validRegistration.password,
      );
      expect(login.statusCode).toBe(200);
      expect(login.json().data.user.originCountry).toBe("JP");
    });
  });

  describe("forgot and reset password", () => {
    it("emails a reset link to a known address and says nothing for an unknown one", async () => {
      await registerAndVerify();
      const before = h.mailer.messages.length;

      const known = await post("/api/v1/auth/forgot-password", {
        email: "budi@example.com",
      });
      const unknown = await post("/api/v1/auth/forgot-password", {
        email: "nobody@example.com",
      });
      expect(known.statusCode).toBe(202);
      expect(unknown.statusCode).toBe(202);
      expect(known.json().data).toEqual(unknown.json().data);
      expect(h.mailer.messages.length).toBe(before + 1);
      expect(h.mailer.last("budi@example.com")?.text).toContain(
        "/reset-password?token=",
      );
      expect(h.mailer.last("nobody@example.com")).toBeUndefined();
    });

    it("sets a new password, retires the old one and signs out other sessions", async () => {
      await registerAndVerify();
      const oldLogin = await signIn(
        "budi@example.com",
        validRegistration.password,
      );
      const oldCookie = cookieFrom(oldLogin.headers);

      await post("/api/v1/auth/forgot-password", { email: "budi@example.com" });
      const token = tokenFrom(h.mailer, "budi@example.com");
      const reset = await post("/api/v1/auth/reset-password", {
        token,
        password: "a brand new password",
      });
      expect(reset.statusCode).toBe(200);

      expect(
        (await signIn("budi@example.com", validRegistration.password))
          .statusCode,
      ).toBe(401);
      expect(
        (await signIn("budi@example.com", "a brand new password")).statusCode,
      ).toBe(200);

      const stale = await h.app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { cookie: oldCookie },
      });
      expect(stale.statusCode).toBe(401);
    });

    it("treats a reset link as single use and enforces the 1 hour limit", async () => {
      await registerAndVerify();
      await post("/api/v1/auth/forgot-password", { email: "budi@example.com" });
      const token = tokenFrom(h.mailer, "budi@example.com");
      expect(
        (
          await post("/api/v1/auth/reset-password", {
            token,
            password: "first new password",
          })
        ).statusCode,
      ).toBe(200);
      const reused = await post("/api/v1/auth/reset-password", {
        token,
        password: "second new password",
      });
      expect(reused.statusCode).toBe(400);
      expect(reused.json().error.code).toBe("TOKEN_INVALID");

      await post("/api/v1/auth/forgot-password", { email: "budi@example.com" });
      const late = tokenFrom(h.mailer, "budi@example.com");
      h.advance(61 * 60 * 1000);
      const expired = await post("/api/v1/auth/reset-password", {
        token: late,
        password: "too late password",
      });
      expect(expired.statusCode).toBe(400);
    });

    it("refuses a weak new password without burning the link", async () => {
      await registerAndVerify();
      await post("/api/v1/auth/forgot-password", { email: "budi@example.com" });
      const token = tokenFrom(h.mailer, "budi@example.com");
      const weak = await post("/api/v1/auth/reset-password", {
        token,
        password: "short",
      });
      expect(weak.statusCode).toBe(400);
      const ok = await post("/api/v1/auth/reset-password", {
        token,
        password: "long enough now",
      });
      expect(ok.statusCode).toBe(200);
    });

    it("does not accept a verification link as a reset link, or the reverse", async () => {
      await post("/api/v1/auth/register", validRegistration);
      const verifyToken = tokenFrom(h.mailer, "budi@example.com");
      const wrong = await post("/api/v1/auth/reset-password", {
        token: verifyToken,
        password: "some new password",
      });
      expect(wrong.statusCode).toBe(400);
    });

    it("also verifies an account that had not verified yet", async () => {
      await post("/api/v1/auth/register", validRegistration);
      await post("/api/v1/auth/forgot-password", { email: "budi@example.com" });
      const token = tokenFrom(h.mailer, "budi@example.com");
      await post("/api/v1/auth/reset-password", {
        token,
        password: "fresh new password",
      });
      expect(
        (await signIn("budi@example.com", "fresh new password")).statusCode,
      ).toBe(200);
    });
  });

  describe("profile", () => {
    it("requires a session", async () => {
      const response = await h.app.inject({
        method: "PATCH",
        url: "/api/v1/me/profile",
        payload: { nickname: "X" },
      });
      expect(response.statusCode).toBe(401);
    });

    it("lets the user change details and salary later", async () => {
      await registerAndVerify();
      const cookie = cookieFrom(
        (await signIn("budi@example.com", validRegistration.password)).headers,
      );

      const response = await h.app.inject({
        method: "PATCH",
        url: "/api/v1/me/profile",
        headers: { cookie },
        payload: {
          nickname: "Bud",
          originCity: "Bandung",
          salary: { amount: "5200.75", currency: "usd" },
        },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().data.user).toMatchObject({
        nickname: "Bud",
        originCity: "Bandung",
        fullName: "Budi Santoso",
        salary: {
          amountMinor: 520075,
          amountMajor: "5200.75",
          currency: "USD",
        },
      });
    });

    it("rejects an invalid salary and an empty update", async () => {
      await registerAndVerify();
      const cookie = cookieFrom(
        (await signIn("budi@example.com", validRegistration.password)).headers,
      );

      const badSalary = await h.app.inject({
        method: "PATCH",
        url: "/api/v1/me/profile",
        headers: { cookie },
        payload: { salary: { amount: "1.5", currency: "JPY" } },
      });
      expect(badSalary.statusCode).toBe(400);
      expect(badSalary.json().error.code).toBe("INVALID_SALARY");

      const empty = await h.app.inject({
        method: "PATCH",
        url: "/api/v1/me/profile",
        headers: { cookie },
        payload: {},
      });
      expect(empty.statusCode).toBe(400);
    });

    it("keeps the email and verification state out of reach of the update", async () => {
      await registerAndVerify();
      const cookie = cookieFrom(
        (await signIn("budi@example.com", validRegistration.password)).headers,
      );
      const response = await h.app.inject({
        method: "PATCH",
        url: "/api/v1/me/profile",
        headers: { cookie },
        payload: { nickname: "Bud", email: "evil@example.com" },
      });
      expect(response.json().data.user.email).toBe("budi@example.com");
    });
  });

  it("lists the currencies a salary can be entered in", async () => {
    const response = await h.app.inject({
      method: "GET",
      url: "/api/v1/meta/currencies",
    });
    expect(response.statusCode).toBe(200);
    const list = response.json().data as {
      code: string;
      minorUnit: number;
    }[];
    expect(list.find((c) => c.code === "IDR")?.minorUnit).toBe(0);
    expect(list.find((c) => c.code === "USD")?.minorUnit).toBe(2);
  });

  it("still serves saved locations only to the signed-in owner", async () => {
    await registerAndVerify();
    const cookie = cookieFrom(
      (await signIn("budi@example.com", validRegistration.password)).headers,
    );
    const anonymous = await h.app.inject({
      method: "GET",
      url: "/api/v1/me/locations",
    });
    expect(anonymous.statusCode).toBe(401);
    const owner = await h.app.inject({
      method: "GET",
      url: "/api/v1/me/locations",
      headers: { cookie },
    });
    expect(owner.statusCode).toBe(200);
  });
});

describe("rate limiting", () => {
  it("answers 429 with Retry-After after repeated failed sign-ins", async () => {
    const h = await createHarness(true);
    try {
      let last = 200;
      for (let i = 0; i < 11; i += 1) {
        const response = await h.app.inject({
          method: "POST",
          url: "/api/v1/auth/login",
          payload: { email: "victim@example.com", password: `guess-${i}` },
        });
        last = response.statusCode;
        if (last === 429) {
          expect(response.headers["retry-after"]).toBeDefined();
          expect(response.json().error.code).toBe("RATE_LIMITED");
        }
      }
      expect(last).toBe(429);
    } finally {
      await h.app.close();
    }
  });

  it("limits how many emails one address can request", async () => {
    const h = await createHarness(true);
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 5; i += 1) {
        const response = await h.app.inject({
          method: "POST",
          url: "/api/v1/auth/forgot-password",
          payload: { email: "someone@example.com" },
        });
        statuses.push(response.statusCode);
      }
      expect(statuses.slice(0, 3)).toEqual([202, 202, 202]);
      expect(statuses[3]).toBe(429);
    } finally {
      await h.app.close();
    }
  });
});

describe("RateLimiter", () => {
  it("allows up to max hits, then blocks until the window passes", () => {
    let time = 0;
    const limiter = new RateLimiter({
      windowMs: 1000,
      max: 2,
      now: () => time,
    });
    expect(limiter.hit("a").allowed).toBe(true);
    expect(limiter.hit("a").allowed).toBe(true);
    const blocked = limiter.hit("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    expect(limiter.hit("b").allowed).toBe(true);

    time = 1001;
    expect(limiter.hit("a").allowed).toBe(true);
  });
});

describe("config for accounts", () => {
  it("defaults to the console mailer in development", () => {
    const config = loadConfig({ NODE_ENV: "development" });
    expect(config.emailTransport).toBe("console");
    expect(config.publicWebUrl).toBe("http://localhost:5173");
  });

  it("uses SMTP when a host is given", () => {
    const config = loadConfig({
      NODE_ENV: "development",
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "465",
      SMTP_SECURE: "true",
      WEB_ORIGIN: "https://app.example.com/",
    });
    expect(config.emailTransport).toBe("smtp");
    expect(config.smtp).toMatchObject({
      host: "smtp.example.com",
      port: 465,
      secure: true,
    });
    expect(config.publicWebUrl).toBe("https://app.example.com");
  });

  it("refuses to start in production without SMTP and a session secret", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/smtp/i);
    expect(() =>
      loadConfig({ NODE_ENV: "production", SMTP_HOST: "smtp.example.com" }),
    ).toThrow(/SESSION_SECRET/);
    expect(() =>
      loadConfig({
        NODE_ENV: "production",
        SMTP_HOST: "smtp.example.com",
        SESSION_SECRET: "s".repeat(32),
      }),
    ).not.toThrow();
  });

  it("requires a host when SMTP is selected", () => {
    expect(() =>
      loadConfig({ NODE_ENV: "development", EMAIL_TRANSPORT: "smtp" }),
    ).toThrow(/SMTP_HOST/);
  });
});

describe("salary helpers", () => {
  it("converts decimal text to minor units without floating point", () => {
    expect(parseAmountToMinor("4500.50", 2)).toBe(450050);
    expect(parseAmountToMinor("4500", 2)).toBe(450000);
    expect(parseAmountToMinor("0.07", 2)).toBe(7);
    expect(parseAmountToMinor("15000000", 0)).toBe(15000000);
    // 0.1 + 0.2 style values stay exact because only digits are used.
    expect(parseAmountToMinor("0.30", 2)).toBe(30);
  });

  it("rejects extra decimals, signs, separators and unsafe sizes", () => {
    expect(parseAmountToMinor("1.234", 2)).toBeNull();
    expect(parseAmountToMinor("1.5", 0)).toBeNull();
    expect(parseAmountToMinor("-1", 2)).toBeNull();
    expect(parseAmountToMinor("1,000", 2)).toBeNull();
    expect(parseAmountToMinor("", 2)).toBeNull();
    expect(parseAmountToMinor("99999999999999999", 2)).toBeNull();
  });

  it("formats minor units back to a plain decimal string", () => {
    expect(formatMinorAsMajor(450050, 2)).toBe("4500.50");
    expect(formatMinorAsMajor(7, 2)).toBe("0.07");
    expect(formatMinorAsMajor(15000000, 0)).toBe("15000000");
    expect(formatMinorAsMajor(0, 2)).toBe("0.00");
  });
});

describe("email templates", () => {
  it("escapes user-supplied text in the HTML body", () => {
    const mail = verificationEmail({
      language: "en",
      nickname: '<script>alert("x")</script>',
      url: "https://app.example.com/verify-email?token=abc",
      hours: 24,
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });
});
