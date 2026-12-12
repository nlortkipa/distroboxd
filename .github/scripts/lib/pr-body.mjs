// Checks a PR description against the pull request template's rules.

/** Writing this phrase on its own line opts a UI-file change out of screenshots. */
export const NO_UI_CHANGE = "No visible UI change";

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

/** `![alt][ref]` or `![ref]` with a matching `[ref]: url` definition. */
function hasReferenceImage(text) {
  const definitions = new Set(
    [...text.matchAll(/^ {0,3}\[([^\]]+)\]:\s*\S+/gm)].map((match) =>
      match[1].trim().toLowerCase(),
    ),
  );
  return [...text.matchAll(/!\[([^\]]*)\](?:\[([^\]]*)\])?(?!\()/g)].some(
    (match) => definitions.has((match[2] || match[1]).trim().toLowerCase()),
  );
}

export function hasScreenshot(body) {
  const text = stripHtmlComments(body ?? "");
  return (
    /!\[[^\]]*\]\([^)\s]+[^)]*\)/.test(text) ||
    hasReferenceImage(text) ||
    /<(img|video)\s[^>]*src=/i.test(text) ||
    /https:\/\/github\.com\/user-attachments\/assets\/\S+/.test(text)
  );
}

export function hasNoUiChangeNote(body) {
  const text = stripHtmlComments(body ?? "");
  const phrase = NO_UI_CHANGE.toLowerCase();
  return text
    .split("\n")
    .some((line) => line.trim().replace(/\.$/, "").toLowerCase() === phrase);
}

/** Returns a list of problems; empty means the description passes. */
export function checkPrBody(body, changedFiles) {
  const uiFiles = changedFiles.filter(isUiFile);
  if (uiFiles.length === 0) return [];
  if (hasScreenshot(body) || hasNoUiChangeNote(body)) return [];
  return [
    `This PR changes UI files (${uiFiles.slice(0, 5).join(", ")}${uiFiles.length > 5 ? ", …" : ""}) ` +
      "but the description has no screenshots. Add before/after screenshots under " +
      `"Screenshots", or write "${NO_UI_CHANGE}" there on its own line if nothing visible changed.`,
  ];
}
