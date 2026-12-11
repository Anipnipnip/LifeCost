import { ArrowLeftRight, ArrowRight, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { CitySummary } from "../lib/api";
import { formatMoney, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";

/** Props shared by the desktop arc and the phone strip. */
export interface LandmarkViewProps {
  cities: CitySummary[];
  selectedSlug: string | null;
  onSelectCity: (city: CitySummary) => void;
  fxRates?: Record<string, number>;
  showIdr?: boolean;
}

/** Two-letter fallback shown when a landmark photo cannot be loaded. */
export function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface CityPriceProps {
  city: CitySummary;
  fxRates?: Record<string, number> | undefined;
  showIdr?: boolean | undefined;
}

/** Monthly cost of the city — IDR as the primary price, local currency smaller. */
export function CityPrice({ city, fxRates, showIdr = false }: CityPriceProps) {
  const { t } = useI18n();
  const idr = toIdr(city.totalMonthlyMajor, city.currencyCode, fxRates);
  const isAlreadyIdr = city.currencyCode === "IDR";

  if (isAlreadyIdr) {
    return (
      <div>
        <p className="text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
          {formatMoney(city.totalMonthlyMajor, "IDR")}
          <span className="ml-1 text-sm font-normal text-ink-muted">
            {t.common.monthShort}
          </span>
        </p>
      </div>
    );
  }

  if (idr !== null) {
    return (
      <div>
        <p className="text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
          {formatMoney(idr, "IDR")}
          <span className="ml-1 text-sm font-normal text-ink-muted">
            {t.common.monthShort}
          </span>
        </p>
        {showIdr && (
          <p className="text-sm tabular-nums text-ink-muted">
            {formatMoney(city.totalMonthlyMajor, city.currencyCode)}
          </p>
        )}
      </div>
    );
  }

  // Fallback: no FX rate available
  return (
    <div>
      <p className="text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
        {formatMoney(city.totalMonthlyMajor, city.currencyCode)}
        <span className="ml-1 text-sm font-normal text-ink-muted">
          {t.common.monthShort}
        </span>
      </p>
    </div>
  );
}

/** Simulate, Compare and Detail buttons for the selected city. */
export function CityLinks({ city }: { city: CitySummary }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Link
        to={`/city/${encodeURIComponent(city.slug)}`}
        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-violet-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      >
        {t.explore.cityDetail}
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </Link>
      <Link
        to={`/calculator?city=${encodeURIComponent(city.slug)}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-4 py-2 text-xs font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-soft hover:text-brand"
      >
        {t.explore.simulateInCity}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
      <Link
        to={`/compare?base=${encodeURIComponent(city.slug)}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-4 py-2 text-xs font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-soft hover:text-brand"
      >
        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
        {t.explore.compareFromCity}
      </Link>
    </div>
  );
}
