/**
 * Pencil that writes itself (Handwritten.tsx): every pencilled word on the
 * site, in the handwriting face and in pencilled capitals.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Handwritten, writingTimes, writtenWords } from "./Handwritten";

const textOf = (html: string) => html.replace(/<[^>]+>/g, "");
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html").body.firstElementChild as HTMLElement;

describe("Handwritten", () => {
  it("is plainly there before it has mounted: every letter, in order, nothing hidden", () => {
    const html = renderToStaticMarkup(<Handwritten text="M. Williams" className="hand" />);
    expect(textOf(html)).toBe("M. Williams");
    expect(html).toContain('data-write="plain"');
    expect(html).toContain('class="handwritten hand"');
  });

  it("gives each letter its own start, later than the one before, and draws no space", () => {
    const html = renderToStaticMarkup(<Handwritten text="London W" />);
    const starts = [...html.matchAll(/--hw-at:(\d+)ms/g)].map((m) => Number(m[1]));
    expect(starts).toHaveLength(7);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(new Set(starts).size).toBe(7);
    // the space is the pause between W and the n before it, not a letter
    expect(starts.at(-1)! - starts.at(-2)!).toBe(85 + 120);
  });

  it("is read once and whole: the words as text, the letters drawn beside them unheard", () => {
    const el = parse(renderToStaticMarkup(<Handwritten text="Client: Google · 2021 to 2026" className="pencil-caps" />));
    // a screen reader, a search engine and a copy get the words, as written
    expect(el.textContent).toBe("Client: Google · 2021 to 2026");
    expect(el.querySelector(".sr-only")!.textContent).toBe("Client: Google · 2021 to 2026");
    // what is seen is drawn from each letter's data, in order, and is not read
    const drawn = el.querySelector('[aria-hidden="true"]')!;
    expect(drawn.textContent).toBe("");
    expect([...drawn.querySelectorAll(".hw-letter")].map((l) => l.getAttribute("data-letter")).join("")).toBe("Client:Google·2021to2026");
  });

  it("keeps each word whole on its line, and may break the line only between words", () => {
    const el = parse(renderToStaticMarkup(<Handwritten text="2011 to 2021" />));
    const drawn = el.querySelector('[aria-hidden="true"]')!;
    expect([...drawn.children].map((c) => c.tagName === "WBR" ? "|" : c.className)).toEqual(["hw-word", "|", "hw-word", "|", "hw-word"]);
    expect([...drawn.querySelectorAll(".hw-word")].map((w) => [...w.children].map((l) => l.getAttribute("data-letter")).join(""))).toEqual(["2011", "to", "2021"]);
  });

  it("parts words at spaces, a run of them as one, and draws none at either end", () => {
    const text = "  M.  Williams ";
    const words = writtenWords(text, writingTimes(text).starts);
    expect(words.map((word) => word.map(({ letter }) => letter).join(""))).toEqual(["M.", "Williams"]);
    expect(words[1][0].at).toBe(writingTimes(text).starts[6]);
    expect(writtenWords("", [])).toEqual([]);
    expect(writtenWords("   ", writingTimes("   ").starts)).toEqual([]);
  });

  it("writes at a hand's pace, and pauses longer at a space", () => {
    const { starts, total } = writingTimes("ab c");
    expect(starts).toEqual([0, 85, 170, 290]);
    expect(total).toBe(440);
    expect(writingTimes("")).toEqual({ starts: [], stroke: 150, total: 0 });
  });

  it("can write more slowly, every gap and stroke drawn out alike, for a short mark", () => {
    expect(writingTimes("ab c", 2)).toEqual({ starts: [0, 170, 340, 580], stroke: 300, total: 880 });
    const html = renderToStaticMarkup(<Handwritten text="P.S." pace={3} />);
    expect(html).toContain("--hw-stroke:450ms");
    expect([...html.matchAll(/--hw-at:(\d+)ms/g)].map((m) => Number(m[1]))).toEqual([0, 255, 510, 765]);
    // the usual hand is unchanged
    expect(renderToStaticMarkup(<Handwritten text="MW" />)).toContain("--hw-stroke:150ms");
  });

  it("can be held back, for handwriting that follows something else", () => {
    expect(renderToStaticMarkup(<Handwritten text="MW" delay={3200} />)).toContain("--hw-wait:3200ms");
  });
});

describe("Handwritten, once it has mounted", () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  let seen: ((entries: Partial<IntersectionObserverEntry>[]) => void)[] = [];
  let thresholds: (number | number[] | undefined)[] = [];
  let reduced = false;
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    seen = [];
    thresholds = [];
    reduced = false;
    vi.stubGlobal("requestAnimationFrame", (step: FrameRequestCallback) => (step(0), 1));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void, options?: IntersectionObserverInit) {
          seen.push(callback);
          thresholds.push(options?.threshold);
        }
        observe() {}
        disconnect() {}
      },
    );
    window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce") })) as unknown as typeof window.matchMedia;
    container = document.body.appendChild(document.createElement("div"));
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  const mark = () => container.querySelector<HTMLElement>(".handwritten")!;
  const mount = () => act(() => root.render(<Handwritten text="2021 to 2026" className="pencil-caps" />));

  it("waits covered until half of it is seen, then writes, once, and is read whole throughout", () => {
    mount();
    expect(mark().dataset.write).toBe("waiting");
    expect(thresholds).toEqual([0.5]);
    act(() => seen[0]([{ isIntersecting: false }]));
    expect(mark().dataset.write).toBe("waiting");
    act(() => seen[0]([{ isIntersecting: true }]));
    expect(mark().dataset.write).toBe("written");
    expect(mark().textContent).toBe("2021 to 2026");
  });

  it("is simply there for a reader who asks for less motion", () => {
    reduced = true;
    mount();
    expect(mark().dataset.write).toBe("plain");
    expect(seen).toEqual([]);
  });
  it("waits for the page's entrance when seen at once, but not when scrolled to later", () => {
    vi.spyOn(performance, "now").mockReturnValue(400);
    act(() => root.render(<Handwritten text="Home" after={2000} />));
    act(() => seen[0]([{ isIntersecting: true }]));
    expect(mark().style.getPropertyValue("--hw-wait")).toBe("1600ms");
    act(() => root.unmount());
    root = createRoot(container);
    vi.spyOn(performance, "now").mockReturnValue(9000);
    act(() => root.render(<Handwritten text="Home" after={2000} delay={50} />));
    act(() => seen.at(-1)!([{ isIntersecting: true }]));
    expect(mark().style.getPropertyValue("--hw-wait")).toBe("50ms");
  });

  it("held, waits covered whatever is seen, and is written each time it is asked to, afresh when its words change", () => {
    const held = (play: boolean, text = "Add glow") => act(() => root.render(<Handwritten text={text} play={play} delay={180} />));
    held(false);
    expect(mark().dataset.write).toBe("waiting");
    // it watches nothing: its holder says when
    expect(seen).toEqual([]);
    held(true);
    expect(mark().dataset.write).toBe("written");
    expect(mark().style.getPropertyValue("--hw-wait")).toBe("180ms");
    // closed, it stays written while it folds away
    held(false);
    expect(mark().dataset.write).toBe("written");
    held(true, "No glow");
    expect(mark().dataset.write).toBe("written");
    expect(mark().textContent).toBe("No glow");
  });

  it("held, is simply there for a reader who asks for less motion", () => {
    reduced = true;
    act(() => root.render(<Handwritten text="Add glow" play />));
    expect(mark().dataset.write).toBe("plain");
  });
});
