"use client";

import type { ReactNode, RefObject } from "react";
import { CloseIcon } from "./icons";

/**
 * A modal over a blurred page: a native <dialog> opened with showModal(), so
 * focus stays inside, the page behind is inert, Escape closes it and focus
 * returns to the button that opened it.
 *
 * `locked` (a request in flight) keeps it open: Escape, the close button and
 * clicks on the backdrop do nothing until the request finishes.
 */
export function Dialog({
  ref,
  title,
  titleId,
  locked = false,
  onClose,
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  title: ReactNode;
  titleId: string;
  locked?: boolean;
  /** After it closes, however it was closed. */
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (locked) event.preventDefault();
      }}
      onClose={onClose}
      // The dialog element itself only receives clicks on its backdrop; the
      // panel inside covers the rest.
      onClick={(event) => {
        if (event.target === event.currentTarget && !locked) event.currentTarget.close();
      }}
      className="modal m-auto max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[28rem] overflow-y-auto rounded-2xl border border-line-strong bg-panel p-0 text-fg shadow-[0_32px_80px_-24px_rgb(0_0_0/0.9)] backdrop:bg-ink/60 backdrop:backdrop-blur-md"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id={titleId} className="pt-1.5 text-xl leading-snug font-semibold text-balance">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            disabled={locked}
            aria-label="Close"
            className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-xl text-muted transition-colors hover:bg-raised hover:text-fg disabled:opacity-50"
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
