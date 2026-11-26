# Wave L report: sew-engine (in progress)

Owner of `js/sewing.js`, `js/sew-figures.js`, `js/sew-quilt.js`, `test/sewing.test.html`,
`test/sewing.fixtures.html`, `test/sew-visual.test.html`. API: `docs/wave-l/api/sew-engine.md`.

## Suites
| Suite | Baseline (2026-11-19, before my first edit) | Now |
|---|---|---|
| sewing.test | 1197 / 0 | **1279 / 0** |
| sewing.fixtures | 946 / 0 | **990 / 0** |
| sew-visual.test | 171 / 0 | **208 / 0** |
| sew-visual.test?real=1 | 266 / 0 | **356 / 0** |
| sewing-app.test | 171 / 0 | 292 / 0 (sew-ux's additions; all pass with my files) |
| sewing-extras.test | 124 / 0 | 124 / 0 |
| crafts.test | 309 / 0 | 413 / 0 (shell-ux's additions) |
| templates.test | 159 / 0 | 159 / 0 |
All measured 2026-11-26 in one headless run (`TIMEOUT=600 bash tools/headless-suite.sh …`).

## 1. Step figures
Looked at (headless, overlay view `test/sew-visual.test.html?view=page&f=<fixture>&p=<pages>`):
- Apron: pages 4+ are fashion photos; no step has a drawing. 0 of 16 is the right answer.
- Sundress p6–p9: wave K missed the waistband drawings (step carried onto p7), gave the pocket
  step one of its four drawings, and owned nothing at the top of a column. Replaced the
  proximity rule with a reading-order (flow) rule. Found and fixed on the way: a variations
  picture and the publisher's logo in a column of their own were given to the last step.

### Measured (cards as the app shows them; every fixture below looked at on the overlay)
| Fixture | Cards | Own figure, wave K | Own figure, now | Wrong links seen | Page fallbacks | Why the rest have none |
|---|---|---|---|---|---|---|
| sundress | 15 | 5 | **7** | 0 (wave K's p9 risk fixed) | 8 | p8 "(continued)" cards whose step's pictures are on its first card; p9 variations (no step drawings) |
| pencil skirt | 11 | 8 | **10** | 0 | 1 | a "(continued)" card |
| Samford | 16 | 3 | **13** (all "probably": by count) | 0 | 3 | p15 names 5 figures over 4 pictures: honest page |
| bathers | 19 | 18 | 18 | 0 in 3 pages sampled | 1 | |
| apron | 16 | 0 | 0 | 0 | 16 | the booklet has photographs, no step drawings |
| Mabel bag | 13 | 8 (1 poor) | **10** | 0 (wave K's key-as-figure and text-in-crop fixed) | 3 | |
| triple-T tote | 11 | 9 | 9 | 0 | 2 | those steps have no drawing |
| Harmony | 22 | 14 | 14 | 0 | 8 | finishing steps have no drawing (the layout is p12) |
| Joyous | 16 | 2 (1 wrong) | **3** | 0 (wave K gave step 13's diagrams to step 15) | 13 | finishing steps have none |
| Catwalk | 34 | 6 (2 wrong) | 4 | 0 (wave K gave Diagram B and Diagram 3 to neighbours) | 30 | 13 "Row n:" cards and finishing steps have none |

Rules added (in `link`): reading order per page (bands, then columns); a picture between two
parts of one step is that step's ("sure"); after a step's text in its own column, before the next
step's ("sure" when nearer the text before); a picture with nothing before it on the page (a key,
a logo) or in a column of its own after another column's text (variations) is nobody's; a
labelled picture another step names is not given by position; a caption target is widened to the
whole picture it belongs to; short labels inside a drawing are not "another step's text"; prose
running into a picture's box from one side is cut off the crop; page-edge decoration strips and
heading bars are not figures; numbered pictures are counted one by one when overlapping pictures
merge into one region, and counted from the references printed on the page (a step running over
the page break names the next page's figures); a step's pictures on the next page come as `more`
(or as its link when it has none on its own page). `certainty` 'sure' / 'probably' on every
figure link. Assertions: 21 synthetic (`wave L: pictures by reading order…`), 26 on the fixtures.

Not done in step 1: reading the "(Figure n)" labels inside the pictures with
`XSKeyRead.readNumbers` (`readFigureNumbers` stays PLANNED in the API). Counting already places
Samford p11–p14; the reader would turn those "probably" into "sure" and could place p15.

## 2. Engine defects (audit + asks)
| Defect | Before | Now | Assertion |
|---|---|---|---|
| Alternatives counted twice (Shannon robe "Curvy size only"; Albion long / short cuffs) | robe 24 pieces, Albion 23; the screen asked row by row | one group each, one question ("Regular size or Curvy size?", "Long version or Short version?"), only the chosen branch counted: robe 21, Albion 19; `cutChoice` kept | sewing.test (15), fixtures (robe 4, Albion 3) |
| importCheck on numbering that restarts per section (robe) | "steps 2, 3, 4, 5 and 1 missing" | "All 76 numbered steps were read": runs open in parallel, a "(continued)" card continues its run; a real gap is still named | sewing.test (3), fixtures (robe) |
| Albion's fabric table | 0 rows | 4 rows (60", 45", 150 cm, 115 cm) | fixtures (2) |
| **Found on the way, a confident wrong number:** a size-group header naming sizes the chart did not read ("SIZES I-L", "M-P") | Albion would have shown A and B 1.3 yd, C and D 1.5 yd (spread two sizes a column) | each amount stays in its printed column; sizes I–P (not read by the chart) get no amount rather than a guess; an even split is never made once a header was printed | sewing.test, fixtures |
| shell-ux: "Bag panel (Fabric A) - cut 2" note "Fabric A, Fabric A" | doubled | "Fabric A" | sewing.test |
| shell-ux: "Fabric B: Cut 2 lining panels 40 x 42 cm" piece "Fabric B" | the fabric taken for the piece | piece "lining panel", note "Fabric B" | sewing.test |
| sew-ux: keep `craftData.prep` | dropped by normalize | kept (validated) | sewing.test |

Still open in step 2: the Shannon wrap's cutting list; Colette A4's merged counts; drawn piece
labels on the sheets; "Fits S, M, L"; Harmony's sashing pieces; Joyous's picture-only layout;
Albion's size chart reads A–H of A–P (its second row of sizes, "D CUP SIZES H I J K L", is not
joined), which is why I–P get no fabric amount.
Noticed: the Shannon robe's two-column page 2 reads its "Cuddle basics" tips (1–10) as cards in
between the pocket steps (column order), so the robe has 76 cards, some of them tips.

## Coordinator / sew-ux / shell-ux asks
| Ask | State |
|---|---|
| `craftData.prep` kept by `normalize` | **done**, asserted (unknown stages dropped) |
| Alternatives as groups, one question, what each replaces | **done** (§4 of the API) |
| Quilt top block by block (Harmony) | **engine done**: 17 labelled blocks; twins one size, grid-snapped (four B3 of 13 pieces, B2a–d of 25, B1 the centre); `progress` fills B2a–d from the "Block 2" counter and B1 / C / H from their steps. Looked at with every unit made (8 of 17, exactly the B2 and B3 blocks) and with every step done (17 of 17, whole top) |
| sew-ux: white rectangles outside the quilt, 4 of 17 filled | **fixed**: the four corner prints that reach into the page margin are dropped (230 patches, not 238); asserted "nothing drawn outside the quilt", "every unit made → every B2 and B3 filled", "everything done → 17 of 17" |
| sew-ux: Harmony units 7a / 7b have no picture | **true of the booklet**: 7a / 7b are drawn only inside Fig. 9 (the step's own drawing, with no "Unit 7a" label under it) and inside Unit 8 ("U7a U7b"); the step's figure already shows them |
| sew-ux: `test/sewing.fixtures.html` temp file deleted | checked: the page is whole, every edit in it |
| Unit pictures for the big button | **done**: `SewFigures.unitPictures`; Harmony 13 of 15 units, each looked at; 7a / 7b honestly none; `units[i].pic` kept by `normalize` |
| Margo tape-up map: 8 tiles for 15 sheets | **fixed** (rows / columns counted from 1 by the engine, from 0 by the widget); asserted in the DOM and on Margo A4 |
| Two misread cutting lines (shell-ux) | **fixed**, asserted |
| A picture-only booklet read later | **done**: `pictureText` kept, `pictureTextPlan`, `withPageText`; what the screen can and cannot do is in the API (§4c) |

## 3. Every new sewing fixture: the ledger (2026-11-25, `test/sewing.fixtures.html?probe=<name>`)
Kind, name, sizes, fabric rows, notions, cutting rows (pieces), steps, the import check, and what
is honestly not read. "→" = changed this wave. Every line below has assertions in
`test/sewing.fixtures.html` (`waveK` / `waveL`).
| Fixture | Kind / name | Sizes | Fabric | Notions | Cutting | Steps | Check | Not read (honest) |
|---|---|---|---|---|---|---|---|---|
| Margo A0 | sheet / none | 10 | – | – | sheet: 3 pieces | – | close | piece labels drawn as outlines (Armhole binding etc. partly) |
| Margo A4 | sheet / none | 10 | – | – | sheet: 4 pieces; tape-up 3 × 5 → all 15 drawn | – | close | – |
| Colette A0 | sheet / none | 10 | – | – | sheet: 4 pieces | – | close | neck binding not named on the A0 |
| Colette A4 | sheet / none | 10 | – | – | → 5 pieces, each once (was 7, Back and Front twice) | – | close | – |
| Albion | garment / The Albion Blouse | → A–P (was A–H) | → 4 widths, size groups in their columns (was 0) | 1 | 11 rows → 19 pieces with long / short cuffs one choice (was 23) | 19 cards | close | – |
| Belle shirt | garment / The Belle Shirt | none read | 0 | 15 (fabric advice read as notions) | 0 (pattern sheet) | → 26 of 27 in order (was 6 of 31 in a jumble) | off: step 26 not read, page 17 | size chart; fabric table; step 26 |
| Rozelle slip | garment / The Rozelle Slip | none read | 0 ("table could not be read") | 8 | 0 (sheet) | 20 | close | size chart; fabric table |
| Somerset | unknown | – | – | – | – | 0 | off: pictures of text, 10 of 13 pages | everything: offer the text reader (`pictureTextPlan`) |
| Shannon robe | garment / Cozy Cuddle Robe | "fits most" (no chart) | 2 | 1 | 15 rows, 21 pieces, Regular / Curvy one choice (was 24) | → 66 cards; 10 "Cuddle Basics" tips kept apart | → exact (was "steps … missing") | Fits-most sizes have no chart |
| Shannon wrap | → garment (was quilt) / Cuddle Wrap | none | 0 | 2 | 0 | 45 | off: steps 3, 4 (p3, two columns) | its cutting list (rectangles in a diagram) |
| Shannon cozy tote | bag / Cute & Cozy Cuddle Tote | – | 2 | 3 | 2 rows (18 pieces) | → 20 + 10 tips apart | → off only for 3 unplaced sentences (was "step 1 missing") | – |
| Moda Quick Sew bag | bag / Quick Sew Bag | – | 2 | 2 | → 3 rows (was 0) | 0 (lettered sub-steps "(A) (B) (C)") | close | its numbered "1 (A)…" steps |
| Moda Charm Monday | quilt / none | – | → 4 rows, light / dark fat quarters (was 0) | – | → 140 + 280 + 140 + 8 under light / dark (was 174 from figure labels) | → 3 (was 0) | off: 1 sentence | – |
| Moda Courtyard | quilt / none | – | 4 | – | 5 rows (504) | 14 | off: 3 sentences p2 | – |
| Moda MFCIM sampler | quilt / none | – | 0 | – | 1 row | 4 | off | 20 blocks' cutting charts and steps (block of the month, 46 pages): not read |
| BSB block 4 | quilt / none | – | 0 | – | 0 | 2 | off | its cutting (speciality ruler) |
| BSB block 5 | quilt / none | – | 0 | – | 0 | 2 | close | triangle-paper method |
| BSB finishing | quilt / none | – | 0 | – | 0 | 0 | close | finishing as prose: binding 9 strips read by `quiltFacts` |
| Moda cfac love | unknown | – | – | – | – | 1 | off: pictures of text 5 of 6 | everything |
| Moda quilt blocks | (no text at all) | – | – | – | – | – | skipped (0 text) | everything |

## The sewist tester's items for the engine (docs/wave-l/testers/sewist.md)
| Item | Before | Now | Asserted |
|---|---|---|---|
| 51 Harmony cutting (blocker) | "(4) each D¹ and D²" etc. as one row of 4; Fabric M's 6¾" squares a garbled "each4" row of 4; templates as subcuts; 183 pieces | one row per template (D 8, I 24, J 20, N 16), M's eight 6¾" squares back (a diagram caption had landed inside the line), templates cut on their own; 239 + 11 strips; garbled rows marked `unsure` | fixtures (8 checks per fabric), sewing.test (6) |
| 23 What to buy (blocker) | 1.9 m and 2.4 m listed as two things to buy | one line "1.9 m … if 150cm wide, or 2.4 m … if 115cm wide", `widthChoices` asks the width once | sewing.test (5), fixtures (sundress) |
| 11 Step count 8 / 11 / 15 | three counts | `stepCount`: 8 steps (on n cards) · extras, the same from parse, project and check | sewing.test, fixtures |
| 60 Charm Monday no steps | none | 3 steps | sewing.test (3), fixtures |
| 55 Quilt top grey, out of order | page picture squeezed into the quilt box | `mount` cuts a page picture to the quilt; blocks one size and in their cells; looked at in the gallery at made 17 and 18 | sew-visual (DOM + real) |
| 18 / 52 Get ready Cut / Print | no data | `prepNeeds`: Print from the booklet's sentence (Harmony pages 13–17 at 100%), Cut always with an empty-state sentence | sewing.test (3), fixtures |
| Charm Monday fabric / cutting (seen in my ledger) | 0 fabric rows; cutting 174 from figure labels | 4 fabric rows (light / dark fat quarters "or" kept), cutting 140 + 280 + 140 + 8 under their light / dark headings | sewing.test, fixtures |
| 20, 23, 28, 51 seen mid-edit | | re-checked on this build: 23 and 51 were real (fixed above); 20 and 28 are screen items (sew-ux) | |

## For the owner of `js/app-sewing.js` (sew-ux)
1. **Harmony fills in as a whole because the capture skips its layout page.** In the capture after
   import (`F.readPages(handle, [pg], { shapes: true })` → `Q.fromShapes`), the guard
   `if (!pg || pg > n) return null;` drops page 12 when fewer pages than that are kept, and the
   screen falls back to the page picture. The model needs only the page's shapes, not a kept
   image: read `top.layoutPage` whenever it is within the PDF (`handle.numPages`). Evidence:
   `test/sew-visual.test.html?real=1` "Harmony fromShapes: vector blocks 17 blocks", "progress on a
   fresh import: units 0/17".
2. At import, when `emptyPages` is not empty: `craftData.pictureText = { pages: emptyPages, total: pdfPages, read: [] }`;
   on the step screen offer the reader by `Sewing.pictureTextPlan(d)` (API §4c).
3. Cutting alternatives: `Sewing.altGroups(d)` gives one question per group (`question`), and
   `Sewing.chooseAlt` keeps the answer; `cutTotals` already counts one branch. `prep.alt` stays kept.
4. Unit pictures: after the swatch capture, `SewFigures.unitPictures(d.units, pages)` → crop the
   `clean` ones with `renderCrops` and store the key in `unit.pic`; `SewQuilt.mountUnit(el, { image })`.

## Round 2 (2026-11-26)
| Ask | Before | Now | Asserted |
|---|---|---|---|
| Printer test square | Harmony offered the 21 1/2" panel square (a cut piece) | the booklet's own "measure 1" x 1"", at most 4" / 10 cm, never a cut piece; none when none is printed | sewing.test (2), fixtures |
| Harmony B1 / C / H with every step done | grey until… unsaid | all 17 fill with every step done (looked at); `waitsFor` says B1 waits for step 1, C for step 16, H for step 17 (checked against the booklet), B2 / B3 for their counters | sew-visual real (2) |
| Shannon tips are not steps | 10 "Cuddle Basics" tips as cards between the pocket steps | kept apart as optional tips under their heading (`tip: true` kept through save, backup and re-import); pocket 1–7, sleeves 1–3, front bands 1–4 whole and in order; robe 66 cards, tote 20 | sewing.test (4), fixtures (robe 3, tote 1) |
| Albion sizes I–P | A–H only (a stray "S" from "SIZES" and only the first block), I–P with no fabric | all 16 sizes from the three blocks; IN / CM rows paired; the binding-length table no longer taken for the body chart; fabric for all 16; the advisor gives I for 109 / 91.5 cm | sewing.test (3), fixtures (4) |
| Belle / Rozelle charts and fabric | not read | still not read: Belle's chart comes out of the PDF scrambled (rotated table) and its fabric lines ("SIZES A-E 160CM 220CM") carry no header saying which figure is which; Rozelle's are cutting-layout labels. No sure rule, so the honest "not read" stays | – |
| Step details / read summary | none | `stepDetails` (pieces, notions, SA, sized numbers, printed time, glossary tags, step links) and `readSummary` (what was read, pages, how sure, what was not) | sewing.test (8) |

## Not done, ranked by harm to a maker
1. **Belle and Rozelle size charts and fabric tables** are not read (no sure rule: scrambled
   chart, headerless fabric lines); the import says so and the maker types them in.
2. **Block-of-the-month booklets** (MFCIM sampler, 46 pages; BSB blocks): the per-block cutting
   charts are not read; the Quick Sew bag's "1 (A)…(B)…(C)" steps are not split.
3. **Figure numbers inside pictures** (`readFigureNumbers` with `XSKeyRead.readNumbers`): not
   built. Samford p11–p14 are placed by counting ("probably"); p15 (5 figures, 4 pictures) shows
   the page.
4. Per-row confidence on fabric and notion rows (only cutting rows carry `unsure`).
5. **Templates and the sample (brief step 4)**: sew-ux built `def.template` and `def.sample` in the
   app, so the engine versions (API §2, §3) stay PLANNED; `step.keep` and `templateFrom` are kept.
6. **Speed (brief step 7)**: no `parseAsync`; every fixture parses in under 100 ms (asserted).
7. Quilt: a layout with no repeated label still uses the nearest-label rule (Harmony's B2 blocks
   are right because the B3 copies draw the grid).

## Decisions for the coordinator
- Three old fixture assertions encoded wrong truths and were changed to the booklet's: Harmony
  "thirty cutting lines" → 43, "183 finished cuts" → 239, "194 split" → 250; Samford "p11 gives
  the page" → placed by counting (looked at, right); Albion "KNOWN: fabric table 0 rows" → 4 rows.
- `SewFigures.mountTapeMap` accepts 1-based maps rather than changing the engine's stored
  1-based numbering (saved projects keep working).
- The page overlay views (`?view=page`, `?view=units`, `?view=quilt&made=units|steps&outline=1`)
  and `sewing.fixtures.html?probe=<name>` are reviewer tools on my own test pages; nothing from a
  booklet is committed.

## Status
Round 2 done (2026-11-26): steps 1, 2, 3, 5 and the quilt parts of 6 landed; the coordinator's,
sew-ux's, shell-ux's and the sewist tester's engine items are fixed and asserted; 4 and 7 are
listed above as not done. Every suite green (table at the top).
