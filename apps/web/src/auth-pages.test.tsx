import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { countryOptions } from "./lib/countries";
import { normalizeSalaryInput } from "./lib/salary-input";

const USER = {
  id: "u1",
  email: "budi@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
  fullName: "Budi Santoso",
  nickname: "Budi",
  originCity: "Jakarta",
  originCountry: "ID",
  salary: {
    amountMinor: 15000000,
    amountMajor: "15000000",
    currency: "IDR",
    period: "monthly",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  emailVerified: true,
};

interface Reply {
  status?: number;
  body: unknown;
}

function ok(data: unknown, status = 200): Reply {
  return { status, body: { data, meta: { requestId: "t" } } };
}

function fail(
  status: number,
  code: string,
  message: string,
  details: unknown[] = [],
): Reply {
  return {
    status,
    body: { error: { code, message, details, requestId: "t" } },
  };
}

interface Call {
  method: string;
  path: string;
  body: unknown;
}

/** Stubs fetch with a fake API; `calls` records what the app sent. */
function mockApi(handler: (call: Call) => Reply | undefined): {
  calls: Call[];
} {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).replace("/api/v1", "");
      const call: Call = {
        method: init?.method ?? "GET",
        path,
        body:
          typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
      };
      calls.push(call);

      const custom = handler(call);
      let reply: Reply;
      if (custom) {
        reply = custom;
      } else if (path === "/countries") {
        reply = ok([
          {
            iso2: "ID",
            iso3: "IDN",
            name: "Indonesia",
            region: "Asia",
            subregion: null,
            capital: null,
            defaultCurrencyCode: "IDR",
          },
        ]);
      } else if (path === "/meta/currencies") {
        reply = ok([
          {
            code: "IDR",
            name: "Indonesian Rupiah",
            minorUnit: 0,
            symbol: "Rp",
          },
          { code: "USD", name: "US Dollar", minorUnit: 2, symbol: "$" },
        ]);
      } else if (path === "/auth/me") {
        reply = fail(401, "UNAUTHORIZED", "Sign in required.");
      } else {
        reply = fail(404, "NOT_FOUND", "Route not found");
      }
      return new Response(JSON.stringify(reply.body), {
        status: reply.status ?? 200,
        headers: { "content-type": "application/json" },
      });
    }),
  );
  return { calls };
}

function renderAt(route: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("salary input", () => {
  it("accepts plain numbers and US-style thousands separators", () => {
    expect(normalizeSalaryInput("15000000")).toBe("15000000");
    expect(normalizeSalaryInput(" 4500.50 ")).toBe("4500.50");
    expect(normalizeSalaryInput("15,000,000")).toBe("15000000");
    expect(normalizeSalaryInput("1,234.5")).toBe("1234.5");
  });

  it("refuses anything it would have to guess at", () => {
    for (const bad of ["", "abc", "-5", "15.000.000", "1,2", "1e6", "12 34x"]) {
      expect(normalizeSalaryInput(bad), bad).toBeNull();
    }
  });
});

describe("country list", () => {
  it("offers every ISO country, named in the chosen language and sorted", () => {
    const english = countryOptions("en");
    expect(english).toHaveLength(249);
    expect(english.find((c) => c.code === "ID")?.name).toBe("Indonesia");
    expect(english.find((c) => c.code === "DE")?.name).toBe("Germany");
    const names = english.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));

    expect(countryOptions("id").find((c) => c.code === "DE")?.name).toBe(
      "Jerman",
    );
  });
});

describe("header: sign in and register are separate from the profile", () => {
  it("offers Sign in and Register to a visitor, and no profile", async () => {
    mockApi(() => undefined);
    renderAt("/");
    expect(
      await screen.findByRole("link", { name: "Sign in" }),
    ).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(
      screen.queryByRole("link", { name: /^Account/ }),
    ).not.toBeInTheDocument();
  });

  it("shows only the profile (nickname, link to the account) once signed in", async () => {
    mockApi((call) =>
      call.path === "/auth/me" ? ok({ user: USER }) : undefined,
    );
    renderAt("/");
    const profile = await screen.findByRole("link", { name: "Account: Budi" });
    expect(profile).toHaveAttribute("href", "/account");
    expect(profile.textContent).toContain("B");
    expect(
      screen.queryByRole("link", { name: "Sign in" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Register" }),
    ).not.toBeInTheDocument();
  });

  it("puts Sign in and Register in the phone menu for a visitor", async () => {
    mockApi(() => undefined);
    renderAt("/");
    fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));
    const menu = document.getElementById("mobile-menu") as HTMLElement;
    expect(within(menu).getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      within(menu).getByRole("link", { name: "Register" }),
    ).toHaveAttribute("href", "/register");
  });

  it("goes from the profile page back to the sign-in buttons after signing out", async () => {
    let signedIn = true;
    mockApi((call) => {
      if (call.path === "/auth/me") {
        return signedIn
          ? ok({ user: USER })
          : fail(401, "UNAUTHORIZED", "Sign in required.");
      }
      if (call.path === "/auth/logout") {
        signedIn = false;
        return ok({ ok: true });
      }
      if (["/me/locations", "/me/simulations", "/cities"].includes(call.path)) {
        return ok([]);
      }
      return undefined;
    });
    renderAt("/account");
    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(
      await screen.findByRole("link", { name: "Register" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Account: Budi" }),
    ).not.toBeInTheDocument();
  });
});

describe("account page access", () => {
  it("sends a visitor who is not signed in from /account to register", async () => {
    mockApi(() => undefined);
    renderAt("/account");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Create your account",
      }),
    ).toBeInTheDocument();
  });

  it("sends a returning visitor from /account to sign in", async () => {
    window.localStorage.setItem("lifecost-has-account", "1");
    mockApi(() => undefined);
    renderAt("/account");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Welcome back" }),
    ).toBeInTheDocument();
  });
});

describe("register page", () => {
  async function fillForm() {
    await screen.findByRole("option", { name: /IDR · Indonesian Rupiah/ });
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Budi Santoso" },
    });
    fireEvent.change(screen.getByLabelText("Nickname"), {
      target: { value: "Budi" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "Budi@Example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct horse battery" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "correct horse battery" },
    });
    fireEvent.change(screen.getByLabelText("City you live in"), {
      target: { value: "Jakarta" },
    });
    fireEvent.change(screen.getByLabelText("Country"), {
      target: { value: "ID" },
    });
    fireEvent.change(screen.getByLabelText("Current monthly salary"), {
      target: { value: "15,000,000" },
    });
  }

  it("asks for every detail the account needs", async () => {
    mockApi(() => undefined);
    renderAt("/register");
    for (const label of [
      "Full name",
      "Nickname",
      "Email",
      "Password",
      "Confirm password",
      "City you live in",
      "Country",
      "Current monthly salary",
      "Currency",
    ]) {
      expect(await screen.findByLabelText(label)).toBeInTheDocument();
    }
    // No phone number field.
    expect(screen.queryByLabelText(/phone|telepon/i)).not.toBeInTheDocument();
  });

  it("explains what is missing instead of sending an incomplete form", async () => {
    const { calls } = mockApi(() => undefined);
    renderAt("/register");
    await screen.findByRole("option", { name: /IDR · Indonesian Rupiah/ });

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      (await screen.findAllByText("This field is required.")).length,
    ).toBeGreaterThan(2);
    expect(
      screen.getByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(screen.getByText("Use at least 8 characters.")).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/auth/register")).toBe(false);
  });

  it("flags a password confirmation that does not match", async () => {
    mockApi(() => undefined);
    renderAt("/register");
    await fillForm();
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "something else" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByText("The passwords do not match."),
    ).toBeInTheDocument();
  });

  it("suggests the currency of the chosen country", async () => {
    mockApi(() => undefined);
    renderAt("/register");
    await fillForm();
    await waitFor(() =>
      expect(screen.getByLabelText("Currency")).toHaveValue("IDR"),
    );
  });

  it("sends the details, then asks the user to check their email", async () => {
    const { calls } = mockApi((call) =>
      call.path === "/auth/register" ? ok({ accepted: true }, 202) : undefined,
    );
    renderAt("/register");
    await fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Check your email",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/budi@example\.com/)).toBeInTheDocument();

    const sent = calls.find((c) => c.path === "/auth/register");
    expect(sent?.method).toBe("POST");
    expect(sent?.body).toEqual({
      fullName: "Budi Santoso",
      nickname: "Budi",
      email: "Budi@Example.com",
      password: "correct horse battery",
      originCity: "Jakarta",
      originCountry: "ID",
      salary: { amount: "15000000", currency: "IDR" },
      language: "en",
    });

    // The next visit to the profile icon goes to sign in.
    expect(window.localStorage.getItem("lifecost-has-account")).toBe("1");
  });

  it("shows the development link when the API returns one", async () => {
    mockApi((call) =>
      call.path === "/auth/register"
        ? ok(
            {
              accepted: true,
              devLink: "http://localhost:5173/verify-email?token=abc",
            },
            202,
          )
        : undefined,
    );
    renderAt("/register");
    await fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    const link = await screen.findByRole("link", {
      name: /verify-email\?token=abc/,
    });
    expect(link).toHaveAttribute(
      "href",
      "http://localhost:5173/verify-email?token=abc",
    );
  });

  it("can send the verification email again", async () => {
    const { calls } = mockApi((call) =>
      call.path === "/auth/register" ||
      call.path === "/auth/resend-verification"
        ? ok({ accepted: true }, 202)
        : undefined,
    );
    renderAt("/register");
    await fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Send the link again" }),
    );

    expect(
      await screen.findByText(/a new link is on its way/i),
    ).toBeInTheDocument();
    expect(
      calls.find((c) => c.path === "/auth/resend-verification")?.body,
    ).toEqual({
      email: "budi@example.com",
      language: "en",
    });
  });

  it("shows server-side field errors next to the field", async () => {
    mockApi((call) =>
      call.path === "/auth/register"
        ? fail(
            400,
            "INVALID_SALARY",
            "IDR has no decimals. Enter a whole number.",
            [
              {
                field: "salary.amount",
                message: "IDR has no decimals. Enter a whole number.",
                code: "INVALID_SALARY",
              },
            ],
          )
        : undefined,
    );
    renderAt("/register");
    await fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByText("IDR has no decimals. Enter a whole number."),
    ).toBeInTheDocument();
  });

  it("is written in Indonesian when the language is switched", async () => {
    mockApi(() => undefined);
    renderAt("/register");
    fireEvent.click(screen.getByRole("button", { name: "id" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Buat akun Anda" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nama lengkap")).toBeInTheDocument();
    expect(screen.getByLabelText("Gaji bulanan saat ini")).toBeInTheDocument();
  });
});

describe("login page", () => {
  async function submitLogin() {
    fireEvent.change(await screen.findByLabelText("Email"), {
      target: { value: "budi@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct horse battery" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  }

  it("offers password recovery and a link to register", async () => {
    mockApi(() => undefined);
    renderAt("/login");
    expect(
      await screen.findByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(
      screen.getByRole("link", { name: "Create account" }),
    ).toHaveAttribute("href", "/register");
  });

  it("opens the explore page after signing in", async () => {
    let signedIn = false;
    mockApi((call) => {
      if (call.path === "/auth/login") {
        signedIn = true;
        return ok({ user: USER });
      }
      if (call.path === "/auth/me") {
        return signedIn
          ? ok({ user: USER })
          : fail(401, "UNAUTHORIZED", "Sign in required.");
      }
      return undefined;
    });
    renderAt("/login");
    await submitLogin();

    expect(
      await screen.findByRole("heading", { level: 1, name: "LifeCost" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Account: Budi" }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("lifecost-has-account")).toBe("1");
  });

  it("tells the user to verify the email and offers to resend the link", async () => {
    const { calls } = mockApi((call) => {
      if (call.path === "/auth/login") {
        return fail(
          403,
          "EMAIL_NOT_VERIFIED",
          "Verify your email before signing in.",
        );
      }
      if (call.path === "/auth/resend-verification") {
        return ok({ accepted: true }, 202);
      }
      return undefined;
    });
    renderAt("/login");
    await submitLogin();

    expect(
      await screen.findByText(/verify your email first/i),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Send the link again" }),
    );
    await waitFor(() =>
      expect(calls.some((c) => c.path === "/auth/resend-verification")).toBe(
        true,
      ),
    );
  });

  it("shows a plain message for a wrong password and keeps the user on the page", async () => {
    mockApi((call) =>
      call.path === "/auth/login"
        ? fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect.")
        : undefined,
    );
    renderAt("/login");
    await submitLogin();
    expect(
      await screen.findByText("Email or password is incorrect."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("explains rate limiting", async () => {
    mockApi((call) =>
      call.path === "/auth/login"
        ? fail(429, "RATE_LIMITED", "Too many attempts.")
        : undefined,
    );
    renderAt("/login");
    await submitLogin();
    expect(await screen.findByText(/too many attempts/i)).toBeInTheDocument();
  });

  it("confirms a verified email when arriving from the email link", async () => {
    mockApi(() => undefined);
    renderAt("/login?verified=1");
    expect(
      await screen.findByText("Your account is active. You can sign in now."),
    ).toBeInTheDocument();
  });
});

describe("email verification page", () => {
  it("activates the account from the link", async () => {
    const { calls } = mockApi((call) =>
      call.path === "/auth/verify-email" ? ok({ ok: true }) : undefined,
    );
    renderAt(`/verify-email?token=${"a".repeat(43)}`);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Email verified" }),
    ).toBeInTheDocument();
    expect(calls.filter((c) => c.path === "/auth/verify-email")).toHaveLength(
      1,
    );
    expect(calls.find((c) => c.path === "/auth/verify-email")?.body).toEqual({
      token: "a".repeat(43),
    });
    expect(screen.getByRole("link", { name: "Go to sign in" })).toHaveAttribute(
      "href",
      "/login?verified=1",
    );
  });

  it("explains a link that no longer works", async () => {
    mockApi((call) =>
      call.path === "/auth/verify-email"
        ? fail(
            400,
            "TOKEN_INVALID",
            "This verification link is invalid or has expired.",
          )
        : undefined,
    );
    renderAt(`/verify-email?token=${"b".repeat(43)}`);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This link did not work",
      }),
    ).toBeInTheDocument();
  });

  it("does not call the API when the link has no token", async () => {
    const { calls } = mockApi(() => undefined);
    renderAt("/verify-email");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This link did not work",
      }),
    ).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/auth/verify-email")).toBe(false);
  });
});

describe("forgot and reset password pages", () => {
  it("asks for an email and always answers the same way", async () => {
    const { calls } = mockApi((call) =>
      call.path === "/auth/forgot-password"
        ? ok({ accepted: true }, 202)
        : undefined,
    );
    renderAt("/forgot-password");
    fireEvent.change(await screen.findByLabelText("Email"), {
      target: { value: "Someone@Example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Check your email",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/If an account exists for someone@example\.com/),
    ).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/auth/forgot-password")?.body).toEqual(
      {
        email: "Someone@Example.com",
        language: "en",
      },
    );
  });

  it("rejects an email that is not an address before calling the API", async () => {
    const { calls } = mockApi(() => undefined);
    renderAt("/forgot-password");
    fireEvent.change(await screen.findByLabelText("Email"), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(
      await screen.findByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/auth/forgot-password")).toBe(false);
  });

  it("sets a new password from the emailed link", async () => {
    const { calls } = mockApi((call) =>
      call.path === "/auth/reset-password" ? ok({ ok: true }) : undefined,
    );
    renderAt(`/reset-password?token=${"c".repeat(43)}`);

    fireEvent.change(await screen.findByLabelText("New password"), {
      target: { value: "a brand new password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "a brand new password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));

    expect(
      await screen.findByText(/signed out everywhere/i),
    ).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/auth/reset-password")?.body).toEqual({
      token: "c".repeat(43),
      password: "a brand new password",
    });
  });

  it("checks the two passwords match before calling the API", async () => {
    const { calls } = mockApi(() => undefined);
    renderAt(`/reset-password?token=${"c".repeat(43)}`);
    fireEvent.change(await screen.findByLabelText("New password"), {
      target: { value: "a brand new password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "different" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));
    expect(
      await screen.findByText("The passwords do not match."),
    ).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/auth/reset-password")).toBe(false);
  });

  it("explains a reset link that was already used", async () => {
    mockApi((call) =>
      call.path === "/auth/reset-password"
        ? fail(
            400,
            "TOKEN_INVALID",
            "This reset link is invalid or has expired.",
          )
        : undefined,
    );
    renderAt(`/reset-password?token=${"d".repeat(43)}`);
    fireEvent.change(await screen.findByLabelText("New password"), {
      target: { value: "a brand new password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "a brand new password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save new password" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This link did not work",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("shows the invalid-link page when the reset link has no token", async () => {
    mockApi(() => undefined);
    renderAt("/reset-password");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "This link did not work",
      }),
    ).toBeInTheDocument();
  });
});

describe("account page", () => {
  it("shows the profile with salary and lets the user change it", async () => {
    const { calls } = mockApi((call) => {
      if (call.path === "/auth/me") return ok({ user: USER });
      if (call.path === "/me/profile") {
        return ok({
          user: {
            ...USER,
            salary: {
              ...USER.salary,
              amountMinor: 20000000,
              amountMajor: "20000000",
            },
          },
        });
      }
      if (["/me/locations", "/me/simulations", "/cities"].includes(call.path)) {
        return ok([]);
      }
      return undefined;
    });
    renderAt("/account");

    const salary = await screen.findByLabelText("Current monthly salary");
    expect(salary).toHaveValue("15000000");
    expect(screen.getByLabelText("Full name")).toHaveValue("Budi Santoso");
    expect(screen.getByText("Email verified")).toBeInTheDocument();

    fireEvent.change(salary, { target: { value: "20,000,000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Profile saved.")).toBeInTheDocument();
    const patch = calls.find((c) => c.path === "/me/profile");
    expect(patch?.method).toBe("PATCH");
    expect(patch?.body).toMatchObject({
      salary: { amount: "20000000", currency: "IDR" },
    });
  });

  it("signs the user out", async () => {
    let signedIn = true;
    mockApi((call) => {
      if (call.path === "/auth/me") {
        return signedIn
          ? ok({ user: USER })
          : fail(401, "UNAUTHORIZED", "Sign in required.");
      }
      if (call.path === "/auth/logout") {
        signedIn = false;
        return ok({ ok: true });
      }
      if (["/me/locations", "/me/simulations", "/cities"].includes(call.path)) {
        return ok([]);
      }
      return undefined;
    });
    window.localStorage.setItem("lifecost-has-account", "1");
    renderAt("/account");

    const header = await screen.findByRole("heading", {
      level: 1,
      name: "Account",
    });
    expect(header).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(
      within(document.body).queryByText("Your profile"),
    ).not.toBeInTheDocument();
  });
});

describe("auth page look", () => {
  it("uses the purple background, the diagonal icon pattern and see-through fields", async () => {
    mockApi(() => undefined);
    const { container } = renderAt("/login");
    const email = await screen.findByLabelText("Email");

    expect(container.querySelector("section.auth-bg")).not.toBeNull();
    // The LifeCost icon repeated as a pattern, tinted dark purple.
    const marks = container.querySelector("svg.auth-marks");
    expect(marks).not.toBeNull();
    expect(marks?.getAttribute("class")).toContain("text-violet-950");
    expect(marks?.querySelector("pattern")).not.toBeNull();
    // Semi-transparent field background.
    expect(email.className).toMatch(/bg-white\/\d+/);
    expect(container.querySelector(".auth-card")).not.toBeNull();
  });
});
