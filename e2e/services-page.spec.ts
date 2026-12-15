import { expect, test } from "@playwright/test";

import { AnalyticsRecorder, acceptAll, stopLinkNavigation } from "./support/analytics";
import { hydrated } from "./support/settle";

/**
 * The Services page (src/app/services), against a production build: what a
 * crawler receives, the three offers and their facts, the ways to it from
 * the rest of the site, and the email that starts a project, counted as
 * contact_clicked.
 */

const TITLE = "Services | Websites, apps, and digital experiences, Denot London";
const OFFERS = ["Custom websites", "Apps and interactive experiences", "Website improvements"];

/** Every JSON-LD block in a page's HTML, parsed. */
const jsonLd = (html: string): { "@type"?: string; itemListElement?: { itemOffered: { name: string } }[] }[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test.describe("the Services page", { tag: "@smoke" }, () => {
  test("says what it offers in its raw HTML, titled and described as written", async ({ request }) => {
    const response = await request.get("/services");
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
    expect(html).toContain(`<title>${TITLE}</title>`);
    expect(html).toContain('<link rel="canonical" href="https://denot.app/services"/>');
    expect(html).toContain("Custom websites, small apps, interactive experiences, and thoughtful site improvements from a London design studio.");
    for (const offer of OFFERS) expect(html).toContain(offer);
    expect(html).toContain("from £5,000");
    const catalog = jsonLd(html).find((block) => block["@type"] === "OfferCatalog");
    expect(catalog?.itemListElement?.map((offer) => offer.itemOffered.name)).toEqual(OFFERS);
  });

  test("is in the sitemap and in llms.txt", async ({ request }) => {
    expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>https://denot.app/services</loc>");
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain(`[${TITLE}](https://denot.app/services)`);
    expect(llms).toContain("- [Custom websites](https://denot.app/services#website)");
  });
});

test.describe("the Services page, in a browser", () => {
  test("sets its offers and smaller projects centred in one column, a flourish between each, and folds what you get shut until it is opened", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/services");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Services");
    await expect(page.locator(".sv-offer h2")).toHaveText(OFFERS);
    const number = await page.locator(".sv-offer h2").first().evaluate((el) => getComputedStyle(el, "::before").content);
    expect(number).toContain("counter(offer");

    // one column, each centred on the page, one under the other
    const box = (selector: string) => page.locator(selector).boundingBox().then((b) => b!);
    const blocks = await Promise.all(["#website", "#product", "#care", ".sv-small"].map(box));
    for (const [i, b] of blocks.entries()) {
      expect(Math.abs(b.x + b.width / 2 - 720), `block ${i} centred`).toBeLessThan(2);
      if (i) expect(b.y).toBeGreaterThan(blocks[i - 1].y + blocks[i - 1].height - 1);
    }
    await expect(page.locator(".sv-header h1")).toHaveCSS("text-align", "center");
    await expect(page.locator("#website h2")).toHaveCSS("text-align", "center");
    // the flourish between each, and none before the first
    const flourish = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el, "::before").maskImage || getComputedStyle(el, "::before").webkitMaskImage);
    for (const selector of ["#product", "#care", ".sv-small"]) expect(await flourish(selector)).toContain("svg");
    expect(await flourish("#website")).toBe("none");
    // the facts side by side in one strip
    const tops = await page.locator("#website .sv-facts > div").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tops[0]).toBe(tops[1]);

    // what you get is shut, and opens by keyboard
    const website = page.locator("#website");
    const list = website.locator(".sv-get");
    await expect(list).toBeHidden();
    const button = website.locator("summary");
    await expect(button).toHaveText("What you get");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(list).toBeVisible();
    await expect(list.locator("li")).toHaveCount(6);
    await expect(website.locator(".sv-example a")).toHaveText("The Dead Good Club");
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("centres What you get on its words alone, leaves the smaller slips bare with a flourish under them, and centres the sections below", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/services");
    const middle = (b: { x: number; width: number } | null) => b!.x + b!.width / 2;

    // What you get: its words, and their pencil line, on the page's middle, with no mark beside them
    for (const id of ["website", "product", "care"]) {
      const summary = page.locator(`#${id} summary`);
      await expect(summary.locator("> *")).toHaveCount(1);
      expect(Math.abs(middle(await summary.locator(".sv-fold-words").boundingBox()) - 720), id).toBeLessThan(2);
    }

    // the smaller slips: no corner sprig, and the flourish centred under them
    for (const pseudo of ["::before", "::after"]) {
      const masks = await page.locator(".sv-card").evaluateAll((all, p) => all.map((el) => getComputedStyle(el, p).content), pseudo);
      expect(masks.every((c) => c === "none" || c === "normal")).toBe(true);
    }
    const under = await page.locator(".sv-small").evaluate((el) => {
      const after = getComputedStyle(el, "::after");
      return { mask: after.maskImage || after.webkitMaskImage, width: parseFloat(after.width), marginLeft: parseFloat(after.marginLeft), marginRight: parseFloat(after.marginRight) };
    });
    expect(under.mask).toContain("svg");
    expect(Math.abs(under.marginLeft - under.marginRight)).toBeLessThan(1);

    // Other services, How it works and Why me: centred headings over centred
    // columns, whose words read from the left, as the About page's do
    for (const id of ["other-ways", "how-it-goes", "why-me"]) {
      const section = page.locator(`section[aria-labelledby="${id}"]`);
      await expect(section.locator("h2")).toHaveCSS("text-align", "center");
      expect(Math.abs(middle(await section.locator("h2").boundingBox()) - 720), id).toBeLessThan(2);
    }
    for (const selector of [".sv-steps", ".sv-why"]) {
      expect(Math.abs(middle(await page.locator(selector).boundingBox()) - 720), selector).toBeLessThan(2);
    }
    for (const selector of [".sv-step .sv-item-name", ".sv-step .sv-item-text", ".sv-why .pg-body", ".sv-offer-body .pg-body", ".sv-small .pg-body", ".sv-card", ".sv-start .pg-body"]) {
      const aligns = await page.locator(selector).evaluateAll((all) => all.map((el) => getComputedStyle(el).textAlign));
      expect(aligns.length, selector).toBeGreaterThan(0);
      for (const a of aligns) expect(a, selector).toBe("left");
    }
    // each step's name sits beside its numeral, its words under the name
    const step = await page.locator(".sv-step").first().evaluate((el) => {
      const name = el.querySelector(".sv-item-name")!.getBoundingClientRect();
      const words = el.querySelector(".sv-item-text")!.getBoundingClientRect();
      return { nameLeft: name.left, wordsLeft: words.left, stepLeft: el.getBoundingClientRect().left };
    });
    expect(step.nameLeft).toBeGreaterThan(step.stepLeft + 10);
    expect(Math.abs(step.nameLeft - step.wordsLeft)).toBeLessThan(1);
    // the smaller projects in one column, one slip under the other
    const slips = await page.locator(".sv-card").evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map((r) => ({ left: Math.round(r.left), top: r.top, bottom: r.bottom })));
    expect(new Set(slips.map((s) => s.left)).size).toBe(1);
    for (let i = 1; i < slips.length; i++) expect(slips[i].top).toBeGreaterThanOrEqual(slips[i - 1].bottom - 1);
    // Other services: its column is centred on the page, but its lines read
    // from the left, the numeral beside each name on the margin line
    const column = await page.locator(".sv-reading-wrap").boundingBox();
    expect(Math.abs(middle(column) - 720)).toBeLessThan(2);
    expect(await page.locator(".sv-reading").evaluate((el) => getComputedStyle(el, "::before").display)).not.toBe("none");
    const lefts = await page.locator(".sv-reading-item .sv-item-name, .sv-reading-item .sv-item-text").evaluateAll((all) =>
      all.map((el) => ({ align: getComputedStyle(el).textAlign, left: Math.round(el.getBoundingClientRect().left) })),
    );
    expect(lefts.length).toBe(10);
    for (const { align } of lefts) expect(align).toBe("left");
    expect(new Set(lefts.map(({ left }) => left)).size).toBe(1);

    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("links each example's work to its case study", async ({ page }) => {
    await page.goto("/services");
    for (const id of ["website", "product"]) await page.locator(`#${id} summary`).click();
    await expect(page.locator("#product .sv-example a")).toHaveText(["Starboard Manifest", "Sea-Buddies", "AI Writing Tells"]);
    await page.locator("#website .sv-example a", { hasText: "The Dead Good Club" }).click();
    await expect(page).toHaveURL(/\/work\/deadgoodclub$/);
  });

  test("is reached from the footer on every page and from the nav's badge", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");
    await expect(page.locator('[role="contentinfo"] a[href="/services"]')).toHaveText("Services");
    const badge = page.locator("nav a.nav-badge");
    await expect(badge).toHaveText("Available for new work");
    await badge.click();
    await expect(page).toHaveURL(/\/services$/);
  });

  test("starts a project by email, counted as contact_clicked from the page", async ({ page }) => {
    const rec = await AnalyticsRecorder.attach(page);
    await page.goto("/services");
    await acceptAll(page);
    await hydrated(page);
    await stopLinkNavigation(page);
    const button = page.locator(".sv-start a.btn-primary");
    await expect(button).toHaveAttribute("href", "mailto:hello@denot.app");
    await button.click();
    await expect.poll(() => rec.posthogEvent("contact_clicked")?.properties).toMatchObject({ method: "email", location: "services", label: "email address" });
  });
});
