import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageProvider } from "../lib/i18n";
import { BrandLogo, LOGO_COLOR_SRC, LOGO_WHITE_SRC } from "./brand-logo";

function renderLogo(surface?: "auto" | "light-bg" | "dark-bg") {
  return render(
    <LanguageProvider>
      <BrandLogo className="h-7" surface={surface} />
    </LanguageProvider>,
  );
}

describe("BrandLogo", () => {
  it("renders the colour logo for light themes and the white logo for dark themes", () => {
    renderLogo();
    const images = screen.getAllByAltText("LifeCost");
    expect(images).toHaveLength(2);

    const colour = images.find(
      (img) => img.getAttribute("src") === LOGO_COLOR_SRC,
    );
    const white = images.find(
      (img) => img.getAttribute("src") === LOGO_WHITE_SRC,
    );
    expect(colour).toBeDefined();
    expect(white).toBeDefined();
    // The theme decides which one is visible.
    expect(colour?.className).toContain("dark:hidden");
    expect(white?.className).toContain("hidden");
    expect(white?.className).toContain("dark:block");
  });

  it("always uses the white logo on a dark background section", () => {
    renderLogo("dark-bg");
    const images = screen.getAllByAltText("LifeCost");
    expect(images).toHaveLength(1);
    expect(images[0]?.getAttribute("src")).toBe(LOGO_WHITE_SRC);
  });

  it("always uses the colour logo on a light background section", () => {
    renderLogo("light-bg");
    const images = screen.getAllByAltText("LifeCost");
    expect(images).toHaveLength(1);
    expect(images[0]?.getAttribute("src")).toBe(LOGO_COLOR_SRC);
  });
});
