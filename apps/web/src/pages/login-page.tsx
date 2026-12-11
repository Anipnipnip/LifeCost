import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  AuthField,
  AuthGhostButton,
  AuthNotice,
  AuthSubmit,
  authLinkClass,
} from "../components/auth-fields";
import { AuthLayout } from "../components/auth-layout";
import { ApiError, login, resendVerification } from "../lib/api";
import { rememberHasAccount, useAuth } from "../lib/auth";
import { describeAuthError } from "../lib/auth-errors";
import { useI18n } from "../lib/i18n";

export function LoginPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resend, setResend] = useState<{
    state: "idle" | "sending" | "sent" | "error";
    devLink?: string;
  }>({ state: "idle" });

  // After signing in the main page is the explore page.
  if (user) return <Navigate to="/" replace />;

  const justVerified = params.get("verified") === "1";
  const justReset = params.get("reset") === "1";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setResend({ state: "idle" });
    setPending(true);
    try {
      await login(email.trim(), password);
      rememberHasAccount();
      setPassword("");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate("/", { replace: true });
    } catch (caught) {
      setPassword("");
      if (caught instanceof ApiError && caught.code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerification(true);
      }
      setError(describeAuthError(caught, t));
    } finally {
      setPending(false);
    }
  }

  async function resendLink() {
    setResend({ state: "sending" });
    try {
      const result = await resendVerification(email.trim(), lang);
      setResend({
        state: "sent",
        ...(result.devLink ? { devLink: result.devLink } : {}),
      });
    } catch {
      setResend({ state: "error" });
    }
  }

  return (
    <AuthLayout
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link to="/register" className={authLinkClass}>
            {t.auth.createAccount}
          </Link>
        </>
      }
    >
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="space-y-4"
      >
        {justVerified && (
          <AuthNotice tone="success">{t.auth.verifySuccessBody}</AuthNotice>
        )}
        {justReset && (
          <AuthNotice tone="success">{t.auth.resetSuccessBody}</AuthNotice>
        )}
        {error && <AuthNotice tone="error">{error}</AuthNotice>}

        {needsVerification && (
          <div className="space-y-3">
            {resend.state === "sent" && (
              <AuthNotice tone="success">{t.auth.resentOk}</AuthNotice>
            )}
            {resend.state === "error" && (
              <AuthNotice tone="error">{t.auth.genericError}</AuthNotice>
            )}
            {resend.devLink && (
              <AuthNotice tone="info">
                <span className="block text-xs">{t.auth.devLinkLabel}:</span>
                <a
                  href={resend.devLink}
                  className={`${authLinkClass} mt-1 block break-all text-xs`}
                >
                  {resend.devLink}
                </a>
              </AuthNotice>
            )}
            <AuthGhostButton
              onClick={() => void resendLink()}
              disabled={resend.state === "sending"}
            >
              {resend.state === "sending"
                ? t.auth.resending
                : t.auth.resendEmail}
            </AuthGhostButton>
          </div>
        )}

        <AuthField
          id="login-email"
          type="email"
          label={t.auth.email}
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <AuthField
          id="login-password"
          type="password"
          label={t.auth.password}
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <div className="text-right text-sm">
          <Link to="/forgot-password" className={authLinkClass}>
            {t.auth.forgotPassword}
          </Link>
        </div>

        <AuthSubmit pending={pending}>
          {pending ? t.auth.signingIn : t.auth.signIn}
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
