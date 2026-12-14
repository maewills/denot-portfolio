import { describe, expect, it } from "vitest";

import { EXAMPLE_WORK, OFFERS, lowestPrice, runIn, splitNames } from "./services";
import { findProject } from "./projects";

describe("a list item's name", () => {
  it("is its first sentence, when there is more", () => {
    expect(runIn("Website check-up. A focused review of key pages.")).toEqual({ name: "Website check-up.", text: "A focused review of key pages." });
  });

  it("is none for an item of one sentence", () => {
    expect(runIn("Just one sentence.")).toEqual({ text: "Just one sentence." });
    expect(runIn("  No full stop  ")).toEqual({ text: "No full stop" });
  });
});

describe("the work an example names", () => {
  it("is found in order, the rest of the words kept between", () => {
    expect(splitNames("I made Sea-Buddies and Starboard Manifest.", ["Starboard Manifest", "Sea-Buddies"])).toEqual([
      { text: "I made " },
      { text: "Sea-Buddies", name: "Sea-Buddies" },
      { text: " and " },
      { text: "Starboard Manifest", name: "Starboard Manifest" },
      { text: "." },
    ]);
  });

  it("is left as words where the example no longer names it", () => {
    expect(splitNames("Something else entirely.", ["Sea-Buddies"])).toEqual([{ text: "Something else entirely." }]);
  });

  it("is every one a case study on the site, and every one named in an example", () => {
    for (const id of Object.values(EXAMPLE_WORK)) expect(findProject(id), id).toBeDefined();
    const examples = OFFERS.map((offer) => offer.example ?? "").join(" ");
    for (const name of Object.keys(EXAMPLE_WORK)) expect(examples, name).toContain(name);
  });
});

describe("the price a fact starts from", () => {
  it("is read from 'from £…' in pounds", () => {
    expect(lowestPrice("from £5,000")).toEqual({ amount: 5000, currency: "GBP" });
    expect(lowestPrice("A site rescue starts from £1,750 and typically takes 1 to 2 weeks")).toEqual({ amount: 1750, currency: "GBP" });
  });

  it("is none where the words give none", () => {
    expect(lowestPrice("Quoted per project, once we’ve worked out the scope.")).toBeUndefined();
    expect(lowestPrice("typically 6 to 8 weeks")).toBeUndefined();
  });
});
