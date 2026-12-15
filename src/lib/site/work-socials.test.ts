import { describe, expect, it } from "vitest";

import { ICON_NAMES } from "@/lib/site/icons";
import { projects } from "@/lib/site/projects";
import { ENTRIES } from "@/lib/site/portfolio";
import { networkNamed, notionSocials, socialUrl, WORK_NETWORKS, workSocials } from "./work-socials";

describe("a piece of work's own accounts", () => {
  it("has a mark for every network", () => {
    for (const { id } of WORK_NETWORKS) expect(ICON_NAMES).toContain(id);
  });

  it("knows a network by its id or its name, in any case", () => {
    expect(networkNamed("Instagram")).toBe("instagram");
    expect(networkNamed(" TikTok ")).toBe("tiktok");
    expect(networkNamed("bluesky")).toBe("bluesky");
    expect(networkNamed("images")).toBeUndefined();
  });

  it("takes only https addresses on the network's own site", () => {
    expect(socialUrl("pinterest", "https://uk.pinterest.com/starboardmanifest/")).toBe("https://uk.pinterest.com/starboardmanifest/");
    expect(socialUrl("discord", "https://discord.gg/EFr4eCu5Mh")).toBe("https://discord.gg/EFr4eCu5Mh");
    expect(socialUrl("instagram", "http://www.instagram.com/x/")).toBeUndefined();
    expect(socialUrl("instagram", "https://instagram.com.evil.example/x")).toBeUndefined();
    expect(socialUrl("instagram", "https://notinstagram.com/x")).toBeUndefined();
    expect(socialUrl("tiktok", "not an address")).toBeUndefined();
    expect(socialUrl("tiktok", undefined)).toBeUndefined();
  });

  it("lays a Work row's lines over the code's accounts, network by network, in the networks' order", () => {
    const own = { discord: "https://discord.gg/abc", instagram: "https://www.instagram.com/own/", tiktok: "https://www.tiktok.com/@own" };
    const lines = {
      // moved
      instagram: "https://www.instagram.com/moved/",
      // taken away
      tiktok: "",
      // a slip: the code's stays
      discord: "https://example.com/discord",
      // added
      bluesky: "https://bsky.app/profile/someone",
      // no such network: passed over
      myspace: "https://myspace.com/x",
    };
    expect(workSocials(own, lines)).toEqual([
      { id: "instagram", name: "Instagram", url: "https://www.instagram.com/moved/" },
      { id: "bluesky", name: "Bluesky", url: "https://bsky.app/profile/someone" },
      { id: "discord", name: "Discord", url: "https://discord.gg/abc" },
    ]);
    expect(workSocials(undefined, undefined)).toEqual([]);
    expect(notionSocials({ instagram: "https://www.instagram.com/a/", myspace: "x" })).toEqual({ instagram: "https://www.instagram.com/a/" });
  });

  it("keeps every account the code gives a project a working address on its network", () => {
    for (const project of projects) {
      const given = Object.keys(project.socials ?? {});
      expect(workSocials(project.socials, undefined).map((social) => social.id).sort(), project.id).toEqual([...given].sort());
    }
    const ids = (id: string) => workSocials(projects.find((p) => p.id === id)!.socials, undefined).map((s) => s.id);
    expect(ids("starboard")).toEqual(["instagram", "tiktok", "pinterest"]);
    expect(ids("deadgoodclub")).toEqual(["instagram", "discord"]);
  });

  it("gives other work its accounts too, World Zombie Day's four among them", () => {
    for (const entry of ENTRIES) {
      const given = Object.keys(entry.socials ?? {});
      expect(workSocials(entry.socials, undefined).map((social) => social.id).sort(), entry.slug).toEqual([...given].sort());
    }
    const zombies = ENTRIES.find((entry) => entry.slug === "world-zombie-day-london")!;
    expect(workSocials(zombies.socials, undefined).map((s) => s.id)).toEqual(["instagram", "discord", "whatsapp", "facebook"]);
  });
});
