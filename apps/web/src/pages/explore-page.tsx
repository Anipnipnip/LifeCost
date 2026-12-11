import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Images, LayoutGrid, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HomeHero } from "../components/home-hero";
import { HomeOverview } from "../components/home-overview";
import { LandmarkGallery } from "../components/landmark-gallery";
import { Reveal } from "../components/reveal";
import {
  type CitySummary,
  fetchFx,
  getCityDetail,
  listCities,
  listCountries,
} from "../lib/api";
import { rankCities } from "../lib/city-search";
import { cn } from "../lib/cn";
import { formatMoney, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";

type SortKey = "index" | "name" | "idr";
const REGION_ORDER = [
  "Asia",
  "Europe",
  "Americas",
  "Oceania",
  "Africa",
] as const;

const VIEW_MODES = ["gallery", "directory"] as const;
type ViewMode = (typeof VIEW_MODES)[number];

const pillBase =
  "cursor-pointer rounded-xl transition-all duration-200 active:scale-95";

export function ExplorePage() {
  const { t } = useI18n();
  const cities = useQuery({
    queryKey: ["cities"],
    queryFn: () => listCities(),
  });
  const countries = useQuery({
    queryKey: ["countries"],
    queryFn: listCountries,
  });
  const fx = useQuery({ queryKey: ["fx"], queryFn: fetchFx });

  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [showIdr, setShowIdr] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>("index");
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [openRegions, setOpenRegions] = useState<Record<string, boolean>>({
    Asia: true,
    Europe: true,
    Americas: true,
    Oceania: true,
    Africa: true,
  });

  useEffect(() => {
    if (selectedSlug || !cities.data || cities.data.length === 0) return;
    const preferred =
      cities.data.find((c) => c.slug === "jakarta") ?? cities.data[0];
    if (preferred) setSelectedSlug(preferred.slug);
  }, [cities.data, selectedSlug]);

  const regionByIso2 = useMemo(() => {
    const map = new Map<string, string>();
    for (const country of countries.data ?? []) {
      map.set(country.iso2, country.region);
    }
    return map;
  }, [countries.data]);

  const needle = query.trim().toLowerCase();
  const allCities = useMemo(() => cities.data ?? [], [cities.data]);
  const cityMatches = useMemo(
    () => rankCities(allCities, needle),
    [allCities, needle],
  );
  const [searchOpen, setSearchOpen] = useState(false);

  // Typing a destination jumps to the best match: the landmark arc rotates
  // to it. All cities stay visible so the user keeps context.
  useEffect(() => {
    if (!needle) return;
    const best = cityMatches[0];
    if (best) setSelectedSlug(best.slug);
  }, [needle, cityMatches]);

  const rates = fx.data?.rates;

  const sortedCities = useMemo(() => {
    return cityMatches.slice().sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "idr") {
        const aIdr = toIdr(a.totalMonthlyMajor, a.currencyCode, rates) ?? 0;
        const bIdr = toIdr(b.totalMonthlyMajor, b.currencyCode, rates) ?? 0;
        return bIdr - aIdr;
      }
      return b.costIndex - a.costIndex;
    });
  }, [cityMatches, rates, sortBy]);

  const groupedByRegion = useMemo(() => {
    const groups = new Map<string, CitySummary[]>();
    for (const region of REGION_ORDER) {
      groups.set(region, []);
    }
    for (const city of sortedCities) {
      const region = regionByIso2.get(city.countryIso2) ?? "Other";
      const list = groups.get(region) ?? [];
      list.push(city);
      groups.set(region, list);
    }
    return Array.from(groups.entries()).filter(([, list]) => list.length > 0);
  }, [regionByIso2, sortedCities]);

  const selectedCity = useMemo(
    () =>
      allCities.find((c) => c.slug === selectedSlug) ?? allCities[0] ?? null,
    [allCities, selectedSlug],
  );

  const selectedSlugForDetail = selectedCity?.slug ?? "";
  const cityDetail = useQuery({
    queryKey: ["city-detail", selectedSlugForDetail],
    queryFn: () => getCityDetail(selectedSlugForDetail),
    enabled: Boolean(selectedSlugForDetail),
  });

  /** Select a city; from the region directory, jump back to the landmark view. */
  const handleSelectCity = (city: CitySummary, leaveDirectory = false) => {
    setSelectedSlug(city.slug);
    if (leaveDirectory && viewMode === "directory") setViewMode("gallery");
  };

  const noMatch = needle !== "" && cityMatches.length === 0;
  const detailCategories = cityDetail.data?.categories ?? [];

  const sampleCountryCount = cities.data
    ? new Set(cities.data.map((c) => c.countryIso2)).size
    : null;

  const scrollToExplore = () => {
    document
      .getElementById("explore")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <HomeHero cities={allCities} onExplore={scrollToExplore} />
      <HomeOverview
        cityCount={cities.data ? cities.data.length : null}
        countryCount={sampleCountryCount}
        categoryCount={cityDetail.data ? detailCategories.length : null}
      />
      <div
        id="explore"
        className="mx-auto w-full max-w-7xl scroll-mt-16 px-3 pb-12 pt-8 sm:px-6 sm:pt-10"
      >
        {/* Section header + controls */}
        <Reveal>
          <section className="flex flex-col gap-3 border-b border-line pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
                  {t.explore.headline}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="group relative w-full sm:w-72">
                  <label htmlFor="destination-search" className="sr-only">
                    {t.explore.searchLabel}
                  </label>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted transition-colors group-focus-within:text-brand-soft"
                  />
                  <input
                    id="destination-search"
                    type="search"
                    value={query}
                    autoComplete="off"
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setSearchOpen(true);
                    }}
                    onFocus={() => setSearchOpen(true)}
                    onBlur={() => setSearchOpen(false)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSearchOpen(false);
                      if (event.key === "Enter" && needle && cityMatches[0]) {
                        handleSelectCity(cityMatches[0], true);
                        setSearchOpen(false);
                      }
                    }}
                    placeholder={t.explore.searchPlaceholder}
                    className="w-full rounded-xl border border-line bg-surface-raised py-2.5 pl-11 pr-4 text-sm text-ink shadow-sm transition-all duration-200 placeholder:text-ink-muted/60 hover:border-brand-soft/50 focus:border-brand-soft focus:shadow-md focus:shadow-violet-500/15 focus:outline-none focus:ring-4 focus:ring-brand-soft/15"
                  />

                  {searchOpen && needle && cityMatches.length > 0 && (
                    <ul
                      aria-label={t.explore.searchLabel}
                      className="pop-in absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-line bg-surface-raised p-1.5 shadow-xl shadow-violet-500/10"
                    >
                      {cityMatches.slice(0, 6).map((city, index) => (
                        <li key={city.slug}>
                          <button
                            type="button"
                            // Keep focus in the input so the list does not close first.
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                              setQuery(city.name);
                              handleSelectCity(city, true);
                              setSearchOpen(false);
                            }}
                            className={cn(
                              "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-brand-soft/10",
                              index === 0 && "bg-brand-soft/8",
                            )}
                          >
                            <span className="font-medium text-ink">
                              {city.name}
                            </span>
                            <span className="text-xs text-ink-muted">
                              {city.countryName}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* On a phone: search on its own row, then IDR + view switch below. */}
                <div className="flex w-full items-center gap-2.5 sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setShowIdr((prev) => !prev)}
                    aria-pressed={showIdr}
                    className={cn(
                      pillBase,
                      "shrink-0 border px-4 py-2 text-xs font-semibold shadow-sm hover:-translate-y-0.5",
                      showIdr
                        ? "border-transparent bg-gradient-to-r from-violet-800 to-violet-500 text-white shadow-violet-500/30"
                        : "border-line bg-surface-raised text-ink-muted hover:border-brand-soft/50 hover:text-brand",
                    )}
                  >
                    {t.common.showIdr}
                  </button>

                  <div className="relative grid min-w-0 flex-1 grid-cols-2 rounded-xl border border-line bg-surface-raised p-1 shadow-sm sm:flex-none">
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/2)] rounded-lg bg-gradient-to-r from-violet-800 to-violet-500 shadow-md shadow-violet-500/30 transition-transform duration-300 ease-out"
                      style={{
                        transform: `translateX(${VIEW_MODES.indexOf(viewMode) * 100}%)`,
                      }}
                    />
                    {(
                      [
                        ["gallery", Images, t.explore.viewModeGallery],
                        ["directory", LayoutGrid, t.explore.viewModeDirectory],
                      ] as const
                    ).map(([mode, Icon, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setViewMode(mode)}
                        aria-pressed={viewMode === mode}
                        className={cn(
                          "relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-200",
                          viewMode === mode
                            ? "text-white"
                            : "text-ink-muted hover:text-brand",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {cities.isError && (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                {t.explore.apiError}
              </div>
            )}

            {noMatch && (
              <p
                role="status"
                className="pop-in rounded-2xl border border-line bg-surface-raised px-4 py-2.5 text-xs text-ink-muted"
              >
                {t.explore.noMatchPrefix} &ldquo;{query.trim()}&rdquo;
              </p>
            )}
          </section>
        </Reveal>

        {/* Default view: rotating landmark gallery */}
        {viewMode === "gallery" && allCities.length > 0 && (
          <Reveal className="mt-4" delay={80}>
            <LandmarkGallery
              cities={allCities}
              selectedSlug={selectedSlug ? (selectedCity?.slug ?? null) : null}
              onSelectCity={(city) => handleSelectCity(city)}
              fxRates={rates}
              showIdr={showIdr}
            />
          </Reveal>
        )}
        {viewMode === "gallery" && cities.isPending && (
          <p className="mt-4 rounded-2xl border border-line bg-surface-raised p-10 text-center text-sm text-ink-muted">
            {t.common.loading}
          </p>
        )}

        {/* View 2: Grouped by Region Directory (Mobile-native & Desktop clean) */}
        {viewMode === "directory" && (
          <Reveal className="mt-4">
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">
                  {sortedCities.length} {t.explore.citiesCount}
                </span>
                <div className="inline-flex gap-1 rounded-xl border border-line bg-surface-raised p-1 shadow-sm">
                  {(
                    [
                      ["index", t.explore.sortByIndex],
                      ["name", t.explore.sortByName],
                      ["idr", t.explore.sortByIdr],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSortBy(key)}
                      className={cn(
                        pillBase,
                        "px-3.5 py-1 text-xs font-medium",
                        sortBy === key
                          ? "bg-gradient-to-r from-violet-800 to-violet-500 text-white shadow-md shadow-violet-500/30"
                          : "text-ink-muted hover:bg-brand-soft/10 hover:text-brand",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {groupedByRegion.map(([region, regionCities]) => {
                const isOpen = openRegions[region] ?? true;
                return (
                  <div
                    key={region}
                    className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenRegions((prev) => ({
                          ...prev,
                          [region]: !isOpen,
                        }))
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between border-b border-line/70 px-4 py-3 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-brand">
                          {t.explore.regionNames[region] ?? region}
                        </span>
                        <span className="text-xs text-ink-muted">
                          ({regionCities.length})
                        </span>
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 text-ink-muted transition-transform",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>

                    {isOpen && (
                      <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
                        {regionCities.map((city) => {
                          const cityIdr = toIdr(
                            city.totalMonthlyMajor,
                            city.currencyCode,
                            rates,
                          );
                          const active = selectedCity?.slug === city.slug;
                          return (
                            <div
                              key={city.slug}
                              className={cn(
                                "flex flex-col justify-between bg-surface-raised p-3.5 transition-colors duration-200 hover:bg-brand-soft/5",
                                active && "bg-brand-soft/10",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectCity(city, true)}
                                className="flex w-full items-start justify-between gap-2 text-left cursor-pointer"
                              >
                                <div>
                                  <p className="text-sm font-semibold text-ink">
                                    {city.name}
                                  </p>
                                  <p className="text-xs text-ink-muted">
                                    {city.countryName} · {city.currencyCode}
                                  </p>
                                </div>
                                <div className="text-right">
                                  {/* IDR primary, local secondary */}
                                  {city.currencyCode === "IDR" ? (
                                    <p className="text-sm font-semibold tabular-nums text-brand">
                                      {formatMoney(
                                        city.totalMonthlyMajor,
                                        "IDR",
                                      )}
                                    </p>
                                  ) : cityIdr !== null ? (
                                    <>
                                      <p className="text-sm font-semibold tabular-nums text-brand">
                                        {formatMoney(cityIdr, "IDR")}
                                      </p>
                                      {showIdr && (
                                        <p className="text-[11px] tabular-nums text-ink-muted">
                                          {formatMoney(
                                            city.totalMonthlyMajor,
                                            city.currencyCode,
                                          )}
                                        </p>
                                      )}
                                    </>
                                  ) : (
                                    <p className="text-sm font-semibold tabular-nums text-brand">
                                      {formatMoney(
                                        city.totalMonthlyMajor,
                                        city.currencyCode,
                                      )}
                                    </p>
                                  )}
                                </div>
                              </button>

                              <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-2.5">
                                <span className="text-[11px] text-ink-muted">
                                  {city.currencyCode}
                                </span>
                                <div className="flex gap-2">
                                  <Link
                                    to={`/city/${encodeURIComponent(city.slug)}`}
                                    className="rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-3 py-1 text-[11px] font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-violet-500/30"
                                  >
                                    {t.explore.cityDetail}
                                  </Link>
                                  <Link
                                    to={`/compare?base=${encodeURIComponent(city.slug)}`}
                                    className="rounded-xl border border-line px-3 py-1 text-[11px] font-medium text-ink-muted transition-all duration-200 hover:border-brand-soft hover:text-brand"
                                  >
                                    {t.explore.compareFromCity}
                                  </Link>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </Reveal>
        )}
      </div>
    </>
  );
}

export default ExplorePage;
