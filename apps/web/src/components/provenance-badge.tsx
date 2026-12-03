import type { Provenance } from "../lib/api";
import { formatDate } from "../lib/format";

/**
 * Provenance chip. Every surface that shows a cost figure renders this so a
 * reader can always see where the number came from and how fresh it is.
 */
export function ProvenanceBadge({ provenance }: { provenance?: Provenance | null }) {
  const isSample = provenance?.isSample ?? true;
  return (
    <div
      className={
        isSample
          ? "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
          : "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-brand-soft/30 bg-brand-soft/10 px-3 py-2 text-xs text-brand-soft"
      }
    >
      <span className="font-semibold uppercase tracking-[0.14em]">
        {isSample ? "Illustrative sample" : "Published data"}
      </span>
      <span>{provenance?.sourceName ?? "LifeCost illustrative sample generator v1"}</span>
      <span aria-hidden="true">·</span>
      <span>Collected {formatDate(provenance?.collectedAt ?? "2026-01-01T00:00:00.000Z")}</span>
      <span aria-hidden="true">·</span>
      <span>Quality: {provenance?.quality ?? "illustrative"}</span>
    </div>
  );
}
