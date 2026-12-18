# Wave M: xs-ux (cross-stitch screens)

Status: DONE (items 1-4), 2026-12-17. Kept current. Owner of `js/app-xstitch*.js`,
`css/xstitch*.css`, `test/xstitch-app.test.html`, `test/xstitch-extras.test.html`,
`test/xstitch.gallery.html`. Nothing committed.

## Suites
Baseline = wave L's end (committed): xstitch-app 367 / 0, xstitch-extras 121 / 0.

## 1. Contrast (HANDOFF cross-stitch 3): measured on the real pixels, now 4.5:1 or more
How measured: `test/xstitch.gallery.html?card=<card>&theme=<t>&measure=bg` (new) lists every visible
text with its colour (opacity folded in) and box, and makes that text transparent; a headless picture
of that state is the real background (stitched picture, chart, panels). A pixel sampler in my temp
folder composites the text colour over every background pixel in the box: p10 = the ratio 90 % of
the box beats (the glow round the text not counted). 375 x 812, all six themes.

| text | before (Spring) | after: Spring / Night / Harvest / Fury / Throne / Pixel Wyrm |
|---|---|---|
| "STITCHES" on the stitched picture, 11-12 px | **1.69** | 4.53 / 4.54 / 4.53 / 10.15 / 7.54 / 5.90 |
| "tap" under it, 11-12 px | **1.62** | 4.53 / 4.54 / 4.53 / 10.15 / 7.54 / 5.90 |
| the count "193" (large, needs 3:1) | **1.90** | glyphs on the pill: 4.53 / 4.54 / 4.53 / 10.15 / 7.54 / 5.90 (the measured line box is taller than the pill, so the sampler's p10 still reads 1.8-2.6 at its top and bottom edge: looked at, the digits sit wholly on the pill) |
| Stitch mode header: title, "DMC 702", "/ 553", "29 left in block 2,6", "ALL" | **3.15-3.42** (Night the same) | 4.53 / 4.54 / 4.53 / 10.15 / 7.54 / 5.90 |
| chart position label "12 left · 11 down from centre" | **4.06** | 5.03 / 6.95 / 5.73 / 7.14 / 7.12 / 6.30 |

What changed (`css/xstitch.css`, "wave M (xs-ux): contrast"): the big button's caption, count and
"tap" sit on a solid pill of the theme's own button colour (primary-text on primary, so the ratio is
the theme's button ratio whatever the picture shows); Stitch mode's header and readout panels are
solid (the shell's are the button colour at 82 % over the pale chart) and the caption / "/ 553" lose
their 0.95 / 0.92 fade; the chart's position label is no longer faded to 0.94. Asserted in
`xstitch-app.test` group 34 (computed colours in all six themes). Looked at: Spring 375 x 812, Pixel
Wyrm 320 x 568 (main and Stitch mode), Night 320 x 568.

Note: Spring, Night and Harvest buttons are 4.53-4.56:1, just over the line. Any theme change to
`--primary` must keep white text at 4.5:1 there (shell-ux owns `css/themes.css`).

## For the owner of css/app.css (counter / shell)
- `.work-under-hud .work-head / .work-stack / .work-foot` use `color-mix(in srgb, var(--primary) 82%,
  transparent)` over the craft's surface: white text there measured 3.15-3.42:1 in Spring and Night over
  a pale cross-stitch chart. I made it solid for cross-stitch only; any other craft that turns on
  `surfaceUnderHud` will meet the same.

## 2. Separate designs on one page (the robin): DONE
- **Symbol / grid / drawn review** (`runGridBeta`): `XSRead.motifs` (+ `XStitch.designsFromMotifs`) →
  "This chart has 2 separate designs: 23 × 29 and 18 × 19 squares." (the motifs' own sizes), then "The
  pattern prints “Max stitch count 40 (h) x 79 (w)”, which is not the size of any design on this page; the
  chart was read square by square, and nothing is resized to the printed number." (the printed line from
  `key.printedSize`), then "What to keep": **Both, as they sit on the page** (default) / Only Design 1 ·
  23 × 29 squares ("The one at the top right of the page") / Only Design 2 · 18 × 19 squares ("The one at
  the bottom left of the page; kept as 19 × 19 so its backstitch comes too"). Grown boxes appear only there.
- **Keep one** → `XStitch.cropDesign` (page regions follow the design; the toast names it). Walked: robin
  keep Design 1 → a 23 × 29 project with 15 colours. **Keep both** → `data.designs`; the project screen
  lists "Design 1 · 23 × 29 squares · 10 of 439 stitches · 2%" / "Design 2 · 19 × 19 squares · 0 of 134
  …" under the bar (`X.designStats`, worked out 250 ms after a tap). `data.design.printed` is saved (xs-core §2e).
- **Page-pictures review**: the block is there too, and replaces "The size 51 × 56 may be wrong … type
  another size" when ≥ 2 designs are found (that pointed the stitcher at 79 × 40). On the way there the
  sheet asked "The grid on page 1 looks like 92 × 81 squares, but the PDF says 79 × 40" with **"Read page 1
  as 79 × 40 anyway" first**: now "as it is, and check the size there" comes first and the other reads
  "Read page 1 as the printed 79 × 40 instead".
- Asserted: `xstitch-app` group 35 (16 assertions: sentence with motif sizes, printed-size sentence only when
  it fits no design, three choices with both as default, where each sits, grown size only on the choice,
  crop size / colours / backstitch, both → `designs`, regions, the project screen's list).

## 3. What the engines published: DONE
- `symbols-too-small` (xs-read §2): the picture review says the reader's why ("about 9 pixels across …"),
  "Nothing was read, so nothing was changed. A bigger or sharper picture of the chart reads it properly.", and
  a ghost **"Read it anyway (check every symbol against the paper)"** (never primary) that reads again with
  `smallSymbols: true`; that read is marked "Read from small symbols: about 1 square in 10 may be the wrong
  symbol. Check every symbol against the paper …" and "Use this chart" is not the main button.
- Light Effects (xs-read §4): a key-picture row with `code: null`, `read.prefix 'E'` reads "DMC E3852 ·
  colour not known (Light Effects)", "kept as printed; the swatch stays hatched", asks for no other code, and
  is kept (brand DMC, code E3852, name Light Effects, no colour) instead of being left out as blank.
- xs-core §2e (printed line) wired; §3 (backstitch by dashes) is still in progress at xs-core.
- Asserted: group 36 (8: the Light Effects row through the real key sheet with a stubbed reader; the
  small-symbols refusal, the button, the second read's `smallSymbols: true`, the mark and the demoted Use,
  through the real read sheet with the potatoes picture).

## 4. Three walks, import → first ten stitches (gallery `walk&step=usegrid|usesym|import&taps=10`)
| chart | path | screen after 10 taps | hesitation → what I did |
|---|---|---|---|
| Pac-Man PDF (Night 375 × 812) | review → Read the grid → Use it | STITCHES 10 · "block 1,1 · 90 left here · 10 / 56,985" | none on the way |
| robin PDF (Spring 375 × 812) | review → Read from its symbols → designs → Use it (both) | STITCHES 10 · "block 4,1 · 1 left here · 10 / 40", both designs' progress | the 79 × 40 offers (above, fixed); the "symbol font" note covers the colour bar for ~5 s (left) |
| Ursa piggies .oxs (Pixel Wyrm 320 × 568) | drop → Import | **before:** BACKSTITCH 10, "10 of 42 backstitch" (the first key row, DMC 943, is backstitch only) · **after:** STITCHES 10 on DMC 322 | a fresh chart now starts on the first colour with crosses (`startOnCrosses`, every import path; group 37) |
Also fixed from the walks: "Drawing the 1 page now" → "Drawing the page now".

## 5. The stitcher's small items (docs/wave-m/testers/stitcher.md): DONE, group 38
1. "not clearly one key colour: 3 × dMC 783; 2 × anchor 0925" → a thread keeps its capital ("DMC 783",
   "Anchor 0925"); only "an unknown colour" is lower-cased mid-sentence.
2. Drawn-symbol read said "An Anchor key prints no colours" on Tea time, whose key prints a colour column the app
   uses → the sentence follows the key: "The swatches use the colours this key prints" / "N threads with none
   stay “colour not known”" / "This key prints no colours …"; "no stitch counts" only when true.
3. The robin (440 of 440 squares agree) was asked "Use it with colours that are off?" because its printed 79 × 40
   is not the read size. On a page of separate designs that is no reason to confirm; any confirm now names the
   real reason ("colours that are off" / "squares where symbol and colour disagree" / "a size the pattern does
   not print").
4. The keep choice says what it keeps and changes with the choice: "Keeps the whole page: N stitches in N
   colours, 51 × 56 squares." → "Keeps Design 2: N stitches in N colours, 19 × 19 squares."
5. A project that kept one design is named for it: "Xs wocs robin · Design 2" (once; all three read paths).
6. "1 left · on the centre row from centre" (xs-core's `positionLabel`) is reworded on my side, on the chart
   label and in the spoken position: "1 left from centre, on the centre row".
Also xs-core §3 (backstitch told apart by dashes): a read row's `backNote` is carried onto the palette and shown
under its key row. Nothing in xs-core's API asks yet for a sentence about the app's symbols differing from the
paper's (not published when I read it).

## Suites
| suite | baseline (wave L end) | now |
|---|---|---|
| xstitch-app | 367 / 0 | **407 / 0** (groups 34-38: 40 new assertions) |
| xstitch-extras | 121 / 0 | 121 / 0 |

## Fixed / not sure / still wrong
| item | state |
|---|---|
| "STITCHES", "tap" on the stitched picture; Stitch mode header text; position label | fixed: 4.53:1 or more, every theme (measured on pixels) |
| robin shown as 2 designs with own sizes, keep one or both, printed 79 × 40 said and never used | fixed (symbol review and page-pictures review) |
| page-pictures pre-read offered the printed 79 × 40 first | fixed (as-found first) |
| symbols too small: refusal + read anyway, never primary | fixed |
| Light Effects key codes | fixed |
| piggies opened on a backstitch-only colour | fixed |
| robin page pictures read "as it is": the grid read covers the page's key table, so it says **4 separate designs (25 × 36, 25 × 21, 23 × 29, 18 × 19)**; the stitcher can keep one, but the sentence is wrong | still wrong (xs-read: the as-found read takes in the key table printed inside the grid) |
| the count "193" on its pill: glyphs on the pill 4.53+, the sampler's line box edges read ~2:1 | not sure (by eye fine) |
| Pixel Wyrm 320 × 568: the big button is ~130 px tall and the pill covers half the stitched picture | not sure (readable; the picture is small) |
| robin: symbol-font note toast covers the colour bar for ~5 s after import | still wrong (small) |

## Asks
- css/app.css owner: see above (`surfaceUnderHud` panels at 82 %).
- shell-ux: Spring / Night / Harvest `--primary` give white text 4.53-4.56:1; keep ≥ 4.5 on any change.
- xs-read: the robin's page-pictures "as it is" read includes the key table (4 designs); a key region could be
  left out of the motifs, or the read box stop at the key.

## Round 4: backstitch from a PDF reaches the saved project

xs-core found this through the real sheet (docs/wave-m/xs-core.md, Round 5 §3). I checked both causes before changing anything, and both were real.

### What changed (js/app-xstitch.js)
- `ornamentsOf`:
  - (a) It now uses the reader's own matched lines when `res.source` is `'symbol-pdf'` or `'drawn-pdf'`, even when `graphics` is present. Before, it re-matched them by ink alone, and rows that share one ink gave nothing.
  - (b) Each step and knot carries its row as `i`, the field `X.normalize` keeps. An older `p` is read as the row too. A step with no row stays -1 ("colour not known"), never a white row.
  - A grid read (graphics with no symbol source) still goes through `X.ornamentsFromGraphics`, as before.
- Dashed and dotted rows are now drawn dashed or dotted. `backStyleOf(entry)` takes the style from the row's `backNote` ("Backstitch drawn dashed in the key, …"), which survives normalize. The chart renderer then sets `setLineDash` for that row's steps. There is only one renderer: the screen, the chart sheet and stitch mode all use it.
- A backstitch row's own strands come first in `applyPdf`. Kawaii prints 310 in one strand and in two; before this, both rows were saved with the key's first "1".
- Not touched: page pictures (`applyRead`) and .oxs (`applyOxs`) never go through `ornamentsOf`. A project saved before this change has `i` and loads the same (asserted).

### Proved through the real sheet
Run: `xstitch-app.test.html?realback=1` (Add your chart → symbol / drawn reader → Use it → the saved project). 26 pass, 0 fail.

| PDF | read | saved | by thread |
| --- | --- | --- | --- |
| Anchor tea time (drawn) | 857 steps | 857 (was 0) | 0400 712, 0001 52 (dashed), 0008 93 (dotted) |
| Anchor gardening (drawn) | 582 | 582 (was 0) | 0400 547, 0266 35 |
| WOCS kawaii (symbol) | 442 | 442, all coloured (were all "colour not known") | 310 345, 995 48, 601 24, 746 10, 780 7, 349 4, 702 4; back rows 310/1 601/1 780/1 995/1 3846/1 310/2 349/2 702/2 746/2, as the key prints |
| WOCS robin (symbol) | 128 steps, 3 knots | 128 + 3 | all 3799, none Blanc; the knots are 3799 |

The default run also gained group 39, a synthetic shared-ink read with graphics, which asserts:
- the read's own rows are kept, including the dashed row;
- `i`, never `p`;
- the grid read is unchanged;
- after "Use it", every step and knot keeps its row;
- an unmatched step stays -1;
- the dashed row is drawn dashed and a solid row is solid;
- a project saved before this change loads the same.

Group 32's old assertion pinned `p` (the bug); it now checks `i`.

### Screenshot
The gallery's `card=walk&step=usesym&then=chart&at=dashed&layer=back&zoom=4` shows tea time at 375 × 812 in Stardrop Night. The lemon's white 0001 lines are drawn dashed and the grey 0400 outline is solid. The title reports `dashed:0001=dashed/52,0008=dotted/93`.

### Not sure / still wrong
- A white (0001) line still to stitch is drawn at 38 % over the ground, so on an empty square of the light canvas it is nearly invisible. It shows on the lemon's yellow, and it shows in full once marked done. Not changed this round.
- `XA.centerOn` moves the crosshair but not the chart sheet's own view. The gallery walk nudges it with an arrow key.

### Suites (one at a time)
xstitch-app.test 422 / 0 · xstitch.test 1259 / 0 · xstitch.fixtures 817 / 0 / 9 skipped · xstitch-app.test?realback=1 26 / 0 · ?real=1 robin 5 / 0. No test/_* of mine (test/_ke-probe.html is another worker's).

## Round 5: backstitch plainly visible in the Back layer

### What changed (js/app-xstitch.js)
- **The chart sheet's Back layer** (`backFocus`, new `drawBackFocus`):
  - Every line still to stitch is drawn at full strength, inside a casing. The casing is black or white, whichever stands out more from the thread (`backCasing`).
  - A mid-tone thread (relative luminance between 0.067 and 0.4) also gets a thin halo in the other colour.
  - Why this works: every square is at least 4.6:1 from black or from white. Outside that luminance band the thread itself is already 3:1 from any square its casing doesn't cover, so dark threads (310, 3799, 0400) and light ones (white, lemon) need no halo and stay clean.
  - The halo, casing and core are drawn in three passes, so a line's halo never cuts into its neighbour's core.
  - A line with no key row is drawn mid grey in its casing, never white.
- **Stitched lines are thin** (about 2 px at 34 px a square, against 4–5 px for the cored line), with a 1 px casing. They are told apart by width, not by colour alone.
- **Dashed rows use butt-capped dashes, and dotted rows use round dots.** The gaps are sized from the halo, so the casing never fills them.
- **The Crosses layer is unchanged** (quiet, 38 % towards the fabric). Switching layer redraws.
- **`XStitchApp.centerOn` now moves the open chart sheet's view too.** A module-level `sheetChart` is set when the sheet is built and cleared when it closes.

### Measured (xstitch-app.test group 40, on the canvas pixels)
- **Setup:** a project with three kinds of cross plus empty fabric (white B5200 crosses, black 310 crosses, grey 414 crosses, empty squares). Backstitch rows: white (dashed), black, lemon (dotted), grey 414 (with halo), and dark grey 474747 (the darkest that skips the halo). Each runs diagonally across every kind of square.
- **Method:** render the sheet's canvas with and without the lines, then take the strongest contrast of the line against the same pixel without it, across the line's profile (inside the casing; along the whole square for dashed and dotted rows).
- **Coverage:** all six themes on White fabric, plus Stardrop Night on Black fabric.
- **Worst: 3.81** (dark grey 474747 over a 310 cross, Pelican Town Spring). Every thread is also 3:1 or more against its own casing.
- **Width:** still to stitch 6 px against stitched 3 px.
- **Dashes:** the dashed row shows 10 gaps over 7 squares and the dotted row 11.
- **Crosses layer:** thinner and fainter than the Back layer (310: 3.5 px and 2.7:1 there, against 6 px and 20:1 in Back).
- **`centerOn`:** moves the sheet's view from square 1, 1 to 6, 5.

### Shots (375 × 812)
- Tea time, the lemon, Back layer: `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-lemon-spring.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-lemon-night.png`
- Tea time, white dashes on empty fabric (gallery `&empty=1`): `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-empty-spring.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-empty-night.png`
- Tea time, Pixel Wyrm: `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-empty-pixel.png`
- Robin, Back layer: `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\robin-spring.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\robin-night.png`
- Tea time, Crosses layer, for comparison: `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots8\tea-crosses-spring.png`

The gallery walk gained `&then=chart&layer=back&at=dashed|back&nth=N&empty=1&zoom=N`.

### Not sure
- The cased white dashes read as pairs of black dashes with white between them. They are clearly dashed, but heavier than the paper's look.
- Stitch mode (`sm.chart`) and the screen's chart keep the quiet drawing even when the big button is counting backstitch. The brief named the Back layer of the chart sheet, so I left them alone.

### Suites (one at a time)
xstitch-app.test 428 / 0 · xstitch.test 1259 / 0. No test/_* of mine; test/_coord-bom.html and test/_ke-probe.html (if still present) are not mine.

## Round 6: the main screen and Stitch mode while backstitch is counted

### What changed (js/app-xstitch.js)
- **Same drawing as the Back layer.** `backCounting()` is true when the big button counts backstitch of the current colour (`view.tapLayer === 'back'`). In that case the main screen's chart and Stitch mode's chart (`backFocus: backCounting`) use the Back layer drawing: full strength, black or white casing, halo for mid tones, stitched lines thin.
  - They redraw when the button moves to or from backstitch, or changes colour while on it.
  - While crosses are counted, they stay quiet as before.
- **The counted step stands out by shape, not colour.** `countedBackStep()` is the step the next tap marks. It is drawn last at 1.6 × the line, keeps its dash pattern, and has a black-and-white ring at each end (`backCountWidths`).
- **Small charts.** On a small chart (the main screen draws tea time at about 6 px a square), backstitch being counted is now drawn from 3 px a square up (before: nothing under 8 px). The line widths scale down there.

### Measured (xstitch-app.test group 41, canvas pixels with and without the lines)
- **Setup:** empty fabric, white, black and grey crosses, under 310, Blanc, 414 and 474747 lines.
  - The main screen was measured in all six themes at 30 px a square, plus Stardrop Night at 8 px.
  - Stitch mode was measured in Pelican Town Spring and Stardrop Night.
- **Worst: 3.81** (474747 over a 310 cross).
- **The counted step:**
  - Its profile is 14.5–21 px against 4.25 px for a plain step.
  - Its ring is 11–15:1 against what is beneath, where a plain step has none (1.0).
- **Counting crosses:** the same 310 line is 2.7:1 with no ring, against 20:1 while backstitch is counted.

### Shots (375 × 812, tea time, the big button on Anchor 0001, the white dashed row)
- `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots9\screen-spring.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots9\screen-night.png` (main screen)
- `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots9\stitch-spring.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots9\stitch-night.png` (Stitch mode, 28 px a square, the counted step ringed at the lemon)

The gallery walk gained `&count=CODE&then=stitch&z=N`.

### Seen, not mine to change this round
- Stitch mode's header counts crosses for a backstitch-only colour: "0 / 0 none of this colour in this block".
- The main screen's colour bar says "0 left · 0 of 52 backstitch". The "0 left" is the crosses.

### Suites (one at a time)
xstitch-app.test 432 / 0 · xstitch.test 1259 / 0. No test/_* left.

## Round 7: the colour bar and Stitch mode header count what is being counted

### What changed (js/app-xstitch.js)
- **The colour bar line** (`colourBarWords`):
  - While crosses are counted, it reads as before ("4 sts · 4 left · 0 of 2 backstitch").
  - Once a colour has no crosses left to count (or never had any), it leads with what is left of the thing being counted: "52 backstitch lines left · 0 of 52 done", "2 knots left · 0 of 2 done".
  - Crosses are named only when the colour has crosses ("crosses done").
  - The kind label ("backstitch", "French knot") is dropped when it would repeat a word already said.
- **The Stitch mode header** (`stitchModeReadout`) counts the same layer: done / total lines (or knots, or part stitches) of this colour.
  - The block line counts those still to do in the 10 × 10 block: "22 backstitch lines left in block 5,4".
  - "none of this colour in this block" appears only when none of them is left there.
  - The spoken label and sentence name them too ("1 of 3 backstitch lines").

### Assertions (xstitch-app.test group 42)
- A backstitch-only colour reads exactly "2 backstitch lines left · 1 of 3 done".
- Stitch mode:
  - reads 1 / 3 and "1 backstitch line left in block …";
  - reads "none of this colour in this block" when that block has none left, and finds the next block's line.
- A colour with crosses and backstitch:
  - "4 sts · 4 left · 0 of 2 backstitch";
  - after its crosses are marked, "2 backstitch lines left · 0 of 2 done · crosses done", with the header at 0 / 2.
- Knots: "2 knots left · 0 of 2 done", and the header 0 / 2 with "2 knots left in block …".
- No word appears twice.
- At 320 px the bar line and the header fit without being cut.

Shots (320 × 568, Pixel Wyrm, the widest face): `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots10\bar-320-pixel.png` and `C:\Users\mitch\AppData\Local\Temp\claude\87499363bdc10925\16c91baf-8ddb-471a-a6c9-346b2e605238\scratchpad\xsux\shots10\stitch-320-pixel.png`. They wrap between words and nothing is cut.

### Suites (one at a time)
xstitch-app.test 444 / 0 · xstitch.test 1259 / 0. No test/_* left, nothing left running.
