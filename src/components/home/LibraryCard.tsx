import type { CSSProperties } from "react";

import { Handwritten } from "@/components/ornaments/Handwritten";
import { Bookplate } from "@/components/ornaments/Ornaments";
import { makeT, type SlotKey, type Words } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";

/** The date pencilled beside each row, and the tilt it was written at. The
 *  dates are marks, not words (numbers only), so they are unheard. Rows past
 *  the last take the dates round again. */
const DATES = [
  { date: "26·06·24", tilt: "0deg" },
  { date: "06·07·25", tilt: "1.5deg" },
  { date: "14·01·26", tilt: "-2deg" },
  { date: "12·11·26", tilt: "0deg" },
  { date: "30·11·26", tilt: "1.5deg" },
];

/** The gap between one row's date and the next's, so the pencil goes down the slip. */
const DATE_STEP = 200;

/** The slip's rows: her email, then the profiles the footer links to
 *  (src/lib/site/person.ts). */
const LINKS: { slot: SlotKey; href: string; social?: string }[] = [
  { slot: "footer.links.email", href: `mailto:${PERSON.email}` },
  ...PROFILES.map((profile): { slot: SlotKey; href: string; social: string } => ({
    slot: `profile.social.${profile.id}.label`,
    href: profile.href,
    social: profile.id,
  })),
];

/**
 * The library card: a date-due slip in its pocket, listing where to write to.
 * It closes the About section (HowWeWork.tsx). Styles: globals.css, "Ex Libris
 * ornaments". The cookie pop-up is the same pocket with a different slip.
 */
export function LibraryCard({ words }: { words: Words }) {
  const t = makeT(words);
  return (
    <div className="pocket">
      <div className="slip" data-track-location="library-card">
        <p className="slip-head">{t("about.card.title")}</p>
        {LINKS.map((link, i) => (
          <div key={link.slot} className="slip-row">
            <span aria-hidden="true">
              <Handwritten
                text={DATES[i % DATES.length].date}
                className="pencil-caps pencil-date"
                delay={i * DATE_STEP}
                style={{ "--tilt": DATES[i % DATES.length].tilt } as CSSProperties}
              />
            </span>
            <span>
              <a href={link.href} className="slip-link" {...(link.social ? { target: "_blank", rel: "me noopener", "data-social": link.social } : {})}>
                <span>{t(link.slot)}</span>
              </a>
            </span>
          </div>
        ))}
        <div className="slip-row" aria-hidden="true">
          <span />
          <span>
            <Handwritten text={t("footer.sigil")} className="hand slip-signature" />
          </span>
        </div>
      </div>
      <div className="pocket-front">
        <div className="pocket-label">
          <p>{t("about.card.label")}</p>
        </div>
        <Bookplate top={t("ex.bookplate.top")} bottom={t("ex.bookplate.bottom")} />
      </div>
    </div>
  );
}
