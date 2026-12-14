/**
 * The glow's (Festive's) switch: a lightbulb in the bottom right-hand
 * corner, drawn as the season picker's glyphs are. Its note says what
 * pressing it does; turned on away from the landscapes it takes the visitor
 * to the nearer one; it breathes while one is in view; and it pulses twice
 * once the visitor has scrolled past the storybook.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { keyframes, media, rules, styleOf, stylesheet } from "@/test/css";

vi.mock("@/lib/analytics", () => ({ EVENTS: {}, track: vi.fn() }));
const scrolledTo = vi.hoisted(() => [] as { top: number; instant: boolean }[]);
vi.mock("@/lib/motion/page-hold", () => ({
  scrollPageTo: (top: number, { instant = false }: { instant?: boolean } = {}) => scrolledTo.push({ top, instant }),
}));

import { FestiveButton, scrolledPast } from "./FestiveButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const root = document.documentElement;
let reduced = false;
let mounted: Root | null = null;

/** The storybook, wherever the test puts its bottom edge. */
function storybook(bottom: number) {
  const book = document.body.appendChild(document.createElement("section"));
  book.setAttribute("data-festive-nudge", "");
  const at = { bottom };
  book.getBoundingClientRect = () => ({ bottom: at.bottom }) as DOMRect;
  return at;
}

function render() {
  const host = document.body.appendChild(document.createElement("div"));
  mounted = createRoot(host);
  act(() => mounted!.render(<FestiveButton words={DEFAULT_COPY} />));
  return host.querySelector<HTMLButtonElement>("[data-festive-button]")!;
}

/** A landscape (the hero, the band) wherever the test puts it on screen. */
function landscape(top: number, bottom: number) {
  const land = document.body.appendChild(document.createElement("section"));
  land.setAttribute("data-landscape", "");
  const at = { top, bottom };
  land.getBoundingClientRect = () => ({ top: at.top, bottom: at.bottom }) as DOMRect;
  return at;
}

/** Frames asked for, drawn when the test says the browser would draw them. */
let frames: FrameRequestCallback[] = [];
/** The visitor scrolls, and the browser draws the next frame. */
const scroll = () =>
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    const due = frames;
    frames = [];
    for (const frame of due) frame(0);
  });
const nudging = (button: HTMLElement) => button.hasAttribute("data-nudging");

beforeEach(() => {
  reduced = false;
  root.setAttribute("data-season", "winter");
  root.setAttribute("data-deco", "off");
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce"), media: query })) as typeof window.matchMedia;
  frames = [];
  scrolledTo.length = 0;
  Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true });
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true, writable: true });
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => frames.push(frame));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  act(() => mounted?.unmount());
  mounted = null;
  document.body.innerHTML = "";
  window.localStorage.clear();
});

describe("the glow's lightbulb", () => {
  it("is a switch named Glow, drawn as the season glyphs are, saying what the season brings out", () => {
    const button = render();
    expect(button.getAttribute("role")).toBe("switch");
    expect(button.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.glow"]);
    expect(button.getAttribute("aria-checked")).toBe("false");
    expect(button.hasAttribute("title")).toBe(false);
    // a glyph on the picker's 24-unit square, its glass, filament and rays, hidden from a screen reader
    const bulb = button.querySelector("svg.festive-bulb")!;
    expect(bulb.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(bulb.getAttribute("aria-hidden")).toBe("true");
    for (const part of [".festive-glass", ".festive-filament", ".festive-rays"]) expect(bulb.querySelector(part)).not.toBeNull();
    expect(button.querySelector("img")).toBeNull();
    // what the season brings out, read as its description
    const about = document.getElementById(button.getAttribute("aria-describedby")!)!;
    expect(about.textContent).toBe(DEFAULT_COPY["nav.season.festive.winter"]);
  });

  it("notes what pressing it does: Add glow while off, No glow while on", () => {
    const button = render();
    const tip = button.querySelector(".festive-tip")!;
    expect(tip.getAttribute("aria-hidden")).toBe("true");
    expect(tip.textContent).toBe(DEFAULT_COPY["nav.season.glow.add"]);
    act(() => button.click());
    expect(tip.textContent).toBe(DEFAULT_COPY["nav.season.glow.remove"]);
    act(() => button.click());
    expect(tip.textContent).toBe(DEFAULT_COPY["nav.season.glow.add"]);
  });

  it("turns the glow on with a burst of sparkles, and off again", () => {
    const button = render();
    act(() => button.click());
    expect(root.getAttribute("data-deco")).toBe("on");
    expect(button.getAttribute("aria-checked")).toBe("true");
    expect(button.querySelectorAll(".festive-sparks i").length).toBe(8);
    act(() => button.click());
    expect(root.getAttribute("data-deco")).toBe("off");
    expect(button.getAttribute("aria-checked")).toBe("false");
  });

  it("turned on away from the landscapes, takes the visitor to the nearer one, under the bar", () => {
    const nav = document.body.appendChild(document.createElement("nav"));
    nav.getBoundingClientRect = () => ({ height: 64 }) as DOMRect;
    // scrolled 2000 px down: the hero above, the band 900 px below the window
    (window as { scrollY: number }).scrollY = 2000;
    landscape(-2000, -1100);
    landscape(1900, 4900);
    const button = render();
    act(() => button.click());
    expect(scrolledTo).toEqual([{ top: 2000 + 1900 - 64, instant: false }]);
    // turning it off goes nowhere
    act(() => button.click());
    expect(scrolledTo).toHaveLength(1);
  });

  it("stays where the visitor is when a landscape is in view, and jumps rather than glides with reduced motion", () => {
    const hero = { top: -300, bottom: 600 };
    landscape(hero.top, hero.bottom);
    let button = render();
    act(() => button.click());
    expect(scrolledTo).toEqual([]);
    act(() => button.click());
    act(() => mounted!.unmount());
    document.body.innerHTML = "";

    // scrolled 2000 px down, the hero 600 px above the window, no bar
    reduced = true;
    (window as { scrollY: number }).scrollY = 2000;
    hero.top = -1500;
    hero.bottom = -600;
    landscape(hero.top, hero.bottom);
    button = render();
    act(() => button.click());
    expect(scrolledTo).toEqual([{ top: 500, instant: true }]);
  });

  it("knows when a landscape is in view, as the page scrolls", () => {
    const hero = landscape(0, 900);
    const button = render();
    expect(button.hasAttribute("data-on-landscape")).toBe(true);
    // scrolled on: the hero's last 300 px, under the IN_VIEW share
    hero.top = -600;
    hero.bottom = 300;
    scroll();
    expect(button.hasAttribute("data-on-landscape")).toBe(false);
    hero.top = -400;
    hero.bottom = 500;
    scroll();
    expect(button.hasAttribute("data-on-landscape")).toBe(true);
  });

  it("is never on a landscape on a page with none", () => {
    const button = render();
    scroll();
    expect(button.hasAttribute("data-on-landscape")).toBe(false);
  });

  it("pulses once the visitor has scrolled past the storybook, and only then", () => {
    const book = storybook(600);
    const button = render();
    expect(nudging(button)).toBe(false);
    scroll();
    expect(nudging(button)).toBe(false);
    // the book's last line at the very top of the screen is past it
    book.bottom = 0;
    scroll();
    expect(nudging(button)).toBe(true);
    // its two pulses done, it rests
    act(() => {
      // jsdom has no AnimationEvent, and React listens for the name its
      // engine knows the event by
      for (const type of ["animationend", "webkitAnimationEnd"]) {
        const end = new Event(type, { bubbles: true });
        Object.defineProperty(end, "animationName", { value: "festive-nudge" });
        button.dispatchEvent(end);
      }
    });
    expect(nudging(button)).toBe(false);
  });

  it("pulses once a page: back up and down again, it stays still", () => {
    const book = storybook(-10);
    const button = render();
    scroll();
    expect(nudging(button)).toBe(true);
    act(() => button.click());
    expect(nudging(button)).toBe(false);
    act(() => button.click());
    book.bottom = 400;
    scroll();
    book.bottom = -10;
    scroll();
    expect(nudging(button)).toBe(false);
  });

  it("stays still when Festive is already on, with reduced motion, and on a page with no storybook", () => {
    storybook(-10);
    root.setAttribute("data-deco", "on");
    let button = render();
    scroll();
    expect(nudging(button)).toBe(false);
    act(() => mounted!.unmount());
    document.body.innerHTML = "";

    storybook(-10);
    root.setAttribute("data-deco", "off");
    reduced = true;
    button = render();
    scroll();
    expect(nudging(button)).toBe(false);
    act(() => mounted!.unmount());
    document.body.innerHTML = "";

    reduced = false;
    button = render();
    scroll();
    expect(nudging(button)).toBe(false);
  });
});

describe("its breath, on a phone", () => {
  const seasons = stylesheet("src/app/seasons.css");
  /** What a phone's graphics chip moves by itself, with no repaint. */
  const COMPOSITED = new Set(["opacity", "transform", "scale", "translate", "rotate"]);

  it("is a light behind the bulb and rays over it, each a layer of its own outside the lamp's filter", () => {
    const button = render();
    const lamp = button.querySelector(".festive-lamp")!;
    const halo = button.querySelector(".festive-halo")!;
    const shine = button.querySelector(".festive-shine")!;
    // children of the button, behind and over the lamp, never inside its filter
    expect([...button.children].indexOf(halo)).toBeLessThan([...button.children].indexOf(lamp));
    expect([...button.children].indexOf(shine)).toBeGreaterThan([...button.children].indexOf(lamp));
    expect(lamp.contains(halo) || lamp.contains(shine)).toBe(false);
    for (const layer of [halo, shine]) {
      expect(layer.getAttribute("aria-hidden")).toBe("true");
      expect(layer.querySelector("svg")!.getAttribute("viewBox")).toBe("0 0 24 24");
    }
    // the light is the bulb's outline (glass and base); the shine its rays alone
    const glass = button.querySelector(".festive-glass")!.getAttribute("d");
    expect([...halo.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toContain(glass);
    expect(shine.querySelector("path")!.getAttribute("d")).toBe(button.querySelector(".festive-rays")!.getAttribute("d"));
  });

  it("moves nothing but opacity: no infinite animation of the bulb's repaints it, as its drop-shadows did", () => {
    const looping = rules(seasons).filter(({ selector, declarations }) => selector.includes("festive") && /infinite/.test(declarations.animation ?? ""));
    // the light off and on, and the rays
    expect(looping.map(({ selector }) => selector).join(" ")).toMatch(/festive-halo[\s\S]*festive-halo[\s\S]*festive-shine/);
    for (const { selector, declarations } of looping) {
      expect(selector, "never on the lamp, whose filter would run again each frame").not.toMatch(/festive-(lamp|bulb)|festive-rays/);
      const name = declarations.animation.split(/\s+/)[0];
      const moved = new Set(keyframes(seasons, name).flatMap(({ declarations: frame }) => Object.keys(frame)));
      expect([...moved].filter((prop) => !COMPOSITED.has(prop)), `${selector}: ${name}`).toEqual([]);
    }
    // each layer kept on the chip, ready to fade, and unseen until it does
    for (const layer of [".festive-halo", ".festive-shine"]) {
      const style = styleOf(seasons, layer);
      expect(style["will-change"]).toBe("opacity");
      expect(style.opacity).toBe("0");
      expect(style.position).toBe("absolute");
    }
  });

  it("holds still with reduced motion: no layer fades, and the lit bulb keeps its own rays", () => {
    const still = media(seasons, "(prefers-reduced-motion: reduce)");
    const stopped = rules(still).filter(({ declarations }) => declarations.animation === "none").flatMap(({ selector }) => selector.split(",").map((one) => one.trim()));
    expect(stopped).toEqual(expect.arrayContaining([
      ".festive-button[data-on-landscape] .festive-halo",
      '.festive-button[data-on-landscape][aria-checked="true"] .festive-halo',
      '.festive-button[data-on-landscape][aria-checked="true"] .festive-shine',
    ]));
    const rays = rules(still).find(({ selector }) => selector === '.festive-button[data-on-landscape][aria-checked="true"] .festive-bulb .festive-rays');
    expect(rays?.declarations.opacity).toBe("1");
  });
});

describe("scrolled past", () => {
  it("is the bottom edge at or above the top of the screen", () => {
    const at = (bottom: number) => ({ getBoundingClientRect: () => ({ bottom }) }) as Element;
    expect(scrolledPast(at(1))).toBe(false);
    expect(scrolledPast(at(0))).toBe(true);
    expect(scrolledPast(at(-300))).toBe(true);
  });
});
