import { codeLifetimeMinutes } from "@/lib/auth/limits";

/**
 * The public origin that email links point at. Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL (without a scheme) to the production domain.
 */
export function siteOrigin() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : "https://distroboxd.vercel.app";
}

const fontStack = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const monoStack = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace";

/** The inline attachment the HTML's logo points at, as cid:<id>. */
export const logoContentId = "distroboxd-logo";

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
 * on. The logo is a PNG attached to the email itself (Gmail doesn't render
 * SVG), so it shows wherever the email was sent from.
 */
export function verificationEmail(code: string) {
  const origin = siteOrigin();
  const host = new URL(origin).host;
  const expiry = `${codeLifetimeMinutes} minutes`;

  const subject = `${code} is your distroboxd verification code`;

  const text = [
    `Your distroboxd verification code is ${code}`,
    "",
    `Enter it to confirm your email. It expires in ${expiry}. If you didn’t create a distroboxd account, ignore this email.`,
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
<body style="margin:0;padding:0;background:#f4f4f8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your distroboxd verification code is ${code}. It expires in ${expiry}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f8;">
<tr><td style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;border-collapse:separate;font-family:${fontStack};color:#16171f;">
<tr><td style="background:#090a12;border-radius:16px 16px 0 0;padding:26px 32px;">
<a href="${origin}" style="text-decoration:none;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle;"><img src="cid:${logoContentId}" width="76" height="28" alt="" style="display:block;border:0;"></td>
<td style="vertical-align:middle;padding-left:10px;font-size:23px;line-height:28px;font-weight:800;letter-spacing:-1px;color:#ffffff;">distroboxd</td>
</tr></table></a>
</td></tr>
<tr><td style="background:#ffffff;padding:36px 32px;">
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.5px;color:#16171f;">Your verification code</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#4a4c5e;">Enter this code to confirm your email and start logging distros.</p>
<div style="background:#090a12;border-radius:12px;padding:20px 16px 20px 26px;text-align:center;font-family:${monoStack};font-size:38px;line-height:1;font-weight:700;letter-spacing:10px;color:#ffffff;">${code}</div>
<p style="margin:22px 0 0;font-size:14px;line-height:1.6;color:#6b6d80;">It expires in ${expiry}. If you didn’t create a distroboxd account, ignore this email.</p>
</td></tr>
<tr><td style="background:#ffffff;border-top:1px solid #ececf2;border-radius:0 0 16px 16px;padding:18px 32px;font-size:13px;line-height:1.6;color:#8a8c9e;">distroboxd · Your Linux distro diary</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
