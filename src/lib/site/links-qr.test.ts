/** The Links page's QR code opens the Links page, and is the one the script draws. */
import { readFileSync } from "node:fs";
import QRCode from "qrcode";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/site-url";
import { QR_OPTIONS, QR_URL } from "../../../scripts/links-qr.mjs";
import { QR_PATH } from "./links";
import { LINKS_PATH } from "./person";

describe("the Links page's QR code", () => {
  it("is drawn for the site's own address", () => {
    expect(QR_URL).toBe(`${SITE_URL}${LINKS_PATH}`);
  });

  it("is the file the script draws, so a scan opens denot.app/links", async () => {
    const file = readFileSync(`public${QR_PATH}`, "utf8");
    expect(file).toBe(await QRCode.toString(`${SITE_URL}${LINKS_PATH}`, QR_OPTIONS as QRCode.QRCodeToStringOptions));
    expect(file).toMatch(/^<svg /);
  });
});
