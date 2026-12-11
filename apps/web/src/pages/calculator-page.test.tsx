import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";

const CITIES = [
  {
    slug: "jakarta",
    name: "Jakarta",
    countryIso2: "ID",
    countryName: "Indonesia",
    currencyCode: "IDR",
  },
  {
    slug: "kuala-lumpur",
    name: "Kuala Lumpur",
    countryIso2: "MY",
    countryName: "Malaysia",
    currencyCode: "MYR",
  },
];

const FX = { base: "USD", rates: { IDR: 18405, MYR: 4.1685, USD: 1 } };

function user(amountMajor: string, currency: string) {
  return {
    id: "u1",
    email: "budi@example.com",
    createdAt: "2026-01-01T00:00:00.000Z",
    fullName: "Budi Santoso",
    nickname: "Budi",
    originCity: "Jakarta",
    originCountry: "ID",
    salary: {
      amountMinor: Number(amountMajor),
      amountMajor,
      currency,
      period: "monthly",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
    emailVerified: true,
  };
}

function mockApi(signedIn: ReturnType<typeof user> | null) {
  const calculations: { monthlyNetIncome: number; citySlug: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).replace("/api/v1", "");
      let status = 200;
      let body: unknown;
      if (path === "/cities") {
        body = { data: CITIES, meta: { requestId: "t" } };
      } else if (path === "/meta/fx") {
        body = { data: FX, meta: { requestId: "t" } };
      } else if (path === "/auth/me" && signedIn) {
        body = { data: { user: signedIn }, meta: { requestId: "t" } };
      } else if (path === "/calculate") {
        calculations.push(JSON.parse(String(init?.body)));
        status = 500;
        body = {
          error: { code: "X", message: "stub", details: [], requestId: "t" },
        };
      } else {
        status = path === "/auth/me" ? 401 : 404;
        body = {
          error: { code: "X", message: "stub", details: [], requestId: "t" },
        };
      }
      return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
      });
    }),
  );
  return calculations;
}

function renderCalculator() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/calculator?city=jakarta"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("calculator default income", () => {
  it("starts at 0 for a visitor who has no account", async () => {
    const calculations = mockApi(null);
    renderCalculator();
    const income = await screen.findByLabelText(/Net monthly income/);
    await waitFor(() => expect(calculations.length).toBeGreaterThan(0));
    expect(income).toHaveValue(0);
    expect(calculations[0]?.monthlyNetIncome).toBe(0);
  });

  it("starts from the salary given at registration", async () => {
    const calculations = mockApi(user("15000000", "IDR"));
    renderCalculator();
    const income = await screen.findByLabelText(/Net monthly income/);
    await waitFor(() => expect(income).toHaveValue(15000000));
    await waitFor(() =>
      expect(calculations.at(-1)?.monthlyNetIncome).toBe(15000000),
    );
    expect(
      screen.getByText(/Prefilled from your registered salary/),
    ).toBeTruthy();
  });

  it("converts the salary into the currency of another city", async () => {
    const calculations = mockApi(user("18405000", "IDR"));
    renderCalculator();
    const city = await screen.findByLabelText("City");
    await waitFor(() =>
      expect(screen.getByLabelText(/Net monthly income/)).toHaveValue(18405000),
    );
    fireEvent.change(city, { target: { value: "kuala-lumpur" } });
    await waitFor(() =>
      expect(screen.getByLabelText(/Net monthly income/)).toHaveValue(4168.5),
    );
    await waitFor(() =>
      expect(calculations.at(-1)).toMatchObject({
        citySlug: "kuala-lumpur",
        monthlyNetIncome: 4168.5,
      }),
    );
  });

  it("keeps what the visitor typed when the city changes", async () => {
    mockApi(user("15000000", "IDR"));
    renderCalculator();
    const income = await screen.findByLabelText(/Net monthly income/);
    await waitFor(() => expect(income).toHaveValue(15000000));
    fireEvent.change(income, { target: { value: "9000000" } });
    fireEvent.change(screen.getByLabelText("City"), {
      target: { value: "kuala-lumpur" },
    });
    expect(screen.getByLabelText(/Net monthly income/)).toHaveValue(9000000);
  });
});
