import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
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
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows the brand name, tagline and purpose at the top of the home page", () => {
    renderApp("/");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "LifeCost",
    );
    expect(
      within(screen.getByRole("main")).getByText(
        "Know the cost before you move.",
        { selector: "p" },
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/compare two destinations side by side/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /editorial estimates calibrated to public references, not live market prices/,
      ),
    ).toBeInTheDocument();
  });

  it("puts the stats and product description in a second section below the hero", () => {
    renderApp("/");
    const hero = screen
      .getByRole("heading", { level: 1, name: "LifeCost" })
      .closest("section");
    const overview = screen.getByRole("region", { name: "Overview" });
    expect(hero).not.toBeNull();
    // The overview follows the hero in the page.
    expect(
      (hero as HTMLElement).compareDocumentPosition(overview) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Stats live there, not in the hero.
    expect(
      within(overview).getByText("kota", { exact: false }),
    ).toBeInTheDocument();
    expect(
      within(overview).getByText(/Apa itu LifeCost|What is LifeCost/),
    ).toBeInTheDocument();
    expect(
      within(hero as HTMLElement).queryByText("kota"),
    ).not.toBeInTheDocument();
  });

  it("shows the city photo slideshow in the hero", () => {
    renderApp("/");
    const hero = screen
      .getByRole("heading", { level: 1, name: "LifeCost" })
      .closest("section");
    expect(within(hero as HTMLElement).getByRole("img")).toBeInTheDocument();
  });

  it("exposes primary and mobile navigation", () => {
    renderApp("/");
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.textContent).toContain("Explore");
    expect(nav.textContent).toContain("Compare");
    expect(nav.textContent).toContain("Calculator");
  });

  it("puts navigation and the theme switch in a hamburger menu on phones", () => {
    renderApp("/");
    // Closed by default: no bottom bar, no menu.
    expect(
      screen.queryByRole("navigation", { name: "Mobile" }),
    ).not.toBeInTheDocument();

    const burger = screen.getByRole("button", { name: "Open menu" });
    expect(burger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(burger);

    const mobileNav = screen.getByRole("navigation", { name: "Mobile" });
    expect(mobileNav.textContent).toContain("Explore");
    expect(mobileNav.textContent).toContain("Compare");
    expect(mobileNav.textContent).toContain("Calculator");
    expect(mobileNav.textContent).toContain("Data");

    const menu = document.getElementById("mobile-menu");
    expect(menu).not.toBeNull();
    expect(
      within(menu as HTMLElement).getByRole("button", { name: "Dark theme" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(
      screen.queryByRole("navigation", { name: "Mobile" }),
    ).not.toBeInTheDocument();
  });

  it("closes the hamburger menu with Escape", () => {
    renderApp("/");
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("navigation", { name: "Mobile" }),
    ).not.toBeInTheDocument();
  });

  it("offers only the landmark and by-region views, with landmarks first", () => {
    renderApp("/");
    const landmarks = screen.getByRole("button", { name: "Landmarks" });
    expect(landmarks).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.queryByRole("button", { name: "Globe" }),
    ).not.toBeInTheDocument();

    const dirButton = screen.getByRole("button", { name: "By Region" });
    fireEvent.click(dirButton);
    expect(dirButton).toHaveAttribute("aria-pressed", "true");
    expect(landmarks).toHaveAttribute("aria-pressed", "false");
  });

  it("switches language between English and Indonesian", () => {
    renderApp("/");
    const idButton = screen.getByRole("button", { name: "id" });
    fireEvent.click(idButton);

    expect(
      within(screen.getByRole("main")).getByText(
        "Ketahui biayanya sebelum Anda pindah.",
        { selector: "p" },
      ),
    ).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.textContent).toContain("Jelajahi");
    expect(nav.textContent).toContain("Bandingkan");
    expect(nav.textContent).toContain("Kalkulator");
  });

  it("states an honest empty message when search has no match", () => {
    renderApp("/");

    fireEvent.change(screen.getByLabelText("Search a country or city"), {
      target: { value: "UnknownCityXYZ" },
    });

    expect(screen.getByRole("status").textContent).toContain("No match for");
  });

  it("renders the not-found route for unknown paths", () => {
    renderApp("/nope");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "Page not found.",
    );
  });
});

describe("Header and footer", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows no API status badge and keeps sign in and register out of the main menu", () => {
    renderApp("/");
    expect(screen.queryByText(/API (online|offline)/)).not.toBeInTheDocument();

    // Signed out: Sign in and Register sit at the top right, with no profile link.
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(
      screen.queryByRole("link", { name: /^Account/ }),
    ).not.toBeInTheDocument();

    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(primary.textContent).not.toContain("Sign in");
    expect(primary.textContent).not.toContain("Register");
  });

  it("renders the LifeCost copyright line", () => {
    renderApp("/");
    const year = new Date().getFullYear();
    expect(
      screen.getByText(`© ${year} LifeCost. All rights reserved.`),
    ).toBeInTheDocument();
  });

  it("keeps the footer to centred text with no navigation links", () => {
    renderApp("/");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).queryAllByRole("link")).toHaveLength(0);
    expect(footer.className).not.toContain("justify-between");
  });

  it("does not show the sample/date/quality badge next to the explore heading", () => {
    renderApp("/");
    expect(screen.queryByText(/Quality:/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sample data")).not.toBeInTheDocument();
  });

  it("keeps photo attribution on the Data page instead of the gallery", () => {
    renderApp("/methodology");
    expect(
      screen.getByRole("heading", { name: "Photo credits" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/CEphoto, Uwe Aranas/)).toBeInTheDocument();
    const licence = screen.getAllByRole("link", { name: "CC BY-SA 3.0" })[0];
    expect(licence?.getAttribute("href")).toMatch(/^https:\/\/.*File:/);
  });

  it("does not show the removed eyebrow text", () => {
    renderApp("/");
    expect(
      screen.queryByText(/cost-of-living intelligence/i),
    ).not.toBeInTheDocument();
  });
});
