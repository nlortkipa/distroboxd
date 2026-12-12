import { readFileSync } from "node:fs";

const LABELS_FILE = new URL("../../labels.json", import.meta.url);

/** The label set the repo should have, from .github/labels.json. */
export function loadLabelConfig() {
  return JSON.parse(readFileSync(LABELS_FILE, "utf8"));
}

/** Labels the AI labeler may apply. Triage and size labels stay human or rule based. */
export function aiEligibleLabels(config, repoLabelNames) {
  const existing = new Set(repoLabelNames);
  return config.filter(
    (label) => label.ai !== false && existing.has(label.name),
  );
}

// Lockfiles and generated files say little about review effort.
const IGNORED_FILES = [
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)package-lock\.json$/,
  /(^|\/)yarn\.lock$/,
  /(^|\/)next-env\.d\.ts$/,
  /\.snap$/,
];

export function isIgnoredFile(path) {
  return IGNORED_FILES.some((pattern) => pattern.test(path));
}

export const SIZE_LABELS = ["size/XS", "size/S", "size/M", "size/L", "size/XL"];

const SIZE_THRESHOLDS = [
  { max: 9, label: "size/XS" },
  { max: 99, label: "size/S" },
  { max: 499, label: "size/M" },
  { max: 999, label: "size/L" },
];

/** Lines changed (additions + deletions), ignoring lockfiles and generated files. */
export function countChangedLines(files) {
  return files
    .filter((file) => !isIgnoredFile(file.filename))
    .reduce((total, file) => total + file.additions + file.deletions, 0);
}

export function sizeLabelFor(changedLines) {
  return (
    SIZE_THRESHOLDS.find((threshold) => changedLines <= threshold.max)?.label ??
    "size/XL"
  );
}
