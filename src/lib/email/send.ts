import nodemailer, { type Transporter } from "nodemailer";

export type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

// Two transports:
//
// - "smtp": any SMTP server. Gmail with an app password is free and delivers
//   to any address; Brevo, Resend, Amazon SES and others work the same way
//   once you own a domain. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM.
// - "console": prints the email to the server log instead of sending it. The
//   default in development, so codes show up in the `pnpm dev` terminal.
//
// EMAIL_TRANSPORT picks one explicitly. Otherwise SMTP is used when
// SMTP_HOST is set, and the console outside production.

type TransportName = "smtp" | "console";

function transportName(): TransportName {
  const explicit = process.env.EMAIL_TRANSPORT;
  if (explicit === "smtp" || explicit === "console") return explicit;
  if (explicit) throw new Error(`EMAIL_TRANSPORT must be "smtp" or "console", got "${explicit}".`);
  if (process.env.SMTP_HOST) return "smtp";
  if (process.env.NODE_ENV === "production") {
    throw new Error("Email is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD and EMAIL_FROM.");
  }
  return "console";
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set to send email over SMTP.`);
  return value;
}

let smtp: Transporter | undefined;

function smtpTransport(): Transporter {
  if (smtp) return smtp;
  const port = Number(process.env.SMTP_PORT ?? 465);
  smtp = nodemailer.createTransport({
    host: required("SMTP_HOST"),
    port,
    // 465 is TLS from the start; 587 upgrades with STARTTLS.
    secure: port === 465,
    auth: { user: required("SMTP_USER"), pass: required("SMTP_PASSWORD") },
  });
  return smtp;
}

function sender(): string {
  return process.env.EMAIL_FROM ?? `distroboxd <${required("SMTP_USER")}>`;
}

export async function sendEmail(email: Email): Promise<void> {
  if (transportName() === "console") {
    console.log(
      [
        "",
        "┌─ Email (console transport, not sent) ─────────────",
        `│ To:      ${email.to}`,
        `│ Subject: ${email.subject}`,
        "│",
        ...email.text.split("\n").map((line) => `│ ${line}`),
        "└───────────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    return;
  }

  await smtpTransport().sendMail({ from: sender(), ...email });
}
