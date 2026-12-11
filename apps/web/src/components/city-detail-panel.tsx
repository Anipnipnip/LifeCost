import { AlertCircle, ArrowLeftRight, ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import type { CityDetail } from "../lib/api";
import { formatMoney, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";

/** Category icon map — simple coloured dot fallback for unlisted ones. */
const CATEGORY_COLORS: Record<string, string> = {
  HOUSING: "bg-violet-500",
  FOOD: "bg-emerald-500",
  TRANSPORT: "bg-sky-500",
  HEALTHCARE: "bg-rose-500",
  UTILITIES: "bg-amber-500",
  EDUCATION: "bg-indigo-500",
  ENTERTAINMENT: "bg-pink-500",
};

interface CityDetailPanelProps {
  detail: CityDetail;
  fxRates?: Record<string, number>;
  showIdr?: boolean;
  loading?: boolean;
}

/**
 * Wise-inspired detail card shown below the landmark gallery when a city is
 * selected. Displays monthly total, per-category breakdown, annual estimate,
 * a prominent estimate disclaimer, and action buttons.
 */
export function CityDetailPanel({
  detail,
  fxRates,
  showIdr = false,
  loading = false,
}: CityDetailPanelProps) {
  const { t } = useI18n();
  const ex = t.explore;

  const totalMonthlyIdr =
    showIdr && detail.currencyCode !== "IDR"
      ? toIdr(detail.totals.monthlyMajor, detail.currencyCode, fxRates)
      : null;
  const totalAnnualIdr =
    showIdr && detail.currencyCode !== "IDR"
      ? toIdr(detail.totals.annualMajor, detail.currencyCode, fxRates)
      : null;

  return (
    <div
      className={`mt-6 overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm transition-opacity duration-300 ${loading ? "opacity-60" : "opacity-100"}`}
    >
      {/* Header */}
      <div className="border-b border-line/60 bg-gradient-to-r from-brand/5 to-transparent px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {/* City info */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-soft">
              {ex.selectedDestination}
            </p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
              {detail.name}
            </h3>
            <p className="mt-0.5 text-sm text-ink-muted">
              {detail.country.name} · {detail.currencyCode}
              {detail.timezone && (
                <span className="ml-2 inline-flex items-center gap-1 text-[11px]">
                  <Clock className="size-3" aria-hidden="true" />
                  {detail.timezone.replace("_", " ")}
                </span>
              )}
            </p>
          </div>

          {/* Monthly total */}
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
              {ex.cityDetailMonthly}
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-brand sm:text-4xl">
              {formatMoney(detail.totals.monthlyMajor, detail.currencyCode)}
            </p>
            <p className="text-xs text-ink-muted">
              {ex.cityDetailPer}
              {totalMonthlyIdr !== null && (
                <span className="ml-2 tabular-nums">
                  {t.common.approxIdr} {formatMoney(totalMonthlyIdr, "IDR")}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="px-5 pb-2 pt-4 sm:px-6">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {ex.categoryBreakdownTitle}
        </h4>

        <ul className="mt-3 divide-y divide-line/50">
          {detail.categories.map((cat) => {
            const name = t.categories[cat.category.code] ?? cat.category.name;
            const dot = CATEGORY_COLORS[cat.category.code] ?? "bg-brand-soft";
            const isMissing = cat.amountMajor === null;
            const catIdr =
              showIdr && cat.currencyCode !== "IDR" && cat.amountMajor !== null
                ? toIdr(cat.amountMajor, cat.currencyCode, fxRates)
                : null;

            return (
              <li
                key={cat.category.code}
                className="flex items-center justify-between gap-3 py-3"
              >
                {/* Left: dot + name + measurement description */}
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`mt-px shrink-0 size-2 rounded-full ${dot}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {name}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {cat.measurement.name}
                    </p>
                  </div>
                </div>

                {/* Right: amount */}
                <div className="shrink-0 text-right">
                  {isMissing ? (
                    <span className="text-sm text-ink-muted">—</span>
                  ) : (
                    <>
                      <p className="text-sm font-semibold tabular-nums text-ink">
                        {formatMoney(cat.amountMajor, cat.currencyCode)}
                        <span className="ml-1 text-[11px] font-normal text-ink-muted">
                          {t.common.monthShort}
                        </span>
                      </p>
                      {catIdr !== null && (
                        <p className="text-[11px] tabular-nums text-ink-muted">
                          {t.common.approxIdr} {formatMoney(catIdr, "IDR")}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Annual total */}
      <div className="mx-5 mb-4 mt-1 flex items-center justify-between rounded-xl bg-brand-soft/8 px-4 py-3 sm:mx-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-soft">
          {ex.cityDetailAnnual}
        </span>
        <div className="text-right">
          <span className="text-sm font-semibold tabular-nums text-brand">
            {formatMoney(detail.totals.annualMajor, detail.currencyCode)}
          </span>
          {totalAnnualIdr !== null && (
            <span className="ml-2 text-xs tabular-nums text-ink-muted">
              {t.common.approxIdr} {formatMoney(totalAnnualIdr, "IDR")}
            </span>
          )}
        </div>
      </div>

      {/* Footer: disclaimer + actions */}
      <div className="flex flex-col gap-4 border-t border-line/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        {/* Estimate disclaimer */}
        <div className="flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-400">
          <AlertCircle
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{ex.cityDetailEstimateNote}</span>
        </div>

        {/* Action buttons */}
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            to={`/calculator?city=${encodeURIComponent(detail.slug)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-violet-500/25 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            {ex.simulateInCity}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            to={`/compare?base=${encodeURIComponent(detail.slug)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:-translate-y-0.5 hover:border-brand-soft hover:text-brand"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            {ex.compareFromCity}
          </Link>
        </div>
      </div>
    </div>
  );
}
