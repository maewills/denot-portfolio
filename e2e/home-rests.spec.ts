/**
 * The home page lets a phone rest: what moves only while it is on screen
 * moves only then, and what moves for as long as it is on screen moves on
 * the graphics chip alone.
 *
 * Until 14 December 2026 the hero's night (HauntedScene.tsx, a WebGL canvas
 * of stars, mist and drifting lights) drew every frame from the moment the
 * page opened, however far down the visitor had scrolled, and the glow's
 * bulb breathed by redrawing its drop-shadows every frame while a landscape
 * was in view: together they made the page stutter as a phone scrolled it.
 */
import { expect, test, type Page } from "@playwright/test";
import { bulb } from "./support/seasons";
import { frames, hydrated } from "./support/settle";
import { returning } from "./support/visitor";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

/** Counts every WebGL draw call the page makes, on any canvas, from its first script on. */
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __draws: number };
    w.__draws = 0;
    for (const Context of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!Context) continue;
      for (const name of ["drawArrays", "drawElements"] as const) {
        const own = Context.prototype[name] as (...args: unknown[]) => void;
        Context.prototype[name] = function (this: unknown, ...args: unknown[]) {
          w.__draws++;
          return own.apply(this, args);
        } as never;
      }
    }
  });
}

const draws = (page: Page) => page.evaluate(() => (window as unknown as { __draws: number }).__draws);

/** Scrolls to `y`, then waits for the page to have drawn a few frames there. */
async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await frames(page, 4);
}

test.describe("the home page on a phone", () => {
  test("draws the hero's night only while it is on screen", async ({ page }) => {
    await countDraws(page);
    await returning(page);
    await page.goto("/");
    await hydrated(page);
    // the night is drawn on the hero, frame after frame
    await expect.poll(() => draws(page), { timeout: 15_000 }).toBeGreaterThan(0);
    const before = await draws(page);
    await frames(page, 10);
    expect(await draws(page)).toBeGreaterThan(before);

    // scrolled well past the hero, it rests: not one draw in twenty frames
    const band = await page.locator("#about").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await scrollTo(page, band);
    const resting = await draws(page);
    await frames(page, 20);
    expect(await draws(page)).toBe(resting);

    // and wakes as the hero comes back
    await scrollTo(page, 0);
    const woken = await draws(page);
    await frames(page, 10);
    expect(await draws(page)).toBeGreaterThan(woken);
  });

  test("the glow's bulb breathes on the graphics chip alone: its looping animations move only opacity and scale", async ({ page }) => {
    await returning(page, {}, { season: "autumn" });
    await page.goto("/");
    const festive = bulb(page);
    await expect(festive).toHaveAttribute("data-on-landscape", "", { timeout: 15_000 });
    /** Every looping animation on the bulb: its name and what its keyframes move. */
    const looping = () =>
      festive.evaluate((button) =>
        button.getAnimations({ subtree: true }).flatMap((run) => {
          const effect = run.effect as KeyframeEffect;
          if (effect.getTiming().iterations !== Infinity) return [];
          const moved = new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)));
          for (const own of ["offset", "computedOffset", "easing", "composite"]) moved.delete(own);
          return [{ name: (run as CSSAnimation).animationName, moved: [...moved] }];
        }),
      );
    // off, on the hero
    const off = await looping();
    expect(off.map(({ name }) => name)).toEqual(["festive-breathe-off"]);
    // on, and on the band
    await festive.evaluate((button: HTMLElement) => button.click());
    await expect(festive).toHaveAttribute("aria-checked", "true");
    const band = await page.locator("#about").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await scrollTo(page, band + 200);
    await expect(festive).toHaveAttribute("data-on-landscape", "");
    const on = await looping();
    expect(on.map(({ name }) => name)).toEqual(["festive-breathe-on"]);
    // opacity and scale alone: what the chip moves with no repaint (the breath swells, since the owner asked for a bigger one)
    for (const { name, moved } of [...off, ...on]) expect(moved.sort(), name).toEqual(["opacity", "scale"]);
  });
});
