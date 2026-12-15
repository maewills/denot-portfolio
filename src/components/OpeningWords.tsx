/**
 * A page's opening words, set as the About page sets "In short": in one
 * reading column in the middle of the page, under its centred title, read
 * from the left. The first paragraph is the lede, in the display face, its
 * first letter a large italic pumpkin capital; any paragraphs after it stand
 * right of the site's sprig (globals.css, .sprig-quote), or, given `aside`,
 * those words do. The owner asked for Services and Sponsor to open the way
 * About does (15 December 2026).
 */
import { paragraphsOf } from "@/lib/copy/reader";
import { Lines } from "@/components/Paragraphs";

export function OpeningWords({ text, aside }: { text: string; aside?: string }) {
  const [lede, ...rest] = paragraphsOf(text);
  // given `aside`, every paragraph of `text` after the lede still shows, before it
  const more = aside === undefined ? rest : [...rest, ...paragraphsOf(aside)];
  if (!lede) return null;
  return (
    <div className="container pg-opening" data-enter="">
      <p className="pg-lede pg-opening-lede">
        <Lines text={lede} />
      </p>
      {more.length ? (
        <div className="pg-quote sprig-quote pg-opening-more">
          {more.map((paragraph, i) => (
            <p key={i} className="pg-body">
              <Lines text={paragraph} />
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
