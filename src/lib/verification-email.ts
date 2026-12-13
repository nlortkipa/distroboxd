import { codeLifetimeMinutes } from "@/lib/auth/limits";

/**
 * The public origin that email images and links point at. Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL (without a scheme) to the production domain.
 */
export function siteOrigin() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : "https://distroboxd.vercel.app";
}

const fontStack =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const monoStack = "ui-monospace,'SF Mono',Menlo,Consolas,monospace";

/**
 * The verification email's subject, plain-text and HTML bodies.
 *
 * Gmail and other clients find one-time codes heuristically, so the code
 * appears in the subject, in the hidden preheader and as one unbroken run of
 * digits in each body, always next to the words "verification code". The
 * plain text ends with the origin-bound "@host #code" line that browsers use
 * to autofill codes for the right site.
 *
 * The HTML uses tables and inline styles, the only layout email clients agree
 * on, and a hosted PNG logo because Gmail doesn't render SVG.
 */
export function verificationEmail(code: string) {
  const origin = siteOrigin();
  const host = new URL(origin).host;
  const expiry = `${codeLifetimeMinutes} minutes`;

  const subject = `${code} is your distroboxd verification code`;

  const text = [
    `Your distroboxd verification code is ${code}`,
    "",
    `Enter it to confirm your email. It expires in ${expiry}; don’t share it with anyone.`,
    "",
    "Didn’t sign up? Ignore this email and nothing happens.",
    "",
    `@${host} #${code}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#eef0f5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your distroboxd verification code is ${code}. It expires in ${expiry}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f5;">
<tr><td style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;font-family:${fontStack};color:#16171f;">
<tr><td style="background:#ffffff;border-radius:16px;overflow:hidden;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td height="6" style="background:#ff8000;font-size:0;line-height:0;">&nbsp;</td>
<td height="6" style="background:#00e054;font-size:0;line-height:0;">&nbsp;</td>
<td height="6" style="background:#40bcf4;font-size:0;line-height:0;">&nbsp;</td>
</tr></table>
<div style="padding:36px 32px 40px;text-align:center;">
<img src="${origin}/email/logo.png" width="56" height="56" alt="distroboxd" style="display:block;margin:0 auto 20px;border:0;">
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.5px;color:#16171f;">Confirm your email</h1>
<p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:#4a4c5e;">Here’s your distroboxd verification code:</p>
<div style="background:#f5f2ff;border:1px solid #ddd2ff;border-radius:12px;padding:20px 16px;font-family:${monoStack};font-size:38px;line-height:1;font-weight:700;letter-spacing:10px;color:#4b2fb0;">${code}</div>
<p style="margin:22px 0 0;font-size:14px;line-height:1.6;color:#6b6d80;">Expires in ${expiry}. Don’t share it with anyone.</p>
</div>
</td></tr>
<tr><td style="padding:24px 16px 0;text-align:center;font-size:13px;line-height:1.6;color:#8a8c9e;">
Didn’t sign up? Ignore this email and nothing happens.<br>
<a href="${origin}" style="color:#4a4c5e;font-weight:700;letter-spacing:-0.3px;text-decoration:none;">distroboxd</a> · Your Linux distro diary
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
