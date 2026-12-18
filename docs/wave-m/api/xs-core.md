# API: xs-core, wave M (`window.XStitch`, `js/xstitch.js`)

Everything in `docs/wave-l/api/xs-core.md` still holds. Fields are added, never renamed; a project
saved before wave M normalises byte for byte as before (asserted). Status per item: **LIVE** = in
`js/xstitch.js` now with assertions; **PLANNED** = the shape is fixed, the code is coming.

## 1. LIVE: `readSymbolChart` reads glyph runs ("nn")
No call change. pdf.js can give two neighbouring squares of one symbol as one text item ("nn");
they were dropped, now each is a square (only when the run is set in a font the chart's own single
glyphs use, at their size and width: key words and numbers are never split). New export
`XStitch.glyphRunPieces(items, runs)` (pure, for tests).
Measured: robin **51 × 56, 440 squares** (was 49 × 56, 436; glyph = tint 440 / 440; backstitch
126 → 128 steps, the robin's tail now inside the chart); kawaii **98 × 99 = the stated size**
(`join.sizeOk` true; 3,978 squares, was 97 × 99, 3,976). Teatime, animals, new baby, floral
bunting, alphabet: identical size and squares.

## 2. LIVE: separate designs on one page (keep one, or both)

Shape agreed with `XSRead.motifs` (`docs/wave-m/api/xs-read.md` §1): a design is a box in chart
squares `{ x, y, w, h }`, top-left, reading order.

### 2a. `XStitch.designsFromMotifs(data, m, opts?) -> { designs, loose, merged, text }`
- `data`: an XSData (`normalize` result) **or** a read result (`{ w, h, cells, back, knots, part }`,
  as `readSymbolChart` / `XSRead.read` give it). `m`: `XSRead.motifs(...)` result.
- `designs: [{ x, y, w, h, name, squares }]`: each motif's box grown to take in the backstitch, knots
  and fractionals that belong to it (an ornament belongs to the nearest design within `opts.gap`,
  default 4 squares; the robin's tail and branch lines reach one square past the crosses). Names
  "Design 1", "Design 2", … in reading order. `squares` = stitched squares inside.
- `loose`: how many backstitch steps / knots / fractionals lie near no design, or past the chart's own
  squares (`outside`, a part of `loose`: no crop can hold them; new baby has 2) (left out of every
  design, never dropped silently: show it when > 0). `merged`: true when two grown boxes would
  overlap, so they were made one design (fewer designs than `m.count`; said in `text`).
- `text`: '' for 0–1 design, else the motifs sentence ("This chart has 2 separate designs: 23 × 29
  and 18 × 19 squares.").
- When `m.count < 2` the result has 0 or 1 design: nothing to choose.

### 2b. `XStitch.cropDesign(data, box) -> XSData`: keep one design (a project of its own)
- `data` is an XSData (normalise the read first, as "Use this chart" does); `box` a design from 2a.
- A full, normalised XSData of just that box: cells, backstitch (both ends inside), knots and
  fractionals inside, shifted to the box's origin.
- **Colours**: only the key rows the design uses (crosses, backstitch, knots, fractionals), plus any
  row a kept row names (`blendWith`, a placeholder's `unresolved` candidates); re-indexed in the key's
  order; `stitchCount` = this design's squares. Printed whole-page amounts (`keyCount`, printed
  `skeins`, `qty` / `qtyUnit`) are left out of a crop (they describe the whole page): the app's ≈
  skeins come from `colourProgress(crop)`, right for this design.
- Progress is kept for the squares, backstitch, knots and fractionals inside (bits re-cut); colour
  goals, row options, the remembered view, parked threads outside the box and `keyDone` are not
  carried. `design.w/h` = the box; title, fabric, source and stash are kept.
- "Keep both as separate projects": `designs.map(function (b) { return XStitch.cropDesign(d, b); })`.

### 2c. `data.designs` + `XStitch.designStats(data)`: keep both in one project
- New optional field `data.designs = [{ x, y, w, h, name }]` (at most 50, boxes clipped to the
  chart; kept only when present, so older saves are unchanged). Set it from `designsFromMotifs(...)
  .designs` (drop `squares`, `normalize` ignores it).
- `designStats(data) -> [{ i, name, box, squares: { done, total }, total: { done, total, pct,
  pctText }, colours: colourProgress rows of that design, back: { done, total }, knots, part, text }]`
  (`[]` when there is no `designs`). Each entry is computed on `cropDesign(data, box)`, so squares,
  colours, ≈ skeins and backstitch are exactly the design's own. `text`: "Design 1 · 23 × 29 squares ·
  312 of 588 stitches · 53%".
- The whole project's own numbers (`totals`, `colourProgress`) stay the whole chart's.

### 2e. LIVE: the printed size line stays with the key and the project
- `parseKey(text).printedSize = { w, h, source }` (the shape of `designSize`, `source` = the line as
  printed, at most 120 characters), only when the key text prints a size; absent otherwise. xs-ux's
  `if (!key.printedSize) key.printedSize = X.designSize(res.text)` keeps working and now finds it set.
- Save it as `data.design.printed` (same shape): `normalize` keeps it when present (older saves
  unchanged); `cropDesign` leaves it out (it describes the whole page). Never used to resize anything.

### 2d. Measured on the real PDFs (`test/xstitch.fixtures.html`, symbol read → `XSRead.motifs` → 2a–2c)
| fixture | designs (grown boxes) | squares | colours each | backstitch / knots / fractionals each | left out |
|---|---|---|---|---|---|
| robin | 23 × 29 at (28, 0); 19 × 19 at (0, 37) (the motif is 18 × 19; its branch line reaches one square further left) | 345 + 95 = 440 | 14 and 7 | 89 / 3 / 2 and 39 / 0 / 0 | 0 |
| new baby | 16 × 22; 44 × 34 | 142 + 737 = 879 | 8 and 15 | 18 / 0 / 44 and 69 / 0 / 17 | 2 backstitch steps past the read squares (`outside`) |
Asserted: every square in exactly one design; every ornament in one design or counted in `loose`;
cropping one design gives the same totals as that design in a kept-both project.
For xs-ux's sentence use `m.text` (the motifs' own sizes: 23 × 29 and 18 × 19), and the grown boxes'
sizes only where you show what will be kept (they include the backstitch that sticks out).

## 3. LIVE: backstitch rows told apart only by dashes (HANDOFF cross-stitch 4)
No call change to `readDrawnSymbolChart`. When the key draws several backstitch rows in one ink, each
in its own style (solid / dashed / dotted), their lines are now read into the right row; before, all
were left out. New, all kept only when present:
- `palette[i].backNote` (kept by `normalize`, at most 300 characters): what the key row says about its
  backstitch, ready to show under the row, e.g. "Backstitch drawn dashed in the key, in the same ink as
  Anchor 0400: told apart by its dashes, 35 steps read; 2 lines drawn dashed could not be read for sure
  and are left out: check the printed chart." When the styles do not tell the rows apart (two dashed
  rows in one ink), it says "Backstitch not read: …" and those lines stay out, as before.
- Result fields: `styledBack: { lines, outsideDesign, steps: { row: n }, left: [{ style, pts }] }`
  and `pageBox: { page, x, yTop, pitch }` (where square (0, 0)'s top-left corner sits on the page,
  PDF points, y up), so a screen can draw the read over the page picture.
- `XStitch.styledBackstitch(segs, opts)` (pure, exported for tests).
How it is sure: these charts dash every straight step on its own from its end backwards (the last dash
ends exactly on the step's end). A step is read only when its end is a half-square point, every piece
drawn lies where that layout puts it, and exactly one half-square point can be its start; the chart's
dash, gap and dot pitch are measured and must match the key's within 12 %.
Measured (asserted; looked at drawn over the page picture at 7× zoom): tea time 0400 solid 712 steps,
0001 dashed 52, 0008 dotted 93, nothing left out (before: 0 of them read; the dotted row was not even
seen as a backstitch row); gardening 0400 solid 547, 0266 dashed 35, 2 short dashed lines left out
(their end hides under a solid line: the printed chart does not settle it). New home and monarch
unchanged.

## 4. LIVE (wave M, late): part stitches and symbol rule
- Drawn charts: `res.part` may hold two-colour splits `{x, y, a, b, d}`, with `a` the upper half (three-quarter) and `b` the lower (quarter). `d` uses the renderer's corners: 1 tl ("/" split), 3 tr ("\" split).
- Symbol charts: half-squares `{x, y, a, b: -1, d: 1 "/" | 2 "\"}` (the existing convention). `XStitch.halfSquareParts` is exported for tests.
- A symbol whose key row is clear is read by it even when its tint points elsewhere. The flag is a warning that starts `symbol "x" (n squares) was read as …`.
- A placeholder `why` may now be `'notInKey'`, and its name says so.
- Open ask: the quarter `d` of the readers (1 tl, 2 tr, 3 bl, 4 br) differs from the renderer's (1 tl, 2 br, 3 tr, 4 bl). It needs one decision.

## 5. LIVE: quarter-stitch corners, one numbering everywhere (wave M, last round)
- The model stores a part stitch's `d` as the corner the renderer (`cornerOf`) and the editor (`PART_TRIS`) already draw: 1 top-left, 2 bottom-right, 3 top-right, 4 bottom-left.
- The two PDF readers numbered quarters 1 tl, 2 tr, 3 bl, 4 br. They now convert at their edge (`ornamentsFromGraphics` quarter squares, and the small fractional glyphs in `tileToResult`), so a tr or bl quarter no longer lands in the opposite corner.
- `.oxs` direction is passed through unchanged, as before. That is the stored numbering, still unverified against a real generator (HANDOFF).
- Projects saved earlier are untouched and draw as they do today. Only new reads change.
- Asserted in `xstitch.test`: one quarter per corner reads d 1, 3, 4, 2 (tl, tr, bl, br) and keeps those through `.oxs`.

## 6. For the review screen (symbols)
The page's own drawn glyphs are carried only for drawn-symbol charts (`palette[i].glyph`). For symbol-font charts (WOCS), the app does not carry them yet. Sentence to show:
"The app uses its own symbols: they are not the ones on your paper."
