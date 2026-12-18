# Wave M: xs-read (`js/xstitch-read.js`, `js/xstitch-keyread.js`, `js/xstitch-photo.js`)

Status: done for this wave (items 6, 5 in my files, 7, 2).

## Suites (baseline 2026-12-17 before any edit; final after every change; both with other workers on the machine)
| suite | baseline | final |
|---|---|---|
| xstitch-read.test | 343 / 5 (4 known reds + "detect under 400 ms" 635 ms under load) | **369 / 1** (only "detect under 400 ms", 593 ms with ten workers; the coordinator's run: 370 / 0) |
| xstitch-keyread.test | 118 / 0 | **131 / 0** |
| xstitch-photo.test | 131 / 0 | 131 / 0 (file not touched) |
| xstitch-app.test (xs-ux's, reached by my files) | – | 367 / 0; `?real=1` 16 / 0 |
Files changed: `js/xstitch-read.js`, `js/xstitch-keyread.js`, `test/xstitch-read.test.html`,
`test/xstitch-keyread.test.html`. Probes `test/_xsread-probe*.html` deleted.

## Fixed / not sure / still wrong
| item | status |
|---|---|
| 6 robin: which size is right | **settled**: two designs, 23 × 29 and 18 × 19 (51 × 56 together); printed 79 × 40 is no design on the page; symbol read's 49 is a skipped "nn" run (patch for xs-core below) |
| 5 separate designs on a page | **fixed in the engine** (`XSRead.motifs`, LIVE); on screen when xs-ux wires it |
| 5 kawaii 782 / 783 | not sure: diagnosed (glyphs agree with the key, tints do not); proposal for xs-core |
| 5 bunting's two symbols | fixed already (0 unresolved on re-check) |
| 5 drawn part-square marks, WOCS fractionals | still open (xs-core's reader, not investigated) |
| 7 confetti 8 px JPEG | **fixed** 98.88 → 99.97 % |
| 7 Pokémon br p4 | **fixed** 51 × 58 → 51 × 84 |
| 7 letter codes | **fixed** for B5200 / E-numbers in clear fonts; Arial 12 still not read (honest blanks) |
| 2 symbols under 13 px | **refused honestly** (`symbols-too-small`); better reading not attempted |

## 1. The robin (HANDOFF cross-stitch 6): counted square by square

**Verdict: neither number is "the design". The page holds two separate motifs, and the symbol read
misses 4 squares (2 columns) because of a text-extraction gap in `js/xstitch.js`.**

How it was counted (not by eye): the PDF is vector. Every stitched square is a filled 5.1 pt rectangle
(the tint), 440 of them, all on one lattice (phase 0.6 / 0.8 pt, pitch 5.1 pt, the same as the page's
white grid lines every 5.1 pt); every square also carries one glyph of the chart's symbol font. I
snapped each tint and each glyph to the lattice and grouped squares that lie within 3 squares of each
other, then checked the two groups on renders at 6,000 px (a picture per motif, counted row by row).

| what | squares (w × h) | evidence |
|---|---|---|
| Motif A: the bird house with two birds and the robin at its foot | **23 × 29** | tint lattice columns 78–100, rows 70–98; render: 29 rows from the top "K K K" row to the tray's "$" row |
| Motif B: the robin on a branch with berries | **18 × 19** | columns 50–67, rows 43–61 (the bottom berries are rows 43–45) |
| Both together, as placed on the page | **51 × 56** | 27 empty rows between them; this is what the picture reader (`XSRead.read`) gives |
| The symbol read today (`XStitch.readSymbolChart`) | 49 × 56, 436 squares | misses 4 squares: see below |
| Backstitch | reaches about one square past the crosses on some sides (the branch on the left, the tails) | the stroked lines |
| Printed: "Max stitch count 40 (h) x 79 (w)", "Design area on 14-count fabric 7.5x14.5cm (3x5¾in)" | 79 × 40 | 79 / 14 = 5.64 in = 14.3 cm and 40 / 14 = 2.86 in = 7.3 cm: the print agrees with itself, but with nothing this page shows (no motif and no arrangement of the two is 79 wide or 40 high as charted) |

**Why the symbol read is 49 wide:** pdf.js gives two neighbouring glyphs of the same symbol as one text
item: "nn" at (505.5, 399.4) and "nn" at (332.0, 277.0), the two "Q Q" squares at the tip of each robin's
tail. `readSymbolChart` keeps only one-character items (`if (t.length === 1) items.push(rec)`), so 4 tinted
squares get no symbol and the right-hand robin's tail (columns 99–100) falls outside the chart.
Proved by running the exported `XStitch.symbolChartFromPages` on the same page with those runs split
into single glyphs (font and size of the chart's own glyphs only): **51 × 56, 440 squares, glyph = tint
440 / 440**. On every other WOCS fixture the split changes nothing except kawaii: **97 × 99 → 98 × 99,
which is the size the pattern states (`join.sizeOk` false → true)**. Alphabet, animals, bunting, new
baby, teatime: identical results. Paste-ready patch in "For the owner of js/xstitch.js".

**Which is right:** the squares are right at 51 × 56 for the page as printed (with the patch), but a
maker does not stitch 51 × 56: they stitch two separate designs of 23 × 29 and 18 × 19. The printed
79 × 40 describes something not on this page (probably the magazine's made-up piece); it is not an
error the app can correct, and it must not be used to resize anything.

Proposed review sentence (xs-ux): "This page has 2 separate designs: 23 × 29 and 18 × 19 squares. The
pattern prints “Max stitch count 40 (h) x 79 (w)”, which is not the size of either design on this page;
the chart was read square by square." The numbers come from `XSRead.motifs` (below, built this wave).


## 2. Separate designs on one page (HANDOFF cross-stitch 5, the part in my files)
`XSRead.motifs(cells, w, h, opts)` (API §1, LIVE): which separate designs a read chart holds, with
their sizes and a sentence for the review. Works on picture reads and on xs-core's symbol / drawn
reads. Robin picture read: **23 × 29 and 18 × 19** (ledger row, exact to the vector count); alphabet
page 1: 9 designs (the letters in rows); new baby: 14 × 20 and 42 × 34 (the stated 42 × 44 is close
to the second: the size check could compare against each design). 10 synthetic assertions (gap,
backstitch ties, specks, overlapping boxes, empty, plain arrays, 400 × 400 in ~20 ms).

## 3. The other item-5 points (all in `js/xstitch.js`, xs-core's): what I found
- **Kawaii 782 / 783** (`unresolved` 2, `why: 'disagree'`): the chart's glyphs say exactly what the key
  says (glyph "v" → 783 in the key, glyph "n" → 782; 265 and 63 squares), but each glyph's tint is
  nearer the other row's swatch (782 ae7720 and 783 ce9124 are close golds). Proposal for xs-core:
  when a glyph matches exactly one key row's printed symbol and the tint's other candidate is a row
  whose swatch is within about 12 ΔE of it, take the glyph's row and say "the printed tints of 782 and
  783 are close; read by their symbols" instead of two placeholders. Not changed by me.
- **Floral bunting's two symbols**: re-checked on 2026-12-17, `readSymbolChart` gives 0 unresolved
  (18 palette rows; 838 and 937 have no symbol on page 1). Nothing left there; the "page 1 only (no
  rulers)" limit stays.
- **Drawn reader's "not sure" part-square marks (new home 17, gardening 28)** and **WOCS fractionals
  as half-squares (alphabet 672 part shapes left out)**: not investigated this wave (xs-core's reader;
  no time after items 6, 7 and 2). Still open.

## 4. The standing reds (HANDOFF cross-stitch 7): fixed in the reader, no assertion loosened
| red at baseline | cause | fix | now |
|---|---|---|---|
| confetti / blocks-grid-symbols / declared and detected size, 8 px JPEG: 98.88 % (needs 99 %) | at 8 px the square's colour was sampled from its middle, where the symbol is; through JPEG's half-resolution colour the ink smeared in and two close threads (truth ΔE ≈ 26, read ≈ 10) swapped 15 + 15 squares | the "band round the symbol" read (already used from 9 px) now starts at 8 px | **99.97 %** both (1 square left) |
| Pokémon br p4, nothing given: 51 × 58 for 51 × 84, and its ledger row (66.67 %) | the grid-growing step stopped at its fixed 40-square limit (first box 51 × 18, grew 40 rows) | the limit is 40 squares or twice the first box, whichever is more; every step still needs the grid to go on | **51 × 84**, ledger **100 %** |
| "detect under 400 ms", "read under 1.5 s" | wall-clock under load (10 workers) | none needed: pass alone (409–421 ms seen under load, the coordinator's quiet run is green) | – |
The assertions are byte-for-byte the wave L ones (`git diff` on the test page shows only added
groups: `waveMTests`, `waveMSymbols`, `waveMFixtures`). A shape-based and a JPEG-bleed-model fix
were tried first for confetti and dropped (no gain).

Letter codes in key pictures (item 7's "also"): **B5200** and **E-numbers** read (API §4). Before:
B5200 and E3852 rows blank in every font; now B5200 exact in Verdana 13 and Calibri 12 JPEG, blank in
Arial 14 (B too like 8: never 85200), E3852 kept as printed and said to be a Light Effects thread.
Still not read: Arial 12 with letter codes (the code column falls under the 60 % digit share; same
before). 16 new assertions.

## 5. Small symbol charts (HANDOFF cross-stitch 2): refused honestly
Measured: black-and-white symbol reads are exact from 13.7 px, but 85–91 % of squares right at
9.5–12.5 px and 25–70 % below, all returned `ok: true` before. Now under 13 px a square:
`{ ok: false, reason: 'symbols-too-small', message }` saying the size, why, and what to do (draw the
PDF page larger / photo closer); `smallSymbols: true` gives the doubtful read for a "Read it anyway"
button. Real fixtures are unaffected (Satsuma b/w pages read at 32 px). Telling small symbols apart
better was not attempted.

## 6. Every fixture before and after (baseline dump vs final dump, same widths)
Every fixture size in the read suite's tables is unchanged except the two reds fixed above: the
vector pages (Pac-Man, Portal, typechar, Pokémon tl / tr / bl / br), the image-only pages (Satsuma ×5,
Tiny Modernist, DMC 2168 / 2173), Satsuma at 1,600–4,000 px, autumn, matryoshka, robin 51 × 56, the
FQS sampler join 138 × 172, potatoes 5,721 / 5,721, every synthetic style × pitch × degradation row.
Changes: confetti 98.88 → 99.97 %, Pokémon br p4 51 × 58 → 51 × 84 (pages agreement 66.67 → 100 %),
DMC 2168 p2 unsure squares 62 → 60 (same size, same classes). Key reader ledger and every fixture row:
identical. Photo suite: identical (131 / 0).

## For the owner of `js/app-xstitch.js` (xs-ux): what to wire (all LIVE)
1. **Separate designs**: after any read (picture, symbol, drawn), `var m = XSRead.motifs(cells, w, h,
   { back })`; when `m.count >= 2` show `m.text` on the review, and for the robin the sentence in §1
   above (the printed 79 × 40 is not the size of either design). Optional: "Stitch one design" per
   `m.motifs[i]` (crop the chart to `x, y, w, h`).
2. **`symbols-too-small`**: in the failure help (`js/app-xstitch.js` ~9324, the `r.reason` chain) add
   `: r.reason === 'symbols-too-small' ? 'The symbols are too small to tell apart. Draw the page larger, or take the photo closer.'`
   and a secondary button "Read it anyway (check every symbol against the paper)" that re-reads with
   `smallSymbols: true` and demotes "Use this chart".
3. **E-numbers**: a key entry with `code: null` and `read.prefix === 'E'` shows `read.text` as the code
   and "colour not known (Light Effects)"; B5200 needs nothing (`code: 'B5200'`).

### For the owner of `js/xstitch.js` (xs-core): the paste-ready `readSymbolChart` patch
Proved by running `XStitch.symbolChartFromPages` on items extracted this way (probe, every WOCS
fixture): robin 49 × 56 / 436 squares → **51 × 56 / 440, glyph = tint 440 / 440**; kawaii joined
97 × 99 → **98 × 99 = the stated size** (`join.sizeOk` false → true), 2 more squares, agreement
unchanged; alphabet, animals, floral bunting, new baby, teatime clock: identical results.

1. In `readSymbolChart`, the `tc.items` loop, replace
   `if (t.length === 1) items.push(rec);` with:
```js
                if (t.length === 1) items.push(rec);
                else if (!/\s/.test(t) && t.length <= 12 && num(it.width, 0) > 0 && t === it.str) {
                  /* wave M: pdf.js gives neighbouring glyphs of one symbol as one item ("nn"):
                     split it; symbolChartFromPage keeps a run only in the chart glyphs' font and size */
                  var cw = num(it.width, 0) / t.length;
                  for (var rk = 0; rk < t.length; rk++) items.push({ s: t.charAt(rk), x: rec.x + rk * cw, y: rec.y, w: cw, size: size, font: font, run: true });
                }
```
2. In `symbolChartFromPage`, the size vote skips runs, and runs are kept only in a font the chart's own
   single glyphs use (at least 12 of them at that size); replace the first lines after `var i, j;`:
```js
    var sizes = [];
    for (i = 0; i < items.length; i++) if (items[i].s && items[i].s.length === 1 && !items[i].run) sizes.push(items[i].size);
    var sm = modeOf(sizes, 0.1);
    if (!(sm.value > 0) || sm.votes < 12) return null;
    var gS = sm.value;
    var chartFonts = {}, fontN = {};
    for (i = 0; i < items.length; i++) {
      if (items[i].run || Math.abs(items[i].size - gS) > gS * 0.08) continue;
      fontN[items[i].font] = (fontN[items[i].font] || 0) + 1;
      if (fontN[items[i].font] >= 12) chartFonts[items[i].font] = true;
    }
    items = items.filter(function (it2) { return !it2.run || (chartFonts[it2.font] && Math.abs(it2.size - gS) <= gS * 0.08); });
```
   (the rest of the function is unchanged; `items` must be a local `var`, which it is.)
3. Assert on the robin fixture: 51 × 56, 440 squares, `verify.agree === verify.cells`; on kawaii joined
   98 × 99 with `join.sizeOk === true`. My `test/xstitch-read.test.html` robin row then reports
   "21 x 29" → "23 x 29" for the symbol read (it asserts the 18 × 19 design and the 29 rows now, and
   notes the width).

## 7. Stitcher finding: Kawaii phantom key rows and the lost "Backstitch in two strands" (xs-core's, `js/xstitch.js`)
Not `js/xstitch-keyread.js`: Kawaii is a vector PDF, and its key comes from `XStitch.parseKey(res.text)`
(`js/app-xstitch.js` `handlePdfText`, ~6487). Run on `PdfText.extract` of `tmp-pdf/xs-wocs-kawaii.pdf`
(probe, since deleted), `parseKey` returns exactly the stitcher's rows:
- `{ code: '6666', strands: 6, stitchCount: 6, symbol: '' }` (first entry): from the chart's own text
  lines, e.g. line 157 `"<< 6666 6666 } 898 360 2006 brown"`: the chart glyphs "6" (3846's symbol,
  drawn in the symbol font) share a text line with the key row and are read as a code, a strand count and
  a count.
- `{ code: '666', alt: Anchor 66, symbol: '' }`: chart glyph runs "666 66" (lines 14, 132) read as code
  666 with "66" as the Anchor column.
- `{ code: '333', kind: 'back' }` (last entry): a stray chart line "333" (3 = 762's symbol; lines 108,
  212) after the backstitch heading.
- Backstitch: the text has "Backstitch in one strand" (line 165) and "Backstitch in two strands" (line
  177), but every `kind: 'back'` entry gets `strands: null` (the screen then says 1 strand), and DMC 310
  appears once as backstitch: the two-strand 310 row is merged into the one-strand 310 (same code).

Paste-ready fix for xs-core (in `parseKey` / `parseKeyRow`):
1. Drop a key row whose code token comes from a run of one repeated glyph: a token that is all one digit
   repeated (`/^(\d)\1+$/`: 66, 666, 6666, 333) is a code only when the DMC table knows it **and** the row
   has a symbol or a name; never take the strands or count from tokens of the same repeated digit. (DMC 666
   and 333 are real threads, so require the row's other columns to agree: a name, or the Anchor /
   Madeira columns, not another run of the same digit.)
2. Ignore text lines that are mostly glyph runs (more than half the tokens are runs of one character),
   which is what the chart rows that share the page look like.
3. Track the strand heading per section: "Backstitch in one strand" sets `strands: 1`, "Backstitch in two
   strands" sets `strands: 2` for the rows under it, and key the backstitch rows by `code + strands` so
   310 in one strand and 310 in two strands stay two rows.
Assert on Kawaii: 25 cross rows + 9 backstitch rows (one strand: 310, 601, 780, 995, 3846; two strands:
310, 349, 702, 746), no
6666 / 666 / 333.

## 8. Stitcher finding: Celebration Sampler border, every other row empty (mine, `js/xstitch-read.js`): cause found in part, NOT fixed
- Not the join and not a wave-M change: page 2 read **alone** (`XSRead.read`, 2,000 px, nothing given:
  71 × 88, `symbols-colour`, pitch 20.49 px) already has rows 1, 3, 5, 7 ... (0-based; the stitcher's
  2, 4, 6, 8) empty in columns 0–14, and `readTiles` copies them unchanged. The pre-wave-M reader
  (`git show HEAD:js/xstitch-read.js`) gives exactly the same grid.
- The lattice is right (drawn over the page: lines on the printed grid). The missing squares are all
  the red "#" (class `f65053`); the green / blue / yellow symbols in the same odd rows read fine, and
  the red "#" squares of the even rows read fine.
- The reader is *confident* they are blank: `cellConf` 179 / 194 / 179 for row 1 columns 6–8 (the
  printed "# # #"), so they are not among `lowCells` and nothing on screen flags them. That is the part
  that must change first ("blank squares printed as stitches must at least be flagged").
- Next step (not done, the usage stop): dump the per-square sample for row 1 vs row 2 red "#" in the
  `symbols-colour` sampler (`sampleCells`), to see why an odd-row "#" is taken as fabric; and, whatever
  the cause, mark a blank square whose picture holds as much saturated ink as its stitched neighbours as
  low-confidence (`cellConf < 90`, so it lands in `lowCells` and the review's "check these squares").
- No assertion added yet; the read suite's sampler ledger (138 × 172) is unaffected.

## 9. Robin page-pictures review: the key table no longer counted as designs (fixed, `designArea`)
- Cause: "Read page 1 as it is" draws the page about 2,000 px wide. There the key table printed over the
  grid comes into the grid read. `designArea` already drops pieces the grid is not drawn round, and it
  dropped most key swatches, but two swatches whose table borders fall on grid lines looked lined and
  stayed. Those two pulled the design's left edge over the whole key (cut l = 9 instead of 50), so the read
  was 92 × 81 and `motifs` gave 4 designs (25 × 36, 25 × 21, 23 × 29, 18 × 19).
- Fix: a small piece (≤ 12 squares, ≤ 4 wide) is left out only when **both** say it is a key. Position:
  it lines up with 4 or more swatches already dropped (same left edge, same width, within 16 rows), and
  those are at least 4 different colours, so a column of dots or a border does not count. Text: at least 2
  unstitched squares beside it hold ink (the code and skein numbers). If any check fails, the piece stays.
  Debug: `stats.debug.design.keySwatches`.
- Result: at 2,000 px it reads **51 × 56, 402 squares, 2 designs, 23 × 29 and 18 × 19**, the same as at 1,600 px.
  New assertions in `test/xstitch-read.test.html` (ledger row + 2 asserts): exactly "23 x 29, 18 x 19".
- Every fixture compared: all 57 `tmp-pdf/xs-*.pdf`, pages 1–3, 2,000 px, nothing given (131 reads).
  I compared size, stitched squares and motifs for the reader before this fix and after it. Only the robin
  changed. The rule fires nowhere else (a first draft also fired on Pac-Man's dots without changing the
  result; the 4-colours condition stopped that). Celebration p2's square count varies between runs of the
  **old** reader as well (3,531 / 3,533 / 3,536). That variation is not from this change.
- Suites after the fix: read 372 / 1 (only "detect under 400 ms", 546 ms with the machine loaded),
  keyread 131 / 0, photo 131 / 0, xstitch-app 405 / 0.
- On-screen sentences: with 2 designs the review now says "This chart has 2 separate designs: 23 × 29 and
  18 × 19 squares." and the printed-size note still holds. One wording for xs-ux (`designsChoice`,
  `js/app-xstitch.js`): the first choice is always "Both, as they sit on the page". On a page of 3 or more
  designs (the alphabet page: 9) it should read "All N, as they sit on the page".

## Round 3
### Celebration Sampler border: fixed at the cause (`js/xstitch-read.js`, `readColour` ink mode)
- **Cause** (§8 left it open): the red "#" border squares are read with the sampling dots of the
  Fat Quarter Shop look (coloured ink on white paper). Each square takes its main colour from the
  sampled pixels (paper) and its thread colour from the rest (ink). The pitch is 20.49 px, and in
  every other row the dots fall more often on the "#" strokes than on the white paper between them.
  So the main colour came out red and the "ink" came out as the page's white. Ink mode then took
  the ink as the thread, the square became white, and white is the fabric. Row 1 of page 2, columns
  6–8: main colour L 54 (red) and ink L 100 (white). Row 2: main colour L 100 and ink L 54 (red).
- **Fix:** in ink mode, when a square's "ink" is the page's own white (within 6 in L and in colour)
  and its main colour is a clear colour (chroma > 18, L < 90), the main colour is the thread. It
  is the same rule for every chart in that look, with nothing special for the sampler. Page 2 alone:
  3,531 → 3,716 stitched squares. The joined chart's top-left now matches the paper row for row.
  Because the squares are read, nothing needs flagging and no review line was added.
- **New assertions** in `test/xstitch-read.test.html`, on the joined sampler (size given):
  - the odd rows' red "#" squares (row 1 columns 6–8, row 3 column 4, row 5 columns 2, 3, 5, row 7
    columns 8 and 12) are the border's red;
  - the paper between them (6 squares) stays empty.
- **All 131 reads compared** (57 `xs-*.pdf` files, pages 1–3, 2,000 px, nothing given; reader
  before vs after this one change). Size and motifs boxes are unchanged on all 131. Stitched squares
  moved on these:
  | read | before → after | why |
  |---|---|---|
  | Celebration p2 | 3,531 → 3,716 | the fix (the border rows) |
  | Celebration p3 | 3,227 → 3,727 | the same: its symbols also fell into the white-ink case |
  | Priscilla cross1 p2 | 4,170 → 4,332 | not a chart: the book's title lettering ("PRIS…"), already read as "squares" before; thick letter strokes now count where the dots hit them |
  | DMC 2173 p2 | 381 → 432 | not a chart: a 424 × 8 strip of title text (serif "H", "E"), same as above |
  | DMC 2168 p3 | 633 → 634 | the same kind of text strip (418 × 6) |
  | Gathered backstitch alphabets p1 | 1,586 → 1,598 | 12 squares crossed by a thick red backstitch line. On this page the reader already counts backstitch-crossed squares as stitches when the paper is their main colour; now it does the same when the line covers more of the dots. It is consistent, but it is not a correct reading of backstitch (unchanged problem) |
  | DMC point de marque p3 | 5,205 → 5,209 | 4 solid brown squares of the scanned chart (checked on the picture: (6, 90), (6, 91) are filled) now read: right |
  | Haunted Halloween p2 | 9 → 8 classes, same squares | `symbols-bw` does not reach this code: the run-to-run variation seen before (Celebration p2 also varied 3,531 / 3,533 / 3,536 with the old reader) |
- Suites, one at a time: xstitch-read **375 / 0** (the speed test passed this time), xstitch-keyread
  **131 / 0**, xstitch-app **410 / 0**, xstitch.fixtures **816 / 0 / 9 skipped**. The read suite's
  ledger is unchanged apart from the two new rows. No assertion loosened.

### A. Teatime key name bleed: xs-core's (`js/xstitch.js`), not fixed by me (xs-core is in that file)
- The bad name comes from `X.readKeyFromPdf` (the layout key, which `betterKey` prefers). The text
  key (`parseKey` of the extracted text) does not have it. `keyTextFromItems` builds a row from the
  text items on one line. On page 2 the row "j 209 97 803 light lilac" ends at x 420.3 ("light lilac"
  at 388.7, width 31.6, size 9). The page's sentence "teacups individually for" starts at x 456.0
  (size 8.7, y 695.4 vs the row's 696.4). The gap is 35.7 pt and the split threshold is
  `max(25, prev.size * 4)` = 36, so it is glued on by 0.3 pt.
- Paste-ready fix (in `keyTextFromItems`, the wide-gap split): also split when the gap is more than
  `prev.size * 2` **and** the next item is not the row's numbers (`!/^\d/`) **and** its font or size
  differs (`Math.abs(pt.size - prev.size) > prev.size * 0.02 || pt.font !== prev.font`). A row's
  name never changes font halfway through, and a sentence from another column of the page does.
  Then list every fixture key row whose name changes (before / after), as you asked. I can't do
  that without editing `js/xstitch.js`.
### B. `.xs-symbols-differ` covered (`test/xstitch-app.test.html`)
Three assertions: present (with "not the ones on your paper") after `reader === 'symbols'`,
absent after a grid read (the `exact` case of the grid check loop) and after a drawn read (group 38). App suite 410 / 0.
