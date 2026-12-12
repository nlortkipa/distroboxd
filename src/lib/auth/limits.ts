const minute = 60_000;

export const codeLifetimeMinutes = 10;
export const codeLifetimeMs = codeLifetimeMinutes * minute;
/** Wrong guesses allowed per code before a new one must be requested. */
export const maxCodeAttempts = 5;
/** Codes per email address: one a minute, five an hour. */
export const codeCooldownMs = minute;
export const maxCodesPerHour = 5;
/** Login attempts per username or email in 15 minutes. */
export const maxLoginAttempts = 10;
export const loginWindowMs = 15 * minute;
/** An unverified account stops holding its username after a day. */
export const pendingAccountLifetimeMs = 24 * 60 * minute;
export const sessionLifetimeMs = 30 * 24 * 60 * minute;
