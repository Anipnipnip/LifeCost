import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <p className="text-xs font-semibold uppercase text-brand-soft">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
        {t.notFound.title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
        {t.notFound.body}
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex bg-brand px-4 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-brand-soft"
      >
        {t.notFound.backToExplore}
      </Link>
    </section>
  );
}
