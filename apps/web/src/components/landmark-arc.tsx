import { ChevronLeft, ChevronRight } from "lucide-react";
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

/** Positive modulo. */
function mod(value: number, n: number): number {
  return ((value % n) + n) % n;
}

/** Signed distance from `offset` to index `i` on a ring of `n`, in [-n/2, n/2). */
function ringDelta(i: number, offset: number, n: number): number {
  const d = mod(i - offset, n);
  return d >= n / 2 ? d - n : d;
}

export interface Geometry {
  cardW: number;
  cardH: number;
  radius: number;
  cx: number;
  cy: number;
  /** Degrees between neighbouring cards. */
  stepDeg: number;
  /** Cards beyond this angle from the top are hidden until the user rotates. */
  maxDeg: number;
  /** Scale applied to the selected card. */
  selectedScale: number;
  height: number;
}

/**
 * Tablet and desktop layout: the upper half of a ring of photos. The cards in
 * the lower half stay hidden and rotate into view when the user drags. (Phones
 * use the horizontal strip instead, see `LandmarkStrip`.)
 */
export function computeGeometry(width: number): Geometry {
  const cardW = width < 1024 ? 112 : 132;
  const cardH = Math.round(cardW * 1.25);
  const radius = Math.min(width * 0.4, 470);
  // Same breathing room above the top card and below the lowest card.
  const pad = 40;
  const cy = cardH / 2 + pad + radius;
  // Space cards so neighbours never overlap along the arc.
  const stepDeg = ((cardW * 1.14) / radius) * (180 / Math.PI);
  const maxDeg = 106;
  const lowest =
    cy - radius * Math.cos((maxDeg * Math.PI) / 180) + cardH / 2 + pad;
  return {
    cardW,
    cardH,
    radius,
    cx: width / 2,
    cy,
    stepDeg,
    maxDeg,
    selectedScale: 1.06,
    height: Math.max(lowest, cy + 40),
  };
}

export function LandmarkArc({
  cities,
  selectedSlug,
  onSelectCity,
  fxRates,
  showIdr = false,
}: LandmarkViewProps) {
  const { t } = useI18n();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [width, setWidth] = useState(1100);
  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  offsetRef.current = offset;
  const [hovered, setHovered] = useState<number | null>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const tweenRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startOffset: number;
    moved: boolean;
  }>({ pointerId: null, startX: 0, startOffset: 0, moved: false });
  const suppressClickRef = useRef(false);

  const n = cities.length;
  const geo = useMemo(() => computeGeometry(width), [width]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setWidth(Math.round(w));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stopTween = useCallback(() => {
    if (tweenRef.current !== null) {
      cancelAnimationFrame(tweenRef.current);
      tweenRef.current = null;
    }
  }, []);

  useEffect(() => stopTween, [stopTween]);

  /** Animate the ring so that the given (unbounded) offset is at the top. */
  const tweenTo = useCallback(
    (target: number) => {
      stopTween();
      const from = offsetRef.current;
      if (prefersReducedMotion() || Math.abs(target - from) < 0.001) {
        setOffset(target);
        return;
      }
      const duration = Math.min(700, 260 + Math.abs(target - from) * 90);
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - (1 - p) ** 3;
        setOffset(from + (target - from) * eased);
        if (p < 1) {
          tweenRef.current = requestAnimationFrame(step);
        } else {
          tweenRef.current = null;
        }
      };
      tweenRef.current = requestAnimationFrame(step);
    },
    [stopTween],
  );

  const rotateToIndex = useCallback(
    (index: number) => {
      if (n === 0) return;
      tweenTo(offsetRef.current + ringDelta(index, offsetRef.current, n));
    },
    [n, tweenTo],
  );

  // Bring the selected city to the top whenever the selection changes
  // (search, region directory, or a click here).
  const selectedIndex = cities.findIndex((c) => c.slug === selectedSlug);
  const placedRef = useRef(false);
  useEffect(() => {
    if (selectedIndex < 0) return;
    if (!placedRef.current) {
      // Initial placement is instant: nothing moves until the user acts.
      placedRef.current = true;
      setOffset(selectedIndex);
      return;
    }
    rotateToIndex(selectedIndex);
  }, [selectedIndex, rotateToIndex]);

  /** Rotate one card left or right and select it. */
  const stepBy = (direction: number) => {
    if (n === 0) return;
    const target = Math.round(offsetRef.current) + direction;
    tweenTo(target);
    const city = cities[mod(target, n)];
    if (city) onSelectCity(city);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    stopTween();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startOffset: offsetRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      setHovered(null);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.moved) {
      const pxPerCard = (geo.stepDeg * Math.PI * geo.radius) / 180;
      setOffset(drag.startOffset - dx / pxPerCard);
    }
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    drag.pointerId = null;
    if (drag.moved) {
      suppressClickRef.current = true;
      // Settle on the nearest card; no further motion after that.
      tweenTo(Math.round(offsetRef.current));
    }
  };

  const handleCardClick = (index: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const city = cities[index];
    rotateToIndex(index);
    if (city) onSelectCity(city);
  };

  const handleCardKey = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + n) % n;
    rotateToIndex(next);
    const city = cities[next];
    if (city) onSelectCity(city);
    // Focus after the ring re-renders so the target is tabbable.
    requestAnimationFrame(() => cardRefs.current[next]?.focus());
  };

  const selectedCity = selectedIndex >= 0 ? cities[selectedIndex] : null;
  const selectedPhoto = selectedCity ? LANDMARKS[selectedCity.slug] : undefined;

  const hoveredInfo = (() => {
    if (hovered === null) return null;
    const city = cities[hovered];
    if (!city) return null;
    const theta = (ringDelta(hovered, offset, n) * geo.stepDeg * Math.PI) / 180;
    const r = geo.radius - geo.cardH / 2 - 26;
    return {
      city,
      photo: LANDMARKS[city.slug],
      x: geo.cx + r * Math.sin(theta),
      y: geo.cy - r * Math.cos(theta),
    };
  })();

  // Cards below the middle of the ring fade towards the bottom edge.
  const fadeMask = `linear-gradient(to bottom, #000 ${Math.round(geo.cy - geo.radius * 0.05)}px, transparent ${Math.round(geo.height)}px)`;
  const fadeStyle = { maskImage: fadeMask, WebkitMaskImage: fadeMask };

  const panelWidth = Math.min(
    560,
    Math.max(280, 2 * (geo.radius - geo.cardW * 0.9)),
  );

  return (
    <section
      aria-label={t.explore.galleryAriaLabel}
      className="overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-sm"
    >
      <div
        ref={stageRef}
        role="presentation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="arc-stage relative w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        style={{ height: geo.height }}
      >
        {/* The lower part of the arc fades out gradually. */}
        <div className="absolute inset-0" style={fadeStyle}>
          {cities.map((city, index) => {
            const delta = n > 0 ? ringDelta(index, offset, n) : 0;
            const isSelected = city.slug === selectedSlug;
            const isHovered = hovered === index;

            // Only the upper half of the ring is shown; the rest fades in as
            // the user drags the cards round.
            const angle = delta * geo.stepDeg;
            const angleAbs = Math.abs(angle);
            const visible = angleAbs <= geo.maxDeg;
            const edgeFade = Math.max(
              0,
              Math.min(1, (geo.maxDeg - angleAbs) / 14),
            );
            const rad = (angle * Math.PI) / 180;
            const x = geo.cx + geo.radius * Math.sin(rad) - geo.cardW / 2;
            const y = geo.cy - geo.radius * Math.cos(rad) - geo.cardH / 2;
            const scale = isSelected ? geo.selectedScale : isHovered ? 1.06 : 1;
            const photo = LANDMARKS[city.slug];
            const showPhoto = photo && !failed[city.slug];

            return (
              <button
                key={city.slug}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                type="button"
                tabIndex={visible ? 0 : -1}
                aria-hidden={visible ? undefined : true}
                aria-pressed={isSelected}
                aria-label={`${city.name}, ${city.countryName}${photo ? ` — ${photo.landmark}` : ""}`}
                onClick={() => handleCardClick(index)}
                onKeyDown={(event) => handleCardKey(event, index)}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(null)}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch" && !dragRef.current.moved) {
                    setHovered(index);
                  }
                }}
                onPointerLeave={() => setHovered(null)}
                className={cn(
                  "group absolute left-0 top-0 cursor-pointer overflow-hidden rounded-2xl bg-surface shadow-[0_10px_30px_-12px_rgba(76,29,149,0.45)] outline-none ring-offset-2 ring-offset-surface-raised transition-shadow duration-300 focus-visible:ring-2 focus-visible:ring-brand-soft",
                  isSelected && "ring-2 ring-brand-soft",
                )}
                style={{
                  width: geo.cardW,
                  height: geo.cardH,
                  transform: `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`,
                  opacity: visible ? edgeFade : 0,
                  pointerEvents: visible ? "auto" : "none",
                  zIndex: isSelected ? 3 : isHovered ? 2 : 1,
                }}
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
                    className="h-full w-full object-cover transition duration-300 group-hover:brightness-105"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft/70 to-brand text-xl font-semibold text-surface">
                    {initials(city.name)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hoveredInfo && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-line bg-surface-raised/95 px-3 py-2 text-center shadow-lg backdrop-blur-sm"
            style={{ left: hoveredInfo.x, top: hoveredInfo.y }}
          >
            <p className="text-sm font-semibold text-ink">
              {hoveredInfo.city.name}
            </p>
            <p className="text-[11px] text-ink-muted">
              {hoveredInfo.city.countryName}
              {hoveredInfo.photo ? ` · ${hoveredInfo.photo.landmark}` : ""}
            </p>
          </div>
        )}

        {/* The selected city's summary and actions sit inside the arc. */}
        {selectedCity && (
          <div
            className="absolute left-1/2 -translate-x-1/2"
            style={{ top: geo.cy - geo.radius * 0.6, width: panelWidth }}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft">
                {t.explore.selectedDestination}
              </p>
              <h3 className="mt-2 text-3xl font-semibold tracking-tight text-brand sm:text-4xl">
                {selectedCity.name}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                {selectedCity.countryName}
                {selectedPhoto ? ` · ${selectedPhoto.landmark}` : ""}
              </p>
              <div className="mt-4 flex justify-center">
                <CityPrice
                  city={selectedCity}
                  fxRates={fxRates}
                  showIdr={showIdr}
                />
              </div>
              <div className="mt-5 w-full">
                <CityLinks city={selectedCity} />
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => stepBy(-1)}
                    aria-label={t.explore.galleryPrev}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-muted transition-all duration-200 hover:border-brand-soft hover:text-brand active:scale-90"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepBy(1)}
                    aria-label={t.explore.galleryNext}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-raised text-ink-muted transition-all duration-200 hover:border-brand-soft hover:text-brand active:scale-90"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
