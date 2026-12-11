import { useId } from "react";

/**
 * The LifeCost icon redrawn as vector shapes (two interlocking corners and a
 * small square), so it can be tinted and repeated as a background pattern.
 * Coordinates follow the supplied logo artwork (viewBox 292 x 293).
 */
const SHAPES = (
  <>
    <path d="M0 47H70V223H247V293H0Z" />
    <path d="M123 0H292V170H223V69H123Z" opacity="0.72" />
    <rect x="123" y="115" width="55" height="55" />
  </>
);

interface BrandMarkProps {
  className?: string;
}

/** A single icon; takes its colour from the text colour (`currentColor`). */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 292 293"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {SHAPES}
    </svg>
  );
}

/**
 * Full-bleed decoration: the icon repeated along diagonal lines in a dark
 * purple. Set the tint with a text colour class, e.g. `text-violet-950/10`.
 */
export function DiagonalMarks({ className }: BrandMarkProps) {
  const patternId = useId();
  const size = 30;
  const tile = 132;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="100%"
      height="100%"
      fill="currentColor"
    >
      <defs>
        <pattern
          id={patternId}
          width={tile}
          height={tile}
          patternUnits="userSpaceOnUse"
        >
          {/* Two icons per tile, offset along the diagonal. */}
          <g transform={`translate(8 8) scale(${size / 292})`}>{SHAPES}</g>
          <g
            transform={`translate(${tile / 2 + 8} ${tile / 2 + 8}) scale(${size / 292})`}
          >
            {SHAPES}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
