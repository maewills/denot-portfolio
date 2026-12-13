import { clamp } from "@/lib/clamp";
import { pageScrollTimeline, type ScrollRange } from "@/lib/motion/scroll-timeline";

/**
 * The foot of the hero's night (Hero.tsx). The night ends square at the
 * hero's foot, which on the first screen is at the bottom of the window or
 * below it, so nothing shows of it there. A page scrolled while the night is
 * still lifting brings that foot up over the paper below, as a hard line. So
 * the foot fades out as the page scrolls, and only then: whole at the top of
 * the page, so the first screen is the opening exactly as designed, and
 * fading out over the hero's lowest NIGHT_FOOT once the page has scrolled
 * NIGHT_FOOT_SCROLL of the screen (`--night-foot`, in the night's mask,
 * globals.css). See docs/entrances.md, "The night's foot".
 */

/** How far up the hero its night fades out once the page has scrolled (a percentage of the hero's height). */
export const NIGHT_FOOT = 40;

/** How far the page scrolls before the foot has faded out all the way (a share of the screen's height). */
export const NIGHT_FOOT_SCROLL = 0.2;

/** How far the page scrolls before the foot has faded out all the way, on a screen this tall (px). */
export const nightFootSpan = (screen: number): number => screen * NIGHT_FOOT_SCROLL;

/** `--night-foot` with the page scrolled this far, on a screen this tall: 0% at the top. */
export function nightFootAt(scrollY: number, screen: number): string {
  const span = nightFootSpan(screen);
  const share = span > 0 ? clamp(scrollY / span) : scrollY > 0 ? 1 : 0;
  return `${Math.round(share * NIGHT_FOOT * 100) / 100}%`;
}

/** The screen's height without a phone's toolbars coming and going (as TitleFlight.tsx reads it). */
const screenHeight = (): number => document.documentElement.clientHeight || window.innerHeight;

/**
 * Fades the night's foot out as the page scrolls, until the returned function
 * is called. Where the browser can, the page's scroll plays it (a scroll-driven
 * animation), in step with a phone's own scrolling; elsewhere script sets it
 * each frame the page scrolls, and stops once the night has lifted, when its
 * foot is nothing anybody can see.
 */
export function featherOnScroll(night: HTMLElement): () => void {
  const timeline = pageScrollTimeline();
  if (timeline) {
    const range = (): ScrollRange => ({ rangeStart: "0px", rangeEnd: `${nightFootSpan(screenHeight())}px` });
    const run = night.animate([{ "--night-foot": "0%" }, { "--night-foot": `${NIGHT_FOOT}%` }], {
      timeline,
      fill: "both",
      easing: "linear",
      ...range(),
    } as KeyframeAnimationOptions & ScrollRange);
    const resize = () => Object.assign(run, range());
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      run.cancel();
    };
  }

  let frame = 0;
  const stop = () => {
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const draw = () => {
    frame = 0;
    // lifted: nothing ever brings the night back, so there is no foot to see
    if (getComputedStyle(night).opacity === "0") return stop();
    night.style.setProperty("--night-foot", nightFootAt(window.scrollY, screenHeight()));
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });
  draw();
  return () => {
    stop();
    night.style.removeProperty("--night-foot");
  };
}
