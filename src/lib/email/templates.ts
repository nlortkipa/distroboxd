import type { Email } from "./send";

// Plain, inline-styled HTML: email clients ignore stylesheets and most CSS.

const SITE = "distroboxd";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout(paragraphs: string[], code?: string) {
  const p = (html: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#1f2328">${html}</p>`;
  const codeBlock = code
    ? `<p style="margin:24px 0;font-size:32px;font-weight:700;letter-spacing:8px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#1f2328">${escapeHtml(code)}</p>`
    : "";
  const [first, ...rest] = paragraphs;
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:480px;margin:0 auto">
<p style="margin:0 0 24px;font-size:20px;font-weight:700;color:#1f2328">${SITE}</p>
${p(first)}${codeBlock}${rest.map(p).join("")}
</div></body></html>`;
}

export function verificationCodeEmail(to: string, code: string, minutes: number): Email {
  return {
    to,
    subject: `${code} is your ${SITE} verification code`,
    text: [
      `Your ${SITE} verification code is:`,
      "",
      code,
      "",
      `It expires in ${minutes} minutes. Enter it on the page where you signed up.`,
      "If you didn't create an account, you can ignore this email.",
    ].join("\n"),
    html: layout(
      [
        `Use this code to confirm your email address:`,
        `It expires in ${minutes} minutes. If you didn't create an account, you can ignore this email.`,
      ],
      code,
    ),
  };
}

export function passwordResetCodeEmail(to: string, code: string, minutes: number): Email {
  return {
    to,
    subject: `${code} is your ${SITE} password reset code`,
    text: [
      `Your ${SITE} password reset code is:`,
      "",
      code,
      "",
      `It expires in ${minutes} minutes.`,
      "If you didn't ask to reset your password, you can ignore this email. Your password hasn't changed.",
    ].join("\n"),
    html: layout(
      [
        `Use this code to choose a new password:`,
        `It expires in ${minutes} minutes. If you didn't ask to reset your password, you can ignore this email. Your password hasn't changed.`,
      ],
      code,
    ),
  };
}

/** Sent when someone signs up with an email that already has an account. */
export function existingAccountEmail(to: string, username: string | null | undefined, appUrl: string): Email {
  const handle = username ? ` (@${username})` : "";
  return {
    to,
    subject: `You already have a ${SITE} account`,
    text: [
      `Someone just tried to create a ${SITE} account with this email address, but you already have one${handle}.`,
      "",
      `Sign in: ${appUrl}/sign-in`,
      `Forgot your password? ${appUrl}/forgot-password`,
      "",
      "If this wasn't you, you can ignore this email.",
    ].join("\n"),
    html: layout([
      `Someone just tried to create a ${SITE} account with this email address, but you already have one${escapeHtml(handle)}.`,
      `<a href="${appUrl}/sign-in" style="color:#0969da">Sign in</a> or <a href="${appUrl}/forgot-password" style="color:#0969da">reset your password</a>.`,
      "If this wasn't you, you can ignore this email.",
    ]),
  };
}
