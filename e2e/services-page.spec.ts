import { expect, test } from "@playwright/test";

import { AnalyticsRecorder, acceptAll, stopLinkNavigation } from "./support/analytics";
import { hydrated } from "./support/settle";

/**
 * The Services page (src/app/services), against a production build: what a
 * crawler receives, the three offers and their facts, the ways to it from
 * the rest of the site, and the email that starts a project, counted as
 * contact_clicked.
 */

const TITLE = "Services | Websites, apps and digital experiences, Denot London";
const OFFERS = ["A website with character", "A small world of your own", "A site that needs some care"];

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
    expect(llms).toContain("- [A website with character](https://denot.app/services#website)");
  });
});

test.describe("the Services page, in a browser", () => {
  test("numbers its offers, sets their facts beside them on a desktop and under them on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/services");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Services");
    await expect(page.locator(".sv-offer h2")).toHaveText(OFFERS);
    const number = await page.locator(".sv-offer h2").first().evaluate((el) => getComputedStyle(el, "::before").content);
    expect(number).toContain("counter(offer");

    const side = async () => {
      const main = await page.locator("#website .sv-offer-main").boundingBox();
      const facts = await page.locator("#website .sv-facts").boundingBox();
      return { main: main!, facts: facts! };
    };
    const desk = await side();
    expect(desk.facts.x).toBeGreaterThan(desk.main.x + desk.main.width - 1);

    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await side();
    expect(phone.facts.y).toBeGreaterThan(phone.main.y + phone.main.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("links each example's work to its case study", async ({ page }) => {
    await page.goto("/services");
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
