/**
 * Words that may run to more than one paragraph, as typed in Notion: a blank
 * line between paragraphs makes a <p> of each, and a single line break
 * inside one is kept as a <br>. A Site Copy row's Text, a Work row's body
 * (src/lib/pages/work-words.ts, bodyCopy) and a Page row's body
 * (src/lib/pages/page-lines.ts, paragraphs) all give words this way.
 *
 * Every other <p> on the site keeps the line breaks too, by CSS
 * (globals.css, "Line breaks typed in Notion"), but shows a blank line as
 * an empty line, not a paragraph's own spacing: draw prose through here.
 */
import { Fragment, type ComponentProps } from "react";

import { linesOf, paragraphsOf } from "@/lib/copy/reader";

/** One paragraph's words, a <br> where a line break was typed. */
export function Lines({ text }: { text: string }) {
  return (
    <>
      {linesOf(text).map((line, i) => (
        <Fragment key={i}>
          {i ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}

/** Each paragraph of `text` a <p>, every one given the rest of the props. */
export function Paragraphs({ text, ...props }: { text: string } & Omit<ComponentProps<"p">, "children">) {
  return (
    <>
      {paragraphsOf(text).map((paragraph, i) => (
        <p key={i} {...props}>
          <Lines text={paragraph} />
        </p>
      ))}
    </>
  );
}
