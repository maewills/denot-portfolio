import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** What the opening asked of GSAP. */
const g = vi.hoisted(() => ({
  revert: vi.fn(),
  splitRevert: vi.fn(),
  context: vi.fn(),
  to: vi.fn(),
  killAll: vi.fn(),
  plays: true,
}));

vi.mock("@/lib/gsap", () => {
  const timeline = { to: vi.fn() };
  return {
    gsap: {
      context: (run: () => (() => void) | void) => {
        g.context();
        const undo = run();
        return {
          revert: () => {
            g.revert();
            undo?.();
          },
        };
      },
      set: vi.fn(),
      to: g.to,
      timeline: () => timeline,
    },
    ScrollTrigger: { getAll: () => [{ kill: g.killAll }] },
    SplitText: class {
      chars = [];
      revert = g.splitRevert;
    },
  };
});
vi.mock("@/lib/motion/entrance", async (real) => ({
  ...(await real<typeof import("@/lib/motion/entrance")>()),
  entrancePlays: () => g.plays,
}));
vi.mock("./HauntedScene", () => ({ HauntedScene: () => null }));
vi.mock("./MoonMinimal", () => ({ MoonMinimal: () => null }));
vi.mock("@/components/home/TitleFlight", () => ({ TitleFlight: () => null }));
vi.mock("@/components/season/Decorations", () => ({ Decorations: () => null }));

import postcss from "postcss";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { NIGHT_FOOT } from "@/lib/motion/night-foot";
import { keyframes, media, property, rule, stylesheet } from "@/test/css";
import { Hero } from "./Hero";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;

/** Hero on the page, its effects run. */
function render(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.append(container);
  const mounted = createRoot(container);
  root = mounted;
  act(() => mounted.render(node));
  const unmount = () => {
    act(() => mounted.unmount());
    root = undefined;
  };
  return { container, unmount };
}

/** The fonts arrive when the test says so. */
let fontsArrive: () => void;

function setScreen(touch: boolean, { reduced = false } = {}) {
  window.matchMedia = ((query: string) => ({ matches: (touch && query.includes("coarse")) || (reduced && query.includes("reduce")) })) as typeof window.matchMedia;
}

/** The frames asked for, not yet drawn. */
let frames: FrameRequestCallback[] = [];
const drawFrames = () => {
  const due = frames;
  frames = [];
  due.forEach((draw) => draw(0));
};

/** The page scrolled to `y`, a 900px screen tall, its frame drawn. */
function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
  drawFrames();
}

const nightIn = (root: HTMLElement) => root.querySelector<HTMLElement>(".hero-overlay")!;
const footOf = (root: HTMLElement) => nightIn(root).style.getPropertyValue("--night-foot");

/** The six pieces the opening brings in, in reading order. */
const pieces = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>("[data-enter]")];

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  g.plays = true;
  setScreen(false);
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => frames.push(draw));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  Object.defineProperty(document.documentElement, "clientHeight", { value: 900, configurable: true });
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: new Promise<void>((resolve) => (fontsArrive = resolve)) },
  });
});

afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the hero's opening", () => {
  it("shows every word at once when no opening plays", () => {
    g.plays = false;
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    expect(pieces(container)).toHaveLength(6);
    for (const el of pieces(container)) expect(el.style.opacity).toBe("1");
    expect(container.querySelector<HTMLElement>(".hero-overlay")?.style.opacity).toBe("0");
    // lifted whole: its foot is the scroll's alone, and the page is at the top
    expect(footOf(container)).toBe("0%");
    expect(g.context).not.toHaveBeenCalled();
  });

  it("fades the pieces up one after another on a touch screen, without GSAP", () => {
    setScreen(true);
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    const [prehead, , , , , scroll] = pieces(container);
    expect(prehead.style.opacity).toBe("0");
    vi.advanceTimersByTime(2800);
    expect(prehead.style.opacity).toBe("1");
    expect(scroll.style.opacity).toBe("0");
    vi.advanceTimersByTime(1500);
    expect(scroll.style.opacity).toBe("1");
    // once in place, the fade is taken off so the title's flight is not slowed
    vi.advanceTimersByTime(1100);
    expect(prehead.style.transition).toBe("");
    expect(g.context).not.toHaveBeenCalled();
  });

  it("stops a touch opening that is left half way", () => {
    setScreen(true);
    const { container, unmount } = render(<Hero words={DEFAULT_COPY} />);
    const [prehead] = pieces(container);
    unmount();
    vi.advanceTimersByTime(10_000);
    expect(prehead.style.opacity).toBe("0");
  });

  it("waits for the fonts, then plays, and on leaving undoes only its own work", async () => {
    const { unmount } = render(<Hero words={DEFAULT_COPY} />);
    expect(g.context).not.toHaveBeenCalled();
    fontsArrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(g.context).toHaveBeenCalledTimes(1);
    // the landscape and its haze each fade on scroll
    expect(g.to.mock.calls.filter(([, vars]) => vars.scrollTrigger)).toHaveLength(2);
    unmount();
    expect(g.revert).toHaveBeenCalledTimes(1);
    expect(g.splitRevert).toHaveBeenCalledTimes(1);
    expect(g.killAll).not.toHaveBeenCalled();
  });

  it("lifts the night whole on a pointer screen: the opening never touches its foot, so the first screen is as designed", async () => {
    const { gsap } = await import("@/lib/gsap");
    const overlay = (target: unknown) => (target as Element | null)?.classList?.contains("hero-overlay");
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    fontsArrive();
    await vi.advanceTimersByTimeAsync(10_000);
    const set = vi.mocked(gsap.set).mock.calls.filter(([target]) => overlay(target)).map(([, vars]) => vars);
    const tweens = vi.mocked(gsap.timeline().to).mock.calls.filter(([target]) => overlay(target)).map(([, vars]) => vars);
    expect(set).toEqual([{ opacity: 1 }]);
    expect(tweens).toEqual([{ opacity: 0, duration: 5.5, ease: "power2.inOut" }]);
    // the opening over, the page never scrolled: whole to the end
    expect(footOf(container)).toBe("0%");
  });

  it.each([
    ["a pointer screen", false],
    ["a touch screen", true],
  ])("fades the night's foot out as the page scrolls while it lifts, on %s, and only then", async (_, touch) => {
    setScreen(touch);
    const { container, unmount } = render(<Hero words={DEFAULT_COPY} />);
    fontsArrive();
    await vi.advanceTimersByTimeAsync(2000);
    expect(footOf(container)).toBe("0%");
    scrollTo(90);
    expect(footOf(container)).toBe(`${NIGHT_FOOT / 2}%`);
    scrollTo(400);
    expect(footOf(container)).toBe(`${NIGHT_FOOT}%`);
    // back at the top, the night is the opening's again
    scrollTo(0);
    expect(footOf(container)).toBe("0%");
    // and nothing listens once the hero has gone
    const night = nightIn(container);
    unmount();
    scrollTo(90);
    expect(night.style.getPropertyValue("--night-foot")).toBe("");
  });

  it("leaves the foot alone with reduced motion, where no night is drawn", () => {
    setScreen(false, { reduced: true });
    g.plays = false;
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    scrollTo(90);
    expect(footOf(container)).toBe("");
  });

  it("never starts when the page is left before the fonts arrive", async () => {
    const { unmount } = render(<Hero words={DEFAULT_COPY} />);
    unmount();
    fontsArrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(g.context).not.toHaveBeenCalled();
  });

  it("shows every word if the opening has not finished in time", async () => {
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    await vi.advanceTimersByTimeAsync(8000);
    for (const el of pieces(container)) expect(el.style.opacity).toBe("1");
  });
});

describe("the night's foot in the stylesheet", () => {
  const sheet = stylesheet("src/app/globals.css");

  it("is whole unless the page has scrolled: the mask follows --night-foot, which starts at 0", () => {
    const night = rule(sheet, ".hero-overlay");
    expect(night["mask-image"]).toBe("linear-gradient(to bottom, #000 calc(100% - var(--night-foot)), transparent)");
    expect(night["-webkit-mask-image"]).toBe(night["mask-image"]);
    // a number that animates, from 0: whole as the page opens, as the night a season change fell to is
    expect(property(sheet, "--night-foot")).toEqual({ syntax: '"<percentage>"', inherits: "false", "initial-value": "0%" });
    // the steps scripting off plays off the scroll (entrance.test.ts)
    expect(keyframes(sheet, "heroNightFoot")).toEqual([
      { at: "from", declarations: { "--night-foot": "0%" } },
      { at: "to", declarations: { "--night-foot": `${NIGHT_FOOT}%` } },
    ]);
  });

  it("is never faded on a clock: not with the touch screen's lift, nor with the clock that lifts it should script never come", () => {
    const touch = postcss.list.comma(rule(media(sheet, "(pointer: coarse)"), ".hero-overlay").animation);
    expect(touch).toHaveLength(1);
    expect(touch[0]).toMatch(/^heroOverlayFade 3s .* 1\.8s forwards$/);
    expect(rule(media(sheet, "(prefers-reduced-motion: no-preference)"), '[data-entrance="motion"] .hero-overlay')).toEqual({ opacity: "calc(1 - var(--enter))" });
  });
});

describe("the hero as first drawn", () => {
  it("leaves the line above the title to opacity alone: no inline clip that only script could undo", () => {
    // drawn to markup only, so no effect runs: what a reader sees before script
    document.body.innerHTML = renderToStaticMarkup(<Hero words={DEFAULT_COPY} />);
    const prehead = document.querySelector<HTMLElement>(".hero-prehead");
    expect(prehead?.closest('[data-entrance="motion"]')).not.toBeNull();
    expect(prehead?.getAttribute("data-enter")).toBe("");
    expect(prehead?.getAttribute("style") ?? "").not.toMatch(/clip/i);
  });
});
