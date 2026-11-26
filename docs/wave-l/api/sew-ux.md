# API: sew-ux (wave L) — `window.SewingApp` additions

Owner: sew-ux. Files: `js/app-sewing.js`, `css/sewing.css`, `js/app-sewing-extras.js`,
`css/sewing-extras.css`. Everything in `docs/wave-k/api/sew-app.md` still holds; this adds.
`SewingApp.version` is now `'1.1.0'`. Feature-detect every name.

## New public hooks
```js
SewingApp.readySteps(p) → [{ key: 'size'|'shop'|'print'|'cut'|'mark', label, sub, state: 'todo'|'done'|'skip', auto }]
     // the Get ready stages that apply to this project (a quilt has no size / mark; a bag no size)
SewingApp.prep(p) → { started, ready: { key: 'done'|'skip' }, alt: { cuttingRowId: 'yes'|'no' } }
SewingApp.prepInCraftData() → bool   // true once sew-engine's normalize keeps craftData.prep (see below)
SewingApp.cutSkipped(p) → { rowId: true }   // version-only cutting rows ("Curvy size only") the sewist is not making (and their subcuts)
SewingApp.cutTotals(p) → Sewing.cutTotals over the rows this make needs (alternatives chosen once)
SewingApp.stepPhotos(p, stepId) → Promise<[blobKey]>   // the sewist's own photos on a step
SewingApp.summaryLine(p) → '3 of 8 steps done · size 42 · 12 of 20 pieces cut'
SewingApp.openSheet(id, projectId, opts)   // new ids: 'ready' | 'note' ({step}) | 'drawing' ({step}) | 'finished'
```

## Craft definition (for shell-ux)
- `def.sample()` → `{ name: 'Sample: Tote bag', emoji: '👜', craftData, checklist }` (synthetic text,
  parsed by `Sewing.parse` + `toCraftData`; 7 steps, 4 cutting rows, a 2-row fabric table, notions).
- `def.template = { fromProject, blank }`: keeps the pattern (steps, cutting, notions, fabric, size
  chart, seam allowance, source text), the size chosen, alterations, fitting log, machine settings
  and fabric prefs; clears progress, page / drawing / swatch blobs and the quilt model.
- `def.menuItems(p)` items carry `id`, `group` and `sub` (shell-ux §3). Groups: `work` (Get ready),
  `pattern` (Pages, Pattern sheet, Size & alterations, Fabric and shopping list, Words in this
  pattern), `tools` (Cutting board, Quilt top, Quilt calculators, Fabric colours, Press and fuse
  timer, Machine settings), `project` (Fitting log).

## Stored data
- `craftData.prep` = `{ started: bool, ready: { size|shop|print|cut|mark: 'done'|'skip' }, alt: { <cutting row id>: 'yes'|'no' } }`.
  **For sew-engine**: please keep it in `normalize` (shape above; keys of `alt` ≤ 80 chars, values ≤ 60).
  Until it is kept, the app stores the same object in `Store.craftSettings('sewing').prep[projectId]`
  (probed once with `Sewing.normalize({prep:…})`), so nothing is lost either way.
- Step photos: BlobStore `p:<projectId>:stepphoto:<stepId>:<time36>` (JPEG, longest side 1280).
- The finished make: BlobStore `p:<projectId>:made`.
- One-time tips: `Store.craftSettings('sewing').tipsSeen = { sewModeKeys: true }`.

## CSS hooks (`css/sewing.css`)
`.sw-ready` (the Get ready card on the step screen, in place of the progress strip until started),
`.sw-ready-stage.sw-ready-done|skip|todo`, `.sw-ready-sheet`, `.sw-ready-item`, `.sw-ready-main`,
`.sw-ready-done`, `.sw-ready-skip`; `.sw-alt-box` / `.sw-alt-chip` (cutting alternatives),
`.sw-cut-alt-off`; `.sw-photo-strip`, `.sw-photo-thumb`; `.sw-explain-sheet`; `.sw-missed-fix`;
`.sw-bar-note` (the Note button in the bottom bar).

## Round 2 (2026-11-24)

### `tools/headless-shot.sh` (owner: sew-ux) — real-time headless screenshots for every worker
`WAIT_TITLE=ready: bash tools/headless-shot.sh <url|test/page.html?…> <out.png> [width height]`, or
`bash tools/headless-shot.sh --list <file> <outdir>` (lines `name|url|width|height`, one browser for the batch).
Real time over the DevTools protocol (IndexedDB, WebGL, pdf.js, workers all run), exact viewport
(phones under 500 px work), `--mute-audio`, its own throwaway profile, browser tree killed and profile
deleted at the end. Waits for `WAIT_TITLE` (title prefix; "failed" ends it too) or `WAIT_SELECTOR`, else
the load event; `TIMEOUT` (s, default 120), `SETTLE` (ms, 300), `SCALE`, `PORT` (8766), `CHROME`.
Prints `name : <title> <body[data-report]>` per shot. PNGs go to your own temp dir, never the repo.
The sewing gallery's `card=real&pdf=<tmp-pdf fixture>&stage=…` imports a real booklet through the
import sheet's own drop zone (stages: review, step, ready, cutting, size, board, quilttop, menu, work,
sheet / addsheet / sheetreview with `&sheetpdf=`; `&pages=0`, `&meas=b,w,h`, `&at=`, `&w=`, `&h=`).

### Craft definition
- `def.history(body, project, ctx)` → true: "Where it stands" (steps, pieces cut, units, size,
  fitting changes), then day by day from `Store.journal` (steps as "Finished step 4: Sew the darts…",
  cuts as "Cut 2 × Front", units as "Made 3 × Unit 2a") and dated fitting-log entries.
- `def.copy.importLabel` "Import the instructions", `importSub` "The booklet PDF, or paste a web page; add the pattern sheets later".
- Step journal entries carry a label (`Store.counted({ …, label })`).

### Using sew-engine's data (feature-detected; lights up as it lands)
- **Choices** (`Sewing.altGroups` / `chooseAlt`, BUILT by sew-engine): the cutting list asks once
  "Regular size or Curvy size?" in the pattern's words (`.sw-alt-engine`, `[data-alt-group]`), says
  "counting “Regular size” for now" until chosen, writes `craftData.cutChoice` (one undo step);
  `SewingApp.cutSkipped` / `cutTotals` and the board follow it. Rows the engine grouped are never asked
  about again by the app's own per-row "Making it / Not making it" (kept only for rows the engine left alone).
- `craftData.prep` is kept by normalize now (`prepInCraftData()` true); a project whose prep sat in the
  craft settings moves into craftData on its next change.
- `Sewing.templateFromProject` / `Sewing.sample` are used when they exist; the app's own until then.
- **Unit picture**: when a unit carries `fig: { kind: 'crop', blobKey }` (kept by normalize), the big
  button shows it faint behind the count through `SewFigures.mountButtonPicture` (`.sw-unit-pic`).
  Nothing is guessed from the step's drawing. **For sew-engine**: supply `units[i].fig` to light it up.
- **Quilt top block by block**: the extras' quilt top already fills block by block from a `vector`
  model (`SewingApp.quiltModel` → `SewQuilt.progress` / `mount`); Harmony is still a `picture` model.

### Other
- Undo toasts say what came back ("Undone · …", from `Store.lastUndone()`).
- `.sw-ready` is a region: `button.sw-ready-head` ("Get ready · 0 of 4 ready ›") + `ul.sw-ready-stages`
  (`li` = "✓ Size" + `.sw-sr` ", done"). `.sw-sr`: inline visually-hidden text that keeps reading order.
- Empty step card after an import: `.sw-empty-acts` (`.sw-empty-pages` "Read the booklet’s N pages",
  `.sw-empty-steps` "Make or add steps"); a pattern-sheet file imported as instructions says so
  (`.sw-sheet-note`) and the card says to import the instructions next.
- The tape-up map in the pattern-sheet view no longer collapses to 0 px (`.sw-tape-host { flex: 0 0 auto }`).

## Round 3 (2026-11-25)
- Voice: the import sheet is titled "Add your pattern"; `def.copy.importLabel` "Add your pattern",
  `importSub` "The instruction booklet PDF, or paste a web page".
- Every sewing celebration goes through `ctx.milestone({ kind, text, project, n, of, name, celebrate })`
  (kinds: engine milestone ids, 'unit', 'half', 'group', 'project', 'all-cut', 'photo'); a craft-level
  `def.milestone` is not supplied (the texts are already sewing's own words).
- Reversible actions toast through `ctx.undoToast`.
- The import sheet's drop zone gets `onPages`: the open handle is kept and the page images render through
  `zone.progress(words, frac)`; the zone's Cancel (`zone.signal().cancelled`) stops them, keeping what was saved.
- `units[i].pic` (blob key `p:<id>:fig:…`, from `SewFigures.unitPictures` + `renderCrops` at import)
  shows as `.sw-unit-thumb` in the big button's corner (`.sw-step-btn.sw-unit-pic`).
- Gallery real card: `&made=N` marks the first N unit counters made; the report carries `captured`, `unitPics`.
