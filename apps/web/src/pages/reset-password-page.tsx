import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AuthField,
  AuthNotice,
  AuthSubmit,
  authLinkClass,
} from "../components/auth-fields";
import { AuthLayout } from "../components/auth-layout";
import { ApiError, resetPassword } from "../lib/api";
import { describeAuthError } from "../lib/auth-errors";
import { useI18n } from "../lib/i18n";

/** Landing page of the link in the password-reset email. */
export function ResetPasswordPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();

  // Read the token once, then remove it from the address bar.
  const tokenRef = useRef<string | null>(params.get("token"));
  useEffect(() => {
    if (params.has("token")) setParams({}, { replace: true });
  }, [params, setParams]);
  const token = tokenRef.current;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkBroken, setLinkBroken] = useState(false);

  if (!token || linkBroken) {
    return (
      <AuthLayout
        title={t.auth.resetInvalidTitle}
        footer={
          <Link to="/login" className={authLinkClass}>
            {t.auth.backToLogin}
          </Link>
        }
      >
        <div className="space-y-4 text-center">
          <p className="text-sm leading-relaxed text-white/90">
            {t.auth.resetInvalidBody}
          </p>
          <Link to="/forgot-password" className={authLinkClass}>
            {t.auth.requestNewResetLink}
          </Link>
        </div>
      </AuthLayout>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const found: { password?: string; confirm?: string } = {};
    if (password.length < 8) found.password = t.auth.errPasswordShort;
    if (confirm !== password) found.confirm = t.auth.errPasswordMismatch;
    setErrors(found);
    if (found.password || found.confirm || !token) return;

    setPending(true);
    try {
      await resetPassword(token, password);
      // The server signed every session out; refresh what the header shows.
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate("/login?reset=1", { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "TOKEN_INVALID") {
        setLinkBroken(true);
      } else {
        setError(describeAuthError(caught, t));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="space-y-4"
      >
        {error && <AuthNotice tone="error">{error}</AuthNotice>}
        <AuthField
          id="reset-password"
          type="password"
          label={t.auth.newPassword}
          hint={t.auth.passwordHint}
          autoComplete="new-password"
          maxLength={128}
          value={password}
          error={errors.password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
        />
        <AuthField
          id="reset-confirm"
          type="password"
          label={t.auth.confirmPassword}
          autoComplete="new-password"
          maxLength={128}
          value={confirm}
          error={errors.confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            setErrors((current) => ({ ...current, confirm: undefined }));
          }}
        />
        <AuthSubmit pending={pending}>
          {pending ? t.auth.resetting : t.auth.resetPasswordButton}
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
