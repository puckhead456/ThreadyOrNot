# API: sewing engine, wave M (sew-engine)

Files: `js/sewing.js` (`window.Sewing`), `js/sew-figures.js`, `js/sew-quilt.js`. Additive to
`docs/wave-l/api/sew-engine.md`; feature-detect every name. **BUILT** / **PLANNED** per section.

## 1. Tables read from the page layout (turned size charts, a fabric header the text lost) — BUILT

Peppermint prints its size charts turned on their side (Belle p5 / p6, Rozelle p7): the text layer
gives the numbers in a scramble, so the import said "No size chart found". Belle's fabric table
(p4) lost its "FABRIC WIDTH 150CM / 110CM" header from the text. The PDF still knows where every
number sits, so the engine reads those pages' text items with their positions.

```
Sewing.readPdfTables(handle, opts) -> Promise<PdfTables>      // never rejects
  handle: the PdfText.open handle (uses handle.doc); opts: { pages?: [n] (default 1-20), signal? }
  PdfTables = { found: n, pages: { [n]: { blocks: [{ kind: 'size chart'|'finished chart'|'fabric', lines }],
                                          replace: 'page'|'lines', keep?, drop? } }, why: [string] }
Sewing.withPdfTables(text, tables) -> text                    // pure; idempotent
Sewing.tablesFromItems(items, { width, height, labels? })     // pure; what readPdfTables runs per page
```
- A turned chart is rebuilt only when: every number sits under exactly one size column (within a
  third of the column pitch), every row has a number for every size, cm and inches pair up and
  agree within 3 cm, every row grows (or stays) with the size, and every row has a name. Anything
  less and the page is left as it was (`why` says what failed, e.g. "page 5: the turned chart
  shares its page with other text; left as it was" on the bathers, whose chart already reads).
- A width-headed fabric table is rebuilt only when each amount sits under its width header, the
  size groups cover the chart's sizes once each in order, a wider fabric never needs more length
  and a bigger size never needs less.
- `withPdfTables` puts the rebuilt lines in the source text in place of the scramble, under a
  `[read from the page layout]` line (the parser ignores that line). So `sourceText` keeps the
  tables and every later re-read (`Sewing.parse(dd.sourceText)`) finds them again. Rebuilt lines
  read like a printed chart: `SIZE CHART` / `Body measurements: A B … O` /
  `Bust 75cm/29.5" 78cm/30.7" …` (one dual-unit row per measurement, so the screens show one
  "Bust" field, not "Bust (cm)" and "Bust (in)"), `FINISHED MEASUREMENTS` /
  `Waist (41cm below SNP) 103cm/40.5" …`, and `FABRIC REQUIREMENTS` / `SIZES A-E SIZES F-J SIZES K-O`
  / `150 cm 1.6 m 1.6 m 2.1 m` (Belle prints 160CM: written as 1.6 m, the same length).
- On the 36 sewing fixtures it finds tables on Belle (pages 4, 5, 6) and Rozelle (page 7) only;
  every other fixture's text, and so every count, is unchanged.

### For the owner of `js/app-sewing.js` (sew-ux): wire it in the import sheet (paste-ready)
In `openImport`'s drop zone (`C.pdfDropZone({ … onText: … })`, around line 5232), replace `onText`
with the version below. `zoneHandle` is already set by `onPages` before `onText` runs (app.js
`readPdf`: `opts.onPages(handle)` then `gatherText`). The review shows at once from the text, then
redraws a moment later (about 0.2–0.5 s on Belle) if tables were found.
```js
          onText: function (res) {
            dropZone.showResult(res);
            pdfPages = res.pages || 0;
            emptyPages = res.emptyPages || [];
            takeText(res.text, res.columnsDetected);
            // Wave M (sew-engine): size charts printed on their side and a fabric table whose header
            // the text lost are read from the page layout; the review is redrawn with them.
            var h = zoneHandle;
            if (h && S.readPdfTables && S.withPdfTables) {
              S.readPdfTables(h, {}).then(function (tables) {
                if (cancelled || !tables || !tables.found || h !== zoneHandle) return;
                var nt = S.withPdfTables(res.text, tables);
                if (nt !== res.text) takeText(nt, res.columnsDetected);
              });
            }
          },
```
Proof it works through the real sheet (simulated wiring, `Sewing.parse` wrapped with exactly this
`withPdfTables` call): `test/sewing.gallery.html?card=real&pdf=sew-peppermint-belle-shirt&stage=size&pages=0&meas=96,80,104`
then shows "Size F" (bust 96 / waist 80 / hip 104 cm all F), "Ease at F: Bust +20 cm", the A–O
body chart and "The size chart reads cleanly: 15 sizes"; `&stage=fabric&size=F` shows "1.6 m of
150 cm wide OR 2.6 m of 110 cm wide". Rozelle: "Size F, with G at the waist", ease +1.8 / +3.9 /
+0.9 cm, and the two cells the booklet misprints (hip B 93 cm / 36", D 98 / 38") shown with "?".
Optional, same pattern: "Read it again" / `S.parse(dd.sourceText)` needs nothing (the tables are in
the source text). A project imported before this keeps its old text: re-importing the PDF reads them.

## 2. Rozelle's fabric table (one row per width and size) — BUILT, no wiring needed
`SIZE MAIN FABRIC LINING FABRIC` / `WIDTH (CM) METERS YARDS METERS YARDS` / `140 A 1.10 1.20 0.44 0.48`
is read from the text: one fabric row per fabric and width, an amount per size as printed
(`'1.10 m / 1.20 yd'`). Checks: every row complete, the same sizes under every width (and the
chart's sizes when one was read), metres and yards agree within 0.03 yd, a bigger size never needs
less, a narrower fabric never needs less; else nothing is read and the "could not be read" warning
stays. With no size chart read, `parse().sizes` becomes `{ labels: [A … P], chart: [], finished: [],
unit: '', from: 'fabric table' }`: the size picker and the fabric screen work, and the import check
says "The size names were read but not the body measurements" (until the layout read adds the chart).

## 3. Smaller parser changes (wave M)
- `measureRows` also reads a row label with a printed qualifier (`Waist (41cm below SNP) 103cm/40.5" …`),
  tried only where the old label rule did not match; a `Body measurements:` / `Finished measurements:`
  header takes up to 24 rows (was 12).

## 4. How sure each fabric and notion row is — BUILT (green: sewing.test 1325, sewing.fixtures 1019)
Like `unsure` on cutting rows: a fabric row or a notion row may carry `unsure: '<one sentence why>'`
(absent when sure). Kept by `toCraftData`, `normalize` and `reimport` (max 200 characters).
- Fabric: amounts shared out evenly over the sizes because no size groups were printed; several
  amounts with no size chart to say whose they are (and no printed size groups); a count of amounts
  that does not match the sizes; a size with no amount. Rows under printed size groups
  (`groupLabels`, Samford), one amount for all sizes, and full tables (Rozelle, sundress) stay sure.
- Notions: fabric advice listed with the notions (Belle's fibre names, "Not too transparent",
  "80-180 GSM": 12 lines) — "This reads like advice on choosing your fabric, not something to buy";
  a line that stops mid-sentence (Samford's "...sharp blade at") — "seems cut off in the PDF".
- `fabricNeed(...).lines[i].unsure`, and `shoppingListV2` items carry `unsure` (a notion's `why` is
  its reason). `readSummary`: the Fabric / Notions lines drop to 0.7 and say "N not sure".

### For sew-ux (paste-ready idea, your CSS)
Wherever a cutting row shows its `unsure` mark, show the same mark on fabric rows (`row.unsure`) and
notion rows (`n.unsure`), with the sentence as its text; in the shopping list, `item.unsure`.
Suggested: `if (r.unsure) el.appendChild(C.el('p', { className: 'sew-unsure', text: r.unsure }));`
(reuse the cutting row's class). Nothing is hidden or removed: the sewist decides.

## 5. "Finished Size: Fits S, M, L" — BUILT
When no size chart is printed but the first page says "Finished Size: Fits S, M, L" with
"(Measurement at hip: 62")" on the next line (and optionally "Adaptation for Curvy included
(Measurement at hip: 70")"), `parse().sizes` is `{ labels: ['S/M/L', 'Curvy'], chart: [],
finished: [{ label: 'Hip', values: ['62"', '70"'] }], unit: 'in', from: 'finished size line',
note: 'One pattern size fits S, M, L; Curvy is the booklet's adaptation. The measurement is of the
finished garment, not of you.' }` (Shannon robe). No body rows, so `suggestSize` suggests nothing;
the size sheet should show `sizes.note` under the size buttons when present. An adaptation that is
not bigger, or no measurement line: not read (the "No size chart" warning stays).

## 6. Lettered steps "1 (A) … (B) … (C)" — BUILT (Quick Sew bag)
When a booklet numbers its steps without a dot and splits them into lettered parts (and nothing else
reads steps), each part is its own card: `{ n, section: 'Lining', text: '(A) Press …', sub: 'A',
page, marker: 'lettered' }`; a step with no parts has `sub: ''`. Cards of one number group as one
printed step (`printedSteps` / `stepCount`: "5 steps (on 13 cards)"); the import check counts the
printed numbers. Read only when the numbers run 1, 2, 3 … and the letters A, B, C … in order;
picture labels beside the text ("(A) (B) (C)", "wrong side", a caption "(C) pull Bag through slit"
out of letter order) are left out. Quick Sew bag: 0 steps → 5 steps on 13 cards, check "exact".
For sew-ux: nothing to wire (the text already starts "(A) …"); optional: show `section` as the
card's title as for other titled steps, and `sub` as a small letter badge.

## 7. Block-of-the-month cutting (Moda MFCIM sampler) — BUILT
`parse()` reads a booklet's per-fabric cutting pages ("FABRIC 1 CUTTING - 1 ¼ YARDS", "(2) 7\" STRIPS",
"-Cut (4) 5 1/2\" squares. (2) for Block 6, (2) for Block 16.") when 2 or fewer cutting rows were
read otherwise. Rows: strips (`piece: '7" x WOF strip'`, `subcut: false`) and the pieces cut from
them (`subcut: true`, `note: 'Fabric 1'` or `'Fabric 1 · cut into 4 × 3 1/2" square'`), each piece with
`blocks: [{ block: 'Block 6', qty: 2, piece: '5 1/2" square' }]`; every row and the fabric rows carry
`from: 'block-of-the-month'` (kept by `toCraftData` / `normalize`, with `blocks`). Fabric rows:
`{ name: 'Fabric 1', amounts: ['1 1/4 yards'] }` from each page's heading.
- `Sewing.blockCutting(parseOrProject)` -> `[{ block: 'Block 6', rows: [{ fabric, qty, piece, page, unsure? }] }]`,
  blocks in number order: the per-block chart the booklet prints only per fabric.
- A row is marked `unsure` (never dropped) when the blocks' counts do not add to the count cut, the
  blocks were not read, the piece is wider than its strip, or a strip's pieces need more than
  42" × its strip count. MFCIM: 173 rows, none unsure.
- `Sewing.bomCuttingVerified === true`: checked against the rendered pages — fabric pages 12 and 15
  row by row, all ten fabric amounts (pages 12–21), and blocks 6, 7, 11 and 19 against their own
  block pages (every count matches). The fabric amounts are covered by the same check.
- Not read: the block pages' own "CUT:" boxes (their fabric numbers come out of the PDF in a
  scramble) and steps (the block pages show assembly in pictures only).

## 8. Smaller things (wave M, second pass) — BUILT
- `parse().fabricAdvice: [text]`: fabric advice printed with the notions (Belle's suitable fabrics
  and fabric check list, 12 lines) is moved out of `notions`, so neither the notions list nor the
  shopping list holds it. Kept as `d.fabricAdvice` by `toCraftData` / `normalize`. For sew-ux: show
  it under the fabric, as "Fabrics that suit this pattern", never with a "have it" tick.
- A count and a size in a notion ("Soft and Stable by Annie: 2–18\"x 22\"") is written
  `"Soft and Stable by Annie: 2 pieces, 18\" x 22\""` with `qty: 2`, only when the size is printed on its
  own elsewhere in the booklet; otherwise it stays as printed.
- `sizes.note` is kept on import as `d.size.note` (and through `normalize`).
- A numbered step printed as one line over 900 characters is read (Belle step 26 on page 18 was
  glued into step 27 and the check said "step 26 missing (page 17)": the check was right that it was
  not read, wrong about the page; now all 27 read, check exact).

## 9. Fresh-eyes sewist fixes (wave M, third pass) — BUILT
- `stepSetup(text, d).sa`: the step's own width wins and now also reads "this seam is 1.5cm"
  (Rozelle 15), "stitch a ½" seam" (Quick Sew 2A / 3B) and glued "andsew each seam at 0.5cm" (Belle 1).
  When the width is only the app's usual (the booklet prints none: "Quilting standard — 1/4""),
  `sa.guessed: true`, and the chip reads "Seam allowance 1/4" (usual; the booklet prints none)"
  with `chip.guessed: true`. **sew-ux:** style a `guessed` chip as a hint, not as printed.
- `sizeRule(text)`: "find the closest match" (Belle p3) and "choosing a size closest to your hip
  and waist" (Rozelle p3) are read as `{ prefer: 'closest', closestOnly: true, by: ['hip','waist'], text, page }`.
  `suggestSize` then says "the closest size, as the pattern says", lets only the named
  measurements choose the size, and gives **no blend** (`suggestion.blend: []`): no "grade to F
  at the bust" the booklet never asks for. It no longer says "the pattern prints no rule".
- `suggestSize(...).ease[i].negative` is true only beyond 0.5 cm (−0.1 cm is rounding).
  **sew-ux (`js/app-sewing.js` ≈ line 3970):** say "cut to stretch" only when the fabric is a
  stretch fabric (the booklet asks for a knit or stretch: `/\b(?:knit|jersey|stretch|lycra|spandex)\b/i` on
  the fabric text), never for a woven, and only when `negative` is true.
- Notions: "Suggested Notions" / "Recommended Notions" is a notions heading now (Shannon robe,
  tote, wrap: 1 → 10, 3 → 13, 2 → 13 items). A bulleted line is one item, not split at its
  commas ("- Grosgrain ribbon, 1/2" x 6", for hanging loop"); two bullet columns read as one
  line are split at " - " before a capitalised word only.
- Fabric: a name that runs onto the next line joins it (robe: "…Sleeve; Hood Lining, and Belt");
  the saved name keeps up to 90 characters.

## 10. Block sheets (Bella builder) — BUILT
- `bsbCutting(lines)` reads a one-block sheet's "Fabric A (White)" cutting rows and fabric amounts
  only when nothing else read a cutting list. Rows carry `blocks`, so `blockCutting(p)` gives the chart.
- Steps on a sheet with no numbered steps: one step per "Make <number> …" sentence after the
  assembly heading (warning text: 'No numbered steps found — the block's sentences were made
  into one step per "Make …".'). Nothing for the screen to change.
- A "Cutting:" line over a stack of colour names, then the same number of rows: the names go to
  the rows in order, matched by count and size (finishing sheet: 8 border strips White, 9 binding
  strips Raspberry; both were "Raspberry").
- A cutting row with "should measure" is a size check, not a piece, and is dropped
  ("Row Two should measure 30 1/2" x 56 1/2"" had been read as 56 pieces).

## 11. Changes after the coordinator's p18 check and the sewist's robe report — BUILT
- `Sewing.bomCuttingVerified` is **false** again. Keep holding block cutting back.
- A block-of-the-month "-" line that is not read becomes a row with `qty: 0`, `piece` = the line
  word for word, `unsure: 'Not read, shown as printed: check the booklet (page N).'`, and
  `blocks: [{ block, qty: 0, piece, unsure: true }]` for each block it names. `p.bomDash =
  { lines, read, shown }` (MFCIM 120 / 118 / 2), plus a warning. **sew-ux:** show a `qty: 0` row as
  its text with the not-sure mark, never as "0 ×".
- Steps: `step.textGap` (string) when a step stops mid-sentence or had drawing labels taken out:
  "This step stops mid-sentence: the rest is printed in or beside the drawing on page N. Check
  the page." It is kept by `normalize` and re-import. **sew-ux:** show it under the step text,
  with a page link.
- Belle: the facing step 'A - …' takes back its B and C parts in letter order and carries a `textGap` naming pages 14 and 15. Nothing new to wire: it is the same `textGap` as §11.

## 12. Round 4 — BUILT
- `Sewing.bomCuttingVerified` is **true**: all 20 MFCIM blocks match their own block pages line for line
  (table in docs/wave-m/sew-engine.md). The screen may show the block cutting.
- "From remains of the 5 1/2" strip, subcut into (2) 2" strips. Then cut …" is read: a row `2" strip`
  (note "Fabric 7 · from the remains of the 5 1/2" strip"), then one row per piece with its block
  (note "… · from the 2" strips"). A remains line that does not read whole is still a `qty: 0` not-sure row.
- `normalize`: a cutting count of exactly 0 stays 0 ("not read"), never 1, and keeps up to 200
  characters of text; block entries keep `unsure: true`. Every other count loads as before.
