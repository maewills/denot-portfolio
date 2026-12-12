/**
 * Smooth scrolling starts on GSAP's clock and, once gone, leaves nothing on
 * it: the clock is shared by every animation on the site. A click on a link
 * here stops the wheel's glide, so the page lands where the link goes.
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const lenis = vi.hoisted(() => ({
  made: [] as {
    raf: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
    isStopped: boolean;
    stops: string[];
    options: Record<string, unknown>;
  }[],
}));
vi.mock("lenis", () => ({
  default: class {
    raf = vi.fn();
    destroy = vi.fn();
    isStopped = false;
    /** What was asked of it, in order: a glide cleared is a stop then a start. */
    stops: string[] = [];
    stop() {
      this.stops.push("stop");
      this.isStopped = true;
    }
    start() {
      this.stops.push("start");
      this.isStopped = false;
    }
    on = vi.fn();
    options: Record<string, unknown>;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      lenis.made.push(this);
    }
  },
}));
const ticker = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() }));
const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gsap", () => ({ gsap: { ticker }, ScrollTrigger: { update } }));
const setSmoothScroll = vi.hoisted(() => vi.fn());
vi.mock("@/lib/motion/page-hold", () => ({ setSmoothScroll }));

import { followsLinkHere, SmoothScroll } from "./SmoothScroll";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pointer = (coarse: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: coarse && query === "(pointer: coarse)" }));

function mount() {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<SmoothScroll>page</SmoothScroll>));
  return () => act(() => root.unmount());
}

/** A link on the page, with what else it carries. */
function link(href: string, attributes: Record<string, string> = {}) {
  const a = document.body.appendChild(document.createElement("a"));
  a.href = href;
  for (const [name, value] of Object.entries(attributes)) a.setAttribute(name, value);
  a.append(document.createElement("span"));
  return a;
}

/** Clicks on `target` as a reader does, and keeps the browser where it is (jsdom does not navigate). */
function click(target: Element, init: MouseEventInit = {}) {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, ...init });
  document.addEventListener("click", (e) => e.preventDefault(), { once: true });
  target.dispatchEvent(event);
  return event;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  lenis.made.length = 0;
  document.body.replaceChildren();
});

describe("SmoothScroll", () => {
  it("drives Lenis from GSAP's clock, and takes it off the clock when it goes", () => {
    pointer(false);
    const unmount = mount();
    expect(lenis.made).toHaveLength(1);
    const tick = ticker.add.mock.calls[0][0] as (time: number) => void;
    tick(2);
    expect(lenis.made[0].raf).toHaveBeenCalledWith(2000);
    expect(ticker.lagSmoothing).toHaveBeenCalledWith(0);
    expect(setSmoothScroll).toHaveBeenLastCalledWith(lenis.made[0]);

    unmount();
    expect(ticker.remove).toHaveBeenCalledWith(tick);
    expect(ticker.lagSmoothing).toHaveBeenLastCalledWith(500, 33);
    expect(setSmoothScroll).toHaveBeenLastCalledWith(null);
    expect(lenis.made[0].destroy).toHaveBeenCalled();
  });

  it("stops the glide when a link here is clicked, so a link to a part of the page lands on the first click", () => {
    pointer(false);
    const unmount = mount();
    const scroller = lenis.made[0];
    const cleared = (times: number) => expect(scroller.stops).toEqual(Array(times).fill(["stop", "start"]).flat());
    // a part of this page (on the link's words, as a click lands), then another page
    click(link("#plate-9").firstElementChild!);
    cleared(1);
    expect(scroller.isStopped).toBe(false);
    click(link("/about"));
    cleared(2);
    // a click that leaves this page where it is lets the glide run on
    click(link("https://example.com/elsewhere"));
    click(link("#plate-9"), { metaKey: true });
    click(link("#plate-9", { target: "_blank" }));
    cleared(2);
    // held under the phone menu it is stopped already, and a link there leaves it stopped
    scroller.isStopped = true;
    click(link("#intro"));
    cleared(2);
    expect(scroller.isStopped).toBe(true);
    scroller.isStopped = false;
    // Lenis's own anchor handling stays off: it would smooth-scroll from the
    // glide's place after the browser had already jumped
    expect(scroller.options.anchors).toBeFalsy();
    unmount();
    click(link("#plate-9"));
    cleared(2);
  });

  it("mounted twice, leaves one tick on the clock, never one for a destroyed Lenis", () => {
    pointer(false);
    mount()();
    mount();
    const added = ticker.add.mock.calls.map((c) => c[0]);
    const removed = ticker.remove.mock.calls.map((c) => c[0]);
    expect(added.filter((fn) => !removed.includes(fn))).toHaveLength(1);
  });

  it("on a touch screen, keeps native scrolling and only tells ScrollTrigger of it", () => {
    pointer(true);
    const unmount = mount();
    expect(lenis.made).toHaveLength(0);
    window.dispatchEvent(new Event("scroll"));
    expect(update).toHaveBeenCalledTimes(1);
    unmount();
    window.dispatchEvent(new Event("scroll"));
    expect(update).toHaveBeenCalledTimes(1);
    expect(ticker.add).not.toHaveBeenCalled();
  });
});

describe("followsLinkHere", () => {
  const here = "https://denot.app/work";
  const on = (target: Element, init: MouseEventInit = {}) => {
    let followed: boolean | undefined;
    target.addEventListener("click", (event) => (followed = followsLinkHere(event as MouseEvent, here)), { once: true });
    click(target, init);
    return followed;
  };

  it("is a plain click on a link to this site, to a part of this page or another page", () => {
    expect(on(link("https://denot.app/work#plate-9"))).toBe(true);
    expect(on(link("https://denot.app/about"))).toBe(true);
    expect(on(link("https://denot.app/work#plate-9", { target: "_self" }))).toBe(true);
    expect(on(link("https://denot.app/work#plate-9").firstElementChild!)).toBe(true);
  });

  it("is not a click that leaves this window where it is", () => {
    expect(on(link("https://example.com/"))).toBe(false);
    expect(on(link("https://denot.app/cv.pdf", { download: "" }))).toBe(false);
    expect(on(link("https://denot.app/about", { target: "_blank" }))).toBe(false);
    for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"] as const) expect(on(link("https://denot.app/about"), { [key]: true })).toBe(false);
    expect(on(link("https://denot.app/about"), { button: 1 })).toBe(false);
    expect(on(document.body.appendChild(document.createElement("button")))).toBe(false);
    expect(on(document.body.appendChild(document.createElement("a")))).toBe(false);
  });
});
