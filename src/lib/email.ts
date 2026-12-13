import { emailLogoPng } from "@/lib/email-logo";
import {
  logoContentId,
  siteOrigin,
  verificationEmail,
} from "@/lib/verification-email";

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

  const { subject, text, html } = verificationEmail(code);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || defaultSender,
      to: [to],
      subject,
      text,
      html,
      attachments: [
        {
          content: emailLogoPng,
          filename: "distroboxd.png",
          content_type: "image/png",
          content_id: logoContentId,
        },
      ],
      // Proposed standard for machine-readable codes (draft-goto-otp-token).
      // No client reads it yet; it costs nothing to send.
      headers: { "OTP-Token": `"${code}"; origin="${siteOrigin()}"` },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(
      `Resend responded ${response.status}: ${await response.text()}`,
    );
  }
}
