// @vitest-environment node
/**
 * The owner's rule: the site's shadows are all one shadow, the storybook's
 * (the home page's Selected Work book), kept subtle. globals.css names it
 * once: --shadow for a page, card, picture or panel; --shadow-small for
 * small paper; --shadow-drop for a cut-out shape; --shadow-side for a panel
 * from the side. Every shadow cast anywhere is one of these. A ring
 * (0 0 0 1px) and a shade inside a thing (inset) are not shadows; a glow (a
 * lamp, the moon, a firefly, a hovered icon's light) is light and keeps its
 * own. The Sponsor page's slips are drawn as Field Notes cards: the same
 * paper and the same shadow, with no line round them.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";

import { stylesheet } from "@/test/css";

const ROOT = path.resolve(__dirname, "../..");

/** Every stylesheet of the site, by its path from the repository's root. */
function sheets(dir = "src"): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const at = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sheets(at);
    return entry.name.endsWith(".css") ? [at] : [];
  });
}

/** A shadow's layers, one at a time. */
function layers(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")") depth--;
    else if (value[i] === "," && depth === 0) {
      out.push(value.slice(from, i));
      from = i + 1;
    }
  }
  out.push(value.slice(from));
  return out.map((layer) => layer.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Light, not shadow: each one's selector, and why. */
const GLOWS = [
  /\.season-firefly/, // a firefly's light
  /\.footer-icon:hover/, // the icon lit in pumpkin as it is pointed at
  /\.nav-menu\b/, // not a shadow: the menu's paper carried down past its foot (0 50vh 0)
];

/** A layer that casts a shadow and is not one of the site's own. */
function stray(layer: string): boolean {
  if (layer === "none" || layer.startsWith("inset") || /^var\(--shadow(-small|-side)?\)$/.test(layer)) return false;
  if (/^0(px)? 0(px)? 0(px)? /.test(layer)) return false; // a ring
  return true;
}

describe("the site's shadow", () => {
  it("is one shadow, named once, the storybook's", () => {
    const root: Record<string, string> = {};
    stylesheet("src/app/globals.css").walkRules(":root", (rule) => {
      rule.each((child) => {
        if (child.type === "decl" && child.prop.startsWith("--shadow")) root[child.prop] = child.value.replace(/\s+/g, " ");
      });
    });
    expect(Object.keys(root).sort()).toEqual(["--shadow", "--shadow-drop", "--shadow-side", "--shadow-small"]);
    expect(root["--shadow"]).toBe("0 26px 36px -30px rgb(var(--k-40-20-4) / 0.75)");
  });

  it("is the only shadow any page, card, picture or panel casts", () => {
    const found: string[] = [];
    for (const file of sheets()) {
      postcss.parse(readFileSync(path.join(ROOT, file), "utf8")).walkDecls((decl) => {
        const rule = decl.parent?.type === "rule" ? (decl.parent as postcss.Rule).selector : "";
        if (decl.prop.startsWith("--")) return;
        if (GLOWS.some((glow) => glow.test(rule))) return;
        if (decl.prop === "box-shadow") {
          for (const layer of layers(decl.value)) if (stray(layer)) found.push(`${file} ${rule}: ${layer}`);
        }
        if (decl.prop === "filter" && /drop-shadow\(\s*0(px)?\s+[1-9]/.test(decl.value)) {
          // a drop shadow cast downward is a shadow; one at 0 0 is a glow round the thing
          found.push(`${file} ${rule}: ${decl.value}`);
        }
      });
    }
    expect(found).toEqual([]);
  });

  it("falls under the storybook, the Field Notes cards and the Sponsor slips alike", () => {
    const cast = (file: string, selector: string) => {
      let value = "";
      stylesheet(file).walkRules(selector, (rule) => {
        if (rule.parent?.type !== "root") return;
        rule.each((child) => {
          if (child.type === "decl" && child.prop === "box-shadow") value = child.value;
        });
      });
      return layers(value).filter((layer) => !layer.startsWith("inset"));
    };
    expect(cast("src/components/folio/Folio.module.css", ".book")).toEqual(["var(--shadow)"]);
    expect(cast("src/app/globals.css", ".fn-card-link")).toEqual(["var(--shadow)"]);
    expect(cast("src/app/site-pages.css", ".pg-sponsor")).toEqual(["var(--shadow)"]);
  });

  it("draws the Sponsor slips on the Field Notes cards' paper, with no line round them", () => {
    const decls = (file: string, selector: string) => {
      const out: Record<string, string> = {};
      stylesheet(file).walkRules(selector, (rule) => {
        if (rule.parent?.type !== "root") return;
        rule.each((child) => {
          if (child.type === "decl") out[child.prop] = child.value;
        });
      });
      return out;
    };
    const card = decls("src/app/globals.css", ".fn-card-link");
    const slip = decls("src/app/site-pages.css", ".pg-sponsor");
    expect(card.background).toMatch(/^linear-gradient/);
    expect(slip.background).toBe(card.background);
    expect(slip["box-shadow"]).toBe(card["box-shadow"]);
    expect(slip.border).toBeUndefined();
  });
});
