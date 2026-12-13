/**
 * The words of a frame whose picture was uploaded in Notion.
 *
 * The code's alt text for a frame (src/lib/site/projects.ts,
 * src/lib/site/portfolio.ts) describes the code's own file. A picture
 * uploaded in Notion replaces that file in the frame (src/lib/site/shots.ts),
 * so the file's description no longer says what shows:
 *
 *  - with no words for the frame in Notion (no Desktop Alt or Mobile Alt,
 *    or `Alt:` line, in the work's row, no words in the frame's Site Copy
 *    row), the frame says only what
 *    it is, "<name>, on a computer" (`describeUploadedShots`), until her row
 *    says more. Vague and true beats exact and wrong;
 *  - words in Notion are hers and always show, even when they are the code's
 *    words for the file the picture replaced. `shotsInCodeWords` finds the
 *    frames whose words are the code's, and src/lib/content/stale-shots.ts
 *    keeps those whose picture is not the code's file uploaded again, for
 *    `npm run notion:seed-copy` to report, so she can describe the new
 *    picture; the site never rewrites them.
 */
import { copyText, type SiteCopy } from "@/lib/copy/slots";
import type { SlotKey } from "@/lib/copy/site-copy";
import { entryPrefix } from "@/lib/copy/portfolio";
import { projectPrefix } from "@/lib/copy/projects";
import type { MediaRef } from "@/lib/notion/types";
import { findEntry } from "@/lib/site/portfolio";
import type { ProjectShot } from "@/lib/site/project-types";
import { findProject } from "@/lib/site/projects";
import { DEVICES, shotAlt, type Device, type Shots } from "@/lib/site/shots";

/** The frames that show a picture uploaded in Notion, by the work's id and
 *  screen (src/lib/content/work-pictures.ts, `shotFrames`). */
export type UploadedFrames = Record<string, Partial<Record<Device, MediaRef>>>;

/** A piece of work the code has, as its frames' words need it. */
type Work = { id: string; prefix: string; name: string; files?: Shots };

function workOf(id: string): Work | undefined {
  const project = findProject(id);
  if (project) return { id, prefix: projectPrefix(id), name: project.name, files: project.shots };
  const entry = findEntry(id);
  if (entry) return { id, prefix: entryPrefix(id), name: entry.name, files: entry.shots };
  return undefined;
}

/** Each uploaded frame of work the code has: its slot, the work, and the
 *  code's file for that frame, if it has one. Work in Notion alone has no
 *  slots; its row's words describe its pictures (src/lib/copy/portfolio.ts). */
function* framesOf(frames: UploadedFrames): Generator<{ key: SlotKey; work: Work; device: Device; file?: ProjectShot }> {
  for (const [id, uploaded] of Object.entries(frames)) {
    const work = workOf(id);
    if (!work) continue;
    for (const device of DEVICES) {
      if (uploaded[device]) yield { key: `${work.prefix}.shot.${device}` as SlotKey, work, device, file: work.files?.[device] };
    }
  }
}

/** Whether Notion gives a frame words: a ticked row left blank does not, as a
 *  picture's words can't be hidden (src/lib/copy/slots.ts, `copyText`). */
const worded = (copy: SiteCopy, key: string): boolean => Boolean(copy[key]?.trim());

/** The work's name as the page prints it: its row's Title, else the code's. */
const nameOf = (copy: SiteCopy, work: Work): string => copyText(copy, `${work.prefix}.name` as SlotKey).trim() || work.name;

/**
 * The copy, with every uploaded frame that Notion gives no words described
 * by what it is (`shotAlt`), never by the code's words for the file it
 * replaced. Words written in Notion are left as they are.
 */
export function describeUploadedShots(copy: SiteCopy, frames: UploadedFrames): SiteCopy {
  const out: SiteCopy = { ...copy };
  for (const { key, work, device } of framesOf(frames)) {
    if (!worded(copy, key)) out[key] = shotAlt(nameOf(copy, work), device);
  }
  return out;
}

/** Words as compared: the work's names taken out (a row that renamed the work
 *  keeps the rest of the old words), then only letters and digits. */
function gist(words: string, names: readonly string[]): string {
  let out = words.toLowerCase();
  for (const name of names) if (name.trim()) out = out.split(name.toLowerCase()).join(" ");
  return out.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** A frame whose picture was uploaded in Notion while its words in Notion
 *  are the code's for its own file: the picture uploaded, and that file. */
export type CodeWordedShot = { key: SlotKey; words: string; uploaded: MediaRef; file: ProjectShot };

/**
 * The uploaded frames whose words in Notion are the code's for its own file
 * (a rename of the work, punctuation and capitals aside). Right when the
 * picture is that file uploaded again, as most are; wrong when it is a new
 * one, which only the pictures can tell (src/lib/content/stale-shots.ts).
 */
export function shotsInCodeWords(copy: SiteCopy, frames: UploadedFrames): CodeWordedShot[] {
  const out: CodeWordedShot[] = [];
  for (const { key, work, device, file } of framesOf(frames)) {
    const words = copy[key]?.trim();
    const uploaded = frames[work.id]?.[device];
    if (!words || !file || !uploaded) continue;
    const names = [work.name, nameOf(copy, work)];
    if (gist(words, names) === gist(file.alt, names)) out.push({ key, words, uploaded, file });
  }
  return out;
}
