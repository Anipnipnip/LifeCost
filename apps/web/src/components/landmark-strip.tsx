import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../lib/cn";
import { useI18n } from "../lib/i18n";
import { LANDMARKS } from "../lib/landmarks";
import { prefersReducedMotion } from "../lib/use-in-view";
import {
  CityLinks,
  CityPrice,
  initials,
  type LandmarkViewProps,
} from "./landmark-parts";

/** How long the strip must stop moving before the centred card is selected. */
export const SETTLE_DELAY_MS = 140;

/**
 * Smartphone layout: infinite-looping horizontal strip.
 *
 * Rendered as 3× the city list (prefix | real | suffix). The user always
 * scrolls within the real (middle) copy. When they drift into the prefix or
 * suffix copy, the scroll position is silently reset to the equivalent
 * position in the real copy — creating seamless looping in both directions.
 */
export function LandmarkStrip({
  cities,
  selectedSlug,
  onSelectCity,
  fxRates,
  showIdr = false,
}: LandmarkViewProps) {
  const { t } = useI18n();
  const n = cities.length;

  // Triple the city list: [prefix copy | real copy | suffix copy]
  const looped = useMemo(
    () => [...cities, ...cities, ...cities],
    [cities],
  );

  const scrollerRef = useRef<HTMLUListElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const settleTimer = useRef<number | undefined>(undefined);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const latest = useRef({ cities, selectedSlug, onSelectCity });
  latest.current = { cities, selectedSlug, onSelectCity };

  const selectedCity = cities.find((c) => c.slug === selectedSlug) ?? null;
  const selectedPhoto = selectedCity ? LANDMARKS[selectedCity.slug] : undefined;

  /** Looped index for selectedSlug — always point at the middle copy. */
  const selectedLoopedIndex = useMemo(() => {
    const realIdx = cities.findIndex((c) => c.slug === selectedSlug);
    return realIdx < 0 ? n : n + realIdx; // n = start of middle copy
  }, [cities, selectedSlug, n]);

  /** Scroll so the card at looped `index` sits in the middle of the row. */
  const centerOn = useCallback((index: number, smooth: boolean) => {
    const scroller = scrollerRef.current;
    const card = cardRefs.current[index];
    if (!scroller || !card || typeof scroller.scrollTo !== "function") return;
    const left =
      card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
    scroller.scrollTo({
      left: Math.max(0, left),
      behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
    });
  }, []);

  // Initial placement: position on the middle copy, no animation.
  // Subsequent changes (search, region click) glide to the new card.
  const placedRef = useRef(false);
  useEffect(() => {
    centerOn(selectedLoopedIndex, placedRef.current);
    placedRef.current = true;
  }, [selectedLoopedIndex, centerOn]);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  /**
   * After scrolling stops:
   * 1. Find the card nearest the centre.
   * 2. If it's in the prefix or suffix copy, silently teleport to the
   *    equivalent position in the middle copy (no animation).
   * 3. Fire onSelectCity if the city changed.
   */
  const settle = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const middle = scroller.scrollLeft + scroller.clientWidth / 2;
    let nearest = -1;
    let nearestDist = Number.POSITIVE_INFINITY;
    cardRefs.current.forEach((card, i) => {
      if (!card) return;
      const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
      if (dist < nearestDist) {
        nearest = i;
        nearestDist = dist;
      }
    });

    if (nearest < 0 || n === 0) return;

    // Teleport from prefix copy (< n) to middle copy equivalent
    if (nearest < n) {
      centerOn(nearest + n, false);
    }
    // Teleport from suffix copy (>= 2n) to middle copy equivalent
    else if (nearest >= 2 * n) {
      centerOn(nearest - n, false);
    }

    const city = looped[nearest];
    const { selectedSlug: current, onSelectCity: select } = latest.current;
    if (city && city.slug !== current) select(city);
  }, [looped, n, centerOn]);

  const handleScroll = () => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(settle, SETTLE_DELAY_MS);
  };

  return (
    <section
      aria-label={t.explore.galleryAriaLabel}
      className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm"
    >
      <div className="arc-stage relative">
        <ul
          ref={scrollerRef}
          onScroll={handleScroll}
          className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-[calc(50%-4.5rem)] pb-5 pt-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {looped.map((city, loopIdx) => {
            const photo = LANDMARKS[city.slug];
            const showPhoto = photo && !failed[city.slug];
            const isSelected = city.slug === selectedSlug;
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: stable triple-copy list
                key={loopIdx}
                className="shrink-0 snap-center"
              >
                <button
                  type="button"
                  ref={(el) => {
                    cardRefs.current[loopIdx] = el;
                  }}
                  data-city={city.slug}
                  data-loop-idx={loopIdx}
                  aria-pressed={isSelected}
                  aria-label={`${city.name}, ${city.countryName}${photo ? ` — ${photo.landmark}` : ""}`}
                  onClick={() => {
                    onSelectCity(city);
                    // Centre on the clicked card in its current copy, then
                    // the settle logic will teleport to middle copy if needed.
                    centerOn(loopIdx, true);
                  }}
                  className={cn(
                    "group relative block h-48 w-36 cursor-pointer overflow-hidden rounded-2xl bg-surface shadow-[0_10px_30px_-12px_rgba(76,29,149,0.45)] outline-none transition-shadow duration-300 focus-visible:ring-2 focus-visible:ring-brand-soft",
                    isSelected &&
                      "ring-2 ring-brand-soft ring-offset-2 ring-offset-surface-raised",
                  )}
                >
                  {showPhoto ? (
                    <img
                      src={photo.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onError={() =>
                        setFailed((prev) => ({ ...prev, [city.slug]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft/70 to-brand text-2xl font-semibold text-surface">
                      {initials(city.name)}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-violet-950/80 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-left text-white"
                  >
                    <span className="block text-sm font-semibold leading-tight">
                      {city.name}
                    </span>
                    <span className="block text-[11px] text-white/80">
                      {city.countryName}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-surface-raised to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-surface-raised to-transparent"
        />
      </div>

      {selectedCity && (
        <div className="border-t border-line px-4 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft">
            {t.explore.selectedDestination}
          </p>
          <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-brand">
            {selectedCity.name}
          </h3>
          <p className="mt-0.5 text-sm text-ink-muted">
            {selectedCity.countryName}
            {selectedPhoto ? ` · ${selectedPhoto.landmark}` : ""}
          </p>
          <div className="mt-3 flex justify-center">
            <CityPrice
              city={selectedCity}
              fxRates={fxRates}
              showIdr={showIdr}
            />
          </div>
          <div className="mt-4">
            <CityLinks city={selectedCity} />
          </div>
        </div>
      )}
    </section>
  );
}
