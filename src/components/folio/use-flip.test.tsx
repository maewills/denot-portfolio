/**
 * The page-turn engine (use-flip.ts). Under a drag: where a page let go in
 * mid-air comes to rest. A flick turns it, a page held still and let go
 * falls where it is, however fast it was brought there. While a page turns:
 * a click, key or numeral asked for then is made once it has landed. And the
 * corner lift that shows a page turns ends the moment the reader comes to
 * the book, so nothing they press finds a picture of the page.
 */
import { act, useImperativeHandle, useState, type Ref } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LeafHandle } from "./PageLeaf";
import { FLICK_WITHIN_MS, type TurnMethod } from "./flip-math";
import { useFlip } from "./use-flip";

/** A book two pages wide: a page is 720px, and a full turn is a drag of 1080px. */
const BOOK_WIDTH = 1440;
const WORKS = 3;

const turned = vi.fn<(index: number, method: TurnMethod) => void>();
/** Every pose the page in the air was given. */
let poses: number[] = [];

function Leaf({ ref }: { ref: Ref<LeafHandle> }) {
  useImperativeHandle(ref, () => ({ set: (progress: number) => void poses.push(progress) }), []);
  return <div data-leaf />;
}

/**
 * The book as Folio wires it, open at the middle work, so a page turns either
 * way, with the controls under it: the next arrow, the first numeral, and the
 * corner lift's cue.
 */
function Book({ reducedMotion = false, works = WORKS, start = 1 }: { reducedMotion?: boolean; works?: number; start?: number }) {
  const [index, setIndex] = useState(start);
  const { book, staged, leaf, turn, goTo, peek, bookHandlers } = useFlip({ count: works, index, setIndex, reducedMotion, onTurned: turned });
  return (
    <>
      <div ref={book} data-book data-index={index} tabIndex={0} {...bookHandlers}>
        {staged && <Leaf ref={leaf} />}
      </div>
      <button type="button" data-next onClick={() => turn(1, "nav")} />
      <button type="button" data-first onClick={() => goTo(0, "nav")} />
      <button type="button" data-peek onClick={peek} />
    </>
  );
}

let host: HTMLDivElement;
let root: Root;
/** The clock the pointer's events are stamped with (ms). */
let clock = 0;

const book = () => host.querySelector<HTMLElement>("[data-book]")!;
const at = () => Number(book().dataset.index);
const inTheAir = () => host.querySelector("[data-leaf]") !== null;

/** A pointer event on the book at `x`, `after` ms on from the last one. */
function pointer(type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", x: number, after = 0) {
  clock += after;
  const event = new PointerEvent(type, { bubbles: true, clientX: x, clientY: 450, pointerId: 1, button: 0 });
  Object.defineProperty(event, "timeStamp", { value: clock });
  return act(() => {
    book().dispatchEvent(event);
  });
}

/** Presses at `from` and drags to `to` (fractions of the book's width) in `steps` moves, 8ms apart. */
async function dragTo(from: number, to: number, steps: number) {
  await pointer("pointerdown", from * BOOK_WIDTH);
  for (let step = 1; step <= steps; step++) {
    await pointer("pointermove", (from + ((to - from) * step) / steps) * BOOK_WIDTH, 8);
  }
}

/** Lets the page come to rest. */
const settle = () =>
  act(() => {
    vi.advanceTimersByTime(1_500);
  });

/** Lets `pages` turns come to rest, one after another: each starts once the last has been drawn. */
async function settlePages(pages: number) {
  for (let page = 0; page < pages; page++) await settle();
}

/** A click on the book at `x`, a fraction of its width (the right half turns forward). */
const clickAt = (x: number) =>
  act(() => {
    book().dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x * BOOK_WIDTH }));
  });

/** One of the controls under the book. */
const control = (name: "next" | "first" | "peek") =>
  act(() => {
    host.querySelector<HTMLButtonElement>(`[data-${name}]`)!.click();
  });

/** Lays the book out as jsdom cannot: its width. */
function measure() {
  Object.defineProperty(book(), "clientWidth", { configurable: true, value: BOOK_WIDTH });
  book().getBoundingClientRect = () => ({ left: 0, width: BOOK_WIDTH }) as DOMRect;
}

/** A book of `works` open at `start`, drawn afresh. */
async function open(works: number, start: number) {
  await act(() => root.render(<Book key={`${works}:${start}`} works={works} start={start} />));
  measure();
}

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
  clock = 1_000;
  poses = [];
  turned.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(() => root.render(<Book />));
  // jsdom lays nothing out: give the book its width.
  measure();
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("a page let go in mid-air", () => {
  it("a nudge let go as it moves is a flick: the page turns", async () => {
    await dragTo(0.9, 0.86, 4); // 58px in 32ms, a twentieth of the way
    expect(inTheAir()).toBe(true);
    expect(poses.at(-1)).toBeCloseTo(0.053, 2);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(2);
    expect(inTheAir()).toBe(false);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("the same nudge, held still and then let go, falls back: it carries no flick", async () => {
    await dragTo(0.9, 0.86, 4);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, 150);
    await settle();
    expect(at()).toBe(1);
    expect(inTheAir()).toBe(false);
    expect(poses.at(-1)).toBe(0);
    expect(turned).not.toHaveBeenCalled();
  });

  it("it is still a flick up to the rest that ends one, and not after", async () => {
    await dragTo(0.9, 0.86, 4);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, FLICK_WITHIN_MS);
    await settle();
    expect(at()).toBe(2);

    await dragTo(0.1, 0.14, 4); // and back the same way, let go a moment later
    await pointer("pointerup", 0.14 * BOOK_WIDTH, FLICK_WITHIN_MS + 1);
    await settle();
    expect(at()).toBe(2);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page brought more than a third of the way and held there turns without one", async () => {
    await dragTo(0.9, 0.5, 12); // 576px of 1080
    await pointer("pointerup", 0.5 * BOOK_WIDTH, 400);
    await settle();
    expect(at()).toBe(2);
    expect(poses.at(-1)).toBe(1);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page being taken back as it is let go falls back; held still first, it turns", async () => {
    await dragTo(0.9, 0.4, 12);
    await pointer("pointermove", 0.44 * BOOK_WIDTH, 8); // 58px back in 8ms
    await pointer("pointerup", 0.44 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(1);

    await dragTo(0.9, 0.4, 12);
    await pointer("pointermove", 0.44 * BOOK_WIDTH, 8);
    await pointer("pointerup", 0.44 * BOOK_WIDTH, 300);
    await settle();
    expect(at()).toBe(2);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page turning back follows the same rule", async () => {
    await dragTo(0.1, 0.14, 4); // rightwards: back to the work before
    await pointer("pointerup", 0.14 * BOOK_WIDTH, 150);
    await settle();
    expect(at()).toBe(1);
    expect(poses.at(-1)).toBe(1);

    await dragTo(0.1, 0.14, 4);
    await pointer("pointerup", 0.14 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(0);
    expect(turned.mock.calls).toEqual([[0, "drag"]]);
  });

  it("a drag the browser takes away (a cancel) falls back, flick or not", async () => {
    await dragTo(0.9, 0.5, 12);
    await pointer("pointercancel", 0.5 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(1);
    expect(turned).not.toHaveBeenCalled();
  });
});

describe("the click after a drag", () => {
  const click = (x: number) =>
    act(() => {
      book().dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x }));
    });

  it("the click a drag ends with is swallowed, and the next one turns a page", async () => {
    await dragTo(0.9, 0.3, 12);
    await pointer("pointerup", 0.3 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(2);
    await click(0.2 * BOOK_WIDTH);
    expect(at()).toBe(2);
    await click(0.2 * BOOK_WIDTH);
    await settle();
    expect(at()).toBe(1);
  });

  it("with reduced motion, a drag turns at once and, let go off the book, swallows no later click", async () => {
    await act(() => root.render(<Book reducedMotion />));
    await dragTo(0.9, 0.8, 3);
    expect(at()).toBe(2);
    // the pointer is let go elsewhere: the book hears no click from it
    await act(() => {
      vi.advanceTimersByTime(100);
    });
    await click(0.2 * BOOK_WIDTH);
    await settle();
    expect(at()).toBe(1);
  });
});

describe("a turn asked for while a page is in the air", () => {
  it("is made once the page has landed: every click counts", async () => {
    await open(5, 0);
    await clickAt(0.9);
    expect(inTheAir()).toBe(true);
    await clickAt(0.9);
    await clickAt(0.9);
    await settlePages(3);
    expect(at()).toBe(3);
    expect(turned.mock.calls).toEqual([
      [1, "click"],
      [2, "click"],
      [3, "click"],
    ]);
  });

  it("one the other way brings the page back once it has landed", async () => {
    await clickAt(0.9);
    await clickAt(0.2);
    await settlePages(2);
    expect(at()).toBe(1);
    expect(turned.mock.calls).toEqual([
      [2, "click"],
      [1, "click"],
    ]);
  });

  it("stops at the last page", async () => {
    await clickAt(0.9);
    await clickAt(0.9);
    await clickAt(0.9);
    await settlePages(2);
    expect(at()).toBe(2);
    expect(turned).toHaveBeenCalledTimes(1);
  });

  it("from the arrows and the numerals too, each reported as it was made", async () => {
    await control("next");
    expect(inTheAir()).toBe(true);
    // a numeral pressed mid-turn: to the first work, once this page is down
    await control("first");
    await settlePages(3);
    expect(at()).toBe(0);
    expect(turned.mock.calls).toEqual([
      [2, "nav"],
      [1, "nav"],
      [0, "nav"],
    ]);
  });
});

describe("the corner lift", () => {
  beforeEach(() => open(WORKS, 0));

  /** Records, as `event` reaches the document (after the book's own handlers), whether a page was in the air. */
  function inTheAirAfter(type: string): () => boolean | null {
    let seen: boolean | null = null;
    document.addEventListener(type, () => void (seen = inTheAir()), { once: true });
    return () => seen;
  }

  it("lifts the first page's corner, and lets it fall without turning", async () => {
    await control("peek");
    expect(inTheAir()).toBe(true);
    await settle();
    expect(inTheAir()).toBe(false);
    expect(at()).toBe(0);
    expect(turned).not.toHaveBeenCalled();
  });

  it("ends the moment a pointer comes onto the book, before that event is done", async () => {
    await control("peek");
    const seen = inTheAirAfter("pointerover");
    await act(() => {
      book().dispatchEvent(new PointerEvent("pointerover", { bubbles: true, relatedTarget: document.body }));
    });
    expect(seen()).toBe(false);
    expect(at()).toBe(0);
    expect(turned).not.toHaveBeenCalled();
  });

  it("ends as a finger comes down on the book, before the press is answered", async () => {
    await control("peek");
    const seen = inTheAirAfter("pointerdown");
    await pointer("pointerdown", 0.5 * BOOK_WIDTH);
    expect(seen()).toBe(false);
    await pointer("pointerup", 0.5 * BOOK_WIDTH, 80);
    expect(at()).toBe(0);
  });

  it("is not lifted with the keyboard in the book", async () => {
    await act(() => book().focus());
    await control("peek");
    expect(inTheAir()).toBe(false);
  });

  it("gives way to a turn the reader makes", async () => {
    await control("peek");
    await clickAt(0.9);
    await settle();
    expect(at()).toBe(1);
    expect(turned.mock.calls).toEqual([[1, "click"]]);
  });
});
