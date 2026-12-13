// @vitest-environment node
/**
 * The pencil: a previous reader's marks (globals.css, "Ex Libris ornaments").
 * Every pencilled word, in the handwriting face or in pencilled capitals (a
 * CV's dates, a slip's dates, a case study's year), is the one pencil colour
 * and writes itself in (src/components/ornaments/Handwritten.tsx); the
 * capitals are drawn through the pencil's grain, and on paper everything is
 * simply down.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { OrnamentDefs } from "@/components/ornaments/Ornaments";
import { allRules, canonical, declared, media, styleOf, stylesheet } from "@/test/css";
import { readSource, sourceFiles } from "@/test/files";

const globals = stylesheet("src/app/globals.css");
const sheets = sourceFiles("src", /\.css$/).map((file) => ({ file, rules: allRules(stylesheet(file)) }));

/** The classes that set words in pencil: the handwriting face's and the capitals'. */
const PENCIL = ["hand", "pg-ps-hand", "fn-signoff-mark", "pencil-caps", "pencil-date"];

/** Every element the components draw with a class, by its tag: its classes as written (the fixed part of a template). */
function classedElements(): { file: string; tag: string; classes: string[] }[] {
  return sourceFiles("src", /\.tsx$/).flatMap((file) => {
    const source = ts.createSourceFile(file, readSource(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const found: { file: string; tag: string; classes: string[] }[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attr = node.attributes.properties.find((p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === "className");
        const value = attr?.initializer;
        const text = !value ? "" : ts.isStringLiteral(value) ? value.text : value.getText().replace(/\$\{[^}]*\}/g, " ");
        const classes = text.match(/[a-z][\w-]*/gi) ?? [];
        if (classes.length) found.push({ file, tag: node.tagName.getText(), classes });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
  });
}

const elements = classedElements();
const pencilled = elements.filter(({ classes }) => classes.some((c) => PENCIL.includes(c)));

/** The classes of the compound a selector styles (its last), for each selector in the list. */
const subjects = (selector: string) => canonical(selector).map((one) => (one.split(/\s*[\s>+~]\s*/).at(-1)!.match(/\.([\w-]+)/g) ?? []).map((c) => c.slice(1)));

describe("every pencilled word", () => {
  it("is written in by the pencil: nothing in pencil is drawn but by Handwritten", () => {
    expect(pencilled.length).toBeGreaterThanOrEqual(8);
    for (const { file, tag, classes } of pencilled) expect(tag, `${file}: ${classes.join(" ")}`).toBe("Handwritten");
  });

  it("is in the CV's dates, the slip's dates and a case study's year, as well as the handwriting", () => {
    const where = (cls: string) => pencilled.filter(({ classes }) => classes.includes(cls)).map(({ file }) => file).sort();
    // the CV pencils a job's dates, and an early job's place
    expect(where("pencil-caps")).toEqual(["src/app/cv/page.tsx", "src/app/cv/page.tsx", "src/components/case-study/CaseStudyContent.tsx", "src/components/home/LibraryCard.tsx"]);
    expect(where("pencil-date")).toEqual(["src/components/case-study/CaseStudyContent.tsx", "src/components/home/LibraryCard.tsx"]);
  });
});

describe("the pencil's colour", () => {
  it("is one token, the season's ash, which holds 4.5:1 on every season's paper (tokens-css.test.ts)", () => {
    expect(declared(globals, "--color-pencil")).toEqual(["var(--color-ash)"]);
  });

  it("is the colour of every rule that sets words in the hand, and of the pencilled capitals", () => {
    const hand = sheets.flatMap(({ file, rules }) =>
      rules.filter(({ declarations }) => [declarations["font-family"], declarations.font].some((v) => v?.includes("var(--font-hand)"))).map((r) => ({ file, ...r })),
    );
    expect(hand.map(({ selector }) => selector).sort()).toEqual([".fn-signoff-mark", ".hand", ".pg-ps-hand"]);
    for (const { file, selector, declarations } of hand) expect(declarations.color, `${file} ${selector}`).toBe("var(--color-pencil)");
    expect(styleOf(globals, ".pencil-caps").color).toBe("var(--color-pencil)");
  });

  it("is changed by nothing a pencilled word wears, but the chalk it is in on the footer's dark band", () => {
    // every class worn with a pencil class, as the components draw them
    const worn = new Set(pencilled.flatMap(({ classes }) => classes));
    const set = sheets.flatMap(({ file, rules }) =>
      rules
        .filter(({ selector, declarations }) => ("color" in declarations || "opacity" in declarations) && subjects(selector).some((classes) => classes.some((c) => worn.has(c))))
        .map(({ selector, declarations }) => `${file} ${selector} ${declarations.color ?? ""}${declarations.opacity ? ` opacity ${declarations.opacity}` : ""}`.trim()),
    );
    expect(set.sort()).toEqual(
      [
        "src/app/globals.css .fn-signoff-mark var(--color-pencil)",
        "src/app/globals.css .footer-mw var(--k-f2e4c4)",
        "src/app/globals.css .hand var(--color-pencil)",
        "src/app/globals.css .pencil-caps var(--color-pencil)",
        "src/app/site-pages.css .pg-ps-hand var(--color-pencil)",
      ].sort(),
    );
  });
});

describe("the pencilled capitals", () => {
  it("are drawn through the pencil's grain, never the stamps' ink, and that grain is on every page", () => {
    expect(styleOf(globals, ".pencil-caps").filter).toBe("url(#orn-pencil)");
    const defs = renderToStaticMarkup(createElement(OrnamentDefs));
    // every filter a stylesheet names is one the page mounts
    const named = new Set(sheets.flatMap(({ rules }) => rules.flatMap(({ declarations }) => [...(declarations.filter ?? "").matchAll(/url\(#([\w-]+)\)/g)].map((m) => m[1]))));
    expect([...named].sort()).toEqual(["orn-ink", "orn-pencil"]);
    for (const id of named) expect(defs).toContain(`<filter id="${id}"`);
    // the grain wavers less than the ink and has no blots: one waver, one grain
    const pencil = defs.slice(defs.indexOf('<filter id="orn-pencil"'));
    expect(pencil.match(/<feTurbulence/g)).toHaveLength(2);
    expect(pencil).toContain('scale="1.8"');
  });
});

describe("on paper", () => {
  it("has every letter and line down, scrolled to or not, and the capitals crisp", () => {
    const print = media(globals, "print");
    expect(styleOf(print, ".handwritten[data-write] .hw-letter")).toMatchObject({ "clip-path": "none", transition: "none" });
    expect(styleOf(print, ".handwritten[data-write]")).toMatchObject({ "--hw-line": "100%", transition: "none" });
    expect(styleOf(print, ".pencil-caps").filter).toBe("none");
  });
});
