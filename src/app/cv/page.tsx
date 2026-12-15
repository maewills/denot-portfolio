import type { Metadata } from "next";
import Link from "next/link";

import { PageFrame } from "@/components/chrome/PageFrame";
import { JsonLd } from "@/components/JsonLd";
import { Lines, Paragraphs } from "@/components/Paragraphs";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { SocialIcon } from "@/components/SocialIcon";
import { findProject, workUrl } from "@/lib/site/projects";
import { getSiteContent } from "@/lib/content/store";
import { notePathTitled } from "@/lib/field-notes/titled";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { cvWithWords, cvWorkWithWords, introShown } from "@/lib/copy/cv";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { CV_SLOTS } from "@/lib/copy/surfaces";
import { fillIn, paragraphsOf } from "@/lib/copy/reader";
import { portraitOf, portraitUrl } from "@/lib/site/author";
import { cvJsonLd } from "@/lib/seo/jsonld";
import { entryUrl } from "@/lib/site/portfolio";
import { ABOUT_PATH, CV_PATH, PERSON, WORK_PATH } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "cv", CV_PATH, "profile");
}

/** How long a job's dates wait to be pencilled in: until the job has
 *  mostly risen into place (Reveal, a second's rise), so the pencil is seen. */
const DATES_WAIT = 350;

/** An address as a CV prints it: no scheme, no "www", no trailing slash. */
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Where a line of "Selected work" leads: its case study, every piece of work having one. */
const workHref = (ref: string) => {
  const project = findProject(ref);
  return project ? workUrl(project) : entryUrl({ slug: ref });
};

export default async function CvPage() {
  const { copy, people, notes } = await getSiteContent();
  const t = wordsFor(copy, CV_SLOTS);
  const cv = cvWithWords(t);
  // the opening, a paragraph for each blank line typed in Notion: the first is the lede
  const [lede, ...profile] = introShown(cv.intro).flatMap(paragraphsOf);
  const person = personWithWords(t);
  const quote = t("cv.quote.text");
  const cite = t("cv.quote.cite");
  // her two working profiles, LinkedIn first as a CV's reader looks for it,
  // each found by its id: the order of PROFILES is the footer's and /links'
  const profiles = profilesWithWords(t);
  const working = ["linkedin", "github"].flatMap((id) => profiles.filter((profile) => profile.id === id));
  return (
    <PageFrame location="cv">
      <article className="pg-cv">
        <header className="container pg-header">
          <p className="section-label page-label pg-print-hide" data-enter="">
            {t("cv.ui.label")}
          </p>
          <h1 className="text-display page-title" data-enter="">
            {t("meta.site.author")}
          </h1>
          <p className="pg-roles" data-enter="">
            <span>{person.jobTitle}</span>
            <span>{t("cv.ui.location")}</span>
          </p>
          <p className="pg-cv-contact" data-enter="">
            <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
            <a href={ABOUT_PATH}>{bare(`${SITE_URL}${ABOUT_PATH}`)}</a>
            {/* On screen each profile is its mark and handle, as on the About
                page, so the two sit on one line on a phone; on paper, where
                no one can follow a link, its address (site-pages.css,
                .pg-cv-handle and .pg-cv-address) */}
            {working.map((profile) => (
              <a key={profile.id} href={profile.href} rel="me noopener" data-social={profile.id} aria-label={`${profile.label}: ${bare(profile.href)}`}>
                <SocialIcon name={profile.id} className="pg-cv-icon" />
                <span className="pg-cv-handle">{profile.handle}</span>
                <span className="pg-cv-address">{bare(profile.href)}</span>
              </a>
            ))}
          </p>
          <p className="pg-actions pg-print-hide" data-enter="">
            <Link href={WORK_PATH} className="btn btn-primary">
              {t("cv.ui.work")}
            </Link>
          </p>
        </header>

        {/* A quote over the Profile, in the Profile's column, and where it is
            from: blank its words in Notion and it goes (site-pages.css,
            .pg-cv-quote) */}
        {quote ? (
          <div className="container pg-section pg-cv-row pg-cv-quote" data-enter="">
            <figure className="sprig-quote" aria-label={t("cv.ui.heading.quote")}>
              <blockquote>
                <p>{quote}</p>
              </blockquote>
              {cite ? <figcaption>{cite}</figcaption> : null}
            </figure>
          </div>
        ) : null}

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-profile">
          <h2 id="cv-profile" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.profile")}
          </h2>
          <div data-enter="">
            {lede ? (
              <p className="pg-lede">
                <Lines text={lede} />
              </p>
            ) : null}
            {profile.map((paragraph, i) => (
              <p key={i} className="pg-body">
                <Lines text={paragraph} />
              </p>
            ))}
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-what">
          <h2 id="cv-what" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.what")}
          </h2>
          <div data-enter="">
            <ul className="pg-chips">
              {cv.whatIDo.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <Paragraphs className="pg-body" text={cv.range} />
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-work">
          <h2 id="cv-work" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.work")}
          </h2>
          <ul className="pg-cv-work">
            {cvWorkWithWords(t).map((work) => (
              <li key={work.ref} data-enter="">
                <h3>
                  <Link href={workHref(work.ref)}>{work.name}</Link>
                </h3>
                <Paragraphs className="pg-body" text={work.summary} />
              </li>
            ))}
          </ul>
        </section>

        <span className="orn-flourish pg-print-hide" aria-hidden="true" />

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-experience">
          <h2 id="cv-experience" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.experience")}
          </h2>
          <div>
            <ol className="pg-cv-jobs">
              {cv.experience.map((job) => (
                <li key={`${job.title}-${job.organisation}`} data-enter="">
                  {/* a job a Page row's body adds may name no organisation, or one year alone */}
                  <h3>
                    {job.organisation ? `${job.title}, ` : job.title}
                    {job.organisation ? <span>{job.organisation}</span> : null}
                  </h3>
                  <p className="pg-cv-dates">
                    <Handwritten
                      className="pencil-caps"
                      delay={DATES_WAIT}
                      text={[
                        job.client ? fillIn(t("cv.ui.client"), { client: job.client }) : "",
                        job.from && job.to ? fillIn(t("cv.ui.dates"), { from: job.from, to: job.to }) : job.from || job.to,
                        job.place ?? "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                  </p>
                  {job.summary.map((line, i) => (
                    <Paragraphs key={i} className="pg-body" text={line} />
                  ))}
                </li>
              ))}
            </ol>
            {/* the break before her early work, which carries no dates or years */}
            <div className="pg-cv-break" aria-labelledby="cv-earlier" role="group">
              <h3 id="cv-earlier" data-enter="">
                {t("cv.ui.heading.earlier")}
              </h3>
              <Paragraphs className="pg-body" data-enter="" text={cv.earlier} />
            </div>
            {cv.earlierWork.length ? (
              <ul className="pg-cv-early">
                {cv.earlierWork.map((job) => (
                  <li key={`${job.title}-${job.organisation}`} data-enter="">
                    <h4>
                      {job.organisation ? `${job.title}, ` : job.title}
                      {job.organisation ? <span>{job.organisation}</span> : null}
                    </h4>
                    {job.place ? (
                      <p className="pg-cv-place">
                        <Handwritten className="pencil-caps" delay={DATES_WAIT} text={job.place} />
                      </p>
                    ) : null}
                    {job.summary.map((line, i) => (
                      <Paragraphs key={i} className="pg-body" text={line} />
                    ))}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-skills">
          <h2 id="cv-skills" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.skills")}
          </h2>
          <dl className="pg-cv-skills">
            {cv.skills.map((skill) => (
              <div key={skill.area} data-enter="">
                <dt>{skill.area}</dt>
                <dd>{skill.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="container pg-section pg-cv-row" aria-labelledby="cv-education">
          <h2 id="cv-education" className="pg-cv-label" data-enter="">
            {t("cv.ui.heading.education")}
          </h2>
          <ul className="pg-cv-education" data-enter="">
            {cv.education.map((q) => (
              <li key={q.award}>
                <strong>{q.award}</strong>
                {q.school || q.place ? <span>{[q.school, q.place].filter(Boolean).join(", ")}</span> : null}
              </li>
            ))}
          </ul>
        </section>

        {cv.writing.intro || cv.writing.notes.length || cv.writing.open ? (
          <section className="container pg-section pg-cv-row" aria-labelledby="cv-writing">
            <h2 id="cv-writing" className="pg-cv-label" data-enter="">
              {t("cv.ui.heading.writing")}
            </h2>
            {/* as What I do is drawn: her notes' titles as a run of italic
                names, each linked to the Field Note of its title when there is
                one, then the lines on what she writes and is open to, as one
                paragraph under them */}
            <div className="pg-cv-writing" data-enter="">
              {cv.writing.notes.length ? (
                <>
                  {cv.writing.label ? (
                    <p className="sr-only" id="cv-notes">
                      {cv.writing.label}
                    </p>
                  ) : null}
                  <ul className="pg-cv-notes" {...(cv.writing.label ? { "aria-labelledby": "cv-notes" } : {})}>
                    {cv.writing.notes.map((title) => {
                      const href = notePathTitled(notes, title);
                      return <li key={title}>{href ? <Link href={href}>{title}</Link> : title}</li>;
                    })}
                  </ul>
                </>
              ) : null}
              <Paragraphs className="pg-body" text={[cv.writing.intro, cv.writing.open].filter(Boolean).join(" ")} />
            </div>
          </section>
        ) : null}

        <span className="orn-flourish pg-print-hide" aria-hidden="true" />

        <section className="container pg-section pg-cv-closing pg-print-hide" aria-labelledby="cv-closing" data-enter="">
          <h2 id="cv-closing" className="pg-h2">
            {cv.closing.heading}
          </h2>
          <Paragraphs className="pg-body" text={cv.closing.body} />
          <p className="pg-actions">
            <a href={`mailto:${PERSON.email}`} className="btn btn-primary">
              {fillIn(t("cv.ui.email"), { email: PERSON.email })}
            </a>
          </p>
        </section>
      </article>
      <JsonLd data={cvJsonLd(copy, portraitUrl(portraitOf(people)))} />
    </PageFrame>
  );
}
