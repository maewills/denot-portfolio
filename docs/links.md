# The link-in-bio page

[/links](https://denot.app/links) is the page a social profile points to: one
narrow column of big buttons, phone first, with no nav and no leaf pile,
because it is opened inside Instagram's or TikTok's browser on mobile data.
Behind it stands the home page's opening landscape, cut into layers that move
in parallax, and the buttons are slips of paper that deal in, lean, lift and
catch the light.

Every word on it is a Site Copy row (`links.`, `profile.`, and the bookplate's
`ex.bookplate.top` and `ex.bookplate.bottom` round the portrait); see
[site-copy.md](site-copy.md). The page reads in full with no script and with
reduced motion.

## What a visitor sees

1. **The landscape arrives.** A warm fog clears; the sky settles first, the
   trees close in from the sides and the meadow rises, each layer a beat after
   the one behind it. The light at the end of the path breathes slowly and the
   near maple branch sways in the breeze.
2. **The card writes itself in.** The portrait sits in a ring of the
   bookplate's words ("From the library of · Denot · London"), turning once a
   minute. Her name is inked in from the left; the handle, roles and line rise
   in after it.
3. **The buttons deal in,** one after another like cards onto a table, then
   her profiles pop up under them, then the footer.
4. **The season's pieces drift through the picture:** the site's own
   watercolour leaves in autumn, snowflakes and snowballs in winter, blossom
   and petals in spring, dandelion seeds rising in summer. Two falls each,
   then gone, as everywhere on the site. Near ones are larger, softer and
   quicker.

### Moving

| What | How it moves |
| ---- | ------------ |
| A mouse or pen | The layers move against it: the near tree swings furthest, the sky hardly at all, as when a head moves. It eases in rather than jumping. |
| An Android phone | The same, from how it is tilted, measured from however it was held when the page opened. An iPhone asks permission for its tilt, and a link-in-bio page has no business asking, so on an iPhone the picture stays still. |
| Scrolling | With a mouse or a trackpad, you walk into the picture: each layer rises and grows a touch by its depth, so the near tree passes you and the sky stays put. CSS ties this to the scroll (`animation-timeline: scroll()`); where a browser cannot, `BioMotion` does it. On a touch screen the picture holds still as the page scrolls over it: a finger scrolls the page off the browser's own thread, so the walk trailed it, and a phone's bars sliding away jolted every layer mid-swipe; it stuttered on phones until 14 December 2026. |

### The buttons

The buttons, in order (`BIO_LINKS`, `src/lib/site/links.ts`): **See my
work**, the newest Field Note, **About me**, **Work with me** (`/services`),
**Say hello**, then, under a swash, **Sponsor my work**, **Starboard
Manifest** and **The Dead Good Club**. My CV and Field Notes came off in December 2026. Each button
keeps its own Site Copy slot (`links.item.<slot>.label`, `.note`) wherever
it moves: About me is slot 3, Work with me 9, Starboard 4, The Dead Good
Club 5, Say hello 7, Sponsor 8. Moving a button in the code never hands it
another button's words from Notion. In the Links page body, a `[Latest]`
line marks the newest note's place and is never read as a button.

Every button but the first is a paper slip, outlined in pumpkin (1.5px, the
site's accent; the owner chose it for every slip), with no drop shadow (the
site draws none), its words centred. About me, Work with me and Say hello
have a pumpkin sprig in their top left and bottom
right corners (`floral`). The swash (`--orn-flourish`) falls above the first
button with a picture or a mark, wherever that is. Starboard and The Dead
Good Club have their own mark on their left, bare on the paper, their words
centred in the room beside it (`public/links/thumb-*.webp`: Starboard's
star and the Dead Good Club's ghost, from the owner's own files). Sponsor has Ko-fi's cup, bare, its heart in Ko-fi's red
(`SocialIcon` `tinted`).

- **Every button** lifts on hover with a spring, leans towards the mouse (the
  edge under it dips away, a wide button leaning less top to bottom), a warm
  light follows the mouse across it, a sheen passes over the paper, its label
  is underlined in pencil, and a pencil arrow slides in on the right (pointing
  up and out for a link that leaves the site). A press gives a little and
  drops a ring of ink where the finger came down. On a phone, with no hover,
  the arrows stay, quietly, to say each slip is a link.
- **The first button** is a bookplate in ink, tooled in gold: a gilt rule
  6px in, turned round its notched corners. The light catches it every few
  seconds, and under the mouse pumpkin wipes across it.
- **The newest Field Note** carries a live pumpkin dot by its "Latest Field
  Note" label, with a ring that pings out from it.
- **The QR code** under her profiles opens this page, denot.app/links, to
  show someone in person (`public/links/denot-qr.svg`, drawn by `npm run
  links:qr`; `links.ui.qr.title`, `.note`, `.alt`). Beside it, **Save my
  contact details** (`links.ui.vcard`, the site's secondary button) downloads her contact card,
  `public/links/megan-aileen-williams.vcf`, served as `text/vcard`
  (next.config.ts), so a phone offers to add it to its contacts. It began as
  her Gravatar export: its link moved to denot.app, her address cut to
  London. Every field in it is public; `src/lib/site/vcard.test.ts` holds it
  to the fields she agreed to. A wallet pass (Apple or
  Google Wallet) would need an Apple Developer account and a Google Wallet
  issuer account to sign it; there is none yet.
- **Home**, "Home · Denot" (`links.ui.homeTop`), is the site's secondary
  button (`.btn .btn-secondary`, never a pill), centred under the QR card,
  where the ground is calm enough to read it.
- **The profile picture** (the picture alone, not its ring) opens the About page (named for the About me
  button, in its words). Under the mouse or the keyboard it leans in a little,
  as the slips' pictures do; with reduced motion it stays still.
- **Her profiles**, ringed in ink, swell with pumpkin from the middle under the mouse, the
  icon turns a little, and the profile's name appears on a slip above it.

Analytics are untouched: the buttons keep `bio-link`, `data-bio-position` and
`data-bio-label` for `link_in_bio_clicked`; the profile picture is position 0,
labelled "Profile picture"
([analytics.md](analytics.md#custom-events-same-name-in-both-tools)).

### Reduced motion, no script

With `prefers-reduced-motion`, the page is the still painting: nothing enters,
nothing follows the mouse, the tilt or the scroll, nothing drifts, and the
buttons change colour on hover but never move. `BioMotion` does nothing at all.

With script off, the landscape still enters once and walks with the scroll
where CSS can; nothing follows the mouse. Every button and profile works.

## The layers

`scripts/links-scene.py` cuts the hero painting
(its original, `art/scenes/hero-landscape.png`; the home page
opens on its WebP) into five layers in `public/links`, back to front:

| Layer | What is in it | Depth |
| ----- | ------------- | ----- |
| `back` | the sky, the haze and the far hedge where the path ends | 0.15 |
| `right` | the stand of trees on the right, down to the meadow | 0.42 |
| `ground-far` | the meadow from the end of the path; it rises higher under the near tree | 0.42 |
| `ground-near` | the meadow at the viewer's feet, with the fallen leaves; it also rises under the near tree | 0.75 |
| `left` | the near tree: trunk, twigs, the maple branch, the saplings at its foot | 0.9 |

Depth is how far a layer moves for one unit of parallax: a layer of depth 1
moves 26px across and 16px down with the pointer at the screen's edge
(`REACH`), and rises 90px and grows 5% from the top of the page to its foot
(`TRAVEL`, `DOLLY`). The far meadow moves with the trees on the right, whose
feet it covers, so the two never part.

How the cut is made:

- **Exact at rest.** The five layers, stacked, give the painting back to the
  last bit: the script checks it and prints `at rest: mean error 0.000`. Each
  pixel is shared out between the layers that cover it, front to back.
- **Whole trees.** Each tree is picked out by what touches what (its trunk,
  twigs and the leaves on their stems), so no edge ever cuts a leaf in two.
  Below the branch, where the tree's grass runs on into the hedge, it fades
  out sideways over a few dozen pixels, so a moving edge is never a line.
- **A fill behind everything.** Each layer holds a plausible fill behind what
  is in front of it, so what a moving layer uncovers is sky or grass, never a
  second copy of the tree. The fill is carried in from the wash round the
  hole (not its pencil lines, which would smear into blots), blended smooth,
  with the paper's grain from the open sky laid over it.
- **The meadow under the near tree** moves almost with it: the near band of
  meadow rises to meet the tree's feet, so what the tree uncovers as you
  scroll is a few pixels of meadow, not a smear.
- **One fade.** The painting fades into the paper at its foot. The layers
  are opaque and the fade is drawn once over all of them
  (`mask-image` on `.bio-scene-frame`), at the stops the script measures from
  the painting and prints. A fade per layer would show a hard line as the
  layers part.
- **The hero's grade.** The layers carry the home page's autumn grade
  (`contrast(1.05) saturate(1.1)`) baked in. Another season regrades the
  whole frame at once, through `--scene-grade`, as the "How we work" band
  does ([seasons.md](seasons.md)).

The frame is 40px larger than the screen on every side, so no layer ever
shows its edge (a test holds the reach under it). The picture is focused as
the hero is (`50% 60%`); on a phone held upright, where the picture is
cropped to its middle third, the near tree and the trees on the right are
drawn in towards the middle so both still frame the buttons.

### Weight

Five layers of 1536 by 1024 in WebP and six leaf sprites: about 590 KB in
all. The layers are background images, fetched after the page's words, and
the whole scene is `contain: strict`, so it never holds up the buttons.

### Cutting the layers again

When the painting is replaced, or a seam shows:

```bash
npm run links:scene
```

It needs Python 3 with Pillow, NumPy and SciPy, at the versions in
`scripts/requirements.txt` (`pip install -r scripts/requirements.txt`): with
those it cuts the committed layers byte for byte. Give it a folder to see
what it did:

```bash
python3 scripts/links-scene.py /tmp/links-preview
```

That writes each layer over a checkerboard, the layers stacked at rest
(which must match the painting), and the scene pulled apart both ways, to
check for ghosts by eye. The zones in `covers()` are fractions of the
painting: a new painting may need them moved. Copy the fade stops it prints
into the mask on `.bio-scene-frame`. The layers' depths and the drifting
leaves live in one place, `src/lib/bio-scene/scene.json`, which the script and
`src/lib/bio-scene/parallax.ts` both read.

## Where the code is

| Path | What |
| ---- | ---- |
| `src/app/links/page.tsx` | The page: the card, the buttons, her profiles |
| `src/app/links/links.css` | Every style on the page: the landscape, the card, the buttons, the drift, reduced motion |
| `src/components/links/BioScene.tsx` | The landscape's markup, and the drift's pieces (`DRIFT`, the same on every render) |
| `src/components/links/BioMotion.tsx` | What follows the mouse and the tilt, the scroll fallback, the buttons' lean and the ring of ink |
| `src/lib/bio-scene/parallax.ts` | The layers, their depths, and the sums |
| `scripts/links-scene.py` | Cuts the layers and the leaf sprites |
| `public/links/` | The layers and the leaves it writes |

## Tests

- `src/app/links/slip-outline.test.ts`: every paper slip outlined in
  pumpkin, the dark first button not, no outline change under the mouse and
  no shadow.
- `src/lib/bio-scene/parallax.test.ts`: the sums (easing that is the same at any
  frame rate, scroll progress, pointer and tilt, each layer's shift, the
  button's lean), and that the script, the stylesheet and the code agree on
  the depths, the order, the scroll travel and the fade, and that every
  picture they name is served.
- `src/components/links/BioScene.test.tsx`: five layers back to front with
  their depths and pictures, hidden from screen readers; the drift the same
  on every render, spread across the screen, near pieces larger and quicker.
- `src/components/links/BioMotion.test.tsx`: the landscape follows a mouse
  (near layers furthest, eased, settling) and an Android tilt, but not a
  finger or an iPhone; the scroll fallback only where CSS cannot, and never
  on a touch screen; the pictures held ready to move only where something
  moves them (`data-follow`); the lean;
  the ring of ink; nothing at all with reduced motion; letting go on unmount.
- `e2e/site-pages.spec.ts`: on a phone, big buttons, the layers served and
  never in the way of a tap, the ring of ink, the picture still under the
  scroll; on a desktop, the mouse and
  scroll parallax measured in a real browser and the lean; with reduced
  motion, the still painting; with script off, the page reads in full.

## Troubleshooting

- **A ghost of a branch or a smear shows as you scroll.** A zone in
  `covers()` cuts through something that belongs to a nearer layer. Run the
  script with a preview folder, look at the back layer's checkerboard, move
  the zone, and cut again.
- **A hard line across the meadow while the scene enters.** Something gave a
  layer its own fade. Layers stay opaque; only the frame's mask fades.
- **The picture never moves on a phone.** On an iPhone that is by design (see
  Moving). On Android, check the phone reports its tilt at all (some
  browsers in privacy modes do not).
- **The page stutters or flashes as a phone scrolls.** Something on the
  picture moves with the scroll on a touch screen again, or the pictures are
  held on the graphics chip where nothing moves them. Both are kept to a
  mouse (`(pointer: fine)`) or a reported tilt (`data-follow`).
- **The buttons never lean.** They lean only under a mouse or a pen
  (`(hover: hover) and (pointer: fine)`), and never with reduced motion.
