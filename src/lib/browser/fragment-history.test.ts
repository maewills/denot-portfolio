/**
 * A link to a part of the page leaves a history entry the router can step
 * back to: the entry it was made from lends it its state, so Back from a case
 * study's panel restores the page under it at the first press.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { isRouterEntry, keepFragmentEntries, type FragmentHistory } from "./fragment-history";

/** An entry as Next.js's app router writes one: its mark and the tree it shows. */
const entry = (tree: string) => ({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree } });

/** The next event of `type` on the window. */
const next = (type: "hashchange" | "popstate") =>
  new Promise<PopStateEvent | HashChangeEvent>((resolve) => window.addEventListener(type, (event) => resolve(event as PopStateEvent), { once: true }));

/** Follows a plain link to `hash`, as the browser does: a new entry, then the hash changes. */
async function follow(hash: string) {
  const link = document.body.appendChild(Object.assign(document.createElement("a"), { href: hash }));
  const changed = next("hashchange");
  link.click();
  await changed;
  link.remove();
}

/** Back, and the state the entry it lands on holds. */
async function back(): Promise<unknown> {
  const popped = next("popstate");
  history.back();
  return ((await popped) as PopStateEvent).state;
}

let keeper: FragmentHistory | null = null;

beforeEach(() => {
  // the Work page, as the router wrote its entry
  history.replaceState(entry("work"), "", "/work");
});

afterEach(() => {
  keeper?.stop();
  keeper = null;
});

describe("isRouterEntry", () => {
  it("knows the router's entries by its mark, and nothing else", () => {
    expect(isRouterEntry(entry("work"))).toBe(true);
    expect(isRouterEntry(null)).toBe(false);
    expect(isRouterEntry({})).toBe(false);
    expect(isRouterEntry({ __NA: "yes" })).toBe(false);
    expect(isRouterEntry("work")).toBe(false);
  });
});

describe("a link to a part of the page", () => {
  it("leaves an entry with no state of its own, without the keeper: the one the router passed over", async () => {
    await follow("#zero-to-one");
    expect(location.pathname + location.hash).toBe("/work#zero-to-one");
    expect(history.state ?? null).toBeNull();
  });

  it("is given the state of the entry it left", async () => {
    keeper = keepFragmentEntries(window);
    await follow("#zero-to-one");
    expect(location.pathname + location.hash).toBe("/work#zero-to-one");
    expect(history.state).toEqual(entry("work"));
  });

  it("so Back from a panel opened after it lands on an entry the router restores", async () => {
    keeper = keepFragmentEntries(window);
    await follow("#zero-to-one");
    // a case study opened over the page, as the router pushes it
    history.pushState(entry("work, with the panel"), "", "/work/starboard");
    expect(await back()).toEqual(entry("work"));
    expect(location.pathname + location.hash).toBe("/work#zero-to-one");
  });

  it("takes the state of the page it is on after a navigation, once that is remembered", async () => {
    keeper = keepFragmentEntries(window);
    history.pushState(entry("cv"), "", "/cv");
    keeper.remember();
    await follow("#experience");
    expect(history.state).toEqual(entry("cv"));
  });

  it("takes the state of the entry it leaves, noted as the link is clicked", async () => {
    keeper = keepFragmentEntries(window);
    // the router moved on with nobody telling the keeper; the click notes where it is now
    history.pushState(entry("cv"), "", "/cv");
    await follow("#experience");
    expect(history.state).toEqual(entry("cv"));
  });

  it("gives no page another page's state", async () => {
    keeper = keepFragmentEntries(window);
    // a page the router never wrote an entry for, and a part of it scrolled to
    history.pushState(null, "", "/cv");
    const changed = next("hashchange");
    location.hash = "experience";
    await changed;
    expect(history.state ?? null).toBeNull();
  });

  it("leaves an entry that has a state of its own as it is", async () => {
    keeper = keepFragmentEntries(window);
    history.pushState(entry("work, at a chapter"), "", "/work#small-worlds");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(history.state).toEqual(entry("work, at a chapter"));
  });

  it("is left alone once the keeper has stopped", async () => {
    keeper = keepFragmentEntries(window);
    keeper.stop();
    keeper = null;
    await follow("#zero-to-one");
    expect(history.state ?? null).toBeNull();
  });
});
