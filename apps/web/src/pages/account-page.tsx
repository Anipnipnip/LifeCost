import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  addLocation,
  fetchMe,
  listLocations,
  listSimulations,
  listCities,
  login,
  logout,
  register,
  removeLocation,
  removeSimulation,
} from "../lib/api";
import { formatDate, formatMoney } from "../lib/format";

type Mode = "signin" | "register";

export function AccountPage() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: fetchMe, retry: false });
  const locations = useQuery({
    queryKey: ["locations"],
    queryFn: listLocations,
    enabled: Boolean(me.data?.user),
  });
  const simulations = useQuery({
    queryKey: ["simulations"],
    queryFn: listSimulations,
    enabled: Boolean(me.data?.user),
  });
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => listCities(), enabled: Boolean(me.data?.user) });

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [citySlug, setCitySlug] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (mode === "register") await register(email, password);
      else await login(email, password);
      setPassword("");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    } finally {
      setPending(false);
    }
  }

  async function handleLogout() {
    await logout();
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    await queryClient.invalidateQueries({ queryKey: ["locations"] });
    await queryClient.invalidateQueries({ queryKey: ["simulations"] });
  }

  async function handleAddLocation(event: React.FormEvent) {
    event.preventDefault();
    if (!citySlug) return;
    try {
      await addLocation(citySlug, label || undefined);
      setLabel("");
      await queryClient.invalidateQueries({ queryKey: ["locations"] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the location.");
    }
  }

  const user = me.data?.user;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
        Account
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-brand sm:text-4xl">
        Your account
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Save locations and budgeting simulations. Passwords are hashed with
        scrypt and sessions live in an HttpOnly cookie. This build stores account
        data in memory — see docs/SECURITY.md for the limits of that choice.
      </p>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {error}
        </div>
      )}

      {!user && (
        <div className="mt-8 max-w-md rounded-xl border border-line bg-surface-raised p-5">
          <div className="flex gap-2 rounded-lg border border-line p-1">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={
                mode === "signin"
                  ? "flex-1 rounded-md bg-brand px-3 py-2 text-sm font-semibold text-surface"
                  : "flex-1 rounded-md px-3 py-2 text-sm font-semibold text-ink-muted"
              }
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={
                mode === "register"
                  ? "flex-1 rounded-md bg-brand px-3 py-2 text-sm font-semibold text-surface"
                  : "flex-1 rounded-md px-3 py-2 text-sm font-semibold text-ink-muted"
              }
            >
              Create account
            </button>
          </div>

          <form onSubmit={(event) => void submitAuth(event)} className="mt-4">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-ink-muted">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
            />

            <label htmlFor="auth-password" className="mt-4 block text-xs font-semibold text-ink-muted">
              Password (min. 8 characters)
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
            />

            <button
              type="submit"
              disabled={pending}
              className="mt-5 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Working…" : mode === "register" ? "Create account" : "Sign in"}
            </button>
          </form>
        </div>
      )}

      {user && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <article className="rounded-xl border border-line bg-surface-raised p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Signed in
                </p>
                <p className="mt-1 text-lg font-semibold text-ink">{user.email}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Member since {formatDate(user.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
              >
                Sign out
              </button>
            </div>

            <h2 className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Saved locations
            </h2>
            <form onSubmit={(event) => void handleAddLocation(event)} className="mt-3 flex flex-wrap gap-2">
              <select
                aria-label="City to save"
                value={citySlug}
                onChange={(event) => setCitySlug(event.target.value)}
                className="flex-1 min-w-40 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
              >
                <option value="">Choose a city…</option>
                {cities.data?.map((entry) => (
                  <option key={entry.slug} value={entry.slug}>
                    {entry.name}, {entry.countryName}
                  </option>
                ))}
              </select>
              <input
                aria-label="Optional label"
                placeholder="Label (optional)"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className="w-40 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
              />
              <button
                type="submit"
                disabled={!citySlug}
                className="rounded-lg bg-brand-soft px-3 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Save
              </button>
            </form>

            <ul className="mt-4 space-y-2">
              {locations.data?.length === 0 && (
                <li className="text-sm text-ink-muted">No saved locations yet.</li>
              )}
              {locations.data?.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                >
                  <span className="text-ink">
                    {cities.data?.find((city) => city.slug === entry.citySlug)?.name ?? entry.citySlug}
                    {entry.label ? <span className="text-ink-muted"> — {entry.label}</span> : null}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${entry.citySlug}`}
                    onClick={() =>
                      void removeLocation(entry.id).then(() =>
                        queryClient.invalidateQueries({ queryKey: ["locations"] }),
                      )
                    }
                    className="text-xs font-semibold text-ink-muted transition-colors hover:text-amber-600"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-line bg-surface-raised p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Saved simulations
            </h2>
            <ul className="mt-4 space-y-2">
              {simulations.data?.length === 0 && (
                <li className="text-sm text-ink-muted">
                  Nothing saved yet — run the calculator and save a result.
                </li>
              )}
              {simulations.data?.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                >
                  <span>
                    <span className="font-medium text-ink">{entry.title}</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {cities.data?.find((city) => city.slug === entry.citySlug)?.name ?? entry.citySlug} ·{" "}
                      {formatDate(entry.createdAt)}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete simulation ${entry.title}`}
                    onClick={() =>
                      void removeSimulation(entry.id).then(() =>
                        queryClient.invalidateQueries({ queryKey: ["simulations"] }),
                      )
                    }
                    className="text-xs font-semibold text-ink-muted transition-colors hover:text-amber-600"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              Saved values keep the rules version they were generated with, so a
              simulation stays explainable after the rules change.
            </p>
          </article>
        </div>
      )}
    </section>
  );
}
