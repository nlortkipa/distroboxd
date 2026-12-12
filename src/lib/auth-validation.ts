export type AuthField = "username" | "email" | "identifier" | "password";

export const usernameHint = "3–24 letters, numbers, underscores or hyphens";
export const minimumPasswordLength = 8;
export const maximumPasswordLength = 256;

function usernameError(value: string) {
  if (!value) return "Enter a username.";
  if (!/^[a-zA-Z0-9_-]{3,24}$/.test(value)) {
    return `Use ${usernameHint}.`;
  }
}

function emailError(value: string) {
  if (!value) return "Enter your email address.";
  const [local, domain, extra] = value.split("@");
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  if (
    value.length > 254 ||
    extra !== undefined ||
    !domain ||
    local.length > 64 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !domain.includes(".") ||
    !domain.split(".").every((part) => label.test(part))
  ) {
    return "Enter a valid email address, like you@example.com.";
  }
}

export function validateAuthField(field: AuthField, value: string) {
  const trimmed = value.trim();
  switch (field) {
    case "username":
      return usernameError(trimmed);
    case "email":
      return emailError(trimmed);
    case "identifier":
      if (!trimmed) return "Enter your username or email.";
      return trimmed.includes("@")
        ? emailError(trimmed)
        : usernameError(trimmed);
    case "password":
      if (!trimmed) return "Enter your password.";
      // Count Unicode code points without removing spaces from a passphrase.
      const length = Array.from(value).length;
      if (length < minimumPasswordLength) {
        return `Use at least ${minimumPasswordLength} characters.`;
      }
      if (length > maximumPasswordLength) {
        return `Use at most ${maximumPasswordLength} characters.`;
      }
  }
}
