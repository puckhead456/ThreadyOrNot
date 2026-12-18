# Wave M: shell-ux

Items (BUILD.md "Update 19:20Z"): "Which length?" on the New project sheet; the sheet hands on
every new engine field; Every craft 3 (the import list while the parser reads); Every craft 5
(hairline borders). Added by the coordinator: group a multi-design ebook's import list by design.

Suites before the first edit: crafts.test 420 / 0, checksheet.test 66 / 0, crochet.journey 101 / 0.

## 1. Which length? (done, tested through the real sheet)
- New project sheet and "Add your pattern" sheet (`importPicker`): for a crochet pattern whose second
  list is its lengths (`Patterns.lengths(text, sizeCount)`, the Wheat Stitch cardigan), a "Which
  length?" field sits right under "Your size": chips `23"` `26"` `28"` `Decide later` (on by
  default: nothing is picked for the maker, Save is never blocked). Hint: the starting chain sets the
  length; "Decide later" leaves those rows without a count; pick it any time from ⋯ → Length.
- On Save the pick goes to `Store.setProjectLength` (`applyImportLength`); the "Created …" toast says
  `26" long`.
- ⋯ menu (crochet, `group: 'pattern'`, `id: 'garment-length'`): "Length", sub "Making the 26" length ·
  change it" or "Not picked yet: N rows wait for it". Opens a "Which length?" sheet (`openLengthSheet`):
  the lengths and "Decide later"; one tap changes it, one undo step, the toast offers Undo.
- `ctx.openLengthSheet(projectId)` for counter-3d: the crochet "no count · ?" with
  `countBlankWhy(...).kind === 'length'` can open it.
- Proof (`test/crafts.test.html` group 14, cardigan.pdf through the real sheet at S): the field and
  its four chips, after "Your size"; 26" picked → project `lengthPick` 1, First Section row 1 counts to
  the printed 208; ⋯ → Length → 28" → undo label "Picked the 28" length" → Undo → 26".
- Not done: no length field in the "Name and emoji" editor (⋯ → Length is the one place).

## 2. A book of designs grouped by design (coordinator's ask; crochet-engine §5)
- When `Store.splitSections` gives `sec.design` for two or more designs (and no size groups), the
  import list's tabs are the designs (they wrap, so all 12 of the AllFree ebook are in view). The open
  design is the one imported ("This book has 12 designs. Importing “Squares Throw” only: pick another
  design above to make that one instead."); one tap on a tab takes that design, nothing to untick.
  "Take more than one design" keeps it and shows "Import this design" per tab.
- One design: the project is named after it, parts keep their plain names. Two or more: each part is
  named `Store.sectionLabel(sec)` ("Hello Kitty · Head"), so the part list keeps the design. The store
  gets no size group for a design (`sec.design = { name }` only).

## 4. Every craft 3: parts listed while the PDF is read (done; real ebook read watched)
- `counterImportPreview` now returns `{ said, parts }`; the drop zone shows the parts as a list
  (`ul.dz-found`, `data-dz="found"`) placed BELOW "Stop reading", so the button never moves. It only
  adds at the bottom (never reorders or removes while reading), cannot be tapped, caps at 30 ("and N
  more"), and the real list with ticks replaces it when reading ends. Line above: "Parts found so far
  (page 3 of 12): still reading, so the list may change. You tick what to keep when it is done."
  Cost: the same `splitSections` call wave L already made per page (every other page past 12 pages);
  the list adds a few `<li>`s. crafts.test asserts the order, placement and reset (stub zone); the real
  ebook read is watched for reorders under `?real=1`.

## 5. Every craft 5: hairline borders (done; looked at in six themes)
- `css/themes.css`: new `--edge` per theme (border's tone mixed toward muted text, >= 2:1 on bg,
  surface and surface-2): spring #bbab94, night #56598b, harvest #be9e79, fury #4f5e5c, throne
  #b79865, pixel #535368 (was black, 1.11-1.40). Before: spring 1.24-1.39, fury 1.28-1.46, pixel
  1.11-1.40 (night/harvest/throne 1.27-1.76).
- `css/app.css` (end, wave M block): cards and outline-only controls use `var(--edge, var(--border))`
  (.card, .project-card, .chip, .menu-item, .status-opt, .imp-item, .size-chip, .craft-pick, ghost
  `.btn:where(...)`, select, .dz, …); dividers, tables and the counter screen keep the hairline.
  Selected states (2-class rules) still win. Other crafts' CSS can opt in with `var(--edge)`.

## After the resume (release blocker and coordinator's list)
- **Saving from the ebook made no project: fixed.** Save said "Pick your size first": the sizes came
  from the whole book (another design's), so Squares Throw, which has none, could never be saved. In a
  book of designs the size chips are now the chosen designs' own (recomputed when the tab or a tick
  changes). Probe through the real sheet: "Created Squares Throw · 3 parts". The same toast showed
  17 checklist items from the whole book: the checklist suggestions are now the imported designs'
  own text.
- **"Which length?" on a knitting pattern:** not reproduced with the Northern hat read under Knitting
  or under Crochet (probe: field hidden in both). Hardened anyway: the question is asked only when
  the craft is crochet AND the text does not read like another craft (`guessCraft`), so a knitting
  pattern read under Crochet gets only the "switch to Knitting" offer. crafts.test asserts both.
- From `docs/wave-m/testers/crocheter.md`, in my region:
  - #7 "Size 1 … Size 10" blocking Save: the sheet side is the per-design sizes above (crochet-engine
    removes the false sizes). A Save that is held by the size question scrolls to and focuses it.
  - #8 17 checklist items from other designs: fixed (the imported designs' own text).
  - #10 the import check ignored the chosen length: the check's line list is now parsed with
    `lengthCount` / `lengthPick` (crafts.test: First Section's check shows 208 at 26").
  - H4 the Wheat Swatch ticked by default: a "Swatch" / "Gauge swatch" section is listed unticked.
  - H9 the ebook opened on "How To Crochet In The Round": a book of designs opens on its first design
    that is not a how-to (Beginner Granny Afghan). "Parts found so far (page 56 of 56): still
    reading" staying after the read: a page reported after the read ended is ignored (`readEnded`).
  - Not mine: #1-6, #9, #11-14 (engines), H1-H3, H5-H8, H10-H11 (counter / engines).
- Test helper: one retry when the shared dev server drops a fetch.
- Contrast: --edge changes no text colour. Button text measured from themes.css: primary text on
  primary 4.53-10.15:1 in all six themes; accent text 5.55-13.85:1; .btn.danger keeps wave L's dark
  text in the night themes (white on danger would be 2.97:1 there; not used).

## 3. The sheet hands on every engine field (done)
Check (crafts.test `?real=1`): a fixture through the real sheet against the same fixture through
`Store.splitSections` + `importPatternSections` (the parser path): every part's targetRows, unread,
refBlock, alternatives, rowWord, proseWhy, mirrorOf, continues, notRead, workMode, stretches, and each
row's count and line. Equal for the Caron cardigan (3 parts, M), the Wheat Stitch (6 parts, S) and
the Bernat raglan (5 parts). Nothing is dropped on the way any more (wave L's store-side re-find holds).

## Looked at (headless, 375 x 812 and 320 x 568)
- "Which length?" in Stardrop Night 375, Pixel Wyrm 320, Pelican Town Spring 375: under "Your
  size", chips wrap, hint readable, Pixel's "Decide later" wraps to its own line (fine).
- Home in all six themes with --edge: each theme still looks like itself; card and button edges are
  now visible (spring, fury and pixel were near-invisible), nothing heavy.
- The ebook's 12 design tabs (night 375: 7 lines; Pixel 320: they fill the screen, so I made them
  14 px and tighter; still tall in Pixel at 320, see "not sure").
- The parts-found list mid-read (spring 375, page 33 of 56): it pushed the "paste text" link and the
  templates down as it grew, so it is now a fixed-height box that grows inside itself.

## Suites (last runs)
Before: crafts.test 420 / 0, checksheet.test 66 / 0, crochet.journey 101 / 0.
After: crafts.test 436 / 7, crafts.test?real=1 447 / 8, checksheet.test 66 / 0, crochet.journey
106 / 0. The 7 reds (in both crafts runs) are group 12's 3D checks ("DiagramGeo.assemble gives a model
and a kind", setModel / setDone counts): js/diagram-geo.js was changed by counter-3d at 14:33 while
the run went; none of mine touches 3D. The 8th red with `?real=1` was the frame timer (900 s; group 14
alone is about 10 minutes on the shared machine): now 1500 s. Run `crafts.test?real=1` with
`TIMEOUT=1600`. Every wave M check of mine was green in the last runs. Re-run of the default page
after diagram-geo.js settled: **crafts.test 443 / 0**.

## Fixed / not sure / still wrong
| Item | State |
|---|---|
| "Which length?" on the import sheet, ⋯ → Length with Undo, toast | fixed (real sheet, Wheat Stitch) |
| The import check ignores the chosen length (crocheter #10) | fixed (check shows 208 at 26") |
| Saving one design of the ebook made no project ("Pick your size first") | fixed (one and two designs) |
| Ebook list grouped by design, "Hello Kitty · Head" names | fixed |
| 17 checklist items from other designs (crocheter #8) | fixed |
| Sheet hands on engine fields (Caron, Wheat, Bernat) | fixed / verified |
| Parts listed while reading (Every craft 3) | fixed; "still reading" after the end fixed |
| Hairline borders (Every craft 5) | fixed (--edge, >= 2:1, six themes looked at) |
| Swatch ticked by default; ebook opens on a how-to | fixed |
| "Which length?" on the Northern hat | not reproduced; guarded and asserted |
| 12 design tabs at 320 px in Pixel Wyrm fill the screen | not sure (a picker may be better) |
| "Which length?" in the "Name and emoji" editor | not done (⋯ → Length only) |
| False "Size 1 … 10" in the ebook | crochet-engine's; the sheet no longer blocks on them for a design without sizes |

## Asks
- counter-3d: the ⋯ Length entry sits in `openMenuSheet` after your row-rules entry (3 lines);
  `ctx.openLengthSheet` is there for the "no count · ?" sheet; --edge darkens ordinary `.btn` edges on
  the counter screen slightly.
- Coordinator: `crafts.test?real=1` needs `TIMEOUT=1600`; group 12's 3D reds belong to counter-3d.
- Craft screen owners: `var(--edge)` for cards / controls whose outline is their only edge.

## Round 3: the saddle cardigan's missing size chips, and why knits.sheet was so slow
**Cause (sheet, js/app.js; not the engine).** `Knits.detectSizes` reads the saddle's sizes right
("36"", "40"", "44"" from the line above "Finished Measurements"). But the saddle is told in prose
("CO 67 (75, 81) sts … K9 rows … until back measures 15""): the preview counts 0 numbered rows in all
four parts. The import list showed "No rows found yet", and the size field and `needsSize()` were
keyed on "some section has rows > 0", so the chips were hidden and Save never asked: the project was
made at the first size (36") without a word. The store does import and count those prose parts.
**Fix.** A section is worth sizing when it has rows OR is a ticked prose part (`r.prose` = the
knitting reader's offer / `knitProsePart`, `importable(r)`): used by the size field, the length
field, the list's empty state and `needsSize()`. No change in js/knits.js or js/patterns.js.
**Chips before / after, every fixture a sheet test opens** (through the real sheet, knitting:
lace shawl, saddle, Red Heart hat, colour yoke, Bernat raglan, Red Heart season, Patons boyfriend,
sock book, Northern hat; crochet: Wheat Stitch, Caron, AllFree ebook): only the saddle changes
(`[]` → `36" 40" 44"`); every other fixture has at least one part with rows, where the old and new
rule agree, and its chips are the same.
**Why knits.sheet took 900 s.** Its `viaSheet` waits until the sheet's text no longer says "still
reading". The drop zone's "Found … (so far: still reading)" line (wave L round 3, and my wave M
"Parts found so far … still reading") was hidden at the end of the read but kept its words, so
that wait ran its full 120 s on every fixture (8 fixtures ≈ 16 min). The words are now cleared
when the read ends. (Separately, when a sheet step fails, `viaSheet` leaves the sheet open; the
next fixture then works on the wrong sheet: worth a close-on-fail in that test, knit-engine's file.)
**40" numbers.** crafts.test `?real=1` group 14 now imports the saddle through the sheet at 40" and
checks it equals the parser path at 40", the project size is 40", and the Back reads 15" ≈ 66 rows (knit-engine's 40" row).
**Suites (one at a time):** knits.sheet 31 / 0 in 36 s (was 29 / 1 / 1 skipped, or 900 s timeout); crafts.test 443 / 0; crafts.test?real=1 459 / 0; knits.test 521 / 0; knits.journey 195 / 0; patterns.test 1143 / 0. Probe test/_su-r3.html deleted.
Not changed: the prose parts' list line "written as sentences: kept as text, no rows" (wave L
wording) now undersells what the store counts; left for knit-ux / knit-engine to word.

## Round 4: the knitter tester's "Confusing" items in the New project sheet
**1. "Which length? … starting chain" on every knitting import.** Not my round 3 change, and not on
screen: through the real sheet the length field is `hidden` on all ten knitting PDFs (length chips 0,
not in `innerText`; the question stays crochet-only, and `lp.lengths` is never asked for knitting).
The tester's walk (`test/knit-ui.shots.html`) prints the sheet's `textContent`, which includes hidden
fields, and the hidden field carried its crochet label and hint from the moment it was built.
Fix (js/app.js importPicker): the field is built empty; `renderLengths()` writes "Which length?" and
the hint only when it shows, worded for the craft (crochet keeps "starting chain"; any other craft
"The pattern gives more than one length…"). Now no knitting sheet holds the words; Wheat Stitch
still asks (4 chips). crafts.test `?real=1` pins it on the Northern hat (knitting and crochet).
**2. Fair Isle sock "Size 1-3" and "21.7 sts × 27.6 rows = 10 cm".** Not the sheet:
- `Knits.detectSizes(text)` returns `null` (so does `Store.sizesOfText`), so the sheet numbers the
  sizes itself. The pattern prints "SiZeS / to Fit Lady's shoe size / 5/6 (7/8 - 9/10)" and a table
  "Small 5/6 9 inches … medium 7/8 … Large 9/10 …". (The same table gives the parts their names
  "Small", "Small (continued)" … from `Store.splitSections`.) For knit-engine: js/knits.js.
- The gauge chip is `Store.gaugeFromText` → `readImportGauge` (js/store.js ~4211). The pattern
  prints "22 sts and 28 rows = 4 ins [10 cm]". The "printed in inches?" test
  `/\b4\s*(?:"|''|in\b|inch)/i` does not match "4 ins", so it shows the 10 cm conversion. One
  regex (`in(?:s|ches)?\b`) in store.js would fix it; not my file, not changed.
**3. Undo "Undone: Changed Saddle Shoulder Cardigan".** Knitting's "Step done" on a prose part
(`setProseAt`, js/app-knitting.js ~2367) and a setup step's Done (`setPreAt`, ~2213) write
`craftData.proseAt` / `preAt` through `Store.updateCraftData` with no label; `describeChange`
(js/store.js ~15571) does not look at craftData, so it falls back to "Changed <project>"
(probe-checked: both give that label; `tapRow` gives "Finished row 1 on Main"). Fix in js/app.js
`undoWithWords` (the counter's Undo): when the store's label is that bare fallback, it compares the
knitting step marks before and after and says "Undone: Step 2 done on Back" (or "Setup step …"),
Redo likewise. crafts.test has a check. Left: the "Step done" toast's own Undo button
(app-knitting.js 2227 / 2380 pass `function () { Store.undo(); C().render(); }`) undoes without
words; calling `C().undoWithWords()` there would give them (knit-ux's file, not changed).
**Chips before / after** (9 knitting + the Fair Isle sock + 3 crochet, real sheet): identical to round 3.
**Suites (one at a time, while a full run shared the machine):** crafts.test 444 / 0;
crafts.test?real=1 462 / 0; crochet.journey 149 / 0; knits.sheet 35 / 0 in 35 s (TIMEOUT=900).
Probes test/_su-r4.html and test/_su-r4u.html deleted.
