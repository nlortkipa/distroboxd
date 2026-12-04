export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

// Deliberately loose: one @, something on each side, a dot in the domain.
// Real verification happens by sending an email.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_RE = /^[a-z0-9_]+$/;

export function readString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function validateEmail(email: string): string | undefined {
  if (!email) return "Enter your email address.";
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return "Enter an email address like name@example.com.";
  }
}

export function validateUsername(username: string): string | undefined {
  if (!username) return "Choose a username.";
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    return `Use ${USERNAME_MIN} to ${USERNAME_MAX} characters.`;
  }
  if (!USERNAME_RE.test(username)) {
    return "Use only lowercase letters, numbers and underscores.";
  }
}

export function validateNewPassword(password: string): string | undefined {
  if (!password) return "Choose a password.";
  if (password.length < PASSWORD_MIN) {
    return `Use at least ${PASSWORD_MIN} characters.`;
  }
  if (password.length > PASSWORD_MAX) {
    return `Use at most ${PASSWORD_MAX} characters.`;
  }
}

export function validateCode(code: string): string | undefined {
  if (!code) return "Enter the code from the email.";
  if (!/^\d{6}$/.test(code)) return "The code is the 6 digits from the email.";
}

