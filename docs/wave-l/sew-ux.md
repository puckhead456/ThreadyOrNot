# Wave L report: sew-ux

Owner of `js/app-sewing.js`, `css/sewing.css`, `js/app-sewing-extras.js`, `css/sewing-extras.css`,
`test/sewing-app.test.html`, `test/sewing-extras.test.html`, `test/sewing.gallery.html`.
API: `docs/wave-l/api/sew-ux.md`. Status: first pass DONE (2026-11-24); the session stopped once
mid-pass (2026-11-19) and resumed with nothing lost.

## Suites
| Suite | Baseline (2026-11-19, before my first edit) | Now (2026-11-24) |
|---|---|---|
| sewing-app.test | 171 / 0 | **238 / 0** (+67, every wave L change asserted) |
| sewing-extras.test | 124 / 0 | 124 / 0 |
| sewing.test | 1197 / 0 | 1197 / 0 |
| sew-visual.test | 171 / 0 | 192 / 0 (sew-engine's additions) |
| crafts.test | 309 / 0 | 362 / 0 (shell-ux's additions; 3 reds mid-wave were cross-stitch / knitting files being saved) |
| workmode.test | 111 / 0 | 167 / 0 (counter-ux's additions) |
| checksheet.test | 64 / 0 | 64 / 0 |

## What a sewist sees now that they did not
1. **Get ready.** A new project opens on a "Get ready · 0 of 5 ready" card in place of the empty 0 %
   strip: Size · Fabric · Print · Cut · Mark (a bag: no size; a quilt: fabric and cut only). Tap it
   for the list in the real order; each stage opens its own sheet (size, fabric and shopping list,
   pattern sheet, cutting board) and has **Mark done** / **Skip** under it, one tap, undoable,
   never required. Choosing a size, cutting every piece and taping every tile mark their stage done
   by themselves ("✓ Done, from what you ticked"). "Start sewing" (or ticking step 1) puts the
   progress strip back; Get ready stays in ⋯ → Working. On a screen under 700 px tall the card is
   one line, so Step done stays in reach.
2. **Size, one calm screen.** With measurements typed, the sheet answers first: the suggestion (with
   "Use M"), the designer's rule quoted with its page, Your size; then my measurements (with the cm /
   inches switch beside them), then the chart. Before: the suggestion sat below the fold at 812.
3. **Chips that explain themselves.** Trim, topstitch, edgestitch, understitch, baste, foot, nap,
   press and fuse are buttons: a plain sentence with the step's own amount ("6 mm from the edge");
   a foot the app guessed says it is a suggestion; nap quotes the booklet. Press / Fuse still open
   the timer.
4. **A note and photos of your own make on a step**, one tap from the bottom bar (📝 Note replaces
   🧷 Notions, which lives in Get ready). Photos are kept on the phone (`p:<id>:stepphoto:…`, so the
   .thready backup carries them), shown as "📷 2 photos" on the step card, opened large in the page
   viewer, removed only after a confirm.
5. **The drawing first, the page one swipe further.** Tapping a step's drawing opens the drawing
   large (pinch to zoom), with the whole page as the next picture (was: straight to the page).
6. **Sideways and on a tablet.** Landscape phone (812 × 375) and tablet landscape: two columns, the
   step on the left, Step done and Sewing mode kept in view on the right (sticky). Before: only the
   strip and the step card were visible; the button was below the fold. Sewing mode sideways: the
   hints wrap in a row and the step text gives them room.
7. **Sewing mode says its keys once** (pedal / ← → / Space) and offers, once, to keep the screen awake.
8. **Version-only pieces asked once.** "Robe Front · Curvy size only (2): Making it / Not making it".
   "Not making it" dims the row "not for your make" and leaves it out of "X of Y pieces cut" on the
   cutting list, the step screen and the cutting board. The app never guesses what such a row
   replaces (Shannon's robe also lists "Main Cuddle" and "Cuddle" fronts: fabrics, not versions).
9. **Celebrations:** "Half-way there: 3 of 6 steps done" (patterns of 6+ steps), and a "Finished! 🎉"
   sheet that offers a photo of the make (`p:<id>:made`). The doubled "Everything's cut" toast is gone.
10. **"Where was I":** reopening a project after 8 hours or more says "Welcome back: Step 3 of 5
    (last sewn 2 days ago)".
11. **Grouped ⋯ menu**: every sewing item names its group and a one-line sub — Working (Import,
    Sewing mode, Get ready), The pattern (Pages, Pattern sheet, Size & alterations, Fabric and
    shopping list, Words in this pattern), Sewing tools (Machine settings, Cutting board, Quilt top,
    Quilt calculators, Fabric colours, Press and fuse timer), This project (Fitting log, …).
12. **Import, honest and kind:** a missing step reads "Some step numbers were not found. Often a
    booklet restarts its numbering in each section, or a step sits in a picture. What was read is
    safe to import." with the fixes listed (add the step by hand: ☰ Steps → ＋ Add step; make steps
    from paragraphs; the text reader for picture pages; keep the pages). A project imported with no
    steps (Moda Charm Monday) says so and points at the step list instead of "Import the PDF".
13. **Parity:** a sewing template now keeps the pattern (steps, cutting list, notions, fabric, size
    chart, seam allowance), the size chosen, alterations, fitting log and machine settings, and clears
    progress and the old project's pictures (was: name, emoji and checklist only). `def.sample()` is a
    tote bag (7 steps, 4 cutting rows, a 2-row fabric table, notions). Six new FAQ entries, two new
    tour stops (Get ready, Note), the tour filed under sewing; the stale "tap ✂" FAQ fixed to ✎.

## Friendliness bar, my screens
| # | Point | State | Evidence |
|---|---|---|---|
| 1 | First look | met | fresh project opens on Get ready + step 1 + Step done; empty project after an import says what happened (asserted) |
| 2 | Words | met | chips explain themselves; "Making it / Not making it"; no "alternative", "group", "prep" on screen |
| 3 | Honesty | met | auto-done says "from what you ticked"; foot guesses say "suggestion"; version rows never guessed |
| 4 | Touch | met | Done / Skip / alternative chips ≥ 44 px (asserted); photo ✕ 44 px with a confirm; Step done in view sideways (asserted) |
| 5 | Never lose work | met | Get ready and alternatives undoable (in craftData) or one tap to revert; photo removal confirmed |
| 6 | Feedback | met | every new tap gives `fb` + announce; real imports: text 0.2–2.9 s, import with pages 4.4–12.9 s (below) |
| 7 | Finding things | met | grouped ⋯ with subs; the three mid-step needs (steps, cut, note) in the bottom bar |
| 8 | Reading | met for new parts | Get ready text contrast 6.95 / 6.30 / 5.03 (Night / Pixel Wyrm / Spring, asserted); new CSS uses `--text-scale` |
| 9 | Everyone | met | Get ready card's name lists every stage's state; pressed states on chips; focus keys kept across re-render |
| 10 | Consistency | met | shell sheets, chips, page viewer, grouped menu, confirm sheet |
| 11 | Help where you are | met | pedal tip once; tour stops for Get ready and Note; FAQ for each new thing |
| 12 | Fast | met | Get ready is computed from craftData already normalised; photos listed once per project and cached |

## Parity with crochet
| Crochet detail | Sewing before | Now |
|---|---|---|
| Counter / big button, undo | has it | has it |
| Import review with checks | has it | + kind "what was missed" fixes |
| Part list | step list | has it |
| Working mode | has it | + landscape, keys tip, awake offer |
| Templates | name, emoji, checklist | **full seed** (pattern, size, alterations, fitting, machine) |
| Sample project | none | **tote bag** (`def.sample`) |
| Tours | 9 stops | 10 stops, two new targets, filed under sewing |
| FAQ | 10 | 16 |
| Celebrations | all done, every 10 steps, milestones | + half-way, finished sheet with a photo |
| Alerts / reminders | seam allowance reminder | + one-time tips; "welcome back" |
| History | `Store.counted` per step / cut / unit | unchanged (reads well: section names as parts) |
| Notes on a row | note on a step | + photos on a step |
| Project summary card | engine `summary` | + `SewingApp.summaryLine` (steps, size, cut, unit) for the shell |
| Settings | craft settings | unchanged |
| Backup | blobs under `p:<id>:` | photos and the made photo under the same prefix |

## Real booklets walked (headless, through the import sheet's own drop zone)
`test/sewing.gallery.html?card=real&pdf=<fixture>&stage=review|step|ready|cutting|size|board|menu|work|quilttop`
(`&pages=0`, `&meas=92,76,102`, `&at=<step>`, `&w=` / `&h=`). Measured (text ready / import with pages):
Mabel bag 0.9 s / 7.6 s (13 pages, 10 drawings, 17 cutting rows); sundress 0.4 s / 4.4 s (9 pages,
7 drawings); bathers 2.2 s, size M suggested with ease −15 cm; Shannon robe 0.6 s, 76 cards, two
version rows; Harmony 1.7 s / 11.8–12.9 s (17 pages, 30 cutting rows, units 2a / 2b on the button);
Moda Charm Monday 0.2 s, 0 steps, 6 cutting rows; Westend 2.9 s, 14 of 17 pages pictures; Albion
1.8 s, 19 cards.

## What I looked at
Every PNG read by me. Sizes 375 × 812, 375 × 640, 320 × 568, 812 × 375, 1280 × 800. Themes Stardrop
Night, Pixel Wyrm, Pelican Town Spring. Cards: ready, ready-sheet, alt, note, explain, finished,
menu-garment, sample, missed (new), step / step-fig / step-unit-fig / work / work-unit / size / menu
(again), and real: mabel-step, mabel-ready, sundress-step, sundress-land, bathers-size, robe-cutting,
robe-menu, westend-review, albion-review, harmony-step, harmony-top, moda-step, moda-ready.
**The IndexedDB cards render headless now**: a real-time CDP shooter (Emulation.setDeviceMetricsOverride
+ Page.captureScreenshot after the card's "ready:" title; no virtual time) draws the figure cards,
the quilt top and real imports with page images. The script is in my scratchpad; it is 60 lines of
PowerShell built on `tools/cdp-page.ps1` and could live in `tools/` (coordinator's call).

## Frictions found walking, and what I did
| Where | Friction | Done |
|---|---|---|
| Fresh project | nothing says what to do before step 1 | Get ready |
| Size sheet | suggestion below the fold | answer first |
| Landscape | Step done below the fold | two columns, sticky button |
| Sewing mode sideways | hints stacked into the Next box | row of hints, shorter text box |
| Setup chips | "Trim to 1/4"" etc. did nothing on tap | explain sheet |
| Step drawing | tap jumped to the whole page | drawing first, page next |
| Robe cutting | "Robe Front" three times, curvy counted | asked once, left out on "Not making it" |
| Cutting | "Everything's cut" toasted twice | once |
| Moda Charm Monday | "Import the PDF from ⋯" right after importing it | says no steps were found, points at the step list |
| Missed step | "step 3 missing" alone, no way forward | kind lead + fixes |
| 320 px Pixel Wyrm | bottom-bar words clipped | 10 px nowrap labels under 360 px |
| ⋯ menu | everything under "Sewing tools" | grouped with subs |

## For the owner of `js/sewing.js` (sew-engine)
1. Please keep `craftData.prep` in `normalize`: `{ started: bool, ready: { size|shop|print|cut|mark:
   'done'|'skip' }, alt: { <cutting row id>: 'yes'|'no' } }`. Until then the app keeps the same object
   in `Store.craftSettings('sewing').prep[projectId]` (probed once; works either way; asserted).
2. A real "one of these" model for cutting rows (`onlyFor: 'Curvy'`, `alt` groups) would let the board
   say what a version row replaces. Today the app only asks "making it?" per row.
3. The importCheck "step N missing" on section-restarting booklets (Shannon robe) is still the
   engine's wording; the app now adds a kind explanation and the fixes.
4. Harmony's quilt top is a picture ("fills in as a whole"); block-by-block filling needs the vector
   model (`SewQuilt.fromShapes`) on more layouts (sew-engine / sew-figures).

## For shell-ux
- `def.sample` and `def.template` are live for sewing; `SewingApp.summaryLine(p)` is there if the home
  card wants a sewing line ("3 of 8 steps done · size 42 · 12 of 20 pieces cut").

## For counter-ux (`js/workmode.js`)
- **Landscape 812 × 375, Sewing mode, a step with three hints**: the third hint ("Size 42: …up the
  hem by 56 cm") is cut off behind the NEXT box (gallery `card=work&h=375&w=812`). The readout stack
  keeps the left half only and does not scroll; the right half above BACK / NEXT is empty. Either let
  `.work-stack` scroll above the NEXT box, or use the right half for hints when the HUD is wider than
  tall. I wrapped the hints into one row and shortened the step text box (`css/sewing.css`), which
  fits two hints, not three.

## What is left, ranked by harm to a maker
1. Sewing mode sideways hides a third hint behind NEXT (counter-ux's HUD, note above).
1. Quilt top does not fill block by block on Harmony (picture mode) — engine / figures.
2. Version rows are asked about individually; "replaces" is unknown (engine model).
3. The quilt unit's own picture on the big button (S4) is still not built (decided in wave K).
4. An "I'm short on fabric" helper: not built — the app cannot honestly re-plan a layout.
5. A real phone pass: landscape sticky column on iOS Safari, photo capture from the camera.

## Decisions for the coordinator
- The bottom bar's Notions became Note (Notions live in Get ready and the mini rows). Reversible.
- Get ready state lives in craft settings until sew-engine keeps `craftData.prep`.
- The CDP shooter could join `tools/` as `tools/cdp-shot.ps1`.

---------------------------------------------------------------------------------------------------
# Round 2 (2026-11-24)

## Suites after round 2
sewing-app 257 / 0 (+19 this round) · sewing-extras 124 / 0 · sewing 1224 / 0 · sew-visual 197 / 0 ·
crafts 382 / 0 · workmode 213 / 0 · checksheet 64 / 0 (others' additions in the counts; sew-visual was 195 / 2 once mid-save of sew-engine's quilt files, green alone a minute later).

## Done
1. **`tools/headless-shot.sh`** (new, mine): the real-time screenshot tool for every worker (two-line
   usage at the top, details in `docs/wave-l/api/sew-ux.md`). Tested on a plain page, a gallery card
   with an IndexedDB figure, a batch list and real PDF imports.
2. **Tiana's Margo / Colette (layered print-at-home) walked** through import → Get ready → Print:
   - **Defect fixed: the tape-up map was invisible** (its host collapsed to 0 px inside the sheet; a
     flex child with `overflow-x`); now drawn (426 px in the test, asserted).
   - A pattern-sheet PDF picked as "the instructions" (Margo A4 is the sheet file) now says so in the
     review ("This file is the pattern sheets … not the instructions"), keeps it as the sheet, and the
     step card says to import the instructions next; Get ready shows Print and Mark for it.
   - Seen and handed on: the A4 map draws 8 tiles (rows 2–3, columns 2–5) for "0 of 15 sheets taped",
     with an empty first row and column (sew-engine: tile positions / count).
3. **Westend (picture pages)**: the review is honest ("Mostly pictures of text: 14 of 17", the reader
   offer, the fixes). After importing anyway, the empty step card now has buttons, "📄 Read the
   booklet’s 17 pages" and "☰ Make or add steps", instead of words only (asserted).
4. **Version-only pieces as one choice**: sew-engine's `altGroups` / `chooseAlt` landed; the cutting
   list asks "Regular size or Curvy size?" once, says what it counts until chosen, and the choice
   replaces the right pieces in every count and on the board (asserted with engine-shaped rows). The
   app's per-row question stays only for rows the engine left ungrouped.
5. **`craftData.prep`** is kept by normalize now; older settings copies move over on the next change.
6. **Unit picture on the big button**: built, feature-detected on `units[i].fig` (none supplied yet).
7. **Quilt top block by block**: the extras already fill per block from a vector model; Harmony is still
   a picture model, so nothing changes until sew-engine supplies one (asked).
8. **Tablet**: 768 × 1024 and 1024 × 768 show the whole step beside its drawing (12 lines before
   "Show the whole step"), Step done a sensible size (44 vh, ≤ 360 px) beside it in landscape; the
   cutting board sheet (640 px) has room. Looked at in Stardrop Night and Spring.
9. **Shared bits adopted**: undo toasts say what came back ("Undone · …"); `def.copy.importLabel` /
   `importSub`; `def.history` (asked by shell-ux); the left-handed working-mode option comes free
   from the engine (checked: nothing for a craft to do); counter-ux made Sewing mode's hint column
   scroll on its side, closing my round-1 note.
10. **Get ready card structure** (shell-ux's ask): a region with a real button "Get ready · 0 of 4
    ready ›" and a list of named stages with their states ("Size, to do"), reading order kept for a
    screen reader and as text (asserted; looked at in a screenshot).

## Still open (ranked)
1. Harmony's quilt top fills as a whole (needs a vector model from sew-engine).
2. Unit pictures on the button wait for `units[i].fig` from sew-engine.
3. Margo's tape-up map: 8 tiles drawn of 15 counted, offset by an empty row and column (sew-engine).
4. Picture-only booklets (Westend) can be read only at import time (the PDF is not kept), so the text
   reader cannot be offered again later from the step screen.
5. A real phone / tablet pass (camera photo, iOS sticky column).

---------------------------------------------------------------------------------------------------
# Round 3 (2026-11-25): shell-ux's consistency asks, the engine's quilt data

Suites (all together): sewing-app **259 / 0**, sewing-extras 124 / 0, sewing 1233 / 0, sew-visual 205 / 0,
crafts 382 / 0, workmode 221 / 0, checksheet 64 / 0. (One crafts red seen mid-run, "the ⋯ import row
uses the craft’s own words (Add your chart)", is cross-stitch's; green on the full run.)

## Done
1. **One voice: "Add your pattern"** everywhere sewing said "Import pattern" (sheet title, ⋯ row via
   `def.copy.importLabel` / `importSub`, the empty step card, Sewing mode's empty line, the pages
   sheet, the sheet-file note, the FAQ); sewing-app.test lines 185 / 204 follow.
2. **Celebrations through `ctx.milestone`** (one `milestone(ev, action?)` helper): engine milestones,
   unit all made (keeps its "Step done" button through `milestoneText` + the same buzz / announce),
   half-way, every 10 steps, project finished, all cut (app and board), the photo of the make.
3. **Undo toasts through `ctx.undoToast`** for reversible actions (note saved / removed, "Cut all",
   a size chosen); the Undo itself says what came back.
4. **The shared import bar (`zone.progress`)**: the import sheet keeps the drop zone's own open handle
   (`onPages`), and "Keep the pages" renders through the zone's bar ("Keeping the step pages first:
   page 9 (3 of 17)") with its working Cancel, which keeps the pages saved so far. Mabel: 13 pages kept
   through it (gallery real card). The old private bar stays as the fallback.
5. **`def.history`** and the **Get ready list structure** (round 2) stand.
6. **Unit pictures on the big button** (sew-engine §6b): after import, `SewFigures.unitPictures` +
   `renderCrops` cut each clean unit drawing and keep it as `unit.pic`; the big button shows it whole,
   small, on white in its corner (not a faint background: the count keeps its contrast). Harmony: 13 of
   15 units get one (7a / 7b honestly none). Asserted on a synthetic unit; looked at on Harmony at 812
   and 640 (Pixel Wyrm).
7. **Quilt top block by block** (sew-engine §6a): Harmony now keeps a vector model ("0 of 17 blocks
   made"); with every unit made, 4 of 17 blocks colour in on the layout.
8. **Margo's tape-up map** (sew-engine §4d fixed the 0 / 1 numbering): all 15 sheets, 1A–3E with their
   pages, at 375 × 812.
9. Templates drop `unit.pic` / `unit.fig` (blob keys of the old project).

## For sew-engine (`js/sew-quilt.js`)
- Harmony quilt top with all units made (gallery `card=real&pdf=sew-freespirit-harmony-quilt&stage=quilttop&made=17`):
  white rectangles are drawn outside the quilt (left and right of the top and bottom borders, over the
  page margin), and only 4 of 17 blocks fill although every unit counter is full ("68 of 72 units
  made"); the B2 / B3 blocks stay grey.

## Still open
1. Harmony's quilt top: the white patches and the 4-of-17 fill above (engine).
2. At 375 × 640 in Pixel Wyrm a quilt unit step leaves only the top of the big button above the bar
   (the step text, chips and units take the room; it scrolls).
3. Real phone / tablet pass.

---------------------------------------------------------------------------------------------------
# Round 4 (2026-11-25): the sewist tester's list (docs/wave-l/testers/sewist.md) and sew-engine's data

Baseline before this round: sewing-app 259 / 0, sewing-extras 124 / 0. Now (all together):
sewing-app **282 / 0**, sewing-extras 124 / 0, sewing 1258 / 0, sew-visual 208 / 0, crafts 407 / 0,
workmode 260 / 0, checksheet 64 / 0.

## Her ranked list, mine
| # | Item | Done | Evidence |
|---|---|---|---|
| 23 (blocker) | What to buy listed both bolt widths | One block "Fabric, size 42: one of these · 1.9 m of 150 cm wide OR 2.4 m of 115 cm wide", "Buy one of these, not both. Type how wide…"; the shopping list one line "… OR … (buy one)"; with a width typed, the one figure. Uses sew-engine's `widthChoice` / `widthChoices`, falls back to same-name-different-width | asserted; real sundress at 375 × 812 |
| 73 | My size's number as the main thing | The step text marks "56 cm" large (accent), the printed run dimmed after it "[all sizes: 50 (52, 54, 56, 58) cm]"; the separate chip only for a number not found in the text; Sewing mode's line reads "by 56 cm (size 42) from…" (no half-hidden chip); "Show the whole step" never sits over the number | asserted; 375 × 812, 320 × 568 Pixel, 812 × 375 |
| 35 / 36 | Sewing mode sideways: small text, SA hidden | Text 21 px sideways; the seam allowance sits under the big step number ("Seam 1.5 cm"), always on screen (the SA hint is not repeated) | 812 × 375 shot |
| 40 | Page viewer a 20 px strip sideways | **shell-ux's** (`js/pageviewer.js`): `fit()` runs once at load from the frame's size then; no refit on resize / rotation. See "For shell-ux" | — |
| 20 | Measurement fields lost "79" | The size sheet's order is fixed while open and it never redraws while a measurement field has the focus (redraws when the focus leaves them); empty fields, no "96" placeholder (#21) | asserted (focus stays on Waist, 79 kept) |
| 28 | "Use these pieces" doubled the list | Once only (the button becomes "✓ In your cutting list (N pieces)", a second tap adds nothing), Undo toast says what was made; pieces keep their sheet numbers, in number order (#26) | asserted |
| 18 / 27 / 52 | Get ready: Cut, print advice, quilt templates | Cut is always a garment / bag stage (engine's `prepNeeds.cut.empty` sentence when no list); the sheet view always says "Print … at 100% (“Actual size”, not “Fit to page”)" and when no test square was read; Harmony gets "Print the templates · Pages 13–17 at 100%" (engine `prepNeeds.print`; a "21 1/2" square" cut size is refused as the test square, app side) | asserted; real Harmony |
| 11 | 8, 11 and 15 steps | One count: review "8 steps (3 long ones split over two cards or more) · + 4 optional extras, not counted" (engine `stepCount` + printed numbering), drawing toast "Found the drawing for 7 of the 8 steps" | asserted; real sundress |
| 74 | 320 × 568: Step done under the bar | Short-screen layout: one row of chips that scrolls sideways, 3-line text, 118 px button: the whole button above the bar (366–484, bar at ~506) | 320 × 568 Pixel shot |
| 76 | Sideways unit step: where to tap | The unit's cell says "tap the space to count one · <size>" | 812 × 375 shot |
| own | 375 × 640 Pixel unit step | Short unit-step card (2 lines) and a 104 px unit button | 640 shot |
| 51 | Harmony cut rows wrong | Engine fixed the counts (239 pieces + 11 strips); the app now shows a row the engine marks `unsure` as "? Not sure · check …" on the list and the board | real Harmony board |
| 5, 43, 44, 38, 55 | small | No "back a step" on step 1 with nothing done; a done step says "STEP ✓ done" after Back; "Seam allowance 1 cm (3/8") · 6 mm in places" (no "+1"); the keys tip stays 15–20 s and says "→ marks the step done and moves on"; the quilt-top block list in quilt order | asserted / shots |

## sew-engine's data, wired this round
`widthChoices`, `stepCount`, `prepNeeds` (print / cut), `altGroups` (since round 2), `unitPictures`
(round 3), `unsure` cutting rows, `craftData.pictureText` at import + `pictureTextPlan` on the step
screen (⋯ "Read the picture pages", the empty card's 🔍 button, a sheet saying what can be read now
and what needs the PDF again, reading kept page images with the text reader through
`withPageText` → re-import, one Undo), the quilt layout page read whenever it is in the PDF (the
`pg > n` guard; Harmony now builds its block model even with no pages kept: "0 of 17 blocks"; with
every unit made 8 of 17 blocks fill in colour, the rest are made by steps), and "probably this
step’s drawing" under a drawing whose confidence is below 0.85.

## Still not on screen from sew-engine
1. `stepDetails`, per-row `confidence` / `why`, `readSummary` (engine: PLANNED).
2. The picture-page reader was not driven end to end (it downloads the 5 MB reader); only the plan,
   the offer and the sheet are asserted.
3. Harmony's blocks made by steps rather than units (B1, C, H) stay grey until… they are mapped by
   units only; I did not look with every step done.
4. `prepNeeds.print.check` caught "21 1/2" square" (a cut piece) as Harmony's test square; the app
   refuses large ones (> 4" / 10 cm): engine, please match "test square" or a size near 1"–4".

## For shell-ux
- `js/pageviewer.js` (tester #40): `placed()` fits once from `frameSize()` (1 × 1 when the sheet is not
  laid out yet, so a sideways open shows a ~20 px page) and nothing refits on resize / rotation.
  Paste-ready: in `mount()`, `var ro = window.ResizeObserver ? new ResizeObserver(function () { if (st.s <= st.fitS * 1.01) fit(); }) : null; if (ro) ro.observe(frame);` (and `ro.disconnect()` in `destroy`), plus `requestAnimationFrame(fit)` after `placed()`.
- Drop zone result line (tester #12): "8 columns untangled · 15,057 characters" → "Read all 9 pages".
- Status "frogged" for sewing (tester #58); "Back up everything" from ⋯ → Save and share downloads at
  once with no sheet (tester #68) — reachable from a sewing screen.

---------------------------------------------------------------------------------------------------
# Round 5 (2026-11-26): sew-engine round 2 on screen

Before: sewing-app 282 / 0, sewing-extras 124 / 0. After (all together): sewing-app **292 / 0**,
sewing-extras 124 / 0, sewing 1275 / 0, sew-visual 208 / 0, crafts 413 / 0, workmode 274 / 0,
checksheet 64 / 0.

1. **Tips apart from steps.** A booklet's numbered tips (`tip: true`, or optional cards under a
   "… Basics" / "Tips" / "Helpful hints" heading, since `normalize` does not keep `tip`) read "TIP" and
   "Tip 3 of 10" on the card and in Sewing mode, are counted apart from optional extras ("66 steps · + 10
   tips, not counted" on the real Shannon robe), and sit under "Tips — 10 tips, not counted" in the step
   list. Asserted on synthetic tips; robe review looked at.
2. **Harmony quilt top, `waitsFor`.** Under the picture: "Still grey: B1 waits for step 1 · B2a: Block 2,
   0 of 4 made · B3 ×4: … · C ×4 wait for step 16 · H ×4 wait for step 17". Looked at with 4 units made,
   with every unit made (8 of 17; B1, C, H wait for steps 1, 16, 17) and with every step done
   (**17 of 17**, the whole quilt in its fabrics). Block list in quilt order.
3. **`stepDetails`** under the step's chips: "Uses: ✂ Front Bodice, Back Bodice · 🧷 Invisible zip 55 cm",
   a printed time "⏱ …", the booklet's terms as chips (tap: the meaning, saying whose words), and "↪ step
   2" links that show that step's words without moving your place. Hidden on a 568 px screen (room for
   Step done). **`readSummary`**: the import review's "How sure, page by page" (each part: count, pages,
   sure / mostly / not sure with why; "Not read:" with pages), and ⋯ → The pattern → "What was read".
4. **Printer test square:** the engine now gives only a named square ≤ 4" / 10 cm; my size guard is kept
   as a second line of defence (it never fires on the fixtures now).
5. **Albion walked:** 16 sizes A–P, bust 109 / waist 91.5 cm → "Size I", ease shown, the booklet's rule
   ("grade down the waist", page 8) quoted.
6. **A "bought" tick on fabric lines** of the shopping list (tester #24), kept with the project
   (`prep.alt['buy:<line>']`), left out of the copied list.

Looked at: Albion size sheet, robe review, Harmony quilt top (three states), sundress step at 812 × 375
and 320 × 568 (Pixel), all headless, every PNG read.

Still not on screen from sew-engine: nothing from its round 2. (Its own list of not-built items —
Belle / Rozelle charts, figure numbers in pictures, per-row confidence on fabric / notions — has no
data to show yet.)

# Leftovers (2026-11-26)
- ⋯ menu: "Fitting log" moved to Sewing tools, so This project holds only the shared items in the
  shared order (shell-ux's consistency pass). Asserted.
- Tips: sew-engine's `tip` flag is used first; the "… Basics" / "Tips" heading is read only when a card
  has no flag (projects saved before today). Asserted with a flagged tip.
Suites: sewing-app 292 / 0, sewing-extras 124 / 0.
