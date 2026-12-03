import { NavLink, Outlet } from "react-router-dom";
import { cn } from "../lib/cn";
import { ApiStatus } from "./api-status";

const navigation = [
  { to: "/", label: "Explore", end: true },
  { to: "/compare", label: "Compare", end: false },
  { to: "/calculator", label: "Calculator", end: false },
  { to: "/methodology", label: "Data & methodology", end: false },
  { to: "/account", label: "Account", end: false },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:text-surface"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <NavLink to="/" className="flex items-baseline gap-2">
              <span className="text-lg font-semibold tracking-tight text-brand">
                LifeCost
              </span>
              <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                v1.1 · preview
              </span>
            </NavLink>
          </div>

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
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand/8 text-brand"
                      : "text-ink-muted hover:bg-brand/5 hover:text-brand",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <ApiStatus />
        </div>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface-raised/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>LifeCost — Know the cost before you move.</p>
          <p>
            Figures come from a clearly labelled illustrative sample dataset —
            not market quotes. Nothing here is financial advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
