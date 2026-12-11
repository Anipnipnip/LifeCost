import type { Language } from "@lifecost/contracts";

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function layout(
  heading: string,
  paragraphs: string[],
  action: { label: string; url: string } | null,
  footnote: string,
): string {
  const body = paragraphs
    .map(
      (p) => `<p style="margin:0 0 14px;line-height:1.55">${escapeHtml(p)}</p>`,
    )
    .join("");
  const button = action
    ? `<p style="margin:22px 0"><a href="${escapeHtml(action.url)}" style="background:#5b21b6;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600;display:inline-block">${escapeHtml(action.label)}</a></p>
<p style="margin:0 0 14px;font-size:13px;color:#625d7a;word-break:break-all">${escapeHtml(action.url)}</p>`
    : "";
  return `<!doctype html>
<html><body style="margin:0;background:#f5f3ff;font-family:Arial,Helvetica,sans-serif;color:#1f1a33">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px;font-size:20px;font-weight:700;color:#4c1d95">LifeCost</p>
<div style="background:#ffffff;border-radius:14px;padding:26px">
<h1 style="margin:0 0 14px;font-size:20px">${escapeHtml(heading)}</h1>
${body}${button}
<p style="margin:18px 0 0;font-size:12px;color:#625d7a;line-height:1.5">${escapeHtml(footnote)}</p>
</div></div></body></html>`;
}

export function verificationEmail(input: {
  language: Language;
  nickname: string;
  url: string;
  hours: number;
}): EmailContent {
  if (input.language === "id") {
    const lines = [
      `Halo ${input.nickname}, terima kasih sudah mendaftar di LifeCost.`,
      "Konfirmasi alamat email Anda untuk mengaktifkan akun.",
    ];
    const foot = `Tautan berlaku ${input.hours} jam. Jika Anda tidak merasa mendaftar, abaikan email ini.`;
    return {
      subject: "Verifikasi email LifeCost Anda",
      text: `${lines.join("\n\n")}\n\nVerifikasi email: ${input.url}\n\n${foot}`,
      html: layout(
        "Verifikasi email Anda",
        lines,
        { label: "Verifikasi email", url: input.url },
        foot,
      ),
    };
  }
  const lines = [
    `Hi ${input.nickname}, thanks for signing up for LifeCost.`,
    "Confirm your email address to activate your account.",
  ];
  const foot = `This link is valid for ${input.hours} hours. If you did not sign up, you can ignore this email.`;
  return {
    subject: "Verify your LifeCost email",
    text: `${lines.join("\n\n")}\n\nVerify email: ${input.url}\n\n${foot}`,
    html: layout(
      "Verify your email",
      lines,
      { label: "Verify email", url: input.url },
      foot,
    ),
  };
}

export function passwordResetEmail(input: {
  language: Language;
  nickname: string;
  url: string;
  minutes: number;
}): EmailContent {
  if (input.language === "id") {
    const lines = [
      `Halo ${input.nickname}, kami menerima permintaan untuk mengatur ulang password LifeCost Anda.`,
    ];
    const foot = `Tautan berlaku ${input.minutes} menit dan hanya bisa dipakai sekali. Jika Anda tidak memintanya, abaikan email ini; password Anda tidak berubah.`;
    return {
      subject: "Atur ulang password LifeCost",
      text: `${lines.join("\n\n")}\n\nAtur ulang password: ${input.url}\n\n${foot}`,
      html: layout(
        "Atur ulang password",
        lines,
        { label: "Atur ulang password", url: input.url },
        foot,
      ),
    };
  }
  const lines = [
    `Hi ${input.nickname}, we received a request to reset your LifeCost password.`,
  ];
  const foot = `This link is valid for ${input.minutes} minutes and can be used once. If you did not ask for it, ignore this email; your password has not changed.`;
  return {
    subject: "Reset your LifeCost password",
    text: `${lines.join("\n\n")}\n\nReset password: ${input.url}\n\n${foot}`,
    html: layout(
      "Reset your password",
      lines,
      { label: "Reset password", url: input.url },
      foot,
    ),
  };
}

/** Sent when someone registers an address that already has a verified account. */
export function alreadyRegisteredEmail(input: {
  language: Language;
  nickname: string;
  loginUrl: string;
  forgotUrl: string;
}): EmailContent {
  if (input.language === "id") {
    const lines = [
      `Halo ${input.nickname}, seseorang mencoba mendaftar di LifeCost dengan email ini, tetapi akun sudah ada.`,
      `Anda bisa masuk di ${input.loginUrl}. Lupa password? Atur ulang di ${input.forgotUrl}.`,
    ];
    const foot = "Jika itu bukan Anda, abaikan email ini.";
    return {
      subject: "Akun LifeCost sudah ada",
      text: `${lines.join("\n\n")}\n\n${foot}`,
      html: layout(
        "Akun Anda sudah ada",
        lines,
        { label: "Masuk", url: input.loginUrl },
        foot,
      ),
    };
  }
  const lines = [
    `Hi ${input.nickname}, someone tried to sign up for LifeCost with this email, but an account already exists.`,
    `You can sign in at ${input.loginUrl}. Forgot your password? Reset it at ${input.forgotUrl}.`,
  ];
  const foot = "If this was not you, ignore this email.";
  return {
    subject: "Your LifeCost account already exists",
    text: `${lines.join("\n\n")}\n\n${foot}`,
    html: layout(
      "Your account already exists",
      lines,
      { label: "Sign in", url: input.loginUrl },
      foot,
    ),
  };
}
