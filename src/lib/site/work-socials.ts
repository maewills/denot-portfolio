/**
 * A piece of work's own accounts elsewhere, shown as a row of marks on its
 * plate on the Work page (src/app/work/page.tsx), under its description.
 *
 * The code gives a piece of work's accounts (`socials` in src/lib/site/projects.ts
 * and src/lib/site/portfolio.ts).
 * A Work row in Notion can give, move or take away any of them, for any work,
 * in its Text, one line an account (src/lib/notion/rows.ts, `workText`):
 *
 *   Instagram: https://www.instagram.com/starboard.manifest/
 *   TikTok: https://www.tiktok.com/@starboard.manifest
 *   Discord:
 *
 * A line with an address puts that account in place of the code's; a line
 * with none takes the code's away. An address counts only if it is https on
 * the network's own site (or a subdomain of it, as uk.pinterest.com is), so a
 * slip in Notion never sends anyone somewhere else.
 *
 * The marks are the networks' own (src/components/SocialIcon.tsx), always in
 * the order below, and a click on one is counted as social_clicked with the
 * network's id and the location "work".
 */
import type { IconName } from "@/lib/site/icons";

/** The networks a piece of work can have an account on, in the order its marks stand. */
export const WORK_NETWORKS = [
  { id: "instagram", name: "Instagram", hosts: ["instagram.com"] },
  { id: "tiktok", name: "TikTok", hosts: ["tiktok.com"] },
  { id: "pinterest", name: "Pinterest", hosts: ["pinterest.com", "pinterest.co.uk"] },
  { id: "youtube", name: "YouTube", hosts: ["youtube.com"] },
  { id: "threads", name: "Threads", hosts: ["threads.com", "threads.net"] },
  { id: "bluesky", name: "Bluesky", hosts: ["bsky.app"] },
  { id: "linkedin", name: "LinkedIn", hosts: ["linkedin.com"] },
  { id: "discord", name: "Discord", hosts: ["discord.gg", "discord.com"] },
  { id: "whatsapp", name: "WhatsApp", hosts: ["whatsapp.com"] },
  { id: "facebook", name: "Facebook", hosts: ["facebook.com"] },
  { id: "github", name: "GitHub", hosts: ["github.com"] },
] as const satisfies readonly { id: IconName; name: string; hosts: readonly string[] }[];

export type WorkNetwork = (typeof WORK_NETWORKS)[number]["id"];

/** A work's accounts by network, as the code or a Work row gives them. In a
 *  Work row's, "" takes the code's account on that network away. */
export type WorkSocialLinks = Partial<Record<WorkNetwork, string>>;

/** One account, ready for its mark. */
export type WorkSocial = { id: WorkNetwork; name: string; url: string };

const network = (id: WorkNetwork) => WORK_NETWORKS.find((item) => item.id === id)!;

/** The network a Text line's label names ("Instagram", "tiktok", "Bluesky"), in any case. */
export function networkNamed(label: string): WorkNetwork | undefined {
  const key = label.trim().toLowerCase();
  return WORK_NETWORKS.find((item) => item.id === key || item.name.toLowerCase() === key)?.id;
}

/** An address for an account on a network, when it is https on the
 *  network's own site; undefined for anything else. */
export function socialUrl(id: WorkNetwork, raw: string | undefined): string | undefined {
  let url: URL;
  try {
    url = new URL((raw ?? "").trim());
  } catch {
    return undefined;
  }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || !network(id).hosts.some((home) => host === home || host.endsWith(`.${home}`))) return undefined;
  return url.toString();
}

/** A Work row's account lines (src/lib/notion/rows.ts, `workText`: by their
 *  label in lower case) by the network each label names; a label that names
 *  none is passed over. */
export function notionSocials(lines: Record<string, string> | undefined): WorkSocialLinks {
  const out: WorkSocialLinks = {};
  for (const [label, url] of Object.entries(lines ?? {})) {
    const id = networkNamed(label);
    if (id && !(id in out)) out[id] = url;
  }
  return out;
}

/**
 * A work's accounts, in the networks' order: the code's (`own`), with a
 * Work row's account lines (`lines`) laid over them network by network. An
 * address Notion gives that `socialUrl` refuses leaves the code's in place;
 * an empty one takes it away.
 */
export function workSocials(own: WorkSocialLinks | undefined, lines: Record<string, string> | undefined): WorkSocial[] {
  const notion = notionSocials(lines);
  const out: WorkSocial[] = [];
  for (const { id, name } of WORK_NETWORKS) {
    const given = notion[id];
    const url = given === "" ? undefined : (socialUrl(id, given) ?? socialUrl(id, own?.[id]));
    if (url) out.push({ id, name, url });
  }
  return out;
}
