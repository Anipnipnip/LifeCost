import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

function renderApp(route = "/") {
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

describe("Web app shell", () => {
  it("renders the tagline on the explore route", () => {
    renderApp("/");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Know the cost before you move.",
    );
  });

  it("exposes primary navigation", () => {
    renderApp("/");
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.textContent).toContain("Explore");
    expect(nav.textContent).toContain("Compare");
    expect(nav.textContent).toContain("Calculator");
  });

  it("states the milestone instead of faking destination results", () => {
    renderApp("/");

    fireEvent.change(screen.getByLabelText("Search a country or city"), {
      target: { value: "Tokyo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Explore" }));

    expect(screen.getByRole("status").textContent).toContain("belum ada di daftar negara");
  });

  it("renders the not-found route for unknown paths", () => {
    renderApp("/nope");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "does not exist",
    );
  });
});

describe("API status badge", () => {
  it("reports the API as offline when the health request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down")),
    );

    renderApp("/");

    expect(await screen.findByText("API offline")).toBeDefined();
    vi.unstubAllGlobals();
  });
});
