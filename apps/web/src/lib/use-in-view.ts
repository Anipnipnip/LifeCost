import { useEffect, useRef, useState } from "react";

/** True when the user asked the OS to reduce motion. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Reports once when the element first scrolls into view.
 * Without IntersectionObserver (old browsers, tests) it reports true at once,
 * so content is never left hidden.
 */
export function useInView<T extends Element = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const supported =
    typeof window !== "undefined" && "IntersectionObserver" in window;
  const [inView, setInView] = useState(!supported);

  useEffect(() => {
    const element = ref.current;
    if (!supported || !element) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [supported]);

  return { ref, inView };
}
