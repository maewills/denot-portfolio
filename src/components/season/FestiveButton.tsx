"use client";

import { useEffect, useId, useRef, useState, type Ref } from "react";
import { makeT, type Words } from "@/lib/copy/words";
import { setFestive, useFestive, useSeason } from "@/lib/season/store";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";
import { scrollPageTo } from "@/lib/motion/page-hold";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { LANDSCAPE, inView, landingTop, landscapeToVisit, type Span } from "@/lib/season/landscape-view";

/** How long the pencil waits as the note opens: until its slip of paper has
 *  mostly unfolded (seasons.css, .festive-tip's clip-path, 0.35s). */
export const TIP_WAIT_MS = 180;

/**
 * The lightbulb, drawn as the season picker's glyphs are (src/lib/season/
 * glyphs.tsx): on a 24-unit square, stroked 1.5 in the colour round it,
 * round ends, and solid as the maple leaf is. Its glass (filled), its screw
 * base, a looped filament drawn through the glass in the paper's colour,
 * and four short rays that show only while it is lit (seasons.css).
 */
export const BULB_GLYPH = (
  <>
    <path className="festive-rays" d="M12 1.6v1.6M4.7 4.6l1.1 1.1M19.3 4.6l-1.1 1.1M2.4 10.2h1.5M20.1 10.2h1.5" />
    <path className="festive-glass" d="M9.2 17.2c0-2.3-3.4-3.9-3.4-7.6a6.2 6.2 0 0 1 12.4 0c0 3.7-3.4 5.3-3.4 7.6Z" />
    <path className="festive-filament" d="M10.4 17.2v-3.6l.8-1.6.8 1.2.8-1.2.8 1.6v3.6" />
    <path d="M9.4 19.4h5.2M10.2 21.6h3.6" />
  </>
);

/** The bulb's outline alone, glass and base, with no rays or filament: what
 *  its breathing light is drawn from (`.festive-halo`, seasons.css). */
const BULB_OUTLINE = (
  <>
    <path d="M9.2 17.2c0-2.3-3.4-3.9-3.4-7.6a6.2 6.2 0 0 1 12.4 0c0 3.7-3.4 5.3-3.4 7.6Z" />
    <path d="M9.4 19.4h5.2M10.2 21.6h3.6" />
  </>
);

/** The window's spans of the page's landscapes, in the page's order. */
function landscapeSpans(): { el: HTMLElement; span: Span }[] {
  return [...document.querySelectorAll<HTMLElement>(LANDSCAPE)].map((el) => {
    const rect = el.getBoundingClientRect();
    return { el, span: { top: rect.top, bottom: rect.bottom } };
  });
}

/** The sparkles thrown off when the light goes on: where each lands (px from
 *  the middle of the glass), how it turns, its colour. Up and to the left,
 *  away from the corner of the screen. */
const SPARKS = [
  { x: -34, y: -22, turn: 90, ink: "var(--spark-gold)" },
  { x: -18, y: -38, turn: -45, ink: "var(--season-accent)" },
  { x: -2, y: -44, turn: 135, ink: "var(--spark-light)" },
  { x: -42, y: -4, turn: -90, ink: "var(--spark-gold)" },
  { x: 14, y: -38, turn: 45, ink: "var(--spark-light)" },
  { x: -36, y: 14, turn: -135, ink: "var(--season-accent)" },
  { x: -12, y: -28, turn: 180, ink: "var(--spark-gold)" },
  { x: -28, y: -44, turn: -180, ink: "var(--spark-light)" },
] as const;

/** How long the note stays open on a phone once a landscape comes into view. */
export const TELLING_MS = 3500;

/** Whether the visitor has scrolled past it: its bottom edge is above the top of the screen. */
export function scrolledPast(el: Element): boolean {
  return el.getBoundingClientRect().bottom <= 0;
}

/**
 * The glow (Festive), as an easter egg: a lightbulb, small, in the bottom
 * right-hand corner, where a chat helper usually sits, drawn as the season
 * picker's glyphs are: a bare glyph, nothing round it. It is a switch named
 * "Glow"; a note saying what pressing it does ("Add glow", "No glow")
 * opens out of it on a slip of paper when a pointer rests on it, the
 * keyboard reaches it, or, on a phone, a landscape comes into view (the
 * owner's choice, 14 December 2026, over a note always beside it), and a
 * screen reader hears what the season brings out (in autumn, "Eyes,
 * jack-o'-lanterns, and a bat"). Off, the bulb is quiet. On, it flickers
 * alight, glows warm with the season's colour round it, and throws off a
 * few sparkles.
 *
 * The glow is drawn in the page's landscapes (the hero and the "How we
 * work" band, marked `data-landscape`). Turned on away from both, it takes
 * the visitor to the nearer one, so they see what it did. While one is in
 * view the bulb breathes: lit and glowing when the glow is on, a soft warm
 * light round it when it is off, to say there is glow to add. With reduced
 * motion it holds still, and the page jumps rather than glides.
 *
 * The breath is drawn once and only faded in and out: its light is a layer
 * of its own behind the bulb (`.festive-halo`), and only its opacity moves, which a phone's
 * graphics chip does by itself, with no repaint. Until 14 December 2026 the
 * breath moved the bulb's drop-shadows, which redrew it every frame and
 * made the home page stutter on a phone.
 *
 * Where a page marks a part of itself `data-festive-nudge` (the home page's
 * storybook), the bulb pulses twice once the visitor has scrolled past
 * that part: once a page, only while the glow is off, and never with
 * reduced motion.
 *
 * It comes in with the nav's season picker (Nav.tsx, which holds `ref`):
 * unseen from the first paint until then (globals.css, "Entrances").
 */
export function FestiveButton({ words, ref }: { words: Words; ref?: Ref<HTMLButtonElement> }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  const about = useId();
  // A new burst each time it goes on, so the sparkles fly again.
  const [bursts, setBursts] = useState(0);
  const [nudging, setNudging] = useState(false);
  // Whether one of the page's landscapes is in view (landscape-view.ts)
  const [onLandscape, setOnLandscape] = useState(false);
  // On a phone, which has no pointer to rest on it: its note, opened for a while as a landscape comes into view
  const [telling, setTelling] = useState(false);
  // A mouse resting on it, or the keyboard's focus on it: its note opens, and is written in pencil each time
  const [resting, setResting] = useState(false);
  const [focused, setFocused] = useState(false);
  // What the scroll watcher reads: whether Festive is on now
  const on = useRef(festive);
  useEffect(() => {
    on.current = festive;
  }, [festive]);

  useEffect(() => {
    const mark = document.querySelector("[data-festive-nudge]");
    if (!mark || prefersReducedMotion()) return;
    let frame = 0;
    const stop = () => {
      window.removeEventListener("scroll", queue);
      if (frame) cancelAnimationFrame(frame);
    };
    const look = () => {
      frame = 0;
      if (!scrolledPast(mark)) return;
      // one chance a page: past the storybook with Festive already on, it stays still
      stop();
      if (!on.current) setNudging(true);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    window.addEventListener("scroll", queue, { passive: true });
    return stop;
  }, []);

  // Watches whether a landscape is in view, as the page scrolls or the window changes.
  useEffect(() => {
    if (!document.querySelector(LANDSCAPE)) return;
    let frame = 0;
    let seen = false;
    let fold = 0;
    const look = () => {
      frame = 0;
      const now = landscapeSpans().some(({ span }) => inView(span, window.innerHeight));
      setOnLandscape(now);
      // A landscape comes into view on a screen with no hover: the note opens out of the bulb, then folds back.
      if (now && !seen && window.matchMedia("(hover: none)").matches) {
        setTelling(true);
        window.clearTimeout(fold);
        fold = window.setTimeout(() => setTelling(false), TELLING_MS);
      }
      seen = now;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(fold);
    };
  }, []);

  /** Turned on away from the landscapes: to the nearer one, under the bar. */
  const visitLandscape = () => {
    const spans = landscapeSpans();
    const to = landscapeToVisit(spans.map(({ span }) => span), window.innerHeight);
    if (to === null) return;
    const bar = document.querySelector("nav")?.getBoundingClientRect().height ?? 0;
    scrollPageTo(landingTop(spans[to].span, window.scrollY, bar), { instant: prefersReducedMotion() });
  };

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={festive}
      aria-label={t("nav.season.glow")}
      aria-describedby={about}
      className="festive-button"
      data-festive-button=""
      data-entrance="motion"
      data-enter=""
      data-nudging={nudging ? "" : undefined}
      data-on-landscape={onLandscape ? "" : undefined}
      data-telling={telling ? "" : undefined}
      onClick={() => {
        setNudging(false);
        if (!festive) {
          setBursts((n) => n + 1);
          visitLandscape();
        }
        setFestive(!festive, "picker");
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setResting(true);
      }}
      onPointerLeave={() => setResting(false)}
      onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "festive-nudge") setNudging(false);
      }}
    >
      {/* its breathing light, behind it: a soft glow on the glyph's own lines, faded in and out */}
      <span className="festive-halo" aria-hidden="true">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {BULB_OUTLINE}
        </svg>
      </span>
      {/* its light: a glow that follows the glyph's own lines, never a round behind it */}
      <span className="festive-lamp" aria-hidden="true">
        <svg className="festive-bulb" viewBox="0 0 24 24" aria-hidden="true">
          {BULB_GLYPH}
        </svg>
      </span>
      {/* What pressing it does, opening out of the bulb to a pointer resting on it, the keyboard's focus, or a phone arriving at a landscape,
          and pencilled in as it opens, in the hand that signs the footer (M.Williams) */}
      <span className="festive-tip" aria-hidden="true">
        <Handwritten
          text={t(festive ? "nav.season.glow.remove" : "nav.season.glow.add")}
          className="hand festive-tip-hand"
          play={resting || focused || telling}
          delay={TIP_WAIT_MS}
        />
      </span>
      {/* What the season's glow brings out, for a screen reader */}
      <span id={about} className="sr-only">
        {t(`nav.season.festive.${season}`)}
      </span>
      {bursts > 0 && (
        <span key={bursts} className="festive-sparks" aria-hidden="true">
          {SPARKS.map((piece, i) => (
            <i
              key={i}
              style={{ "--x": `${piece.x}px`, "--y": `${piece.y}px`, "--turn": `${piece.turn}deg`, "--ink": piece.ink } as React.CSSProperties}
            />
          ))}
        </span>
      )}
    </button>
  );
}
