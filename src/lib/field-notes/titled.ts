/**
 * A Field Note found by its title, as the CV's "Writing and ideas" names her
 * recent notes (src/lib/site/cv.ts): the live note of that title, matched
 * without regard to case, accents, spacing or a closing full stop, so a note
 * renamed in Notion stops being linked rather than linking somewhere else.
 */
import { headingKey } from "@/lib/text-key";
import type { FieldNote } from "@/lib/notion/rows";
import { liveNotes, noteUrl } from "./select";

/** Where the live note titled `title` is, or undefined when there is none. */
export function notePathTitled(notes: FieldNote[], title: string, now: Date = new Date()): string | undefined {
  const key = headingKey(title);
  if (!key) return undefined;
  const note = liveNotes(notes, now).find((n) => headingKey(n.title) === key);
  return note ? noteUrl(note) : undefined;
}
