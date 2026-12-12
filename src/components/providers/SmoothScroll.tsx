"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { setSmoothScroll } from "@/lib/motion/page-hold";

/** GSAP's own lag smoothing, put back when smooth scrolling stops. */
const LAG_SMOOTHING = [500, 33] as const;

/**
 * Whether a click follows a link that moves this window to another place on
 * this site, a part of this page (the Work page's contents) or another page:
 * a plain click on a link to this site's own address, opening here. A click
 * with a key held, or on a link that opens elsewhere or downloads, leaves the
 * page where it is.
 */
export function followsLinkHere(event: MouseEvent, here: string): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const link = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement && Boolean(node.href));
  if (!link || link.hasAttribute("download")) return false;
  if (link.target && link.target !== "_self") return false;
  return new URL(link.href).origin === new URL(here).origin;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Skip Lenis on touch/mobile devices (Samsung Android, iPhone, etc.)
    // Native scroll on mobile is already smooth and Lenis can conflict with
    // Android's hardware-accelerated touch scrolling, causing stuttering/freezing
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) {
      // Still sync GSAP ScrollTrigger with native scroll on mobile
      window.addEventListener("scroll", ScrollTrigger.update, { passive: true });
      return () => window.removeEventListener("scroll", ScrollTrigger.update);
    }

    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
    });

    // A click on a link here stops the glide before the browser moves.
    // Without it, a link to a part of the page (the Work page's contents,
    // #mobilefreemondays) clicked while the wheel's glide was still running
    // jumped there, and the glide's next frame pulled the page back: it took
    // a second click. Lenis's own stopInertiaOnNavigate is not enough: since
    // 1.3.29 it stops the glide for a link to another page only. Stopping
    // and starting Lenis clears its glide; one stopped already (the page held
    // under the phone menu) has none, and is left stopped.
    const stopForLink = (event: MouseEvent) => {
      if (lenis.isStopped || !followsLinkHere(event, window.location.href)) return;
      lenis.stop();
      lenis.start();
    };
    document.addEventListener("click", stopForLink, { capture: true });

    // Keep GSAP ScrollTrigger in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    // a sheet over the page (the phone menu) stops it while it is open
    setSmoothScroll(lenis);

    // Lenis moves on GSAP's clock, which then never skips ahead after a stall
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      document.removeEventListener("click", stopForLink, { capture: true });
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(...LAG_SMOOTHING);
      setSmoothScroll(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
