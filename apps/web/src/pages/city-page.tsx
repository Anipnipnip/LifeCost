import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ArrowRight,
  Bus,
  Clock,
  Globe2,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Music,
  ShoppingBasket,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchFx, getCityDetail } from "../lib/api";
import { formatMoney, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";
import {
  getCityGallery,
  LANDMARKS,
  type LandmarkPhoto,
  largePhotoUrl,
} from "../lib/landmarks";
import { prefersReducedMotion } from "../lib/use-in-view";

const SLIDE_INTERVAL = 5500;

const CAT_ICONS: Record<string, React.ElementType> = {
  HOUSING: Home,
  FOOD: ShoppingBasket,
  TRANSPORT: Bus,
  HEALTHCARE: Heart,
  UTILITIES: Zap,
  EDUCATION: GraduationCap,
  ENTERTAINMENT: Music,
};

const CAT_ICON_COLOR: Record<string, string> = {
  HOUSING: "text-violet-500",
  FOOD: "text-emerald-500",
  TRANSPORT: "text-sky-500",
  HEALTHCARE: "text-rose-500",
  UTILITIES: "text-amber-500",
  EDUCATION: "text-indigo-500",
  ENTERTAINMENT: "text-pink-500",
};

const CAT_BAR: Record<string, string> = {
  HOUSING: "from-violet-500",
  FOOD: "from-emerald-500",
  TRANSPORT: "from-sky-500",
  HEALTHCARE: "from-rose-500",
  UTILITIES: "from-amber-500",
  EDUCATION: "from-indigo-500",
  ENTERTAINMENT: "from-pink-500",
};

// ─── Slideshow ─────────────────────────────────────────────────────────────

interface SlideshowProps {
  photos: LandmarkPhoto[];
  cityName: string;
  countryName: string;
  monthlyIdr: string;
  currencyLocal: string;
  amountLocal: string;
}

function CitySlideshow({
  photos,
  cityName,
  countryName,
  monthlyIdr,
  currencyLocal,
  amountLocal,
}: SlideshowProps) {
  const [current, setCurrent] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const timerRef = useRef<number | undefined>(undefined);

  const live = photos.filter((_, i) => !failed.has(i));
  const liveLength = live.length;

  const advance = useCallback(() => {
    setCurrent((c) => {
      const next = (c + 1) % Math.max(liveLength, 1);
      setPrev(c);
      return next;
    });
  }, [liveLength]);

  useEffect(() => {
    if (liveLength < 2 || prefersReducedMotion()) return;
    timerRef.current = window.setInterval(advance, SLIDE_INTERVAL);
    return () => window.clearInterval(timerRef.current);
  }, [liveLength, advance]);

  const isMultiple = live.length > 1;
  const curPhoto = photos[current % Math.max(photos.length, 1)];
  const prevPhoto = prev !== null ? photos[prev % photos.length] : undefined;

  return (
    <>
      {prevPhoto && prev !== current && (
        <img
          key={`prev-${prev}`}
          src={largePhotoUrl(prevPhoto)}
          alt=""
          draggable={false}
          className="city-slide-out absolute inset-0 h-full w-full object-cover"
        />
      )}

      {curPhoto && (
        <img
          key={`cur-${current}`}
          src={largePhotoUrl(curPhoto)}
          alt=""
          draggable={false}
          onError={() => {
            setFailed((f) => {
              const next = new Set(f);
              next.add(current);
              return next;
            });
            advance();
          }}
          className={`absolute inset-0 h-full w-full object-cover ${
            isMultiple ? "city-slide-in" : "ken-burns"
          }`}
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-violet-950/95 via-violet-950/40 to-violet-950/10"
      />

      <div className="absolute inset-x-0 bottom-0 p-5 lg:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-300">
          {countryName}
        </p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
          {cityName}
        </h1>
        <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
          <span className="text-xl font-semibold tabular-nums text-white sm:text-2xl">
            {monthlyIdr}
          </span>
          <span className="text-sm text-white/60">/ bulan</span>
          {currencyLocal !== "IDR" && (
            <span className="text-sm tabular-nums text-white/45">
              ≈ {amountLocal}
            </span>
          )}
        </div>
        {curPhoto && (
          <p className="mt-1.5 text-[11px] text-white/35">
            {curPhoto.landmark}
          </p>
        )}
      </div>

      {isMultiple && (
        <div className="absolute right-3 top-3 flex gap-1.5">
          {live.map((photo, i) => (
            <button
              key={photo.landmark}
              type="button"
              aria-label={`Photo ${i + 1}`}
              onClick={() => {
                setPrev(current);
                setCurrent(i);
                window.clearInterval(timerRef.current);
                timerRef.current = window.setInterval(advance, SLIDE_INTERVAL);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === current % live.length
                  ? "w-5 bg-white"
                  : "w-1.5 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      )}

      {isMultiple && (
        <span
          key={`prog-${current}`}
          aria-hidden="true"
          className="city-progress absolute bottom-0 left-0 h-0.5 bg-white/35"
          style={{ animationDuration: `${SLIDE_INTERVAL}ms` }}
        />
      )}
    </>
  );
}

// ─── Category row (shared by both columns) ─────────────────────────────────

interface CatRowProps {
  cat: {
    category: { code: string; name: string; description: string };
    measurement: { name: string };
    amountMajor: string | null;
    currencyCode: string;
  };
  idx: number;
  isIdr: boolean;
  rates: Record<string, number> | undefined;
  maxCatIdr: number;
}

function CatRow({ cat, idx, isIdr, rates, maxCatIdr }: CatRowProps) {
  const { t } = useI18n();
  const name = t.categories[cat.category.code] ?? cat.category.name;
  const Icon = (CAT_ICONS[cat.category.code] ?? Home) as React.ElementType;
  const iconColor = CAT_ICON_COLOR[cat.category.code] ?? "text-brand-soft";
  const bar = CAT_BAR[cat.category.code] ?? "from-brand-soft";
  const isMissing = cat.amountMajor === null;

  const catIdr = (() => {
    if (isMissing) return null;
    if (isIdr) return Number(cat.amountMajor);
    return toIdr(cat.amountMajor, cat.currencyCode, rates);
  })();

  const barPct =
    catIdr !== null && maxCatIdr > 0
      ? Math.round((catIdr / maxCatIdr) * 100)
      : 0;

  return (
    <div
      className={`group relative px-4 py-3.5 ${
        idx !== 0 ? "border-t border-line/50" : ""
      } transition-colors hover:bg-brand-soft/4`}
    >
      {!isMissing && barPct > 0 && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r ${bar} to-transparent opacity-[0.05]`}
          style={{ width: `${barPct}%` }}
        />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`mt-0.5 shrink-0 ${iconColor}`}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">{name}</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {cat.measurement.name}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted/60">
              {cat.category.description}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {isMissing ? (
            <span className="text-sm text-ink-muted">—</span>
          ) : (
            <>
              <p className="text-sm font-semibold tabular-nums text-ink">
                {catIdr !== null
                  ? formatMoney(catIdr, "IDR")
                  : formatMoney(cat.amountMajor, cat.currencyCode)}
                <span className="ml-1 text-[11px] font-normal text-ink-muted">
                  / bln
                </span>
              </p>
              {!isIdr && cat.amountMajor !== null && (
                <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                  {formatMoney(cat.amountMajor, cat.currencyCode)}
                </p>
              )}
              {catIdr !== null && (
                <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted/55">
                  {formatMoney(catIdr * 12, "IDR")} / thn
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {!isMissing && barPct > 0 && (
        <div className="relative mt-2 h-0.5 overflow-hidden rounded-full bg-line">
          <div
            className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${bar} to-transparent`}
            style={{ width: `${barPct}%` }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────

export function CityPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { t } = useI18n();
  const cp = t.cityPage;

  const detail = useQuery({
    queryKey: ["city-detail", slug],
    queryFn: () => getCityDetail(slug),
    enabled: Boolean(slug),
    retry: 1,
  });

  const fx = useQuery({ queryKey: ["fx"], queryFn: fetchFx });
  const rates = fx.data?.rates;

  if (detail.isPending) {
    return (
      <div className="mx-auto max-w-7xl px-3 py-16 text-center text-sm text-ink-muted sm:px-4">
        {t.common.loading}
      </div>
    );
  }

  if (detail.isError || !detail.data) {
    return (
      <div className="mx-auto max-w-7xl px-3 py-16 sm:px-4">
        <p className="text-sm text-ink-muted">{t.notFound.body}</p>
      </div>
    );
  }

  const city = detail.data;
  const isIdr = city.currencyCode === "IDR";
  const photos = getCityGallery(slug);
  const photoList =
    photos.length > 0 ? photos : LANDMARKS[slug] ? [LANDMARKS[slug]] : [];

  const totalIdr = isIdr
    ? Number(city.totals.monthlyMajor)
    : toIdr(city.totals.monthlyMajor, city.currencyCode, rates);

  const totalAnnualIdr = isIdr
    ? Number(city.totals.annualMajor)
    : toIdr(city.totals.annualMajor, city.currencyCode, rates);

  const monthlyDisplay =
    totalIdr !== null
      ? formatMoney(totalIdr, "IDR")
      : formatMoney(city.totals.monthlyMajor, city.currencyCode);

  const localDisplay = !isIdr
    ? formatMoney(city.totals.monthlyMajor, city.currencyCode)
    : "";

  const catAmountsIdr = city.categories.map((cat) => {
    if (cat.amountMajor === null) return 0;
    if (isIdr) return Number(cat.amountMajor);
    return toIdr(cat.amountMajor, cat.currencyCode, rates) ?? 0;
  });
  const maxCatIdr = Math.max(...catAmountsIdr, 1);

  // Kiri: Hunian, Pangan, Transportasi, Kesehatan
  // Kanan: Utilitas, Pendidikan, Hiburan
  const leftCats = city.categories.slice(0, 4);
  const rightCats = city.categories.slice(4);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-6 pt-10 sm:px-4 sm:pt-12">
      {/* Two-column grid: photo left, details right. Separate blocks. */}
      <div className="grid gap-5 lg:grid-cols-[480px_1fr] lg:items-start xl:grid-cols-[520px_1fr]">
        {/* ── LEFT: photo (its own rounded block) ── */}
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-900 to-violet-700 shadow-sm h-64 sm:h-80 lg:h-auto lg:min-h-[680px]">
            <CitySlideshow
              photos={photoList}
              cityName={city.name}
              countryName={city.country.name}
              monthlyIdr={monthlyDisplay}
              currencyLocal={city.currencyCode}
              amountLocal={localDisplay}
            />
          </div>

          {/* Meta tags — below the photo */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Globe2 className="size-3.5" aria-hidden="true" />
              {city.country.region}
              {city.country.subregion ? ` · ${city.country.subregion}` : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {city.country.capital}
            </span>
            {city.timezone && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" aria-hidden="true" />
                {city.timezone.replace(/_/g, " ")}
              </span>
            )}
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-soft">
              {city.currencyCode}
            </span>
          </div>
        </div>

        {/* ── RIGHT: detail (separate, no card wrapper) ── */}
        <div className="flex flex-col gap-5">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-surface-raised p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {cp.monthlyEstimate}
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-brand">
                {monthlyDisplay}
              </p>
              {!isIdr && totalIdr !== null && (
                <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                  {formatMoney(city.totals.monthlyMajor, city.currencyCode)}
                </p>
              )}
              <p className="mt-0.5 text-[11px] text-ink-muted">{cp.perAdult}</p>
            </div>

            <div className="rounded-2xl border border-brand-soft/25 bg-brand-soft/8 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-soft">
                {cp.annualEstimate}
              </p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-brand">
                {totalAnnualIdr !== null
                  ? formatMoney(totalAnnualIdr, "IDR")
                  : formatMoney(city.totals.annualMajor, city.currencyCode)}
              </p>
              {!isIdr && totalAnnualIdr !== null && (
                <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                  {formatMoney(city.totals.annualMajor, city.currencyCode)}
                </p>
              )}
            </div>
          </div>

          {/* Category breakdown — 2 columns side by side */}
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {cp.breakdown}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {/* Left group: Hunian, Pangan, Transportasi, Kesehatan */}
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm">
                {leftCats.map((cat, idx) => (
                  <CatRow
                    key={cat.category.code}
                    cat={cat}
                    idx={idx}
                    isIdr={isIdr}
                    rates={rates}
                    maxCatIdr={maxCatIdr}
                  />
                ))}
              </div>

              {/* Right group: Utilitas, Pendidikan, Hiburan */}
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm">
                {rightCats.map((cat, idx) => (
                  <CatRow
                    key={cat.category.code}
                    cat={cat}
                    idx={idx}
                    isIdr={isIdr}
                    rates={rates}
                    maxCatIdr={maxCatIdr}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-2">
            <Link
              to={`/calculator?city=${encodeURIComponent(city.slug)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/30 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              {cp.simulateBtn}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to={`/compare?base=${encodeURIComponent(city.slug)}`}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-raised px-5 py-2.5 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:border-brand-soft hover:text-brand"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              {cp.compareBtn}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CityPage;
