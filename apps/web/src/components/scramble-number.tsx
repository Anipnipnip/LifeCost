import { useEffect, useState } from "react";
import { prefersReducedMotion, useInView } from "../lib/use-in-view";

interface ScrambleNumberProps {
  /** Final value from the API; null renders an em dash (never a fake zero). */
  value: number | null;
  durationMs?: number;
}

function randomWithDigits(digits: number): number {
  const max = 10 ** digits;
  return Math.floor(Math.random() * max);
}

/**
 * Shows random numbers for a moment, then settles on the real value.
 * The animation starts when the number scrolls into view. The random digits
 * are decoration only: the final value always comes from the data.
 */
export function ScrambleNumber({
  value,
  durationMs = 1100,
}: ScrambleNumberProps) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const animate =
    typeof window !== "undefined" &&
    "IntersectionObserver" in window &&
    !prefersReducedMotion();
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    if (value === null) {
      setDisplay(null);
      return;
    }
    if (!animate) {
      setDisplay(value);
      return;
    }
    if (!inView) return;

    const digits = Math.max(1, String(value).length);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      if (performance.now() - startedAt >= durationMs) {
        window.clearInterval(timer);
        setDisplay(value);
        return;
      }
      setDisplay(randomWithDigits(digits));
    }, 55);
    return () => window.clearInterval(timer);
  }, [value, inView, animate, durationMs]);

  if (value === null) {
    return <span ref={ref}>—</span>;
  }

  return (
    <span ref={ref}>
      {/* Screen readers get the real value, not the flickering digits. */}
      <span aria-hidden="true">{display === null ? "0" : display}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
