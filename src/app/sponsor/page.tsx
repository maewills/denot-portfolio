import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { KofiPopup } from "@/components/KofiPopup";
import { PageFrame } from "@/components/chrome/PageFrame";
import { OpeningWords } from "@/components/OpeningWords";
import { Postscript } from "@/components/Postscript";
import { Paragraphs } from "@/components/Paragraphs";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/JsonLd";
import { workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { projectsWithWords } from "@/lib/copy/projects";
import { wordsFor } from "@/lib/copy/slots";
import { SUPPORT_SLOTS } from "@/lib/copy/surfaces";
import { fillIn, splitSentence } from "@/lib/copy/reader";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import type { Project } from "@/lib/site/project-types";
import { INVOLVED, SPONSORED, SPONSOR_PATH, WAYS, githubSponsorsUrl, involvedUrl, kofiPanelUrl, wayUrl } from "@/lib/site/sponsor";

/** The words, and the tipping pages' addresses, come from Notion, read at most once a minute. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "support", SPONSOR_PATH);
}

/** A project to back: what it is, the button handed in (the primary), and the way to its case study (the secondary). */
function SponsorCard({ project, more, children }: { project: Project; more: string; children: ReactNode }) {
  return (
    <li id={project.id} className="pg-sponsor" data-enter="">
      <p className="pg-card-kind">{project.tagline}</p>
      <h3 className="pg-card-name">{project.name}</h3>
      <Paragraphs className="pg-body" text={project.hook} />
      <p className="pg-sponsor-actions">
        {children}
        <Link href={workUrl(project)} className="btn btn-secondary btn-arrow pg-sponsor-more">
          <span className="pencil-underline">{more}</span>
        </Link>
      </p>
      <span className="book-corner book-corner-tl" aria-hidden="true" />
      <span className="book-corner book-corner-br" aria-hidden="true" />
    </li>
  );
}

/**
 * Sponsor the work: a coffee through whichever tipping pages are set up in
 * Notion (Ko-fi's button opening Ko-fi's own panel in a popup); REPO THEM,
 * sponsored through GitHub Sponsors; and the projects to get involved with,
 * each on its own site. No button opens an email (src/lib/site/sponsor.ts). Clicks are counted
 * as support_clicked.
 */
export default async function SponsorPage() {
  const { copy, links } = await getSiteContent();
  const t = wordsFor(copy, SUPPORT_SLOTS);
  // each tipping page whose Site Copy row has its address in Link
  const ways = WAYS.flatMap((way) => {
    const url = wayUrl(way, links?.[`support.way.${way}`] ?? "");
    return url ? [{ way, url, label: t(`support.way.${way}`) }] : [];
  });
  const kofi = kofiPanelUrl(links?.["support.way.kofi"] ?? "");
  const projects = projectsWithWords(t);
  const sponsored = SPONSORED.flatMap((id) => projects.filter((project) => project.id === id));
  const github = githubSponsorsUrl(links);
  const involved = INVOLVED.flatMap(({ id }) =>
    projects.filter((project) => project.id === id).map((project) => ({ project, url: involvedUrl(id, links), label: t(`support.involved.${id}`) })),
  );

  // the line beside the sprig is its own slot, so it can be found and edited
  // in Notion (the owner's ask, 15 December 2026); emptied, there is no sprig line
  const intro = t("support.ui.intro");
  const aside = t("support.ui.aside").trim() || undefined;
  const [thanks, thanksNote] = splitSentence(t("support.ui.thanks"), "first");
  const more = (project: Project) => fillIn(t("support.ui.sponsor.more"), { name: project.name });

  return (
    <PageFrame location="support">
      <header className="container pg-header pg-centred">
        <p className="section-label page-label" data-enter="">
          {t("support.ui.label")}
        </p>
        <h1 className="text-display page-title" data-enter="">
          {t("support.ui.title")}
        </h1>
      </header>
      <OpeningWords text={intro} aside={aside} />

      {ways.length ? (
        <section className="container pg-section pg-centred" aria-labelledby="coffee">
          <h2 id="coffee" className="pg-h2" data-enter="">
            {t("support.ui.coffee.heading")}
          </h2>
          <Paragraphs className="pg-body" data-enter="" text={t("support.ui.coffee.intro")} />
          <ul className="pg-sponsor-ways" aria-label={t("support.ui.ways")} data-enter="">
            {ways.map(({ way, url, label }, i) => {
              const className = i === 0 ? "btn btn-primary pg-sponsor-way" : "btn btn-secondary pg-sponsor-way";
              return (
                <li key={way}>
                  {way === "kofi" && kofi ? (
                    <KofiPopup
                      href={url}
                      panel={kofi}
                      label={label}
                      labels={{ title: t("support.ui.kofi.title"), close: t("support.ui.kofi.close") }}
                      className={className}
                    />
                  ) : (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener"
                      data-support={way}
                      className={className}
                      aria-label={fillIn(t("support.ui.newTab"), { label })}
                    >
                      <SocialIcon name={way} />
                      <span>{label}</span>
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="container pg-section pg-centred" aria-labelledby="sponsor">
        <h2 id="sponsor" className="pg-h2" data-enter="">
          {t("support.ui.sponsor.heading")}
        </h2>
        <Paragraphs className="pg-body" data-enter="" text={t("support.ui.sponsor.intro")} />
        <ul className="pg-sponsors">
          {sponsored.map((project) => (
            <SponsorCard key={project.id} project={project} more={more(project)}>
              <a
                href={github}
                target="_blank"
                rel="noopener"
                className="btn btn-primary btn-arrow"
                data-support="githubsponsors"
                data-support-project={project.id}
                aria-label={fillIn(t("support.ui.newTab"), { label: fillIn(t("support.ui.sponsor.button"), { name: project.name }) })}
              >
                <SocialIcon name="githubsponsors" />
                <span className="pencil-underline">{fillIn(t("support.ui.sponsor.button"), { name: project.name })}</span>
              </a>
            </SponsorCard>
          ))}
        </ul>
      </section>

      {involved.length ? (
        <section className="container pg-section pg-centred" aria-labelledby="involved">
          <h2 id="involved" className="pg-h2" data-enter="">
            {t("support.ui.involved.heading")}
          </h2>
          <Paragraphs className="pg-body" data-enter="" text={t("support.ui.involved.intro")} />
          <ul className="pg-sponsors">
            {involved.map(({ project, url, label }) => (
              <SponsorCard key={project.id} project={project} more={more(project)}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener"
                  className="btn btn-primary btn-arrow"
                  data-support="involved"
                  data-support-project={project.id}
                  aria-label={fillIn(t("support.ui.newTab"), { label: `${project.name}: ${label}` })}
                >
                  <span className="pencil-underline">{label}</span>
                </a>
              </SponsorCard>
            ))}
          </ul>
        </section>
      ) : null}

      {/* the thanks closes the page as the About page's postscript does: its
          first sentence the line, the rest the note under it */}
      <Postscript id="thanks" mark={t("support.ui.ps.mark")} line={thanks} note={thanksNote} />

      <JsonLd data={breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.support"), path: SPONSOR_PATH }])} />
    </PageFrame>
  );
}
