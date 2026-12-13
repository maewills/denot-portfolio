/**
 * The CV's Page row: its body read as the CV's words, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { CV_WORK } from "@/lib/site/portfolio";
import { cvWithWords, cvWorkKey, cvWorkWithWords, earlyKey, educationKey, jobKey, skillKey } from "@/lib/copy/cv";
import type { SiteCopy } from "@/lib/copy/slots";
import { slotPath } from "@/lib/copy/reader";
import type { T } from "@/lib/copy/words";
import { h2, h3, li, p, type NewBlock } from "./body-blocks";
import { pageWordsCollector, linesOf, matchByName, namesOf, paragraphs, type PageBody, type PageLine, type PageWords, type Said } from "./page-lines";
import { fieldSet, labelLine, splitLabel } from "./field-lines";
import { sortSections, type OwnPage, type OwnPart } from "./page-own";
import { headingKey } from "@/lib/text-key";

type CvPart = "quote" | "profile" | "what" | "work" | "experience" | "skills" | "education" | "writing";

const CV_PARTS: OwnPart<CvPart>[] = [
  { part: "quote", slot: "cv.ui.heading.quote", also: ["Quote", "Quotation", "Epigraph", "Motto"] },
  { part: "profile", slot: "cv.ui.heading.profile", also: ["Profile", "Intro", "Introduction", "About me"] },
  { part: "what", slot: "cv.ui.heading.what", also: ["What I do", "What I can do", "Services"] },
  { part: "work", slot: "cv.ui.heading.work", also: ["Selected work", "Work", "Projects"] },
  { part: "experience", slot: "cv.ui.heading.experience", also: ["Experience", "Work experience", "Career", "Employment"] },
  { part: "skills", slot: "cv.ui.heading.skills", also: ["Skills and tools", "Skills", "Tools", "Skills & tools"] },
  { part: "education", slot: "cv.ui.heading.education", also: ["Education", "Qualifications"] },
  { part: "writing", slot: "cv.ui.heading.writing", also: ["Writing and ideas", "Writing", "Ideas", "Writing and talks", "Field notes"] },
];

/** A line that lists her notes: a label, a colon, and two or more titles
 *  set apart by a middle dot, a bullet or a bar ("Recent field notes: A · B"). */
const NOTES_LINE = /^([^:]{1,60}):\s*(.+?\s[\u00b7\u2022|]\s.+)$/;
const NOTE_SPLIT = /\s+[\u00b7\u2022|]\s+/;

/** A job's fields, by the labels a body may give them. */
const JOB_FIELDS = fieldSet({
  organisation: ["Organisation", "Organization", "Company", "Employer"],
  client: ["Client"],
  dates: ["Dates", "Years"],
  place: ["Place", "Where", "Location"],
});

/** A qualification's fields. */
const SCHOOL_FIELDS = fieldSet({
  school: ["School", "University", "College"],
  place: ["Place", "Where"],
});

/** Where the quote over the Profile is from, by the labels a body may give it. */
const QUOTE_FIELDS = fieldSet({ cite: ["Source", "From", "Cite", "Citation", "Credit", "By"] });

/** The names of the Experience entry that opens her undated early work (its
 *  heading, `cv.ui.heading.earlier`, and its line, `cv.earlier`): these, the
 *  heading's words as the site has them, or any name that starts with Early
 *  or Earlier ("Early work in the Bay Area"). */
const EARLIER_NAMES = ["Earlier", "Earlier in my career", "Earlier career", "Before that"] as const;
const EARLIER = new Set(EARLIER_NAMES.map(headingKey));
const isEarlier = (name: string, copy: SiteCopy) => {
  const key = headingKey(name);
  return EARLIER.has(key) || /^earl(y|ier)\b/.test(key) || namesOf(copy, "cv.ui.heading.earlier").some((known) => headingKey(known) === key);
};

/** How a Dates line may join its two years, tried in turn. */
const DATES = [/^(.+?)\s+(?:to|until|till)\s+(.+)$/i, /^(.+?)\s*\u2013\s*(.+)$/, /^(.+?)\s*,\s*(.+)$/, /^(.+?)\s+-\s+(.+)$/, /^(.*\d)-(\S.*)$/];

/** A Dates line's two ends: "2021 to 2026", "2021–2026", "2026 to present".
 *  One alone is when it began. (A spaced en dash or an em dash has already
 *  become a comma, src/lib/notion/dashes.ts.) */
export function datesOf(value: string): { from?: string; to?: string } {
  for (const pattern of DATES) {
    const at = pattern.exec(value);
    if (at) return { from: at[1].trim(), to: at[2].trim() };
  }
  return value.trim() ? { from: value.trim() } : {};
}

/**
 * A CV body's slots. It reads as the CV does:
 *
 *  - Quote: the quote over the Profile (`cv.quote.text`) and where it is from
 *    (`cv.quote.cite`). The quote is its quote blocks, or with none its first
 *    line; where it is from is a `Source:` line, or with none its other lines;
 *  - the opening words, and the lines under Profile: `cv.intro.*`;
 *  - What I do: its list items are `cv.do.*`, a paragraph is `cv.range`;
 *  - Selected work: each Heading 3 a piece of work's name, its lines its summary;
 *  - Experience: each Heading 3 a job's title, with `Organisation:`, `Client:`
 *    `Dates:` and `Place:` lines, its other lines the job's. The body's jobs
 *    are the CV's whole list, in order: more or fewer than the code's. An
 *    entry called Early work... (or Earlier) is the break before her undated
 *    early work: its name `cv.ui.heading.earlier`, its lines `cv.earlier`, and
 *    each entry after it a piece of early work (`cv.early.*`): a title, with
 *    `Organisation:` and `Place:` lines, its other lines its own, no dates;
 *  - Skills and tools: each line `Area: detail`, the whole list;
 *  - Education: each Heading 3 an award, with `School:` and `Place:` lines, the whole list;
 *  - Writing and ideas: its first lines `cv.writing.intro`; a line `Label: A · B`
 *    (or a line ending in a colon, then list items) her notes, `cv.writing.label`
 *    and `cv.writing.note.*`, the whole list; the lines after, `cv.writing.open`;
 *  - and the closing: a last heading the CV does not know, after its own
 *    parts, is the closing's heading (`cv.closing.heading`), its lines the
 *    closing's words.
 */
function cvWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, set, count, list } = pageWordsCollector();
  const { known, closing } = sortSections(body, CV_PARTS, copy);

  if (known.quote) {
    const said = linesOf(known.quote);
    const source = said.filter((line) => QUOTE_FIELDS.read(line.text));
    const rest = said.filter((line) => !source.includes(line));
    const quoted = rest.some((line) => line.quote) ? rest.filter((line) => line.quote) : rest.slice(0, 1);
    const from = source.length ? source.map((line) => ({ ...line, text: QUOTE_FIELDS.read(line.text)![1] })) : rest.filter((line) => !quoted.includes(line));
    put("cv.quote.text", quoted.map((line) => line.text).join(" "), quoted);
    put("cv.quote.cite", from.map((line) => line.text).join(" "), from);
  }

  list(slotPath("cv", "intro"), [...linesOf(body.opening), ...linesOf(known.profile)]);

  const what = linesOf(known.what);
  const range = what.filter((line) => !line.item);
  list(slotPath("cv", "do"), what.filter((line) => line.item));
  put("cv.range", paragraphs(range), range);

  const works = known.work?.entries ?? [];
  matchByName(
    works.map((work) => work.name),
    CV_WORK.map((_, i) => namesOf(copy, cvWorkKey(i + 1, "name"))),
  ).forEach((at, j) => {
    if (at === undefined) return;
    put(cvWorkKey(at + 1, "name"), works[j].name, works[j]);
    put(cvWorkKey(at + 1, "summary"), paragraphs(works[j].lines), works[j].lines);
  });

  const experience = known.experience?.entries ?? [];
  const at = experience.findIndex((entry) => entry.name && isEarlier(entry.name, copy));
  const breaker = at < 0 ? undefined : experience[at];
  if (breaker) {
    put("cv.ui.heading.earlier", breaker.name, breaker);
    put("cv.earlier", paragraphs(breaker.lines), breaker.lines);
  }
  const jobs = (at < 0 ? experience : experience.slice(0, at)).filter((entry) => entry.name);
  jobs.forEach((job, i) => {
    const k = (field: Parameters<typeof jobKey>[1]) => jobKey(i + 1, field);
    put(k("title"), job.name, job);
    let client: PageLine | undefined;
    let place: PageLine | undefined;
    const lines: Said[] = [];
    for (const line of job.lines) {
      const field = JOB_FIELDS.read(line.text);
      if (!field) lines.push(line);
      else if (field[0] === "organisation") put(k("organisation"), field[1], line);
      else if (field[0] === "client") client = { ...line, text: field[1] };
      else if (field[0] === "place") place = { ...line, text: field[1] };
      else {
        const { from, to } = datesOf(field[1]);
        put(k("from"), from, line);
        put(k("to"), to, line);
      }
    }
    // a job names a client only when the body says so: the code's client for
    // this place in the list may be another job's
    set(k("client"), client?.text ?? "", client ?? [job, ...job.lines]);
    // and a place, likewise
    set(k("place"), place?.text ?? "", place ?? [job, ...job.lines]);
    list(k("summary"), lines);
  });
  count(slotPath("cv", "job"), jobs.length, jobs.flatMap((job) => [job, ...job.lines]));

  // her early work: undated, so a Dates or Client line under one is left out
  const early = at < 0 ? [] : experience.slice(at + 1).filter((entry) => entry.name);
  early.forEach((job, i) => {
    const k = (field: Parameters<typeof earlyKey>[1]) => earlyKey(i + 1, field);
    put(k("title"), job.name, job);
    let place: PageLine | undefined;
    const lines: Said[] = [];
    for (const line of job.lines) {
      const field = JOB_FIELDS.read(line.text);
      if (!field) lines.push(line);
      else if (field[0] === "organisation") put(k("organisation"), field[1], line);
      else if (field[0] === "place") place = { ...line, text: field[1] };
    }
    set(k("place"), place?.text ?? "", place ?? [job, ...job.lines]);
    list(k("summary"), lines);
  });
  count(slotPath("cv", "early"), early.length, early.flatMap((job) => [job, ...job.lines]));

  const skills = linesOf(known.skills);
  skills.forEach((line, i) => {
    const [area, detail] = splitLabel(line.text);
    put(skillKey(i + 1, "area"), area, line);
    put(skillKey(i + 1, "detail"), detail, line);
  });
  count(slotPath("cv", "skill"), skills.length, skills);

  const education = (known.education?.entries ?? []).filter((entry) => entry.name);
  education.forEach((entry, i) => {
    const k = (field: Parameters<typeof educationKey>[1]) => educationKey(i + 1, field);
    put(k("award"), entry.name, entry);
    let school: PageLine | undefined;
    let place: PageLine | undefined;
    for (const line of entry.lines) {
      const field = SCHOOL_FIELDS.read(line.text);
      if (field?.[0] === "school") school = { ...line, text: field[1] };
      else if (field?.[0] === "place") place = { ...line, text: field[1] };
    }
    // as a client: the school and place only this qualification names (a
    // certification may name neither)
    set(k("school"), school?.text ?? "", school ?? [entry, ...entry.lines]);
    set(k("place"), place?.text ?? "", place ?? [entry, ...entry.lines]);
  });
  count(slotPath("cv", "education"), education.length, education.flatMap((entry) => [entry, ...entry.lines]));

  const writing = known.writing ? linesOf(known.writing) : [];
  if (known.writing) {
    const at = writing.findIndex((line) => !line.item && NOTES_LINE.test(line.text));
    const firstItem = writing.findIndex((line) => line.item);
    let before: PageLine[] = [];
    let after: PageLine[] = [];
    let label: PageLine | undefined;
    let notes: Said[] = [];
    if (at >= 0) {
      const [, name, titles] = NOTES_LINE.exec(writing[at].text)!;
      label = { ...writing[at], text: name.trim() };
      notes = titles.split(NOTE_SPLIT).map((text) => ({ ...writing[at], text: text.trim() }));
      before = writing.slice(0, at);
      after = writing.slice(at + 1);
    } else if (firstItem >= 0) {
      const lead = writing[firstItem - 1];
      const leads = lead && !lead.item && /:\s*$/.test(lead.text);
      if (leads) label = { ...lead, text: lead.text.replace(/:\s*$/, "").trim() };
      before = writing.slice(0, leads ? firstItem - 1 : firstItem);
      notes = writing.filter((line) => line.item);
      after = writing.slice(writing.findLastIndex((line) => line.item) + 1);
    } else before = writing;
    const words = (lines: PageLine[]) => lines.filter((line) => !line.item);
    // the part is the body's whole: a line it leaves out is left off the page
    set("cv.writing.intro", paragraphs(words(before)), words(before).length ? words(before) : known.writing);
    if (label) put("cv.writing.label", label.text, label);
    list(slotPath("cv", "writing", "note"), notes);
    set("cv.writing.open", paragraphs(words(after)), words(after).length ? words(after) : known.writing);
  }

  if (closing) {
    put("cv.closing.heading", closing.name, closing);
    put("cv.closing.body", paragraphs(closing.lines), closing.lines);
  }
  return words;
}

// ---------------------------------------------------------------- writing

function cvBlocks(t: T): NewBlock[] {
  const cv = cvWithWords(t);
  return [
    h2(t("cv.ui.heading.quote")),
    p(t("cv.quote.text")),
    ...(t("cv.quote.cite") ? [QUOTE_FIELDS.line("cite", t("cv.quote.cite"))] : []),
    h2(t("cv.ui.heading.profile")),
    ...cv.intro.map(p),
    h2(t("cv.ui.heading.what")),
    ...cv.whatIDo.map(li),
    p(cv.range),
    h2(t("cv.ui.heading.work")),
    ...cvWorkWithWords(t).flatMap((work) => [h3(work.name), p(work.summary)]),
    h2(t("cv.ui.heading.experience")),
    ...cv.experience.flatMap((job) => [
      h3(job.title),
      ...(job.organisation ? [JOB_FIELDS.line("organisation", job.organisation)] : []),
      ...(job.client ? [JOB_FIELDS.line("client", job.client)] : []),
      JOB_FIELDS.line("dates", [job.from, job.to].filter(Boolean).join(" to ")),
      ...(job.place ? [JOB_FIELDS.line("place", job.place)] : []),
      ...job.summary.map(p),
    ]),
    h3(t("cv.ui.heading.earlier")),
    ...cv.earlier.split(/\n{2,}/).filter(Boolean).map(p),
    ...cv.earlierWork.flatMap((job) => [
      h3(job.title),
      ...(job.organisation ? [JOB_FIELDS.line("organisation", job.organisation)] : []),
      ...(job.place ? [JOB_FIELDS.line("place", job.place)] : []),
      ...job.summary.map(p),
    ]),
    h2(t("cv.ui.heading.skills")),
    ...cv.skills.map((skill) => li(labelLine(skill.area, skill.detail))),
    h2(t("cv.ui.heading.education")),
    ...cv.education.flatMap((q) => [h3(q.award), ...(q.school ? [SCHOOL_FIELDS.line("school", q.school)] : []), ...(q.place ? [SCHOOL_FIELDS.line("place", q.place)] : [])]),
    h2(t("cv.ui.heading.writing")),
    p(cv.writing.intro),
    ...(cv.writing.notes.length ? [p(`${cv.writing.label}: ${cv.writing.notes.join(" \u00b7 ")}`)] : []),
    p(cv.writing.open),
    h2(cv.closing.heading),
    p(cv.closing.body),
  ];
}

/** The CV, as ./page-body.ts reads and writes it. */
export const CV_PAGE: OwnPage = { words: cvWords, blocks: cvBlocks, slots: ["cv.", "profile."] };
