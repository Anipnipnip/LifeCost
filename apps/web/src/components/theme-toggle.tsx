import { Laptop, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../lib/cn";
import { useI18n } from "../lib/i18n";

type Theme = "light" | "dark" | "system";
const STORAGE_KEY = "lifecost-theme";
const THEME_EVENT = "lifecost-theme-change";

function readInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  // Default is the purple-and-white light theme; dark/system are opt-in.
  return "light";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const { t } = useI18n();

  // Several toggles can be mounted (desktop bar + mobile menu); keep them in sync.
  useEffect(() => {
    const onChange = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      if (next === "light" || next === "dark" || next === "system") {
        setTheme(next);
      }
    };
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");

    if (theme === "system") {
      const prefersDark =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.classList.add(prefersDark ? "dark" : "light");
    } else {
      root.classList.add(theme);
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent<Theme>(THEME_EVENT, { detail: theme }),
    );
  }, [theme]);

  const labels: Record<Theme, string> = {
    light: t.common.switchToLight,
    dark: t.common.switchToDark,
    system: t.common.switchToSystem,
  };

  return (
    <div className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {(["light", "dark", "system"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => setTheme(mode)}
          aria-pressed={theme === mode}
          aria-label={labels[mode]}
          title={labels[mode]}
          className={cn(
            "rounded-sm p-1.5 transition-colors cursor-pointer",
            theme === mode
              ? "bg-brand text-surface"
              : "text-ink-muted hover:text-brand",
          )}
        >
          {mode === "light" && <Sun className="size-3.5" />}
          {mode === "dark" && <Moon className="size-3.5" />}
          {mode === "system" && <Laptop className="size-3.5" />}
        </button>
      ))}
    </div>
  );
}
