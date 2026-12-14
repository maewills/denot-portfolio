import { describe, expect, it } from "vitest";

import { bareName } from "./ReadingList";

describe("bareName", () => {
  it("sets a line's name as the home list does, with no full stop after it", () => {
    expect(bareName("Product and UX design.")).toBe("Product and UX design");
    expect(bareName("Notion website guidance")).toBe("Notion website guidance");
    // a name that asks or exclaims keeps its mark
    expect(bareName("Not sure?")).toBe("Not sure?");
  });
});
