import {
  ArrowLeftRight,
  Calculator,
  Database,
  Globe2,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";
import { useI18n } from "../lib/i18n";
import { BrandLogo } from "./brand-logo";
import { LanguageSwitcher } from "./language-switcher";
import { Reveal } from "./reveal";
import { ThemeToggle } from "./theme-toggle";

export function AppShell() {
  const { t } = useI18n();
  const location = useLocation();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navigation = [
    { to: "/", label: t.nav.explore, icon: Globe2, end: true },
    { to: "/compare", label: t.nav.compare, icon: ArrowLeftRight, end: false },
    {
      to: "/calculator",
      label: t.nav.calculator,
      icon: Calculator,
      end: false,
    },
    {
      to: "/methodology",
      label: t.nav.methodology,
      icon: Database,
      end: false,
    },
  ];

  // Close the menu after navigating, and on Escape.
  // biome-ignore lint/correctness/useExhaustiveDependencies: close on every route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const year = new Date().getFullYear();

  return (
    <div className="page-gradient flex min-h-screen flex-col text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:text-surface"
      >
        {t.common.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink
              to="/"
              className="flex shrink-0 items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/60"
            >
              <BrandLogo className="h-5 sm:h-6" />
            </NavLink>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 md:flex"
            >
              {navigation.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-brand-soft/12 text-brand"
                        : "text-ink-muted hover:bg-brand-soft/8 hover:text-brand",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
            {user ? (
              /* Signed in: the profile / account page. */
              <NavLink
                to="/account"
                aria-label={`${t.nav.account}: ${user.nickname}`}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-2 rounded-xl p-1 text-sm font-semibold transition-colors sm:pr-3",
                    isActive
                      ? "bg-brand-soft/12 text-brand"
                      : "text-brand hover:bg-brand-soft/10",
                  )
                }
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-800 to-violet-500 text-sm font-semibold text-white"
                >
                  {Array.from(user.nickname.trim())[0]?.toUpperCase() ?? "?"}
                </span>
                <span className="hidden max-w-28 truncate sm:inline">
                  {user.nickname}
                </span>
              </NavLink>
            ) : (
              /* Signed out: sign in and register, separate from the profile. */
              <div className="hidden items-center gap-1.5 sm:flex">
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    cn(
                      "rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors",
                      isActive
                        ? "bg-brand-soft/12 text-brand"
                        : "text-brand hover:bg-brand-soft/10",
                    )
                  }
                >
                  {t.nav.signIn}
                </NavLink>
                <NavLink
                  to="/register"
                  className="rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-4 py-1.5 text-sm font-semibold text-white shadow-md shadow-violet-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  {t.nav.register}
                </NavLink>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.common.closeMenu : t.common.openMenu}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-raised text-brand transition-all duration-200 hover:border-brand-soft/60 active:scale-90 md:hidden"
            >
              {menuOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-menu"
            className="pop-in absolute inset-x-0 top-full border-b border-line bg-surface/95 shadow-lg shadow-violet-500/10 backdrop-blur-md md:hidden"
          >
            <div className="mx-auto w-full max-w-7xl px-4 pb-5 pt-3 sm:px-6">
              {!user && (
                <div className="mb-3 grid grid-cols-2 gap-2 sm:hidden">
                  <NavLink
                    to="/login"
                    className="rounded-xl border border-line bg-surface-raised px-4 py-2.5 text-center text-sm font-semibold text-brand transition-colors hover:border-brand-soft/60"
                  >
                    {t.nav.signIn}
                  </NavLink>
                  <NavLink
                    to="/register"
                    className="rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-violet-500/30"
                  >
                    {t.nav.register}
                  </NavLink>
                </div>
              )}
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-brand-soft/12 text-brand"
                            : "text-ink hover:bg-brand-soft/8",
                        )
                      }
                    >
                      <Icon
                        className="size-4 text-brand-soft"
                        aria-hidden="true"
                      />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line px-4 pt-4">
                <span className="text-sm text-ink-muted">
                  {t.common.themeLabel}
                </span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface-raised/70 backdrop-blur-sm">
        <Reveal>
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-1.5 px-4 py-8 text-center sm:px-6">
            <BrandLogo className="h-6" />
            <p className="mt-3 text-xs text-ink-muted">
              © {year} {t.common.brandName}. {t.common.allRightsReserved}
            </p>
            <p className="max-w-xl text-xs text-ink-muted">
              {t.common.footerDisclaimer}
            </p>
          </div>
        </Reveal>
      </footer>
    </div>
  );
}
