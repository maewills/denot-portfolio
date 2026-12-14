/**
 * Draws the Links page's QR code (public/links/denot-qr.svg): the Links page
 * itself, https://denot.app/links, so someone scanning it in person gets every
 * way to reach her. Run `npm run links:qr` after the address changes;
 * src/lib/site/links-qr.test.ts holds the file to it.
 */
import { writeFileSync } from "node:fs";
import QRCode from "qrcode";

export const QR_URL = "https://denot.app/links";
export const QR_OPTIONS = { type: "svg", margin: 0, errorCorrectionLevel: "M" };

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL("../public/links/denot-qr.svg", import.meta.url), await QRCode.toString(QR_URL, QR_OPTIONS));
}
