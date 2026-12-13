"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type ReactNode } from "react";

import styles from "./CaseStudy.module.css";

/** How long after going Back a further close is the same one (a double click is within it). */
export const CLOSING_MS = 600;

type CaseStudyOverlayProps = {
  /** The study's name, shown in the bar pinned to the top. */
  name: string;
  /** The id of the heading that names this dialog. */
  titleId: string;
  /** The words on the button that closes the panel (the `study.back` slot). */
  backLabel: string;
  children: ReactNode;
};

/**
 * A case study opened from the book: a panel from the right on wide screens,
 * the whole screen on a phone. It sits at the study's own address, so the
 * browser's Back closes it and leaves the book where it was.
 *
 * A native modal dialog keeps focus inside, closes on Escape, and makes the
 * page behind inert. It closes by going Back, which takes it out of the page
 * before it is closed, and a dialog taken out of the page gives the focus
 * back to nobody: so the panel hands it back itself, to whatever had it when
 * the panel opened (the book's Read link), and a keyboard or screen reader
 * goes on from where it was (WCAG 2.4.3).
 *
 * It goes Back once for each closing: a double click on its button, Escape
 * pressed as the button is clicked, or a held Escape would otherwise go Back
 * twice and leave the page under the panel as well. Should it still be open a
 * moment later, it can be closed again. A dialog the browser closes without
 * asking (a close request it does not let the page refuse) goes Back too, so
 * the address never keeps a panel nobody can see.
 */
export function CaseStudyOverlay({ name, titleId, backLabel, children }: CaseStudyOverlayProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(0);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = window.setTimeout(() => {
      closing.current = 0;
    }, CLOSING_MS);
    router.back();
  }, [router]);
  useEffect(() => () => window.clearTimeout(closing.current), []);

  useEffect(() => {
    const el = dialog.current;
    // what opened the panel: none when the study was opened at its address
    const was = document.activeElement;
    const opener = was instanceof HTMLElement && was !== document.body && !el?.contains(was) ? was : null;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
      // unless the reader has gone on to another page, or the focus has a place already
      const lost = !document.activeElement || document.activeElement === document.body;
      if (opener?.isConnected && lost) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      // Lenis smooths the page's wheel scrolling; the panel scrolls natively.
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onClose={(event) => {
        // closed by the browser, not by going Back (which takes it out of the page first)
        if (!event.currentTarget.open) close();
      }}
    >
      <div className={styles.panel} data-case-study-panel>
        <div className={styles.bar}>
          <button type="button" className={styles.back} onClick={close}>
            <span aria-hidden="true">&larr;</span>
            {backLabel}
          </button>
          <span className={styles.barName} aria-hidden="true">
            {name}
          </span>
        </div>
        {children}
      </div>
    </dialog>
  );
}
