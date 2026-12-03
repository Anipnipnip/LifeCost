import { PlannedPanel } from "../components/planned-panel";

export function CalculatorPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
        Calculator
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Estimate a monthly budget from your own household profile: housing,
        groceries, transport, and utilities.
      </p>

      <PlannedPanel milestone="M4" title="Budget estimation" className="mt-8">
        <p>
          The calculator requires verified cost observations to produce
          defensible estimates. Shipping it before that data exists would mean
          inventing numbers, which this product explicitly refuses to do.
        </p>
      </PlannedPanel>
    </section>
  );
}
