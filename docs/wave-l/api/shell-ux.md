# API: the shell's shared building blocks (wave L, shell-ux)

Status: **LIVE** in `js/app.js` / `css/app.css` / `js/tour.js` (2026-11-24). Every name is
feature-detectable (`if (ctx.ui && ctx.ui.row) …`). Use these so the five crafts feel like one app.
Theme variables only; no colours of your own except chart / floss / fabric colours.
Asserted in `test/crafts.test.html` group 13.

---------------------------------------------------------------------------------------------------
## 0. The rules (what "consistent" means)

| Thing | Rule |
|---|---|
| Tap target | ≥ 44 × 44 px, 8 px apart. `.btn` 46 px, `.ui-row` / `.menu-item` 52 px, `.ui-chip` 44 px, `.sheet-close` and `.toast-action` 44 px. |
| Type scale | 13 px caps label (`.ui-heading`, `.field-label`), 13.5–14 px secondary (`.ui-row-sub`, `.ui-sub`, hints), **16 px body** (`.ui-row-label`, `.menu-label`, sheet text), 19 px sheet title, 22 px screen title. Numbers `font-variant-numeric: tabular-nums`. |
| Spacing | 4 / 8 / 12 / 14 (`--pad`) / 18 px. Sheet body gap 14 px; rows in a list 8 px (menus 6 px). |
| Buttons | **primary** `.btn.primary` (one per screen / sheet, the strongest), **secondary** `.btn`, **quiet** `.btn.ghost` (inline text link: `.linkish`), **danger** `.btn.danger` (only inside a confirm). `.block` full width, `.big` 54 px, `.small` 40 px (banners only). |
| Focus | `:focus-visible` = 3 px `--accent-2` outline, 2 px offset (shell). Never `outline: none` without a replacement. |
| Words | sentence case, a maker's words, numbers with units, "≈" for anything the app worked out. Errors: what happened, what was kept, what to do next. |
| Undo vs confirm | Prefer Undo (`ctx.undoToast`, 6 s) for anything reversible; `ctx.confirmSheet` only for what cannot be undone. |
| Motion | off under `prefers-reduced-motion: reduce` (`ctx.prefersReducedMotion()` in JS). |
| Colour | never the only signal: pair it with a glyph (✓ ≈ ≠ ?) or a word. |

---------------------------------------------------------------------------------------------------
## 1. `ctx.ui` (also `App.ui`) — small builders; they return nodes and render nothing

```js
ctx.ui.heading(text, { sub?, level? = 3 })      → <h3 class="ui-heading">, or with sub a
                                                   <div class="ui-heading-wrap"><h3/><p class="ui-sub"/></div>
ctx.ui.row({ icon?, label, sub?, trailing?, onClick?, danger?, focusKey?, pressed?, chevron? = true })
      → <button class="ui-row"> [.ui-row-icon][.ui-row-main > .ui-row-label + .ui-row-sub][.ui-row-trail | .ui-row-chev "›"]
        no onClick → <div class="ui-row static">. onClick(event, row).
ctx.ui.list(rows[])                              → <div class="ui-list">
ctx.ui.chip(label, { pressed?, onClick?, title? }) → <button class="chip ui-chip" aria-pressed>
ctx.ui.button(label, { kind: 'primary'|'secondary'|'quiet'|'danger', block?, big?, onClick?, ariaLabel? })
      → <button class="btn primary|''|ghost|danger [block] [big]">
ctx.ui.empty({ icon?, title, text?, action?: { label, run }, more?: { label, run } })
      → <div class="ui-empty">: what goes here + ONE primary button (+ a quiet link)
ctx.ui.progress({ label? }) → { node, set(done, total, words?), words(text), done(text?), fail(text) }
      // bar with words ("Reading page 3 of 12"); role="progressbar", aria-valuenow (0–100) and
      // aria-valuetext = the words; total 0 → indeterminate (still under reduced motion)
ctx.ui.mark(verdict, { label? })                 → the CheckSheet badge (✓ ≈ ≠ ?), = ctx.check.badge
ctx.ui.help(topic?, { label? = 'Help' })         → <button class="ui-help">?</button>, opens Help on `topic`
                                                   (a craft id or 'app'; default: the open project's craft)
```

## 2. Toasts

```js
ctx.toast(msg, { actionText?, onAction?, ms? })   // 2.6 s plain; 6 s when it has an action; max 3 stacked
ctx.undoToast(msg, undoFn?, { ms = 6000, actionText = 'Undo' })
      // undoFn omitted → Store.undo() + render. The Undo is a 44 px button (.toast-action).
```

## 3. The "⋯" menu — grouped (BUILD.md point 7)

`def.menuItems(project)` items may carry **`group`**, a one-line **`sub`**, an **`id`** (→
`data-menu="<id>"`) and **`danger`**:

```js
{ icon: '🧮', label: 'Fabric and hoop', sub: 'Size, margins and hoop for this chart', group: 'tools', id: 'xs-fabric', run() }
```
Groups, always in this order, headings as shown (empty groups are not drawn):

| group | heading | what goes there |
|---|---|---|
| `work` | Working | working mode, import pattern, parts, the craft's step / chart lists |
| `pattern` | The pattern | glossary, materials, schematic, key, sizes, yarn colours |
| `tools` | `<Craft name> tools` ("Knitting tools") | calculators, stash, timers, extras |
| `project` | This project | checklist, notes, history, status, save as template |
| `share` | Save and share | share a picture, send this project, open a project file, back up everything |
| `help` | Help | "Questions about <craft>" (opens Help on the craft) and "Show me around" |

No `group` or an unknown one → `tools`. Every shell item has a `sub`; please give yours one too.
DOM: `section.menu-group[data-menu-group="<id>"] > h3.ui-heading + .list > button.menu-item`
(`.menu-icon`, `.menu-main > .menu-label + .menu-sub`). The sheet has class `sheet-menu sheet-project-menu`.

Any long menu of your own:
```js
ctx.menuSheet({ title, items, subject?, cls?, lead?: node, toolsHeading?, groups?: [{ id, heading }] }) → sheet api
// no item has a group and < 8 items → one plain list; otherwise grouped as above
```

## 4. Samples — `def.sample()` ("Try a sample", no pattern needed)

The first-run screen ("What do you make?") and Help → <craft> → "Make a … sample" call
`App.makeSample(craftId, { open = true }) → Promise<projectId|null>`. A craft's `def.sample` wins:

```js
def.sample = function (ctx) {
  return {                       // or a Promise of it, or a project id string (you made it yourself)
    name: 'Sample: Strawberry', emoji: '🍓',
    craftData?: { … },           // screen crafts: your whole craftData (< 50 KB please)
    templateId?: 'knit-blank',   // optional; default the crochet 'blank' (one Main part)
    countMode?: 'rows'|'rounds', groupSize?: 0..50,
    parts?: [ { name, makeCount?, patternText | text (string or lines[]), workMode? } ],
                                 // counter crafts: the first part is renamed, the rest are added;
                                 // targetRows read with Store.targetRowsFromText(text, 0, 0, craft)
    gauge?: { … },               // knitting: Store.setGauge(id, gauge) when the Store has it
    checklist?: ['…']
  };
};
```
The shell remembers sample ids (`App.sampleIds()`, kept in `settings.crafts.shell.samples`), shows a
"sample" pill on the card, never nags for a backup of samples alone, and offers "Remove the samples"
(one Undo) on home. After opening, the craft's tour is offered once (`def.tourId || def.id`; crochet:
`counter`). Shell fallbacks when a craft has none: crochet "Little bunny" (Head, Body, Ears ×2),
knitting = the `knit-hat` template, cross-stitch a 21 × 19 heart (3 DMC colours, key counts exact),
sewing a tote bag booklet through `Sewing.parse` + `toCraftData` (9 steps, 4 cutting rows).
**Live now:** knitting (Little rib hat), cross-stitch (Strawberry) and sewing (Tote bag) ship their own.

## 5. Help for every craft

- **Help sheet** `App.openHelpSheet(topic?)` (Settings → Help and tours, ⋯ → "Questions about …",
  `ctx.ui.help()`): chips for each craft + "📱 The app"; under each: Short tours, Common questions,
  "Try it" (make a sample). `.sheet-help`, `[data-topic]`, `.help-content[data-help-topic]`.
- **FAQ**: `def.faq` and `ctx.addFaq` entries added during registration / `onInit` are tagged with
  that craft automatically and listed under it. An entry may set `craft` (or `'app'`) itself.
  Write questions for your craft only; app-wide questions (backup, install, offline, updates, text
  size, samples) are the shell's.
- **Tours**: `Tour.register({ id, craft?, title, blurb, steps() })`. Help files a tour under `craft`,
  else under the craft whose id or `tourId` equals the tour id; `home` is the app's,
  `counter`/`import`/`templates` crochet's. **A step whose target is missing, hidden, zero-size,
  `visibility: hidden`, `display: none`, `opacity: 0` or inside `[inert]` / `[aria-hidden="true"]`
  is skipped** and the numbering stays gapless; `fallback: 'center'` keeps a centred card instead.
- `Tour.list()` items now carry `craft` (null when not given).

## 6. Settings

Settings is an index of rows (one line each) opening sections stacked over it:
`App.openSettingsSheet(sectionId?)`, `App.openSettingsSection(id)` with ids `theme` (live preview),
`feedback` (touch, sound, screen; the counter's auto-advance / 3D), `templates`, `backup`,
`profile`, `ocr`, `about`. A craft's `settingsFields(body, ctx)` renders in its own section from the
Crafts group (`[data-craft-settings="<id>"]`, as before). Text size is inline on the index.

## 7. Text size

Settings → **Text size: Standard / Large / Larger** sets `html[data-text="lg"|"xl"]` and
`--text-scale` (1, 1.15, 1.3) on `<html>`; kept in `settings.crafts.shell.textSize` (so a backup
carries it). The shell scales sheet text, list rows, menu items, hints, FAQ, toasts, home cards,
template cards, buttons and the pattern line. In your CSS, for reading text only (never counters,
big buttons or canvases):

```css
html[data-text] .xs-key-name { font-size: calc(15px * var(--text-scale)); }
```
Layouts must survive Larger and the Pixel Wyrm font: wrap (`overflow-wrap: anywhere`), never an
ellipsis on anything that matters.

## 8. Never lose work, updates, install

- `ctx.undoToast` for reversible actions (above).
- Home shows the backup reminder (`Store.backupStatus().due`) only when a non-sample project exists.
- **Update**: `App.updateReady(apply)` (called by `index.html`'s service-worker script) shows a calm
  banner `[data-banner="update"]` "Update now / Later" **only while no project is open** (never in
  working mode, never mid-row; it appears when the maker goes home). Nothing reloads by itself.
  After "Update now", `App.openWhatsNew()` shows the short note once.
- **Install**: `App.openInstallSheet()` (steps for iPhone Safari, Android Chrome, desktop; Chrome's own
  install prompt when the browser offers it); a once-only home card after the first project, on a
  phone, in a browser tab (device setting `localStorage['thready.shell.device']`).

## 10. A craft's own History and import words

- **`def.history(body, project, ctx)`** (any craft, screen or counter): ⋯ → History calls it to fill
  the sheet body. Return `false` to hand back to the shell's counter diary; anything else means
  "drawn". A throw falls back to the shell's. Cross-stitch supplies milestones and stitching sessions;
  **sewing and knitting: please supply yours** (steps done by day, cutting progress; stretches,
  `stretchEnd` entries). A screen craft without one now reads "Nothing recorded yet. What you finish
  shows up here, day by day." instead of crochet's "No completed rows yet."
- **`def.copy.importLabel` / `def.copy.importSub`**: the ⋯ menu's import row (`[data-menu="import"]`)
  uses them, for screen and counter crafts (cross-stitch: "Add your pattern" / "A PDF, a picture of the
  chart or key, or an .oxs file"); default "Import pattern".

## 11. Milestones in the craft's own words — `def.milestone(ev)`, `ctx.milestone(ev)`

The one way every craft marks a milestone.
```js
def.milestone(ev) → 'Heel turned! On to the gusset.' | null     // null: the shell's default words
  // ev = { kind: 'piece'|'part'|'group'|'project'|<your own kind, e.g. 'step', 'colour', 'page'>,
  //        project, part?, name?, n?, of?, next? }
ctx.milestone({ kind, text, project?, part?, name?, n?, of?, celebrate?: 'piece'|'part'|'project'|false })
  // screen crafts: celebration (Settings / reduced motion respected), the 'done' buzz, ONE
  // announcement and a toast, worded by def.milestone(ev) else `text`. Returns the words used.
ctx.milestoneText(ev, fallback) → string                     // the words only, no celebration
```
Counter crafts get it for free: the shell asks `def.milestone` at "piece N of M done" and "part
complete" (the "next: <part>" Go button is kept). Cross-stitch and sewing: please route your own
celebrations through `ctx.milestone` so the cadence, buzz and announcement are the same everywhere.

## 12. Import list: what was not read

A section may carry `unread: true` (written as sentences: kept as text, no rows) or `notRead: [lines]`;
the import list says so on the section's line ("3 lines not turned into rows (kept in the text)"),
for any counter craft whose reader supplies them.

## 13. Reading a pattern is never silent (the drop zone, for every craft)

`ctx.pdfDropZone(opts)` now shows the reader's own words and stages (data §10): "Opening the PDF",
"Reading page 3 of 12", "Checking the pages", one bar, a working Cancel (stops at the next page and
frees the document), the words in a `role="status"` line, and plain failures by `err.code`
("That PDF is locked with a password…", "…its pages are pictures" with the text-reader offer).
Cancel says "Stopped reading. Nothing was changed." A craft's own stages after the text is in use
the **same bar and Cancel**:
```js
var zone = ctx.pdfDropZone({ …, onPages(handle) { … } });
zone.progress('Drawing page 7 of 22', 7 / 22);   // Cancel stops the handle's renders (zone.signal())
zone.progress('Looking for charts', 0.95);
zone.progress('');                               // done: the bar goes away
```
For anything that is not a file read, `ctx.ui.progress({ label })` (§1) is the same look.

## 14. Getting a pattern in: one voice

Every craft's ⋯ row, sheet title and links say **"Add your …"** with the craft's noun:
`def.copy.importLabel` (default "Add your pattern"; a chart craft: "Add your chart"), `importSub`
for the line under it. A pattern read under the wrong craft offers the switch (§ New project).

## 15. Home with many projects
From 8 projects: a sticky "Find a project" box (name, notes, part names) and craft chips with counts
(`[data-home-craft]`), last worked first, finished ones on the shelf (opened when a search finds only
finished ones), ＋ New always on screen.

## 16. Safety copies, backup facts, persistence, space (Settings → Backup and restore)
Uses data §1–3 when present: `Store.backupFacts().words` on the index row, the section and the home
reminder; `listSnapshots` rows → a sheet from `previewSnapshot` with per-project Restore and "Go back
to this copy", both with Undo (`undoImport`); `persistInfo` in one sentence; `askPersistIfSensible`
after a backup; `storageReport` (used of quota, the three biggest projects, each `free` option behind
a confirm). `data-settings="safety|persist|space"`.

## 9. App exports added in wave L

`App.ui, undoToast, menuSheet, openHelpSheet, openSettingsSection, makeSample, canMakeSample,
sampleIds, removeSamples, updateReady, openWhatsNew, openInstallSheet, applyTextSize`;
`App.openProjectEditor(null, { craft })` opens New project on a craft (default: the craft last
started). QA only: `App.__shell { prefs, setPref, devicePref, setDevicePref, WHATS_NEW,
groupMenuItems, builtinSample, phoneKind }`.

---------------------------------------------------------------------------------------------------
## Changelog
- 2026-11-19: first publish (contract).
- 2026-11-24: everything above is live and asserted; `def.sample` may return `parts[].patternText`,
  `workMode`, `gauge`; tours take `craft`; Settings is an index of sections.
- 2026-11-24 (round 2): §11 milestones, §12 unread lines, §13 drop-zone progress (`zone.progress`), §14 "Add your …" voice, §15 home filter, §16 safety copies / backup facts / space in Settings; tours for every craft.

## 17. Import preview while reading — `def.importPreview(page, soFar)` (round 3)

The reader streams each page's text as it is read (data §10 `onPage`, provisional). The drop zone
shows what a craft found so far under the bar, always marked "(so far: still reading)", and hides it
when the final result arrives (the final result is the only one used).
```js
def.importPreview = function (page /* { page, total, lines, text, provisional: true } */, soFar /* all text so far */) {
  return 'Found: 3 colours, a 120 × 80 chart' | null;    // short; null = nothing to say yet
};
ctx.pdfDropZone({ …, craft: 'crossstitch' })   // the zone asks craftDefs[craft].importPreview
ctx.pdfDropZone({ …, preview(page, soFar) })   // or pass the function directly
```
Crochet and knitting already show "Found: Head, Body, Arms ×2" (from `Store.splitSections`).
Keep it cheap (it runs per page; skip pages on a long PDF); never write anything from it.

## 18. Undo that says what it undid, and the data layer wired (round 3)
- `ctx.undoWithWords()` → bool: Store.undo with the store's label ("Undone: Finished rows 12–14 on
  Body", data §6) and a Redo action; `ctx.undoToast(msg)` with no function uses it. Craft and counter
  Undo buttons should call it (counter-ux / craft owners).
- History opens with `Store.today(id).words` ("Today: 4 rows, 120 stitches") and a folded "Latest: …"
  list from `Store.journal`, in every craft, before the craft's own `def.history`.
- Two tabs: `Store.onMerge` → one kind toast ("…was changed in another tab too. This tab kept the newer
  change; the other one is in Safety copies.", action "Safety copies"); `Store.markOpen` on every screen
  change and, once per project, "This project is open in another tab too. Changes from both are kept.";
  the old conflict bar shows only under `setConflictPolicy('ask')`; "Updated from another tab" is now
  "Brought in the changes from your other tab", at most once a minute.
- Storage errors show the store's own sentence (`event.words`) in the banner; `nearlyFull` warnings are
  a calm toast with "See space". Backup file problems (`integrity.problems` / `note`) sit above the
  restore preview; preview rows use the store's `words`.
- Settings → While you work → "Simple view for 3D" (`Diagram.quality`, this phone only), with the
  measured tier in words.
- Samples go through `Store.createSample` (one per craft, `Project.sample`); `Store.isSample` drives
  the "sample" pill.

## 19. Round 4 (the crocheter tester)
- **One name for full screen**: never "working mode" in what a maker reads. Each craft's
  `workMode.label` is its name (crochet / knitting "Work in 3D", cross-stitch "Stitch mode", sewing
  "Sewing mode"); "full screen" when the shell speaks of them all. Engine fallback label: "Full screen".
- **Toasts** on a project screen sit under the header (`body[data-screen="project"|"craft"|"home"]`),
  never over the actions row or the bottom bar; in full screen below the HUD header. A tap on the
  message puts it away. Keep confirmations short (the 2.6 s default); actions get 6 s.
- **The picker, the zone and the words agree**: `def.importAccept` may be a function (what the reader
  takes right now); when `copy.dropLabel` promises a picture the New project picker takes pictures.
- **Alternative sizes** (size groups that are not a book) import one size, the open tab, unless the
  maker taps "Import every size instead"; the project opens on the size on screen.
- **Names**: `parserOf(craft).title(text)` when a reader has one (crochet-engine: please add
  `Patterns.title`), else the tidied file name ("Amigurumi Bee Patterns"). A sentence fragment never wins.
- **Coming back**: the app reopens on the project you were in; after 5 min away it says "Welcome back to
  <name>: <where you were>" once.
- ⋯ → This project → **Name and emoji** in every craft (`data-menu="rename"`).
