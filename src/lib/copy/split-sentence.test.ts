/** Words split after their first sentence or before their last (reader.ts, splitSentence). */
import { describe, expect, it } from "vitest";

import { splitSentence } from "./reader";

describe("splitSentence", () => {
  it("splits after the first sentence, or before the last", () => {
    const words = "Thank you! Any support lets me know. It keeps me going.";
    expect(splitSentence(words, "first")).toEqual(["Thank you!", "Any support lets me know. It keeps me going."]);
    expect(splitSentence(words, "last")).toEqual(["Thank you! Any support lets me know.", "It keeps me going."]);
  });

  it("keeps a colon's list and a lower-case word after a stop together", () => {
    expect(splitSentence("Free to use: The Dead Good Club, REPO THEM. If any of it helped, say so.", "last")).toEqual([
      "Free to use: The Dead Good Club, REPO THEM.",
      "If any of it helped, say so.",
    ]);
    expect(splitSentence("Costs from £5,000 e.g. here.", "first")).toEqual(["Costs from £5,000 e.g. here.", ""]);
  });

  it("splits at a typed blank line first", () => {
    expect(splitSentence("One. Two.\n\nThree.", "first")).toEqual(["One. Two.", "Three."]);
    expect(splitSentence("One.\n\nTwo. Three.", "last")).toEqual(["One.", "Two. Three."]);
  });

  it("gives words of one sentence, or none, whole", () => {
    expect(splitSentence("Thank you", "first")).toEqual(["Thank you", ""]);
    expect(splitSentence("", "last")).toEqual(["", ""]);
  });
});
