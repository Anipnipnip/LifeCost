import { useEffect, useRef, useState } from "react";
import { LandmarkArc } from "./landmark-arc";
import type { LandmarkViewProps } from "./landmark-parts";
import { LandmarkStrip } from "./landmark-strip";

/** Screens narrower than this are treated as smartphones. */
export const PHONE_MAX_WIDTH = 640;

export function isPhoneWidth(width: number): boolean {
  return width < PHONE_MAX_WIDTH;
}

/**
 * The landmark view of the explore page. On a smartphone it is a horizontal
 * row to scroll left and right; on tablets and desktops it is the rotating
 * arc. Everything else about the page is the same on both.
 */
export function LandmarkGallery(props: LandmarkViewProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  // Start with the desktop layout; the first measurement corrects it.
  const [width, setWidth] = useState(PHONE_MAX_WIDTH + 460);

  useEffect(() => {
    const el = ref.current;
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

  return (
    <div ref={ref}>
      {isPhoneWidth(width) ? (
        <LandmarkStrip {...props} />
      ) : (
        <LandmarkArc {...props} />
      )}
    </div>
  );
}
