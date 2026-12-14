"use client";

import { useRef, type CSSProperties } from "react";

import { Lines } from "@/components/Paragraphs";
import { useReadingPace } from "@/lib/motion/use-reading-pace";
import { useSeen } from "@/lib/motion/use-seen";
import { runIn } from "@/lib/site/services";

/** A line's name as the home list sets its words: no full stop after it. */
export function bareName(name: string): string {
  return name.replace(/\.$/u, "");
}

/**
 * Other services, drawn as the home page's "Denot builds" list: an italic
 * numeral before each line, a margin line with a thread down it, and the
 * list read one line at a time (use-reading-pace.ts; globals.css, "What Denot
 * builds"). Each line is only its name, one line, at the builds list's size;
 * the rest of it is folded away under the list, where the line being read
 * shows its words (site-pages.css, "Other services"). A screen reader reads
 * every line's words with its name. Until the list is read line by line
 * (no script, reduced motion) each line's words sit small under its name.
 * A line of one sentence has no name: its words are its label.
 */
export function ReadingList({ items }: { items: readonly string[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useSeen(ref);
  useReadingPace(ref);
  const lines = items.map((item) => runIn(item));
  return (
    <div className="sv-reading-wrap">
      <ul ref={ref} className="builds sv-reading">
        {lines.map(({ name, text }, i) => (
          <li key={i} className="builds-item sv-reading-item" style={{ "--i": i } as CSSProperties}>
            <span className="sv-reading-body">
              {name ? (
                <>
                  <span className="builds-words sv-item-name">
                    {bareName(name)}
                    <span className="sv-stop">{name.endsWith(".") ? "." : ""}</span>
                  </span>
                  <span className="sv-item-text">
                    {" "}
                    <Lines text={text} />
                  </span>
                </>
              ) : (
                // a line of one sentence has no name: its words are its label, and there is nothing to fold
                <span className="builds-words sv-item-name">{text}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {/* what is seen of the line being read: the same words as the list's, so hidden from a screen reader */}
      <div className="sv-reading-captions" aria-hidden="true">
        {lines.map(({ name, text }, i) => (
          <p key={i} className="sv-reading-caption">
            {name ? <Lines text={text} /> : null}
          </p>
        ))}
      </div>
    </div>
  );
}
