"use client";

import { useRef, type CSSProperties } from "react";

import { Lines } from "@/components/Paragraphs";
import { useReadingPace } from "@/lib/motion/use-reading-pace";
import { useSeen } from "@/lib/motion/use-seen";
import { runIn } from "@/lib/site/services";

/**
 * Other services, drawn as the home page's "Denot builds" list: an italic
 * numeral before each line, a margin line with a thread down it, and the
 * list read one line at a time (use-reading-pace.ts; globals.css, "What Denot
 * builds"). Each line's name is the builds list's words, and the rest of it
 * sits under them.
 */
export function ReadingList({ items }: { items: readonly string[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useSeen(ref);
  useReadingPace(ref);
  return (
    <ul ref={ref} className="builds sv-reading">
      {items.map((item, i) => {
        const { name, text } = runIn(item);
        return (
          <li key={i} className="builds-item sv-reading-item" style={{ "--i": i } as CSSProperties}>
            <span className="sv-reading-body">
              {name ? <span className="builds-words sv-item-name">{name}</span> : null}
              <span className="sv-item-text">
                <Lines text={text} />
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
