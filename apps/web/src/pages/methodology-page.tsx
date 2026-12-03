const commitments = [
  {
    title: "Source and collection date",
    body: "Every observation is stored with the source it came from and the date it was collected.",
  },
  {
    title: "Quality and confidence labels",
    body: "Figures carry a quality label so a verified price is never confused with a modelled estimate.",
  },
  {
    title: "Explicit gaps",
    body: "When a basket item has no observation, the interface shows it as missing — never as zero.",
  },
  {
    title: "No financial advice",
    body: "LifeCost reports cost observations. It does not recommend where anyone should live.",
  },
];

export function MethodologyPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
        Data &amp; methodology
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        How LifeCost treats cost data, and the commitments that constrain every
        feature we build.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {commitments.map((commitment) => (
          <article
            key={commitment.title}
            className="rounded-xl border border-line bg-surface-raised p-5"
          >
            <h2 className="text-sm font-semibold text-brand">
              {commitment.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {commitment.body}
            </p>
          </article>
        ))}
      </div>

      <p className="mt-8 rounded-xl border border-line bg-surface-raised p-5 text-sm leading-relaxed text-ink-muted">
        This page documents principles only. The full methodology — collection
        cadence, currency handling, and freshness thresholds — is published
        together with the first data release.
      </p>
    </section>
  );
}
