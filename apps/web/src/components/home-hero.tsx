import { ArrowRight, Globe2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { CitySummary } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { HeroShowcase } from "./hero-showcase";

interface HomeHeroProps {
  /** Cities used by the photo slideshow (empty while loading). */
  cities: CitySummary[];
  onExplore: () => void;
}

/** Main section: product name, what it does, and a slideshow of city photos. */
export function HomeHero({ cities, onExplore }: HomeHeroProps) {
  const { t } = useI18n();

  return (
    <section
      aria-labelledby="hero-title"
      className="hero-backdrop relative overflow-hidden"
    >
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-20">
        <div className="hero-rise text-center lg:text-left">
          <h1
            id="hero-title"
            className="gradient-text text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl"
          >
            {t.common.brandName}
          </h1>
          <p className="mt-3 text-xl font-medium tracking-tight text-ink sm:text-2xl">
            {t.common.tagline}
          </p>
          <p className="mx-auto mt-4 max-w-xl text-sm lg:mx-0 leading-relaxed text-ink-muted sm:text-base">
            {t.home.lead}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/60"
            >
              <Globe2 className="size-4" aria-hidden="true" />
              {t.home.ctaExplore}
            </button>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand-soft/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/60"
            >
              {t.home.ctaSimulate}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-5 flex items-start justify-center gap-2 text-xs text-ink-muted lg:justify-start">
            <span
              className="mt-1 inline-block size-1.5 shrink-0 rounded-full bg-amber-500"
              aria-hidden="true"
            />
            {t.home.sampleNote}
          </p>
        </div>

        <div className="hero-rise hero-rise-delay mx-auto w-full max-w-lg lg:max-w-none">
          <HeroShowcase cities={cities} />
        </div>
      </div>
    </section>
  );
}
