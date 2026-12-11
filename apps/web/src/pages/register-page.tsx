import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  AuthField,
  AuthGhostButton,
  AuthNotice,
  AuthSelect,
  AuthSubmit,
  authLinkClass,
} from "../components/auth-fields";
import { AuthLayout } from "../components/auth-layout";
import {
  ApiError,
  listCountries,
  listCurrencies,
  register,
  resendVerification,
} from "../lib/api";
import { rememberHasAccount, useAuth } from "../lib/auth";
import { describeAuthError } from "../lib/auth-errors";
import { countryOptions } from "../lib/countries";
import { useI18n } from "../lib/i18n";
import { normalizeSalaryInput } from "../lib/salary-input";

interface FormState {
  fullName: string;
  nickname: string;
  email: string;
  password: string;
  confirmPassword: string;
  originCity: string;
  originCountry: string;
  salaryAmount: string;
  salaryCurrency: string;
}

const EMPTY_FORM: FormState = {
  fullName: "",
  nickname: "",
  email: "",
  password: "",
  confirmPassword: "",
  originCity: "",
  originCountry: "",
  salaryAmount: "",
  salaryCurrency: "USD",
};

/** Server field paths -> form field names. */
const SERVER_FIELD: Record<string, keyof FormState> = {
  fullName: "fullName",
  nickname: "nickname",
  email: "email",
  password: "password",
  originCity: "originCity",
  originCountry: "originCountry",
  "salary.amount": "salaryAmount",
  "salary.currency": "salaryCurrency",
};

type Errors = Partial<Record<keyof FormState, string>>;

export function RegisterPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();

  const countries = useQuery({
    queryKey: ["countries"],
    queryFn: listCountries,
  });
  const currencies = useQuery({
    queryKey: ["currencies"],
    queryFn: listCurrencies,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [currencyChosen, setCurrencyChosen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<{ email: string; devLink?: string } | null>(
    null,
  );
  const [resendState, setResendState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");

  const countryList = useMemo(() => countryOptions(lang), [lang]);

  // Suggest the salary currency of the chosen country until the user picks one.
  useEffect(() => {
    if (currencyChosen || !form.originCountry) return;
    const suggested = countries.data?.find(
      (c) => c.iso2 === form.originCountry,
    )?.defaultCurrencyCode;
    if (suggested && currencies.data?.some((c) => c.code === suggested)) {
      setForm((current) =>
        current.salaryCurrency === suggested
          ? current
          : { ...current, salaryCurrency: suggested },
      );
    }
  }, [currencyChosen, form.originCountry, countries.data, currencies.data]);

  if (user) return <Navigate to="/" replace />;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (form.fullName.trim().length < 2) next.fullName = t.auth.errRequired;
    if (form.nickname.trim().length < 1) next.nickname = t.auth.errRequired;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      next.email = t.auth.errEmail;
    }
    if (form.password.length < 8) next.password = t.auth.errPasswordShort;
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = t.auth.errPasswordMismatch;
    }
    if (form.originCity.trim().length < 1) next.originCity = t.auth.errRequired;
    if (!form.originCountry) next.originCountry = t.auth.errRequired;
    if (normalizeSalaryInput(form.salaryAmount) === null) {
      next.salaryAmount = t.auth.errSalary;
    }
    return next;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const amount = normalizeSalaryInput(form.salaryAmount);
    if (amount === null) return;

    setPending(true);
    try {
      const result = await register({
        fullName: form.fullName.trim(),
        nickname: form.nickname.trim(),
        email: form.email.trim(),
        password: form.password,
        originCity: form.originCity.trim(),
        originCountry: form.originCountry,
        salary: { amount, currency: form.salaryCurrency },
        language: lang,
      });
      rememberHasAccount();
      setSent({
        email: form.email.trim().toLowerCase(),
        ...(result.devLink ? { devLink: result.devLink } : {}),
      });
    } catch (caught) {
      if (caught instanceof ApiError && caught.details.length > 0) {
        const fromServer: Errors = {};
        for (const detail of caught.details) {
          const key = detail.field ? SERVER_FIELD[detail.field] : undefined;
          if (key) fromServer[key] = detail.message;
        }
        setErrors(fromServer);
        if (Object.keys(fromServer).length === 0) {
          setFormError(describeAuthError(caught, t));
        }
      } else {
        setFormError(describeAuthError(caught, t));
      }
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (!sent) return;
    setResendState("sending");
    try {
      const result = await resendVerification(sent.email, lang);
      setSent({
        email: sent.email,
        ...(result.devLink ? { devLink: result.devLink } : {}),
      });
      setResendState("sent");
    } catch {
      setResendState("error");
    }
  }

  if (sent) {
    return (
      <AuthLayout title={t.auth.checkEmailTitle}>
        <div className="space-y-4 text-center">
          <p className="text-sm leading-relaxed text-white/90">
            {t.auth.checkEmailBody.replace("{email}", sent.email)}
          </p>

          {resendState === "sent" && (
            <AuthNotice tone="success">{t.auth.resentOk}</AuthNotice>
          )}
          {resendState === "error" && (
            <AuthNotice tone="error">{t.auth.genericError}</AuthNotice>
          )}

          {sent.devLink && (
            <AuthNotice tone="info">
              <span className="block text-xs">{t.auth.devLinkLabel}:</span>
              <a
                href={sent.devLink}
                className={`${authLinkClass} mt-1 block break-all text-xs`}
              >
                {sent.devLink}
              </a>
            </AuthNotice>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <AuthGhostButton
              onClick={() => void resend()}
              disabled={resendState === "sending"}
            >
              {resendState === "sending"
                ? t.auth.resending
                : t.auth.resendEmail}
            </AuthGhostButton>
            <Link to="/login" className={authLinkClass}>
              {t.auth.goToLogin}
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  const currencyOptions = currencies.data ?? [];

  return (
    <AuthLayout
      wide
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link to="/login" className={authLinkClass}>
            {t.auth.signIn}
          </Link>
        </>
      }
    >
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="grid gap-4 sm:grid-cols-2"
      >
        {formError && (
          <div className="sm:col-span-2">
            <AuthNotice tone="error">{formError}</AuthNotice>
          </div>
        )}

        <AuthField
          id="reg-fullname"
          label={t.auth.fullName}
          autoComplete="name"
          maxLength={100}
          value={form.fullName}
          error={errors.fullName}
          onChange={(event) => setField("fullName", event.target.value)}
        />
        <AuthField
          id="reg-nickname"
          label={t.auth.nickname}
          hint={t.auth.nicknameHint}
          autoComplete="nickname"
          maxLength={40}
          value={form.nickname}
          error={errors.nickname}
          onChange={(event) => setField("nickname", event.target.value)}
        />

        <AuthField
          id="reg-email"
          type="email"
          label={t.auth.email}
          autoComplete="email"
          maxLength={254}
          className="sm:col-span-2"
          value={form.email}
          error={errors.email}
          onChange={(event) => setField("email", event.target.value)}
        />

        <AuthField
          id="reg-password"
          type="password"
          label={t.auth.password}
          hint={t.auth.passwordHint}
          autoComplete="new-password"
          maxLength={128}
          value={form.password}
          error={errors.password}
          onChange={(event) => setField("password", event.target.value)}
        />
        <AuthField
          id="reg-confirm"
          type="password"
          label={t.auth.confirmPassword}
          autoComplete="new-password"
          maxLength={128}
          value={form.confirmPassword}
          error={errors.confirmPassword}
          onChange={(event) => setField("confirmPassword", event.target.value)}
        />

        <AuthField
          id="reg-city"
          label={t.auth.originCity}
          autoComplete="address-level2"
          maxLength={100}
          value={form.originCity}
          error={errors.originCity}
          onChange={(event) => setField("originCity", event.target.value)}
        />
        <AuthSelect
          id="reg-country"
          label={t.auth.originCountry}
          autoComplete="country"
          value={form.originCountry}
          error={errors.originCountry}
          onChange={(value) => setField("originCountry", value)}
        >
          <option value="">{t.auth.chooseCountry}</option>
          {countryList.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </AuthSelect>

        <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-3 sm:col-span-2">
          <AuthField
            id="reg-salary"
            label={t.auth.salaryLabel}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={form.salaryAmount}
            error={errors.salaryAmount}
            hint={t.auth.salaryHint}
            onChange={(event) => setField("salaryAmount", event.target.value)}
          />
          <AuthSelect
            id="reg-currency"
            label={t.auth.salaryCurrency}
            value={form.salaryCurrency}
            error={errors.salaryCurrency}
            onChange={(value) => {
              setCurrencyChosen(true);
              setField("salaryCurrency", value);
            }}
          >
            {currencyOptions.length === 0 && (
              <option value={form.salaryCurrency}>{form.salaryCurrency}</option>
            )}
            {currencyOptions.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code} · {currency.name}
              </option>
            ))}
          </AuthSelect>
        </div>

        <div className="sm:col-span-2">
          <AuthSubmit pending={pending}>
            {pending ? t.auth.creatingAccount : t.auth.createAccount}
          </AuthSubmit>
        </div>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
