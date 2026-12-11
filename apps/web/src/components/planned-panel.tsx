import type { ReactNode } from "react";
import { cn } from "../lib/cn";

interface PlannedPanelProps {
  milestone: string;
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * Honest placeholder for surfaces that are specified but not implemented yet.
 * It states the milestone instead of pretending data or features exist.
 */
export function PlannedPanel({
  milestone,
  title,
  children,
  className,
}: PlannedPanelProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-dashed border-line bg-surface-raised p-6 sm:p-8",
        className,
      )}
    >
      <span className="inline-flex items-center rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
        Planned · {milestone}
      </span>
      <h2 className="mt-3 text-lg font-semibold text-brand">{title}</h2>
      <div className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
        {children}
      </div>
    </section>
  );
}
