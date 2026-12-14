import { expect, test, type Page } from "@playwright/test";

import { hydrated, risen } from "./support/settle";
import { returning } from "./support/visitor";

/**
 * Every piece of work has a case study of its own, at /work/<id>: the six
 * Selected Work studies (CaseStudyContent) and the rest of the work
 * (EntryStudyContent, src/components/case-study). The stand-in Notion
 * (e2e/support/fake-notion-data.mts) renames World Zombie Day: London to
 * Zombie Day London and files it under Small worlds and play.
 */

const panel = (page: Page) => page.locator("dialog[open]");
/** Figures client work never shows (src/lib/seo/site.test.ts keeps the same rule). */
const FIGURE = /\d+\s*%|\bNPS\b|\b\d{1,3},\d{3}\b/;
const CLIENT = ["google-retail-training", "waymo-learning-journeys", "learn-chromebook"];

test.describe("every piece of work's case study", { tag: "@smoke" }, () => {
  test("every plate on the Work page leads to a case study, which reads as a page of its own", async ({ page }) => {
    await page.goto("/work");
    const plates = await page.locator("article.pg-folio").evaluateAll((articles) =>
      articles.map((article) => ({
        id: article.id,
        name: article.querySelector(".pg-card-name")?.textContent ?? "",
        href: article.querySelector<HTMLAnchorElement>("a.btn")?.getAttribute("href"),
      })),
    );
    // six Selected Work studies, five more pieces of work, and the one that is in Notion alone (e2e/new-rows.spec.ts)
    expect(plates).toHaveLength(12);
    for (const plate of plates) expect(plate.href, plate.id).toBe(`/work/${plate.id}`);

    for (const plate of plates) {
      expect((await page.goto(plate.href!))!.status(), plate.id).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), plate.id).toHaveText(plate.name);
      await expect(page.locator('link[rel="canonical"]'), plate.id).toHaveAttribute("href", `https://denot.app/work/${plate.id}`);
      await expect(page.locator("dialog"), plate.id).toHaveCount(0);
    }
  });

  test("tells the work: its chapter, facts, pictures, what she did and what came of it", async ({ page }) => {
    await page.goto("/work/google-retail-training");
    const study = page.locator("main");
    await expect(study).toContainText("Case study · Learning journeys at scale");
    await expect(study.getByRole("heading", { level: 1 })).toHaveText("Google Retail Training");
    for (const heading of ["What I did", "What came of it"]) await expect(study.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    for (const fact of ["Learning programme", "Digital Experience Designer and Enablement Lead", "Google, via Quadmark", "Images: Google"]) await expect(study).toContainText(fact);
    // the same pictures as its plate, loaded
    const shot = study.getByRole("img", { name: /^Google Retail Training's home page/ });
    await shot.scrollIntoViewIfNeeded();
    await expect.poll(() => shot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    // and it goes back to its plate on the Work page
    await expect(page.getByRole("link", { name: "All work" })).toHaveAttribute("href", "/work#google-retail-training");
  });

  test("client work's case study stays low key: no client in its title or share card, no figures, and left out of search", async ({ page, request }) => {
    for (const slug of CLIENT) {
      await page.goto(`/work/${slug}`);
      const title = await page.title();
      expect(title, slug).toMatch(/^Learning (programme|journeys|platform): case study - Denot$/);
      const card = await page.locator('meta[property^="og:"], meta[name^="twitter:"]').evaluateAll((metas) => metas.map((m) => m.getAttribute("content")).join(" "));
      expect(`${title} ${card}`, slug).not.toMatch(/Google|Waymo|Chromebook|Quadmark/);
      await expect(page.locator('meta[name="robots"]'), slug).toHaveAttribute("content", /noindex/);
      expect(await page.locator("main").innerText(), slug).not.toMatch(FIGURE);
    }
    // the rest of the work is found like any case study
    await page.goto("/work/oracle-cards");
    await expect(page).toHaveTitle("The Sailor's Oracle: case study - Denot");
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<loc>https://denot.app/work/oracle-cards</loc>");
    for (const slug of CLIENT) expect(sitemap, slug).not.toContain(`/work/${slug}<`);
  });

  test("opens as a panel over the Work page, leads on to the next piece of work, and Back returns to the Work page", async ({ page }) => {
    await page.goto("/work");
    const read = page.locator("#oracle-cards").getByRole("link", { name: "Read the case study" });
    await risen(read);
    await read.click();
    await expect(page).toHaveURL(/\/work\/oracle-cards$/);
    await expect(panel(page).getByRole("heading", { level: 2, name: "The Sailor's Oracle" })).toBeVisible();
    await expect(panel(page).getByRole("link", { name: "Visit The Sailor's Oracle (opens in a new tab)" }).first()).toHaveAttribute(
      "href",
      "https://oracle.starboardmanifest.com/",
    );

    // the next in the Work page's order replaces it, so Back still closes the panel
    await panel(page).getByRole("link", { name: /^Next study: Zombie Day London/ }).click();
    await expect(page).toHaveURL(/\/work\/world-zombie-day-london$/);
    await expect(panel(page).getByRole("heading", { level: 2, name: "Zombie Day London" })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/work$/);
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  });

  test("the CV leads every line of its selected work to a case study", async ({ page, request }) => {
    await page.goto("/cv");
    const hrefs = await page.locator(".pg-cv-work h3 a").evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    expect(hrefs).toHaveLength(9);
    for (const href of hrefs) {
      expect(href).toMatch(/^\/work\/[a-z0-9-]+$/);
      expect((await request.get(href)).status(), href).toBe(200);
    }
  });

  test("llms.txt links each piece of work to its case study", async ({ request }) => {
    const text = await (await request.get("/llms.txt")).text();
    for (const slug of ["oracle-cards", "world-zombie-day-london", ...CLIENT]) expect(text, slug).toContain(`(https://denot.app/work/${slug})`);
    expect(text).not.toContain("/work#");
  });
});

/*
 * The panel closes with one press, however the reader came to it. A link
 * within the Work page (its contents, a chapter's heading) leaves a history
 * entry Next does not go back onto, and Back took two presses until that
 * entry was given the page's own (src/lib/browser/fragment-history.ts); a
 * double click on the panel's Back went Back twice, out of the Work page as
 * well (CaseStudyOverlay.tsx).
 */
test.describe("closing a case study's panel", () => {
  const back = (page: Page) => panel(page).getByRole("button", { name: /Back to all work/ });

  /** Every Back the page asks for, as Next's router.back() asks: history.back(). */
  async function countBacks(page: Page) {
    await page.addInitScript(() => {
      const backs = { count: 0 };
      (window as Window & { backs?: typeof backs }).backs = backs;
      const goBack = history.back.bind(history);
      history.back = () => {
        backs.count += 1;
        goBack();
      };
    });
  }
  const backs = (page: Page) => page.evaluate(() => (window as Window & { backs?: { count: number } }).backs!.count);

  /** The Work page, its contents' link to The Sailor's Oracle followed, and that plate's case study open over it. */
  async function openFromContents(page: Page) {
    await returning(page);
    await page.goto("/work");
    await hydrated(page);
    await page.locator('nav.pg-toc a[href="#oracle-cards"]').click();
    await expect(page).toHaveURL(/\/work#oracle-cards$/);
    const read = page.locator("#oracle-cards").getByRole("link", { name: "Read the case study" });
    await risen(read);
    await read.click();
    await expect(page).toHaveURL(/\/work\/oracle-cards$/);
    await expect(back(page)).toBeVisible();
  }

  // @smoke: it holds Next to marking its history entries as it did (docs/development.md)
  test("after a link within the Work page, one press of Back to all work closes it, at that plate", { tag: "@smoke" }, async ({ page }) => {
    await countBacks(page);
    await openFromContents(page);
    await back(page).click();
    await expect(panel(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/work#oracle-cards$/);
    expect(await backs(page)).toBe(1);
    await expect(page.locator("#oracle-cards")).toBeInViewport();
    // and the history still runs both ways: Forward opens it again
    await page.goForward();
    await expect(page).toHaveURL(/\/work\/oracle-cards$/);
    await expect(back(page)).toBeVisible();
  });

  test("after a link within the Work page, one press of the browser's Back closes it", async ({ page }) => {
    await openFromContents(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/work#oracle-cards$/);
    await expect(panel(page)).toHaveCount(0);
    // the next Back is the Work page as it opened, before the link
    await page.goBack();
    await expect(page).toHaveURL(/\/work$/);
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  });

  test("a double click on Back to all work goes Back once, and stays on the Work page", async ({ page }) => {
    await countBacks(page);
    await returning(page);
    // a page before the Work page, for a second Back to go to
    await page.goto("/about");
    await page.goto("/work");
    await hydrated(page);
    const read = page.locator("#oracle-cards").getByRole("link", { name: "Read the case study" });
    await risen(read);
    await read.click();
    await expect(back(page)).toBeVisible();

    await back(page).dblclick();
    expect(await backs(page)).toBe(1);
    await expect(page).toHaveURL(/\/work$/);
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
  });
});

test.describe("with JavaScript off", { tag: "@smoke" }, () => {
  test.use({ javaScriptEnabled: false });

  test("a piece of work's case study still reads in full", async ({ page }) => {
    await page.goto("/work/learn-chromebook");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Compute with Google");
    await expect(page.getByText("Comms strategy across notifications")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "What came of it" })).toBeVisible();
  });
});

/*
 * On the narrowest phone and the usual one, every case study keeps its links
 * and buttons inside the window, box and words: a long "Visit" link (The
 * Sailor's Oracle's ran past a 320px screen, its arrow past a 390px one)
 * wraps rather than runs off, and nothing scrolls sideways.
 */
test.describe("every case study on a phone", () => {
  for (const width of [320, 390]) {
    test(`keeps every link and button inside a ${width}px window`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript(() => window.localStorage.setItem("cookie-consent", "essential"));
      await page.goto("/work");
      const hrefs = await page.locator("article.pg-folio a.btn").evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
      expect(hrefs.length).toBeGreaterThan(10);
      for (const href of hrefs) {
        await page.goto(href);
        const past = await page.evaluate(() => {
          const right = document.documentElement.clientWidth;
          return [...document.querySelectorAll("main a, main button")]
            .filter((el) => el.checkVisibility() && !el.closest('[aria-hidden="true"]'))
            .flatMap((el) => {
              const name = (el.textContent ?? "").trim().slice(0, 40);
              // its box, and its words and arrow, which can run out of a box too narrow for them
              const words = document.createRange();
              words.selectNodeContents(el);
              return [el.getBoundingClientRect(), words.getBoundingClientRect()]
                .filter((box) => box.width > 0 && (box.left < -0.5 || box.right > right + 0.5))
                .slice(0, 1)
                .map((box) => `${name} (${Math.round(box.left)} to ${Math.round(box.right)})`);
            });
        });
        expect(past, href).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), href).toBe(true);
      }
    });
  }
});

test.describe("the visit button on a phone", () => {
  test("a site's name as long as \"Mobile Free Mondays\", and its arrow, fit one line at 375 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(() => window.localStorage.setItem("cookie-consent", "essential"));
    await page.goto("/work/mobilefreemondays");
    const visit = page.locator('main a[class*="visit"]').first();
    await expect(visit).toBeVisible({ timeout: 15_000 });
    const oneLine = (await visit.boundingBox())!.height;
    // the words the live site shows there (its Notion row names the site "Mobile Free Mondays")
    await visit.evaluate((el) => {
      el.querySelector("span")!.innerHTML = 'Visit Mobile Free <span style="display:inline-block">Mondays ↗</span>';
    });
    const box = (await visit.boundingBox())!;
    expect(box.height).toBe(oneLine);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
  });
});
