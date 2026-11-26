# Wave L: data (store, blobstore, zip, pdftext, diagram)

Contract: `docs/wave-l/api/data.md`. This file is the running report (kept current as I go).

## Baseline (2026-11-24, before my first edit; headless real time, other workers active)
| page | count |
|---|---|
| store-safety.test | 472 / 0 |
| backup.test | 229 / 0 |
| blobstore.test | 78 / 0 |
| templates.test | 159 / 0 |
| pdftext.test | 169 / 0 (2 skipped: heavy files) |
| pdftext.layout.test | 190 / 0 (1 skipped) |
| diagram.test | 284 / 0 |
| diagram-model.test | 527 / 2 (both wall-clock: "row 700 … under 60 ms" at 65 / 61 ms under load) |
| crafts.test | 164 / 3 (xs-ux's half-saved `XStitchApp.__test` / XSRead: not mine) |
| knit-counter.test | 405 / 0 |
| patterns.test | 1112 / 0 |

## Progress log
- 2026-11-19: API contract published (`docs/wave-l/api/data.md`).
- 2026-11-24: resumed; nothing of mine was mid-edit. Baseline above.
- 2026-11-24, step 1 (store): new section "Wave L (data …)" before the Public API in `js/store.js`
  plus small hooks (listed below). store-safety **586 / 0** (+114), backup 229, templates 159,
  pdftext 183 / 0 (+14), `pdftext.test?measure=1&heavy=1` 190 / 0.
- step 2 (pdftext): stage words, a yield between pages, cancel codes, error codes/words.
- step 3 (counter-ux asks 1 and 2): `Store.targetInfo`, round notes. Ask 3 (incremental 3D row
  update) is next with the 3D quality tier.

- step 4 (3D, `js/diagram.js` 1.9.0 + the diagram region of `js/store.js`): quality tiers per
  device with a one-second self-check, the simple view, context loss proven, low-tier budgets;
  the row tap made incremental (store memo + renderer reuse). New page
  `test/diagram-quality.test.html` **29 / 0**; diagram.test 284 / 0; diagram-model 528–529 (the one
  red is the 60 ms wall-clock budget, red in the baseline too); backup.test **241 / 0** (+12).
- counter-ux round 2 asks: the stable row key for round notes was already in (`key`), now
  documented; the row-tap rebuild is gone (≈ 3 ms in all), so no idle rebuild is left to slice.

## What a user gets now that they did not (store / pdftext)
- **Safety copies.** Without ever making a backup, the phone keeps the last 10 states of their
  projects (plus one a day for a week) in IndexedDB; "oh no" has an answer: a preview that says,
  per project, "Goes back to how it was (Row 6 → Row 2)", "Deleted since: comes back", "Made after
  this copy: kept as it is", and a restore (all, or one project) that is itself undoable.
- **Two tabs no longer stop with a bar.** A project only one tab changed is taken silently; a
  project both changed keeps the newer change and the other one goes to Safety copies, with a
  sentence the shell can show. The old bar is still there as `setConflictPolicy('ask')`.
- **A crash never mixes two versions of a chart**, proved at every step of the write (below).
- **Backups say what they are**: manifest sizes, counts and a per-project check; restoring says
  plainly when a file does not hold what it claims; "Last backed up 3 days ago · 2 projects
  changed since"; restore just one project from a file (`importJSON(text, { only })`).
- **Storage explains itself**: per project and kind (pages, charts, photos, history, safety
  copies), with "Remove the page pictures of finished projects: 38 MB" style offers, a "nearly
  full" warning before a write fails, and every failure as a sentence (what happened, what is
  saved, where to go).
- **History in sentences**: "Finished rows 12–14 on Body", "Marked 40 stitches of DMC 310",
  "Changed size to M"; `undoLabel()` before an undo, `lastUndone()` after, redo, and "Today: 4
  rows, 120 stitches".
- **Samples** a first-run screen can make and remove cleanly; they never count as unsaved work.
- **Templates over 256 KB** are kept (in IndexedDB) instead of refused.
- **PDF import** reports "Opening the PDF", "Reading page 3 of 12", "Checking the pages",
  "Done"; gives the browser a turn between pages; a cancel stops at the next page; a locked or
  damaged PDF has a code and a sentence saying what to do.

## Measured (headless Chrome, this machine, other workers running)
| what | number |
|---|---|
| cold start, 50 projects (40 with a 400-round pattern, 10 charts in IndexedDB), 836 K chars | **14.2 ms** median of 5 (JSON.parse 10.4 ms) |
| counter tap's store work on a project with a 400-round pattern | **0.245 ms** (mean of 200) |
| the debounced write of all 50 projects | 6.1 ms |
| chart tap opted in vs not (wave K's 250k-cell chart) | 0.39 ms vs 1.96 ms |
| first move of 533 KB + 42 KB to IndexedDB | 32.7 ms save → committed |
| `xs-pokemon-tl.pdf` (13 MB, 72 pages) extract | 3.7 s; longest page 110 ms; heap 22 → peak 36 → **13 MB after** |
| `xs-apl-orr-book14.pdf` (39 MB scan, 24 pages) extract | 0.1 s (text-free); heap 13 → peak 44 → **5 MB after** |

Lazy loading: with a 14 ms cold start for 50 heavy-ish projects, making `load` lazy (summaries
first, bodies on open) would buy under 10 ms on this machine (≈ 30–50 ms on a mid phone) at the
cost of every `Store.projects()` caller learning about half-loaded projects; not done (the heavy
chart data, the part that is big, is already lazy since wave K).

## Kill-during-write proof (store-safety group "wave L 1")
A crash is simulated by copying what is on disk at that instant (localStorage text; IndexedDB as
it is) to a fresh key and loading a new store from it (memory gone). At each step the reload has
one whole version (cells, bitmap and the light part all from the same version):
before the IndexedDB write → the previous version; after the IndexedDB transaction committed
but before localStorage moved → the previous version; after the read-back → the previous
version; after localStorage moved, mid-sweep → the new version; after the sweep → the new
version. A change made just before `pagehide` is on disk at once (the store flushes itself).
What is still true: the last ~150 ms (debounce) plus the IndexedDB commit of heavy edits can be
lost on a hard crash, and the reload is then the previous whole version.

## js/store.js: exactly what changed (for knit-engine, who shares the file)
No knitting region touched. New section "Wave L (data …)" just before "Public API". Hooks:
`reportStorageError` (where + words), `load` (perf, templates ingest, boot copy, merge base),
`writeNow` (timing, `wlAfterGoodWrite`), `save` / `touch` (dirty tracking for the merge),
`handleStorageEvent` (merge before the bar), `adoptForeign`, `backupDue` (samples), `snapshot`
(`at`, redo cleared), `undo` (label + redo), `clearUndo`, `normalizeState` (two settings),
`normalizePart` (`targetSource`, `rowNotes`), `normalizeTemplate` / `validateTemplate` /
`templateFromProject` (kept notes, big-template pointer), `saveTemplate` / `deleteTemplate`,
`createProject` (template loading guard, kept notes, target source), `updatePart`,
`importPatternSections` / `applySuggestions` / `setProjectSize` (target source), `wkProjectOut`
(→ `wlProjectOut`), `counted` / `counterCounted` (journal), `heavyAfterWrite` (safety-copy refs),
`startCommit` (nearly-full warning, two test hold points), `serializeState` (big templates),
`hydrateAll`, `exportJSON` / `exportThreadyNow` (backup kind, manifest), `readThreadyBytes`
(integrity), `previewImport` (change words), `importJSON` (`only`, safety copy, persist ask,
big templates), `referencedProjectIds`, `__setKeyForTests`.

## 3D (js/diagram.js 1.9.0)
- **A phone measures itself.** `Diagram.quality.measure(handle)` draws the real model for a
  second (turning, with a readPixels per frame so the GPU's share shows) and picks high / mid /
  low / simple from the slower of the median frame gap and the median submit time; the tier is
  kept on the device (`thready.3dQuality`, never in a backup) and every later 3D view starts at
  it. A tier the maker chose ("Looks slow? Use the simple view") is never overwritten.
- **Low tier budgets** (asserted): whole pullover and pieces board under 45% of the 140k vertex
  budget with no bake; a 300-round part under 35% of the viewer budget (the renderer now caps
  slices a round on lower tiers, since relief tier 0 alone left it at 326k).
- **Context loss** (asserted with WEBGL_lose_context): `lost` reported, a tap while lost is
  harmless, `restored` reported, rebuilt with the tap included, drawn again.
- **The row tap** on a 300-round part: Store 46.8 → 2.2 ms, renderer 44.9 → 1.1 ms (layout
  reused, 2 of 300 chunks rebuilt), equal to a fresh build (asserted, colour changes included).
- Not done: nothing ran on a real phone (the tiers' thresholds are a first guess: ≤ 22 / 34 / 60
  ms); a knitting row tap still rebuilds its model.

## The friendliness bar (what I own is engine; points where it shows)
| point | status | evidence |
|---|---|---|
| 2 Words | met for every string the store / pdftext / diagram hand to the shell | storage words ("… not saved yet. Everything up to 14:05 is saved. Free some space (Settings → Storage) …"), backup facts, preview words, PDF failure words, simple-view message; asserted in store-safety L6/L7, backup wave L, pdftext wave L |
| 3 Honesty | met | a backup from before the check is "not checked", never failed; a restored chart that had to stay as it is now says so; ≈ stays on estimated targets (`targetInfo` 'estimate') |
| 5 Never lose work | met (engine side) | kill-during-write proof; safety copies; merge instead of a bar; undo of a restore; redo; samples never pose as work |
| 6 Feedback | met (engine side) | "Reading page 3 of 12" stage words; a yield between pages (asserted); cancel stops at the next page (asserted) |
| 12 Fast | met here | cold start 14 ms for 50 projects; tap 0.25 ms store work; row-tap 3D ≈ 3 ms |
| others | n/a | no screens of mine; the shell owns how these show |

## Looked at
No screens of my own this wave. The 3D low tier and simple view were checked by numbers (vertex
counts, status messages), not by eye; a look at 375 × 812 of the low tier is worth doing by
whoever wires the switch (shell-ux / counter-ux).

## For the owner of js/app.js (shell-ux)
1. **Safety copies screen** (Settings → Backup → "Safety copies"): `Store.listSnapshots()` rows
   (`label`, `names`, `projects`), a row opens `Store.previewSnapshot(id)` (per project `words`,
   one primary "Put these back" → `Store.restoreSnapshot(id)`, and per project "Just this one" →
   `{ projectId }`), then the usual "Undo import" toast (`Store.undoImport()`).
2. **Backup card / Settings line:** `Store.backupFacts().words`. After a backup is saved, call
   `Store.askPersistIfSensible()`; show `Store.persistInfo()` ("This phone keeps your projects
   for sure" when `persisted`).
3. **Storage screen:** `Store.storageReport()` (per project, by kind) and one button per
   `free[]` item (`label`, `note` under it, a confirm since it cannot be undone) →
   `Store.freeSpace(id)`. Show `nearlyFull` as a calm line at the top.
4. **Storage errors:** the banner can show `event.words` as it is; `kind: 'nearlyFull'` events
   are `warning: true` (a toast, not the red banner).
5. **Two tabs:** `Store.onMerge(e => toast(e.words, { actionText: 'Safety copies', … }))`; the
   conflict bar stays wired for `setConflictPolicy('ask')`. On opening a project
   `Store.markOpen(id)`, on leaving `Store.markOpen(null)`; when `Store.openElsewhere(id)` say
   "This project is open in another tab too. Changes from both are kept."
6. **Samples:** `Store.createSample(craft, def)` instead of `createProject` + a shell setting;
   `Store.removeSample(craft)`; `Store.isSample(p)` for the "Remove the sample" chip.
7. **The .json fallback** can use `Store.exportJSONComplete()` (the current hydrate-then-export
   path is equivalent; either is fine).
8. **Import from a file:** show `readBackupFile(...).integrity.problems` (or `.note`) above the
   preview; preview rows have `words`; "Restore just this one" → `importJSON(text, { only: id })`.
9. **Undo toasts:** `Store.undoLabel()` before an undo gives the toast text ("Undo: Finished row
   14 on Body"); `Store.redo()` behind a "Redo" action; a history list from `Store.journal(id)`
   and `Store.today(id).words`.
10. **Settings → 3D:** "Looks slow? Use the simple view" → `Diagram.quality.set('simple')` and
    remount open 3D views; "Use 3D again" → `Diagram.quality.set(null)`. On the first open of a
    3D view: `if (!Diagram.quality.get()) Diagram.quality.measure(handle)`.

## For the owner of the knitting regions of js/store.js (knit-engine)
Short rows still do not reach the activity log or the journal (two-at-a-time rows do: they go
through `completeRow`). Paste-ready, in `knitTapRow` after `res = shortRowStep(proj, prt, sr);`:
`counterCounted(proj, prt, 1, 'row', null);` and the matching `-1` in `knitUntapRow` after its
short-row step back. The journal then reads "Finished row N on <part>" for them.

## For counter-ux
`Store.targetInfo(part).words` for the target line; round notes via `Store.rowNotes(part, row,
{ key })`; the row-tap deferral can stay or go (the 3D work is ~3 ms now).

## What is left (ranked by harm to a maker)
1. Nothing ran on a real phone: the 3D tier thresholds, IndexedDB speed and quota numbers are
   desktop / headless.
2. Safety copies keep old chart revisions alive while a copy points at them (bounded by the 17
   copies; shown under "safety" in the storage report, freed by "Keep only the 3 newest").
3. A restore from a safety copy whose chart revision was already cleaned up keeps the chart as
   it is now (said in the preview); a deleted project whose chart blobs were swept comes back as
   "missing" (the existing "Keep what is left" path).
4. Two tabs that both change the same project at the same moment: the older change goes to
   Safety copies rather than merging field by field (stitch-level merge not attempted).
5. Short rows not journalled (above, knit-engine).
6. Knitting row taps still rebuild the 3D model.
7. `load` is not lazy (14 ms for 50 projects did not justify it).
8. `exportJSON()` stays synchronous and can leave an unloaded chart behind; `exportJSONComplete`
   is the safe one.

## Decisions for the coordinator
- **Merge is the default for two tabs** (`setConflictPolicy('merge')`); the wave 1 bar is still
  there as 'ask'. store-safety's wave 1 conflict tests run under 'ask'.
- Safety copies live in IndexedDB only (not localStorage), per store key; settings are never
  restored from one.
- A template over 256 KB is kept in IndexedDB rather than refused; without IndexedDB the old
  refusal stands.
- The 3D tier is a device setting (localStorage), never in a backup.

## Progress log (continued)
- 2026-11-25, resumed after the session limit: my last edits had landed; full `--all` run (from
  before the stop, finished): every page of mine green — store-safety 586, backup 241, blobstore
  78, templates 159, pdftext 183, pdftext.layout 192, diagram 284, diagram-quality 29,
  diagram-model 528 / 1 (the 60 ms wall-clock budget, red in the baseline too), and every parser
  fixture page my extractor change reaches: patterns.fixtures 905 (exactly), knits.fixtures 604
  (11 known), sewing.fixtures 955, ocr.fixtures 4, knits.journey 84. Reds elsewhere at that
  moment: xstitch-read 319 / 14, xstitch.fixtures 713 / 4 (xs-wocs-* backstitch / glyph reads,
  Pokémon tile sizes), xstitch.test 1162 / 1 (a 300 ms parseOXS budget): cross-stitch readers
  under active work by xs-read / xs-core, in layout / glyph paths my change does not touch
  (text output is byte-identical: patterns.fixtures 905 unchanged).
- step 5 (shell-ux ask): `onPage` streams each page's text as it is read. pdftext.test **187 / 0**.
- Round notes and knitting's stable row id: `docs/wave-l/api/knit-engine.md` does not publish one
  yet. Whatever string it becomes (≤ 120 chars), counter-ux passes it as `key` to
  `Store.addRowNote` / `Store.rowNotes` and it works with no change on my side.

## Follow-ups (2026-11-25, second round)
1. **Key rows in the bottom band (xs-core's ask, `js/pdftext.js`).** A bare number in the bottom /
   top 8 % was always taken for a page number. Now it is kept when it continues a column of
   codes straight above it (`continuesNumberColumn`: the two lines above are bare numbers of the
   same width, set the same size, at the same spacing). `xs-anchor-new-home` p2 keeps `0240` and
   `1045`; `xs-anchor-tea-time` p2 keeps `0289` and `0943` (its materials line names the same ten
   threads, so these were real rows lost before, not footers); the page number still goes.
   Asserted in pdftext.test.

   | page | before | after |
   |---|---|---|
   | pdftext.test | 187 | **192** (+5) |
   | pdftext.layout.test | 192 | 192 |
   | patterns.fixtures | 907 | **907** (unchanged: no footer came back) |
   | knits.fixtures | 604 (11 known) | **604** (11 known) |
   | sewing.fixtures | 963 / 3 (Harmony cutting counts) | 974 / 1 (sew-engine's own work landed meanwhile; the one red, sundress "size 42 before a width is known", is a fabric-wording check on a line that is read whole, not a band number) |
   | xstitch.fixtures | 736 | 733 / 3: all three are xs-core's work-around assertions that expected the extractor to lose these rows |

   **For xs-core** (`test/xstitch.fixtures.html`): the rows now come from the key itself, so
   `xs-anchor-new-home`'s "two rows … marked as from the materials list" expects `[]` now,
   `xs-anchor-monarch-butterfly`'s "two from the materials list" expects 0, and
   `xs-anchor-tea-time`'s key order is ten threads: `0400, 0398, 0001, 1066, 0167, 0241, 0008,
   0006, 0289, 0943` (the last two match its materials line). The materials-list fallback can
   stay for keys that really lose rows.
2. **Restore preview times (shell-ux's ask, `js/store.js`).** The preview words now carry the
   time: "This phone's copy is newer: restoring it goes back to today at 14:05" (also "yesterday
   at 21:40", "12 Nov at 09:15"; the same for "The file's copy is newer (changed …)"). Asserted
   in backup.test (**242 / 0**, was 241). store-safety 586 / 0.

## Follow-ups (2026-11-25, third round: counter-ux)
1. **The part's own word in undo / redo / history.** New `rowWordFor(project, part)`: "round"
   for a part worked in rounds (knitting's `rowWord: 'rnd'`, the part's chip, or what its
   pattern says; `partWorkMode`, memoised per parse), else the project's count mode. Used by the
   undo labels (`describeChange`), the journal ("Finished rounds 1–2 on Main"), `lastUndone` /
   `redoLabel` and `today()` ("Today: 1 round"). Asserted in store-safety L11 on a project that
   counts rows but whose part is worked in rounds: store-safety **591 / 0** (was 586).
2. **Knitting row taps and the 3D model.** The per-row memo now runs for knitting too (its
   cable definitions are in the memo's signature) and survives a re-derived parse array when
   the content is the same. Measured on `knit-bernat-topdown-pullover.pdf`, Sleeves (54 rows), at
   row 27 (`test/diagram-quality.test.html` group 7): full rebuild 4.8 + 5.6 ms, now 4.0 + 4.9
   ms (Store.diagramModel + setModel, median of 6 taps). That is not incremental, and the reason
   is in the knitting parse: an open "work until" stretch (line 3 here) carries the working row
   as its `rowEnd`, so the part's parse really changes on every row tap and no earlier row can
   be proved unchanged. After three such builds in a row the memo stops checking, so it costs
   nothing (asserted: no slower than the full rebuild). **Asserted on the real fixture:** the
   model after the row taps equals a fresh build, and the picture equals a fresh canvas's pixel
   for pixel (0 of 230,400 channel values; an earlier draft compared snapshots taken at
   different moments and saw 186, which was timing, not the model).
   diagram-quality **32 / 0**; diagram 284; diagram-model 528 / 1 (the 60 ms build budget,
   75 ms under load; red in the baseline too); knit-counter 413; workmode 267; backup 242;
   pdftext 192.

   **For knit-engine (what knitting needs for the incremental row tap):** keep
   `partLines(part).lines` the same content across a row tap. Either work out an open stretch's
   moving end at lookup time (the row index / `lineInfo`) instead of writing it onto the line as
   `rowEnd`, or mark such a line `openEnd: true` and say that `Knits.expand` of a row before
   the working row never reads that line's `rowEnd`. With either, the memo hits on every row
   but the newest (as crochet: 46.8 → 2.2 ms on 300 rounds), the renderer reuses the layout,
   and the existing group 7 assertions (same model, same picture) switch from KNOWN to checked
   by themselves.
