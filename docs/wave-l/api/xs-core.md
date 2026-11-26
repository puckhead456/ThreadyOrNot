# API: xs-core (`window.XStitch`, `js/xstitch.js`; `window.XSRender`, `js/xstitch-render.js`), wave L

Status: §1–§7 BUILT (§3b, charts whose symbols are drawn, reads 4 of the 6 Anchor fixtures). Each section says
BUILT or PLANNED. Waves B–K (`docs/wave-k/api/xs-core.md`) still hold: fields are added, never
renamed. Feature-detect with `XStitch.WAVE_L >= 1` (set when §1 landed) and per function.

## 1. Keys in every brand (BUILT)
The key itself gives brand, code, name and symbol; no conversion table is needed to read it.

### `parseKey(text)` entries gain (only when there is something to say)
| field | meaning |
|---|---|
| `brand` | as printed. Known: `DMC Anchor Madeira Cosmo Olympus Sullivans AuriFloss Finca Presencia Kreinik` and the two-word `Classic Colorworks`, `Weeks Dye Works`, `Gentle Art`, `Mill Hill`, `Rainbow Gallery` |
| `code` | **exactly as printed**: `'0074'` stays `'0074'` (never a DMC-looking `74`) |
| `hex` | the colour, or `null` = **not known** |
| `hexFrom` | `'dmc-table'` (the app's DMC list) · `'pattern-dmc'` (a non-DMC row whose DMC equivalent the pattern itself prints, e.g. AuriFloss 1103 / DMC 816) · `'pattern-key'` (the swatch the PDF draws in its key; vector readers, §3) · `null` (not known: show "colour not known", never a made-up swatch) |
| `alt` | `[{ brand, code, name?, mixed? }]` the **pattern's own** equivalents printed on the same row (WOCS `DMC Anchor Madeira` keys: `[{brand:'Anchor',code:'2'},{brand:'Madeira',code:'2402'}]`). A brand whose "codes" are names (Classic Colorworks) has `code: ''` and `name: 'Ribbon Red'`. `mixed: true` = the printed words ran together with the description column and could not be split ("Dark Orange Tangerine"): show them as printed, never split |
| `altFrom` | `'pattern'` whenever `alt` is present. The app never invents equivalents beyond these |
| `fromMaterials` | `true`: the thread is in the materials list but its key row was not read (Yarnspirations Anchor keys: the extractor drops the key's last rows in the page margin). Say "from the materials list: check its symbol and stitch type on the key" |
| `nameMixed` | the words of a merged description + name column, as printed |
| `note` | a footnote mark on the row (`'*'`) |

New key shapes read:
- **Cross-brand tables** (`DMC Anchor Madeira`): a row is read from its tail (symbol + one code per
  brand + name), so chart glyphs glued in front no longer take the code's place (bunting: 5 → 18 rows;
  kawaii: 8 → 36). A run of one digit (`6666`) inside a DMC table is chart glyphs, never a row.
- **Wide thread tables** (Fat Quarter Shop): `Symbols Color DMC Skeins Classic Colorworks Skeins`,
  `Color Symbols Classic Colorworks Skeins DMC Skeins`, `Symbols Color AuriFloss DMC`. The primary
  code is the **first number-coded brand** in the header (AuriFloss for granny square, DMC where the
  name-coded Classic Colorworks comes first); the others go to `alt`.
- **A bare column of numbers** under `Color No.` (Anchor-only keys: brand from the document) or
  `<Brand> Spools|Skeins` (`2270 1` = code + skeins). Colour names printed in a column above it are
  matched only when the counts agree (the FQS sampler prints 19 names for 18 numbers: not matched,
  with a warning).
- **The materials line** (`0074 0041 0185 …` under "Floss Spools: 1 of each color") completes a key
  whose rows were cut short, or is the key when no rows were read (`fromMaterials`).
- A section heading naming a brand (`Mill Hill seed beads`) gives its rows that brand.

Warning text for a brand with no colours: `no colour data for Anchor threads: the app has no Anchor
colour list and the key text gives no DMC equivalent, so those rows show “colour not known”`.

### `normalize` palette entries keep (only when present; older saves are unchanged)
`hexFrom` (`'dmc-table' | 'pattern-dmc' | 'pattern-key' | 'none'`; a `null` from parseKey becomes
`'none'`, and its `hex` is the neutral `808080` placeholder the renderer needs: **show "colour not
known" when `hexFrom === 'none'`, not the grey**), `alt` (≤ 6, `altFrom: 'pattern'`), `fromMaterials`,
and `brandPrinted` (a brand the app does not know by name, as printed, ≤ 24 chars; `brand` is then '').
`brand` is now kept for every brand in the list above (it was '' for anything but the six old ones).

**For xs-ux / xs-read:** when you copy key entries into a palette, copy `hexFrom`, `alt`,
`fromMaterials` too (normalize keeps them). The DMC-table colour is "≈ from the DMC list"; a
`pattern-dmc` colour is "≈ the DMC thread this pattern names as the equivalent"; `pattern-key` is "the
pattern's own swatch".

### Reading the key from the PDF's layout (round 3, BUILT)
`XStitch.readKeyFromPdf(pdfjsDoc, { signal, budgetMs, onProgress }) -> Promise<{ ok, key, keyText }>`
(stop rules as §2–3: `{ ok:false, reason:'cancelled'|'too-slow', message }`). The key built from
positioned lines, so a row's name, number and count stay on one line even when the reading-order
text drops or splits one (the FQS celebration sampler: the text loses "2000 Light Sand"; this read
gets all 19 rows with their names). A side column of the page on the same line (a "Cross Stitch
Information" box) is set aside after the table. **For xs-ux:** on a PDF import, run both and use
`XStitch.betterKey(parseKey(text), layout.key)` (the one with more usable rows; ties keep the first).
When names and numbers still do not pair up, the warning says what was read and that the names were
not paired: "19 colour names but 18 thread numbers were read from the text: 1 number did not come
through, so the names were not paired with the numbers (rather than put a name on the wrong
thread)". It never says the pattern is at fault.

### The printed design size (round 3)
`parseKey(text).design = { w, h }` (and `XStitch.designSize(text) -> { w, h, source }`) now also read
"Max stitch count 40 (h) x 79 (w)" and "79 (w) x 40 (h)", each number by its own mark (the robin is
79 wide, 40 high). This is THE printed size to compare a read with: `readSymbolChart` /
`readDrawnSymbolChart` compare it in `join.sizeOk` and say "the symbols cover W × H squares; the
pattern states W × H" (robin: 49 × 56 read, 79 × 40 printed: `sizeOk: false`).

### Round 4: printed vs the app's usual, what the pattern says it contains, its own units (BUILT)
`parseKey(text)` (and so `readKeyFromPdf().key`) also returns:
| field | |
|---|---|
| `from` | `{ strands, bsStrands, knotStrands, fabricCount, over }`, each `'pattern'` (printed), `'worked-out'` (inferred from other printed numbers: holes per inch, a finished size twice the stitches on linen, pts/cm) or `'app'` (the app's usual: 2 strands, 1 for backstitch and knots, over one). Pac-Man: `strands:'app'`, `over:'worked-out'`; robin: strands, backstitch, knots and the 14 count `'pattern'`, `over:'app'` |
| `mentions` | `[{ what: 'fractionals'|'half stitches'|'backstitch'|'french knots'|'beads'|'long stitch', line }]` what the pattern says it contains, with the line quoted (chart glyphs glued onto it left out): robin → "Contains fractionals", "Backstitch in one strand", "French knots in one strand" |
| entries' `qty`, `qtyUnit` | the quantity the pattern prints and its unit, `'spool'|'skein'|'card'|'m'`, only when the key says it (a "Spools" / "Skeins" column, "Floss Spools: 1 of each color", "1 skein in each colour"). Celebration sampler and the Anchor files: `1 'spool'`. `skeins` keeps the same printed number (wave J); **it is the pattern's, never the app's estimate** |
`normalize` keeps `qty` / `qtyUnit` on palette entries (known units only); the readers copy them.

**For xs-ux:**
1. Next to strands, backstitch strands, fabric count and over-one/two: when `from.x === 'app'`, say "the app's usual: the pattern does not say"; `'worked-out'`: "≈ worked out from …"; `'pattern'`: as printed.
2. In the review, before any chart is read: "The pattern says it contains: fractionals, backstitch, French knots" from `mentions` (quote `line` on tap).
3. The pattern's quantity: "`qty` `qtyUnit`" ("1 spool"), only when `qtyUnit` is set; the app's own estimate is `colourProgress()[i].skeins.buy` and is always "≈ N skeins (the app's estimate)". Never print the pattern's number with the word "skein" unless `qtyUnit === 'skein'`.
4. Keys: `betterKey(parseKey(text), (await readKeyFromPdf(doc, { signal })).key)`.
5. Symbols: `palette[i].glyph` from the drawn-symbol read; the symbol-font read's `symbol` is the pattern's character (§2–3 note).

## 2–3. Magazine charts set in a symbol font over tinted squares (BUILT)
The World of Cross Stitching / Gathered charts: one symbol-font glyph per stitch, the square under it
filled with a tint of the thread, the key printing the same glyph over the same tint, backstitch as
stroked lines, French knots and beads as filled dots, fractionals as small glyphs or half-square
triangles. Two independent witnesses per square (the glyph and the tint) must agree.

```js
XStitch.readSymbolChart(pdfjsDoc, { key, rereadKey: true, pages: [n…], page: n, onProgress({ phase, page, of, pct, text }), signal, budgetMs })
  -> Promise<SymbolChartResult>
```

**Stop rules (the same as `XSRead`, docs/wave-l/api/xs-read.md §0), for `readSymbolChart` and
`readDrawnSymbolChart`:** `signal` (an AbortSignal, `{ aborted }` or `{ cancelled }`) is checked before
every page; aborted, the promise **resolves** `{ ok: false, reason: 'cancelled', message: 'Stopped.' }`.
`budgetMs` (default 60 s) is checked between pages; over it the promise resolves
`{ ok: false, reason: 'too-slow', message }`, e.g. "Reading this PDF's chart took longer than 60
seconds and was stopped (it got to page 3 of 5). Read one page at a time, or try again." Neither
ever rejects for these. Progress: `onProgress({ phase: 'pages', page, of, pct, text: 'Reading page 2 of 5…' })`.
`extractGrid` (wave K) now also takes `signal`; stopped, its warnings carry "Stopped." (it already had
`budgetMs` and `cancelled()`). All asserted.

- `key`: the `parseKey` result of the PDF's text (optional). With `rereadKey: true` (recommended) the
  key is also read from the PDF's **positioned** lines with the chart's own glyphs left out
  (`keyTextFromItems`), and the cleaner of the two is used (the reading-order text glues chart
  glyphs onto WOCS key rows). With no key at all, the positioned one is used.
- `page`: read that one page only. Otherwise every page with a symbol chart is read and joined (§5).

`SymbolChartResult` has the `extractGrid` / `gridFromGlyphs` shape, so the import review shows it as
it shows a vector grid read:
| field | |
|---|---|
| `ok, w, h, cells:Int16Array, palette, check, unresolved, classes, glyphs, counts, filled, matched, warnings` | as `extractGrid` (palette = one entry per key row, then one **placeholder** per symbol not matched for sure: `unresolved:[candidates]`, name "DMC 782 or DMC 783 (not told apart)" or "Symbol "x" (not in the key?)") |
| `how[k]` | per symbol: `'symbol+colour'` (glyph and tint agree: sure), `'symbol'` (the key draws no tint), `'colour'` (tint only), or `null` (a placeholder) |
| `verify` | `{ cells, agree, disagree, noTint }`: squares whose tint is / is not the key's tint for their symbol. Show "`agree` of `cells` squares: symbol and colour agree"; `disagree` > 0 is also in `warnings` |
| `back` | `[{x1,y1,x2,y2,i}]` unit steps on the cell-corner lattice (halves allowed), `i` = the backstitch row; drop straight into `chart.back` |
| `knots` | `[{x,y,i,t:'knot'|'bead'}]` (`t` from the key row's kind); into `chart.knots` |
| `part` | `[{x,y,a,b:-1,d}]` fractionals (small glyphs: quarters `d` 1 tl, 2 tr, 3 bl, 4 br; triangles: halves `d` 1 "/", 2 "\"); into `chart.part` |
| `ornaments` | `{ stats:{segments, grid, offLattice, steps}, unmatched:[…] }`: lines and dots matching no key colour are left out and counted in `warnings`, never guessed |
| `join` | `{ joined, overlap, conflicts, sizeOk, tiles:[{page, x, y, w, h, borrowedRows}] }` (§5) |
| `keyMarks` | `{ swatch:[hex|null], chars:[glyph], page:[n] }` per key row: the tint / ink / glyph the key draws for it |
| `key`, `keyText` | the key used and the positioned key text |
| `source` | `'symbol-pdf'` |

Colours: a key row with a DMC colour keeps it (`hexFrom: 'dmc-table'`); a row with none (Mill Hill
beads, an unknown code) gets the ink the key itself draws (`hexFrom: 'pattern-key'`); else "not known".
Backstitch and knots are matched to the ink the key draws for that row (exact), else to the thread
colour within ΔE 25.

**The grid is told apart by geometry, not by colour**: a style (colour + width) drawn as six or more
lattice lines that run half the chart is the grid; a short backstitch in the grid's own colour and
width is kept. Unmatched lines lying on lattice lines (white rules inside coloured areas) are grid too.

Pure pieces (tests, xs-read): `symbolChartFromPages(pages, opts)` with `pages = [{ page, items:[{s,x,y,w,size,font}]
(single glyphs), keyItems:[same, every text item], shapes (collectRects().shapes), segs }]`;
`symbolChartFromPage(page, key, { keyMarks })`; `keyTextFromItems(items)`.
`ornamentsFromGraphics`: a dot's knot / bead type now follows the key row it matched.
`collectRects` (internal) now keeps stroked two-point lines (they were dropped), paths built in
several pieces before one stroke, form XObject matrices and ExtGState line widths.

**The pattern's own symbols (round 3).** Keep them; never replace them with the app's.
- `readDrawnSymbolChart`: each key row's palette entry carries **`glyph`** = the drawing in the key's
  box, `{ w:16, h:16, bits (base64, row-major from the top, MSB first), clean:true, source:'pdf-path' }`
  (normalize keeps it). Draw `glyph` (the app's existing `gl.bits` path) wherever the symbol shows.
- `readSymbolChart`: each key row's **`symbol`** is the character the key prints in the pattern's
  symbol font (`keyMarks.chars[i]`, e.g. 'Z' for the WOCS ∩). Its look comes from that font, which the
  app cannot draw today, so it carries no `glyph`: show `symbol` as the label and say the pattern's own
  symbol font is not shown, rather than inventing a symbol; do not run `assignSymbols` over these rows.

## 3b. Charts whose symbols are DRAWN (Yarnspirations / Anchor) (BUILT)
```js
XStitch.readDrawnSymbolChart(pdfjsDoc, { key, signal, budgetMs, onProgress({ phase, page, of, pct, text }) }) -> Promise<result>
```
Black vector symbols in a ruled grid, no font. `key` is required (the `parseKey` of the PDF's text: §1
reads these Anchor columns): its thread numbers are found on the page as a column, each with the
little box drawn beside it; the drawing inside the box is that thread's symbol, and a line in the
"Backstitch" column beside it makes the thread a backstitch thread too (a `kind:'back'` entry is
appended to the key used, `result.key`). Every chart square's drawing is compared by shape (16 × 16
masks over the ink, blur-tolerant distance, exact pixels to settle near ties); a square that is not
clearly one key symbol is a placeholder (`unresolved`, name "A drawn mark the key does not show" or
"Anchor 0074 or Anchor 0185 (not told apart)"). Long lines across squares are backstitch for the
backstitch row whose key line has their ink; if several backstitch rows share one ink they are left
out and said. The read box is the drawn design (stitched squares), not the empty ruled margin.
Result: the §2–3 shape with `source: 'drawn-pdf'`, `how[k] = 'shape' | null`, `keyMasks` (per key row,
the mask string or null), `keyPage`. **Colours:** when the key draws a colour swatch beside the symbol
box (tea time, gardening), each thread takes it (`hexFrom: 'pattern-key'`, a backstitch row too);
otherwise "not known" (`hexFrom: 'none'`). The check is "unchecked" (these keys print no counts).
Backstitch rows: whatever the key draws in its Backstitch column at the row's middle (solid, dashed or
dotted line, or a bar); rows sharing one ink are left out, and the warning names them. Chart lines drawn
twice the grid's width or more are backstitch even where a piece stays inside one square (so they no
longer spoil that square's symbol). When the key's numbers are not text at all, the warning says so:
"the key's thread numbers are not text in this PDF (drawn as outlines or a picture), so its symbols
cannot be tied to them".
Measured (after data's margin fix, 2026-11-25): new home 61 × 58 (the drawn design; the pattern states
72 × 66, said), 7 of 8 threads, 17 of 1,901 squares not sure, 101 backstitch steps. **0401 (■)**: no
square on the chart is drawn with its shape (the 192 filled marks are all round, ●, = 0001), so it is
used only as backstitch there; nothing to match. Monarch 63 × 42, 7 of 7, 17 not sure, 30 steps. Tea
time 54 × 53, 9 of 10 (colours from the key), 11 not sure. Gardening 54 × 53, 8 of 8, 28 not sure.
Not read (said): holiday and Halloween samplers, whose key numbers are outlines. Pure core:
`drawnChartFromPages(pages, key, opts)` (pages as §2–3 with `items` = every text item).

## 4. Fixture ledger (BUILT; `test/xstitch.fixtures.html`, "Magazine symbol charts")
Every wave K cross-stitch fixture has key assertions (Anchor ×6, FQS ×4, WOCS ×8) and the WOCS ones a
`readSymbolChart` run with a ledger. Numbers in `docs/wave-l/xs-core.md`.

## 5. Charts split over pages (BUILT for vector symbol charts)
Each page's ruler numbers (printed on grid lines above and beside the grid; magazine rulers count
out from the centre arrows both ways, plain ones from 1) place it in the whole chart. A page with
column numbers but none down its side takes its rows from a page whose ruled grid starts on the same
line. Pages that cannot be placed are **not guessed**: the fullest page is read alone and a warning
says which pages could not be placed. The overlap printed on both pages is compared square by square
(`join.overlap`, `join.conflicts`); `join.sizeOk` compares the joined size with the stated size.
**A one-page chart is never a join candidate** (`join.joined` is false and there is no join warning;
asserted). **xs-core's join entry points and cancel:** `readSymbolChart(doc, { signal })` checks the
signal (`{aborted}` / `{cancelled}` / an AbortSignal) before every page and rejects with
`name: 'AbortError'` (asserted); `joinCharts` / `quadrantLayout` are pure and synchronous (no
pages read). The "Join the pages" offer on picture pages and its long run are the picture path
(`XSRead.readTiles`, called from `app-xstitch.js`), not these: see "For the owner of" in
`docs/wave-l/xs-core.md`.
Measured: teatime clock (2 pages) → 128 × 128 = the stated size, 541 overlapping squares all alike;
animals (2 pages) → 125 × 81 (the fixture note's 81 × 125); kawaii (2 pages) → 97 × 99 (stated
98 × 99: said). For xs-read's picture path: `layoutTiles(tiles)` needs `tile.rulers = { cols:[{v, line}],
rows:[{v, line}], gridTop }` in tile cells; the same rule (V-shaped rulers signed from the centre) is
internal today; ask if you want it exported.

## 6. Parity data (BUILT, pure)
- `colourProgress(data, { perHour, remaining }) -> [{ i, label ('DMC 310 · Black'), name, brand, code,
  kind, colourKnown, hexFrom, placeholder, fromKey, done, total, left, pct, pctText, complete,
  skeins:{ low, mid, high, text:'≈ 2–3 skeins' } | null, skeinsLeft:{ …, text:'≈ 1 skein still to stitch' } | null,
  time:{ sec, text:'≈ 3 h 20 min at your pace' } | null }]`. Skeins always ≈; time only when `perHour`
  (stitches an hour, e.g. from `Store.pace`) is given: opt-in. Backstitch / knot rows count their steps,
  no skeins.
- **THE skein number to show and to shop by: `colourProgress(d)[i].skeins.buy`** (and
  `skeinsLeft.buy` for what is still to stitch), the same number as `skeinPlan({…}).mid` / its
  "(buy N)". It is the middle of the range `low`–`high`, not the top: `high` assumes the worst
  published yield. Assumes an 8 m skein of 6 strands, the colour's own strand count
  (`palette[i].strands`, else `strandsDefault`), the fabric's count and over-one / over-two, and 20 %
  waste; it is always "≈". Show the range only as the explanation ("≈ 56–125, buy 84").
- `timeText(sec)` → '≈ under a minute' · '≈ 45 min' · '≈ 3 h 20 min' · '≈ 5 days of stitching'.
- `projectSummary(data) -> { lines:[{ label, value, sure:'yes'|'approx'|'no'|null }], text }`: Read from
  (an OXS chart file / a PDF / a photo / a picture of a chart / made in the app / the sample chart +
  file name), Chart (w × h), Threads (per brand), Colours (per source: "colour from the DMC list (≈ on
  screen)", "colour of the DMC thread the pattern names as its equivalent (≈)", "colour from the
  pattern's own key", "colour not known"), Equivalents, Check against the key, Not sure yet
  (placeholders), Also on the chart (backstitch / knots / fractionals), Fabric, Notes from the import.
- `milestoneState(data) -> { pct, quarter, colours:[i], pages:[pageIndex], finished }`;
  `newMilestones(before, after, data) -> [{ id, kind:'firstColour'|'colour'|'page'|'quarter'|'finish', text }]`.
  Keep the state before a mark, compute after, celebrate what comes back (each once). The finish
  replaces everything else in that step ("Every stitch is done.").
- `sample() -> craftData` (normalized): a generated 40 × 40 strawberry, six DMC cross colours with
  printed counts (the check reads exact), 13 backstitch steps, 2 French knots, 14-count aida,
  `source: { kind:'sample', check:{ verdict:'exact' } }`. For "Try a sample" (shell-ux / xs-ux): create a
  project with `craftData: XStitch.sample()` and a title such as "Sample: strawberry". Nothing copyrighted.
- `templateFromProject(project)` (wave K, registered as the craft's `template.fromProject`) is the
  template seed: it keeps the chart, palette (with `hexFrom` / `alt`), backstitch / knots / fractionals,
  fabric, pages and notes; it clears progress, parking, the current place and goals. Asserted.
- `normalize` accepts `source.kind: 'sample'`.

## 7. Renderer (`XSRender`, BUILT; `XSRender.WAVE_L === 1`)
- Backstitch, knots and beads read from a PDF are drawn from `chart.back / knots` exactly as OXS ones
  (`XSRender.model(XStitch.sample())` carries them; asserted).
- `XSRender.warmUp({ delayMs }) -> Promise<{ ms, parallel, webgl }>`: compiles the three shader
  programs once in a throwaway 1 × 1 context at idle (requestIdleCallback; with
  KHR_parallel_shader_compile off the main thread), so the first stitched view does not pay the
  ~1–2 s first compile. Call it once when the cross-stitch project screen is first shown (or at app
  idle when a cross-stitch project exists). Idempotent.
- `XSRender.benchmark({ size: 160, frames: 40, remember: false }) -> Promise<{ verdict:'smooth'|'ok'|'simple',
  title, text, detail, frameMs, p95, firstOpenMs, tapMs, webgl, remembered }>` for Settings ("Test the
  stitched view on this device"): show `title` + `text` + `detail` (e.g. "Smooth — The stitched view runs
  smoothly on this device. ≈ 1 ms a frame (slowest 6 ms) · first open ≈ 31 ms · a tap ≈ under 1 ms").
  Takes about a second; draws off-screen; leaves nothing behind. `remember: true` stores `'simple'` when
  the verdict is simple (else clears to automatic).
- **Automatic fallback**: frames that stay above `XSRender.SLOW_FRAME_MS` (50 ms) over three 20-frame
  windows while the page is visible first drop the drawing resolution to 1×, then remember the simple
  view for the device and report status `'slow'` once (message: `STATUS_MSG.slow`). It never switches in
  the middle of stitching; the next mount opens in the simple view and reports
  `{ status:'fallback', chosen:true, message:'Showing the simple stitched view (chosen for this device).' }`.
  `mount(…, { force3d: true })` ignores the preference; `autoSlow: false` turns the check off.
- `XSRender.preference() -> 'auto'|'simple'|'stitched'`, `XSRender.setPreference(v)` (per device,
  localStorage `thready.xsRenderPref`; blocked storage = 'auto'). A Settings choice "Stitched view:
  automatic / always simple / always stitched" maps to these.
