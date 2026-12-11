import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authLinkClass } from "../components/auth-fields";
import { AuthLayout } from "../components/auth-layout";
import { verifyEmail } from "../lib/api";
import { useI18n } from "../lib/i18n";

type Status = "verifying" | "success" | "failed";

/** Landing page of the link in the verification email. */
export function VerifyEmailPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const token = params.get("token");
  const started = useRef(false);
  const [status, setStatus] = useState<Status>(token ? "verifying" : "failed");

  useEffect(() => {
    if (!token || started.current) return;
    // The link works once; make sure a re-render or dev double-mount sends one request.
    started.current = true;
    // Keep the secret token out of the address bar and browser history.
    setParams({}, { replace: true });
    verifyEmail(token)
      .then(() => setStatus("success"))
      .catch(() => setStatus("failed"));
  }, [token, setParams]);

  const title =
    status === "verifying"
      ? t.auth.verifyingTitle
      : status === "success"
        ? t.auth.verifySuccessTitle
        : t.auth.verifyFailedTitle;

  return (
    <AuthLayout title={title}>
      <div className="space-y-5 text-center" aria-live="polite">
        {status === "verifying" && (
          <div
            className="mx-auto size-8 animate-spin rounded-full border-2 border-white/30 border-t-white"
            role="progressbar"
            aria-label={t.auth.verifyingTitle}
          />
        )}
        {status === "success" && (
          <>
            <p className="text-sm leading-relaxed text-white/90">
              {t.auth.verifySuccessBody}
            </p>
            <Link
              to="/login?verified=1"
              className="inline-flex w-full items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-900 shadow-lg shadow-violet-950/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-50"
            >
              {t.auth.goToLogin}
            </Link>
          </>
        )}
        {status === "failed" && (
          <>
            <p className="text-sm leading-relaxed text-white/90">
              {t.auth.verifyFailedBody}
            </p>
            <Link to="/login" className={authLinkClass}>
              {t.auth.goToLogin}
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

export default VerifyEmailPage;
