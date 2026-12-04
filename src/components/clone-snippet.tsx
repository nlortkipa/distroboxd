"use client";

import { useEffect, useState } from "react";
import { REPO_URL } from "@/lib/site";
import { CheckIcon, CopyIcon } from "./icons";

const CLONE = `git clone ${REPO_URL}`;

export function CloneSnippet() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(CLONE);
      setCopied(true);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); the text
      // is still selectable, so there's nothing else to do.
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel font-mono text-[0.78rem] leading-relaxed shadow-2xl shadow-black/50 sm:text-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <span className="text-muted">~/src</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 font-sans text-xs font-medium text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          {copied ? <CheckIcon className="text-leaf" /> : <CopyIcon />}
          <span aria-live="polite">{copied ? "Copied" : "Copy clone command"}</span>
        </button>
      </div>
      <pre className="px-4 py-4 whitespace-pre-wrap [overflow-wrap:anywhere] sm:px-5">
        <code>
          <Line>{CLONE}</Line>
          <Line>cd distroboxd</Line>
          <Line>pnpm install &amp;&amp; pnpm dev</Line>
          <span className="block text-muted">
            {"  "}ready on <span className="text-tide">http://localhost:3000</span>
          </span>
        </code>
      </pre>
    </div>
  );
}

function Line({ children }: { children: React.ReactNode }) {
  return (
    <span className="block">
      <span className="select-none text-leaf">$ </span>
      {children}
    </span>
  );
}
