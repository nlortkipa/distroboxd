// Checks a PR description against the pull request template's rules.

export const NO_UI_CHANGE_CHECKBOX =
  "This PR does not change anything visible in the UI";

/** Files whose changes can alter what users see. Tests and API routes don't. */
export function isUiFile(path) {
  if (/\.test\.[jt]sx?$/.test(path)) return false;
  return (
    /^src\/.*\.(tsx|jsx|css)$/.test(path) ||
    /^public\/.+\.(svg|png|jpe?g|gif|webp|ico)$/.test(path)
  );
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, "");
}

export function hasScreenshot(body) {
  const text = stripHtmlComments(body ?? "");
  return (
    /!\[[^\]]*\]\([^)\s]+[^)]*\)/.test(text) ||
    /<(img|video)\s[^>]*src=/i.test(text) ||
    /https:\/\/github\.com\/user-attachments\/assets\/\S+/.test(text)
  );
}

export function hasNoUiChangeTicked(body) {
  const text = stripHtmlComments(body ?? "");
  return text
    .split("\n")
    .some(
      (line) =>
        /^\s*[-*]\s*\[[xX]\]/.test(line) &&
        line.includes(NO_UI_CHANGE_CHECKBOX),
    );
}

/** Returns a list of problems; empty means the description passes. */
export function checkPrBody(body, changedFiles) {
  const uiFiles = changedFiles.filter(isUiFile);
  if (uiFiles.length === 0) return [];
  if (hasScreenshot(body) || hasNoUiChangeTicked(body)) return [];
  return [
    `This PR changes UI files (${uiFiles.slice(0, 5).join(", ")}${uiFiles.length > 5 ? ", …" : ""}) ` +
      "but the description has no screenshots. Add before/after screenshots under " +
      `"Screenshots", or tick "${NO_UI_CHANGE_CHECKBOX}" if nothing visible changed.`,
  ];
}
