import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  ApiError,
  addLocation,
  listCities,
  listCurrencies,
  listLocations,
  listSimulations,
  logout,
  type PublicUser,
  removeLocation,
  removeSimulation,
  updateProfile,
} from "../lib/api";
import { accountEntryPath, useAuth } from "../lib/auth";
import { describeAuthError } from "../lib/auth-errors";
import { cn } from "../lib/cn";
import { countryOptions } from "../lib/countries";
import { formatDate } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { normalizeSalaryInput } from "../lib/salary-input";

const fieldClass =
  "w-full rounded-xl border border-line bg-surface-raised px-3 py-2 text-sm text-ink shadow-sm transition-all duration-200 placeholder:text-ink-muted/60 hover:border-brand-soft/50 focus:border-brand-soft focus:outline-none focus:ring-4 focus:ring-brand-soft/15";

function Field({
  id,
  label,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface ProfileForm {
  fullName: string;
  nickname: string;
  originCity: string;
  originCountry: string;
  salaryAmount: string;
  salaryCurrency: string;
}

function formFromUser(user: PublicUser): ProfileForm {
  return {
    fullName: user.fullName,
    nickname: user.nickname,
    originCity: user.originCity,
    originCountry: user.originCountry,
    salaryAmount: user.salary.amountMajor,
    salaryCurrency: user.salary.currency,
  };
}

function ProfileCard({ user }: { user: PublicUser }) {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const currencies = useQuery({
    queryKey: ["currencies"],
    queryFn: listCurrencies,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const countryList = useMemo(() => countryOptions(lang), [lang]);

  const [form, setForm] = useState<ProfileForm>(() => formFromUser(user));
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProfileForm, string>>
  >({});
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  // Show the saved values again if the profile changes elsewhere.
  useEffect(() => {
    setForm(formFromUser(user));
  }, [user]);

  function setField<K extends keyof ProfileForm>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setMessage(null);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const found: Partial<Record<keyof ProfileForm, string>> = {};
    if (form.fullName.trim().length < 2) found.fullName = t.auth.errRequired;
    if (form.nickname.trim().length < 1) found.nickname = t.auth.errRequired;
    if (form.originCity.trim().length < 1)
      found.originCity = t.auth.errRequired;
    if (!form.originCountry) found.originCountry = t.auth.errRequired;
    const amount = normalizeSalaryInput(form.salaryAmount);
    if (amount === null) found.salaryAmount = t.auth.errSalary;
    setErrors(found);
    if (Object.keys(found).length > 0 || amount === null) return;

    setPending(true);
    setMessage(null);
    try {
      await updateProfile({
        fullName: form.fullName.trim(),
        nickname: form.nickname.trim(),
        originCity: form.originCity.trim(),
        originCountry: form.originCountry,
        salary: { amount, currency: form.salaryCurrency },
      });
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      setMessage({ tone: "ok", text: t.account.profileSaved });
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "INVALID_SALARY") {
        setErrors({ salaryAmount: caught.message });
      } else {
        setMessage({ tone: "error", text: describeAuthError(caught, t) });
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink">
            {t.account.profileTitle}
          </h2>
          <p className="mt-0.5 max-w-md text-xs leading-relaxed text-ink-muted">
            {t.account.profileSubtitle}
          </p>
        </div>
        <div className="text-right">
          <p className="truncate text-sm font-medium text-ink">{user.email}</p>
          {user.emailVerified && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              {t.account.emailVerifiedBadge}
            </p>
          )}
        </div>
      </div>

      <form
        onSubmit={(event) => void save(event)}
        noValidate
        className="mt-4 grid gap-4 sm:grid-cols-2"
      >
        <Field id="pf-fullname" label={t.auth.fullName} error={errors.fullName}>
          <input
            id="pf-fullname"
            className={fieldClass}
            maxLength={100}
            value={form.fullName}
            onChange={(event) => setField("fullName", event.target.value)}
          />
        </Field>
        <Field id="pf-nickname" label={t.auth.nickname} error={errors.nickname}>
          <input
            id="pf-nickname"
            className={fieldClass}
            maxLength={40}
            value={form.nickname}
            onChange={(event) => setField("nickname", event.target.value)}
          />
        </Field>
        <Field id="pf-city" label={t.auth.originCity} error={errors.originCity}>
          <input
            id="pf-city"
            className={fieldClass}
            maxLength={100}
            value={form.originCity}
            onChange={(event) => setField("originCity", event.target.value)}
          />
        </Field>
        <Field
          id="pf-country"
          label={t.auth.originCountry}
          error={errors.originCountry}
        >
          <select
            id="pf-country"
            className={cn(fieldClass, "cursor-pointer")}
            value={form.originCountry}
            onChange={(event) => setField("originCountry", event.target.value)}
          >
            <option value="">{t.auth.chooseCountry}</option>
            {countryList.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-3 sm:col-span-2">
          <Field
            id="pf-salary"
            label={t.auth.salaryLabel}
            error={errors.salaryAmount}
          >
            <input
              id="pf-salary"
              inputMode="decimal"
              autoComplete="off"
              className={fieldClass}
              value={form.salaryAmount}
              onChange={(event) => setField("salaryAmount", event.target.value)}
            />
          </Field>
          <Field id="pf-currency" label={t.auth.salaryCurrency}>
            <select
              id="pf-currency"
              className={cn(fieldClass, "cursor-pointer")}
              value={form.salaryCurrency}
              onChange={(event) =>
                setField("salaryCurrency", event.target.value)
              }
            >
              {(currencies.data ?? []).length === 0 && (
                <option value={form.salaryCurrency}>
                  {form.salaryCurrency}
                </option>
              )}
              {(currencies.data ?? []).map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} · {currency.name}
                </option>
              ))}
            </select>
          </Field>
          <p className="col-span-2 -mt-2 text-xs text-ink-muted">
            {t.account.salaryChangeNote} ·{" "}
            {formatDate(user.salary.updatedAt, lang)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-violet-800 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? t.account.saving : t.account.saveChanges}
          </button>
          {message && (
            <p
              role={message.tone === "error" ? "alert" : "status"}
              className={cn(
                "text-sm",
                message.tone === "ok" ? "text-emerald-700" : "text-red-600",
              )}
            >
              {message.text}
            </p>
          )}
        </div>
      </form>
    </article>
  );
}

export function AccountPage() {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const { user, isLoading } = useAuth();

  const locations = useQuery({
    queryKey: ["locations"],
    queryFn: listLocations,
    enabled: Boolean(user),
  });
  const simulations = useQuery({
    queryKey: ["simulations"],
    queryFn: listSimulations,
    enabled: Boolean(user),
  });
  const cities = useQuery({
    queryKey: ["cities"],
    queryFn: () => listCities(),
    enabled: Boolean(user),
  });

  const [citySlug, setCitySlug] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <p className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-ink-muted">
        {t.common.loading}
      </p>
    );
  }
  // Not signed in: first visit goes to register, later visits to sign in.
  if (!user) return <Navigate to={accountEntryPath(null)} replace />;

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
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the location.",
      );
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand">
            {t.account.title}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {user.nickname} · {t.account.memberSince}{" "}
            {formatDate(user.createdAt, lang)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="cursor-pointer rounded-xl border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink-muted transition-all duration-200 hover:border-brand-soft hover:text-brand"
        >
          {t.account.signOut}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900"
        >
          {error}
        </div>
      )}

      <div className="mt-6 space-y-6">
        <ProfileCard user={user} />

        <div className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border border-line bg-surface-raised p-5 shadow-sm">
            <h2 className="text-base font-semibold text-ink">
              {t.account.savedLocations}
            </h2>
            <form
              onSubmit={(event) => void handleAddLocation(event)}
              className="mt-3 flex flex-wrap gap-2"
            >
              <select
                aria-label="City to save"
                value={citySlug}
                onChange={(event) => setCitySlug(event.target.value)}
                className={cn(fieldClass, "min-w-36 flex-1 cursor-pointer")}
              >
                <option value="">{t.account.chooseCityPlaceholder}</option>
                {cities.data?.map((entry) => (
                  <option key={entry.slug} value={entry.slug}>
                    {entry.name}
                  </option>
                ))}
              </select>
              <input
                aria-label="Optional label"
                placeholder={t.account.labelOptional}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className={cn(fieldClass, "w-32")}
              />
              <button
                type="submit"
                disabled={!citySlug}
                className="cursor-pointer rounded-xl bg-brand-soft px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.account.save}
              </button>
            </form>

            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {locations.data?.length === 0 && (
                <li className="px-4 py-3 text-xs text-ink-muted">
                  {t.account.noSavedLocations}
                </li>
              )}
              {locations.data?.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 bg-surface px-4 py-2.5 text-sm"
                >
                  <span className="text-ink">
                    {cities.data?.find((city) => city.slug === entry.citySlug)
                      ?.name ?? entry.citySlug}
                    {entry.label ? (
                      <span className="text-ink-muted"> — {entry.label}</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${entry.citySlug}`}
                    onClick={() =>
                      void removeLocation(entry.id).then(() =>
                        queryClient.invalidateQueries({
                          queryKey: ["locations"],
                        }),
                      )
                    }
                    className="cursor-pointer text-xs font-semibold text-ink-muted hover:text-amber-600"
                  >
                    {t.account.remove}
                  </button>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-2xl border border-line bg-surface-raised p-5 shadow-sm">
            <h2 className="text-base font-semibold text-ink">
              {t.account.savedSimulations}
            </h2>
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {simulations.data?.length === 0 && (
                <li className="px-4 py-3 text-xs text-ink-muted">
                  {t.account.noSavedSimulations}
                </li>
              )}
              {simulations.data?.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 bg-surface px-4 py-2.5 text-sm"
                >
                  <span>
                    <span className="font-medium text-ink">{entry.title}</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {cities.data?.find((city) => city.slug === entry.citySlug)
                        ?.name ?? entry.citySlug}{" "}
                      · {formatDate(entry.createdAt, lang)}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete simulation ${entry.title}`}
                    onClick={() =>
                      void removeSimulation(entry.id).then(() =>
                        queryClient.invalidateQueries({
                          queryKey: ["simulations"],
                        }),
                      )
                    }
                    className="cursor-pointer text-xs font-semibold text-ink-muted hover:text-amber-600"
                  >
                    {t.account.deleteBtn}
                  </button>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
