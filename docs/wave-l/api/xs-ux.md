# API: xs-ux (cross-stitch screens), wave L

Status: LIVE in `js/app-xstitch.js` / `js/app-xstitch-extras.js`. Everything below is additive to
`docs/wave-k/api/xs-app.md` and `docs/wave-k/api/xs-extras.md` (nothing renamed).

## On the craft def (`App.registerCraft`), for shell-ux
```js
def.menuItems(p) -> [{ id, icon, label, sub, group, top?, order?, run }]
   // group ∈ work | pattern | share | tools (shell-ux.md §3); `top: true` on Chart and Floss list
def.sample() -> { name: 'Sample: Strawberry', emoji: '🍓', craftData, checklist }   // ≈ 2 KB, synthetic
def.faq      // 16 entries [{ q, a, topic, craft: 'crossstitch' }]
def.history(body, project, ctx)
   // NEW: renders the cross-stitch History (total, milestones with dates, stitching sessions).
   // Please call it from openHistorySheet when the project's craft def has it, instead of
   // "No completed rows yet." (which is what every chart shows today).
def.copy.importLabel = 'Add your pattern'; def.copy.importSub = 'A PDF, a picture of the chart or key, or an .oxs file'
   // please use these for the ⋯ import row when a craft gives them
```
The tour `crossstitch` now carries `craft: 'crossstitch'` and `optional: true` on steps that may be absent.

## Craft settings this module keeps (`Store.craftSettings('crossstitch')`)
- `seenHints`: `{ [id]: 1 }` — once-only first-use sentences (`tool-tap|tool-paint|tool-block|tool-page`,
  `stitchmode`, `tapbutton`). Galleries / tests set them to keep screenshots quiet.
- `milestones`: `{ [projectId]: { pct25?, pct50?, pct75?, page<N>? : timestamp } }` — said once each.

## Test hooks (`XStitchApp.__test`, test pages only)
`importHave(data) -> { line, next, key, chart, counts, pages }`, `workCap(entry)`, `sampleChart()`,
`keyCellWords(x, y)`, `toolHint`, `milestoneMemo(projectId, patch?)`, `historyInto(body, project)`,
`openImportSheet(projectId)`, `setPickImage(fn) -> old` (swap the device's picture chooser: `fn(cb)` calls
`cb(file)`).

## Round 2 additions
- Palette entries from any key path now keep xs-core §1's `hexFrom`, `alt` / `altFrom`, `fromMaterials`,
  `brandPrinted` (`carryKeyMeta`), and a printed non-DMC brand is never turned into DMC (`brandOf`).
- `renderPages(projectId, handle, key, line, regions)` runs as one background job per device: the import
  sheet closes at once, and `.xs-pagejob` on the project screen shows the words, the bar
  (`role=progressbar`, `aria-valuetext` = the words) and Stop. A pdf handle with `__xsKeep = true` is not
  destroyed when the import sheet closes (renderPages destroys it when done). `renderPage` gets
  `{ maxWidth, signal }`.
- The read review: `.xs-read-size` (on the review, not in "Adjust the read"), `.xs-size-note` shows
  `sizeCheck.detail` (`.is-off` when it disagrees; Use then loses `.primary` and gains `.xs-size-demoted`).
  A typed size or a dragged crop goes through `XSRead.reread` when present (status ends "Read again in 0.4 s.").
- Test hooks: `pageJobWords(job)`, `renderPages`, `brandCode(e)`, `colourSource(e)`, `altLine(e)`,
  `carryKeyMeta(out, e)`, `plainWarning(text)`, `handlePdfText(...)`, `highContrast()`, `viewImage()`.
- `test/xstitch-app.test.html?real=1[&files=a.pdf,b.pdf]` walks real PDFs from `tmp-pdf/` through the
  import zone and writes what each review said as notes (a looking tool; not in the default run).

## Gallery cards added (`test/xstitch.gallery.html`)
`empty`, `import`, `importkey`, `sample`, `hint`, `contrast`, `pagejob`, `brands`; sizes now include
`320x568`, `812x375`, `1280x800`.

## Round 4
- Every `XSRead.read / reread / detect / readTiles`, `XSKeyRead.read`, `XStitch.extractGrid /
  readSymbolChart / readDrawnSymbolChart` call gets an `AbortSignal`: per run in the read and key sheets
  (Cancel reading, `.xs-read-stop`; closing aborts), per import sheet for everything it starts
  (`abortImportCtls()` on close).
- `runGridBeta(handle, key, box, onUse, reader)` with `reader` = `'grid' | 'symbols' | 'drawn'`.
- The join is offered only when `tilePages(cands, b).length >= 2`; `readTiles` `one-page` reads that page.
- Gallery card `walk` (`&file=<tmp-pdf name>&step=review|read|symbols|join`): a real file through
  "Add your chart" in a phone frame (read at runtime, never copied).
- Hooks: `openSummarySheet(id)`, `ornamentsOf(res, palette)`.
