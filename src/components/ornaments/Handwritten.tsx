"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/** How fast the pencil moves: the gap between letters, the time one takes to
 *  appear, and the pause at a space. */
const LETTER_MS = 85;
const STROKE_MS = 150;
const SPACE_MS = 120;

/** When each letter starts, how long its stroke takes, and when the last
 *  one is done. `pace` slows the hand: 1 is its usual speed, 2 half as fast. */
export function writingTimes(text: string, pace = 1): { starts: number[]; stroke: number; total: number } {
  const letterMs = LETTER_MS * pace;
  const stroke = STROKE_MS * pace;
  let at = 0;
  const starts = [...text].map((letter) => {
    const start = at;
    at += letter === " " ? SPACE_MS * pace : letterMs;
    return start;
  });
  return { starts, stroke, total: text ? at - letterMs + stroke : 0 };
}

/** The words the pencil writes, each a run of letters with the moment each
 *  starts. Spaces part the words and are not drawn; a run of them is one. */
export function writtenWords(text: string, starts: readonly number[]): { letter: string; at: number }[][] {
  const words: { letter: string; at: number }[][] = [[]];
  [...text].forEach((letter, i) => {
    if (letter !== " ") words[words.length - 1].push({ letter, at: starts[i] });
    else if (words[words.length - 1].length) words.push([]);
  });
  return words.filter((word) => word.length);
}

/**
 * Pencil that writes itself: each letter is uncovered left to right in turn
 * when the words scroll into view, once, and any pencil line under them is
 * drawn after the last letter (globals.css, ".handwritten"). Every pencilled
 * word on the site is written this way, in the handwriting face or in
 * pencilled capitals (.pencil-caps), and in the one pencil colour.
 *
 * The words are in the page once, as text, for a screen reader, a search
 * engine and a copy: a reader hears "2021 to 2026", never "2, 0, 2, 1".
 * What the eye sees is drawn beside them, letter by letter, from data
 * attributes (each letter's box has to be uncovered on its own), and kept
 * from the reader; each word stays whole on its line.
 *
 * The words are Site Copy, so this works on whatever they say. Until the
 * component has mounted, with scripting off, with motion reduced, or on
 * paper, the words are simply there. `delay` holds the pencil back
 * (milliseconds), for handwriting that follows something else; `pace` slows
 * it, for a short mark that would otherwise be written before it is noticed.
 *
 * `after` keeps the pencil from starting before that many milliseconds
 * since the page began loading, for words that fade in with the page's own
 * entrance: seen at once, they wait for it; scrolled to later, they are
 * written straight away.
 *
 * `play` hands the pencil to its holder, for words that are hidden until
 * asked for (the glow bulb's note, folded into the bulb until a pointer
 * rests on it): they wait covered, are written each time `play` turns true,
 * and are written again when they change while open. Words that close stay
 * written until they open again, so they fold away whole.
 */
export function Handwritten({
  text,
  className = "",
  delay = 0,
  pace = 1,
  style,
  play,
  after = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
  pace?: number;
  style?: CSSProperties;
  play?: boolean;
  after?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"plain" | "waiting" | "written">("plain");
  const [wait, setWait] = useState(delay);
  const held = play !== undefined;

  // Held: covered until asked for, then written, afresh each time it opens or its words change
  useEffect(() => {
    if (!held || prefersReducedMotion()) return;
    let frame = 0;
    if (!play) {
      // closed: covered for next time, unless it is already written and folding away
      frame = requestAnimationFrame(() => setState((now) => (now === "written" ? now : "waiting")));
      return () => cancelAnimationFrame(frame);
    }
    // opened: covered, then written from a frame later, so every letter is written afresh
    frame = requestAnimationFrame(() => {
      setState("waiting");
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setState("written"));
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [held, play, text]);

  // Free: written once, as it scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (held || !el || prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    // cover the letters on the next frame, once the page has been drawn with them
    const cover = requestAnimationFrame(() => setState("waiting"));
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setWait(Math.max(delay, Math.round(after - performance.now())));
        // a frame after the cover, so the letters have somewhere to be written from
        requestAnimationFrame(() => requestAnimationFrame(() => setState("written")));
        seen.disconnect();
      },
      { threshold: 0.5 },
    );
    seen.observe(el);
    return () => {
      cancelAnimationFrame(cover);
      seen.disconnect();
    };
  }, [held, delay, after]);

  const { starts, stroke, total } = writingTimes(text, pace);
  return (
    <span
      ref={ref}
      className={`handwritten ${className}`.trim()}
      data-write={state}
      style={{ ...style, "--hw-wait": `${held ? delay : wait}ms`, "--hw-total": `${total}ms`, "--hw-stroke": `${stroke}ms` } as CSSProperties}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {writtenWords(text, starts).map((word, w) => (
          <Fragment key={w}>
            {w ? <wbr /> : null}
            <span className="hw-word">
              {word.map(({ letter, at }, i) => (
                <span key={i} className="hw-letter" data-letter={letter} style={{ "--hw-at": `${at}ms` } as CSSProperties} />
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}
