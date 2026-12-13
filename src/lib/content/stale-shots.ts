/**
 * The frames whose words in Notion describe a picture that no longer shows
 * there: a new picture uploaded in Notion, described in Notion by the code's
 * words for the file it replaced (src/lib/content/shot-words.ts). Read from
 * the database as the site reads it, for `npm run notion:seed-copy` to
 * report; nothing here writes.
 *
 * Words alone can't tell: most uploads are the code's own file uploaded
 * again, and the code's words are right for those. So each frame whose words
 * are the code's has its picture compared with the code's file, and only a
 * different picture is named.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { isHideable, type SlotKey } from "@/lib/copy/slots";
import { loadSharp } from "@/lib/media/media-resize";
import { everyRow, queryDataSource, type NotionClient } from "@/lib/notion/client";
import { rowProperty } from "@/lib/notion/properties";
import { contentQuery, readContent, type Schema } from "@/lib/notion/rows";
import type { MediaRef, NotionRow } from "@/lib/notion/types";
import { workCopy } from "@/lib/pages/work-words";

import { shotsInCodeWords } from "./shot-words";
import { shotFrames } from "./work-pictures";

/** A frame whose words describe the file its picture replaced; `unchecked`
 *  when its picture could not be read to be compared, so it is named all
 *  the same, to be looked at by eye. */
export type StaleShot = { key: SlotKey; words: string; unchecked?: true };

/** How far apart two pictures look, as each is shrunk to 32 by 32 in grey:
 *  their mean difference, 0 to 255. Undefined without `sharp`. */
export async function lookApart(a: Buffer, b: Buffer): Promise<number | undefined> {
  const sharp = await loadSharp();
  if (!sharp) return undefined;
  const grey = async (input: Buffer) =>
    sharp(input, { failOn: "error" }).flatten({ background: "#fff" }).greyscale().resize(32, 32, { fit: "fill" }).raw().toBuffer();
  const [x, y] = await Promise.all([grey(a), grey(b)]);
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += Math.abs(x[i] - y[i]);
  return sum / x.length;
}

/** The furthest apart one picture and its own re-upload look. Her
 *  re-uploads of the code's screenshots, resized and re-encoded, came within
 *  5; the new pictures that kept the code's words, 14 and more. */
export const SAME_PICTURE = 10;

/** An uploaded file's address, as the rows just read give it (Notion's last
 *  an hour, so it is used at once), or its own for a link. */
function addressOf(rows: readonly NotionRow[], ref: MediaRef): string | undefined {
  if (ref.external) return ref.external;
  const row = rows.find((each) => each.id === ref.id);
  return row && ref.prop ? rowProperty(row, ref.prop)?.files?.[ref.index ?? 0]?.file?.url : undefined;
}

/** A file's bytes from its address, within twenty seconds. */
async function download(url: string): Promise<Buffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${response.status} for a picture`);
  return Buffer.from(await response.arrayBuffer());
}

export type StaleShotOptions = {
  /** reads an uploaded picture's address */
  load?: (url: string) => Promise<Buffer>;
  /** where `public/` is: the code's files are under it */
  root?: string;
};

/**
 * Every frame of work the code has whose picture was uploaded in Notion, is
 * not the code's file, and is described in Notion (its row's `Alt:` line,
 * else its Site Copy row) by the code's words for that file. A row's page
 * body never describes a picture, so no body is read.
 */
export async function staleShots(
  client: NotionClient,
  dataSourceId: string,
  schema: Schema,
  { load = download, root = process.cwd() }: StaleShotOptions = {},
): Promise<StaleShot[]> {
  const rows = await everyRow((body) => queryDataSource(client, dataSourceId, body), contentQuery(schema));
  const { copy, workWords, workPictures, pictures } = readContent(rows, { hasKind: schema.hasKind, hideable: isHideable });
  const out: StaleShot[] = [];
  for (const { key, words, uploaded, file } of shotsInCodeWords({ ...copy, ...workCopy(workWords, copy) }, shotFrames({ workPictures, pictures }))) {
    const url = addressOf(rows, uploaded);
    // A file that can't be fetched, read or decoded as a picture is named
    // to be looked at; it never stops the report.
    const apart = url
      ? await Promise.all([load(url), readFile(path.join(root, "public", file.src))])
          .then(([theirs, ours]) => lookApart(theirs, ours))
          .catch(() => undefined)
      : undefined;
    if (apart === undefined) out.push({ key, words, unchecked: true });
    else if (apart > SAME_PICTURE) out.push({ key, words });
  }
  return out;
}
