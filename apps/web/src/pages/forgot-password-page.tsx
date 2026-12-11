import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AuthField,
  AuthNotice,
  AuthSubmit,
  authLinkClass,
} from "../components/auth-fields";
import { AuthLayout } from "../components/auth-layout";
import { forgotPassword } from "../lib/api";
import { describeAuthError } from "../lib/auth-errors";
import { useI18n } from "../lib/i18n";

export function ForgotPasswordPage() {
  const { t, lang } = useI18n();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ email: string; devLink?: string } | null>(
    null,
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError(t.auth.errEmail);
      return;
    }
    setPending(true);
    try {
      const result = await forgotPassword(email.trim(), lang);
      setSent({
        email: email.trim().toLowerCase(),
        ...(result.devLink ? { devLink: result.devLink } : {}),
      });
    } catch (caught) {
      setError(describeAuthError(caught, t));
    } finally {
      setPending(false);
    }
  }

  const backLink = (
    <Link to="/login" className={authLinkClass}>
      {t.auth.backToLogin}
    </Link>
  );

  if (sent) {
    return (
      <AuthLayout title={t.auth.forgotSentTitle} footer={backLink}>
        <div className="space-y-4 text-center">
          <p className="text-sm leading-relaxed text-white/90">
            {t.auth.forgotSentBody.replace("{email}", sent.email)}
          </p>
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
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      footer={backLink}
    >
      <form
        onSubmit={(event) => void submit(event)}
        noValidate
        className="space-y-4"
      >
        {error && <AuthNotice tone="error">{error}</AuthNotice>}
        <AuthField
          id="forgot-email"
          type="email"
          label={t.auth.email}
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <AuthSubmit pending={pending}>
          {pending ? t.auth.sending : t.auth.sendResetLink}
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
