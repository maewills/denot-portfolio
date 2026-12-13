/**
 * The keeper, mounted once in the root layout: a link to a part of the page
 * leaves an entry with the router's state, the page's after each navigation,
 * and nothing is listened to once it is gone.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/work" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

import { HistoryKeeper } from "./HistoryKeeper";

const entry = (tree: string) => ({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree } });

/** Follows a plain link to `hash` without a click (a hash typed in the address bar), so only the keeper's own notes count. */
async function scrollTo(hash: string) {
  const changed = new Promise((resolve) => window.addEventListener("hashchange", resolve, { once: true }));
  location.hash = hash;
  await changed;
}

let root: Root;
let host: HTMLElement;
const draw = () => act(() => root.render(<HistoryKeeper />));

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  nav.pathname = "/work";
  history.replaceState(entry("work"), "", "/work");
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await draw();
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});

describe("HistoryKeeper", () => {
  it("draws nothing", () => {
    expect(host.childNodes).toHaveLength(0);
  });

  it("gives a link within the page the page's state", async () => {
    await scrollTo("small-worlds");
    expect(history.state).toEqual(entry("work"));
  });

  it("notes the new page's entry after each navigation", async () => {
    history.pushState(entry("cv"), "", "/cv");
    nav.pathname = "/cv";
    await draw();
    await scrollTo("experience");
    expect(history.state).toEqual(entry("cv"));
  });

  it("stops listening when it goes", async () => {
    await act(() => root.unmount());
    await scrollTo("small-worlds");
    expect(history.state ?? null).toBeNull();
    root = createRoot(host);
  });
});
