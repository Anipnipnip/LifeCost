import nodemailer from "nodemailer";
import type { ApiConfig } from "./config.js";
import type { EmailContent } from "./email-templates.js";

export interface MailMessage extends EmailContent {
  to: string;
}

export interface Mailer {
  readonly kind: "console" | "smtp" | "memory";
  send(message: MailMessage): Promise<void>;
}

/** Keeps messages in memory. Used by tests to read verification links. */
export class MemoryMailer implements Mailer {
  readonly kind = "memory" as const;
  readonly messages: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    this.messages.push(message);
  }

  last(to?: string): MailMessage | undefined {
    const wanted = to?.trim().toLowerCase();
    const list = wanted
      ? this.messages.filter((m) => m.to === wanted)
      : this.messages;
    return list[list.length - 1];
  }
}

type LogFn = (obj: Record<string, unknown>, message: string) => void;

/**
 * Development transport: prints the email, including its link, to the API log
 * instead of sending it. Configuration refuses to start in production with
 * this transport.
 */
export class ConsoleMailer implements Mailer {
  readonly kind = "console" as const;

  constructor(private readonly log: LogFn) {}

  async send(message: MailMessage): Promise<void> {
    this.log(
      { to: message.to, subject: message.subject },
      `\n----- DEV EMAIL (not sent) -----\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n--------------------------------`,
    );
  }
}

/** Sends through any SMTP server (set SMTP_* variables). */
export class SmtpMailer implements Mailer {
  readonly kind = "smtp" as const;
  private readonly transport: nodemailer.Transporter;
  private readonly from: string;

  constructor(config: ApiConfig) {
    if (!config.smtp) {
      throw new Error("SMTP transport selected but SMTP_HOST is not set.");
    }
    this.from = config.emailFrom;
    this.transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      ...(config.smtp.user && config.smtp.password
        ? { auth: { user: config.smtp.user, pass: config.smtp.password } }
        : {}),
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

export function createMailer(config: ApiConfig, log: LogFn): Mailer {
  return config.emailTransport === "smtp"
    ? new SmtpMailer(config)
    : new ConsoleMailer(log);
}
