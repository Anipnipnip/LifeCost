import { cn } from "../lib/cn";
import { useI18n } from "../lib/i18n";

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <fieldset className="inline-flex items-center rounded-md border border-line bg-surface p-0.5">
      <legend className="sr-only">{t.common.languageLabel}</legend>
      {(["en", "id"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={cn(
            "cursor-pointer rounded-sm px-2 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
            lang === code
              ? "bg-brand text-surface"
              : "text-ink-muted hover:text-brand",
          )}
        >
          {code}
        </button>
      ))}
    </fieldset>
  );
}
