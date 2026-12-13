/**
 * History entries for links to a part of the page.
 *
 * Next.js keeps its router's state in each history entry it writes, and a
 * step back or forward onto an entry without that state does nothing
 * (`handlePopState` in next/dist/client/components/app-router.js returns at
 * once): the address changes and the page stays as it was. A plain link to a
 * part of the page (`<a href="#…">`: the Work page's contents, the skip link,
 * a Notion page's table of contents) is followed by the browser itself, and
 * the entry it makes holds no state. So a case study opened as a panel after one of
 * those links took two presses of Back to close: the first went back to the
 * contents link's entry, which Next passed over, and only the second reached
 * an entry it could restore.
 *
 * Here each such entry is given the state of the entry it was made from. A
 * link to a part of the page stays on the page, so its entry shows what the
 * page did and holds the same tree, and Back from a panel restores the page
 * under it.
 */

/** Whether a history entry was written by Next.js's app router (its own mark, `__NA`). */
export function isRouterEntry(state: unknown): state is Record<string, unknown> {
  return typeof state === "object" && state !== null && (state as { __NA?: unknown }).__NA === true;
}

/** The page an address shows, apart from the part of it scrolled to. */
const routeOf = (location: Location) => location.pathname + location.search;

export type FragmentHistory = {
  /** Notes the current entry's state, to give to the next link within the page. Call it after each navigation. */
  remember: () => void;
  /** Stops listening. */
  stop: () => void;
};

/**
 * Gives every entry a link within the page makes the router's state, from the
 * moment it is called. The entry a link leaves is noted as the click begins,
 * before the browser follows the link, and on every step back or forward.
 */
export function keepFragmentEntries(win: Window): FragmentHistory {
  let last: { state: Record<string, unknown>; route: string } | null = null;

  const remember = () => {
    const state: unknown = win.history.state;
    if (isRouterEntry(state)) last = { state, route: routeOf(win.location) };
  };

  // The new entry is in place by the time the hash has changed. Only an entry
  // for the page the state came from takes it: a link elsewhere is the router's.
  const onHashChange = () => {
    if (win.history.state == null && last && last.route === routeOf(win.location)) {
      win.history.replaceState(last.state, "", win.location.href);
    }
    remember();
  };

  remember();
  win.document.addEventListener("click", remember, true);
  win.addEventListener("popstate", remember);
  win.addEventListener("hashchange", onHashChange);

  return {
    remember,
    stop() {
      win.document.removeEventListener("click", remember, true);
      win.removeEventListener("popstate", remember);
      win.removeEventListener("hashchange", onHashChange);
    },
  };
}
