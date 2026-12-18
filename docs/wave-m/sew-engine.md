# Wave M report: sew-engine (in progress)

Owner of `js/sewing.js`, `js/sew-figures.js`, `js/sew-quilt.js`, `test/sewing.test.html`,
`test/sewing.fixtures.html`, `test/sew-visual.test.html`. API: `docs/wave-m/api/sew-engine.md`.

## Suites
| Suite | Before my first edit (2026-12-17) | Now |
|---|---|---|
| sewing.test | 1279 / 0 | 1305 / 0 |
| sewing.fixtures | 990 / 0 | 1011 / 0 |
| sew-visual.test | 208 / 0 | (re-run at the end) |
| sew-visual.test?real=1 | 356 / 0 | (re-run at the end) |
| sewing-app.test | 292 / 0 | 292 / 0 |
| sewing-extras.test | 124 / 0 | 124 / 0 |
| crafts.test | 420 / 0 | (re-run at the end) |
| templates.test | 159 / 0 | (re-run at the end) |

Every fixture's counts (kind, steps, cutting rows and totals, fabric rows, notions, sizes, units,
sheet pieces, import check) were recorded on all 36 sewing PDFs before the first edit and compared
after each change (a scratch probe, deleted at the end).

## 1. Belle and Rozelle size charts and fabric tables (HANDOFF Sewing 1) — fixed in the engine
| | Before | Now |
|---|---|---|
| Belle size chart (p5, turned on its side) | "No size chart found" | with the layout read: 15 sizes A–O, bust / waist / hip in cm and inches; the advisor gives F for 96 / 80 / 104 cm |
| Belle finished measurements (p6) | not read | 7 rows named as printed ("Waist (41cm below SNP)", "Sleeve length (sleeve and cuff)", …); "Ease at F: Bust +20 cm" |
| Belle fabric (p4, header lost from the text) | 0 rows | 150 cm wide: A–E 1.6 m, F–J 1.6 m, K–O 2.1 m; 110 cm wide: 2.2 / 2.6 / 2.9 m |
| Rozelle fabric (p6) | 0 rows, "could not be read" | from the text, no wiring: main and lining fabric at 140 and 114 cm, an amount per size A–P (m / yd) |
| Rozelle charts (p7, two turned tables) | not read | with the layout read: body and finished bust / waist / hip, A–P; the booklet's own two misprints (hip B 93 cm / 36", D 98 / 38") shown as "?" cells, never hidden |
Every number above was checked against the rendered page by eye (Belle p4, p5, p6; Rozelle p6, p7),
cell by cell. The layout reader refuses a table when a number sits between columns, a size is
empty, cm and inches disagree by over 3 cm, a row shrinks, or the chart shares its page with other
text: then the honest "not read" stays.

**Seen through the real import sheet**: Rozelle's fabric now (text path). Belle's and Rozelle's
charts need one call in the import sheet (sew-ux, paste-ready in the API doc §1); with that call
simulated (the app's `Sewing.parse` wrapped with `withPdfTables`), the real sheet showed Size F,
the ease line, the chart and "reads cleanly", and the fabric screen "1.6 m of 150 cm wide OR 2.6 m
of 110 cm wide" for F.

## Fixed / not sure / still wrong
| Item | State |
|---|---|
| Belle / Rozelle charts and fabric (1) | **fixed** in the engine; Rozelle fabric on screen now; the charts reach the screen once sew-ux adds the call |
| Per-row confidence on fabric and notion rows (4) | **fixed**: `unsure` + reason on fabric rows (amounts shared out with no printed groups, no chart to place them) and notion rows (Belle's 12 fabric-advice bullets; Samford's cut-off line); kept through save / re-import; screens show it once sew-ux adds the mark (API §4) |
| "Fits S, M, L" (4) | **fixed**: the Shannon robe reads S/M/L and Curvy with finished hip 62" / 70" (looked at); no size is suggested from a finished measurement |
| Quick Sew bag lettered steps (2) | **fixed**: 0 steps → 5 steps on 13 cards (A, B, C …), check "exact"; card texts checked against the page text |
| Block-of-the-month: MFCIM per-block cutting (2) | **in progress, not yet suite-checked**: `bomCutting` reads the per-fabric cutting pages (10 fabrics, 173 rows: strips + pieces, each piece with `blocks`), `Sewing.blockCutting(p)` regroups them per block (20 blocks). Block 6 and Block 7 totals match the block pages' own CUT lists. No row came out `unsure`. |

| MFCIM block-of-the-month cutting (2) | **fixed, verified (round 4)**: `bomCuttingVerified = true`. All 20 blocks match their block pages line for line; see "Round 4" below. |
| MFCIM steps | still not read: the block pages show assembly in pictures only |
| BSB block sheets (2) | **fixed** for blocks 4 and 5: cutting, fabric amounts and steps (one per "Make …"; page 2 was missing before), checked against the sheet text. Finishing sheet: two old wrong rows removed ("Row Two should measure 30 1/2" x 56 1/2"" had been read as 56 pieces), and the 8 border strips now say White, not Raspberry. Its border subcuts are still not read. |
| Belle step 26 (sew-ux) | **fixed**: one line over 900 characters was refused as a step and glued into step 27; all 27 read now, check exact. The check had the page wrong (17; the step is on 18). |
| Belle fabric advice (sew-ux) | **fixed**: the 12 lines moved to `fabricAdvice`; the notions and the shopping list hold only the 3 things to buy |
| Quick Sew "2–18"x 22"" (sew-ux) | **fixed**: "2 pieces, 18" x 22"" (the steps print the size alone) |
| `sizes.note` on import (sew-ux) | **fixed**: kept as `d.size.note` |
| Seam chip vs the step's own width (sewist 1) | **fixed**: "this seam is 1.5cm" (Rozelle 15), "a ½" seam" (Quick Sew 2A/3B), glued "andsew … at 0.5cm" (Belle 1) are read from the step. The app's usual ¼" (booklet prints none) reads "(usual; the booklet prints none)" with `chip.guessed` |
| Robe shopping list (sewist 4) | **fixed**: "Suggested Notions" read (robe 1 → 10: ribbon, cardstock, stretch needle…; tote 3 → 13; wrap 2 → 13, two columns split); the second fabric keeps "Hood Lining, and Belt" |
| Between-sizes rule (sewist 5) | **fixed in the engine**: "closest match" / "closest to your hip and waist" is the booklet's rule; the app says so, lets only the named measurements choose, and gives no blend (no "grade to F at the bust"). Negative ease only beyond 0.5 cm |
| "cut to stretch" said of a woven (sewist 5) | **sew-ux to wire**: the sentence is in `js/app-sewing.js` (≈ line 3970); note in the API doc §9 |
| Robe steps cut off mid-sentence (sewist 2) | **partly fixed**: a short drawing label no longer ends a sentence that is still open, so "With right sides … sew Sleeves to shoulder extensions" and "Unfold the Back. On the upper edge, use the … cut the neckline." read whole again. A step that still stops mid-sentence, or had labels taken out, carries `textGap` ('…check page N'), kept through a save (robe: 15 steps). Label words that belong to the sentence ("Back Neck Trim" Tool) are still lost, and the note says so. No other fixture's step count changed. |
| Belle facing A/B/C in the collar steps (sewist 3) | **fixed**: the letters settle the order. B (overlock, from the page 15 card) and C (press 1 cm, stitch at 0.5 cm, from the collar step on page 14) move back into the 'A - To prepare your facing' step, in letter order. The collar steps no longer hold them, the leftover card of social tags is dropped (Belle 28 → 27 cards), and the step carries a `textGap` naming the pages. No other fixture's steps changed. |
| BSB finishing border subcuts and steps | still not read |
| MFCIM fabric amounts p17–21 | read the same way as p12–16 (all checked) but not seen rendered |

## Suites (final run)
| suite | before | now |
|---|---|---|
| sewing.test | 1279 | 1371 / 0 |
| sewing.fixtures | 990 | 1064 / 0 |
| sewing-app.test | 292 | 344 / 0 |
| sewing-extras.test | 124 | 124 / 0 |
| sew-visual (both), crafts, templates | 208 / 356 / 420 / 159 | not re-run after this wave's last changes |

Fixture counts against the start: only MFCIM, Quick Sew, the three BSB sheets, Belle (notions 15 → 3, check off → close), Rozelle (fabric and sizes), the robe (notions, sizes), the tote and the wrap (notions) changed. No fixture's step count changed except the Quick Sew bag (0 → 13) and the BSB sheets (2 → 5, 2 → 3). Probes deleted (copies in my scratch folder).

## Where I stopped
Next: re-run sew-visual (both), crafts and templates.

## Round 4: the MFCIM sampler's block cutting, block by block
Each block's CUT: box (block N on page N + 21) compared with what the parse reads from the ten
fabric pages (12–21), on fabric, count and size, summed per fabric and size. The fabric pages give
"what it is cut from" (strip width); every piece fits its strip (no row is marked unsure).
Checked by: **text** = the block page's own text read by `sewing.fixtures` (an independent printed
source); **eye** = the rendered page looked at (`test/sew-visual.test.html?view=page&f=sew-moda-mfcim-sampler&p=<page>`);
**pinned** = read off the rendered page into the test because the text puts one fabric's pieces in
the wrong column (the parse was right every time; the text comparison was wrong).

| block | page | printed lines | read lines | differences | checked by |
|---|---|---|---|---|---|
| 1 | 22 | 9 | 9 | none | text |
| 2 | 23 | 12 | 12 | none (was 3 missing: the two "From remains" lines, p18 and p21) | text, eye |
| 3 | 24 | 9 | 9 | none (was 1 missing: the p18 "From remains" line) | text, eye |
| 4 | 25 | 4 | 4 | none | text |
| 5 | 26 | 4 | 4 | none | text |
| 6 | 27 | 18 | 18 | none | text, eye |
| 7 | 28 | 5 | 5 | none | text, eye |
| 8 | 29 | 5 | 5 | none | text, eye |
| 9 | 30 | 5 | 5 | none | text, eye |
| 10 | 31 | 5 | 5 | none | text, eye |
| 11 | 32 | 5 | 5 | none | text, eye |
| 12 | 33 | 3 | 3 | none | text |
| 13 | 34 | 2 | 2 | none | text, eye |
| 14 | 35 | 3 | 3 | none | text |
| 15 | 36 | 11 | 11 | none | pinned, eye |
| 16 | 37 | 11 | 11 | none | pinned, eye |
| 17 | 38 | 11 | 11 | none | pinned, eye |
| 18 | 39 | 4 | 4 | none | text, eye |
| 19 | 40 | 4 | 4 | none | text, eye |
| 20 | 41 | 10 | 10 | none | pinned, eye |

- The two "From remains of the 5 1/2" strip …" lines are now read (each is a 2" strip row and its
  pieces): p18 Fabric 7 → 2 × 2" x 3 1/2" for Block 2 and 4 × 2" squares for Block 3; p21 Fabric 10 →
  2 × 2" x 9 1/2" and 2 × 2" x 15 1/2" for Block 2. The block pages 23 and 24 print exactly these.
  A remains line that does not read whole (any word left over, a piece wider than the new strip, a
  piece with no block) is still shown word for word as not sure.
- 120 "-" lines on pages 12–21: 120 read, 0 shown as not sure (asserted).
- `normalize` kept a count of 0 as 1. Now an explicit 0 stays 0 ("not read"), with its whole text
  and its block marks. Older saves load exactly as before: a count, a missing count and a bad count
  give 3, 1, 1, 1 as they did, a second load changes nothing, and the MFCIM project loads twice
  unchanged (asserted).
- Pages for a spot check: 23 (block 2, the remains lines), 36 (block 15, the column order) and
  27 (block 6, 18 lines in two columns).
