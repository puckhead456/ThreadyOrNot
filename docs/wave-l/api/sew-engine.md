# API: sewing engine (wave L, sew-engine worker)

Files: `js/sewing.js` (`window.Sewing`), `js/sew-figures.js` (`window.SewFigures`),
`js/sew-quilt.js` (`window.SewQuilt`). Everything here is **additive** to
`docs/wave-k/api/sew-core.md` and `docs/wave-k/api/sew-visual.md`; every wave K name keeps its
output unless listed under "Behaviour changes". **Feature-detect every name**
(`if (Sewing.templateFromProject)`), because items land one at a time. Each section says
**BUILT** or **PLANNED** (the shape is fixed; the name may not exist yet).

## 1. Step figures: confidence, several figures, the next page — BUILT (2026-11-24; `readFigureNumbers` still PLANNED)
`SewFigures.link(steps, pages, opts)` → `[FigureLink]` gains:
```
FigureLink += {
  certainty: 'sure' | 'probably' | null,   // null unless mode === 'figure'
                                           // 'sure': confidence >= 0.85; 'probably': below
  parts?: [nbox],        // several figures for one step, IN READING ORDER (column by column,
                         // top to bottom); rect === parts[0]. Show them all, in this order.
  more?: { page, parts:[nbox], confidence, certainty }
                         // the step carries on over the page break and has more figures there
}
```
- Show `'sure'` as "this drawing" and `'probably'` as "probably this drawing" (or a lighter frame);
  never show a `'page'` link as a figure.
- `reason` words now include: "drawing between the step's own lines", "drawing after the step's
  text", "drawing just above the step's text", "drawing beside the step", "number read in the
  picture "Figure 9"", "(on the next page, where the step carries on)".
- A step whose own page has no picture but whose text carries on to the next page with one now
  links to that next page (`page` = next page).
- `opts.numbers`: `{ [page]: [{ box, value, figBox? }] }` figure numbers read from inside the
  pictures (below); used like printed captions.
- To cut the extra crops: `renderCrops(id, link.parts.map(r => ({page: link.page, rect: r, mode: 'figure'})), …)`
  and the same with `link.more.page` / `link.more.parts`.

`SewFigures.readFigureNumbers(handle, pages, opts)` — **PLANNED** →
`Promise<{ [page]: [{ box, figBox, value, status, confidence }] }>`: renders the numbered pictures
of the given pages and reads their "(Figure 9)" labels with the in-house digit reader
(`XSKeyRead.readNumbers`; resolves `{}` when that is not loaded). Only `status: 'exact'` numbers
are returned. Call it before `link` and pass the result as `opts.numbers`.
`SewFigures.numberedPages(steps, pages)` — **PLANNED** → `[page]`: the pages where it helps.

## 2. Templates (`template.fromProject`) — PLANNED
`Sewing.templateFromProject(project)` → `{ craftData, checklist?, emoji? } | null`
Register as the craft's `template: { fromProject: Sewing.templateFromProject, blank: Sewing.blankTemplate }`.
What it keeps (a sewist's "next time"): `size.chosen`, the measurements (`measurements.mine`),
`checklist`, the notions list (ticks cleared), `seamAllowance`, `fabricPrefs`, steps (text, notes
marked keep: `step.keep === true` notes kept; other notes dropped; ticks cleared), the fitting log
(`fitting`, marked `carried`, photos dropped), the cutting list (counts cleared), `kind`, and
`templateFrom: { name, date }`. Dropped: progress, done flags, cut counts, page images, crops,
`sheet.taped`, `swatches` (blob keys).
`Sewing.blankTemplate()` → an empty sewing craftData.
`step.keep: true` — a step note the maker marked "keep for next time" (kept by `normalize`).

## 3. Sample project ("Try a sample") — PLANNED
`Sewing.sample()` → `{ name: 'Sample tote bag', emoji: '👜', text, craftData }`:
synthetic text written for the app (no booklet), a small lined tote: a fabric table, a notions
list, a cutting list, eight steps with a 1 cm seam allowance and a press step. `craftData` is
`toCraftData(parse(text))` with `sample: true`; create the project with it as is.

## 4. Alternative cuts (one of these) — BUILT (2026-11-24)
Cutting rows that are alternatives carry
`alt: { group: 'a1', option: 'curvy', label: 'Curvy size', groupLabel: 'Size' }` (parse rows and
`craftData.cutting`; kept by `normalize`, `toCraftData`, a re-import).
Two printings are read, and only these (nothing is guessed):
- **"<Word> size only"** rows (the Shannon robe's "To make the Curvy size … cut") form option
  `curvy` ("Curvy size"); the rows of **the same pieces** (same name, plural or not, same material)
  without that note form option `regular` ("Regular size"). A size-only piece that has no regular
  counterpart is an extra piece, not a choice (no group).
- **Versions of one piece**: rows noted `long` / `short` / `sleeveless` / `view A` / `version 2` …
  form one group (`groupLabel: 'Version'`, options `long` "Long version", `short` "Short version")
  when at least one piece is printed in two versions (Albion's cuffs). "Sleeve (short or long)" is
  cut for both and stays outside.
API:
- `Sewing.altGroups(d)` → `[{ id:'a1', label:'Size', question:'Regular size or Curvy size?',
  options:[{ key, label, rows:[rowId], replaces:[rowId] }], chosen, defaulted }]`
  (`d` = craftData or a parse; `rows` are row ids, or indexes for a parse). Ask `question` once.
  `replaces` = the other options' rows.
- `Sewing.chooseAlt(d, groupId, key)` → boolean (pure; call inside `Store.updateCraftData`), kept in
  `craftData.cutChoice = { a1: 'curvy' }`; an unknown option is refused.
- `cutTotals(d)` counts only the chosen option of each group (with no choice made: the first
  option, and `defaulted: true` — say "counting the regular size · change"); it adds
  `notChosen: n` (rows left out) when there are any.
- `cuttingBoard(d)` rows carry `alt` and, for an option not being cut, `notChosen: true` (show
  greyed); the result has `alternatives: altGroups(…)`.
- `Sewing.markAlternatives(rows)` → number of groups (what `parse` runs; for rows the sewist typed).
Fixtures: Shannon robe 24 → 21 pieces (Regular / Curvy); Albion 23 → 19 (long / short cuffs).
sew-ux: this replaces `prep.alt` per-row questions; `prep.alt` is still kept.

## 4b. `craftData.prep` — BUILT (2026-11-24)
`normalize` keeps sew-ux's Get ready state: `{ started, ready: { size|shop|print|cut|mark|fabric: 'done'|'skip' }, alt: { <key ≤ 80>: <string ≤ 60> } }`
(other stages and values dropped; absent when there is none). `SewingApp.prepInCraftData()` can switch over.
Also kept: `craftData.cutChoice` (above), `craftData.sample: true`, `craftData.templateFrom: { name, date }`.

## 4c. Picture-only booklets: reading them later — BUILT (2026-11-25)
**What the screen can and cannot do.** The PDF is not kept after import. So later, from the step
screen, the text reader can read **only page images the project kept** (`craftData.pages`, the
import's "Keep the pages"); any other picture page needs the maker to choose the PDF again.
- At import, store the picture pages: `craftData.pictureText = { pages: [n], total, read: [] }`
  (the import's `emptyPages`; `normalize` keeps it: numbers ≥ 1, deduplicated, sorted, ≤ 200).
- `Sewing.pictureTextPlan(d)` → `{ pages, read, kept, missing, can: 'now'|'needs-pdf'|'none', why }`:
  `can: 'now'` → offer the reader on `kept` (each `craftData.pages` row's `blobKey` is a JPEG:
  `Ocr.recognize(blob)` takes a Blob); `'needs-pdf'` → say `why` ("… choose the PDF again …") and
  offer the import sheet; `'none'` → offer nothing. `why` is a plain sentence to show.
- `Sewing.withPageText(sourceText, page, text)` → the source text with the reader's lines put on
  that page (never over a page's own text; a page with no marker is added in order). Then
  `toCraftData(parse(newText), existing)` (a re-import: edits, ticks and notes kept), add the page
  to `pictureText.read`, and mark what came from it "read from a picture — check it" (OCR rule).

## 4d. Tape-up map counted from 0 — FIXED (2026-11-25)
`Sewing.readSheet(...).tiles` and a stored `craftData.sheet.tiles` number rows and columns from
**1**; `SewFigures.mountTapeMap` draws from 0, so Margo A4 drew 8 of its 15 sheets with an empty
first row and column. `mountTapeMap` and `sheetTapeMap` now take either (a map whose tiles reach
`row === rows` is shifted, on a copy). Nothing to change in the app; taps still report the label.

## 4e. The sewist tester's blockers — BUILT (2026-11-25)
**One fabric at several bolt widths is ONE thing to buy.** `fabricNeed(d, opts)` without a width:
the lines of one fabric carry `widthChoice: 'w1'`, and the result has
`widthChoices: [{ id:'w1', name, widths:['150cm','115cm'], question:'How wide is your fabric? …' }]`.
Show those lines as one block joined by "or" and ask the width once (then pass `opts.width`: the
lines collapse to the one for that width, no `widthChoice`). `shoppingListV2` already writes one
line: `{ section:'fabric', text:'Fabric: 1.9 m … if 150cm … wide, or 2.4 m … if 115cm … wide', widthChoice:'w1' }`.

**One step count everywhere.** `Sewing.stepCount(craftDataOrParse)` →
`{ steps, done, cards, extras, text }`. Show `steps` ("8 steps") in the review, the check line, the
list, the home card and the toasts; `cards` only as "(on 15 cards)"; `extras` are the optional
variations. The import check's "Read N of M" uses the same printed numbering. Sundress: 8 steps
everywhere (it was 8, 11 and 15).

**Cutting rows the maker can trust.** `cuttingList[i]` / `craftData.cutting[i]` may carry
- `each: true` — one row of "(4) each D¹ and D²" (one row per template; Harmony: D 8, I 24, J 20,
  N 16 pieces; total 239 + 11 strips, it said 183);
- `unsure: '<sentence>'` — the line reads oddly in the PDF: show the row as "not sure · check
  page n" and do not count it as sure (none left on the fixtures; asserted on a synthetic row).

**Get ready stages.** `Sewing.prepNeeds(d)` → `{ print: { need, pages, scale, check, sentence,
page, why } | null, cut: { rows, pieces, empty } }`. `print` comes from the booklet's own sentence
(Harmony: "Print all the template patterns (pages 13-17) at 100%", page 2), or for a garment /
bag from its pattern sheet. `cut` is always there: `empty` is the sentence to show when no
pieces were read ("The pieces are on the pattern sheet: add the sheet …").

**Moda numbering.** "1 To make Block A…" (a number beside the paragraph, no full stop) is a
step; the "2" and "3" the text layer prints at the start of the paragraph's second line move back
to its first. Charm Monday: 3 steps (was none).

## 5. Step details and the read summary (parity with crochet) — BUILT (2026-11-26)
`Sewing.stepDetails(craftData, index)` → `null` for no such card, else
```
{ needs: { pieces:[{ name, rowId }], notions:[{ text, id }] },   // named in the card's own text
  sa: stepSetup(...).sa | null,          // the seam allowance in force, with its source
  sized: [{ what, text, page }],         // this card's per-size numbers at size.chosen (none without a size)
  time: { text } | null,                 // only a time the booklet prints ("press for 10 seconds")
  tags: [{ term, def, from:'booklet'|'app' }],   // the booklet's own glossary first
  refs: [{ text:'step 4', card }],       // "see / as in / repeat step 4" -> the card to link
  confidence: 0..1, why }                // 0.9 on a "(continued)" card, 1 otherwise
```
Nothing is guessed: no time, tag or piece unless the card's words name it.
`Sewing.readSummary(parse, { emptyPages })` →
`{ lines:[{ what:'Steps'|'Cutting list'|'Fabric'|'Notions'|'Size chart', count, pages:[n], confidence, why }], overall, verdict, notRead:[{ what, page, why }] }`.
Built on `importCheck` and `stepCount`: a line is 0 when nothing was read, lower when its check
found something off or a row is `unsure`; `notRead` lists every off / unknown check row and every
part not read, with the page. (Per-row confidence for fabric and notions rows: not added; a row
the reader doubts is `unsure` on cutting rows only.)

## 5b. Round 2 — BUILT (2026-11-26)
- **Printer check** `prepNeeds(d).print.check`: only a size the booklet says to measure or names
  a test / check, at most 4" / 10 cm (Harmony: `1" x 1"`; it gave the 21 1/2" panel square).
- **Quilt blocks waiting for steps** `SewQuilt.progress(...).waitsFor[blockId]` =
  `{ kind:'unit', name, done, target }` or `{ kind:'step', steps:[n], done }`. Harmony: B1 waits for
  step 1, the C cornerstones for step 16, the H borders for step 17; every step done → 17 of 17.
- **Numbered tips are not steps**: a "… Basics" / "Tips" / "Helpful hints" run (Shannon's "Cuddle
  Basics" 1–10, read across two columns into the steps) moves to `variations` with
  `optional: true, tip: true, section: '<heading>'`; the import says how many. Robe: 66 step cards,
  10 tips; tote: 20 and 10. **`craftData.steps[i].tip: true` is kept** by `toCraftData`,
  `normalize`, a backup's JSON round trip and a re-import (2026-11-26, asserted), and only ever on
  an `optional` card: sew-ux can drop its "… Basics" / "Tips" heading fallback.
- **Size charts printed in blocks of sizes** ("B CUP SIZES A–G", "D CUP SIZES H–L", "… CONT.
  M–P") are one chart; "BUST (IN)" + "BUST (CM)" rows are one Bust row of dual cells; a per-size
  notion table (binding, tape, elastic lengths) is never taken as the body chart. Albion: sizes
  A–P, fabric for all 16, the advisor suggests I for 109 / 91.5 cm. Belle / Rozelle: their charts
  come out of the PDF scrambled and their fabric lines carry no header; no sure rule, so still
  "not read" (honest).


## 6. Quilts
### 6a. The quilt top block by block — BUILT (engine side; 2026-11-24)
`SewQuilt.fromShapes(info, fabric, {})` on Harmony p12 (the path `js/app-sewing.js` already runs)
gives a **vector** model, `labels: 'blocks'`, 17 blocks, and `SewQuilt.progress(model, craftData)`
maps them by **units** (`mapping: 'units'`): mount it with `progress` and each block colours as
its units are made. If the screen shows Harmony "as a whole", the model was not built: the app's
capture skips the layout page when `pg > n` (fewer pages kept than the layout page, 12), and then
falls back to `pictureModel`. Read page 12 for the quilt even when it is not kept as an image.
New in wave L (2026-11-25, each looked at on the picture with every unit made and with every
step done):
- Blocks with the same label are one size (smallest width and height across the copies, two
  passes), placed by their label as printed or turned over; the copies then draw the medallion's
  grid and every other labelled block owns the grid cell its label is in. Harmony: four B3 of 13
  pieces, B2a–B2d 25 pieces each (mirror images), B1 the centre, each C one square; the sashing
  and borders are left to the sashing. `block.labelAt: {x, y}` (page units).
- Pieces that reach past the quilt's own pieces into the page margin (Harmony's four corner prints)
  are dropped: nothing is drawn outside the top any more.
- `mount(canvas, model, { image })` takes **either** the quilt's own region picture
  (`SewQuilt.loadImage`) **or the whole page picture** (the kept page JPEG): a picture with the
  page's proportions is cut to the quilt's region first. (The app passed the whole page: the page
  was squeezed into the quilt's box, colours landed beside their blocks and the page margins
  showed as white rectangles. Looked at in `test/sewing.gallery.html?card=real&pdf=sew-freespirit-harmony-quilt&stage=quilttop&made=18`.)
- `progress`: a "Block 2" counter fills B2a–B2d when no block is labelled B2; blocks no counter
  makes (B1, the C cornerstones, the H borders) fill from their steps (`quiltTop` step, or a step
  naming them) even when counters map the rest. Harmony: every unit made → 8 of 17 (all B2, B3);
  every unit and step done → 17 of 17.

### 6b. Unit pictures for the big button — BUILT (2026-11-24)
`SewFigures.unitPictures(units, pages)` → `{ [unit.name]: { page, rect: nbox|null, clean, reason } }`
- `units` = `craftData.units` (names "Unit 2a", "Unit 10b"; block counters are skipped);
  `pages` = `readPages(handle, [all quilt pages])` (no shapes needed).
- A unit's picture is the drawing printed right above its label ("Unit 2a / Make 4"), or holding
  the label in its lower part. Units drawn side by side in one drawing are cut apart half-way
  between their labels. `clean: false` (do not show on the button) when no drawing stands over
  the label, or a neighbour's label is still inside the cut.
- Crop with `SewFigures.renderCrops(projectId, [{ page, rect, mode: 'figure' }], { handle }, {})`
  and keep the blob key on the unit (e.g. `unit.pic`); `SewQuilt.mountUnit(el, { image })` shows it.
- Harmony: 13 of 15 units clean (2a–6, 8–10b), each checked by eye; 7a / 7b are only drawn inside
  Unit 8, so they have none (honest).

## 7. Speed: reading in slices — PLANNED
`Sewing.parseAsync(text, { onProgress(stage, fraction), signal })` → `Promise<parse result>`
(identical to `parse(text)`); `stage` is plain words: "Reading the steps…", "Reading the cutting
list…", "Reading the size chart…". Rejects `AbortError` on cancel.
