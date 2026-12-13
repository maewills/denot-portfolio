// @vitest-environment node
/**
 * The words of a frame whose picture was uploaded in Notion (./shot-words.ts):
 * never the code's words for the file it replaced, unless Notion says so,
 * and Notion's words named when they are those.
 */
import { describe, expect, it } from "vitest";

import { copyText } from "@/lib/copy/slots";
import type { MediaRef } from "@/lib/notion/types";
import { findEntry } from "@/lib/site/portfolio";
import { findProject } from "@/lib/site/projects";
import { describeUploadedShots, shotsInCodeWords, type UploadedFrames } from "./shot-words";

const ref: MediaRef = { owner: "page", id: "a1b2c3d4-0000-4000-8000-00000000c0de", field: "prop", prop: "Desktop Image", index: 0, v: "v1" };
const WAYMO = "portfolio.entry.waymo-learning-journeys";
const CHROMEBOOK = "portfolio.entry.learn-chromebook";
const waymoFile = findEntry("waymo-learning-journeys")!.shots!;

describe("a picture uploaded in Notion that Notion gives no words", () => {
  it("is described by what it is, never by the code's words for the file it replaced", () => {
    const copy = describeUploadedShots({}, { "waymo-learning-journeys": { desktop: ref } });
    expect(copy[`${WAYMO}.shot.desktop`]).toBe(`${findEntry("waymo-learning-journeys")!.name}, on a computer`);
    expect(copy[`${WAYMO}.shot.desktop`]).not.toBe(waymoFile.desktop!.alt);
    // the frame still showing the code's file keeps the file's words
    expect(copy).not.toHaveProperty(`${WAYMO}.shot.phone`);
    expect(copyText(copy, `${WAYMO}.shot.phone`)).toBe(waymoFile.phone!.alt);
  });

  it("is named as the work's row names the work, on a computer or on a phone", () => {
    const copy = describeUploadedShots({ [`${CHROMEBOOK}.name`]: "Learn Chromebook" }, { "learn-chromebook": { desktop: ref, phone: ref } });
    expect(copy[`${CHROMEBOOK}.shot.desktop`]).toBe("Learn Chromebook, on a computer");
    expect(copy[`${CHROMEBOOK}.shot.phone`]).toBe("Learn Chromebook, on a phone");
  });

  it("counts a ticked row left blank as no words, since a picture's words cannot be hidden", () => {
    const copy = describeUploadedShots({ "book.project.sea-buddies.shot.phone": " " }, { "sea-buddies": { phone: ref } });
    expect(copy["book.project.sea-buddies.shot.phone"]).toBe(`${findProject("sea-buddies")!.name}, on a phone`);
  });

  it("keeps the words Notion gives it, whatever they are", () => {
    const hers = { [`${WAYMO}.shot.desktop`]: waymoFile.desktop!.alt, "book.project.sea-buddies.shot.desktop": "An empty tank under the Super Sea-Buddies logo" };
    const copy = describeUploadedShots(hers, { "waymo-learning-journeys": { desktop: ref }, "sea-buddies": { desktop: ref } });
    expect(copy).toEqual(hers);
  });

  it("leaves work the code doesn't have to its own row's words", () => {
    expect(describeUploadedShots({ "a.b": "c" }, { "a-new-piece": { desktop: ref } })).toEqual({ "a.b": "c" });
  });
});

describe("the uploaded frames whose words in Notion are the code's for its own file", () => {
  const frames: UploadedFrames = {
    "waymo-learning-journeys": { desktop: ref, phone: ref },
    "learn-chromebook": { desktop: ref, phone: ref },
    "sea-buddies": { desktop: ref, phone: ref },
  };

  it("are the ones still in the code's words, a rename, capitals and punctuation aside", () => {
    const stale = shotsInCodeWords(
      {
        // word for word
        [`${WAYMO}.shot.desktop`]: waymoFile.desktop!.alt,
        // the work renamed in its row, the rest of the words kept
        [`${CHROMEBOOK}.name`]: "Learn Chromebook",
        [`${CHROMEBOOK}.shot.phone`]: "Learn Chromebook's Learn catalogue on a phone: New Content, with a lesson on Gemini on Chromebook",
        // a comma added, a capital changed
        "book.project.sea-buddies.shot.desktop": "sea-buddies: A side-on tank with a purple castle, seaweed, coral, a shell, and a treasure chest",
      },
      frames,
    );
    expect(stale.map(({ key }) => key).sort()).toEqual(["book.project.sea-buddies.shot.desktop", `${CHROMEBOOK}.shot.phone`, `${WAYMO}.shot.desktop`]);
    // with the picture uploaded and the file it stands for, for the pictures to be compared
    expect(stale.find(({ key }) => key === `${WAYMO}.shot.desktop`)).toEqual({ key: `${WAYMO}.shot.desktop`, words: waymoFile.desktop!.alt, uploaded: ref, file: waymoFile.desktop });
  });

  it("are not the ones that describe their picture, nor frames Notion gives no words", () => {
    const copy = {
      [`${WAYMO}.shot.desktop`]: "A slide headed Framework for a learning journey, in five phases",
      [`${CHROMEBOOK}.shot.desktop`]: "The Learn Chromebook logo over a Chromebook",
      "book.project.sea-buddies.shot.phone": "",
    };
    expect(shotsInCodeWords(copy, frames)).toEqual([]);
  });

  it("are only frames whose picture was uploaded: the code's file, still showing, is what its words describe", () => {
    expect(shotsInCodeWords({ [`${WAYMO}.shot.desktop`]: waymoFile.desktop!.alt }, { "waymo-learning-journeys": { phone: ref } })).toEqual([]);
  });
});
