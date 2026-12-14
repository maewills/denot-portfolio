/**
 * The link-in-bio page (src/app/links): the one address to put in a social
 * profile. The buttons appear in this order; reorder, add or remove lines
 * here. The newest Field Note is added by the page itself.
 *
 * The words are the fallback for Site Copy slots (`links.item.<slot>.*`,
 * src/lib/copy/links.ts): a ticked row in Notion replaces them. Each button
 * keeps its slot wherever it moves, so moving a button here never hands one
 * button's Notion words to another. A new button takes the next slot unused.
 * Slots 2 (My CV) and 6 (Field Notes) belonged to buttons taken off in
 * December 2026: their rows in Notion are left for them, should they return.
 */
import type { IconName } from "./icons";
import { ABOUT_PATH, PERSON, WORK_PATH } from "./person";
import { SERVICES_PATH } from "./services";
import { SPONSOR_PATH } from "./sponsor";

export type BioLink = {
  /** Its Site Copy slot, `links.item.<slot>.*`: fixed, whatever its place. */
  slot: number;
  href: string;
  /** A picture on its left (in public/links), for a place of its own. */
  picture?: string;
  /** Else a mark on its left, bare (src/components/SocialIcon.tsx). */
  icon?: IconName;
  /** A pumpkin sprig in its top left and bottom right corners, for a button
   *  with no picture beside its words. */
  floral?: boolean;
  /** The first button is drawn filled. */
  featured?: boolean;
  /** The newest Field Note, which the page adds itself: marked with a live dot. */
  latest?: boolean;
  label: string;
  note: string;
};

/**
 * The QR code under the buttons: this page, denot.app/links, to show someone
 * in person. Drawn by `npm run links:qr` (scripts/links-qr.mjs); a test holds it
 * to the site's address.
 */
export const QR_PATH = "/links/denot-qr.svg";

export const BIO_LINKS: BioLink[] = [
  { slot: 1, href: WORK_PATH, featured: true, label: "See my work", note: "Case studies, and the stories behind them" },
  { slot: 3, href: ABOUT_PATH, floral: true, label: "About me", note: "Founder, builder, designer, artist" },
  { slot: 9, href: SERVICES_PATH, floral: true, label: "Work with me", note: "Services, and how we can work together" },
  { slot: 7, href: `mailto:${PERSON.email}`, floral: true, label: "Say hello", note: PERSON.email },
  { slot: 8, href: SPONSOR_PATH, icon: "kofi", label: "Sponsor my work", note: "Buy me a coffee, or sponsor a project" },
  { slot: 4, href: "https://www.starboardmanifest.com", picture: "/links/thumb-starboard.webp", label: "Starboard Manifest", note: "My daily vision board app" },
  { slot: 5, href: "https://deadgoodclub.com/", picture: "/links/thumb-dead-good-club.webp", label: "The Dead Good Club", note: "AI ethics, media literacy, attention health" },
];
