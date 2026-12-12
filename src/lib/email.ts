import { codeLifetimeMinutes } from "@/lib/auth/limits";

const defaultSender = "distroboxd <onboarding@resend.dev>";

/**
 * Sends the 6-digit verification code with Resend (https://resend.com), whose
 * free plan needs no domain: its onboarding@resend.dev sender delivers to the
 * address that owns the API key. Without RESEND_API_KEY, outside Vercel, the
 * code is printed to the server console instead.
 */
export async function sendVerificationEmail(to: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.VERCEL) throw new Error("RESEND_API_KEY is not set.");
    console.info(`\n[email] Verification code for ${to}: ${code}\n`);
    return;
  }

  const text = `Your distroboxd verification code is ${code}.\n\nIt expires in ${codeLifetimeMinutes} minutes. If you didn’t create a distroboxd account, ignore this email.`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || defaultSender,
      to: [to],
      subject: `${code} is your distroboxd code`,
      text,
      html: `<p>Your distroboxd verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in ${codeLifetimeMinutes} minutes. If you didn’t create a distroboxd account, ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(
      `Resend responded ${response.status}: ${await response.text()}`,
    );
  }
}
