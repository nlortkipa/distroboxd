# Email

The app sends three emails: a 6-digit code to verify a new account, a 6-digit code to reset a password, and a heads-up when someone tries to sign up with an email that already has an account. Code is in [`src/lib/email/`](../src/lib/email).

## Development

Emails are printed to the `pnpm dev` terminal instead of being sent:

```
┌─ Email (console transport, not sent) ─────────────
│ To:      you@example.com
│ Subject: 482913 is your distroboxd verification code
...
```

Set `EMAIL_TRANSPORT=console` to force this even when SMTP is configured, or set the SMTP variables in `.env.local` to send real email.

## Production

Email goes out over SMTP, so any provider works by changing environment variables, with no code changes:

| Provider | Cost (free tiers change; check before relying on them) | Sends from | Notes |
| --- | --- | --- | --- |
| **Gmail** (current choice) | Free, a few hundred emails a day | `you@gmail.com` | No domain needed. Create an [app password](https://myaccount.google.com/apppasswords) (needs 2-Step Verification). `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`. |
| [Brevo](https://www.brevo.com) | Free, 300 a day | Your domain | `smtp-relay.brevo.com`, port 587. |
| [Resend](https://resend.com) | Free, 3,000 a month (100 a day) | Your domain | `smtp.resend.com`, port 465, user `resend`, password is the API key. Also on the Vercel Marketplace. |
| [Amazon SES](https://aws.amazon.com/ses/) | $0.10 per 1,000 | Your domain | Cheapest at volume; new accounts start in a sandbox. |

All of them deliver to any address (Gmail, Outlook, custom domains). The difference is the sender: Gmail sends from a Gmail address and needs no domain; the others need a domain you own with SPF and DKIM records, which makes mail less likely to land in spam. Switch when distroboxd has its own domain.

Variables (set in Vercel → Settings → Environment Variables, Production):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=you@gmail.com
SMTP_PASSWORD=<16-letter app password, no spaces>
EMAIL_FROM="distroboxd <you@gmail.com>"
```

Without `SMTP_HOST` in production, sending fails and the error shows in the Vercel function logs, so sign-ups can't be verified until it's set.
