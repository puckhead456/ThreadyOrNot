# Wave L — shell-ux report (kept current)

Owner of `index.html`, `sw.js`, the manifest, `css/themes.css`, `js/themes.js`, `js/tour.js`,
`js/celebrate.js`, `js/checksheet.js`, `js/sharecard.js`, `js/pageviewer.js`, `js/ocr.js`, and the
non-counter regions of `js/app.js` / `css/app.css`. Contract: `docs/wave-l/api/shell-ux.md`.

## Suites
| suite | baseline (11-19) | now |
|---|---|---|
| crafts.test | 309 | **407 / 0** (11-26, group 13: the wave L shell) |
| sw.test | 59 | 59 / 0 |
| checksheet.test | 64 | 64 / 0 |
| sharecard.test | 31 | 31 / 0 |
| pageviewer.test | 37 | 37 / 0 |
| templates.test | 159 | 159 / 0 |
| workmode.test | 111 | 186 / 0 (counter-ux's additions) |
(2026-11-24, all seven run together.)

**Wrong craft offer (new):** a PDF read in New project under one craft whose words clearly belong to
another (`guessCraft`: word counts per craft, ≥ 8 and twice the runner-up) shows "🪡 This reads
like a sewing pattern, not crochet. Nothing is saved yet. [Switch to Sewing] [Keep crochet]";
crochet ↔ knitting re-reads the text, a chart or booklet goes to that craft's importer with the same
file. Asserted on four craft texts plus a too-short text (no guess).

## What a user sees now that they did not
1. **First run asks "What do you make?"** (four big craft cards) then one primary "＋ Start a
   <craft> project" and "Try a sample first"; the tour is a quiet link; "Restore a backup" for a
   friend moving phones. The floating ＋ New hides while the welcome has its own button.
2. **Try a sample** for every craft (crochet bunny is the shell's; knitting hat, cross-stitch
   strawberry and sewing tote come from the crafts' `def.sample`, with shell fallbacks). Samples wear
   a "sample" pill, never trigger the backup nag, and "Remove the samples" (with Undo) sits on home.
3. **Every ⋯ menu is grouped** (Working / The pattern / <Craft> tools / This project / Save and share
   / Help), each item with a one-line explanation; "Questions about <craft>" in every menu.
4. **Settings is an index**: Look (Theme with a live preview, Text size inline), While you work,
   Your things (profile, templates, backup and restore), Crafts, Help (Help and tours, Read scanned
   pages, About with What's new and Install). One line under each row.
5. **Text size** Standard / Large / Larger for reading text (counters untouched).
6. **Help by craft**: chips per craft + "The app"; tours and questions under the right craft;
   new app questions (install, offline, updates, text size, samples, clearing browser data) and
   three more crochet ones (undo, the 3D piece, sizes).
7. **Calm update banner**: "A new version is ready · Update now / Later", only on home (never over a
   project, never mid-row), never reloads by itself; a short What's new after the update.
8. **Install on your phone** sheet (iPhone Safari / Android Chrome / desktop steps, Chrome's prompt
   when offered) and a once-only home card.
9. **New project**: the craft first (opening on the one you last started), then "Have the pattern?"
   drop zone, then templates, then name; the 26-emoji wall folded into "Emoji 🧶 change".
10. **Home cards**: a progress bar, "sample" pill, and a spoken name with craft, status, where you
    are, % and when last worked; with 6+ projects in 2+ crafts the list groups under craft headings.
11. Toasts with an action last 6 s with a 44 px button; at most 3 stack; sheet ✕ is 44 px.
12. Tour engine skips targets that are invisible / inert / aria-hidden; the templates tour opens the
    new Templates section; the home tour points at the craft cards on first run.

## Friendliness bar (my screens) — first pass
1 First look: met on home/first run (one primary). 2 Words: met (plain, one line per row).
4 Touch: menu rows 52 px, chips 44, toast action 44, ✕ 44 — met. 5 Never lose work: samples
removable with Undo; update never reloads — met. 7 Finding things: menus grouped ≤ 7 per group,
Settings grouped — met (asserted). 9 Everyone: cards have full spoken names; chips aria-pressed;
progress words in aria-valuetext — partly (contrast pass still to do). 11 Help where you are: ⋯ →
Questions about <craft> everywhere — met. 3, 6, 8, 10, 12: see "Left".

## Frictions found walking the flows (and what I did)
- First screen had two primaries (New project and Take the tour) and a third ＋ New: one primary now.
- Nothing said what crafts were supported or let you try without a pattern: craft cards + samples.
- New project opened on Name + 26 emoji before the craft: reordered, emoji folded.
- Settings was one long scroll (themes, toggles, templates, backup, profile, OCR, all FAQ, crafts):
  index of sections.
- The ⋯ menu had 13–20 ungrouped items: grouped with explanations.
- The update toast vanished after 12 s; missed it = never knew: banner that waits for home.
- Seen in the samples, for other owners: sewing screen's "Get ready" strip runs words together
  ("Get ready0 of 4 ready›FabricPrintCutMark") at 375 × 812; a cross-stitch feature tip toast
  lingers after switching to a sewing project (toasts are not cleared on project switch).

## Looked at
375 × 812 Stardrop Night: first run, picked craft, crochet / knitting / cross-stitch / sewing
samples, home with four samples. (More sizes and themes: in progress.)

## For the owner of
- **js/app-sewing.js (sew-ux)**: the "Get ready" chip strip text is concatenated without gaps at
  375 × 812 on the sample tote (screenshot shell-ux 15-sew-sample).
- **js/sewing.js (sew-engine)**: "Bag panel (Fabric A) - cut 2 - 40 x 42 cm" reads note
  "Fabric A, Fabric A" (doubled); "Fabric B: Cut 2 lining panels 40 x 42 cm" reads the piece as
  "Fabric B".
- **All craft owners**: give `menuItems` a `group` and `sub` (most already do: 34 grouped items
  seen); FAQ entries are now filed under your craft automatically.

## Measured
**Contrast** (computed from each theme's variables in the page, WCAG formula, alpha blended):
before, `--accent-2` (the focus ring and the "on" switch) was 2.19:1 on the surface in Pelican Town
Spring and Fire & Blood; white text on the light danger / success fills of Stardrop Night was 2.97 and
1.71:1; Fire & Blood's success pill 4.15:1. Fixed in `css/themes.css`: spring `--accent-2 #b26f12`
(4.0:1), throne `--accent-2 #9a7a12` (3.7:1), throne `--success #426a3c` (4.9:1), dark text on the
danger / success fills of the two night themes (5.4:1, 10:1). Every text pair (text, muted text on
bg / surface / surface-2, primary-text on primary, accent-text on accent) now passes in all six
themes. Left: hairline `--border` is 1.2–1.5:1 in three themes (decorative; every control also has a
fill), header gradients were not sampled.

**Speed** (headless Chrome, 375 × 812, cache disabled, dev server, `performance` marks; "usable" =
`App.init` done, `performance.mark('thready-usable')`):
| run | first paint | DOMContentLoaded | usable |
|---|---|---|---|
| CPU ×4 (mid phone stand-in), cold | 780–804 ms | 669–689 ms | 668 ms |
| CPU ×4, second load | 348 ms | 238 ms | 237 ms |
| CPU ×1 | 96 ms | 157 ms | 156 ms |
32 scripts, 5.5 MB of JavaScript parsed up front: cross-stitch 1.49 MB (7 files), sewing 0.88 MB
(5), knitting 0.67 MB (3), shared engines and shell the rest.

**Lazy-loading the crafts: not done, on purpose.** It is under the 2 s bar already, and every craft
registers at script time with things the shell needs before its first project is opened: the
craft picker, its templates (`Store.registerCraft`), its `normalize` (the Store normalises every saved
project of that craft at load), its home-card summary, FAQ, tour, sample and settings. Splitting each
craft into a small "registration" file and a lazy "screen" file touches all nine other owners' files
and the Store's load path; doing it mid-wave risks corrupting a saved project read without its
craft's normaliser. The precache rule (every script precached) would still hold. Proposed for a later
wave: per craft a `*-reg.js` (metadata, templates, normalize, summary) loaded up front and the screen
loaded on first open via a `def.load()` promise. The counter tap path is untouched by any of this.

## xs-ux asks (done)
- ⋯ → History calls `def.history(body, project, ctx)` when a craft has it (a general hook, api §10);
  cross-stitch's History now shows its milestones / sessions. Screen crafts without one get a neutral
  empty line instead of "No completed rows yet."
- The ⋯ import row uses `def.copy.importLabel` / `importSub` ("Add your pattern"). Asserted (crafts 366).

## Counter wording follow-up (from counter-ux)
Crochet counter tour and FAQ now say ROUNDS DONE, "Repeat 3 of 6 · stitch 2 of 4" / "Before the
repeats", More ▾ / Next ▾, the grouped ⋯ with Go to a round, History by day, "next: <part>" with Go
(new FAQ), and ✋ buttons on the left (new FAQ + Settings → While you work → "Big buttons on the
left", per device, `localStorage['thready.workHand']`, deliberately not in the backup: it is about
the hand holding this phone). Knitting's tour lives in `js/app-knitting.js` (knit-ux): same words
needed there.

## Left (ranked by harm)
1. Import flow: words while reading, wrong-craft offer to switch (not started).
2. Knitting / cross-stitch / sewing tour depth is their owners' (counts: crochet 4 tours, ~30
   steps, 12 questions; knitting 1 tour, 3+ questions; cross-stitch 1 tour, 7; sewing 1 tour, 10).
3. Header gradients' contrast not sampled; border hairlines low in three themes.

## For the owner of (added 11-24)
- **js/app-sewing.js (sew-ux), js/app-knitting.js (knit-ux)**: supply `def.history(body, project, ctx)`
  (api/shell-ux.md §10) so History speaks your craft; knit-ux: the knitting tour should use the
  counter's new words (ROUNDS DONE, "Repeat 3 of 6 · stitch 2 of 4", More ▾ / Next ▾, grouped ⋯).
- **Coordinator**: `css/themes.css` changed two `--accent-2` values and one `--success` (contrast);
  the night themes' danger / success fills now carry dark text.

## Decisions for the coordinator
- Lazy-loading craft files: not done (reasons and numbers above); proposed a registration / screen split for a later wave.
- Shell preferences live in `settings.crafts.shell` (text size, last craft, sample ids): backed up,
  no Store schema change. Device-only (install hint, what's-new seen, ✋ hand) in localStorage.
- The update banner only shows when no project is open; a maker who never leaves a project gets
  the update on the next cold start anyway (navigation is network-first).

## Round 2 (11-24, after the knit-ux / xs-ux / counter-ux asks)
Suites at the end, run together: crafts **382 / 0**, sw 59, checksheet 64, sharecard 31,
pageviewer 37, templates 159, workmode 213, sewing-app 257, knit-ui 184, xstitch-app 342,
knit-counter 407, sewing-extras 124, xstitch-extras 121 — all 0 failed.

**knit-ux asks, done:** the import list says "written as sentences: kept as text, no rows" /
"3 lines not turned into rows (kept in the text)" for any section with `unread` / `notRead`; the
knitting sample keeps both parts (Brim and body, Crown) with text, gauge and the craft's own blank
template (asserted); `def.milestone(ev)` + `ctx.milestone` / `ctx.milestoneText` (api §11; the
counter's "piece N of M" and "part complete" toasts ask it, keeping "next: <part>" and Go); a title
that is a sentence fragment ("of socks") is never a name: the tidied file name wins (`nameFragment`,
asserted).

**1. Reading is never silent:** the drop zone shows the reader's stage words and page numbers, a
working Cancel, `role="status"` words, plain failures by code; `zone.progress(words, frac)` gives a
craft's own stages ("Drawing page 7 of 22") the same bar and Cancel (api §13). Not done: what was
found appearing as it comes (the parsers return at the end).

**2. Never lose work, on screen:** Settings → Backup and restore now says "Last backed up 3 days ago
· 2 projects changed since" (also on the index row and the home reminder), lists the safety copies
in plain words ("The app keeps the last 10 safety copies on this phone… a backup file is what protects
you if the phone is lost"), each opening a preview with per-project Restore and "Go back to this copy"
(both undoable), says whether the phone will keep the data, asks for persistence after a backup, and
shows the space used with each safe clean-up behind a confirm. Samples alone never nag. Looked at
375 × 812 Stardrop Night.

**3. Tours:** knitting, cross-stitch and sewing now have three each (their own screen tour + the
shell's "Starting a … project" and "Everything in the ⋯ menu"), plus "Keeping your work safe" for the
app; Help lists a craft's screen tour first. Each is walked to its end on the real screens in
crafts.test (5–8 cards each). Crochet keeps four.

**4. Lazy loading:** not this wave (numbers above; split proposal for the handoff).

**5. Contrast, round 2:** text on the header gradients, both ends, all six themes: Harvest Festival's
deep end gave 3.4:1 under the 18 px project title → `#e88a4f` (4.9:1); the rest 7.6–11:1. Controls whose
outline is the only boundary (text boxes, off switches, empty tick boxes, segmented controls) now draw
it in `--control-border` (= muted text, ≥ 4.5:1) instead of the hairline (1.2–1.5:1). Toggle hints 13 px.

**6. Home with 30 projects** (looked at 375 × 812 and 320 × 568): sticky "Find a project" + craft chips
with counts (wrapping, never hidden off-screen), last worked first, finished on the shelf and opened
when a search finds only finished ones, ＋ New always floating. The craft-heading grouping was dropped
for the chips.

**7. Consistency:** one voice for getting a pattern in, "Add your pattern" (shell default, menu, sheet
title, links, FAQ, tour), with the craft's own noun through `def.copy.importLabel`.

### Inconsistencies for their owners (paste-ready)
- **js/app-sewing.js (sew-ux):** five places still say "Import pattern" (the import sheet title
  line 4764, the empty-step lines 705 / 717, the pattern-sheet note 4919, FAQ 5626): use
  `ctx` wording "Add your pattern" (or set `copy.importLabel` and reuse it). sewing-app.test line 185
  matches /Import pattern/ on the sheet title: change it with the title.
- **js/app-knitting.js (knit-ux):** line 2406 "Import the PDF again (⋯ → Import pattern)" → "(⋯ → Add your pattern)".
- **js/app-xstitch.js (xs-ux):** `copy.importLabel` is "Add your pattern"; a chart craft's noun is
  "chart": "Add your chart" (and `importSub` as now).
- **All crafts:** route your own celebrations through `ctx.milestone` (api §11) and your undo toasts
  through `ctx.undoToast` (api §2); the working-mode names differ by design (Work in 3D / Stitch mode /
  Sewing mode), keep them, but each should appear under ⋯ → Working.
- **sew-ux / knit-ux:** `def.history` still missing (api §10).

## Round 3 (11-25): the data layer's 10 wiring steps
| data step | state |
|---|---|
| 1 safety copies screen | done in round 2; preview per project, Restore / Go back, Undo |
| 2 backup facts, persistence | done; `askPersistIfSensible` after a backup; persistInfo sentence |
| 3 storage screen | done; nearlyFull now also a calm toast with "See space" |
| 4 storage errors | **new**: the banner shows `event.words`; warnings are toasts |
| 5 two tabs | **new**: `onMerge` toast (once, kindly, with "Safety copies"), `markOpen` / `openElsewhere` once per project; conflict bar only for policy 'ask', reworded; the external-change toast reworded and rate-limited |
| 6 samples | **new**: `Store.createSample` (one per craft) + `Store.isSample` |
| 7 .json fallback | unchanged (hydrate-then-export, equivalent) |
| 8 import from a file | **new**: `integrity.problems` / `note` above the preview; rows use `words`; one-project restore already via the per-row Import / Skip |
| 9 undo labels | **new**: `ctx.undoWithWords` ("Undone: Stitch 2 on Main" + Redo); History opens with "Today: …" and a folded journal |
| 10 3D simple view | **new**: Settings → While you work → "Simple view for 3D", tier in words; the first-open `measure` belongs to whoever owns the 3D view (counter-ux) |
Plus `onPage` streaming: the drop zone shows "Found: Head, Body (so far: still reading)" for crochet and
knitting, and any craft can supply `def.importPreview` (api §17). PDF errors already used `err.words`.

Suites (11-25, together): crafts **392 / 0**, sw 59, checksheet 64, sharecard 31, pageviewer 37,
templates 159, workmode 227, sewing-app 259, xstitch-app 347, knit-counter 407, backup 241,
store-safety 586 — 0 failed. knit-ui 189 / 2 ("the join row says what to do first", the knit-lead
order): knitting's lead-note widget, `css/knitting.css` was being edited at the time; none of my files.

For the owner of: **counter-ux** — call `ctx.undoWithWords()` (or `App.ctx.undoWithWords`) from the
bottom-bar Undo so it says what it undid and offers Redo; call `Diagram.quality.measure(handle)` on the
first 3D open when `Diagram.quality.get()` is null. **Craft owners** — `def.importPreview` (api §17).

## Round 4 (11-25/26): the crocheter tester's findings that are mine
| # | finding | what changed |
|---|---|---|
| 6 | Saving on the bee's Big tab imported all three sizes and opened on Keyring | alternative sizes (size groups that are not a pattern book) now import ONE size: "Which size are you making? Importing the Big size only: pick another tab to make that one instead." The open tab is the answer (the choice follows the tab), "Import every size instead" is one tap away, and the project opens on the size on screen (`openOnGroup`, New project and the import sheet). Pattern books keep their own single-pattern rule. |
| 21, 2 | the words promise a picture, the picker takes only PDFs | crochet / knitting words now promise only what their picker takes ("Choose the pattern PDF, or paste its text…"); a screen craft whose own words promise a picture gets pictures in the New project picker too; `def.importAccept` may be a function. Zone label "Tap to choose your pattern PDF (or drop it here)". |
| 20 | two stacked "Cancel" buttons while reading | the reader's button is "Stop reading" |
| 19 | toasts cover −1 / Work in 3D / reset | on a project screen toasts drop in under the header (`body[data-screen]`), clear of the actions row and the bottom bar; in full screen below the HUD header; tap a toast to put it away |
| 18 | the tour named two homes | one home, ⋯ → Help → Show me around (Settings → Help and tours opens the same Help sheet); the sample's last card says so |
| 7 | the tour quoted "Group 2 of 3" | the counter tour uses today's counter words (round 3); asserted from the file |
| 12 | names from the file run together | the reader's own title when it gives one (`parserOf(craft).title`), else the tidied file name with spaces ("AmigurumiBeePatterns" → "Amigurumi Bee Patterns"); the same for screen crafts' hand-off names |
| — | "working mode" named nowhere she could find | the shell's user-facing words never say "working mode": each craft's full-screen mode is called by its own name (Work in 3D, Stitch mode, Sewing mode), "full screen" when speaking of all three; the engine fallback label is "Full screen" |
| — | does reopening say where I was? | the app already reopens on the project you were in (every craft); after a break of 5 min or more it now says "Welcome back to Bee: Big · Body · Rnd 12 of 29 · 3/42 sts" once (toast + announcement) |
| 26 | home card showed a part only looked at | the card speaks for the part last counted on when the selected one is untouched |
| 24 | rename hidden | ⋯ → This project → "Name and emoji" (every craft) |
| 25 | frogged on the "Finished shelf"; no Undo on status | the shelf is "Finished and put away (n)"; status toasts carry Undo (with the store's words) |
| 27 | "Settings for shell"; "4 projects" naming 3 | settings changes in plain words ("text size and samples", "knitting settings"); safety copies say "… and 1 more" |
| 28 | Settings → Crafts had only two crafts | every craft is listed; crochet opens its counter settings |
| 29 | which themes are light? | each theme card says "light" or "dark" |
| 8 | search at 4 projects? | the search and craft chips appear from **8 projects**: below that the whole list fits on one or two phone screens, last worked first, and a search box would be one more thing to read on a first visit; at 8+ a phone needs scrolling to find one |

Not mine (routed): parser / counts / repeats / wrapped lines / one-piece garments (crochet-engine); the
stitch-button layout, Pixel Wyrm counter card, "ROUNDS DONE" on rows in Work in 3D, buzz-group wording,
"Way up", the first tap swallowed after a sheet closes (counter-ux). "goes back to 25 Nov" on the same
day is the data layer's `words` (data: add the time when it is today).

For the owner of the counter (counter-ux): `js/app.js` `ensureWorkSession` still labels the session
'Working mode' (announced on open): please say "Work in 3D" so the one name is used everywhere.

**sw-version:** `bash tools/sw-version.sh --check` FAILS as expected mid-wave (sw.js h9ab0f08b28, files
hash to a new value): many precached files changed this wave. Run `tools/sw-version.sh` (or let the
pre-commit hook) at commit time, after every worker has stopped; no new runtime file was added by me
(nothing to add to index.html or PRECACHE_URLS; sw.test 59 / 0 checks that).

Suites at the end of round 4 (11-26, together): crafts **407 / 0**, sw 59, checksheet 64, sharecard 31, pageviewer 37, templates 159, workmode 251, sewing-app 259, xstitch-app 347, knit-ui 194: all 0 failed. (An earlier run caught counter-ux mid-edit, `updateCrochetPhases` undefined, and templates 158 / 1 on a store estimate; both green on re-run.)

## Round 5 (11-26): the knitter and the sewist
Baseline at the start: crafts 407, sw 59, checksheet 64, sharecard 31, pageviewer 37, templates 159,
workmode 259 / 1 (counter-ux's "I'm at the length", mid-edit).

1. **Page images after a knitting import: not a regression in the shell flow.** Driven headless
   through the real New project sheet (Knitting, `knit-interweave-8-socks.pdf` on the zone, Save):
   `BlobStore.keys('p:<id>:')` = `chartpage:6`, `chartpage:7`, and `Store.chartPages` lists four
   charts, all with images ("Leg, size 7"", "Foot", "Leg, size 8½"", "Leg, size 9½""). By design a
   knitting import keeps only the pages its charts are on (`knitAttachCharts`, after Save, off the
   critical path) and crochet keeps none, so "no `p:` entries" is expected for a pattern with no
   chart found. The knitter's case (chart found, "page not kept") matches pdf.js waiting on
   `requestAnimationFrame` while the Browser pane is hidden (HANDOFF: "pdf.js cannot draw pages while
   the pane is hidden"): the render never ran, so the chart was kept without its picture. Her screenshots were
   declined, i.e. the pane was hidden. Nothing to fix in the shell; knit-ux could say "the page picture
   could not be drawn" instead of "not kept" when `noImage` is set.
2. **The check is for the picked size, and says so.** The import's "See the check" table parsed the
   text without the size (so the first size's numbers wore the ticks); it now parses at the picked
   size, the title says "· size M" and the summary starts "Size M:"; before a size is picked it says
   "Pick your size to check its numbers. Shown for the first size:". The "Your size" heading is no
   longer red (" · pick one" in muted text), and its hint promises only what happens ("Targets, counts
   and the check follow your size, and your number is highlighted in every instruction").
3. **Names**: `Patterns.title` (crochet-engine §6) through `importedName` (round 4), asserted.
4. **Row or Round per line** in the check, from `Line.workedIn` (`js/checksheet.js`), asserted.
5. **Back up everything** now says, after saving, what and where: "Backup saved to your Downloads:
   “thready-or-not-backup-2026-11-26.thready”, 4 projects and 63 page pictures. Keep it somewhere
   safe." (9 s, "More" opens Backup and restore); the menu line says "Saves one file with every project
   (to Downloads, or where you choose)". After, not before: one tap stays one tap, and the words come
   with the file.
6. Others in my files:
   - welcome tiles say what lives there ("clothes, bags, quilts", "sweaters, socks, hats", …) (sewist 2)
   - the sample's tour offer waits until the sample's (shorter) toast has gone (sewist 3, knitter 38);
     a tour card that points at nothing now holds the whole screen, so a tap behind it cannot change
     the page under it or seem to close it (knitter 38)
   - a file dropped in New project starts from the craft's blank, never a template's made-up pieces;
     the drop-zone note is plain ("Choose the file and the app reads it, then shows you what it found.
     Nothing goes into the project until you say Import.") (sewist 8, 9)
   - a screen craft's template card says what it sets up, never just "Main" (sewist 8)
   - "frogged" is "Set aside" for sewing and cross-stitch (status sheet, menu line, card pill, toast) (sewist 58)
   - Save as template: the name field is named "Template name" for a screen reader, a sewing template
     starts with the craft's emoji, not 🧶 (sewist 67)
   - the drop zone's result line: "Read 9 pages · side-by-side columns put back in reading order. What it
     found is below." (no "characters", no "untangled")
   - **PageViewer refits** when its frame changes size (ResizeObserver, window resize fallback): at fit it
     stays fitted; zoomed in, the middle stays in the middle. pageviewer.test 39 / 0 (2 new). This is
     the sewist's tiny-strip page in sideways Sewing mode.
7. **"First tap after a sheet closes is swallowed"** (crocheter 22): looked in the sheet code. A sheet's
   `<dialog>` is closed and removed from the page synchronously on ✕, Escape, backdrop tap or
   `api.close()` (no close animation, no lingering backdrop, no pointer-events window); in the
   no-`showModal` fallback the same. `showModal()`'s own focus restore puts focus back on the opener,
   which is why the next tap on that same control can look like "only a focus ring". Not reproduced;
   if it recurs, the opener (counter-ux's big number) should treat a click as a click whatever the focus.

Suites at the end (11-26, together): crafts **413 / 0**, sw 59, checksheet 64, sharecard 31,
pageviewer **39 / 0**, templates 159, workmode 267, sewing-app 282, xstitch-app 360 — 0 failed.
knit-ui 213 / 0 on a re-run alone (138 / 30 once, all in stretch / shaping / note store
reads ("the store sees a stretch on row 7 (null)"), i.e. knit-engine's `js/store.js` / `js/knits.js`
mid-edit; none of my files are on that path.

## Round 6 (11-26)
Baseline: crafts 413, sw 59, checksheet 64, sharecard 31, pageviewer 39, templates 159, workmode 274: all 0 failed.

1. **Send this project / Back up everything always answer** (stitcher): a tap shows "Making “Robin” into
   one file…" at once, then exactly one of: "Your browser saved “robin-2026-11-26.thready”, with 3 page
   pictures (usually in Downloads). Open it on another phone with ⋯ → Open a project file." / "Sent …" /
   "Not sent. “Robin” is still here as it was." / "Could not make the project file. Nothing was changed;
   try Back up everything instead." The backup says only what the app knows: "Your browser saved the
   backup (usually in Downloads): …"; a cancelled share says "No backup made. Nothing was changed."
   (Her silent tap was the share sheet in the pane, which neither resolved nor said anything.)
2. **Leaving a half-done import asks once** (knitter #31): New project with a pattern read and nothing
   saved: Cancel, ✕, Escape or a tap outside ask "Leave without saving? The pattern you read is not kept
   unless you Save." (Stay / Leave). A general sheet option: `openSheet({ confirmClose(api) → null |
   Promise<bool> })`, `api.requestClose()`. Asserted (4). **Size chips** (knitter #30): they are
   already radios (`role="radio"`, `aria-checked`, in a `radiogroup` named "Your size", arrow keys
   move): the right semantics for one-of-N; no aria-pressed added.
3. Her other shell items are already covered (first open and tiles, the tour, Settings grouped and
   explained). "High contrast findable" is cross-stitch's own setting (xs-ux below).
4. **Consistency pass, the four "⋯" menus** (read from the live menus of the four samples; pictures
   at 320 × 568 Pixel Wyrm read: everything wraps, nothing clipped):
   - fixed: crochet / knitting now have **⤢ Work in 3D under Working**, as cross-stitch (Stitch mode)
     and sewing (Sewing mode) do; "This project" is in one order everywhere (Checklist, then Name and
     emoji); menu icons have a fixed width so labels line up whatever the glyph.
   - same everywhere now: Working first with "Add your …" (crochet / knitting / sewing "pattern",
     cross-stitch "chart"), This project (Checklist · Name and emoji · Notes · History · Status · Save as
     template, plus the craft's own log), Save and share (Share a picture · Send this project · Open a
     project file · Back up everything), Help (Questions about <craft> · Show me around).
   - **For xs-ux:** Save and share holds 8 items (Framed picture, Watch it grow, Print the chart, Save as
     an .oxs chart file + the four shared ones): over the 7 of BUILD.md point 7; Framed picture and
     Watch it grow belong under "Cross-stitch tools". "High-contrast chart" is only in Settings: offer
     it from the chart ("Hard to tell colours apart?").
   - **For sew-ux:** "Fitting log" sits before "Name and emoji" in This project; put craft items after
     the shared ones (Checklist, Name and emoji, Notes, History, Status, Save as template, then yours) or
     in Sewing tools.
   - **For knit-ux:** "Note on this rnd" (Working) vs crochet's notes on rows in Placing / Notes: same job,
     two homes; and the long-rows switch reads as a sentence ("Long rows: a tap counts a repeat (switch to
     stitches)"): "Long rows: count repeats" with the state in the sub line.

Suites at the end (11-26, together): crafts **417 / 0**, sw 59, checksheet 64, sharecard 31, pageviewer
39, templates 159, sewing-app 292, xstitch-app 360: 0 failed. workmode 273 / 1 ("a repeat to a length
says repeat 3 alone", counter-ux's readout) and knit-ui 225 / 1 ("Which heel flap?", knit-ux's new
heel-flap choice) were mid-edit by their owners; none of my files are on those paths.

## Round 8 fix (11-26): an Undo toast never outlives its step
Owner's re-walk (knit-ux): after the heel-flap choice was changed and undone from the bottom bar, the
toast "Working Linen stitch heel · Undo" stayed up. Now every toast whose action is "Undo" (any craft,
`ctx.toast` or `ctx.undoToast`) remembers the step it was made for (`Store.undoLabel()`); a newer Undo
toast replaces it at once, and on every render (bottom-bar Undo, keyboard, a newer change) any Undo toast
whose step is no longer the latest undoable one closes. crafts.test 420 / 0 (3 new: shown, gone after the
bottom-bar Undo, replaced by a second change); workmode 277, knit-ui 234, sewing-app 292, xstitch-app
367, all 0 failed. `js/checksheet.js` not touched.
