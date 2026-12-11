import { useEffect, useMemo, useState } from "react";
import type { CitySummary } from "../lib/api";
import { LANDMARKS, largePhotoUrl } from "../lib/landmarks";
import { prefersReducedMotion } from "../lib/use-in-view";

/** Time each city stays on screen. */
export const SHOWCASE_INTERVAL_MS = 4500;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Reorders a list so neighbours are far apart in the original order. The city
 * list is grouped by region, so this makes the slideshow hop between
 * continents instead of walking through one region at a time.
 */
export function spreadOut<T>(items: T[]): T[] {
  const n = items.length;
  if (n < 3) return items;
  const step = [7, 5, 3, 2].find((s) => gcd(s, n) === 1) ?? 1;
  const out: T[] = [];
  for (let i = 0; i < n; i += 1) {
    const item = items[(i * step) % n];
    if (item !== undefined) out.push(item);
  }
  return out;
}

/** One city per country, in an order that mixes regions. */
export function pickShowcaseCities(cities: CitySummary[]): CitySummary[] {
  const seen = new Set<string>();
  const onePerCountry: CitySummary[] = [];
  for (const city of cities) {
    if (seen.has(city.countryIso2) || !LANDMARKS[city.slug]) continue;
    seen.add(city.countryIso2);
    onePerCountry.push(city);
  }
  return spreadOut(onePerCountry);
}

interface HeroShowcaseProps {
  cities: CitySummary[];
}

/**
 * Slideshow of landmark photos from cities in different countries. It keeps
 * changing on its own; with reduced motion it stays on the first photo.
 */
export function HeroShowcase({ cities }: HeroShowcaseProps) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const items = useMemo(
    () => pickShowcaseCities(cities).filter((city) => !failed[city.slug]),
    [cities, failed],
  );
  const count = items.length;
  const [state, setState] = useState<{ index: number; prev: number | null }>({
    index: 0,
    prev: null,
  });

  useEffect(() => {
    if (count < 2 || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setState((s) => ({ index: (s.index + 1) % count, prev: s.index }));
    }, SHOWCASE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count]);

  const current = items[state.index % Math.max(count, 1)];
  const previous =
    state.prev !== null && count > 0 ? items[state.prev % count] : undefined;
  const currentPhoto = current ? LANDMARKS[current.slug] : undefined;
  const previousPhoto = previous ? LANDMARKS[previous.slug] : undefined;

  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-violet-200 to-violet-50 shadow-xl shadow-violet-500/15 dark:from-violet-950 dark:to-violet-900 sm:aspect-[5/4]"
      role="img"
      aria-label={
        current && currentPhoto
          ? `${currentPhoto.landmark}, ${current.name}, ${current.countryName}`
          : undefined
      }
    >
      {previous && previousPhoto && previous.slug !== current?.slug && (
        <img
          key={`prev-${previous.slug}`}
          src={largePhotoUrl(previousPhoto)}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {current && currentPhoto && (
        <img
          key={current.slug}
          src={largePhotoUrl(currentPhoto)}
          alt=""
          draggable={false}
          onError={() =>
            setFailed((prev) => ({ ...prev, [current.slug]: true }))
          }
          className="showcase-img absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* The lower part fades into the page colour so the caption stays readable. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-violet-950/85 via-violet-950/40 to-transparent"
      />
      {current && currentPhoto && (
        <div
          key={`caption-${current.slug}`}
          className="showcase-caption absolute inset-x-0 bottom-0 p-4 text-white sm:p-5"
        >
          <p className="text-lg font-semibold leading-tight sm:text-xl">
            {current.name}
          </p>
          <p className="text-xs text-white/80 sm:text-sm">
            {current.countryName} · {currentPhoto.landmark}
          </p>
        </div>
      )}

      {count > 1 && (
        <span
          key={`progress-${state.index}`}
          aria-hidden="true"
          className="showcase-progress absolute bottom-0 left-0 h-0.5 bg-white/70"
          style={{ animationDuration: `${SHOWCASE_INTERVAL_MS}ms` }}
        />
      )}
    </div>
  );
}
