import { COST_REFERENCES } from "../lib/cost-references";
import { useI18n } from "../lib/i18n";
import { LANDMARKS } from "../lib/landmarks";

export function MethodologyPage() {
  const { t } = useI18n();

  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="border-b border-line pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
          {t.methodology.title}
        </h1>
        <p className="mt-1 text-xs text-ink-muted sm:text-sm">
          {t.methodology.lead}
        </p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {t.methodology.groups.map((group) => (
          <article
            key={group.tag}
            className="border border-line bg-surface-raised p-4"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-soft">
              {group.tag}
            </span>
            <h2 className="mt-1 text-base font-semibold text-ink">
              {group.title}
            </h2>
            <ul className="mt-3 space-y-2 border-t border-line/70 pt-3 text-xs leading-relaxed text-ink-muted">
              {group.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-brand-soft" aria-hidden="true">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <p className="mt-4 border-l-2 border-amber-600 bg-amber-500/8 px-3 py-2.5 text-xs text-ink-muted">
        {t.methodology.honestNote}
      </p>

      <section
        aria-labelledby="references-title"
        className="mt-8 border-t border-line pt-6"
      >
        <h2
          id="references-title"
          className="text-base font-semibold text-brand"
        >
          {t.methodology.referencesTitle}
        </h2>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-ink-muted">
          {t.methodology.referencesLead}
        </p>
        <ul className="mt-4 grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2">
          {COST_REFERENCES.map((reference) => (
            <li key={reference.url} className="leading-relaxed text-ink-muted">
              <a
                href={reference.url}
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-ink underline decoration-line underline-offset-2 hover:text-brand"
              >
                {reference.title}
              </a>
              {" · "}
              {reference.publisher}
              {" · "}
              {reference.usedFor}
              {" · "}
              {reference.retrievedAt}
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="photo-credits-title"
        className="mt-8 border-t border-line pt-6"
      >
        <h2
          id="photo-credits-title"
          className="text-base font-semibold text-brand"
        >
          {t.methodology.photoCreditsTitle}
        </h2>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-ink-muted">
          {t.methodology.photoCreditsLead}
        </p>
        <ul className="mt-4 grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(LANDMARKS).map(([slug, photo]) => (
            <li key={slug} className="leading-relaxed text-ink-muted">
              <span className="font-medium text-ink">{photo.landmark}</span>
              {" · "}
              {photo.author}
              {" · "}
              <a
                href={photo.sourcePage}
                target="_blank"
                rel="noreferrer noopener"
                className="underline decoration-line underline-offset-2 hover:text-brand"
              >
                {photo.license}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
