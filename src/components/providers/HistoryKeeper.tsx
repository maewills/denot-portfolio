"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { keepFragmentEntries, type FragmentHistory } from "@/lib/browser/fragment-history";

/**
 * Keeps every history entry one the router can step back to. Mounted once,
 * in the root layout: a link to a part of the page then leaves an entry Back
 * restores, so a case study's panel closes at the first press of Back, the
 * panel's own or the browser's (src/lib/browser/fragment-history.ts).
 */
export function HistoryKeeper() {
  const pathname = usePathname();
  const keeper = useRef<FragmentHistory | null>(null);

  useEffect(() => {
    const kept = keepFragmentEntries(window);
    keeper.current = kept;
    return () => {
      kept.stop();
      keeper.current = null;
    };
  }, []);

  // After each navigation the router has written the new page's entry.
  useEffect(() => {
    keeper.current?.remember();
  }, [pathname]);

  return null;
}
