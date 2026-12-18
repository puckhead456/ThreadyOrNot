# Wave M fresh-eyes tester: the cross-stitcher

Persona: a keen, slightly impatient cross-stitcher on her phone, never seen the app, printed PDFs beside her.
Setup: Browser pane, one tab, 375 x 812 mobile emulation, private store `stitchkeeper-wavem-stitcher` (set again after the reload). Files chosen through the real "New project" sheet (the file put on its own file input, as a pick would), then the review's own buttons. To compare with paper I rendered the printed pages with the app's own pdf.js into an overlay and zoomed in. Where the page has its symbols as text I checked EVERY printed square against the app's chart (not only ten); on picture charts I checked ten or more squares by eye.
Dates: 2026-12-17, about 13:50 to 14:50 local. `js/xstitch.js` and `js/xstitch-read.js` changed while I tested; I reloaded and re-ran the robin and Tea time items at the end (same results).
Server note: at the start localhost:8766 did not answer for about two minutes, then came back by itself.

## Wrong things the app told me (ranked, worst first)

| # | What the screen said | What the page prints | Where | How to reproduce | Checked twice? |
|---|---|---|---|---|---|
| 1 | Key and chart symbols are the font's letters: Kawaii 349 "<", 780 "l", 782 "n", 816 "Q", 3846 "6"; Robin 349 "Q", 436 "n" | The page draws those characters in its own symbol font as pictures: 349 an arrow, 780 "K", 782 "Q", 3846 "P"; Robin's 436 squares show "Q". The app's "Q" (ruby 816 / coral 349) is the paper's gold 782 / tan 436 | Review, key list, chart, Stitch mode | New project → xs-wocs-kawaii.pdf (or robin) → look at the review's symbols, then zoom the printed key on page 2 | Yes: Kawaii and Robin, review and chart |
| 2 | Robin (Design 2, the bird on the branch): its 39 backstitch segments are "DMC Blanc · backstitch", drawn white; DMC 3799 is not in the project ("Added 6 threads") | The robin's outline and branch are drawn in the key's 3799 ink (dark grey; 59 dark strokes in that area, none in another colour) | Key list, chart | Robin → 🔣 Read the chart from its symbols → Only Design 2 → Use it anyway | Yes: keep-one and keep-both (there Design 1's 89 segments are 3799, Design 2's 39 are Blanc), and again after reloading the new code |
| 3 | Kawaii: three key rows that are not on the page. "DMC 6666 · 6 sts · 6 strands · colour not known" (first in the key, "6 left of 6 · counted from the key", ≈ 1 skein in the Floss list), "DMC 666 · Also: Anchor 66" (no symbol), "DMC 333 · 1 strand · backstitch" ("Blue Violet Very Dark") | 25 cross colours and 9 backstitch rows; no 6666, 666 or 333 | Review "36 colours found", key, Floss list, home card "0 of 38 colours" | New project → xs-wocs-kawaii.pdf | Yes |
| 4 | Kawaii: all 328 squares of DMC 782 and 783 come in as "?" ("265 × dMC 783 or DMC 782; 63 × dMC 782 or DMC 783"); the check says "This ink matches no colour in the key"; 782 and 783 show "≈ no stitches, no skeins" in the Floss list | Two different, clear symbols for 782 and 783, both in the key | Symbols read, check table, Floss list | Kawaii → 🔣 Read the chart from its symbols → See the check; then Floss list | Yes: of 4,531 printed symbols on both pages, 4,413 match the app, and every one that does not is a 782/783 square shown as "?" |
| 5 | Kawaii: "backstitch in 1 strand" for all 9 backstitch rows | Two headings: "in one strand" (310, 601, 780, 995, 3846) and "in two strands" (310, 349, 702, 746). 349, 702, 746 shown as 1 strand; the two-strand 310 row is missing | Review header and key | Kawaii review | Yes |
| 6 | Celebration Sampler joined chart: the red border has every other row empty (rows 2, 4, 6, 8, 10, 12 ... in cols 1-14 hold nothing) | Those rows print "#" squares (row 2: cols 7-9; row 6: 3, 4, 6; row 8: 3, 4, 6 ...). Odd rows match the page exactly | Chart after "Join the chart pages (new)" → Use it anyway | xs-fqs-celebration-sampler.pdf → 🖼 page pictures → Join → Use it anyway → compare the top-left corner with page 2 | Yes: the top band and the left column, two crops. Not sure how far it goes beyond the border |
| 7 | Kawaii: 497 backstitch segments read, all with no colour; every backstitch row "no count yet", lines drawn grey, Floss list "no skeins" for every backstitch thread | Coloured lines (black, pinks, gold, blue, turquoise ...) | Key, chart, Floss list | Kawaii → symbols → Use it anyway | Yes. Not sure whether this is the backstitch work in progress |
| 8 | Tea time and Gardening: the review says "The key draws the backstitch of Anchor 0400 (solid), Anchor 0001 (dashed), Anchor 0008 (dotted) in one ink: the lines were told apart by their dashes", the backstitch rows are added, but 0 backstitch segments arrive (`chart.back` empty; teapot outlines missing on the chart) | Solid outlines, dotted lines, the thick grey 0241 lines on the teapot | Review notes vs chart | xs-anchor-tea-time.pdf → ✏️ drawn symbols → Use it anyway | Yes, before and after the reload. Probably the dashed-backstitch work in progress: re-check when it lands |
| 9 | Tea time / Gardening review: "An Anchor key prints no colours, so the swatches stay “colour not known”" (and the key card "Their colours are not known ... hatched") | The key prints a "Colour" column with a swatch per thread; after import the app itself uses them ("colour from the pattern's own key", 0167 light teal, 0241 green ...) | Review | Tea time → ✏️ drawn symbols | Yes (Tea time, Gardening) |
| 10 | Tea time: the colour stepper shows "=" for Anchor 0398 while the key row just below shows the pattern's own "N" | "N" | Main screen, sticky stepper | Tea time → Use it → look at the stepper and the key | Yes (two screenshots) |
| 11 | Pac-Man: app symbols 310 "·", 3716 "+", 3856 "○", 3846 "=" | Printed key: 310 "+", 3856 "#", 3846 "×", 3716 "V". The app's "+" is a pink, the paper's "+" is black; after the grid read the key list has no symbols at all | Stepper, chart, key | xs-pacman.pdf → Try to read the grid → Use it | Yes |
| 12 | Robin: "Use it with colours that are off?" | The same box said "440 of 440 squares: symbol and colour agree"; nothing is off (only the key has no counts) | Confirm sheet | Robin → symbols → Use it anyway… | Yes |
| 13 | Kawaii: "3,614 of 4,115 squares: symbol and colour agree; 36 do not", next to "Read 3,978 stitches" | (numbers do not add up: 3,614 + 36 ≠ 4,115 ≠ 3,978) | Symbols read box | Kawaii → symbols | Yes; not sure which number is meant |
| 14 | "dMC 783", "anchor 0925" (lower-case first letter) | DMC, Anchor | "squares are not clearly one key colour" line | Kawaii or Gardening → symbols | Yes |
| 15 | Tea time backstitch rows "1 strand (backstitch)" | "On 14 count Aida use 2 strands"; no separate backstitch count | Key list | Tea time → Use it | Not sure: the pattern does not say; the app's guess has no ≈ |

## Where I hesitated (ranked)

1. **Celebration Sampler is all grey.** 19 threads, every swatch hatched grey (#808080), the whole chart grey, although the page pictures it read are in full colour (reds, blues, greens). The only way to tell threads apart is the app's own symbols (":", "▪", "·", "◍" ...), which are not on my paper. I could not find my place against the printed page.
2. **"This join is probably wrong. 4 joins ... read differently" (58%, 23%, 25%, 48% agree)**, then "Use it anyway…". Honest, but as a stitcher I then have no next step except "Page 2 on its own" ... Should I use it or not? (Item 6 above shows it was right to worry.)
3. **Picking "Only Design 2" changes nothing in the box.** It still says "Read 440 stitches", "128 backstitch segments, 3 knots, 2 part stitches" for both designs. I learn what I will get only from the toast after Use it.
4. **"Use it anyway…" on a clean read** (robin, Kawaii-like cases): the word "anyway" plus a scary confirm made me think something was wrong when nothing was.
5. **Kawaii's "?" rows**: two "?" rows called "DMC 783 or DMC 782 (not told apart)" and "DMC 782 or DMC 783 (not told apart)". Same two threads in a different order; I did not know which to pick, while the paper tells them apart at a glance.
6. **Position line "col 49 · row 50 / 1 left · on the centre row from centre"**: the second half does not read as words. (Pac-Man's "112 left · 144 up from centre" is fine.)
7. **Two projects both named "Xs wocs robin"** on my list (one kept Design 2, one kept both). Nothing tells them apart.
8. **"block 1,1 · 0 left here · 0 / 137" before the first tap** on Kawaii (block 1,1 holds no Blanc): "0 left here" reads as "done".
9. Tea time's first key row "Anchor 0400 · no count yet": 0400 has no cross stitches on the chart, only backstitch; "no count yet" made me think the read missed it.
10. Pac-Man: the review still says "Page 1 had no readable text (they are probably images)." (page 1 is just the chart).

## What worked well (keep this)
- Kawaii: 98 × 99 right; "≈ over 2 (worked out from the finished size)" honest; all 25 DMC / Anchor / Madeira numbers right; two chart pages joined by their ruler numbers ("555 overlapping squares, all alike"); 4,413 of 4,531 printed symbols land on exactly the right square.
- Robin: wave L's blockers are fixed: the size ("79 × 40"), the strands ("backstitch in 1 strand · knots in 1 strand"), fractionals mentioned, the pattern's own letters kept (not swapped), names filled in. "This chart has 2 separate designs", where each sits on the page, and the "What to keep" choice: exactly what I wanted. Both designs' progress shown under the button ("Design 1 · 23 × 29 squares · 20 of 439 stitches · 4%"). Every printed symbol of both designs matches.
- Pac-Man: every key number right; "All 10 colours match the key exactly (64,512 stitches)"; my ten-square check on page 18 (maze walls, pellets) exact; "2 strands (the app's usual: the pattern does not say)" honest.
- Celebration Sampler: all 19 AuriFloss threads now read with their names (wave L dropped 2000 Light Sand); join done in about 8 s with words all the way; it warns honestly.
- Tea time: the key list now draws the pattern's own symbols (N, □, ┓ ...) and its own swatch colours; the "own" box has a word on it; "1 spool (from the pattern)" right.
- Closing the review with ✕ now asks "Leave without adding the chart?" and removes the empty project (wave L's lost-work item is fixed).
- 20 taps on every chart landed on the right colour's squares, the counter and "block ... left here" moved as expected.

## Five worst, with the file that likely causes each
1. Symbol-font letters shown instead of the printed shapes (Kawaii, Robin; Pac-Man's made-up symbols). Likely the text-symbol path of `js/xstitch.js` (readSymbolChart keeps the font's unicode) with `PdfText.chartFonts` in `js/pdftext.js` not applied; the drawn-symbol reader already sets `palette[i].glyph` for Anchor charts (xstitch.js, "the pattern's own symbols: each key row's drawing") and could do the same here.
2. Robin's backstitch given to Blanc instead of 3799. Likely the line-ink to key-row matching in `js/xstitch.js` / `js/xstitch-read.js` (the key draws the Blanc line in an orange ink and 3799 in 44,46,53; the robin's strokes are 44,46,53).
3. Kawaii phantom key rows (6666, 666, 333) and the lost "Backstitch in two strands" heading: `js/xstitch-keyread.js` (the chart's "6" glyphs and dash rows beside the key read as key text).
4. Kawaii 782 / 783 forced to "?" although their symbols differ, and "This ink matches no colour in the key": the tint check in the symbol reader (`js/xstitch.js`, verify step) overrides a clear symbol; words in `js/app-xstitch.js` 7136.
5. Celebration joined chart missing every other border row: the page-picture join in `js/xstitch-read.js` (or `js/xstitch-photo.js`); not sure which.
Small ones with exact places: `js/app-xstitch.js` 7531 lower-cases the first letter ("dMC", "anchor"); 7479 "An Anchor key prints no colours"; 7548 "Use it with colours that are off?" also for a read with no disagreement; `js/xstitch.js` 2024-2028 builds "1 left · on the centre row from centre".

## Fixed / not sure / still wrong (from wave L's stitcher list)
| Item | State |
|---|---|
| Robin "does not print its size" | fixed |
| Robin backstitch / knots "2 strands" | fixed |
| Robin symbols replaced by the app's | fixed (letters kept), but see item 1: the letters are not the printed shapes |
| Celebration 18 of 19 threads, names lost | fixed |
| Closing the review loses the read silently | fixed (asks, removes the empty project) |
| Pac-Man "over 2" without ≈ | fixed |
| Grid-read key list with no symbols | still wrong (Pac-Man) |
| "own" box with no word | fixed |
