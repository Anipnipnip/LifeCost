import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CitySummary } from "../lib/api";
import { LanguageProvider } from "../lib/i18n";
import { LANDMARKS, largePhotoUrl } from "../lib/landmarks";
import { computeGeometry, LandmarkArc } from "./landmark-arc";
import { isPhoneWidth, LandmarkGallery } from "./landmark-gallery";
import { SETTLE_DELAY_MS } from "./landmark-strip";

function city(slug: string, name: string, countryName: string): CitySummary {
  return {
    slug,
    name,
    countryIso2: "XX",
    timezone: "UTC",
    currencyCode: "USD",
    latitude: 0,
    longitude: 0,
    costIndex: 50,
    countryName,
    countryIso3: "XXX",
    totalMonthlyMinor: 100000,
    totalMonthlyMajor: "1000.00",
    observationCount: 7,
    datasetKind: "synthetic-sample",
  };
}

const cities = [
  city("jakarta", "Jakarta", "Indonesia"),
  city("paris", "Paris", "France"),
  city("tokyo", "Tokyo", "Japan"),
];

const fiveCities = [
  ...cities,
  city("berlin", "Berlin", "Germany"),
  city("rome", "Rome", "Italy"),
];

function wrap(children: React.ReactNode) {
  return (
    <LanguageProvider>
      <MemoryRouter>{children}</MemoryRouter>
    </LanguageProvider>
  );
}

function renderArc(onSelectCity = vi.fn()) {
  render(
    wrap(
      <LandmarkArc
        cities={cities}
        selectedSlug="jakarta"
        onSelectCity={onSelectCity}
      />,
    ),
  );
  return onSelectCity;
}

function renderGallery(onSelectCity = vi.fn(), list = cities) {
  render(
    wrap(
      <LandmarkGallery
        cities={list}
        selectedSlug="jakarta"
        onSelectCity={onSelectCity}
      />,
    ),
  );
  return onSelectCity;
}

/** Makes every element report this width, so the gallery picks a layout. */
function mockWidth(width: number) {
  return vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    width,
    height: 600,
    top: 0,
    left: 0,
    right: width,
    bottom: 600,
    x: 0,
    y: 0,
    toJSON() {
      return {};
    },
  } as DOMRect);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("LandmarkArc (tablet and desktop)", () => {
  it("shows the city and country when hovering a landmark card", () => {
    renderArc();
    const card = screen.getByRole("button", { name: /^Paris, France/ });
    fireEvent.pointerEnter(card, { pointerType: "mouse" });

    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.textContent).toContain("Paris");
    expect(tooltip.textContent).toContain("France");
    expect(tooltip.textContent).toContain("Eiffel Tower");
  });

  it("selects a city when its card is clicked", () => {
    const onSelect = renderArc();
    fireEvent.click(screen.getByRole("button", { name: /^Tokyo, Japan/ }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "tokyo" }),
    );
  });

  it("shows neither a drag tip nor photo credits in the gallery", () => {
    renderArc();
    expect(screen.queryByText(/drag to rotate/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Uwe Aranas/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Wikimedia/)).not.toBeInTheDocument();
  });

  it("has no globe button", () => {
    renderArc();
    expect(
      screen.queryByRole("button", { name: /globe/i }),
    ).not.toBeInTheDocument();
  });

  it("slightly enlarges the selected card", () => {
    renderArc();
    const jakarta = screen.getByRole("button", { name: /^Jakarta, Indonesia/ });
    expect(jakarta.style.transform).toContain("scale(1.06)");
  });
});

describe("LandmarkGallery layout choice", () => {
  it("treats screens under 640px as smartphones", () => {
    expect(isPhoneWidth(320)).toBe(true);
    expect(isPhoneWidth(639)).toBe(true);
    expect(isPhoneWidth(640)).toBe(false);
    expect(isPhoneWidth(1440)).toBe(false);
  });

  it("uses the rotating arc on a desktop, not a scrolling row", () => {
    mockWidth(1280);
    renderGallery();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    const jakarta = screen.getByRole("button", { name: /^Jakarta, Indonesia/ });
    expect(jakarta.style.transform).toContain("rotate(");
  });

  it("uses the arc on a tablet too", () => {
    mockWidth(820);
    renderGallery();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("LandmarkStrip (smartphone)", () => {
  it("shows the landmarks in one horizontal row to scroll left and right", () => {
    mockWidth(390);
    renderGallery();

    const row = screen.getByRole("list");
    expect(row.className).toContain("overflow-x-auto");
    expect(row.className).toContain("snap-x");
    // Triple list: each city appears 3 times
    expect(within(row).getAllByRole("button")).toHaveLength(cities.length * 3);
  });

  it("is not a ring: cards are not rotated, moved or enlarged", () => {
    mockWidth(390);
    renderGallery();
    const row = screen.getByRole("list");
    for (const card of within(row).getAllByRole("button")) {
      expect(card.style.transform).toBe("");
      expect(card.style.filter).not.toContain("blur");
    }
    expect(
      screen.queryByRole("button", { name: /rotate to/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("marks the selected card and describes it underneath", () => {
    mockWidth(390);
    renderGallery();
    // Triple list: multiple Jakarta / Paris buttons exist
    const jakartaCards = screen.getAllByRole("button", { name: /^Jakarta, Indonesia/ });
    expect(jakartaCards.length).toBeGreaterThan(0);
    for (const card of jakartaCards) {
      expect(card).toHaveAttribute("aria-pressed", "true");
    }
    const parisCards = screen.getAllByRole("button", { name: /^Paris, France/ });
    for (const card of parisCards) {
      expect(card).toHaveAttribute("aria-pressed", "false");
    }

    expect(
      screen.getByRole("heading", { level: 3, name: "Jakarta" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/National Monument/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Calculator" })).toHaveAttribute(
      "href",
      "/calculator?city=jakarta",
    );
    expect(screen.getByRole("link", { name: "Compare" })).toHaveAttribute(
      "href",
      "/compare?base=jakarta",
    );
  });

  it("selects a city when its card is tapped", () => {
    mockWidth(390);
    const onSelect = renderGallery();
    // Click the first Tokyo card in the list
    fireEvent.click(screen.getAllByRole("button", { name: /^Tokyo, Japan/ })[0]);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "tokyo" }),
    );
  });

  it("selects the card nearest the middle once scrolling stops", () => {
    mockWidth(390);
    vi.useFakeTimers();

    // Use data-loop-idx for position mock (avoids duplicate-slug ambiguity).
    // fiveCities (5) → tripled = 15 cards; middle copy starts at index 5.
    // Rome is at real index 4, so looped index 5+4=9 → offset 9*150=1350.
    // With clientWidth=390: middle = scrollLeft+195. For looped[9] centre
    // (1350+72=1422) to be nearest: scrollLeft = 1422-195 = 1227.
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
      function (this: HTMLElement) {
        const idx = Number(this.getAttribute("data-loop-idx") ?? "-1");
        return idx >= 0 ? idx * 150 : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(144);

    const onSelect = renderGallery(vi.fn(), fiveCities);
    const row = screen.getByRole("list");
    Object.defineProperty(row, "clientWidth", {
      configurable: true,
      value: 390,
    });
    // scrollLeft=1227 → middle=1422 → nearest=looped[9] (rome, middle copy)
    Object.defineProperty(row, "scrollLeft", {
      configurable: true,
      value: 1227,
    });

    fireEvent.scroll(row);
    expect(onSelect).not.toHaveBeenCalled(); // still moving

    act(() => {
      vi.advanceTimersByTime(SETTLE_DELAY_MS + 20);
    });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "rome" }),
    );
  });

  it("does not reselect the city that is already selected", () => {
    mockWidth(390);
    vi.useFakeTimers();
    // Use data-loop-idx for unambiguous position mock.
    // cities (3) tripled = 9 cards; middle copy starts at index n=3.
    // Jakarta is real index 0, looped index 3 → offset 3*150=450, centre 522.
    // clientWidth=144: middle = scrollLeft+72. For looped[3] centre (522)
    // to be nearest: scrollLeft = 450.
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
      function (this: HTMLElement) {
        const idx = Number(this.getAttribute("data-loop-idx") ?? "-1");
        return idx >= 0 ? idx * 150 : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(144);

    const onSelect = renderGallery();
    const row = screen.getByRole("list");
    Object.defineProperty(row, "clientWidth", {
      configurable: true,
      value: 144,
    });
    // Middle (450 + 72 = 522) is over Jakarta in the middle copy, which is selected.
    Object.defineProperty(row, "scrollLeft", {
      configurable: true,
      value: 450,
    });
    fireEvent.scroll(row);
    act(() => {
      vi.advanceTimersByTime(SETTLE_DELAY_MS + 20);
    });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows no drag tip and no photo credits either", () => {
    mockWidth(390);
    renderGallery();
    expect(screen.queryByText(/drag to rotate/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Wikimedia/)).not.toBeInTheDocument();
  });
});

describe("computeGeometry (arc)", () => {
  it("fits the screen width with room above and below on tablets and desktops", () => {
    for (const width of [640, 820, 1100, 1440]) {
      const geo = computeGeometry(width);
      expect(
        geo.cx - geo.radius - geo.cardW / 2,
        `left margin at ${width}px`,
      ).toBeGreaterThanOrEqual(0);
      expect(
        geo.cx + geo.radius + geo.cardW / 2,
        `right margin at ${width}px`,
      ).toBeLessThanOrEqual(width);

      const above = geo.cy - geo.radius - (geo.cardH * geo.selectedScale) / 2;
      expect(above, `top margin at ${width}px`).toBeGreaterThanOrEqual(24);

      const lowestCard =
        geo.cy -
        geo.radius * Math.cos((geo.maxDeg * Math.PI) / 180) +
        geo.cardH / 2;
      expect(
        geo.height - lowestCard,
        `bottom margin at ${width}px`,
      ).toBeGreaterThanOrEqual(24);
    }
  });

  it("shows only the upper half of the ring", () => {
    const geo = computeGeometry(1100);
    expect(geo.maxDeg).toBeLessThan(120);
    expect(geo.selectedScale).toBeGreaterThan(1);
  });
});

describe("Landmark manifest", () => {
  it("records a licence, author and source page for every photo", () => {
    for (const [slug, photo] of Object.entries(LANDMARKS)) {
      expect(photo.license, slug).not.toBe("");
      expect(photo.author, slug).not.toBe("");
      expect(photo.sourcePage, slug).toMatch(
        /^https:\/\/(commons|en)\.wikipedia\.org\/wiki\/File:|^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
      );
      expect(photo.image, slug).toMatch(
        /^https:\/\/(thumb|upload)\.wikimedia\.org\//,
      );
    }
  });

  it("asks for the standard 500px thumbnail for the hero slideshow", () => {
    const paris = LANDMARKS.paris;
    expect(paris).toBeDefined();
    if (!paris) return;
    expect(paris.image).toContain("/330px-");
    expect(largePhotoUrl(paris)).toContain("/500px-");
    expect(largePhotoUrl(paris)).not.toContain("/330px-");
  });
});
