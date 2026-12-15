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

import { FestiveButton, TELLING_MS, TIP_WAIT_MS, scrolledPast } from "./FestiveButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const root = document.documentElement;
let reduced = false;
/** A screen with no pointer to rest on the bulb: a phone. */
let noHover = false;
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
  noHover = false;
  root.setAttribute("data-season", "winter");
  root.setAttribute("data-deco", "off");
  window.matchMedia = ((query: string) => ({
    matches: (reduced && query.includes("reduce")) || (noHover && query === "(hover: none)"),
    media: query,
  })) as typeof window.matchMedia;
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

  it("is a light behind the bulb, a layer of its own outside the lamp's filter", () => {
    const button = render();
    const lamp = button.querySelector(".festive-lamp")!;
    const halo = button.querySelector(".festive-halo")!;
    // a child of the button, behind the lamp, never inside its filter
    expect(halo.parentElement).toBe(button);
    expect([...button.children].indexOf(halo)).toBeLessThan([...button.children].indexOf(lamp));
    expect(lamp.contains(halo)).toBe(false);
    expect(halo.getAttribute("aria-hidden")).toBe("true");
    expect(halo.querySelector("svg")!.getAttribute("viewBox")).toBe("0 0 24 24");
    // the light is the bulb's outline (glass and base), with no rays or filament
    const glass = button.querySelector(".festive-glass")!.getAttribute("d");
    const drawn = [...halo.querySelectorAll("path")].map((path) => path.getAttribute("d"));
    expect(drawn).toContain(glass);
    expect(drawn).not.toContain(button.querySelector(".festive-rays")!.getAttribute("d"));
    expect(drawn).not.toContain(button.querySelector(".festive-filament")!.getAttribute("d"));
  });

  it("moves nothing but opacity: no infinite animation of the bulb repaints it, as its drop-shadows did", () => {
    const looping = rules(seasons).filter(({ selector, declarations }) => selector.includes("festive") && /infinite/.test(declarations.animation ?? ""));
    // the light, off and on
    expect(looping.map(({ selector }) => selector)).toEqual([
      ".festive-button[data-on-landscape] .festive-halo",
      '.festive-button[data-on-landscape][aria-checked="true"] .festive-halo',
    ]);
    for (const { selector, declarations } of looping) {
      const name = declarations.animation.split(/\s+/)[0];
      const moved = new Set(keyframes(seasons, name).flatMap(({ declarations: frame }) => Object.keys(frame)));
      expect([...moved].filter((prop) => !COMPOSITED.has(prop)), `${selector}: ${name}`).toEqual([]);
    }
    // kept on the chip, ready to fade, and unseen until it does
    const style = styleOf(seasons, ".festive-halo");
    expect(style["will-change"]).toBe("opacity");
    expect(style.opacity).toBe("0");
    expect(style.position).toBe("absolute");
  });

  it("holds still with reduced motion: the light never fades in", () => {
    const still = media(seasons, "(prefers-reduced-motion: reduce)");
    const stopped = rules(still)
      .filter(({ declarations }) => declarations.animation === "none")
      .flatMap(({ selector }) => selector.split(",").map((one) => one.trim()));
    expect(stopped).toEqual(expect.arrayContaining([".festive-button[data-on-landscape] .festive-halo", '.festive-button[data-on-landscape][aria-checked="true"] .festive-halo']));
  });
});

describe("its size, its breath and its note", () => {
  const seasons = stylesheet("src/app/seasons.css");
  const desktop = media(seasons, "(min-width: 768px)");
  const px = (value: string) => parseFloat(value);

  it("is bigger on a desktop: 64 px to press, the glyph and its light 44 px", () => {
    expect(styleOf(desktop, ".festive-button").width).toBe("64px");
    expect(styleOf(desktop, ".festive-bulb").width).toBe("44px");
    expect(styleOf(desktop, ".festive-halo svg").width).toBe("44px");
  });

  it("breathes wide: the light swells to about one and a half times the glyph, off and on", () => {
    for (const name of ["festive-breathe-off", "festive-breathe-on"]) {
      const widest = Math.max(...keyframes(seasons, name).map(({ declarations }) => Number(declarations.scale ?? 1)));
      expect(widest, name).toBeGreaterThanOrEqual(1.4);
    }
  });

  it("says what it does in the hand that signs the footer, pencilled in and underlined, on a slip of the page's own paper", () => {
    const tip = styleOf(seasons, ".festive-tip");
    // no italic of its own, no line drawn by the slip: the words are the handwriting's (.hand)
    expect(tip["font-family"]).toBeUndefined();
    expect(tip["font-style"]).toBeUndefined();
    expect(rules(seasons).some(({ selector }) => selector.includes(".festive-tip::after"))).toBe(false);
    const hand = styleOf(seasons, ".festive-tip-hand");
    expect(px(hand["font-size"])).toBeGreaterThanOrEqual(28);
    expect(px(styleOf(media(seasons, "(min-width: 768px)"), ".festive-tip-hand")["font-size"])).toBeGreaterThan(px(hand["font-size"]));
    // its pencil line drawn after the last letter, as under the signature
    expect(hand.background).toContain("var(--orn-pencil-line)");
    expect(hand.background).toContain("var(--hw-line, 100%)");
    const tipHand = render().querySelector(".festive-tip .handwritten")!;
    expect(tipHand.classList.contains("hand")).toBe(true);
    expect(tipHand.classList.contains("festive-tip-hand")).toBe(true);
    // the page's own paper, no outline, no shadow, not a pill
    expect(tip.background).toBe("var(--color-paper)");
    expect(tip.border).toBeUndefined();
    expect(tip["box-shadow"]).toBeUndefined();
    expect(tip["text-shadow"]).toBeUndefined();
    expect(tip["border-radius"]).toBe("10px 10px 2px 2px");
    // behind the bulb, which sits at its right-hand end
    expect(tip.right).toBe("0");
    expect(tip["z-index"]).toBe("-1");
  });

  it("keeps the note folded into the bulb until it is asked for: a pointer resting, the keyboard, or a phone at a landscape", () => {
    expect(styleOf(seasons, ".festive-tip")["clip-path"]).toBe("inset(0 0 0 100%)");
    expect(styleOf(media(seasons, "(hover: hover)"), ".festive-button:hover .festive-tip")["clip-path"]).toBe("inset(0)");
    const open = rules(seasons).find(({ selector }) => selector.includes(".festive-button[data-telling] .festive-tip"))!;
    expect(open.selector).toContain(".festive-button:focus-visible .festive-tip");
    expect(open.declarations["clip-path"]).toBe("inset(0)");
    // with reduced motion it opens and folds without sliding
    const still = rules(media(seasons, "(prefers-reduced-motion: reduce)")).filter(({ declarations }) => declarations.transition === "none");
    expect(still.flatMap(({ selector }) => selector.split(",").map((one) => one.trim()))).toContain(".festive-tip");
  });
});

describe("its note, written in pencil", () => {
  /** The browser draws every frame asked for so far. */
  const draw = () =>
    act(() => {
      while (frames.length) frames.splice(0).forEach((frame) => frame(0));
    });
  /** The browser draws the one frame now due. */
  const step = () =>
    act(() => {
      frames.splice(0).forEach((frame) => frame(0));
    });
  const hand = (button: HTMLElement) => button.querySelector<HTMLElement>(".festive-tip .handwritten")!;
  const pointer = (button: HTMLElement, type: "pointerover" | "pointerout", pointerType: string) => {
    const event = new MouseEvent(type, { bubbles: true });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    act(() => button.dispatchEvent(event));
  };

  it("waits covered while folded, and is written each time a mouse rests on the bulb", () => {
    const button = render();
    draw();
    expect(hand(button).dataset.write).toBe("waiting");
    pointer(button, "pointerover", "mouse");
    draw();
    expect(hand(button).dataset.write).toBe("written");
    // folding away, it stays written so it leaves whole
    pointer(button, "pointerout", "mouse");
    draw();
    expect(hand(button).dataset.write).toBe("written");
    // and back again: covered, then written afresh
    pointer(button, "pointerover", "mouse");
    step();
    expect(hand(button).dataset.write).toBe("waiting");
    draw();
    expect(hand(button).dataset.write).toBe("written");
  });

  it("writes the new words afresh when pressed while open", () => {
    const button = render();
    pointer(button, "pointerover", "mouse");
    draw();
    act(() => button.click());
    step();
    expect(hand(button).dataset.write).toBe("waiting");
    draw();
    expect(hand(button).dataset.write).toBe("written");
    expect(hand(button).textContent).toBe(DEFAULT_COPY["nav.season.glow.remove"]);
  });

  it("waits for the slip to open before the pencil starts", () => {
    const button = render();
    expect(hand(button).style.getPropertyValue("--hw-wait")).toBe(`${TIP_WAIT_MS}ms`);
    expect(TIP_WAIT_MS).toBeGreaterThan(0);
    expect(TIP_WAIT_MS).toBeLessThan(350);
  });

  it("is not written by a touch, which opens no note, but is by a phone arriving at a landscape", () => {
    noHover = true;
    const land = landscape(2000, 2600);
    const button = render();
    draw();
    pointer(button, "pointerover", "touch");
    draw();
    expect(hand(button).dataset.write).toBe("waiting");
    land.top = 100;
    land.bottom = 600;
    scroll();
    draw();
    expect(button.hasAttribute("data-telling")).toBe(true);
    expect(hand(button).dataset.write).toBe("written");
  });

  it("is simply there, unwritten, for a reader who asks for less motion", () => {
    reduced = true;
    const button = render();
    pointer(button, "pointerover", "mouse");
    draw();
    expect(hand(button).dataset.write).toBe("plain");
  });
});

describe("its note, on a phone", () => {
  afterEach(() => vi.useRealTimers());

  it("opens for a few seconds as a landscape comes into view, then folds back", () => {
    vi.useFakeTimers();
    noHover = true;
    const land = landscape(2000, 2600);
    const button = render();
    expect(button.hasAttribute("data-telling")).toBe(false);
    land.top = 200;
    land.bottom = 800;
    scroll();
    expect(button.hasAttribute("data-on-landscape")).toBe(true);
    expect(button.hasAttribute("data-telling")).toBe(true);
    act(() => vi.advanceTimersByTime(TELLING_MS));
    expect(button.hasAttribute("data-telling")).toBe(false);
  });

  it("stays folded with a pointer, which opens it by resting on the bulb", () => {
    landscape(0, 600);
    const button = render();
    expect(button.hasAttribute("data-on-landscape")).toBe(true);
    expect(button.hasAttribute("data-telling")).toBe(false);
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
