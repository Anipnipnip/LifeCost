import { PlannedPanel } from "../components/planned-panel";

export function ComparePage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
        Compare
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Side-by-side cost comparison between two destinations, normalised to the
        same basket and currency rules.
      </p>

      <PlannedPanel milestone="M4" title="Comparison view" className="mt-8">
        <p>
          The comparison surface needs published observations and a stable
          basket definition, so it ships after the data pipeline and calculator
          exist.
        </p>
      </PlannedPanel>
    </section>
  );
}
