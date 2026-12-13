// @vitest-environment node
/**
 * The frames whose words in Notion describe the file their picture replaced
 * (./stale-shots.ts): only a new picture is named, never the code's own
 * file uploaded again, and a picture that can't be read is named to be
 * looked at.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock("@/lib/notion/client", () => ({
  everyRow: vi.fn(async () => client.rows),
  queryDataSource: vi.fn(),
}));

import { findEntry } from "@/lib/site/portfolio";
import { findProject } from "@/lib/site/projects";
import type { NotionClient } from "@/lib/notion/client";
import { lookApart, SAME_PICTURE, staleShots } from "./stale-shots";

const workFile = (src: string) => readFileSync(path.join(process.cwd(), "public", src));
const addressOf = (name: string) => `https://files.example/${name}?X-Amz-Signature=x`;

/** A Work row as Notion lists it, with its Text and the pictures uploaded. */
const work = (slug: string, text: string, uploads: { desktop?: string; phone?: string }) => ({
  object: "page",
  id: `row-${slug}`,
  created_time: "2026-10-01T00:00:00.000Z",
  last_edited_time: "2026-12-08T00:00:00.000Z",
  properties: {
    Title: { type: "title", title: [{ plain_text: slug }] },
    Kind: { type: "select", select: { name: "Work" } },
    Published: { type: "checkbox", checkbox: true },
    Slug: { type: "rich_text", rich_text: [{ plain_text: slug }] },
    Text: { type: "rich_text", rich_text: [{ plain_text: text }] },
    "Desktop Image": { type: "files", files: uploads.desktop ? [{ name: uploads.desktop, type: "file", file: { url: addressOf(uploads.desktop), expiry_time: "2026-12-08T01:00:00.000Z" } }] : [] },
    "Mobile Image": { type: "files", files: uploads.phone ? [{ name: uploads.phone, type: "file", file: { url: addressOf(uploads.phone), expiry_time: "2026-12-08T01:00:00.000Z" } }] : [] },
  },
});

const waymo = findEntry("waymo-learning-journeys")!.shots!;
const starboard = findProject("starboard")!.shots!;
const seaBuddies = findProject("sea-buddies")!.shots!;
const schema = { hasKind: true, titleProperty: "Title" };

describe("the pictures described as the file they replaced", () => {
  beforeEach(() => {
    client.rows = [
      // a new picture, still in the code's words for its file
      work("waymo-learning-journeys", `Alt: ${waymo.desktop!.alt}`, { desktop: "learning-journey.png" }),
      // the code's own file uploaded again, smaller: its words are right
      work("starboard", `Alt: ${starboard.desktop!.alt}`, { desktop: "starboard-again.jpg" }),
      // a picture that can't be read, in the code's words
      work("sea-buddies", `Alt: An empty tank under the Super Sea-Buddies logo\n\nAlt: ${seaBuddies.phone!.alt}`, { phone: "gone.png" }),
      // a new picture, newly described: never even fetched
      work("learn-chromebook", "Alt: The Learn Chromebook logo over a Chromebook", { desktop: "new.png" }),
    ];
  });

  it("are the new pictures in the code's words, with any that could not be compared", async () => {
    const again = await sharp(workFile(starboard.desktop!.src)).resize(1280).jpeg({ quality: 70 }).toBuffer();
    const files: Record<string, () => Promise<Buffer>> = {
      [addressOf("learning-journey.png")]: async () => workFile(waymo.phone!.src),
      [addressOf("starboard-again.jpg")]: async () => again,
      [addressOf("gone.png")]: async () => {
        throw new Error("403");
      },
    };
    const load = vi.fn((url: string) => files[url]());
    const stale = await staleShots({} as NotionClient, "source-1", schema, { load });
    expect(stale).toEqual([
      { key: "portfolio.entry.waymo-learning-journeys.shot.desktop", words: waymo.desktop!.alt },
      { key: "book.project.sea-buddies.shot.phone", words: seaBuddies.phone!.alt, unchecked: true },
    ]);
    expect(load.mock.calls.map(([url]) => url).sort()).toEqual([addressOf("gone.png"), addressOf("learning-journey.png"), addressOf("starboard-again.jpg")]);
  });

  it("name a file that arrives but is no picture to be looked at, and go on to the rest", async () => {
    const files: Record<string, () => Promise<Buffer>> = {
      [addressOf("learning-journey.png")]: async () => workFile(waymo.phone!.src),
      [addressOf("starboard-again.jpg")]: async () => Buffer.from("<html>Access denied</html>"),
      [addressOf("gone.png")]: async () => workFile(seaBuddies.desktop!.src),
    };
    const stale = await staleShots({} as NotionClient, "source-1", schema, { load: (url) => files[url]() });
    expect(stale).toEqual([
      { key: "portfolio.entry.waymo-learning-journeys.shot.desktop", words: waymo.desktop!.alt },
      { key: "book.project.starboard.shot.desktop", words: starboard.desktop!.alt, unchecked: true },
      { key: "book.project.sea-buddies.shot.phone", words: seaBuddies.phone!.alt },
    ]);
  });
});

describe("how far apart two pictures look", () => {
  it("is close for a picture and its re-upload, and far for two pictures", async () => {
    const file = workFile(starboard.desktop!.src);
    const again = await sharp(file).resize(1280).webp({ quality: 75 }).toBuffer();
    expect(await lookApart(file, again)).toBeLessThan(SAME_PICTURE);
    expect(await lookApart(file, workFile(seaBuddies.desktop!.src))).toBeGreaterThan(SAME_PICTURE);
  });
});
