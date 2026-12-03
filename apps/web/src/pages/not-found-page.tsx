import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
        404
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
        This page does not exist.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
        The route you followed is not part of the current build.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-brand-soft"
      >
        Back to Explore
      </Link>
    </section>
  );
}
