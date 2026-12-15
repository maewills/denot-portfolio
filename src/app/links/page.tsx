import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import "./links.css";
import { BioMotion } from "@/components/links/BioMotion";
import { BioScene } from "@/components/links/BioScene";
import { MAIN_ID } from "@/components/chrome/SkipLink";
import { SocialIcon } from "@/components/SocialIcon";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { JsonLd } from "@/components/JsonLd";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { bioLinksWithWords } from "@/lib/copy/links";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { LINKS_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { pictureProps } from "@/lib/media/display-widths";
import { portraitOf } from "@/lib/site/author";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import type { BioLink } from "@/lib/site/links";
import { ABOUT_PATH, LINKS_PATH, PERSON } from "@/lib/site/person";
import { BIO_LINKS, QR_PATH } from "@/lib/site/links";
import { VCARD_PATH } from "@/lib/site/vcard";

/** The words and the newest Field Note come from Notion, read at most once a minute. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "links", LINKS_PATH, "profile");
}

const isExternal = (href: string) => href.startsWith("http");

/** When the Home link has faded in with the page's entrance (links.css,
 *  .bio-home: --bio-deal 0.55s, then (--n + 5) steps of 75ms, over 1s), in
 *  milliseconds from the page's start: its pencil waits for it, most of the
 *  way through the fade, so it is written where it can be seen. */
const homeEntranceMs = (buttons: number) => Math.round((0.55 + (buttons + 5) * 0.075 + 0.6) * 1000);

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** The bookplate's words round the portrait: "From the library of · Denot · London · ". */
const RING_RADIUS = 76;
const RING_PATH = `M100 ${100 - RING_RADIUS}a${RING_RADIUS} ${RING_RADIUS} 0 1 1 0 ${2 * RING_RADIUS}a${RING_RADIUS} ${RING_RADIUS} 0 1 1 0 ${-2 * RING_RADIUS}`;

/**
 * The link-in-bio page: phone first, one narrow column, no nav and no leaf
 * pile, because it is opened inside social apps on mobile data. It reads in
 * full with no script. Behind it, the home page's opening landscape moves in
 * parallax (BioScene, BioMotion, links.css; docs/links.md).
 */
export default async function LinksPage() {
  const { copy, notes, people } = await getSiteContent();
  const portrait = portraitOf(people);
  const t = wordsFor(copy, LINKS_SLOTS);
  const name = t("meta.site.author");
  const person = personWithWords(t);
  const links: BioLink[] = bioLinksWithWords(t);
  // the portrait's link is named for the About me button, in its own words
  const about = links.find((link) => link.href === ABOUT_PATH)?.label ?? BIO_LINKS.find((link) => link.href === ABOUT_PATH)!.label;
  const newest = liveNotes(notes)[0];
  // The latest note sits just under the featured button.
  if (newest) links.splice(1, 0, { slot: 0, href: noteUrl(newest), label: newest.title, note: t("links.ui.latest"), latest: true });
  const profiles = profilesWithWords(t);
  return (
    <main id={MAIN_ID} className="bio" data-track-location="links">
      <BioScene />
      <div className="bio-card" style={{ "--n": links.length } as Vars}>
        <header className="bio-head">
          <div className="bio-portrait">
            <svg className="bio-ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
              <defs>
                <path id="bio-ring-path" d={RING_PATH} />
              </defs>
              <circle cx="100" cy="100" r={RING_RADIUS - 11} />
              <text>
                <textPath href="#bio-ring-path" textLength={Math.round(2 * Math.PI * RING_RADIUS)} lengthAdjust="spacing">
                  {`${t("ex.bookplate.top")} · ${t("ex.bookplate.bottom")} · `}
                </textPath>
              </text>
            </svg>
            {/* the picture opens the About page, as the About me button does; the
                ring round it is only its frame */}
            <Link
              href={ABOUT_PATH}
              className="bio-portrait-link"
              aria-label={about}
              data-bio-position={0}
              data-bio-label="Profile picture"
            >
              {portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="bio-avatar"
                  {...pictureProps(portrait.src, 96, { eager: true })}
                  alt={name}
                  width={96}
                  height={96}
                  style={portrait.at !== undefined ? { objectPosition: `50% ${portrait.at}%` } : undefined}
                />
              ) : (
                <div className="bio-avatar bio-sigil" aria-hidden="true">
                  {t("links.ui.sigil")}
                </div>
              )}
            </Link>
          </div>
          <h1 className="bio-name">{name}</h1>
          <p className="bio-handle">{PERSON.handle}</p>
          <p className="bio-roles">{person.roles.join(" · ")}</p>
          <p className="bio-line">{person.tagline}</p>
        </header>

        <nav aria-label={t("links.ui.nav")}>
          <ul className="bio-links">
            {links.map((link, i) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={link.featured ? "bio-link bio-link-featured" : "bio-link"}
                  data-bio-position={i + 1}
                  data-bio-label={link.label}
                  data-bio-latest={link.latest ? "" : undefined}
                  data-bio-pic={link.picture || link.icon ? "" : undefined}
                  data-bio-floral={link.floral ? "" : undefined}
                  style={{ "--i": i } as Vars}
                  {...(isExternal(link.href) ? { target: "_blank", rel: "noopener" } : {})}
                >
                  {link.featured ? (
                    <>
                      <span className="bio-link-wipe" aria-hidden="true" />
                      <span className="bio-link-gilt" aria-hidden="true" />
                    </>
                  ) : null}
                  {link.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="bio-link-pic" src={link.picture} alt="" width={96} height={84} loading="lazy" decoding="async" />
                  ) : link.icon ? (
                    <span className="bio-link-pic bio-link-mark" aria-hidden="true">
                      <SocialIcon name={link.icon} tinted />
                    </span>
                  ) : null}
                  {link.floral ? (
                    <>
                      <span className="bio-link-corner bio-link-corner-tl" aria-hidden="true" />
                      <span className="bio-link-corner bio-link-corner-br" aria-hidden="true" />
                    </>
                  ) : null}
                  <span className="bio-link-label">
                    <span className="bio-link-words">{link.label}</span>
                  </span>
                  {link.note ? <span className="bio-link-note">{link.note}</span> : null}
                  <span className="bio-link-arrow" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t("links.ui.social")}>
          <ul className="bio-social">
            {profiles.map((profile, j) => (
              <li key={profile.id} data-tip={profile.label} style={{ "--j": j } as Vars}>
                <a
                  href={profile.href}
                  rel="me noopener"
                  target="_blank"
                  data-social={profile.id}
                  aria-label={fillIn(t("links.ui.profile"), { label: profile.label, handle: profile.handle })}
                >
                  <SocialIcon name={profile.id} />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <figure className="bio-qr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={QR_PATH} alt={t("links.ui.qr.alt")} width={96} height={96} loading="lazy" decoding="async" />
          <figcaption>
            <span className="bio-qr-title">{t("links.ui.qr.title")}</span>
            <span className="bio-qr-note">{t("links.ui.qr.note")}</span>
            <a className="btn btn-secondary bio-qr-save" href={VCARD_PATH} download="megan-aileen-williams.vcf" data-bio-vcard="">
              <span className="pencil-underline">{t("links.ui.vcard")}</span>
            </a>
          </figcaption>
        </figure>

        {/* Home, pencilled in by hand as the footer is signed (M.Williams), once the page has dealt itself out */}
        <Link href="/" className="bio-home" data-bio-home="">
          <Handwritten text={t("links.ui.homeTop")} className="hand bio-home-hand" after={homeEntranceMs(links.length)} />
        </Link>

        <p className="bio-foot">
          <Link href="/">{t("links.ui.home")}</Link>
          <span aria-hidden="true">{" · "}</span>
          <Link href="/privacy">{t("footer.legal.privacy")}</Link>
        </p>
      </div>
      <JsonLd data={breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.links"), path: LINKS_PATH }])} />
      <BioMotion />
    </main>
  );
}
