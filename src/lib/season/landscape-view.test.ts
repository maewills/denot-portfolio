/**
 * Where the home page's landscapes are, as the glow's lightbulb sees them:
 * in view, how far off, which to take the visitor to, and where to land.
 */
import { describe, expect, it } from "vitest";

import { IN_VIEW, coverage, distance, inView, landingTop, landscapeToVisit } from "./landscape-view";

const H = 1000;

describe("coverage", () => {
  it("is the share of the window's height the span fills", () => {
    expect(coverage({ top: 0, bottom: H }, H)).toBe(1);
    expect(coverage({ top: -500, bottom: 2000 }, H)).toBe(1);
    expect(coverage({ top: 600, bottom: 3000 }, H)).toBe(0.4);
    expect(coverage({ top: -3000, bottom: 250 }, H)).toBe(0.25);
    expect(coverage({ top: H, bottom: 2 * H }, H)).toBe(0);
    expect(coverage({ top: -200, bottom: 0 }, H)).toBe(0);
    expect(coverage({ top: 0, bottom: 10 }, 0)).toBe(0);
  });
});

describe("inView", () => {
  it(`fills IN_VIEW (${IN_VIEW}) of the window, or shows whole`, () => {
    expect(inView({ top: 0, bottom: 900 }, H)).toBe(true);
    expect(inView({ top: 600, bottom: 3000 }, H)).toBe(true);
    expect(inView({ top: 601, bottom: 3000 }, H)).toBe(false);
    expect(inView({ top: -3000, bottom: 399 }, H)).toBe(false);
    // a short landscape wholly on screen is in view though it fills little
    expect(inView({ top: 400, bottom: 600 }, H)).toBe(true);
    // one not drawn never is
    expect(inView({ top: 300, bottom: 300 }, H)).toBe(false);
  });
});

describe("distance", () => {
  it("is how far the window must scroll for it to show, 0 once any of it does", () => {
    expect(distance({ top: 1500, bottom: 3000 }, H)).toBe(500);
    expect(distance({ top: -2000, bottom: -300 }, H)).toBe(300);
    expect(distance({ top: 999, bottom: 3000 }, H)).toBe(0);
    expect(distance({ top: -2000, bottom: 1 }, H)).toBe(0);
  });
});

describe("landscapeToVisit", () => {
  const hero = (scrolled: number) => ({ top: -scrolled, bottom: 900 - scrolled });
  const band = (scrolled: number) => ({ top: 4000 - scrolled, bottom: 7000 - scrolled });

  it("stays put while one is in view", () => {
    expect(landscapeToVisit([hero(0), band(0)], H)).toBeNull();
    expect(landscapeToVisit([hero(5000), band(5000)], H)).toBeNull();
  });

  it("takes the visitor to the nearer one", () => {
    // just past the hero
    expect(landscapeToVisit([hero(1500), band(1500)], H)).toBe(0);
    // nearer the band
    expect(landscapeToVisit([hero(2900), band(2900)], H)).toBe(1);
    // below the band, it is the band
    expect(landscapeToVisit([hero(9000), band(9000)], H)).toBe(1);
  });

  it("takes the first of two as near, and passes over one not drawn", () => {
    expect(landscapeToVisit([{ top: -1100, bottom: -100 }, { top: 1100, bottom: 2000 }], H)).toBe(0);
    expect(landscapeToVisit([{ top: 0, bottom: 0 }, { top: 3000, bottom: 4000 }], H)).toBe(1);
    expect(landscapeToVisit([], H)).toBeNull();
  });
});

describe("landingTop", () => {
  it("puts the landscape's top edge under the bar, never above the top of the page", () => {
    expect(landingTop({ top: 2000, bottom: 4000 }, 1000, 64)).toBe(2936);
    expect(landingTop({ top: -1000, bottom: -100 }, 1000, 64)).toBe(0);
    expect(landingTop({ top: 10.4, bottom: 500 }, 0, 0)).toBe(10);
  });
});
