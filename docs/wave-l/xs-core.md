# Wave L — xs-core report (`js/xstitch.js`, `js/xstitch-render.js`, their three test pages)

Status: steps 1–7 DONE, including step 3 for charts whose symbols are **drawn** (Anchor /
Yarnspirations: 4 of the 6 fixtures read; the other 2 have key numbers drawn as outlines, not text,
so nothing ties symbols to numbers: said). Contract: `docs/wave-l/api/xs-core.md` (exact, updated as each item landed). Nothing
committed. The scratch probe lives outside the repo; nothing named `test/_*` is left.

## Suites (final, 2026-11-25, headless)
| suite | baseline (2026-11-19, before my first edit) | final |
|---|---|---|
| xstitch.test | 1125 / 1 (parseOXS 350k timing) | **1194 / 0** (+69 wave L); the parseOXS 350k timing assert flickers under load and passes alone |
| xstitch.fixtures (TIMEOUT=600) | 597 / 2 / 9 skipped (two Pokémon wall-clock budgets) | **747 / 1 / 9 skipped**: the one red is the Pokémon-bl 15 s wall-clock budget (15.5 s under load) |
| xstitch-render.test | 62 / 0 | **73 / 0** |
| xstitch-app.test (xs-ux) | 243 / 0 | 360 / 0 |
| xstitch-extras.test (xs-ux) | 115 / 0 | 121 / 0 |
| xstitch-read.test (xs-read) | 291 / 9 (theirs, in progress) | not re-run in the last round |
| crafts.test (shell-ux) | 309 / 0 | 381 / 1 mid-wave ("the ⋯ import row uses the craft's own words": shell's text, not my files) |

## Round 4 (honesty items, 2026-11-26)
1. **Printed or the app's usual:** `parseKey().from` marks strands, backstitch / knot strands, fabric
   count and over-one/two as `'pattern'`, `'worked-out'` or `'app'`. Asserted on Pac-Man (no strands
   printed: `'app'`; over two `'worked-out'` from the doubled size on linen) and the robin (all printed,
   over one the app's usual).
2. **What the pattern says it contains:** `parseKey().mentions` with the quoted line; the robin gives
   "Contains fractionals" (glued chart glyphs left out), "Backstitch in one strand", "French knots in
   one strand" before any chart is read (asserted).
3. **Its own units:** key rows carry `qty` / `qtyUnit` (`spool` / `skein` / `card` / `m`) when printed:
   the celebration sampler's 19 AuriFloss rows are "1 spool" each (text and layout reads), the Anchor
   new home "1 spool" each from "Floss Spools: 1 of each color" (asserted). The app's ≈ estimate stays
   `skeins.buy`, never presented as the pattern's.
Suites after round 4: xstitch.test 1206 / 1 (the parseOXS 350k timing assert, 313 ms under load),
xstitch.fixtures **767 / 0 / 9 skipped**, xstitch-app.test 367 / 0.

## Round 3 (the first-time stitcher's findings, 2026-11-26)
1. **Celebration Sampler, 19 threads.** The reading-order text loses "2000 Light Sand"; the parser was
   right about what it got but blamed the pattern ("the key prints 19 … and 18 …"). Now: the warning
   says what was read and that names were not paired (never the pattern's fault), and a new
   `readKeyFromPdf` reads the key from the PDF's layout: **all 19 rows, each with its own printed
   name** (asserted; first Paprika 2270, last Earl Grey 6732, 2000 Light Sand included). `betterKey`
   picks it. Making it work also fixed two layout-reading faults: a column of spool counts ("1") was
   taken for chart glyphs (a chart's glyphs must outnumber the words at their size), and a side box of
   the page on the same line ("Cross Stitch Information") glued onto a row (text left of the table's
   header edge is set aside).
2. **Printed size "Max stitch count 40 (h) x 79 (w)"** now reads as 79 × 40 (and "79 (w) x 40 (h)");
   the robin's symbol read (49 × 56) is then questioned by the size check (`join.sizeOk: false`,
   asserted on the fixture).
3. **Skeins:** THE number is `skeins.buy` (= the middle of the range, = `skeinPlan().mid`), stated in
   the API §6 with its assumptions; asserted equal to `skeinPlan`'s "buy N".
4. **Symbols:** the drawn-symbol read now gives every key row the pattern's own drawn symbol as
   `palette[i].glyph` (16 × 16, the format the app already draws); the symbol-font read carries the
   key's character in the pattern's font (`symbol`), with no shape the app can draw: API §2–3 says
   exactly what to show.
Suites after round 3: xstitch.test **1200 / 0**, xstitch.fixtures **760 / 0 / 9 skipped**,
xstitch-app.test 367 / 0.

## Stop rules (asked 2026-11-25)
Both new PDF readers (`readSymbolChart`, `readDrawnSymbolChart`) follow XSRead's rules: `signal`
checked before every page (resolves `{ ok:false, reason:'cancelled', message:'Stopped.' }`), a
`budgetMs` (60 s default) checked between pages (resolves `reason:'too-slow'` with a sentence that
says how far it got and what to do), progress in words ("Reading page 2 of 5…"); one page is never
joined. `extractGrid` takes a `signal` too. All asserted. **The 4-minute join on the one-page Anchor
chart was not mine:** it is the app's "Join the chart pages" offer calling `XSRead.readTiles` (fixed
on xs-read's side since: one page is never joined, every read has a budget). My readers never offered
or ran it (`extractGrid` says "no chart grid found" there; `readDrawnSymbolChart` now reads that chart
in about 0.6 s).

## What a stitcher gets now that they did not
1. **Keys in every brand, honestly** (step 1). Anchor-only Yarnspirations keys read (wave K: "no
   colour key found"): new home 8 Anchor threads with codes exactly as printed (`0074`, `0001`), the
   two the text extractor lost in the page margin recovered from the materials line and marked so;
   the other five Anchor files 3–8 threads each. No colour is made up: "colour not known". Triple-brand
   magazine keys keep the pattern's own Anchor and Madeira codes per row (`alt`, "from the pattern").
   Fat Quarter Shop tables read: moonbeams 1 → 5 rows (with the Classic Colorworks name), haunted
   Halloween 1 → 6 (merged words kept as printed and flagged), granny square 0 → 15 AuriFloss rows with
   the pattern's DMC equivalent as the colour (and said), the celebration sampler 0 → 18 AuriFloss
   spools (19 names for 18 numbers: not matched, and said). WOCS keys with chart glyphs glued onto the
   rows: floral bunting 5 → 18 rows (Mill Hill bead kept as Mill Hill 02011), kawaii 8 → 35.
2. **Magazine charts read by symbol, checked by colour** (steps 2–3): a new reader for the WOCS /
   Gathered charts (one symbol-font glyph per stitch over a tinted square). Each square has two
   witnesses, the glyph and the tint, matched to the key's glyph and swatch; a symbol whose two
   witnesses disagree stays a "not told apart" placeholder naming both candidates (never a guess).
3. **Backstitch, French knots, beads and fractionals from real PDFs** (step 2): robin 126 backstitch
   steps in the right two threads + 3 knots; teatime 514 steps + 38 knots; floral bunting 431 steps,
   32 Mill Hill beads + 3 knots; animals 429; new baby 87 steps + 61 fractionals. They round-trip
   through the model and OXS and count in progress (asserted per fixture). The grid is now told from
   backstitch by geometry, so a page drawn in the grid's own colour keeps its backstitch (robin's
   backstitch is the grid's colour and width).
4. **Two-page charts joined by their ruler numbers** (step 5): teatime clock → 128 × 128, exactly the
   stated size, 541 squares printed on both pages all alike; animals → 125 × 81; kawaii → 97 × 99
   (stated 98 × 99: said). Pages with no rulers are never guessed into place.
5. **Parity data** (step 6): per-colour progress with ≈ skeins and ≈ skeins left, opt-in ≈ time at the
   stitcher's pace, a project summary (what was read, from where, how sure), milestones (first colour,
   each colour, pages, quarters, finish), a generated 40 × 40 sample chart for "Try a sample" whose
   check reads exact, the template seed asserted.
6. **Renderer** (step 7): `warmUp()` compiles the shaders at idle (68 ms headless, parallel compile);
   `benchmark()` gives "Smooth / OK / Use the simple view" with words and numbers; frames that stay
   slow drop to 1× and then remember the simple view for the device (never mid-stitch).

## Fixture ledger (headless, `test/xstitch.fixtures.html`)
Keys (text):
| fixture | read | right? |
|---|---|---|
| xs-anchor-new-home | 8 Anchor threads, 6 key column + 2 materials | exactly (the printed key, looked at) |
| xs-anchor-monarch-butterfly | 7 (5 column + 2 materials) | codes exact; key column picture not checked |
| xs-anchor-tea-time | 8 from the column | codes exact |
| xs-anchor-holiday-sampler / halloween-sampler / gardening | 3 / 6 / 8 from the materials line | codes exact; symbols and kinds not read (key column not in the text) |
| xs-fqs-celebration-sampler | 18 AuriFloss spools | codes exact; names **not read** (19 for 18) |
| xs-fqs-moonbeams | 5 DMC + Classic Colorworks | exact |
| xs-fqs-haunted-halloween | 6 DMC, CC names merged | codes exact, CC names flagged mixed |
| xs-fqs-granny-square | 15 AuriFloss + DMC | exact (the "Granny Square" label lands in one name: "Granny Square Pebble") |
| xs-wocs-robin / alphabet / animals / new-baby / caterpillars | 17 / 8 / 15 / 15 / 19 rows, all three codes per row | exact |
| xs-wocs-floral-bunting | 18 rows | exact |
| xs-wocs-kawaii | 35 rows (text), 33 (positioned) | codes right; two rows read by the positioned path only |
| xs-wocs-teatime-clock | text key: knots soup (wave K); positioned key: 19 rows | positioned key exact |

Charts (`readSymbolChart`; the keys print no stitch counts, so "exact" can only mean the stated size):
| fixture | verdict | size | glyph = tint | backstitch / knots+beads / fractionals |
|---|---|---|---|---|
| robin | read; stated 40 × 79 is not what the page shows (said) | 49 × 56 | 100 % | 126 / 3 / 2 |
| teatime clock | **read exactly** (joined, stated size) | 128 × 128 | 87.4 % | 514 / 38 / 0 |
| animals | read (joined) | 125 × 81 | 89.4 % | 429 / 0 / 0 |
| kawaii | close: 2 symbols not sure (DMC 782 / 783: glyph and tint point at different rows) | 97 × 99 (stated 98 × 99) | 87.8 % | 436 / 0 / 0 |
| new baby | read | 71 × 38 | 100 % | 87 / 0 / 61 |
| floral bunting | close: page 1 only (no rulers), 2 symbols not in the key | 75 × 74 | 82 % | 431 / 35 / 0 |
| alphabet | page 1 only (separate motifs) | 93 × 129 | 100 % | 0 / 0 / 496 (the half-square shapes are **unverified**: 336 left unmatched) |
| caterpillars | not read (the grid is a picture: xs-read's) | – | – | – |

Drawn-symbol charts (`readDrawnSymbolChart`; keys print no counts) — after data's margin fix, 2026-11-25:
| fixture | verdict | size | threads found by shape | not sure | backstitch steps |
|---|---|---|---|---|---|
| anchor new home | read; the stated 72 × 66 is not the drawn design (61 × 58, measured on the page picture): said | 61 × 58 | 7 of 8 (no square matched 0401's filled square; its backstitch reads) | 17 of 1,901 squares (small part-square marks) | 101 |
| anchor monarch butterfly | read | 63 × 42 (stated 64 × 42: said) | 7 of 7 | 17 of 1,740 | 30 |
| anchor tea time | read, **colours from the key's own swatches** (all 10) | 54 × 53 (stated 60 × 60: said) | 9 of 10 | 11 of 1,160 | 0: its black rows (solid / dashed / dotted) share one ink: left out, said |
| anchor gardening | read, colours from the key's swatches (all 8) | 54 × 53 (stated 54 × 54: said) | 8 of 8 | 28 of 476 | 0: two rows share one ink: left out, said |
| anchor holiday sampler, Halloween sampler | **not read**: the key's labels and thread numbers are drawn as outlines, not text, so nothing ties a symbol to a number for sure (said: "the key's thread numbers are not text in this PDF …") | – | – | – | – |
Looked at: the new-home read printed as a letter grid against the page picture: the house, the
roof, the windows and the bottom row of crosses line up square for square.

## Friction / decisions
- The text extractor (`PdfText.extract`) drops the last two rows of the Anchor key on
  `xs-anchor-new-home.pdf` p2 (bottom-8 % "margin" band). Worked around with the materials line; data fixed
  the extractor on 2026-11-25, so those rows now come from the key itself and the fixture assertions say so
  (new home and monarch: none from the materials list; tea time: ten threads). The materials path still
  fills a key whose rows really are missing (holiday and Halloween samplers; asserted on synthetic text too).
- The reading-order text glues chart glyphs onto WOCS key rows; the symbol reader rebuilds the key
  from positioned text instead and keeps whichever key is cleaner.
- `collectRects` dropped every stroked two-point line (it needed three points, a polygon rule): that is
  why wave K "never saw vector backstitch". Fixed; the KG fixtures are unchanged (736 / 0 now).
- Join offer on the one-page Anchor new-home chart (xs-ux's walk): no code in my files offers a join
  for one page (`readSymbolChart` joins only two or more pages with rulers; `extractGrid` reports "no
  chart grid found" there). The offer comes from the app / picture path; the rule is in the API §5.

## For the owner of `js/pdftext.js` (data)
- Done by data on 2026-11-25 (thank you): the key rows in the bottom margin band are kept. My fixture
  expectations now follow the truth (none from the materials list on new home and monarch; ten on tea time).

## For the owner of `js/app-xstitch.js` (xs-ux)
- For a PDF whose pages carry a symbol font (`PdfText` layout `chart` non-null, or simply when
  `extractGrid` finds no lattice): offer `XStitch.readSymbolChart(doc, { key, rereadKey: true })` and
  show `how` / `verify` / `unresolved` as for a grid read; apply `back` / `knots` / `part` with the cells.
  Demote "Use this chart" when `unresolved.length` or `verify.disagree > verify.cells * 0.05` or
  `join.sizeOk === false`.
- For an Anchor / Yarnspirations PDF (a key whose rows are non-DMC with no symbols, and
  `extractGrid` finds no lattice): `XStitch.readDrawnSymbolChart(doc, { key, signal })`; same review
  (its `how` is `'shape'`). Pass the import sheet's `AbortController.signal` to both readers and show
  `message` as is when `reason` is `'cancelled'` or `'too-slow'`; `onProgress({ text })` gives the words.
- **The one-page join offer** (your re-walk on `xs-anchor-new-home.pdf`): it is `app-xstitch.js`
  ~line 8212, `if (pick.tile)`, which offers "Join the chart pages (new)" whenever one page's grid is
  smaller than the stated size, and then runs `XSRead.readTiles` with no signal. Paste-ready guard:
  `var joinable = tilePages(cands, b); if (pick.tile && joinable.length >= 2) { …offer… } else { …the
  "looks like W × H, the PDF says …" text… }`, and give `readPdfTiles` a Cancel that sets a
  `{ cancelled: true }` passed as `opts.signal` to `XSRead.readTiles` (xs-read: check it between
  pages). On new home the grid is 73 × 73 ruled lines around a 72 × 66 design on one page: it is not a
  split chart.
- Settings: "Test the stitched view on this device" → `XSRender.benchmark()`; "Stitched view:
  automatic / always simple / always stitched" → `XSRender.setPreference`. Call `XSRender.warmUp()`
  once when a cross-stitch project screen first shows. Handle `status: 'slow'` with its message.
- "Try a sample": `XStitch.sample()`. Per-colour rows: `colourProgress(d, { perHour })`. A "What was
  read" sheet: `projectSummary(d).lines`. Celebrations: `newMilestones(before, after, d)`.

## Left, ranked by harm to a maker
1. Holiday and Halloween samplers (Anchor): key read from the materials line, chart not read, because
   the key's numbers are outlines, not text. Anchor colours are "not known" unless the key draws a
   swatch (tea time and gardening do; they are used). Backstitch rows that share one ink (told apart
   only by dashes) are left out on tea time and gardening.
2. The drawn reader's "not sure" squares (17 on new home, 28 on gardening) are part-square marks it
   does not model.
3. WOCS fractionals drawn as half-square shapes are not verified against a printed truth (alphabet
   leaves 336 unmatched; new baby's 61 not checked by eye).
4. Kawaii's 782 / 783 conflict and bunting's two symbols not in the key are left as placeholders:
   right by the rule, but a stitcher must answer them.
5. A sampler page of separate motifs (WOCS alphabet) is read as one picture of the page, not motif by motif.
6. Nothing measured on a real phone: `benchmark()` exists so the owner's friends can.
7. Anchor new home's 0401 (■) has no square of its shape on the chart (all 192 filled marks are
   round = 0001): it is used there only as backstitch, which reads. Nothing to match; not a miss.
8. xs-ux has wired the readers, Settings, the sample, "What was read" and the per-colour time
   (docs/wave-l/xs-ux.md round 4); `colourProgress().skeinsLeft` is there for a "still to buy" line
   if wanted (no change needed on my side).
