import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../lib/api-client";
import { cn } from "../lib/cn";

export function ApiStatus() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: false,
    refetchInterval: 30_000,
  });

  const state = health.isPending
    ? "checking"
    : health.isError
      ? "offline"
      : "online";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium",
        state === "online" &&
          "border-brand-soft/30 bg-brand-soft/10 text-brand-soft",
        state === "offline" &&
          "border-amber-600/30 bg-amber-500/10 text-amber-700",
        state === "checking" && "border-line bg-surface-raised text-ink-muted",
      )}
      title={
        health.data
          ? `API ${health.data.version} · ${health.data.environment}`
          : "Live status of the local API"
      }
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          state === "online" && "bg-brand-soft",
          state === "offline" && "bg-amber-600",
          state === "checking" && "bg-ink-muted/60",
        )}
      />
      <span>
        {state === "online" && `API online · v${health.data?.version}`}
        {state === "offline" && "API offline"}
        {state === "checking" && "Checking API"}
      </span>
    </span>
  );
}
