/** The contact card is public, so it carries only the fields she agreed to, and no other address than the site's. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/site-url";
import { PERSON } from "./person";
import { VCARD_PATH } from "./vcard";

const card = readFileSync(`public${VCARD_PATH}`, "utf8");
/** Its properties, folded lines joined, the photo's data left out. */
const props = card
  .replace(/\r\n[ \t]/g, "")
  .split("\r\n")
  .filter(Boolean)
  .map((line) => line.split(":")[0].split(";")[0]);

describe("the contact card", () => {
  it("is a vCard 3.0, every line ending CRLF, with no blank lines", () => {
    expect(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true);
    expect(card.endsWith("END:VCARD\r\n")).toBe(true);
    expect(card.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(card).not.toMatch(/\r\n\r\n/);
  });

  it("holds only the fields she agreed to: no phone, no street address", () => {
    expect(new Set(props)).toEqual(
      new Set(["BEGIN", "VERSION", "REV", "FN", "N", "NICKNAME", "ADR", "EMAIL", "URL", "NOTE", "X-SOCIALPROFILE", "TZ", "PHOTO", "END"]),
    );
    expect(card).toMatch(/\r\nADR;TYPE=work:;;;London;;;United Kingdom\r\n/);
  });

  it("names her, writes to her public address and links the site, not Gravatar", () => {
    expect(card).toMatch(/\r\nFN:Megan Aileen Williams\r\n/);
    expect(card).toMatch(/\r\nN:Williams;Megan;Aileen;;\r\n/);
    expect(card).toMatch(new RegExp(`\\r\\nEMAIL;TYPE=internet,pref:${PERSON.email}\\r\\n`));
    expect(card).toMatch(new RegExp(`\\r\\nURL;TYPE=work:${SITE_URL}\\r\\n`));
    expect(card.toLowerCase()).not.toContain("gravatar");
  });
});
