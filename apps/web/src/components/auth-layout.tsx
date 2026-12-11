import type { ReactNode } from "react";
import { BrandMark, DiagonalMarks } from "./brand-mark";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Links under the card, e.g. "Already have an account? Sign in". */
  footer?: ReactNode;
  /** Wider card for the registration form. */
  wide?: boolean;
}

/**
 * Shared frame for sign in, register and the email/password steps: a full
 * purple background, the LifeCost icon repeated diagonally in a darker purple,
 * and a see-through card.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: AuthLayoutProps) {
  return (
    <section className="auth-bg relative isolate overflow-hidden">
      <DiagonalMarks className="auth-marks absolute inset-0 -z-10 text-violet-950/30" />

      <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] w-full items-center justify-center px-4 py-12 sm:py-16">
        <div
          className={`auth-card hero-rise w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl p-6 text-white sm:p-8`}
        >
          <div className="flex flex-col items-center text-center">
            <BrandMark className="size-10 text-white" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/80">
                {subtitle}
              </p>
            )}
          </div>

          <div className="mt-6">{children}</div>

          {footer && (
            <div className="mt-6 border-t border-white/20 pt-5 text-center text-sm text-white/80">
              {footer}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
