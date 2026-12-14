/**
 * Where the home page's landscapes are, as the glow's lightbulb sees them
 * (src/components/season/FestiveButton.tsx): the hero and the "How we work"
 * band, each marked `data-landscape`, the two places the glow is drawn.
 *
 * A landscape is in view once it fills `IN_VIEW` of the window's height (or
 * all of itself, were it ever shorter): the bulb then glows and breathes.
 * Turning the glow on away from both takes the visitor to the nearer one.
 */

/** What marks a landscape the glow is drawn in. */
export const LANDSCAPE = "[data-landscape]";

/** How much of the window's height a landscape fills before it is in view. */
export const IN_VIEW = 0.4;

/** A landscape's box on screen: its top and bottom edges, px from the top of the window. */
export type Span = { top: number; bottom: number };

/** How much of the window's height (`height`) the span fills, from 0 to 1. */
export function coverage(span: Span, height: number): number {
  if (height <= 0) return 0;
  const seen = Math.min(span.bottom, height) - Math.max(span.top, 0);
  return Math.max(0, seen) / height;
}

/** Whether the span is in view: filling `IN_VIEW` of the window, or wholly on screen. */
export function inView(span: Span, height: number): boolean {
  if (span.bottom <= span.top) return false;
  const whole = span.top >= 0 && span.bottom <= height;
  return whole || coverage(span, height) >= IN_VIEW;
}

/** How far the window would have to scroll for the span to come into it: 0 once any of it shows. */
export function distance(span: Span, height: number): number {
  if (span.bottom <= 0) return -span.bottom;
  if (span.top >= height) return span.top - height;
  return 0;
}

/**
 * Which of `spans` to take the visitor to as the glow goes on: null while
 * one is already in view (they stay where they are), else the nearest, the
 * first of two as near. Spans with no height (not drawn) are passed over.
 */
export function landscapeToVisit(spans: readonly Span[], height: number): number | null {
  const drawn = spans.map((span, i) => ({ span, i })).filter(({ span }) => span.bottom > span.top);
  if (!drawn.length || drawn.some(({ span }) => inView(span, height))) return null;
  let best = drawn[0];
  for (const one of drawn) if (distance(one.span, height) < distance(best.span, height)) best = one;
  return best.i;
}

/**
 * Where to scroll to bring a landscape into view, px from the top of the
 * page: its top edge at the top of the window, under the bar (`bar`, the
 * nav's height, which lies over it), never above the top of the page.
 */
export function landingTop(span: Span, scrollY: number, bar: number): number {
  return Math.max(0, Math.round(span.top + scrollY - bar));
}
