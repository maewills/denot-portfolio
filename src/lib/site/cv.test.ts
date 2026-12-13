import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { CV } from "./cv";

describe("the CV's own words, the fallback when Notion says nothing", () => {
  it("lists what she does, fifteen in her order", () => {
    expect(CV.whatIDo).toEqual([
      "Product and UX design",
      "Web design and development",
      "Digital experience design",
      "Learning experience design (LXD)",
      "Curriculum, assessment, and adaptive learning",
      "User research and usability testing",
      "Service and journey mapping",
      "Design systems and content systems",
      "AI-assisted product development",
      "AI skills, workflows, and folder structures",
      "Responsible AI and media literacy",
      "Lifecycle communication and chatbots",
      "Analytics, experimentation, and drop-off analysis",
      "Enablement, workshops, and communities of practice",
      "Inclusive and accessible design",
    ]);
  });

  it("gives each a Site Copy slot, cv.do.1 to cv.do.15, and no sixteenth", () => {
    CV.whatIDo.forEach((item, i) => expect(DEFAULT_COPY[`cv.do.${i + 1}` as keyof typeof DEFAULT_COPY]).toBe(item));
    expect(DEFAULT_COPY["cv.do.16" as keyof typeof DEFAULT_COPY]).toBeUndefined();
  });
});
