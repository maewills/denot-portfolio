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
 * numeral to each line, and the list read one line at a time
 * (use-reading-pace.ts; globals.css, "What Denot builds"). Each line is its name, at the builds list's size, with its own
 * words small under it, so a name's words always stay with it (the owner's
 * ask, 15 December 2026, over one place under the list that showed only the
 * line being read). The line being read takes its ink, words and all
 * (site-pages.css, "Other services"). Centred on the Services page, each
 * numeral sits over its name and the margin line is left out (site-pages.css,
 * ".sv-centred"). A line of one sentence has no name:
 * its words are its label.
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
    </div>
  );
}
