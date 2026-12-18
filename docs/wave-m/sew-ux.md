# Wave M report: sew-ux

Owner of `js/app-sewing*.js`, `css/sewing*.css`, `test/sewing-app.test.html`, `test/sewing-extras.test.html`,
`test/sewing.gallery.html`. Resumed after the usage pause; items 1–4 done to the state below.

## Suites
| Suite | Before (sew-engine's count, 2026-12-17) | Now |
|---|---|---|
| sewing-app.test | 292 / 0 | **322 / 0** (+30, every change asserted) |
| sewing-extras.test | 124 / 0 | 124 / 0 |

## What changed for a sewist
1. **Size charts and fabric tables read from the page layout reach the screen** (sew-engine §1). The
   review shows at once from the text and redraws when the tables land (0.1–0.2 s on Belle / Rozelle).
   Kept across the redraw: the sewist's ticks, "How sure, page by page" open, focus, the scroll place
   (the row nearest the middle stays put), steps made from paragraphs / picture pages. A finger on the
   review (or a scroll in the last 350 ms) holds the redraw. Import waits for a read still running (at
   most 4 s). A late read for replaced text is dropped. Sizes / Fabric rows say "· read from the page
   layout"; a line under the list names the tables and pages ("The size chart and the finished
   measurements (page 7) were read from where each number sits on the page … Check against the printed
   page before you cut."). The size sheet and the fabric list say the same, with a page button when
   the pages are kept.
2. **Size chart no longer invisible**: in a long size sheet the chart and the Body / Finished switch
   were squeezed flat (flex column + overflow box). Fixed for every sewing sheet.
3. **Chart readable on a phone**: your size's column scrolls into view; the row names stay at the left
   (sticky); the unit key sits outside the sideways scroll; a "?" cell shows "93 ?" and is explained
   under the table ("? Hip, B: 93 cm / 36" (…). Check the page.").
4. **Ease said plainly**: "Ease at F, finished garment against your measurements: Bust +1.8 cm …"
   (it is against the sewist's numbers, not the chart's built-in ease).
5. **Unsure fabric and notion rows** (sew-engine §4): dashed mark and the reason on the fabric sheet,
   the notions sheet, the shopping list (several in a row with one reason: the reason once above them,
   Belle's 12 lines of fabric advice), the copied list ("(not sure: check the pattern)"), the import
   review's previews and its Notions count ("15 found (12 not sure: ▸ to see why)").
6. **"Fits S, M, L"** (sew-engine §5): `sizes.note` under the size buttons (read again from the source
   text, since `toCraftData` does not keep it yet).
7. **Lettered parts** (sew-engine §6, Quick Sew bag): "5 steps, in 13 parts lettered (A), (B), (C)… as
   printed" (was "4 long ones split over two cards"); step card chip "part A, 1 of 3"; announcements
   and Sewing mode the same. The step head wraps at 320 px Pixel Wyrm instead of clipping the chip.
8. **WOF explained** on cutting rows ("WOF: the full width of the fabric, selvedge to selvedge.").
9. **Block-of-the-month cutting rows held back** (coordinator: not until sew-engine verifies them):
   rows with `blocks` are never imported; the review's Cutting row says "not imported yet … Cut from the
   booklet's own pages for now", shows no numbers, cannot be ticked. Lifted when the engine sets
   `Sewing.bomCuttingVerified = true`.

## Round 3: the fresh-eyes sewist's items (docs/wave-m/testers/sewist.md)
| # | Item | Done |
|---|---|---|
| 6 | Catwalk quilt top: sashing L borrowed its neighbour's width, rows unequal | fixed: a cell with no size takes the one width the cutting list gives that fabric at the row's height (L: 1 1/4" x 2 1/2"); found nowhere, it is drawn dashed and narrow and the note says so; widths are cut size less the pattern's seam allowance. All 13 Catwalk rows now equal (headless shot). Asserted. |
| seam chip | the app's usual 1/4" shown as if printed | fixed: "Seam allowance 1/4" (6 mm) (usual; the booklet prints none)", italic / muted / dotted, on the step card, the screen reader name and Sewing mode; a step's own width still wins. Asserted. |
| 9 | "cut to stretch" on Rozelle (woven, bias) | fixed: under 1 cm said nothing (rounding); a woven reads "smaller than you: check the fit before you cut"; "made for stretch fabric" only when the booklet names a knit / jersey / stretch fabric. Asserted. |
| 10 | cutting group headers counted rows as pieces | fixed: pieces (Catwalk "Other · 164 pieces", bag "Main fabric · 3 pieces"), version-only pieces not being made left out. Asserted. The Catwalk rows all sitting under "Other" (not Fabric A…R) is the engine's `material`. |
| hes. 2 | Belle's 12 fabric-advice lines as notions | fixed with sew-engine §8: "Fabrics that suit this pattern" box on the fabric sheet, no tick, not in the shopping list. Asserted. |
| — | sew-engine §7 block cutting verified (`bomCuttingVerified: true`) | the screen's hold lifts by itself; the hold stays for any engine that does not say so. |
Not done (time): hesitation 3 (Belle fabric before a size is picked: say "pick your size" once), 6
(Get ready offers Print for an all-rectangle bag), 8 (grey letters on navy cells until colours are set).
Suites after round 3: sewing-app.test 333 / 0, sewing-extras.test 124 / 0.

## Checked against the printed page (rendered pages read by eye)
Belle p4/p5/p6, Rozelle p6/p7, Quick Sew bag p1: body chart (all 15 / 16 sizes, bust / waist / hip),
the finished F column (7 rows Belle, 3 rows Rozelle), ease at F, fabric for F at both widths (Belle
1.6 m / 2.6 m; Rozelle main 1.32 / 1.54 m, lining 0.55 / 0.55 m), the bag's 3 cutting rows and 2
fabric amounts: all match. Rozelle's hip B / D shown "?".

## Looked at
375x812 Stardrop Night, Stardew Spring (light), 320x568 Pixel Wyrm: import review, size sheet (top,
chart, at-size list), fabric and shopping list, cutting list, step card. No sideways scroll anywhere.
The earlier "clipped size card at 320" was my mistake (a 375 frame in a 320 shot), not a bug.

## Quick Sew bag, first-time walk: hesitations
| Hesitation | Done |
|---|---|
| "5 steps (4 long ones split …)" for lettered parts | fixed (parts lettered as printed) |
| "card 1 of 3" next to "(A) Press …" | fixed ("part A, 1 of 3") |
| "22" x WOF strip" | fixed (WOF explained on the row) |
| "Soft and Stable by Annie: 2-18"x 22"" reads like a range; it means 2 pieces 18" x 22" | ask sew-engine |
| "Timtex" unexplained | not done (a "Words in this pattern" entry would do it) |
| At 320 Pixel Wyrm the step text shows one line before "Show the whole step" and the seam-allowance chip runs off the right | not done (wave L layout; next) |

## Asks
- sew-engine: keep `sizes.note` in `toCraftData` (as `size.note`); the screen reads `d.size.note` first.
- sew-engine: set `Sewing.bomCuttingVerified = true` once the block charts are verified (the screen
  gate in `bomPending`); also say whether the MFCIM fabric amounts (`bom.fabric`) are verified.
- sew-engine: "2–18"x22"" notions (count–size) written as "2 pieces, 18" x 22"".

## Fixed / not sure / still wrong
| Item | State |
|---|---|
| Layout tables in the import review, nothing lost on redraw | fixed (asserted; Belle, Rozelle on screen) |
| Belle / Rozelle size, ease, fabric for F | fixed, checked against the pages |
| Size chart squeezed flat in long sheets | fixed |
| Unsure fabric / notion rows, Fits S/M/L note, lettered parts | fixed (asserted) |
| Block cutting numbers before verification | held back (asserted) |
| Belle fabric advice as shopping items | not sure: marked unsure; sew-engine is splitting it |
| Bag notion "2-18"x 22"" | still wrong (engine text) |
| Step card at 320 Pixel Wyrm (one line of text, chip row clipped) | still open |

## Round 4 (last short round): sew-engine §11

| What | Done |
|---|---|
| `step.textGap` | A `.sw-step-gap` line under the step card: "⚠ This step stops mid-sentence: … page N. Check the page. Show page N ›". It opens the page when the page image is kept; otherwise it is plain text that still names the page. Sewing mode shows the same words as its first hint. Shot of robe step 2 at 375x812 in Stardrop Night and Pixel Wyrm: it reads in full, sits above the page chip and doesn't overlap anything. |
| `qty: 0` rows | The cutting sheet, the extras cutting board and the import preview show the printed line with "? " and "Not sure · …", with no counter and never "0 of 0 cut" / "× 0". The extras "order" line shows "?" in place of a count. **Engine issue (not mine):** `normalizeData` (sewing.js ~4647) and the re-import path (~4965) clamp `qty` to at least 1, so a stored qty 0 row comes back as qty 1. The UI also counts the engine's "shown as printed" `unsure` words as a printed line, so the row still shows as unread. But the cutting group header's piece count (`cutTotals`) counts it as 1. The engine should keep qty 0 (clamp 0..999) for these rows. Block cutting is still held back at import (`bomCuttingVerified` is false), so these rows can't be imported today anyway. |
| `chip.guessed`, `fabricAdvice` | The round-3 tests still pass with the engine's latest code: the guessed seam chip is styled and worded as "usual", and the advice box sits apart from the shopping list with no tick. |

Suites: sewing-app.test 333 → **337 passed, 0 failed**; sewing-extras.test **124 passed, 0 failed**.
Gallery: `&at=gap` jumps to the first step that has a `textGap`.

## Round 5

| What | Done |
|---|---|
| Quick Sew step at 320x568 | Two things left room for only one line of the step. The 30vh card cap shared its height with the step head and part chip. The figure column cut the text to about 6 characters a line in Pixel Wyrm. Now, on a phone both narrow (360 px or less) and short (600 px or less), held upright: the card gets 36vh, the text gets the full width and 4 lines, and the in-card figure is hidden. The page chip still opens this step's figure. Step done is 96 px tall and drops only its "tap when you have done it" line. The pill reads "Whole step ▾" at 360 px or narrower. Pixel Wyrm went from 1 line to 3 lines plus the pill. Stardew Spring shows the whole step. Step done sits above the bottom bar in all 7 themes at 320 (Pixel Wyrm 400–496, the others 362–458). Nothing changes at 375x812. |
| Brand names | `brandNote(text)` covers only names whose meaning is certain: Timtex, Peltex, Shape-Flex/SF101, Decor-Bond, Soft and Stable, Insul-Bright, Warm & Natural, Wonder Under / HeatnBond / Steam-A-Seam, Fray Check and Wonder Clips. The line is italic and starts "ⓘ The app's note, not the pattern's: …". It shows on notion rows, cutting rows, the shopping list and the extras cutting board. Checked on screen with the Quick Sew bag shopping list (Timtex, Soft and Stable). |
| "see Figure N" | `figurePages(d)` reads the kept text. A figure counts only when its caption (a short line starting "Figure N" / "Fig. N", with no "see") is printed on exactly one page. Under the step: "Figure 3 is on page 5 · Show page 5 ›", which opens the page viewer when the page image is kept and is plain text otherwise. Nothing is shown when the figure is on the step's own page, when no caption is found, or when it is captioned on several pages. |
| Block cutting | `Sewing.bomCuttingVerified` was still `false` at the end of the round, so there were no block-cutting screens to look at. |

Suites: sewing-app.test 337 → **344 passed, 0 failed**. sewing-extras.test **124 passed, 0 failed**.
Gallery: added `&dumpstep=1`, which measures the step text box.

## Round 6: block-of-the-month cutting (`bomCuttingVerified` true)

| What | Done |
|---|---|
| Block on every cut row | `blockWords(row)` prints, without a tap: "for Block 18"; a split row: "8 for Block 6 · 4 for Block 17"; a piece cut down for the block: "(4) 3 1/2" square for Block 18" (never a bare 4 beside a row of 1); a block whose count was not read: "? (count not read) for Block 6"; a block piece with no block read: "? Which block this is for was not read". It shows on the cutting list, in the ▸ count sheet and on the extras cutting board. Strips (WOF) are for no one block and stay as they were. |
| One block's whole cutting | "▦ Cutting by block (20 blocks) ▸" on the cutting list opens **Cutting by block**: a chip per block, then "Block 17: 11 cuts · 33 pieces" with the block's lines under Fabric 1, Fabric 2… in the booklet's "(8) 3 1/4" square" form. It is built from `Sewing.blockCutting`, with rows of the same fabric and piece added together (the fabric pages print Block 9's Fabric 3 rectangles as 4 + 8). |
| Checked against the block pages | Block 12 (page 33), Block 9 (page 30) and Block 17 (page 38) match the coordinator's lines exactly. Asserted in sewing-app.test from the real booklet (skipped when tmp-pdf is absent). |
| 320 x 568 | In Pixel Wyrm the "0 of 1 cut" chip left a 6-character column, so the piece names ran down the screen one word per line. Cut rows now wrap: the counter goes above the words when the words would get less than 140 px. Other themes and 375 are unchanged. |
| Unchanged | The fabric rows of the shopping list (one per Fabric 1–10, fine at 375 and 320) and Sewing mode (no cutting in it). A quilt with no block data: no block button and no block lines (asserted). |

Shots (headless, C:/Users/mitch/AppData/Local/Packages/Claude_pzs8sxrjxfjjc/LocalCache/Local/r6):
- r6-cut-375.png: cutting list, Stardrop Night.
- r6-cut-320-wyrm.png: cutting list, Pixel Wyrm.
- r6-cut-top-320.png: the block button, Stardew Spring.
- r6-big-375.png: the ▸ count sheet, "8 for Block 6 · 4 for Block 17".
- r6-blk17-375.png and r6-blk17-320-spring.png: Cutting by block.
- r6-board-320.png: extras cutting board.

Suites: sewing-app.test 344 → **357 passed, 0 failed**. sewing-extras.test **124 passed, 0 failed**.
Gallery: added `&stage=blocks&blk=N`, `&bigtap=1` and `&dumpblocks=12,9,17`.
