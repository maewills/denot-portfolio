/**
 * The foot of the hero's night (night-foot.ts): whole at the top of the page,
 * so the first screen is the opening as designed, and fading out as the page
 * scrolls, so a page scrolled while the night lifts shows no line where the
 * hero ends. What the hero does with it is Hero.test.tsx's; scripting off is
 * entrance.test.ts's.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NIGHT_FOOT, NIGHT_FOOT_SCROLL, featherOnScroll, nightFootAt, nightFootSpan } from "./night-foot";

/** Every foot set fading in a test, put away after it, so none listens on into the next. */
let stops: (() => void)[] = [];
const feather = (night: HTMLElement) => {
  const stop = featherOnScroll(night);
  stops.push(stop);
  return stop;
};

/** The frames asked for, not yet drawn. */
let frames: FrameRequestCallback[] = [];
const drawFrames = () => {
  const due = frames;
  frames = [];
  due.forEach((draw) => draw(performance.now()));
};

function screenOf(height: number) {
  Object.defineProperty(document.documentElement, "clientHeight", { value: height, configurable: true });
}

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
}

function nightOf(): HTMLElement {
  const night = document.createElement("div");
  night.className = "hero-overlay";
  document.body.append(night);
  return night;
}

const foot = (night: HTMLElement) => night.style.getPropertyValue("--night-foot");

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => frames.push(draw));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  screenOf(900);
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
});

afterEach(() => {
  stops.forEach((stop) => stop());
  stops = [];
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
  document.body.innerHTML = "";
});

describe("how far the foot has faded at a scroll", () => {
  it("is whole at the top of the page, and on a page pulled down past it", () => {
    expect(nightFootAt(0, 900)).toBe("0%");
    expect(nightFootAt(-40, 900)).toBe("0%");
  });

  it("fades out with the scroll, all the way once the page has scrolled a fifth of the screen, and no further", () => {
    expect(NIGHT_FOOT).toBe(40);
    expect(NIGHT_FOOT_SCROLL).toBe(0.2);
    expect(nightFootSpan(900)).toBe(180);
    expect(nightFootAt(1, 900)).toBe("0.22%");
    expect(nightFootAt(90, 900)).toBe("20%");
    expect(nightFootAt(180, 900)).toBe("40%");
    expect(nightFootAt(4000, 900)).toBe("40%");
  });

  it("is wider than the paper the scroll has shown under it, from the first pixel: never a hard line", () => {
    // the hero is a screen tall at least, so scrolled y px its foot has y px of paper under it
    for (const y of [1, 10, 60, 120, 179]) {
      const faded = (parseFloat(nightFootAt(y, 900)) / 100) * 900;
      expect(faded, `${y}px`).toBeGreaterThan(y * 1.9);
    }
  });

  it("is whole on a screen with no height yet, until the page moves", () => {
    expect(nightFootAt(0, 0)).toBe("0%");
    expect(nightFootAt(5, 0)).toBe(`${NIGHT_FOOT}%`);
  });
});

describe("the foot played off the page's scroll, where the browser can", () => {
  /** A browser with scroll-driven animations: the probe is told its range, and the foot's animation is kept. */
  function scrollDriven() {
    class ScrollTimeline {}
    vi.stubGlobal("ScrollTimeline", ScrollTimeline);
    const runs: { keyframes: Keyframe[]; options: Record<string, unknown>; run: Record<string, unknown> }[] = [];
    const animate = vi.fn(function (keyframes: Keyframe[], options: Record<string, unknown>) {
      const run: Record<string, unknown> = { rangeEnd: options.rangeEnd, cancel: vi.fn() };
      runs.push({ keyframes, options, run });
      return run;
    });
    Object.defineProperty(Element.prototype, "animate", { value: animate, configurable: true, writable: true });
    // the first is pageScrollTimeline's probe
    return { foot: () => runs[1], Timeline: ScrollTimeline };
  }

  it("fades from whole at the top to NIGHT_FOOT a fifth of a screen down, linear with the scroll", () => {
    const browser = scrollDriven();
    const night = nightOf();
    const listen = vi.spyOn(window, "addEventListener");
    feather(night);
    const { keyframes, options } = browser.foot();
    expect(keyframes).toEqual([{ "--night-foot": "0%" }, { "--night-foot": "40%" }]);
    expect(options).toMatchObject({ fill: "both", easing: "linear", rangeStart: "0px", rangeEnd: "180px" });
    expect(options.timeline).toBeInstanceOf(browser.Timeline);
    // nothing for script to do as the page scrolls, and nothing written inline
    expect(listen.mock.calls.map(([type]) => type)).not.toContain("scroll");
    expect(foot(night)).toBe("");
  });

  it("follows a screen whose height changes", () => {
    const browser = scrollDriven();
    feather(nightOf());
    screenOf(1000);
    window.dispatchEvent(new Event("resize"));
    expect(browser.foot().run).toMatchObject({ rangeStart: "0px", rangeEnd: "200px" });
  });

  it("is put away when the hero goes", () => {
    const browser = scrollDriven();
    const stop = feather(nightOf());
    stop();
    expect(browser.foot().run.cancel).toHaveBeenCalledOnce();
    screenOf(1000);
    window.dispatchEvent(new Event("resize"));
    expect(browser.foot().run.rangeEnd).toBe("180px");
  });
});

describe("the foot moved by script, where the browser cannot play it off the scroll", () => {
  it("is whole at the top, and fades as the page scrolls, once a frame however many scroll events it brings", () => {
    const night = nightOf();
    feather(night);
    expect(foot(night)).toBe("0%");
    scrollTo(40);
    scrollTo(60);
    scrollTo(90);
    expect(frames).toHaveLength(1);
    drawFrames();
    expect(foot(night)).toBe("20%");
    scrollTo(500);
    drawFrames();
    expect(foot(night)).toBe("40%");
    // and whole again back at the top, where the night is the opening's
    scrollTo(0);
    drawFrames();
    expect(foot(night)).toBe("0%");
  });

  it("reads the screen again when it changes", () => {
    const night = nightOf();
    feather(night);
    scrollTo(90);
    drawFrames();
    screenOf(450);
    window.dispatchEvent(new Event("resize"));
    drawFrames();
    expect(foot(night)).toBe("40%");
  });

  it("stops once the night has lifted: nothing brings it back, so there is no foot to see", () => {
    const night = nightOf();
    feather(night);
    scrollTo(45);
    drawFrames();
    expect(foot(night)).toBe("10%");
    night.style.opacity = "0";
    scrollTo(90);
    drawFrames();
    expect(foot(night)).toBe("10%");
    scrollTo(180);
    expect(frames).toHaveLength(0);
  });

  it("is put away when the hero goes", () => {
    const night = nightOf();
    const stop = feather(night);
    scrollTo(90);
    stop();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(foot(night)).toBe("");
    frames = [];
    scrollTo(180);
    expect(frames).toHaveLength(0);
  });
});
