/**
 * /llms.txt: the site in plain text, for AI assistants. It is an emerging
 * convention (llmstxt.org), not a standard every assistant reads, so it only
 * repeats what the pages already say, in the same Site Copy words.
 */
import { projects, workUrl } from "@/lib/site/projects";
import { commaList } from "@/lib/seo/metadata";
import { artSectionsWithWords } from "@/lib/copy/art";
import { cvWithWords } from "@/lib/copy/cv";
import { entriesWithWords, themesWithWords } from "@/lib/copy/portfolio";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { servicesWithWords } from "@/lib/copy/services";
import type { SiteContent } from "@/lib/content/store";
import { copyReader } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { projectKey } from "@/lib/copy/projects";
import { chaptersOn, DRAWINGS_CHAPTER, elsewhereUrl, isChapterOn } from "@/lib/site/art";
import { ABOUT_PATH, ART_PATH, CV_PATH, LINKS_PATH, PERSON, WORK_PATH } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";
import { entryUrl } from "@/lib/site/portfolio";
import { SERVICES_PATH } from "@/lib/site/services";
import { headingKey } from "@/lib/text-key";

/** A link line; its note on the one line, however many paragraphs it has. */
const link = (name: string, path: string, note?: string) => `- [${name}](${SITE_URL}${path})${note ? `: ${note.replace(/\s+/g, " ").trim()}` : ""}`;

/** What llms.txt is written from: the site's content, as its sibling
 *  builders take it. Only `copy` is required; the rest default to none. */
export type LlmsContent = Pick<SiteContent, "copy"> & Partial<Pick<SiteContent, "filed" | "links" | "artOff" | "newWork" | "newArt">>;

/** `content.filed`: the chapter a Work row in Notion files each piece of
 *  work under (src/lib/pages/work-words.ts, filedUnder). `content.links`: the
 *  Site Copy rows' Links, where Notion has moved her art elsewhere
 *  (src/lib/site/art.ts): a chapter whose art is off this site links there.
 *  `content.artOff`: the Art page's chapters an unticked Art row takes off
 *  it, left out here too. `notes`: the Field Notes to list. */
export function llmsText(
  { copy, filed = {}, links = {}, artOff = [], newWork = [], newArt = [] }: LlmsContent,
  notes: { title: string; path: string; description?: string }[] = [],
): string {
  const t = copyReader(copy);
  const name = t("meta.site.author");
  const person = personWithWords(t);
  const cv = cvWithWords(t);
  const entries = entriesWithWords(t, { filed, extra: newWork });
  const services = servicesWithWords(t);
  const lines = [
    `# ${name}`,
    "",
    `> ${person.description}`,
    "",
    `Also known as ${commaList(t("jsonld.person.alternateNames")).join(" and ")}. Posts as ${PERSON.handle}. Based in ${t("profile.ui.facts.basedValue")}. Contact: ${PERSON.email}.`,
    `${t("jsonld.organization.description")} Its website is ${SITE_URL}.`,
    "",
    "## Pages",
    "",
    link(t("meta.about.title"), ABOUT_PATH),
    link(t("meta.cv.title"), CV_PATH),
    link(t("meta.portfolio.title"), WORK_PATH),
    link(t("meta.services.title"), SERVICES_PATH, t("meta.services.description")),
    link(t("meta.art.title"), ART_PATH),
    link(t("meta.field-notes.title"), "/field-notes"),
    link(t("meta.links.title"), LINKS_PATH),
    "",
    `## ${services.title}`,
    "",
    // each offer, who it is for, and its facts (its price, its timeline), as the page gives them
    ...services.offers.map((offer) =>
      link(
        offer.title,
        `${SERVICES_PATH}#${offer.id}`,
        [offer.who ? fillIn(services.who, { who: offer.who }) : "", offer.body, ...offer.facts.map((fact) => `${fact.label}: ${fact.value}`)]
          .filter(Boolean)
          .map((part) => (/[.!?]$/.test(part.trim()) ? part.trim() : `${part.trim()}.`))
          .join(" "),
      ),
    ),
    "",
    "## Questions",
    "",
    ...person.questions.flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
    "## Work",
    "",
    ...themesWithWords(t, filed).flatMap((theme) => [
      `### ${theme.title}`,
      "",
      ...theme.projects
        .map((id) => projects.find((project) => project.id === id))
        .filter((project) => project !== undefined)
        .map((project) => link(t(projectKey(project.id, "name")), workUrl(project), t(projectKey(project.id, "hook")))),
      ...entries.filter((entry) => entry.theme === theme.id).map((entry) => link(entry.name, entryUrl(entry), entry.summary)),
      "",
    ]),
    "## Experience",
    "",
    ...cv.experience.map(
      (job) =>
        `- ${[job.title, job.organisation].filter(Boolean).join(", ")}${job.client ? ` (${fillIn(t("cv.ui.client"), { client: job.client })})` : ""}, ${job.from && job.to ? fillIn(t("cv.ui.dates"), { from: job.from, to: job.to }) : job.from || job.to}${job.place ? `, ${job.place}` : ""}.`,
    ),
    "",
    `### ${t("cv.ui.heading.earlier")}`,
    "",
    cv.earlier,
    "",
    ...cv.earlierWork.map((job) => `- ${[job.title, job.organisation].filter(Boolean).join(", ")}${job.place ? `, ${job.place}` : ""}.`),
    "",
    "## Education",
    "",
    ...cv.education.map((q) => `- ${[q.award, q.school, q.place].filter(Boolean).join(", ")}.`),
    "",
    `## ${t("cv.ui.heading.writing")}`,
    "",
    ...[cv.writing.intro, cv.writing.notes.length && cv.writing.label ? `${cv.writing.label}:` : ""].filter(Boolean),
    // each recent note, linked when it is one of the notes listed below
    ...cv.writing.notes.map((title) => {
      const listed = notes.find((n) => headingKey(n.title) === headingKey(title));
      return listed ? link(listed.title, listed.path) : `- ${title}`;
    }),
    ...(cv.writing.open ? [cv.writing.open] : []),
    "",
    "## Profiles",
    "",
    ...profilesWithWords(t).map((profile) => `- [${profile.label}](${profile.href})`),
    "",
    `## ${t("art.ui.title")}`,
    "",
    // the chapters on the Art page: an unticked Art row takes one off (src/lib/site/art.ts)
    ...(isChapterOn(DRAWINGS_CHAPTER, artOff) ? [link(t("art.ui.drawings.heading"), `${ART_PATH}#${DRAWINGS_CHAPTER}`, t("art.ui.drawings.intro"))] : []),
    ...chaptersOn(artSectionsWithWords(t, newArt), artOff).map((section) =>
      section.visit || section.place
        ? `- [${section.title}](${section.visit?.url ?? elsewhereUrl(section.place!, links)}): ${section.body.join(" ").replace(/\s+/g, " ").trim()}`
        : link(section.title, `${ART_PATH}#${section.id}`, section.body.join(" ")),
    ),
    "",
  ];
  if (notes.length) {
    lines.push(`## ${t("meta.field-notes.title")}`, "", ...notes.map((n) => link(n.title, n.path, n.description)), "");
  }
  return lines.join("\n");
}
