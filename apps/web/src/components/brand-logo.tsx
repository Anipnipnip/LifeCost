import { cn } from "../lib/cn";
import { useI18n } from "../lib/i18n";

/** Logo files in `public/assets`. The colour version is for light backgrounds. */
export const LOGO_COLOR_SRC = "/assets/lifecost-logo.png";
/** The white version is for dark and purple backgrounds. */
export const LOGO_WHITE_SRC = "/assets/lifecost-logo-white.png";

interface BrandLogoProps {
  /** Height classes, e.g. "h-7". The width follows the artwork. */
  className?: string;
  /**
   * "auto" follows the light/dark theme. "light-bg" always uses the colour
   * logo and "dark-bg" always uses the white logo, for sections whose
   * background does not change with the theme.
   */
  surface?: "auto" | "light-bg" | "dark-bg";
}

/** LifeCost logo that picks the version readable on the current background. */
export function BrandLogo({ className, surface = "auto" }: BrandLogoProps) {
  const { t } = useI18n();
  const alt = t.common.brandName;
  const size = cn("w-auto", className);

  if (surface === "light-bg") {
    return <img src={LOGO_COLOR_SRC} alt={alt} className={size} />;
  }
  if (surface === "dark-bg") {
    return <img src={LOGO_WHITE_SRC} alt={alt} className={size} />;
  }
  return (
    <>
      <img src={LOGO_COLOR_SRC} alt={alt} className={cn(size, "dark:hidden")} />
      <img
        src={LOGO_WHITE_SRC}
        alt={alt}
        className={cn(size, "hidden dark:block")}
      />
    </>
  );
}
