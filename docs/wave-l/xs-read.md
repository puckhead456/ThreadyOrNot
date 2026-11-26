# Wave L: xs-read (`js/xstitch-read.js`, `js/xstitch-keyread.js`, `js/xstitch-photo.js`)

Status: steps 1, 2 (with an honest gap), 3, and part of 6 built; 4, 5, 7 not started; 8 partly
(each reader's own ledger, no shared page). API: `docs/wave-l/api/xs-read.md` (exact).
Files changed: `js/xstitch-read.js` (2.1.0), `js/xstitch-keyread.js`, `test/xstitch-read.test.html`,
`test/xstitch-keyread.test.html`. `js/xstitch-photo.js` untouched. No `test/_*` probe is left (my
probe lived in my temp folder and was copied in only for the length of a run).

## Suites
| suite | baseline (2026-11-19, alone) | now (2026-11-25) |
|---|---|---|
| xstitch-read.test | 293 / 7 | **337 / 4** |
| xstitch-keyread.test | 91 / 0 | **118 / 0** |
| xstitch-photo.test | 131 / 0 | 131 / 0 (not touched) |
| xstitch-app.test | 243 / 0 | 347 / 0 (xs-ux's additions); `?real=1` 7 / 0 |

The 4 reds left are all pre-existing at baseline: confetti blocks-grid-symbols at 8 px JPEG
98.88 % (needs 99 %; the synthetic palette comes from `XStitch.FLOSS`, unchanged by me; same number
at baseline) ×2, and Pokémon br page 4 with nothing given (baseline read 99 x 83, now 51 x 58; the
crop / size reads of that page are 100 %) + its ledger row. Fixed from the baseline reds: Pokémon bl
p2, the robin row, the symbols-bw-at-40-px regression I caused mid-way. Wall-clock asserts pass
alone and go red under load (detect 400 ms, read 1.5 s), as before.

Owner's files: potatoes screenshot **144 x 85, 5,721 / 5,721** (key + size, key alone, no key),
the no-count variants 100 % the same squares; potatoes key picture **6 codes, 6 counts**.

## 1. Size on the known misses (built)
- **Working scale**: colour pictures with squares over 30 px are read at ~22 px a square
  (area-averaged in the worker); results stay in the caller's pixels (`stats.workScale`).
- **The grid says where it ends** (`growGrid`): with lines on both axes the box grows / shrinks
  one square at a time (crossed by the grid like the middle, or a row of coloured squares; a line
  a pixel or two off the fitted lattice still counts). One axis at a multiple of the other's pitch
  is refitted ("squares are square").
- **The design inside the grid** (`designArea`): a coloured frame on grid lines with no stitches
  outside, or the stitched area when blank grid runs on ≥ 2 squares on every side (a block the
  grid is not drawn over, e.g. a key panel printed over the grid, is not counted). A size from the
  stitches alone is flagged doubtful unless the every-10 lines confirm it.
- Fabric with a key: the class whose size is the key's unstitched count is now a fabric candidate
  (a design that runs to every edge no longer loses its fabric to a thread colour).

| fixture, nothing given | truth | wave K | now |
|---|---|---|---|
| Satsuma stay-home at 1,600 / 2,000 / 2,200 / 3,200 / 4,000 px | 70 x 97 | 70 x 97, 70 x 95 (app, unflagged), 70 x 97, 62 x 78 doubtful, 62 x 78 doubtful | **70 x 97 at every width** |
| Satsuma stay-home at 1,256 px | 70 x 97 | 63 x 93 doubtful | 63 x 93 **doubtful** (squares 13 px: not enlarged) |
| Tiny Modernist autumn 2,200 / 2,000 px | 77 x 41 | 81 x 45 | **77 x 41** (consistent at 2,200; doubtful at 2,000: no every-10 lines found there) |
| Tiny Modernist matryoshka 2,200 / 2,000 px | 81 x 66 | 85 x 70 | **81 x 66, doubtful** ("this size is where the stitches end…") |
| WOCS robin 1,600 px | stitched area 51 x 56 (by eye; "40 x 79" printed on the page does not fit its grid) | 107 x 141 | **51 x 56, doubtful** |
| WOCS robin 2,000 px | same | — | 92 x 81, **doubtful** (key panel taken in: wrong but flagged) |
| Satsuma summer's flight / sunshine 2,000 px | 44 x 70 / not printed | 44 x 70 / 56 x 56 | 44 x 70 / 58 x 58 (not checked by eye) |

## 2. Charts across pages (built; real file right in the engine)
- Per-page box by the rules above; coloured symbols on white read by their ink
  (`style: 'symbols-colour'`, grey-shaded paper divided back out); a page read at twice the
  others' square size is read again with the others' pitch (`pitch` option).
- **Printed overlap bands** (grey-shaded columns / rows, FQS "OVERLAP") place the pages
  (`seams.how: 'printed'`); a declared size settles one unevidenced boundary (`'size'`).
- `readTiles` never joins one page (`reason: 'one-page'`), takes a `signal`, has a time budget
  (`too-slow`), reports progress in words (`onProgress({ phase: 'tiles', pct, text: 'Reading page 2 of 5…' })`).
- **FQS sampler, pages 1–5 at 2,000 px: 138 x 172, layout 2 x 2, the cover left out, all four
  joins from the printed bands**, with the size given and with nothing given. Honest gap: the
  overlap squares do not agree across pages (agreement ≈ 0–4 %: the same thread reads as different
  classes on different pages, the ink colours differ more than the 4.5 dE class join allows), so
  each seam's `ok` is `false` and the join is `doubtful` with the warning "N joins between pages
  read differently…". What it would take: match classes across pages by symbol shape as well as
  ink colour (the symbol bitmaps are already captured per class), then re-measure the bands.
- Ruler numbers: the sampler prints none; not used.
- **In the app** (`xstitch-app.test?real=1`, 2026-11-25): "Joined 4 pages as 2 across × 2 down: 138 × 172 squares" in 5.4 s,
  each seam shown with its 0–2 % agreement and ≠ (honest, demoted). The old "35 x 44" was page 2 read at
  double pitch (faint lines between bold ones); a page with squares over 30 px is now checked for lines half
  way between (`halfLines`, off below 30 px: on Pokémon pages at 15 px it halved correct grids), and one page is
  never a join.

## 3. Correction loop (built)
`XSRead.reread(prev, { crop, size, key… })`: reuses the decoded picture and working scale; same
Result; `sizeCheck { typed, measured, agrees, detail }` whenever a size is typed (also on `read`).
Measured: 210–240 ms for a 1,200 x 960 px box (synthetic, headless, under load).

## 0. Cancel and time budgets (the blocker from xs-ux)
Every call takes `signal` (AbortSignal) and `budgetMs`; abort stops within 12–32 ms (asserted
< 1 s for read and readTiles); over budget → `reason: 'too-slow'` with what to try. One page is
never a join. Per-page reads inside a join have a 45 s budget; the whole join 40 s a page.
Anchor new-home page 2 alone: detect 1.0 s (9 x 14, doubtful), read 0.6–0.7 s ("92 different
symbols… crop"). I could not reproduce a 4-minute run on it in the engine; with the budgets any
such run now ends with a plain message.

## 6. Key pictures (part built)
- **Other brands read as their own brand** (Anchor, AuriFloss, Aurifil, Madeira, Cosmo): codes
  exactly as printed (leading zeros kept), exact only when every digit is the font's clear best
  match and unique in the key; colour from the key's swatch (`hexFrom: 'pattern-key'`).
  Synthetic: 4 keys, **32 / 32 codes exact, 0 wrong**. DMC rows now carry `hexFrom: 'dmc-table'`.
- **Whole pages without a crop**: `XSKeyRead.read` on a picture over 1.5 MP asks `XSRead.detect`
  for the key region and reads only that box (falls back to the whole page when the box gives no
  sure code). Ledger, whole pages (wave K → now, exact rows): matryoshka 5 → 5 / 8, autumn 0 → 5 / 5,
  stay-home 0 → 0 / 14 (the found box reads nothing sure; whole page used), summer's flight — → 11 / 13,
  sunshine — → 4 / 9, tapestry 0 → 0 / 8. **Zero wrong codes on every row.** 0.4–0.8 s to find the key.
- Not done: letter codes (B5200, E-numbers; White / Ecru / Blanc were already read as words),
  key and chart read in one call (the app does it in two calls with the found region).

## 4, 5, 7 — not started
Symbol matching below 13 px, phone-photo straightening, photo-to-pattern review: no time left
after the blockers. `opts.symbols` / `rectify` still accepted and ignored; `rectified` null.

## 8. Ledger
Each reader's test page ends with its accuracy ledger (rows turn red when a row regresses); new
rows: Satsuma at 1,600 / 3,200 / 4,000 px exact, autumn / matryoshka / robin exact (doubtful
allowed where the size is the stitched area), the sampler joined size (size given / nothing
given), the synthetic 40 px working-scale read, the printed-band join, the reread time, whole-page
keys. A single shared ledger page across readers is not built.

## For the owner of `js/app-xstitch.js` (xs-ux)
- Pass the sheet's `AbortController.signal` to `XSRead.read / detect / reread / readTiles` and
  `XSKeyRead.read`; show `message` for `too-slow`; on `readTiles` `reason: 'one-page'` read that
  page with `read()` (the result names `page`).
- Show `onProgress(p).text` while joining.
- `sizeCheck.detail` under the size box; `agrees: false` demotes "Use this chart".
- For a whole page key, stop cropping by hand: `XSKeyRead.read(pageCanvas, {})` finds the key
  (`keyRegion` says where).
- `entries[i].brand` may now be Anchor etc. with `hexFrom: 'pattern-key'` (xs-core accepts these).

## Left, ranked by harm
1. Sampler joins to the right size but its overlap check fails (classes not matched across pages).
2. Pokémon br p4 nothing-given size (pre-existing).
3. Phone photos, symbols < 13 px, photo-to-pattern: not started.
4. Robin at 2,000 px takes the key panel in (flagged).
5. Confetti 8 px JPEG 98.88 % (pre-existing).

## Round 2 (2026-11-25, after xs-ux's round 4 walk)
Suites: **xstitch-read 342 / 4** (the same 4 pre-existing reds), **xstitch-keyread 118 / 0**.

1. **Satsuma in the app.** The app's call is `XSRead.read(canvas, { key: null, fabric: 'auto',
   mode: 'auto' })` on a page drawn ~2,000 px wide (`pdfLookScale`); no crop, no size. The walk
   that saw 70 x 95 ran before the 11-25 fix; today's `xstitch-app.test?real=1` reads **70 x 97**.
   A width sweep found two more bad widths (1,950 and 2,500 px read **89 x 103, unflagged**: no grid
   lines were found in a box that took in the key panel). Fix: when the box shows no grid lines, the
   segmenter's chart region / the masked box are fitted too and one with lines on both axes wins.
   Now **70 x 97 at 1,400, 1,500, 1,700, 1,800, 1,850, 1,950, 2,000, 2,048, 2,150, 2,300, 2,400,
   2,500, 2,700, 2,800, 3,000, 3,200, 3,600, 4,000 px** (1,950 / 2,000 / 2,500 are ledger rows).
   A size printed only as words in the picture cannot be compared (no OCR on the default path); a
   size the PDF's text gives is passed by the app as `size`, and then `sizeCheck` says whether
   the squares agree. Nothing to change in the app's call.
2. **Memory during a join** (FQS sampler, 5 pages at 2,000 x 2,588, JS heap measured with
   `performance.memory` every 20 ms): wave K code **286 MB peak**, round 2 with the app's eager
   canvases **263 MB** (+ 99 MB of the caller's canvases), round 2 with pages as functions **132 MB**
   (+ 0 MB). Changes: a 2D canvas is read with no second canvas copy; join pages skip the re-read
   cache; pages may be functions, drawn one at a time and released. **xs-ux must pass functions**
   (paste-ready in the API doc §6) to get the 132 MB figure on a phone. Not measured: GPU / canvas
   backing memory and the worker's own heap (both per page now).
3. **Sampler seams.** Looked at the overlap squares cell by cell: under the printed grey band the
   inks print darker and different threads come out as one colour (a red "#" and a red "T" both
   read c96b70 in the band, e04848 / e96a67 outside it), and pale inks (light green "↘") drop to
   empty. No sure colour rule exists. Seams with a printed band now compare "stitched or empty"
   only (`compared: 'stitched-or-empty'`): 13–53 % agree, so they stay `ok: false`, the join stays
   doubtful and demoted, with the warning. What it would take: compare each overlap square's
   symbol **shape** on both pages (needs the worker to keep a small bitmap of the overlap strips of
   each page, then a template match independent of colour); about a day.
4. Not started still: symbols under 13 px, phone photos, photo-to-pattern review.

## Round 3 (2026-11-26): no guessed counts in messages
The "looks like a colour key" refusal said "(3 rows of colour swatches with text)" on the owner's
6-row potatoes key: the 3 was the swatch finder's guess, not rows read. It now says "This looks
like a colour key (colour swatches with text beside them), not a chart. …" (no number). Asserted
on `xs-potatoes-key.png`: the message holds no number, and `XSKeyRead.read` on the same picture
returns its 6 rows (the count the app may show). Other messages with numbers were checked: they
state measured sizes, budgets, page numbers or the reader's own class count ("seems to use 172
different symbols", kept as agreed). Suites: xstitch-keyread 118 / 0, xstitch-read 344 / 4 (the
same 4 pre-existing reds), xstitch-app 367 / 0.
