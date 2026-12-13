# Selected Work: the book on the homepage

The `#work` section is a book that fills the section: each project is a
spread (one page on a phone) and moving between projects turns a page.
Visitors can click or tap a page, drag or swipe it, use the arrow keys, or
the controls underneath. A dragged page turns when it is let go past a third
of the way, or flicked; held still and then let go, it is not flicked,
however fast it was brought there (`releaseVelocity` in
`src/components/folio/flip-math.ts`). "Read the case study" opens
`/work/<id>`: as a panel over the book when clicked from the site, and as a
full page when the address is opened directly, so every study can be shared
and found by search.

## The corner lift, and turns in the air

About 0.7s after the book first comes into view, its first page lifts a
corner and falls back, to show that it turns. While a page is in the air the
pages under it are pictures, their links plain words, so the lift ends the
moment the reader comes to the book: a pointer onto it, a finger on it, or
the keyboard into it (`settlePeek` in `use-flip.ts`). It never starts under
a pointer or with the keyboard already in the book. A press on "Read the
case study" mid-lift opens the study, as it would at rest.

A turn asked for while a page is already turning is kept, not dropped: three
quick clicks on the right page turn three pages, one after another, and a
numeral or an arrow key pressed meanwhile is where the book ends up.

## Closing a case study

The panel closes by going Back, so the address is the page it opened over
again and the browser's Back closes it too. It goes Back once for each
closing: a double click on "Back to all work", or Escape pressed as it is
clicked, is one closing, not two, and never leaves the page under it as well.

A link within a page (the Work page's contents, the skip link, a table of
contents in a Notion page) makes a history entry without Next's own record
of the page, and Next does not go back onto such an entry: after one, the
panel would take two presses of Back to close. `HistoryKeeper`, in the root
layout, gives each such entry the page's own
(`src/lib/browser/fragment-history.ts`), so one press is always enough.

## Words

Every word is a Site Copy row in Notion: `book.` for the book,
`book.project.<id>.` for each project, `study.` for a case study
([docs/site-copy.md](site-copy.md)). A work's name, type, line, year, role,
client, link and chapter are also on its own Work row (Title, Work Type,
Description, Year, Role, Client, Link, Theme), which wins, and the row's
page tells its story under headings (The problem, What I did, What came of
it…), which wins over all of them ([A piece of work's own
row](site-copy.md#a-piece-of-works-own-row)).

## Order, set in Notion

Each piece of work has a row with **Kind** = Work and its id in **Slug**.
Give a case study a number in **Order** to put it in the book, at that
place; leave Order empty to leave it out. Either way it keeps its
`/work/<id>` page and its plate on the Work page. Each Work-page chapter's
case studies follow the same numbers, the unnumbered after, and "Next study"
reads the Work page from top to bottom: chapter by chapter, each chapter's
case studies and then its other work, so it follows a piece you move to
another chapter with its Theme (`src/lib/site/reading-order.ts`). An
unticked or **Hidden** row counts as no number, and a number on work outside
the six Selected Work studies (Google Retail Training, The Sailor's Oracle)
does nothing: the book holds only those six. That work has a case study all
the same, shorter, at `/work/<slug>`, and so does new work: a ticked Work
row with a new Slug is on the Work page with no code ([Adding work or a
chapter from Notion](site-copy.md#adding-work-or-a-chapter-from-notion))
(`EntryStudyContent`), read in the Work page's order. With no numbers at
all, the book holds every Selected Work study in the order of
`src/lib/site/projects.ts`. Changes show within a minute, with no deploy
(`src/lib/site/book.ts`).

## Adding a project

Add it to `src/lib/site/projects.ts` (the fields are described in
`src/lib/site/project-types.ts`), then run `npm run notion:seed-copy`. The
book, the case study, its `/work/<id>` page and the sitemap all follow.

## Adding other work

Add it to `ENTRIES` in `src/lib/site/portfolio.ts`, then run `npm run
notion:seed-copy`. Its plate on the Work page, its case study at
`/work/<slug>` and its line in llms.txt follow; so does the sitemap, unless
it is client work (`clientWork: true`), which stays low key
([docs/seo.md](seo.md), rule 2).

## Screenshots

Upload them to the work's row in Notion, **Desktop Image** and **Mobile
Image**, and say what each shows in **Desktop Alt** and **Mobile Alt**: within a minute they are in the book, the case study and on
`/work`, in place of the files in `public/work/` named under `shots`. A
frame with neither shows "Coming soon". The same goes for the Art page's
chapters, on their Art rows
([docs/site-copy.md](site-copy.md#pictures-of-the-work-and-the-art)).

## Links out

A project with a `site` gets a "Visit …" link under its screenshots in the
book, and at the top and end of its case study. Its Work row's **Link**
moves it.

## Placeholder copy

The top of `projects.ts` says which projects were written from their live
sites and which still hold invented stand-ins.

## Code

`src/components/folio/` is the book (`flip-math.ts` holds the page-turn
arithmetic, `use-flip.ts` the turn engine); `src/components/case-study/` is
the study (`study.tsx` loads one for both its page and its panel,
`parts.tsx` holds what the two kinds of study share); `src/app/@modal/` is
what makes it open as a panel.
