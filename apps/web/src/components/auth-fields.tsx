import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Sign in / register sit on a full purple background, so the fields are
 * see-through white: a pale fill, a light border, white text. `option` rules
 * keep the dropdown list readable (it is drawn by the browser, not by us).
 */
export const authFieldClass =
  "w-full rounded-xl border border-white/30 bg-white/15 px-3.5 py-2.5 text-sm text-white shadow-sm backdrop-blur-sm transition-all duration-200 placeholder:text-white/55 hover:border-white/50 focus:border-white/80 focus:bg-white/25 focus:outline-none focus:ring-4 focus:ring-white/15 [&_option]:bg-white [&_option]:text-slate-900";

/** Link on the purple background. */
export const authLinkClass =
  "font-semibold text-white underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white";

interface FieldShellProps {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}

function FieldShell({
  id,
  label,
  error,
  hint,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-semibold text-white">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-xs font-medium text-red-100"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-white/70">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface AuthFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  className?: string | undefined;
}

export function AuthField({
  id,
  label,
  error,
  hint,
  className,
  ...inputProps
}: AuthFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      className={className}
    >
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          authFieldClass,
          error && "border-red-300/80 focus:border-red-200",
        )}
        {...inputProps}
      />
    </FieldShell>
  );
}

interface AuthSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string | undefined;
  className?: string | undefined;
  required?: boolean;
  autoComplete?: string;
  children: ReactNode;
}

export function AuthSelect({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  className,
  required,
  autoComplete,
  children,
}: AuthSelectProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      className={className}
    >
      <select
        id={id}
        value={value}
        required={required}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          authFieldClass,
          "cursor-pointer",
          error && "border-red-300/80 focus:border-red-200",
        )}
      >
        {children}
      </select>
    </FieldShell>
  );
}

/** Solid white button: the strongest contrast on the purple background. */
export function AuthSubmit({
  pending,
  children,
}: {
  pending: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-900 shadow-lg shadow-violet-950/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-violet-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {children}
    </button>
  );
}

/** Secondary, outlined button on the purple background. */
export function AuthGhostButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}

/** Error / notice banner shown above a form. */
export function AuthNotice({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: ReactNode;
}) {
  const tones = {
    error: "border-red-200/50 bg-red-500/30 text-white",
    success: "border-emerald-200/50 bg-emerald-500/30 text-white",
    info: "border-white/30 bg-white/15 text-white",
  } as const;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}
    >
      {children}
    </div>
  );
}
