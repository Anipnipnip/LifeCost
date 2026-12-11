import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ProvenanceBadge } from "../components/provenance-badge";
import {
  type CalculatorResult,
  calculateBudget,
  fetchFx,
  listCities,
  saveSimulation,
} from "../lib/api";
import { useAuth } from "../lib/auth";
import { formatMoney, formatPercent, titleCase, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { convertSalary } from "../lib/salary-convert";

export function CalculatorPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const cities = useQuery({
    queryKey: ["cities"],
    queryFn: () => listCities(),
  });
  const fx = useQuery({ queryKey: ["fx"], queryFn: fetchFx });
  const { user } = useAuth();

  const [city, setCity] = useState(searchParams.get("city") ?? "");
  // null = the visitor has not typed an income yet, so the default applies.
  const [incomeInput, setIncomeInput] = useState<string | null>(null);
  const selectedCity = cities.data?.find((entry) => entry.slug === city);
  const salary = user?.salary;
  // Default income: the salary given at registration (converted into the
  // city's currency when they differ), otherwise 0.
  const profileIncome =
    salary && selectedCity
      ? convertSalary(
          salary.amountMajor,
          salary.currency,
          selectedCity.currencyCode,
          fx.data?.rates,
        )
      : null;
  const income = incomeInput ?? profileIncome ?? "0";
  const [household, setHousehold] = useState(1);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CalculatorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const lastAutoRun = useRef("");

  const run = useCallback(
    async (
      citySlug: string,
      incomeValue: string,
      householdValue: number,
      overrideInputs: Record<string, string>,
      cancelled = false,
    ) => {
      const parsed = Number(incomeValue);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError("Enter a monthly income of zero or more.");
        return;
      }

      const categoryOverrides: Record<string, number> = {};
      for (const [code, raw] of Object.entries(overrideInputs)) {
        const trimmed = raw.trim();
        if (!trimmed) continue;
        const num = Number(trimmed);
        if (Number.isFinite(num) && num >= 0) {
          categoryOverrides[code] = num;
        }
      }

      setPending(true);
      setError(null);
      setSaved(false);
      try {
        const next = await calculateBudget({
          citySlug,
          monthlyNetIncome: parsed,
          householdSize: householdValue,
          ...(Object.keys(categoryOverrides).length > 0
            ? { categoryOverrides }
            : {}),
        });
        if (!cancelled) setResult(next);
      } catch (caught) {
        if (!cancelled) {
          setResult(null);
          setError(
            caught instanceof Error ? caught.message : "Calculation failed.",
          );
        }
      } finally {
        if (!cancelled) setPending(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!cities.data || cities.data.length === 0) return;
    const validSlugs = new Set(cities.data.map((c) => c.slug));
    const paramCity = searchParams.get("city");
    const targetSlug =
      paramCity && validSlugs.has(paramCity)
        ? paramCity
        : city && validSlugs.has(city)
          ? city
          : (cities.data.find((c) => c.slug === "jakarta")?.slug ??
            cities.data[0]?.slug ??
            "");

    if (targetSlug && targetSlug !== city) {
      setCity(targetSlug);
    }
  }, [cities.data, searchParams, city]);

  // While the income is still the default, recalculate whenever the city or the
  // default (for example once the profile or FX rates finish loading) changes.
  // After the visitor types, they recalculate with the button.
  useEffect(() => {
    if (!city || !cities.data || incomeInput !== null) return;
    const key = `${city}|${income}`;
    if (lastAutoRun.current === key) return;
    lastAutoRun.current = key;
    void run(city, income, household, {});
  }, [city, cities.data, incomeInput, income, household, run]);

  const cityRecord = cities.data?.find(
    (entry) => entry.slug === (result?.city.slug ?? city),
  );
  const rates = fx.data?.rates;

  async function handleSave() {
    if (!result) return;
    try {
      await saveSimulation({
        citySlug: result.city.slug,
        title: `${result.city.name} · ${formatMoney(result.inputs.monthlyNetIncome, result.currencyCode)}`,
        payload: result,
      });
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["simulations"] });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the simulation.",
      );
    }
  }

  const handleCityChange = (nextSlug: string) => {
    setCity(nextSlug);
    setOverrides({});
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("city", nextSlug);
    setSearchParams(nextParams, { replace: true });
    // With the default income the effect above recalculates for the new city.
    if (incomeInput !== null) {
      void run(nextSlug, incomeInput, household, {});
    }
  };

  const essentialsIdr = result
    ? toIdr(result.totals.monthlyEssentialsMajor, result.currencyCode, rates)
    : null;
  const remainingIdr = result
    ? toIdr(result.totals.monthlyRemainingMajor, result.currencyCode, rates)
    : null;

  const basisLabel = (basis: string): string => {
    if (basis === "sample-observation") return t.calculator.basisSample;
    if (basis === "user-override") return t.calculator.basisOverride;
    if (basis === "missing") return t.calculator.basisMissing;
    return titleCase(basis);
  };

  const hasOverrides = Object.values(overrides).some(
    (val) => val.trim() !== "",
  );

  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
            {t.calculator.title}
          </h1>
          {result && <ProvenanceBadge provenance={result.provenance} />}
        </div>
        <Link
          to={city ? `/compare?base=${encodeURIComponent(city)}` : "/compare"}
          className="border border-brand-soft/45 bg-surface-raised px-3 py-1.5 text-xs font-semibold text-brand-soft hover:bg-brand-soft/10"
        >
          {t.calculator.compareCities}
        </Link>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* Group 1: Inputs */}
        <form
          className="h-fit border border-line bg-surface-raised p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void run(city, income, household, overrides);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label
                htmlFor="calc-city"
                className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.calculator.cityLabel}
              </label>
              <select
                id="calc-city"
                value={city}
                onChange={(event) => handleCityChange(event.target.value)}
                className="mt-1 w-full border border-line bg-surface px-2.5 py-2 text-sm text-ink focus:border-brand-soft focus:outline-none"
              >
                {cities.data?.map((entry) => (
                  <option key={entry.slug} value={entry.slug}>
                    {entry.name} ({entry.currencyCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-income"
                className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
              >
                {t.calculator.incomeLabelPrefix} (
                {cityRecord?.currencyCode ?? t.calculator.localCurrencyFallback}
                )
              </label>
              <input
                id="calc-income"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={income}
                onChange={(event) => setIncomeInput(event.target.value)}
                className="mt-1 w-full border border-line bg-surface px-2.5 py-2 text-sm tabular-nums text-ink focus:border-brand-soft focus:outline-none"
              />
              {incomeInput === null && salary && profileIncome !== null && (
                <p className="mt-1 text-[11px] text-ink-muted">
                  {t.calculator.profileNote} {salary.amountMajor}{" "}
                  {salary.currency}
                  {salary.currency !== selectedCity?.currencyCode &&
                    ` · ${t.calculator.convertedNote}`}
                </p>
              )}
            </div>
          </div>

          <div className="mt-3">
            <label
              htmlFor="calc-household"
              className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
            >
              {t.calculator.householdLabel}
            </label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                aria-label={t.calculator.decreaseHousehold}
                onClick={() => setHousehold((value) => Math.max(1, value - 1))}
                className="h-9 w-9 border border-line text-base font-semibold text-ink-muted hover:border-brand-soft hover:text-brand cursor-pointer"
              >
                −
              </button>
              <output
                htmlFor="calc-household-value"
                className="flex h-9 flex-1 items-center justify-center border border-line bg-surface text-sm font-semibold tabular-nums text-ink"
              >
                {household}
              </output>
              <input
                id="calc-household-value"
                type="hidden"
                value={household}
                readOnly
              />
              <button
                type="button"
                aria-label={t.calculator.increaseHousehold}
                onClick={() => setHousehold((value) => Math.min(12, value + 1))}
                className="h-9 w-9 border border-line text-base font-semibold text-ink-muted hover:border-brand-soft hover:text-brand cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {result && (
            <details className="mt-3 border-t border-line pt-3">
              <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-wider text-ink-muted hover:text-brand">
                {t.calculator.overridesTitle}
              </summary>
              <div className="mt-2.5 space-y-2">
                {result.categories.map((cat) => (
                  <div
                    key={cat.categoryCode}
                    className="flex items-center justify-between gap-2"
                  >
                    <label
                      htmlFor={`ovr-${cat.categoryCode}`}
                      className="truncate text-xs text-ink-muted"
                    >
                      {t.categories[cat.categoryCode] ?? cat.categoryName}
                    </label>
                    <input
                      id={`ovr-${cat.categoryCode}`}
                      type="number"
                      min="0"
                      step="any"
                      placeholder={cat.adjustedMonthlyMajor ?? "—"}
                      value={overrides[cat.categoryCode] ?? ""}
                      onChange={(event) =>
                        setOverrides((prev) => ({
                          ...prev,
                          [cat.categoryCode]: event.target.value,
                        }))
                      }
                      className="w-24 border border-line bg-surface px-2 py-1 text-right text-xs tabular-nums text-ink focus:border-brand-soft focus:outline-none"
                    />
                  </div>
                ))}
                {hasOverrides && (
                  <button
                    type="button"
                    onClick={() => {
                      setOverrides({});
                      void run(city, income, household, {});
                    }}
                    className="text-xs font-medium text-brand-soft hover:underline cursor-pointer"
                  >
                    {t.calculator.clearOverrides}
                  </button>
                )}
              </div>
            </details>
          )}

          <button
            type="submit"
            disabled={pending || !city}
            className="mt-4 w-full bg-brand px-4 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {pending ? t.calculator.calculating : t.calculator.recalculate}
          </button>

          <p className="mt-2.5 text-[11px] text-ink-muted">
            {t.calculator.takeHomeNote}
          </p>
        </form>

        {/* Group 2: Outputs */}
        <div className="min-w-0">
          {error && (
            <div
              role="alert"
              className="border-l-2 border-amber-600 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
            >
              {error}
            </div>
          )}

          {!error && !result && (
            <p role="status" className="text-xs text-ink-muted">
              {cities.isPending
                ? t.compare.loadingCities
                : t.calculator.chooseCityStart}
            </p>
          )}

          {result && (
            <div className="flex flex-col gap-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-1 border border-line bg-surface-raised sm:grid-cols-3">
                <article className="border-b border-line p-4 sm:border-b-0 sm:border-r">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.calculator.essentialsMonth}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-brand">
                    {formatMoney(
                      result.totals.monthlyEssentialsMajor,
                      result.currencyCode,
                    )}
                  </p>
                  {result.currencyCode !== "IDR" && essentialsIdr !== null && (
                    <p className="text-xs tabular-nums text-ink-muted">
                      {t.common.approxIdr} {formatMoney(essentialsIdr, "IDR")}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {formatMoney(
                      result.totals.annualEssentialsMajor,
                      result.currencyCode,
                    )}{" "}
                    {t.calculator.perYearSuffix}
                  </p>
                </article>

                <article className="border-b border-line bg-brand-soft/6 p-4 sm:border-b-0 sm:border-r">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.calculator.leftAfterEssentials}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-brand">
                    {formatMoney(
                      result.totals.monthlyRemainingMajor,
                      result.currencyCode,
                    )}
                  </p>
                  {result.currencyCode !== "IDR" && remainingIdr !== null && (
                    <p className="text-xs tabular-nums text-ink-muted">
                      {t.common.approxIdr} {formatMoney(remainingIdr, "IDR")}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {t.calculator.savingsRateLabel}:{" "}
                    {formatPercent(result.totals.savingsRatePercent)}
                  </p>
                </article>

                <article className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.calculator.dataCoverageLabel}
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-brand">
                    {result.totals.completeness.coveragePercent.toFixed(0)}%
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {result.totals.completeness.categoriesProvided}{" "}
                    {t.calculator.providedLabel} ·{" "}
                    {result.totals.completeness.categoriesMissing}{" "}
                    {t.calculator.missingLabel}
                  </p>
                </article>
              </div>

              {/* Category Breakdown */}
              <div className="border border-line bg-surface-raised">
                <table className="w-full border-collapse text-sm">
                  <caption className="sr-only">
                    {result.city.name} ({result.inputs.householdSize})
                  </caption>
                  <thead>
                    <tr className="border-b border-line bg-surface/60 text-left text-[10px] uppercase tracking-wider text-ink-muted">
                      <th
                        scope="col"
                        className="px-3 py-2.5 font-semibold sm:px-4"
                      >
                        {t.calculator.colCategory}
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 font-semibold sm:px-4"
                      >
                        {t.calculator.colRule}
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-right font-semibold sm:px-4"
                      >
                        {t.calculator.colMonthly}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.categories.map((category) => (
                      <tr
                        key={category.categoryCode}
                        className="border-b border-line/70 last:border-0"
                      >
                        <th
                          scope="row"
                          className="px-3 py-2.5 text-left text-xs font-medium text-ink sm:px-4 sm:text-sm"
                        >
                          {t.categories[category.categoryCode] ??
                            category.categoryName}
                        </th>
                        <td className="px-3 py-2.5 sm:px-4">
                          <span
                            className={
                              category.basis === "missing"
                                ? "inline-flex border border-line px-1.5 py-0.5 text-[11px] text-ink-muted"
                                : category.basis === "user-override"
                                  ? "inline-flex border border-amber-600/35 bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-amber-800 dark:text-amber-300"
                                  : "inline-flex border border-brand-soft/35 bg-brand-soft/10 px-1.5 py-0.5 text-[11px] text-brand-soft"
                            }
                          >
                            {basisLabel(category.basis)}
                            {category.multiplier !== 1 &&
                              category.basis !== "missing" && (
                                <span className="ml-1 tabular-nums">
                                  ×{category.multiplier}
                                </span>
                              )}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-ink sm:px-4 sm:text-sm">
                          {formatMoney(
                            category.adjustedMonthlyMajor,
                            result.currencyCode,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.warnings.length > 0 && (
                <div className="border-l-2 border-amber-600 bg-amber-500/10 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    {t.calculator.warningsTitle}
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-amber-800 dark:text-amber-300">
                    {result.warnings.map((warning) => (
                      <li key={warning.code}>{warning.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <details className="flex-1 border border-line bg-surface-raised px-3 py-2">
                  <summary className="cursor-pointer text-xs font-semibold text-ink">
                    {t.calculator.assumptionsPrefix} (
                    {result.assumptions.length}) · {t.calculator.rulesLabel}{" "}
                    {result.version}
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                    {result.assumptions.map((assumption) => (
                      <li key={assumption.code}>
                        <code className="text-[11px] text-brand-soft">
                          {assumption.code}
                        </code>{" "}
                        — {assumption.text}
                      </li>
                    ))}
                  </ul>
                </details>

                {user ? (
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saved}
                    className="bg-brand-soft px-4 py-2 text-xs font-semibold text-surface hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {saved
                      ? `${t.calculator.savedSimulation} ✓`
                      : t.calculator.saveSimulation}
                  </button>
                ) : (
                  <Link
                    to="/account"
                    className="border border-line bg-surface-raised px-4 py-2 text-xs font-semibold text-ink-muted hover:border-brand-soft hover:text-brand"
                  >
                    {t.calculator.signInToSave}
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
