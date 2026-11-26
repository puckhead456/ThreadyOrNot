# API: the data layer (wave L, data worker)

Owner of the non-knitting regions of `js/store.js`, `js/blobstore.js`, `js/zip.js`, `js/pdftext.js`,
`js/diagram-geo.js`, `js/diagram.js`. Wave K's contract (`docs/wave-k/api/shell-data.md`) still
holds; everything below is additive. **Feature-detect every name** (`typeof Store.listSnapshots ===
'function'`) and degrade quietly. Every new project / settings field is present only once used,
so an existing user's state loads unchanged.

Status per section: **LIVE** (in the file, asserted), **BUILDING** (signature fixed, landing),
**PLANNED**. The changelog at the bottom says what moved.

---------------------------------------------------------------------------------------------------
## 1. Safety copies (rolling snapshots in IndexedDB, no backup file needed) — LIVE

The store keeps copies of the small state (everything in localStorage: projects, templates,
settings, profile; heavy chart data is referenced, see below) in BlobStore under `snap:<id>`
(never under `p:`, so no sweep touches them). Taken by itself: at most once every 5 minutes after
a change has been saved, when the page hides, before an import / restore, and before a second tab's
change replaces one of ours. Kept: the newest 10, plus the newest of each of the last 7 days.

```js
Store.listSnapshots() → Promise<[{
  id, at: ms, reason: 'auto'|'hide'|'import'|'restore'|'otherTab'|'manual',
  label: 'Today 14:05' | 'Yesterday 21:40' | 'Tue 12 Nov 09:15',   // plain words, local time
  when: 'Today 14:05',                     // the label is the copy's own words when it has some (otherTab)
  projects: n, bytes, names: ['Bunny', …]  // up to 5 names, for the row's sub-line
}]>                                         // newest first
Store.takeSnapshot(reason = 'manual') → Promise<snapshot row | null>
Store.previewSnapshot(id) → Promise<{
  at, label,
  projects: [{ id, name, craft, change: 'restore'|'bringBack'|'same'|'keep',
               words: 'Goes back to how it was (Row 12 → Row 9)' | 'Deleted since: comes back' |
                      'No change' | 'Made after this copy: kept as it is',
               updatedAt, localUpdatedAt, chart: 'asThen'|'asNow'|null }],
  counts: { restore, bringBack, same, keep }
}>
Store.restoreSnapshot(id, { projectId?: string,          // one project only
                            projects?: { [id]: 'restore'|'skip' } }) → Promise<{ restored: n }>
Store.deleteSnapshot(id) → Promise<boolean>
```
- A restore is itself undoable: `Store.canUndoImport()` / `Store.undoImport()` take it back (it
  goes through the same pre-import copy as a backup restore). Settings are never restored from a
  safety copy (they are this device's).
- Projects made after the copy are kept (`change: 'keep'`); a restore never deletes anything.
- `chart: 'asNow'`: a heavy chart revision the copy points at has since been cleaned up, so that
  project's chart (cells / progress) stays as it is now while everything else goes back; the
  preview says so (`words` ends "· chart stays as it is now").

## 2. Backups a friend can rely on — LIVE

```js
Store.backupFacts() → {
  lastBackupAt: ms | 0, never: bool, daysAgo: n | null,
  changedSince: n,               // projects created or changed after the last backup
  changedNames: ['Bunny', …],    // up to 5
  daysWorkedSince: n,            // = backupStatus().days
  words: 'Last backed up 3 days ago · 2 projects changed since' | 'Never backed up'
}
Store.exportThready(opts) (exists) → manifest gains:
  manifest.app/appVersion/writtenAt (exist), counts: { projects, templates, images, heavyFields, marks },
  sizes: { backupJson, images, total },  check: { backupJsonHash: 'h…', projects: [{ id, name, updatedAt, hash }] }
Store.readBackupFile(file) (exists) → result gains
  integrity: { ok: bool, checked: bool, problems: ['3 page pictures listed in the file are missing or damaged; the rest restore normally.', …],
               note?: 'This file has no list of its contents, so it could not be checked. …' }   // a .json file has no integrity
Store.previewImport(text, pages) (exists) → each project row gains
  change: 'new'|'newer'|'older'|'same',   // the file's copy against this device's
  words: 'Not on this phone yet' | 'The file's copy is newer (changed today at 14:05 | yesterday at 21:40 | 12 Nov at 09:15)' | 'This phone's copy is newer' | 'Same as on this phone'
Store.importJSON(text, { only: projectId }) // restore ONE project from a file: everything else skipped, settings skipped
Store.exportJSONComplete() → Promise<string>        // exportJSON after hydrateAll: never leaves a chart behind
Store.exportProjectJSONComplete(id) → Promise<string|null>
```

Persistent storage (phones evict site data):
```js
Store.persistInfo() → Promise<{ supported: bool, persisted: bool|null, granted: bool, askedAt: ms|0 }>
Store.askPersistIfSensible() → Promise<bool|null>   // asks only at a sensible moment: after the first
   // real work (a project with progress, an import), at most once a week while not granted;
   // resolves the answer, or null when it did not ask. The store calls it itself after an import;
   // the shell should call it after a backup and after the first finished row (app.js already
   // calls Store.requestPersist() there, which still works).
```

## 3. Storage that explains itself — LIVE

```js
Store.storageReport() → Promise<{
  total, quota, usage, persisted, nearlyFull: bool,          // bytes; quota/usage null when unknown
  local: bytes,                                               // localStorage
  kinds: { pages, charts, photos, history, safety, other },  // bytes in IndexedDB by kind
  projects: [{ id, name, status, bytes, kinds: { pages, charts, photos, history, other } }],  // biggest first
  free: [{ id: 'finishedPages'|'orphans'|'oldSafety'|'importUndo', label, bytes, count, safe: bool, note }]
}>
Store.freeSpace(id) → Promise<{ freed: bytes, count }>      // 'finishedPages': the page pictures of
   // finished projects (the pattern text, counts and charts stay); 'orphans': pictures of projects
   // that no longer exist; 'oldSafety': all safety copies but the newest 3; 'importUndo': the
   // pictures kept to undo the last import (Undo import then puts the text back but not those)
Store.spaceCheck(bytes) → Promise<{ ok: bool, free: bytes|null, words }>   // before a big write
Store.onStorageError(fn) (exists) → events now also carry
   { where: 'localStorage'|'indexeddb', words: 'Your phone's space for this app is full. Your
     last change is on screen but not saved yet. Everything up to 14:05 is saved. …' }   // also on lastSaveError()
   plus one warning event while there is still room: { kind: 'nearlyFull', where: 'indexeddb', warning: true, words }
Store.storageWords(kind, where) → string                    // the same sentences, for the shell
```
Kinds by key: `p:<id>:chartpage:*` / `page:*` → pages; `p:<id>:heavy:*` → charts; `photo` /
`fitphoto` → photos; `marks` → history; `snap:*` → safety.

## 4. Speed — LIVE
- Writes are debounced 150 ms and flushed by the store itself on `pagehide` and on
  `visibilitychange` → hidden (the shell's own flush stays; both are cheap).
- `Store.perf()` → `{ loadMs, parseMs, normalizeMs, projects, bytes, lastWriteMs, writes }`
  (measured numbers the shell may show in a debug row; nothing to do).

## 5. Two tabs — LIVE
```js
Store.setConflictPolicy('merge' | 'ask')   // default 'merge'
```
- **'merge'** (default): when another tab saves while this one has unsaved work, the two are
  merged project by project. A project only one tab changed takes that tab's copy, silently. A
  project BOTH changed keeps the newer change; the other version is saved as a safety copy
  (reason `'otherTab'`) and `Store.onMerge(fn)` fires `{ kept: [{ projectId, name, from:
  'thisTab'|'otherTab' }], offered: [], words: 'Bunny was changed
  in another tab too. This tab kept the newer change; the other one is in Safety copies.' }`.
  Settings and templates: the tab that changed them wins.
- **'ask'**: wave 1's conflict bar (`onConflict` / `resolveConflict`), unchanged.
- Presence: `Store.markOpen(projectId | null)` (call on opening / leaving a project screen) and
  `Store.openElsewhere(projectId) → bool` ("This project is open in another tab too").

## 6. History that reads like sentences, and redo — LIVE
```js
Store.undoLabel() → string | null      // what Undo would undo: 'Finished row 14 on Body',
                                       // 'Changed size to M', 'Marked 12 stitches of DMC 310', …
Store.undo() (exists) → true / false; then Store.lastUndone() → { label, projectId } | null
Store.canRedo() / Store.redo() → bool / Store.redoLabel() → string | null
Store.journal(projectId, { since?: ms, limit? = 50 }) → [{ at, label, n?, unit?, part? }]   // newest first
Store.today(projectId) → { counts: { stitch: 120, row: 4 }, labels: ['Finished row 14 on Body', …],
                           words: 'Today: 4 rows, 120 stitches' }
```
`Project.journal` (present once used, ≤ 200 entries): one line per counted action, merged while
the same kind of work continues ("Marked 12 stitches of DMC 310" grows to "Marked 40 …").
A craft that wants its own wording passes `label` to `Store.counted({ …, label })`.

## 7. 3D quality per device — LIVE (`js/diagram.js` 1.9.0, `test/diagram-quality.test.html`)
```js
Diagram.quality.get() → { tier: 'high'|'mid'|'low'|'simple', frameMs, submitMs?, verts?, at, source: 'measured'|'chosen' } | null
Diagram.quality.set('high'|'mid'|'low'|'simple' | null) → record | null   // the "Looks slow? Use the simple view"
   // switch (source 'chosen'; a measurement never overwrites it); null forgets it (measure again)
Diagram.quality.measure(handle, { ms: 1000 }) → Promise<{ tier, frames, frameMs, frameP90, submitMs, verts } | null>
   // draws the real model, turning, for about a second; picks a tier; remembers it on this device
   // (localStorage 'thready.3dQuality': the phone's, never in a backup). Never blocks the counter:
   // it only watches frames (a tap during it is handled at once, asserted). tier null when no frame
   // was drawn (a hidden page): then nothing is stored. Call it once, on the first open of a 3D view
   // when get() is null, e.g. `if (!Diagram.quality.get()) Diagram.quality.measure(handle)`.
Diagram.quality.pick(frameGapsMs[], submitMs[]) → tier   // pure: median of the slower of the two;
   // ≤ 22 ms high, ≤ 34 mid, ≤ 60 low, else simple
Diagram.quality.budgets(tier) → { budgetK, maxTier, pieces, bake, flat }
Diagram.quality.onChange(fn) → unsubscribe
Diagram.mount(canvas, { quality?: tier })            // default: the remembered tier ('high' when none)
handle.benchmark({ ms }) → Promise<same as measure, nothing stored>
handle.setQuality(tier) → { ok, remount }            // remount: true when entering / leaving 'simple'
   // (a canvas keeps the kind of context it first had): destroy and mount a fresh canvas
handle.getStats().quality → { tier, budget, maxTier, bake }
handle.getStats().setMs → { normalize, build, fit, geoReused }   // the last setModel, in ms
```
Tiers: high = as before; mid = 60% of the vertex budget, relief ≤ 'high'; low = 35%, relief ≤
'mid', no bake, whole garment at 45% of its 140k, and a single big piece drawn with fewer slices a
round; simple = no WebGL (the flat outline, status `'simple'` with the message "Showing the simple
view. You can switch 3D back on in Settings.").
Measured headless (SwiftShader): 6.1 ms a frame on a 300-round part (326k vertices) → 'high'.
Low tier: whole pullover and pieces board under 63k vertices, the 300-round part under 56k.
Context loss: `lost` reported, a tap while lost does not throw, `restored` reported, rebuilt and
drawn again (asserted with WEBGL_lose_context).

## 8. Samples — LIVE
```js
Store.createSample(craftId, { name, emoji, craftData, checklist?, parts? }) → project
   // idempotent: a second call for the same craft returns the existing sample
Store.sampleFor(craftId) → project | null
Store.isSample(projectOrId) → bool                   // Project.sample = craftId (present only on samples)
Store.removeSample(craftId | projectId) → Promise<bool>  // the project, its undo steps and its
                                                         // IndexedDB entries; no safety copy is taken
Store.removeSamples() → Promise<n>
```
Samples never count toward "changed since the last backup" and never trigger the backup card.

## 9. Templates over 256 KB — LIVE
A template whose craftData is over `Store.TEMPLATE_CRAFTDATA_MAX` is no longer refused: its
craftData moves to BlobStore (`t:<templateId>:craftData:<rev>`), and localStorage keeps a pointer.
```js
Store.whenTemplateReady(id) → Promise<'ready'|'missing'>   // call before createProject({ templateId })
Store.templateState(id) → 'ready'|'loading'|'missing'
```
`createProject({ templateId })` on a template still loading throws `Error('That template is
still loading. Try again in a moment.')`. Backups carry template data inline as before.

## 10. PdfText: progress with words, real cancel, plain failures — LIVE (`js/pdftext.js`)
```js
PdfText.extract(file, { onProgress(page, total, info), onStatus(info), signal })
handle.extract({ … same … })
info = { stage: 'opening'|'reading'|'checking'|'done', page, total,
         words: 'Opening the PDF' | 'Reading page 3 of 12' | 'Checking the pages' | 'Done' }
```
- **Streaming results** (`onPage`, for both `PdfText.extract` and `handle.extract`):
  ```js
  onPage({ page, total, lines: ['…'], text, ocr: bool, provisional: true })
  ```
  fires as soon as each page is read, in page order, before the next page starts (asserted). A
  craft can run its own reader on that page's text and show what it found ("Found 12 rounds so
  far…"); for page structure, call `handle.layout(page)` from inside `onPage` on an open handle.
  **Provisional**: the cross-page passes run once the last page is in (running heads and footers
  dropped, a font that flips case re-read, words hyphenated over a line end joined), so a
  page's lines can include a running head ("Snor the Sleeping Bear 3 of 6") that the final
  `text` leaves out. Keep the final result; treat streamed pages as a preview.
- The work yields to the browser between pages (a message, not a timer), so scrolling never waits
  on more than one page.
- A cancel (`signal.cancelled = true` or `AbortController.abort()`) stops at the next page and
  destroys the document (the pdf.js worker's memory is released).
- Errors carry `err.code`: `'password'` ("That PDF is locked with a password. Open it in a PDF
  app, save a copy without the password, and import that."), `'damaged'` ("That file is damaged
  or isn't a PDF."), `'scanned'` ("That PDF has no text in it: its pages are pictures."),
  `'cancelled'`, `'unreadable'`; `err.words` is the sentence to show.

## 11. For the counter (counter-ux asks) — LIVE

**Where a row target came from.**
```js
Store.targetInfo(part) → { rows: n|null, source: 'pattern'|'estimate'|'user'|'unknown'|null,
                           words: 'from the pattern' | '≈ worked out by the app' | 'you set this' | '' }
Part.targetSource = 'pattern' | 'user'   // present only once known; set by the import, a project
   // made from a template, applySuggestions, a size change (pattern) and updatePart (user; pass
   // `{ targetRows, targetSource: 'pattern' }` when the editor re-applies the pattern's number).
   // 'estimate' is worked out (Store.targetApprox); a part from before wave L reads 'unknown'.
```

**Notes that belong to a round / row.**
```js
Part.rowNotes = [{ id, row, text, at, key?, keep? }]      // present once used, ≤ 300 a part
Store.rowNotes(part, row, { key? }) → [note]              // cheap; a note made with `key` (knitting's
   // stable row id) is found by that key only, so stretch renumbering never strands it
Store.addRowNote(projectId, partId, row, text, { key?, keep? }) → note | null   // one undo step
Store.editRowNote(projectId, noteId, { text?, keep?, row? }) → note | null       // '' text removes it
Store.removeRowNote(projectId, noteId) → bool                                    // one undo step
```
Backups carry them (they live on the part). A template keeps the notes marked `keep` ("keep for
next time"); a project made from it gets them with fresh ids. The undo label reads "Added a note
to row 7 of Body". The free-text placing note per part is unchanged.

**Knitting's stable row id.** Pass it as `key` both when adding (`addRowNote(…, { key })`) and
when looking up (`rowNotes(part, row, { key })`): a note made with a key is found by that key
only, wherever a re-planned stretch moved the row; a note made without one is found by number.

**3D after a row tap — LIVE, nothing to call.** Keep calling `Store.diagramModel(part, project)`
then `handle.setModel(model)`: both are now incremental. `Store.diagramModel` keeps each row's
`expand` answer and its stitch records while what produced them is unchanged (crochet), and the
renderer reuses the layout and every unchanged round. Measured on a 300-round part at row 150
(`test/diagram-quality.test.html` group 6): **Store.diagramModel 46.8 → 2.2 ms, setModel 44.9 →
1.1 ms** (2 chunks rebuilt of 300, layout reused); the model equals a fresh build (asserted, with
colour changes too). With ~3 ms in all there is no idle rebuild left for a stitch tap to wait on,
so the counter can drop its one-frame deferral if it likes. Knitting still rebuilds (its records
are decorated further); a knitting row tap is the next one to measure.

---------------------------------------------------------------------------------------------------
## Changelog
- 2026-11-24: sections 1–6, 8–10 LIVE (store-safety 586 / 0, pdftext 183 / 0); §11 (counter-ux
  asks) added; corrections: `onMerge().offered` is always `[]` (the copy lands a moment later:
  find it in `listSnapshots()`, reason `'otherTab'`); storage-error events carry `words` (no
  separate `kept`); `persistInfo` has `granted`; `perf()` has `writes`, no `lastTapMs`; the store
  asks for persistence after an import only (the shell asks after a backup).
- 2026-11-19: first publish (contract). Sections land in the order 1, 2, 5, 6, 8, 3, 4, 9, 10, 7.
- 2026-11-24 (later): §7 LIVE (quality tiers, benchmark, simple view, context loss proven);
  §11 LIVE incl. the incremental row-tap model (46.8 + 44.9 ms → 2.2 + 1.1 ms on 300 rounds) and
  knitting's stable row key for round notes.
- 2026-11-25: §10 gains `onPage` (each page's text as it is read, provisional; shell-ux's ask).
