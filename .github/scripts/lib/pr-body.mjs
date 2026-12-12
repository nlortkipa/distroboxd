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

// A whole-line link reference definition: `[ref]: url` with an optional title.
const DEFINITION =
  /^ {0,3}\[([^\]]+)\]:[ \t]*(?:<[^>\s]+>|[^\s<]+)(?:[ \t]+(?:"[^"]*"|'[^']*'|\([^)]*\)))?[ \t]*$/gm;
// `![alt][ref]`, or `![alt][]` which uses the alt text as the reference.
const FULL_REFERENCE_IMAGE = /!\[([^\]]*)\]\[([^\]]*)\]/g;
// `![ref]` not followed by `[` or `(`, so it can't be part of another form.
const SHORTCUT_IMAGE = /!\[([^\]]*)\](?![[(])/g;

/** Reference-style images that have a matching definition. */
function hasReferenceImage(text) {
  const normalize = (label) => label.trim().toLowerCase();
  const definitions = new Set(
    [...text.matchAll(DEFINITION)].map((match) => normalize(match[1])),
  );
  const full = [...text.matchAll(FULL_REFERENCE_IMAGE)].map(
    (match) => match[2] || match[1],
  );
  const shortcut = [...text.matchAll(SHORTCUT_IMAGE)].map((match) => match[1]);
  return [...full, ...shortcut].some((label) =>
    definitions.has(normalize(label)),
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
