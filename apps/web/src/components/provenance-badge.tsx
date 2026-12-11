import type { Provenance } from "../lib/api";
import { formatDate } from "../lib/format";
import { useI18n } from "../lib/i18n";

/**
 * Compact provenance strip shown alongside cost figures.
 */
export function ProvenanceBadge({
  provenance,
}: {
  provenance?: Provenance | null;
}) {
  const { t, lang } = useI18n();
  const isSample = provenance?.isSample ?? true;

  return (
    <div
      className={
        isSample
          ? "inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 border-l-2 border-amber-600 bg-amber-500/8 px-2.5 py-1 text-[11px] text-amber-900 dark:text-amber-200"
          : "inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 border-l-2 border-brand-soft bg-brand-soft/10 px-2.5 py-1 text-[11px] text-brand-soft"
      }
    >
      <span className="font-semibold uppercase tracking-wider">
        {isSample ? t.common.sampleBadge : t.common.publishedBadge}
      </span>
      <span aria-hidden="true">·</span>
      <span className="font-mono">
        {formatDate(
          provenance?.collectedAt ?? "2026-01-01T00:00:00.000Z",
          lang,
        )}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        {t.common.quality}:{" "}
        {isSample
          ? t.common.illustrativeSample
          : (provenance?.quality ?? "illustrative")}
      </span>
    </div>
  );
}
