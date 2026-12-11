import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { Reveal } from "./reveal";
import { ScrambleNumber } from "./scramble-number";

interface HomeOverviewProps {
  cityCount: number | null;
  countryCount: number | null;
  categoryCount: number | null;
}

function Stat({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse items-center">
      <dt className="mt-1 text-xs text-ink-muted sm:text-sm">{label}</dt>
      <dd className="gradient-text text-4xl font-semibold tabular-nums sm:text-6xl">
        <ScrambleNumber value={value} />
      </dd>
    </div>
  );
}

/**
 * Section 2: what LifeCost is, where the data comes from, and a prominent
 * "all figures are estimates" disclaimer.
 */
export function HomeOverview({
  cityCount,
  countryCount,
  categoryCount,
}: HomeOverviewProps) {
  const { t } = useI18n();
  const a = t.home.about;

  return (
    <section aria-label={t.home.overviewLabel} className="relative">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        {/* Stats */}
        <Reveal>
          <dl className="mx-auto grid max-w-3xl grid-cols-3 gap-4 text-center">
            <Stat value={cityCount} label={t.home.statCities} />
            <Stat value={countryCount} label={t.home.statCountries} />
            <Stat value={categoryCount} label={t.home.statCategories} />
          </dl>
        </Reveal>

        {/* What is LifeCost + Data sources */}
        <Reveal delay={80}>
          <div className="mt-14 grid gap-8 md:grid-cols-2 md:gap-12">
            {/* Left: product description */}
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
                {a.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {a.body}
              </p>
            </div>

            {/* Right: data sources */}
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
                {a.sourceTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {a.sourceBody}
              </p>
              <Link
                to="/methodology"
                className="mt-3 inline-block text-xs font-semibold text-brand-soft underline underline-offset-2 hover:opacity-80"
              >
                {t.nav.methodology} →
              </Link>
            </div>
          </div>
        </Reveal>

        {/* Prominent estimate disclaimer */}
        <Reveal delay={160}>
          <div className="mt-10 flex items-start gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 px-5 py-4">
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-lg font-bold text-amber-600"
            >
              ⚠
            </span>
            <p className="text-sm font-medium leading-relaxed text-amber-900 dark:text-amber-200">
              {a.disclaimer}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
