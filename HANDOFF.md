# Handoff: Thready or Not

Crochet, knitting, cross-stitch and sewing counter PWA. Live: https://puckhead456.github.io/ThreadyOrNot/ (repo puckhead456/ThreadyOrNot, deploys from `main` via `.github/workflows/pages.yml`, ~1 minute). Local folder `C:\Users\mitch\CrochetBs` (folder name intentionally unchanged). Plain HTML/CSS/JS, **no build step, no modules, no framework**; one `window` global per file from an ES5 IIFE. Owner: puckhead456 (Windows user "mitch"). Started 2026-09-14; crafts expansion 2026-09-15/16.

Read in this order: this file ("After wave M" first, then "After wave L") → `SPEC.md` (crochet + shell contract; the "Crafts" section points onward; "Wave K: every craft as rich as crochet", "Wave L: the friendliest version of every craft" and "Wave M: closing the left list" for what each craft does now) → `docs/CRAFTS.md` (the craft plugin contract, with "Wave K: shared surfaces", "Wave L: shared contracts" and "Wave M: shared contracts") → `docs/wave-m/api/*.md`, `docs/wave-l/api/*.md` and `docs/wave-k/api/*.md` when you touch a file of those waves → `docs/research/cross-stitch.md` and `docs/research/sewing.md` (research + the per-craft specs the modules were built from; the code is the truth where they differ) → `docs/research/knitting.md` (the knitting fixtures' ground truth, wave H).

## After wave M (2026-12-17 to 12-18: closing the left list, worst harm first)

**State:** committed on `wave-1` and merged into `main` on 2026-12-18 (the deploy note, with the
hashes and the live cache version, is at the end of `docs/wave-m/STATUS.md`). Final full run on the
committed state (`TIMEOUT=900 JOBS=3 bash tools/headless-suite.sh --all`, then `crafts.test?real=1` and
`xstitch-app.test?realback=1` with `TIMEOUT=1600`): 41 pages + 2 real-file pages, 14,762 assertions
passed, 2 failed, both wall-clock checks that miss only while other pages run beside them and pass
alone: `xstitch-read.test` 374 / 1 (375 / 0 alone; the "detect" time check known since wave L) and
`xstitch-render.test` 72 / 1 (73 / 0 alone; "the renderer's own mount work stays under 100 ms", 118.5 ms
under load). Wave L's four known reds on `xstitch-read.test` are gone (xs-read). `knits.sheet` 35 / 0 in
about 36 s (it timed out at 900 s before shell-ux round 3). The owner asked (2026-12-17) to "get back to it":
work through "Left after wave L" below, worst harm to a maker first, quality first, at first at most
five Opus agents at once and then ten ("continue but use 10 opus agents"), stopping at 80% of the
5-hour window. Shared brief (owners, rounds, the rules on top of `docs/wave-l/BUILD.md`):
`docs/wave-m/BUILD.md`; the coordinator's log (timeline, routing, release blockers, what was accepted):
`docs/wave-m/STATUS.md` (its clock times in the round-3 entries after the 01:00Z reset on 12-18 were
estimated and run 25-30 minutes fast; the order of entries is the order of events); each worker's
report `docs/wave-m/<worker>.md` (each ends with a fixed / not sure / still wrong table; later rounds
supersede earlier ones in the same file) and exact contract `docs/wave-m/api/<worker>.md`; four
fresh-eyes testers `docs/wave-m/testers/{crocheter,sewist,stitcher,knitter}.md` (the knitter ran last,
on 12-18: about 255 of 310 numbers right over eight PDFs; knit-engine rounds 4-5, shell-ux round 4 and
knit-ux round 5 fixed or blanked its worst items, see "Left after wave M" for the rest); the owner's one page
`docs/wave-m/SUMMARY.md`. Workers: knit-engine, crochet-engine, xs-read, sew-engine and counter-3d
from the start; knit-ux, xs-ux, xs-core, sew-ux and shell-ux from 19:20Z; diagram-3d (it took
`js/diagram*.js` over from counter-3d) and the crocheter from round 2 (20:03Z). The wave paused at 74%
(~19:47Z) and stopped at 78% (~21:05Z), each time resumed after the window reset (20:00Z, 01:00Z on
12-18); backups `refs/backup/wave-m-resume`, `wave-m-pause-1`, `wave-m-resume-2`. Every tester
blocker was routed to its owner and fixed: the crocheter re-walked all nine crochet items through the real
sheet (all right); the sewist's three blockers (seam chip, robe steps, Belle steps) were fixed by
sew-engine / sew-ux, the coordinator saw the robe's `textGap` line and the Belle size screen, and
Belle's step order is proven by `sewing.fixtures` only (no one looked at it on screen); the
stitcher's three (robin backstitch colour, kawaii key rows, the dashes sentence) were fixed by xs-core
round 5 and xs-ux round 4 and proven through the real sheet (`xstitch-app.test.html?realback=1`).
Block-of-the-month cutting ships switched on (`Sewing.bomCuttingVerified = true`) after sew-engine
compared all 20 MFCIM blocks with their block pages and the coordinator spot-checked blocks 9, 12 and
17 against rendered pages. Amigurumi and existing crochet results did not move (patterns.test 1143,
patterns.fixtures 907; the four amigurumi 3D fixtures' layouts identical to wave L's). The last
cross-stitch rounds, xs-ux 6 and 7 (backstitch drawn visibly on the main chart and in Stitch mode while
backstitch is being counted; "52 backstitch lines left · 0 of 52 done" on the colour bar and the Stitch
mode header for a thread with no crosses left), were measured on canvas pixels by xs-ux (xstitch-app
444 / 0) and the coordinator looked at the main screen (night) and Stitch mode (spring). sew-ux round 6
added the block on every block-of-the-month cut row and the "Cutting by block" sheet (sewing-app 357);
the coordinator looked at the list and Block 17 at 375.

### What changed for a maker

**Every craft** (shell-ux; counter screen counter-3d)
- **Parts listed while the PDF is read**: the drop zone lists the parts found so far under "Stop
  reading" ("Parts found so far (page 3 of 12): still reading, so the list may change"), in a
  fixed-height box that only adds at the bottom; the ticked list replaces it when reading ends, and a
  page reported after the end is ignored.
- **Card and control edges visible in every theme**: a new `--edge` colour (≥ 2:1 on every
  background; spring, fury and pixel were 1.1-1.5:1) on cards and outline-only controls; dividers keep
  the hairline.
- **The counter's 3D never runs through the count**: the canvas is the right 54 % of the stitch button
  whenever the number sits left (measured 0 px overlap at 375 × 812, 320 × 568, 812 × 375, three
  themes). A press whose release opened a sheet counts nothing; a stale press no longer eats the next
  tap. "The first tap after a sheet closes" was still not reproduced (144 real taps).
- Knitting row taps in an open stretch no longer rebuild the 3D (Boyfriend row 60: 4.8 → 1.2 ms;
  Bernat sleeve row tap at 4× CPU 43 → 17 ms).

**Crochet** (crochet-engine; screens counter-3d, shell-ux; 3D diagram-3d)
- **Older garments**: ⋯ → This project → "Use the new row rules" (only when `Store.rowPhasesOffer`
  has something to offer); the maker's row and line stay put, stretches already passed are recorded
  as ended, one Undo switches back.
- **"Which length?"** for a pattern printed in lengths as well as sizes (Wheat Stitch 23 / 26 / 28"):
  on the New project and Add your pattern sheets under "Your size", "Decide later" by default (never
  blocks Save), ⋯ → Length to change it (one Undo), and on the counter above the stitch button on a
  row that waits for it. The picked length's numbers are printed counts (S at 26": 208); the import
  check uses the length too. Asked for crochet only.
- **"no count · ? why"** on every crochet row with no count, with the store's reason (length, size,
  shell, per working, repeat end, half a line).
- **Books of designs** (AllFree ebook): one tab per design, the open tab is what is imported, sizes
  and checklist from the chosen designs only (saving one design made no project before); parts named
  "Hello Kitty · Head" when two or more designs are taken; a book opens on its first design that is
  not a how-to; a "Swatch" section starts unticked. Placing notes stay inside their own design.
- **Square sets**: the granny afghan is First Square + "All Remaining Squares ×55" (it said "All parts
  done" after one square); when the printed groups add up to the make count, each piece names its
  group and colours ("Square 2 (1 of 5) · colours by round, in the pattern's order: C, D, E, A, A") and
  each round its colour, else "Colours: see the list at the top of the pattern". Border "Rnds 3-6:
  Repeat Rnd 2 with B, D, F, A" names each round's colour; label "RND 3 · 1 OF 4"; the next-round
  preview says "same as this round" only when identical ("same as this round, with D" when only the
  colour differs). Seen on screen by the coordinator at 375 and 320.
- **Rows read whole or in their place**: Wheat Sleeves round 4 (the first decrease), Cuff and Front
  Trim as open repeats "until you're all the way round" (7 sts, no join or fasten-off glued to row 3),
  First Section 28 rows + setup = the printed 29; hood round 3 without both designs' making up, hood
  named from page 2; granny round 4 whole, "Fasten off." once; Caron collar row 1 whole with 161; "Rep
  3rd Rnd 3 times changing colours" shows the colour of each working. Crocheter re-walk: all right.
- **3D**: the bee's Big wing (rounds, then turned rows) is drawn as an open slice and captioned
  "Rounds, then rows · … rows from row 3 are worked back and forth" (coordinator saw it).

**Knitting** (knit-engine; screens knit-ux; 3D counter-3d, diagram-3d)
- **Steps before row 1 are steps**: the cast-on (`kind: 'setup'` at row 0) and the sentences of a
  prose part up to its row 1 show as the line with "BEFORE ROW 1 · STEP 1 OF 1" / "FIRST · STEP 2 OF
  9", a Done (one Undo each), − on row 0 goes back a step; + counts nothing while a step is open and
  says so in a toast with its own Done; kept per piece (the 2nd sleeve casts on again).
- **The pattern's words first**: a row printed in words shows them; the app's writing-out of a read
  chart is folded under "From the chart (the app's reading)", or marked "(written out from the chart
  by the app)" where nothing is printed. A one-side chart key reads "k14", not "[WS: k14]".
- **Ending on the wrong side** is said on the stretch card before the tap and once after it, with Undo.
- **Japanese lace shawl**: opens on the Border's cast-on; the stitch-pattern definitions are not parts;
  Border rows 3-18 counted to 108; the body's order (Diamond One ×2, Two ×2, … then the border) as rows
  3-266 with "ROW 60 · DIAMOND TWO, 1ST OF 2 · ROW 4 OF 20"; the whole lace row ("Sl1, k3, sm, [p20]
  ×5, sm, k4") when edges and repeats add up; the markers sentence only on the row that places them.
- **Colour yoke 42"**: the Yoke is its own part (310, raglan 302 … 278, seven short rows each with its
  own sentence and side, Lower Yoke k of 24, 228, 170, 120, neck rib ¾"); "1-1/2"" is 1½"; the sleeve
  increase schedule 52 → 70 is counted round by round; the sleeve's "16" from CO" takes off Ribbing 2
  and Lower Sleeve Border (about 20 rounds left, was 48); counts carry into Ribbing 2 (42).
- **Saddle cardigan 40"**: the New project sheet now shows its size chips (36 / 40 / 44"; before, Save
  quietly made it at 36"), and says "written as sentences: the app gives it to you step by step and
  counts the rows it can" only where true; Back 15" stretch on 77, BO rows 70 / 63, armhole stretch on
  63 (it said "All 65 rows done"); Left Front 46 → 47, no false shoulder count; Sleeves rows 1-85 37 →
  71, BO 41 / 11, the 11-st saddle.
- **Red Heart hat**: sizes Small … X-Large; cast-on step 74; "Hat (continued)" carries 74; the RS
  decrease rows' readout shows "Before the repeats · stitch 0 · 56 sts" (the readout now adds the row's
  total before / after the repeats, crochet too).
- knit-ux walked every row above through the real sheet against the PDF (round 4: all right).
- **After the fresh-eyes knitter** (knit-engine rounds 4-6, knit-ux round 5, shell-ux round 4; the
  rules are in SPEC "Last rounds of wave M"): Boyfriend L "Sleeves (continued)" counts 49 … 9 (was
  55 … 15); Basic Socks gusset is a counted repeat of rows 3-14 (was "until 2½ in"), heel turn /
  Fair Isle instep / toes end on 14 / 48 / 20 with "Until you have 48 sts" and its own button; Fair
  Isle decrease rounds keep their "3rd needle" half; printed finishing lines are the last rows of
  their parts (`closingRows`: saddle Back row 115 and Sleeves row 132 "BO all sts.", lace row 267,
  brioche rounds 74-75, colour yoke Lower Body Border round 98 and Yoke rounds 67-69); the lace end
  border rows 249-266 are framed from Part 1's printed border ("Sl1, sm, [K14] ×8, sm, k1", 114);
  blank counts read "count unknown? why" / "no count? why" instead of a bare "stitch 0"; Undo names
  the step. Three faults this wave had introduced were removed before release (saddle Back 77 during
  the cast-on, the Left Front's early armhole card, the bare lace border repeat) and two more found
  in the last walk (gusset "of 18", the marker strip's 77).
- **3D**: a sleeve is "Sleeve" / "Tube", not "Dome"; a sweater whose Back or Front has an open stretch
  stays on the pieces board with a sentence; with the stretches ended the Boyfriend's side seams meet
  (gap 0, was 7.4 sts).

**Cross-stitch** (xs-read, xs-core, xs-ux)
- **Separate designs on one page**: "This chart has 2 separate designs: 23 × 29 and 18 × 19
  squares." (robin, settled square by square from the vector page); "What to keep": "Both, as they sit
  on the page" (default; "All N" for three or more), or one design, which becomes its own project with
  only its colours, named "… · Design 2"; both kept shows each design's progress under the bar; the
  printed "Max stitch count 40 (h) x 79 (w)" is said, fits no design, and never resizes anything.
- **Backstitch from a PDF is saved** on "Use it" (it was lost: tea time 0 of 857, gardening 0 of 582,
  kawaii 442 with no colour): with its key row, its own strands, dashed / dotted rows drawn so; rows
  sharing one ink are told apart by their dashes; the robin's lines are 3799 (were Blanc), new baby's
  outlines 310; ink that matches no row is left out with a warning, never white.
- **Kawaii**: 98 × 99 (the stated size), no false 6666 / 666 / 333 rows, one- and two-strand
  backstitch sections (310 in both), 782 / 783 read by their symbols with a tint warning (were 328 "?").
- **Celebration Sampler**: the red border's every-other-row gaps are read (page 2 3,531 → 3,716
  stitched squares). Confetti 8 px 99.97 %, Pokémon br page 4 51 × 84.
- **Visible text and lines**: "STITCHES", the count and "tap" on a solid pill, Stitch mode's header
  solid: ≥ 4.53:1 in all six themes; in the chart sheet's Back layer, lines still to stitch are drawn
  full strength in a casing (≥ 3:1 measured, worst 3.81) and stitched lines thinner; while the big
  button counts backstitch, the main chart and Stitch mode draw it the same way (from 3 px a square)
  and ring both ends of the step the next tap marks; a thread with no crosses left leads with what is
  being counted ("52 backstitch lines left · 0 of 52 done", knots the same way) on the colour bar and
  in Stitch mode's header (xs-ux rounds 6-7, measured by xs-ux, looked at by the coordinator).
- **Honest refusals and words**: under 13 px a symbol square is refused ("Read it anyway" demotes
  Use); a symbol read says "The app uses its own symbols: they are not the ones on your paper"; Light
  Effects E-numbers are kept as printed, "colour not known (Light Effects)"; B5200 read when sure; a
  confirm names its real reason; thread names keep their capitals; "1 left from centre, on the centre
  row"; a fresh chart starts on the first colour with crosses.
- Drawn split squares and alphabet half-squares are read as part stitches; quarter stitches no longer
  land in the opposite corner on new reads; tea time's key name "light lilac" no longer has page words
  glued on.

**Sewing** (sew-engine, sew-ux)
- **Belle and Rozelle size charts and fabric tables** read from where each number sits on the page,
  under strict checks, labelled "read from the page layout" with the page named; the booklet's two
  misprinted cells show "?"; ease "finished garment against your measurements".
- **Seam chip**: the step's own width wins ("this seam is 1.5cm", "a ½" seam", "sew … at 0.5cm"); the
  app's usual ¼" reads "(usual; the booklet prints none)".
- **Steps**: a step that stops mid-sentence carries "⚠ This step stops mid-sentence … Show page N"
  (robe, 15 steps); the robe's sleeve and back-neckline steps read whole again; Belle's facing A / B /
  C back in order and step 26 read (27 cards; proven by `sewing.fixtures`, not looked at on screen by a
  tester); Quick Sew bag 5 steps in 13 lettered parts ("part A, 1 of 3") and 3-4 lines of step text at
  320 × 568; "Figure 3 is on page 5 · Show page 5" when the caption is on exactly one other page.
- **Block-of-the-month**: MFCIM cutting per block (20 blocks, 173 rows, both "From remains" lines), a
  line not read shows as printed with "?", never "0 ×"; BSB sheets 4 and 5 read. Shown since
  `bomCuttingVerified` became true; no one has looked at these screens since (sew-ux round 5 ended
  while it was false).
- **Lists**: "Suggested Notions" read (robe 1 → 10 items, tote 3 → 13, wrap 2 → 13); Belle's 12
  fabric-advice lines in a "Fabrics that suit this pattern" box, no tick; "not sure" marks on fabric
  and notion rows; "Fits S, M, L" note under the size buttons; "2 pieces, 18" x 22""; WOF explained;
  ten brand names (Timtex, Peltex, …) explained in a line marked "The app's note, not the pattern's".
- **Sizes**: "closest match" is the booklet's rule, said, with no "grade to F at the bust"; "cut to
  stretch" only for a stretch fabric and beyond 0.5 cm.
- **Quilts**: the Catwalk top's 13 rows are equal (a cell with no printed size takes its cutting row's
  width); group headers count pieces, not rows.
- Sewist: about 400 size / fabric / cutting numbers checked, none wrong.

### New shared contracts a future worker must know (names only; the API doc is the contract)
- **Shell** (`docs/wave-m/api/shell-ux.md`): `ctx.openLengthSheet(projectId)`; ⋯ id
  `garment-length`; `--edge` for a card or control whose outline is its only edge; the import sheet's
  `picker.length()` / `pdf.length()`, design tabs from `sec.design`, `Store.sectionLabel`; a drop-zone
  preview may return `{ said, parts }`; a ticked prose knitting part counts as importable for the size
  and length questions (`importable(r)` in `js/app.js`).
- **Counter and 3D** (`docs/wave-m/api/counter-3d.md`; diagram-3d has no API file, see its report):
  `#length-ask` / `.length-ask-chip`; countWhy kinds `blank` and `length`; ⋯
  `data-menu="crochet-row-phases"`; `lengthOpen` on a piece item → the pieces board;
  `roundMetrics` is memoised (never mutate its result); `roundRec.workedIn = 'rows'` (store) →
  `cls.openSlice`, bands `sweep` / `turn`; `wrap.mate`, `checks.sideSeamRow`; `stitchReadoutText`
  adds the row total before / after the repeats.
- **Crochet** (`docs/wave-m/api/crochet-engine.md`): `Store.rowPhasesOffer`, `setRowPhases` keeping
  the place (`Part.stretches[key].kept`); `Patterns.lengths`, `Project.lengths`, `Store.lengthChoice`,
  `Store.setProjectLength`, `Line.forLength`, parser `opts.lengthCount` / `lengthPick`;
  `Store.countBlankWhy` (kinds `length`, `size`, `shell`, `per-working`, `repeat-end`, `half`);
  `splitSections()[i].design = { name, index }`; `li.colourSwap`, `li.roundColour`,
  `li.stretchRound`, `lineInfo().pieceColours`; `stretch.ends.kind === 'around'`;
  `Patterns.c2cGraph` (data only).
- **Knitting** (`docs/wave-m/api/knit-engine.md`): `line.openEnd` (never read an open stretch's end
  from `rowEnd`); `stretchInfo().endSide`, `endStretch().wrongSide`; `lineInfo` `k` / `n` / `pattern`
  / `cycle` / `of` / `step`; `chartInfo` `text` / `textSource` / `chartText` / `seq`,
  `linesFor().panelDefs`; `untilInfo` `beforeRows` / `beforeWhy`, `rows: null`; `line.shortRows`,
  `shortRowsThen`, `schedule`, `proseRows`; `stretch.shaping`, `stretch.endCount`, `until.relative`;
  `Part.startCounts` reaching the next part; the rule for steps before row 1 (api §6).
- **Cross-stitch** (`docs/wave-m/api/xs-read.md`, `xs-core.md`; xs-ux has no API file, see its
  report): `XSRead.motifs`; `reason: 'symbols-too-small'` and `smallSymbols: true`;
  `XStitch.designsFromMotifs`, `cropDesign`, `data.designs`, `designStats`;
  `parseKey().printedSize` / `data.design.printed`; `palette[i].backNote`, `styledBack`, `pageBox`,
  `styledBackstitch`; `glyphRunPieces`, `halfSquareParts`; part `d` = 1 tl, 2 br, 3 tr, 4 bl;
  placeholder `why: 'notInKey'`; backstitch steps and knots carry their key row in `i` (never `p`),
  -1 = colour not known.
- **Sewing** (`docs/wave-m/api/sew-engine.md`; sew-ux has no API file): `Sewing.readPdfTables`,
  `withPdfTables`, `tablesFromItems`; `unsure` on fabric and notion rows; `d.size.note`; lettered
  steps `sub` / `marker: 'lettered'`; `Sewing.blockCutting`, `bomCuttingVerified`, rows' `blocks` /
  `from: 'block-of-the-month'`, `p.bomDash`, `qty: 0` = not read; `fabricAdvice`; `stepSetup().sa
  .guessed` / `chip.guessed`; `sizeRule` `closestOnly`; `suggestSize().ease[i].negative`;
  `step.textGap`; `bsbCutting`; sew-ux's `brandNote` and `figurePages`.

### How to work on it (new in wave M)
- **Counter shots** (`test/counter.shots.html`): `&design=<words>` takes one design of a book as the
  sheet's tab does; `&open=length|rowrules|rowrules-yes&phases=off`; `&report=full` writes
  `body[data-report]` (the drawn piece box, `numberOverlapPx`, `captionOverlapPx`), and the title
  becomes `ready: counter`, so `WAIT_TITLE=ready: bash tools/headless-shot.sh` works on it;
  `&measure=1` times taps (A/B against wave L's code served from a temp folder).
- **Knitting walks** (`test/knit-ui.shots.html?walk=<fixture>&size=<i>`): drives the real New project
  sheet with the size from its chips; `&info=1` adds `lineInfo` / `chartInfo` per row; the walk taps
  "One more row first" on a wrong-side end and a step's Done as a knitter would; `&craft=croch` picks
  Crochet. `test/knits.sheet.html` (the real sheet; saddle, hat, colour yoke, lace groups): run it
  alone (35 / 0 in under a minute; it timed out at 900 s while the hidden "still reading" words stayed);
  its `viaSheet` leaves the sheet open after a failure, so one red can cascade.
  `test/knits.journey.html?only=<words>` runs one journey.
- **Cross-stitch**: `test/xstitch-app.test.html?realback=1` (Add your chart → reader → Use it → the
  saved project's backstitch, 26 / 0); `?real=1` as before. Gallery `test/xstitch.gallery.html`:
  `?card=<card>&theme=<t>&measure=bg` lists every text with its colour for pixel contrast;
  `card=walk&step=usegrid|usesym|import&taps=10`; `&then=chart&layer=back&at=dashed|back&nth=N
  &empty=1&zoom=N`; `&count=CODE&then=stitch&z=N` (counting one colour's backstitch in Stitch
  mode). `test/xstitch.fixtures.html` needs `TIMEOUT=600`; its `keyRows` pins the kawaii key.
- **Sewing**: gallery `&at=gap` (first step with a `textGap`), `&dumpstep=1` (measures the step text
  box); `test/sew-visual.test.html?view=page&f=<fixture>&p=<page>` to look at a booklet page.
- **Crafts**: `test/crafts.test.html?real=1` (group 14 reads real PDFs through the sheets; its own
  frame timer is 1,500 s): run with `TIMEOUT=1600`.
- **One suite at a time** on a shared machine; close headless browsers; no background runs. Known
  timing flakes under load: `diagram-model` "1,500 rows under 60 ms", `diagram-quality` row-tap timing,
  `xstitch-read` "detect under 400 ms", `xstitch-render` "mount under 100 ms".
- **Lesson: a page stuck on "running…" may be a test SyntaxError, not the app.** workmode.test "hung"
  for 900 s because a new test block declared `var ro` beside a block-level `function ro` (the whole
  script never ran). Compile each inline script with `new Function` to find it.
- **Lesson: walk through the real sheet.** The saddle's missing size chips, the ebook save, the lost
  backstitch on "Use it" and the lace shawl's printed words all passed every parser test and failed
  only through the real New project / Add your chart sheets.
- `test/_*` probes are deleted at the end of each round (some workers left them to the coordinator).

### Left after wave M (ranked by harm to a maker)

Items marked **wrong** show a maker something false; the rest are missing, weaker than they could be,
or honest blanks.

Every craft:
1. **Nothing has been tried on a real phone or with a real screen reader**: the 3D tier thresholds
   (≤ 22 / 34 / 60 ms are a first guess), the stitched-fabric renderer (`XSRender.benchmark()` exists so
   a friend's phone can say), IndexedDB speed and quota, the sampler join's memory (132 MB measured
   headless), touch gestures (glide, double-tap zoom, pinch), iOS sticky columns, camera photos, the
   new Back-layer casing and the small-phone sewing step layout.
2. **Craft files are not lazy-loaded**: 32 scripts, 5.5 MB of JavaScript parsed up front (cross-stitch
   1.49 MB); usable 668 ms cold at 4× CPU throttle. Proposed for a later wave: per craft a small
   registration file (metadata, templates, `normalize`, summary) loaded up front and the screen loaded
   on first open through a `def.load()` promise (wave L shell-ux report).
3. Two tabs that change the same project at the same moment keep the newer change whole (the older goes
   to safety copies); no field-level merge. The last ~150 ms of edits can still be lost on a hard crash.
   Safety copies keep old chart revisions alive until "Keep only the 3 newest" (data).
4. Not sure: "the first tap after a sheet closes" was never reproduced (144 real taps); two real causes
   of an eaten or extra tap were closed (counter-3d §2).
5. Small: a book of 12 designs fills a 320 px Pixel Wyrm screen with tabs (shell-ux, "not sure"); the
   length can be changed from ⋯ → Length only, not in "Name and emoji"; `.work-under-hud` panels at 82 %
   primary give 3.15-3.42:1 white text over a pale surface for any craft that turns on
   `surfaceUnderHud` (made solid for cross-stitch only); Spring / Night / Harvest `--primary` give
   white text only 4.53-4.56:1, so any theme change must keep ≥ 4.5.

Crochet:
1. **wrong**: after ending the Wheat Stitch cuff's stretch, the counter says "Next:
   row 7" on a part with no row 7; the Caron cardigan's last stretch ("same length as Right Sleeve")
   ended with 0 rows gives "Next: row 123", then "All 122 rows done" with "123 of 122", and undoing
   rows did not bring the stretch back.
2. **wrong**: Wheat Stitch Sleeve Cuff / Front Trim are drawn in 3D with 6 / 9 stitches a row (the
   counter now counts 7) (STATUS, crochet-engine round 2 left).
3. Text cut or misplaced: the Wheat repeat sentence quote is cut at "total of 25 (29," (a size list
   wrapped on a repeat line; repeat lines are not joined by the wrap rules, "risky"); Wheat Sleeves
   round 1 shows the nine sizes' notes under More; Squares Throw's "Small Sections (Make 4 …)" header
   is wrapped, so it is not its own part, and its "work until 21"" sections have no rows; the Stylecraft
   hood's first checklist item is cut and its first making-up step missing (crocheter #14; not re-checked
   after the fixes, not sure).
4. Printed counts shown as ≈: Caron "64" / "40" at the end of "Rep last 2 rows …" repeats, and its
   check's "No count printed" for foundation rows that print 40 (crocheter #13; not addressed).
5. Honest blanks, on purpose: shell / granny / mesh / cluster rows with no printed count (a "101
   shells" target would need a unit); the inner rows of "Rep 3rd to 5th rows" (half X-sts); hood rounds
   1-6 (nothing printed, round 2 omits the 4th side); "Rep 3rd Rnd 3 times changing colours" has
   colours but no count. Furls shawl is a scan. The C2C mountain is read (`Patterns.c2cGraph`, 179
   diagonal rows) but not wired and its colours are not read.
6. Decided, open to the owner: a length the gauge turns into rows (Caron Collar Edging 6" ≈ 15) stays a
   ≈ row target, not a stretch (crochet-engine API §7); the crocheter found it inconsistent with the
   Cuffs' "I'm at the length".
7. Not sure: the row-rules switch's path for blocks of known length that renumber is untested on a
   fixture; the "same as this round" preview wording has no automated test.
8. Smaller, from the crocheter: the Caron label shows two row numbers at once ("Shape Sleeve row 34"
   over 40); a stretch could say "you are probably there after about 1 row"; the home card says "Row
   120 of 122" but opens on the part last looked at; size S and length 26" are both the 2nd number, so
   the highlight is ambiguous; "REPEAT 2" with no "of N" on Wheat First Section; the bee's body and
   wing show identical "Inc in each st" differently.

Knitting:
1. **wrong**: a stretch's end is kept per part, not per piece: on the saddle's 2nd sleeve each stretch
   shows the 1st sleeve's end ("Ended after 3 rows · not long enough after all?"); it needs keeping per
   piece (`piecesDone`) (knit-ux round 3; no later round touched it).
2. **wrong**: chart colours are named from the picture ("grey, teal, red") where the pattern's key names
   its yarns ("Orange", "Silver Grey").
3. From the fresh-eyes knitter (`docs/wave-m/testers/knitter.md`; knit-engine round 4 compared each
   item with the deployed wave L code, table at the top of its Round 4 section; all of these are in
   wave L too and were NOT touched): **wrong / missing**: Basic Socks start at the heel flap (no cast-on
   72, cuff, leg, gusset pick-up or foot); Fair Isle sock Chart I is a single round (no chart found, the
   leg colourwork is skipped); knitted pieces missing from the parts list (saddle front band, Boyfriend
   neckband); a part made twice is asked for twice in a row and some pieces are listed once (sock heel,
   Fair Isle gusset, colour yoke sleeve cuff); Fair Isle sizes "Size 1-3" and parts named "Small" /
   "Small (continued)" (`Knits.detectSizes` returns null for "5/6 (7/8 - 9/10)" with the table "Small
   5/6 / Medium 7/8 / Large 9/10", shell-ux round 4); Boyfriend Front has no cast-on of its own ("Work
   from ** to ** as given for Back"; it opens on "Start with 85" for L). **Blank on purpose** (a count
   could not be proven, so none is shown): heel flaps (were 72 for 36 and 48 for 24), saddle Back before
   its increase row (was 77 for 75), saddle Left Front after "at the same time" (neck decreases not
   counted, 39 at the armhole not shown), the heel turn / instep / toe while they are worked (they end
   on 14 / 48 / 20). Confusing, not addressed: part names "Brp" (cowl), socks counted as "ROWS · RS?"
   though worked in rounds, long repeat paragraphs attached to every row, saddle rows only start
   counting at 4". Also blank on purpose since rounds 5-6: the Basic Socks gusset rows (the pattern
   counts needles 1 and 3, 18 each, not the round) and the marker strip's total before the saddle
   Back's increase row. The heel turn's short-row counter has no end of its own (the store gives the
   short rows no total; the card says "you end on 14 sts. Then tap Done").
4. **The marker bar does not carry across parts** (Bernat Part 1 → Part 2: honest blank); the Bernat
   raglan increase rounds read "Before the repeats · stitch 0" with no count; Bernat parts are named
   "Part 1" / "Part 2", not neck / yoke.
5. The Red Heart hat is three parts (the pattern restarts at Row 1 three times); after its row 13, +
   goes on past the end with no target (knit-ux round 1, not re-walked).
6. Not sure: each new reader is built on one pattern and acts only when its check holds (yoke join
   heading, increase schedule, wrap-and-turn short rows, raglan repeat counts, "until Rnd N of chart",
   named stitch patterns); the short rows' closing round is counted inside the short-row line. The lace
   shawl's full 266 rows were last walked before the printed-words change (round 4 re-walked rows 1-8
   of each part only). Steps before row 1 are guarded only at row 0, by design.
7. 3D: the Bernat top-down yoke is "not put together yet" (no divide round or lengths in the model);
   the Boyfriend Back shows a dark ledge near its hem (rib rows drawn at rib width, stretch rows plain)
   and the Front's neck stands up as a spike (both neck sides stacked) — store row records, not the seam.
8. Saddle Left Front, after "at the same time", reads "count unknown?" on some rows and a bare "stitch
   0" on others (honest blank, two wordings).
9. No real intarsia chart was found (bobbins tested on a synthetic chart only); materials name no yarn
   weight, yardage or notions; the lace shawl's gauge "24-26" is taken at the top end without saying
   so; the Sweater, Shawl and Blanket templates keep numbered rows only.

Cross-stitch:
1. **wrong (said)**: after a symbol-font read (WOCS kawaii, robin) the app's symbols are not the paper's
   (the font's letters; the page's drawn shapes are carried only for drawn-symbol charts); the review now
   says so in a persistent line. A Pac-Man grid read gives its own symbols (310 "·" where the paper
   prints "+") and the grid-read key list has none (stitcher #11, still wrong).
2. **wrong**: tea time's colour stepper shows "=" for Anchor 0398 while the key row shows the pattern's
   "N" (stitcher #10, not addressed); the Gathered backstitch alphabet page 1 counts 12 squares crossed
   by a thick backstitch line as stitches (old, xs-read round 3).
4. Not sure: the robin's key lists a Blanc backstitch row and the X-shaped backstitch on the bird table
   is on the paper, but no Blanc line is read in either design (coordinator, last STATUS entry); kawaii's
   "3,614 of 4,115 squares agree" beside "Read 3,978 stitches" does not add up (stitcher #13); tea time
   backstitch "1 strand" is the app's guess with no ≈ (stitcher #15); "0 left here" before the first tap
   reads as done; Pac-Man's review says "Page 1 had no readable text"; the robin's symbol-font toast
   covers the colour bar for ~5 s.
5. **Split sampler seams**: the FQS sampler joins to the right size, but the squares where pages overlap
   do not agree; the join stays demoted with the warning. The fix is a seam check by symbol **shape**
   (about a day; owner decision). The Celebration Sampler shows every thread grey (AuriFloss colours
   unknown: owner decision on non-DMC data).
6. Left out, said: gardening's 2 dashed lines whose end hides under a solid line; kawaii's 39 lines in
   two inks no back row is near; new baby's "DELIVERY" lettering not read; gardening's "U" (28 squares)
   stays "?" ("not in the key"); new home's 2 bar squares stay "?". Two alphabet letter grids sit ~0.45
   square off the lattice and are dropped with their 86 half-squares; small-glyph quarters in offset
   grids may land one square off.
7. Phone photos of paper charts (refused, not straightened); small symbol charts are refused under 13 px
   with a demoted "Read it anyway" (85-91 % right at 9.5-12.5 px), reading them better not attempted; no
   photo-to-pattern review. Anchor holiday and Halloween samplers' keys draw their numbers as outlines
   (not read); Anchor colours are "not known" unless the key draws a swatch; Arial 12 key pictures with
   letter codes lose the code column.
8. Not sure: the cased white dashes in the Back layer read heavier than the paper's; the count on the
   stitched-picture pill measures ~2:1 at its line box's edges (digits on the pill); at 320 × 568 in Pixel
   Wyrm the pill covers half the stitched picture; `.oxs` quarter numbering is still unverified against a
   real generator; the operator walk restores the stroke colour but not the fill colour after a save /
   restore (nothing measured depends on it); the homestitchhome layout key is wrong but unused.

Sewing:
1. **wrong**: step headings: "Section 2 / 4 / 5" on robe cards and 19 of Rozelle's 20 steps under
   "Fusing"; Belle step 25 (sleeves) under "Attaching the Collar" (sewist hesitation 5, wrong #4; not
   addressed).
2. Robe: the "Cuddle Basics" (seam allowances ½", stitch length, walking foot) are 10 tips after the
   last step though the booklet says to read them first; two junk cards ("page six page seven …",
   "Outer Hood"); step numbers restart per section; label words that belong to a sentence ("Back Neck
   Trim" Tool) are still lost (the step's `textGap` says so).
3. Not seen on screen: MFCIM fabric amounts for Fabrics 6-10 (pages 17-21) read like pages 12-16 but
   only page 19 (Fabric 8) was looked at rendered, by the coordinator (sew-engine report and STATUS; its
   API §7 says all ten were checked against rendered pages); the block-of-the-month "Cutting by block"
   sheet was seen for Block 17 only; Belle's
   facing order and step 26 (proven by fixtures). Not sure: the re-import path's `qty` clamp (sew-ux
   saw ~4965 clamp to 1; sew-engine fixed `normalize` only) and `cutTotals` counting a qty 0 row as 1.
4. Belle: glued words and stray numbers on cards ("Fronts (1)WRONG SIDES TOGETHER", "4 11 12 10 9 8",
   social tags), step 1 repeats the seam-allowance block; its page-9 cutting list is not read; before a
   size is picked its fabric sheet shows four rows, two "no amount printed" (not done).
5. Block-of-the-month steps are not read (the MFCIM block pages show assembly in pictures); the BSB
   finishing sheet's border subcuts and steps are not read.
6. **Figure numbers inside pictures** are not read (`SewFigures.readFigureNumbers` PLANNED); Samford
   p11-p14 placed by counting ("probably").
7. Still not read: the Shannon wrap's cutting list (rectangles in a diagram), drawn piece labels on the
   Tiana's sheets, Harmony's sashing pieces, Joyous's picture-only layout; the Shannon tote is "off" for 3
   unplaced sentences; Catwalk's rows all sit under "Other", not Fabric A … R.
8. Get ready offers Print for the all-rectangle Quick Sew bag; Catwalk's quilt top is grey letters on
   navy until colours are set (said).
9. The picture-page reader on sewing was not driven end to end; not built: an "I'm short on fabric"
   helper, machine presets, `Sewing.parseAsync`, the engine's own `templateFromProject` / `sample`.

Owner decisions outstanding (wave M; carried from wave L and K): a licensed data source for non-DMC
floss (Anchor, Madeira, Cosmo, Coats, AuriFloss: colours and conversion); keep or drop the opt-in text
reader (8,151,212 bytes in the repo); a real-phone test session; the real "Po Ta Toes" PDF and the
launch checklist; whether a later wave splits the craft files for lazy loading; whether a later wave
spends about a day on the shape-based seam check for split samplers. New: whether to carry the
paper's own symbols for symbol-font charts; whether gauge-convertible crochet trims become stretches.
See `docs/wave-m/SUMMARY.md`.

## After wave L (2026-11-19 to 11-26: the friendliest version of every craft)

**State:** committed on `wave-1` and merged into `main` on 2026-11-26 (the deploy note is at the end
of `docs/wave-l/STATUS.md`). Final full run before the commit (`TIMEOUT=900 bash
tools/headless-suite.sh --all`; the same after the 11-26 re-walk fixes, with 13,508): 41 pages, 13,494 assertions passed, 5 failed, all five on
`xstitch-read.test` (343 / 5): four are known limits that also fail on wave K's code (which fails 7
there: confetti blocks-grid-symbols at 98.88% for 99% twice, and Pokémon br page 4 read with nothing
given plus its ledger row) and one is a wall-clock check ("detect under 400 ms") that misses under
load. Every other page is green. The owner asked (2026-11-19) for the app to be "as UX
friendly as possible" and for the other crafts to carry as much detail as crochet, with no sign-off
round. Shared brief and the 12-point friendliness bar: `docs/wave-l/BUILD.md`; the coordinator's log
(timeline, decisions, release blockers): `docs/wave-l/STATUS.md`; each worker's report
`docs/wave-l/<worker>.md` and exact contract `docs/wave-l/api/<worker>.md`; four fresh-eyes testers
`docs/wave-l/testers/{crocheter,knitter,sewist,stitcher}.md`; the owner's one page
`docs/wave-l/SUMMARY.md`. Ten workers from 11-19 (shell-ux, counter-ux, knit-ux, knit-engine, xs-ux,
xs-core, xs-read, sew-ux, sew-engine, data) plus **crochet-engine** from 11-25, when the crocheter
tester found two garment blockers in the crochet parser and the coordinator lifted its freeze for
garments (amigurumi assertions must stay exactly; a garment assertion changes only with the
pattern's truth written beside it). The wave ran about ten minutes on 11-19, then 11-24, 11-25
(stopped by the owner at ~14:30Z and resumed) and 11-26. Every tester's blockers were routed back to
their owners and were fixed on screen by the end; of the knitter's 17 wrong things, 13 were seen
fixed on screen in knit-ux's last walk, and the last four (W8, W12, W16, W17) were fixed afterwards by
knit-engine round 5 and one coordinator paste in `js/checksheet.js`, proven by tests (`test/knits.sheet.html`
drives the real New project sheet; `checksheet.test`) and then walked on screen by knit-ux (round 8, all
four right); of the stitcher's 13 wrong-number rows, 12 are fixed and one (the robin's size) is flagged as not
sure. What each tester said is in the SUMMARY and their files.

### What changed for a maker

**Every craft** (shell-ux, data; the working-mode engine is counter-ux's)
- **First run** asks "What do you make?" (four craft cards), then one primary "＋ Start a <craft>
  project" and **Try a sample first**: crochet "Little bunny", knitting "Little rib hat", cross-stitch
  "Strawberry", sewing "Tote bag". Samples wear a "sample" pill, never trigger the backup nag, and
  "Remove the samples" (one Undo) sits on home.
- **One voice.** Every ⋯ menu is grouped (Working / The pattern / <Craft> tools / This project / Save
  and share / Help), each item with a one-line explanation, the shared items in one order in every
  craft; "Name and emoji" is under This project. Getting a pattern in is "Add your pattern" everywhere
  (cross-stitch "Add your chart"). Each craft's full screen is called by its own name (Work in 3D,
  Stitch mode, Sewing mode); "working mode" is never said to a maker.
- **Settings is an index** (Look with **Text size** Standard / Large / Larger, While you work, Your
  things, Crafts listing every craft, Help), each row with a one-line explanation; theme cards say
  "light" or "dark"; text and control contrast measured and fixed in all six themes (shell-ux report,
  "Measured").
- **Help by craft** (chips per craft + "The app"); knitting, cross-stitch and sewing have three tours
  each, crochet four; a tour skips a target that is not on screen; one home for tours (⋯ → Help →
  Show me around).
- **Updates and install**: a calm "A new version is ready · Update now / Later" banner shown only on
  home (never over a project, never reloads by itself) and a short What's new; an Install sheet.
- **Home**: a progress bar per card; from 8 projects a "Find a project" box and craft chips; the shelf
  is "Finished and put away" (sewing and cross-stitch say "Set aside", not "frogged"); status toasts
  carry Undo; after 5 minutes away "Welcome back to <name>: <where you were>" once (sewing: after 8
  hours, "Welcome back: Step 3 of 5").
- **Import**: reading is never silent ("Reading page 3 of 12", a working **Stop reading**, "Found:
  Head, Body … (so far: still reading)", plain failures by code); a pattern read under the wrong craft
  offers the switch; a booklet of alternative sizes (the bee) imports the size on screen ("Which size
  are you making?", "Import every size instead" one tap away) and opens on it; the import check is
  computed at the picked size and says "Size M:"; projects are named from the pattern's printed title
  (`Patterns.title` / `Knits.title`), else the tidied file name; leaving a read pattern asks once.
- **Never lose work**: **safety copies** on the phone (the last 10 plus one a day for a week), each with
  a per-project preview, Restore one or all, both undoable; **two tabs merge by project** (the newer
  change is kept, the other goes to the safety copies, said once); a crash never mixes two versions of a
  chart (proved step by step in store-safety "wave L 1"); backups carry a manifest and a per-project
  check and can restore just one project; "Last backed up 3 days ago · 2 projects changed since";
  a storage report with safe clean-ups; "Back up everything" and "Send this project" always say
  afterwards what was saved and where (or that nothing was).
- **Undo says what it undid** ("Undone: Finished rows 12–14 on Body") with **Redo**, in every craft;
  History opens with "Today: 4 rows, 120 stitches" and reads as sentences, day by day.
- **3D**: a one-second self-check picks a detail level per device (kept on the device, never in a
  backup); Settings → While you work → "Simple view for 3D". A row tap on a 300-round crochet part:
  3D work 91.7 → 3.3 ms (data); counter row tap median 3.0–3.3 ms with live 3D (was 57–75 ms).
- **Full screen, every craft**: "✋ Buttons on the left" (per device), colour swatch chips in the
  readout, sideways layouts whose readout column scrolls so no hint hides; toasts drop in under the
  header, never over the actions row or the bottom bar.

**Crochet** (counter-ux; garments crochet-engine)
- Counter: "ROUNDS DONE" over the big number; **More ▾ / Next ▾** under the pattern line (every word of
  the row, the next row with your size marked); the instruction is never hidden or cut to one line; the
  readout says what the hands do ("inc 3 of 6 · stitch 5 of 12", "Repeat 3 of 20 · stitch 2 of 4",
  else plain "stitch 13 of 42"; the buzz grouping is never words); "Body complete ✓ · next: Wings" with
  **Go to Wings**; a progress bar in every part chip; **Go to a round** asks "Which round are you on?";
  targets say where they came from ("· from the pattern", "· ≈ worked out by the app", "· set by you");
  **notes on a round** ("📌 Place the eyes 6 sts apart" on that round); "RND 13 · 2 of 3" on a run line;
  one stitch-button layout (number left, piece right); the whole button above the bar at 320 × 568,
  375 × 640 and sideways (two halves). Side notes show once; lines the PDF broke are joined.
- **Garments.** "Work until it measures" is an open stretch on the counter with knitting's card (I'm at
  the length / Use ≈ N / I measured); a wrapped row is joined and never counted from half a line;
  counts are read from the end of a step ("88 hdc rem", never "skip first 26"); "Next 6 rows" are ≈ 68
  … 84 then the printed 88; a repeat shows the row to work ("Row 10 · repeat 2 of 12 · row 1 of 2");
  "Work a further 16 rows" says "row k of 16" when read surely; a one-piece garment is one part with
  sections ("Shape Sleeve · row 3"); a row with no printed count that works shells, clusters, chain
  spaces or mesh gets no count (the pattern's sentence) instead of a wrong ≈. Ledger
  (`docs/wave-l/crochet-engine.md`): Caron cuff-to-cuff M 22+ wrong → 0 (walked rows 1–170 on the real
  counter by counter-ux), Wheat Stitch S ~50 → 0, Patons mesh M 6 → 0, Lion Brand M 2 → 0; the Premier
  wrap ≈ 405 and Persian Tiles ≈ 24 guesses removed. Amigurumi exactly unchanged. Applies to **new
  imports** (`Project.rowPhases` set on a project's first import when nothing is counted yet).

**Knitting** (knit-ux, knit-engine)
- Stretches: the tag counts like every other number ("Rnd 7 · 6th of this stretch"); the card says what
  is left ("≈ 87 rnds to go · until it measures 30 cm"), what it ends on ("85 sts · 88 at the end",
  "end on a WS row") and asks once when you end on the wrong side; "measures N from beg" takes off the
  rows of the piece's earlier parts ("≈ 58 rows … less the ≈ 22 rows of Back").
- The knitter tester's wrong instructions, fixed in the engine and put on screen: "<size> only / all
  other sizes" lines (Flying Trapeze 8": rounds 45–64 are chart rounds 5–24, heel flap at 65 on 34
  sts; toddler at 45 on 30); "Work Chart X to end of chart" counted when the chart is read (Northern hat
  Chart III, 42 rounds with colours, 120 sts), else an open stretch naming the chart with "I finished
  the chart"; a part written in sentences offered as its text in order, step by step with Step done
  (Red Heart Right Front); "Work from ** to ** as given for Back" starts on the cast-on (Boyfriend front
  85, not 93); needle changes as "First: …" before their row and "When this is done: …" after the last
  one; other sizes' lines folded away ("For other sizes (N): skipped for you"); "use either A or B" is
  one part (no second heel flap), with a "Which heel flap?" question on a part that carries the choice
  (see the left list: through the real New project sheet it was not asked); mitten 48 sts, not the per-needle 16; mirroring flips RS / WS and
  keeps "beginning of shoulder shaping", and an unchanged line that names a side is "mirror this
  yourself", never "same"; "Box st pat row 2 of 4" inside a stretch; cable panels carry on into the
  "(continued)" part; Round / Row per row in one part (`Store.rowWordAt`).
- Earlier wrong numbers removed: the saddle cardigan's "57 sts" (67), the toe-up "48 rounds" (a 48-st
  target), chart names from sentence fragments, "RS?" on the lace shawl and toe-up socks.
- Charts by keyboard and screen reader; a three-step setup for a plain picture chart; ⋯ → The pattern
  → "All N charts"; one-sentence introductions the first time a feature appears; knitting milestones
  ("Heel turned! On to the gusset."); "⇄ Knit both socks at once?"; the Socks and Hat templates now
  show stretches, markers, repeats and short rows; a sample hat; 7 new FAQ.
- 3D Whole piece merges the parts of one piece (`Part.knitPiece`): the toe-up sock assembles as "The
  whole sock"; the Boyfriend assembles roughly, with a caption saying the side seams do not meet yet
  (9.7 sts).

**Cross-stitch** (xs-ux, xs-core, xs-read)
- **Add your chart** is one front door; the reader that fits the PDF is the primary button ("Key and
  pages only, no chart" is the quiet choice and says what it does); ✕ on a review that read something
  asks once and leaves no empty project.
- **Keys in every brand as printed** (Anchor, AuriFloss, Madeira, …), "colour not known" (hatched)
  rather than a made-up colour, the pattern's own other-brand columns ("Also: Anchor 2 · Madeira
  2402"), the key read from the PDF's layout when the text order loses a row (Celebration Sampler: 19 of
  19 AuriFloss threads with their names; it said 18 and blamed the pattern).
- **New chart readers**: magazine charts set in a symbol font, each square checked by glyph and tint
  (teatime clock joined from 2 pages by its rulers to the stated 128 × 128); drawn-symbol Anchor /
  Yarnspirations charts (new home 61 × 58, tea time and gardening 54 × 53, the stated size said
  beside); backstitch, knots, beads and fractionals read from real PDFs.
- **Picture reads**: Satsuma "Stay home" 70 × 97 (the true size) at every width tried; the 5-page FQS
  sampler joins to the stated 138 × 172 with each seam's disagreement shown and Use demoted; one page is
  never "joined"; every read can be stopped (Cancel answers in well under a second) and has a time
  limit; "Is the size right?" sits on the review with the reader's own size check under it; a typed
  size or a dragged crop re-reads in about 0.4 s.
- The stitcher tester's blockers, fixed on screen: the shopping list says "≈ 84 skeins (≈ 56–125)", the
  Floss list's figure (it gave the top of the range, 125, as fact); the pattern's own symbols are kept
  after a symbol read; backstitch and knots show their own strands (1, not 2); "Max stitch count 40 (h)
  x 79 (w)" is read and compared with the grid read. The review says what is printed and what is the
  app's ("2 strands (the app's usual: the pattern does not say)", "≈ over 2 (worked out from the
  finished size)", "The pattern says it contains: fractionals, backstitch, french knots", "1 spool (from
  the pattern)").
- The big button whole at 375 × 812 and 320 × 568 and two columns sideways; Stitch mode's readout never
  cuts a fact; a keyboard path on the chart (arrows, Enter marks, each move spoken); a gliding pan and
  double-tap zoom; high contrast offered from the chart; page drawing in the background with "7 of 22 ·
  about 1 min left" and Stop; per-colour progress and ≈ time, "What was read", celebrations (first
  colour, 25 / 50 / 75 %, a page, the piece), History, 16 FAQ, a generated 40 × 40 sample; the stitched
  renderer warms up at idle, has "Test the stitched view on this device" and an
  Automatic / Always simple / Always stitched setting.

**Sewing** (sew-ux, sew-engine)
- **Get ready** (Size · Fabric · Print · Cut · Mark; a bag has no size, a quilt fabric and cut only) with
  Mark done / Skip, stages that tick themselves from what you did, Print from the booklet's own
  sentence ("Pages 13–17 at 100%"), a test square only when the booklet names one (at most 4" / 10 cm).
- The sewist tester's blockers, fixed: **What to buy** for one fabric at two widths is one block "1.9 m
  of 150 cm wide OR 2.4 m of 115 cm wide · Buy one of these, not both" (plus a "bought" tick); Harmony's
  "(4) each" cutting is one row per template, 239 pieces + 11 strips (it said 183), odd rows marked "?
  Not sure".
- One step count everywhere ("8 steps · on 15 cards · + 4 optional extras"); numbered tips kept apart
  from steps (Shannon robe "66 steps · + 10 tips, not counted"); your size's number large in the step
  text; set-up chips explain themselves; a note and photos of your own make on a step; the step's
  drawing first, the page one swipe further, "probably this step's drawing" when unsure; "Uses: ✂ Front
  Bodice …" step details; "How sure, page by page" and ⋯ → What was read; alternatives asked once
  ("Regular size or Curvy size?").
- Quilts: the Harmony top fills block by block (8 of 17 from the unit counters, 17 of 17 with every step
  done) and says what a grey block waits for; unit drawings on the big button (Harmony 13 of 15).
- Sideways and tablet layouts; Sewing mode sideways with 21 px text and the seam allowance always on
  screen; Step done above the bar at 320 × 568; measurement fields never redraw under the finger;
  "Use these pieces" once only; a full sewing template seed; celebrations; 16 FAQ.
- Engine reads: Albion all 16 sizes with fabric for each and a size suggestion; Belle shirt 26 of 27
  steps in order (was 6 of 31); Charm Monday 3 steps and its fabric; Colette A4 pieces once; Margo's
  tape-up map all 15 sheets; step figures by reading order (sundress 7 of 15, Samford 13 "probably",
  Mabel 10, pencil skirt 10, 0 wrong links seen).

### New shared contracts a future worker must know (names only; the API doc is the contract)
- **Craft definition hooks** (`docs/wave-l/api/shell-ux.md`): `def.sample()` and `App.makeSample` (§4);
  `menuItems` items with `group`, `sub`, `id`, `danger` and `ctx.menuSheet` (§3); `def.history(body,
  project, ctx)` and `def.copy.importLabel` / `importSub` (§10, §14); `def.milestone(ev)`,
  `ctx.milestone`, `ctx.milestoneText` (§11); `def.importPreview(page, soFar)` (§17); `zone.progress`
  / `zone.signal()` on `ctx.pdfDropZone` (§13); `def.importAccept` as a function (§19); `ctx.ui`
  builders, `ctx.undoToast`, `ctx.undoWithWords` (§1, §2, §18); `--text-scale` / `html[data-text]` for
  reading text only (§7); `workMode.label` is the maker's name for full screen (§19);
  `openSheet({ confirmClose })` and `api.requestClose()` (shell-ux report, round 6).
- **Working mode and the counter** (`docs/wave-l/api/counter-ux.md`): readout rules (§3), chip ranks and
  `data-rank="7"` folding for `def.counterPaint` (§2), `cells[i].swatch`, the scrolling side column and
  `.work-hand` (§4–5), crochet phases on the counter and `unitWordNow` (§7).
- **Data layer** (`docs/wave-l/api/data.md`): safety copies (`Store.listSnapshots` / `previewSnapshot` /
  `restoreSnapshot`, §1); `backupFacts`, `persistInfo`, `askPersistIfSensible`, `importJSON(text, {
  only })`, `exportJSONComplete` (§2); `storageReport` / `freeSpace` (§3); `onMerge`, `markOpen`,
  `openElsewhere`, `setConflictPolicy('merge' | 'ask')` (merge is the default, §5); `undoLabel`, `redo`,
  `lastUndone`, `journal`, `today` (§6); `Diagram.quality` (`js/diagram.js` 1.9.0, §7);
  `Store.createSample` / `isSample` / `removeSample` (§8); templates over 256 KB kept in IndexedDB
  (§9); PdfText stage words, `onPage` streaming, error `code` / `words` (§10); `Store.targetInfo`,
  `Store.rowNotes` / `addRowNote` / `removeRowNote` with a stable `key` (§11).
- **Crochet garments** (`docs/wave-l/api/crochet-engine.md`): `Project.rowPhases` and
  `Store.isPhasePart` (crochet uses knitting's stretch API unchanged), `Line.stretch` / `Line.until` /
  `Project.lengthGauge` (§1), `Line.rowDelta` (§2), `Line.printedEnd`, `Line.counts` /
  `countsComputed` (§3), `lineInfo().span` and `of: null` (§4), `Store.partSections` / `sectionAt`
  (§5), `Patterns.title`, `Line.noteAttached`, `Line.sizeBlock`, `Line.repeatThenOnce` (§6),
  `Line.countUnsure = 'shell'` (crochet-engine report, round 3). The knitting store functions now
  have crochet branches (listed in that report, "Store edits outside my regions").
- **Knitting** (`docs/wave-l/api/knit-engine.md`): on parts `unread`, `notRead`, `refBlock`,
  `startCounts`, `proseWhy`, `mirrorOf`, `joinStarts`, `knitPiece` / `knitRole` (`Store.knitPieces`),
  `alternatives` with `Store.chooseAlternative`; on lines `leadNote`, `thenNote`, `otherSizeNotes`,
  `chartEndRows`, `countsInferred`, `stretch.ends.kind` `'count' | 'chartRow' | 'chartEnd'`;
  `stretchInfo().endCount`, `untilInfo` `beforeRows` / `beforeWhy`, `sideInfo.source === 'inferred'`,
  `markerInfo.quiet`, `Store.knitRowKey` / `knitRowFromKey`, `Store.rowWordAt`; `Knits.partStarts`,
  `partJoins`, `mirrorText`, `sample`. `AppKnitting.paintStretchCard` paints the stretch card on a
  crochet part (`docs/wave-l/api/knit-ux.md` §3b).
- **Cross-stitch** (`docs/wave-l/api/xs-core.md`, `xs-read.md`, `xs-ux.md`): `XStitch.readSymbolChart`,
  `readDrawnSymbolChart`, `readKeyFromPdf` / `betterKey`; key fields `alt`, `hexFrom`, `brandPrinted`,
  `from` (pattern / worked-out / app), `mentions`, `qty` / `qtyUnit`; `skeins.buy` is THE skein number;
  `palette[i].glyph` / `symbol`; `colourProgress`, `projectSummary`, `newMilestones`, `XStitch.sample()`;
  `XSRender.warmUp` / `benchmark` / `setPreference`. `XSRead` 2.1.0: every call takes `signal` and
  `budgetMs` (`reason: 'cancelled' | 'too-slow' | 'one-page'`), `reread`, `sizeCheck`, pages passed to
  `readTiles` as drawing functions (132 MB peak, not 263); `XSKeyRead.read` finds the key on a whole page
  (`keyRegion`). The app passes an `AbortSignal` to every reader and offers a join only for two or more
  chart pages.
- **Sewing** (`docs/wave-l/api/sew-engine.md`, `sew-ux.md`): `craftData.prep`, `cutChoice`,
  `Sewing.altGroups` / `chooseAlt`, `widthChoice` / `widthChoices`, `stepCount`, `prepNeeds`, cutting
  rows `each` / `unsure`, `pictureText` with `pictureTextPlan` / `withPageText`, `stepDetails`,
  `readSummary`, `steps[i].tip`, `SewFigures.link` `certainty` / `parts` / `more`,
  `SewFigures.unitPictures` (`unit.pic`), `SewQuilt.progress().waitsFor`; `SewingApp.readySteps` /
  `prep` / `summaryLine`, sewing `def.template` and `def.history`, step photos
  `p:<id>:stepphoto:<stepId>:<time>` and the finished make `p:<id>:made`.

### How to work on it (new in wave L; the general section is "How to work on it" below)
- **Pictures**: `tools/headless-shot.sh` (sew-ux) takes real-time headless screenshots at an exact
  viewport (phones under 500 px work), muted, on a throwaway profile:
  `WAIT_TITLE=ready: bash tools/headless-shot.sh <url> <out.png> [width height]`, or `--list <file>
  <outdir>` for a batch (details `docs/wave-l/api/sew-ux.md`). PNGs go to your own temp folder.
- **Gallery and shots pages, now driving real fixtures through the real sheets** (read from `tmp-pdf/`
  at runtime): `test/counter.shots.html` (new, counter-ux: `?file=bee.pdf&row=5&open=work|more|…`,
  `?dump=` writes each row's screen, `?demo=big&row=150&measure=1` times taps);
  `test/knit-ui.shots.html` (`&frame=375x812`; `?walk=<fixture>&size=<i>&rows=<n>` drives the real New
  project sheet and the + button); `test/sewing.gallery.html?card=real&pdf=<fixture>&stage=…`;
  `test/xstitch.gallery.html` card `walk&file=<fixture>&step=review|read|symbols|join`;
  `test/xstitch-app.test.html?real=1`; reviewer views `test/sewing.fixtures.html?probe=<name>` and
  `test/sew-visual.test.html?view=page|units|quilt`.
- **New suites**: `test/crochet.journey.html` (crochet-engine: real crochet garments imported and walked
  row by row through the store, 52 at the end); `test/diagram-quality.test.html` (data: 3D tiers,
  context loss, the incremental row tap); `test/knits.journey.html` "App path …" groups, which import
  through the New project sheet's own section objects.
- **Lesson: the New project sheet's `checkedSections()` (`js/app.js`) handed the store only name /
  makeCount / text / placement / group**, dropping the engine's `unread`, `refBlock`, `alternatives`,
  `rowWord`, `proseWhy`, `mirrorOf`, `continues`, `notRead`. That is why knit-engine's round 2 and 3
  fixes did not reach the screen. `Store.importPatternSections` now finds those fields again from the
  document by each section's text, on every import path (knit-engine API §16d). **Verify an engine fix
  through the real import sheet** (a journey "App path" group or a shots-page walk), not only through
  `Store.splitSections`.
- **Lesson: green suites did not catch what the testers caught.** The crocheter found two garment
  blockers in a parser nobody owned; the knitter 17 wrong instructions; the sewist and the stitcher
  confident wrong numbers. Run fresh-eyes persona testers (no file ownership, a private store, a
  friction list ranked by harm, a "wrong things the app told me" table against the printed truth)
  once the engines land, and route each item to its owner.
- **Silence** (the owner asked twice): `js/audio.js` is silent on localhost, on `file:` and in any
  automated browser, and does not open the audio device at all when muted; never set
  `localStorage['thready.devSound']`; no other sound source except through `window.Feedback`; every
  browser you start gets `--mute-audio` (`tools/headless-suite.sh` and `tools/headless-shot.sh` do).
- `Store.__setKeyForTests` lives in memory only: set it again after every reload (all four testers hit
  this). Give each worker its own sub-folder of the session scratchpad (workers overwrote each other's
  scripts there). With the Browser pane hidden pdf.js cannot draw, so page pictures are not kept: that
  was the knitter's "page not kept", not a regression (shell-ux round 5). Testers' "Back up everything"
  / "Send this project" taps may have left test backups (with page pictures of `tmp-pdf` charts) in the
  Browser pane's download folder, outside the repo.
- STATUS times from "~19:35Z" on 11-26 are estimates (its own clock note); the order of entries is
  the order of events.

### Left after wave L (ranked by harm to a maker; from the reports' "still open" lists and STATUS)

Items marked **wrong** show a maker something false; the rest are missing, weaker than they could be,
or honest blanks.

Every craft:
1. **Nothing has been tried on a real phone or with a real screen reader**: the 3D tier thresholds
   (≤ 22 / 34 / 60 ms are a first guess), the stitched-fabric renderer (`XSRender.benchmark()` exists so
   a friend's phone can say), IndexedDB speed and quota, the sampler join's memory (132 MB measured
   headless), touch gestures (glide, double-tap zoom, pinch), iOS sticky columns, camera photos.
2. **Craft files are not lazy-loaded**: 32 scripts, 5.5 MB of JavaScript parsed up front (cross-stitch
   1.49 MB); usable 668 ms cold at 4× CPU throttle. Proposed for a later wave: per craft a small
   registration file (metadata, templates, `normalize`, summary) loaded up front and the screen loaded
   on first open through a `def.load()` promise (shell-ux report).
3. What a parser finds does not stream into the import list; only "Found so far" while reading (the
   parsers return at the end).
4. Two tabs that change the same project at the same moment keep the newer change whole (the older goes
   to safety copies); no field-level merge. The last ~150 ms of edits can still be lost on a hard crash.
   Safety copies keep old chart revisions alive until "Keep only the 3 newest" (data).
5. Hairline borders are 1.2–1.5:1 in three themes (decorative; every control also has an outline that
   passes). The first tap after a sheet closes was reported swallowed twice by the crocheter and never
   reproduced.

Crochet:
1. Garments are walked on 15+ fixtures, but the "not sure" rows show the pattern's sentence with no
   count: shell / granny / cluster / mesh rows with no printed count, the rows inside an ordinal repeat
   ("Rep 3rd to 5th rows", only each working's last row is counted), "Rep 3rd Rnd 3 times changing
   colours", the Wheat Stitch panels' three-length lists. Furls shawl and the C2C mountain cannot be read
   as rows.
2. The garment rules apply to new imports only (`Project.rowPhases`); a crochet garment imported before
   wave L keeps its old numbering (`Store.setRowPhases` accepts crochet; no report says whether a ⋯
   opt-in is offered for crochet).
3. A length the printed gauge already turns into rows (Collar Edging 6" ≈ 15 rows) keeps a ≈ row target
   instead of becoming a stretch (crochet-engine's call, left for a decision).
4. From before, still open: a mixed rounds-then-rows wing is drawn round in 3D; AllFree ebook designs
   unnamed or run together.

Knitting:
1. **Fixed after knit-ux's round-7 walk, then walked on screen on 2026-11-26 at the owner's request
   (`docs/wave-l/knit-ux.md` round 8: all four right, with proof pictures; nothing left to do here; kept
   as the record. That walk also made the heel-flap question impossible to miss, gave the lace border a
   plain "more markers than the app could read" line, put the import check's split rows in row order,
   stopped a chart-rounds line ("Work Rnds 1-44 ...") hanging as a note under the next part's first
   row, and made a stale Undo toast close)** (`docs/wave-l/api/knit-engine.md` §16e has the fixes): the Bernat import check's Part 1 read "Row 2–6 · 54" (the purl rows are 38 / 46 / 54,
   W8): the data gives each row its own count and `CheckSheet.fromCountReport` now prints one line per
   row of such a run (`checksheet.test`); the Bernat Neckband's 72 is now marked printed (W17); the
   Flying Trapeze "Which heel flap?" choice now reaches the project through the real New project sheet
   for a book pattern (the store also matches a section by its first instruction lines;
   `test/knits.sheet.html` drives the sheet itself, W12); the lace border's marker bar is withheld
   (`markerInfo.incomplete`, an honest blank, where it showed 1 | 113 for 1 | 112 | 1, W16).
2. Not caught by the engine: ending a stretch on the wrong side (W14; the screen asks once, from the
   line's "ending with a WS row", on flat rows with a known side only).
3. **Lace border rows inside a stretch**: the Japanese lace shawl's border rows show only "Continue to
   follow Border Pattern …" (no "row 3 of 18", no chart chip), the 18-row border never became a part, the
   order the stitch patterns are worked in is not modelled, and the project opens on "Part 1" (Diamond
   One), not on the cast-on.
4. **The marker bar does not carry across parts** (Bernat Part 1 → Part 2: honest blank, since the row-8
   cast-on leaves the marker places unknown); raglan increase rounds read "Before the repeats" with one
   repeat size for sections of different widths.
5. **Colour yoke round 1 has no count** ("count unknown · ? why") and its "K 1 rnd, dec" round is read
   as a note.
6. **Knitting row taps still rebuild the 3D model** (~9 ms on the Bernat sleeve; not incremental): an
   open stretch writes the working row onto its line as `rowEnd`. The fix data asked for is `openEnd: true`
   (or working the end out at lookup time) so `partLines` stays the same across a tap; "not shown to be
   safe" (knit-engine).
7. 3D: no real sweater assembles with meeting seams (the Boyfriend is 9.7 sts apart at the side seam
   while stretches are open; the Bernat top-down raglan is "not put together yet": `DiagramGeo` has no
   top-down yoke); a sleeve shows as "Dome".
8. No real intarsia chart was found (the hand-drawn skirt chart), so bobbins are tested on a synthetic
   chart only; the intarsia jacket prints no row gauge (said).
9. Smaller, from the knitter: materials name no yarn weight, yardage or notions; the lace shawl's gauge
   "24–26" is taken at the top end without saying so; the Red Heart hat's sizes read "Size 1 … 4" for
   Small … X-Large; the Sweater, Shawl and Blanket templates keep numbered rows only. Not re-walked after
   knit-engine §14: the saddle cardigan Back's "14 in from beginning" estimate (knit-ux saw it counted
   from the stretch's start).

Cross-stitch:
1. **Split sampler seams**: the FQS sampler joins to the right size, but the squares where pages overlap
   do not agree (inks print darker under the grey band); the join stays demoted with the warning. The
   fix is a seam check by symbol **shape** (keep a small bitmap of each page's overlap strips, then a
   template match independent of colour): about a day (xs-read).
2. **Phone photos of paper charts** (not straightened: refused honestly), **small symbol charts** (under
   13 px a stitch; `opts.symbols` accepted and ignored) and a photo-to-pattern review: not started.
3. Contrast the stitcher saw and nobody measured: "STITCHES" is small white text on the pale stitched
   picture, and small white text on Pelican Town Spring's Stitch mode header looks under 4.5:1 (her
   #27, left with shell-ux). Her other wording items were closed in the last rounds (the key picture
   no longer guesses "3 rows" for a 6-row key; the Fabric & size table says "over two" and rounds to
   ¼ in; the sample says why a few stitches are marked; the "I own" box says "own").
4. Anchor holiday and Halloween samplers: the key's numbers are drawn as outlines, so the chart is not
   read (said, with what still works); Anchor colours are "not known" unless the key draws a swatch (no
   licensed Anchor colour list: owner decision); backstitch rows told apart only by dashes are left out
   (tea time, gardening).
5. The drawn reader's "not sure" part-square marks (17 on new home, 28 on gardening); WOCS fractionals
   drawn as half-squares unverified (alphabet leaves 336 unmatched); kawaii's 782 / 783 and bunting's two
   symbols not in the key stay as "?" for the stitcher; a sampler page of separate motifs is read as one
   picture.
6. The robin: the symbol read gives 49 × 56, the page prints "Max stitch count 40 (h) x 79 (w)" (read as
   79 × 40, now compared and flagged); xs-read judged the stitched area 51 × 56 by eye and that the
   printed size does not fit the grid. Which is right was not checked square by square.
7. Pre-existing reds in `test/xstitch-read.test.html` (4): confetti symbols at 8 px JPEG 98.88 % (needs
   99 %) ×2, Pokémon br page 4 with nothing given 51 × 58 (was 99 × 83) and its ledger row. Letter codes
   in key pictures (B5200, E-numbers) are not decoded.

Sewing:
1. **Belle and Rozelle size charts and fabric tables are not read** (Belle's chart comes out of the PDF
   scrambled, its fabric lines carry no header; Rozelle's are cutting-layout labels): the import says
   so and the sewist types them in.
2. **Block-of-the-month booklets** (Moda MFCIM sampler, 46 pages; the BSB blocks): the per-block cutting
   charts and steps are not read; the Quick Sew bag's "1 (A) … (B) … (C)" steps are not split.
3. **Figure numbers inside pictures** are not read (`SewFigures.readFigureNumbers` PLANNED): Samford
   p11–p14 are placed by counting ("probably"), p15 (5 figures over 4 pictures) shows the page.
4. Per-row confidence only on cutting rows (`unsure`), not on fabric and notion rows. Still not read: the
   Shannon wrap's cutting list (rectangles in a diagram), drawn piece labels on the Tiana's sheets, "Fits
   S, M, L" as a size chart, Harmony's sashing pieces, Joyous's picture-only layout; the Shannon tote is
   "off" for 3 unplaced sentences.
5. The picture-page reader on sewing was not driven end to end (the 5 MB download); a picture page can be
   read later only from page images the project kept, else the PDF must be chosen again.
6. Not built: an "I'm short on fabric" helper (the app cannot honestly re-plan a layout), machine
   presets, `Sewing.parseAsync` (every fixture parses in under 100 ms), the engine's own
   `templateFromProject` / `sample` (sew-ux built them in the app).

Owner decisions outstanding (wave L; the four from wave K are still open): a licensed data source for
non-DMC floss (Anchor, Madeira, Cosmo, Coats: colours and conversion); keep or drop the opt-in text
reader (8,151,212 bytes in the repo); a real-phone test session; the real "Po Ta Toes" PDF and the
launch checklist; whether a later wave splits the craft files for lazy loading; whether a later wave
spends about a day on the shape-based seam check for split samplers. See `docs/wave-l/SUMMARY.md`.

## What is live (2026-11-13, wave K, committed on `wave-1`, merged to `main` and deployed; the cache version is a content hash, see How to work on it)

- **Wave K — every craft as rich as crochet (2026-11-12/13).** **Committed on `wave-1`, merged to `main` and deployed on 2026-11-13** (before it, `main` and the live site were at 897f174: wave J + the silent dev server). At the commit the full run was 38 pages, 11,972 assertions, 0 failed (`TIMEOUT=900 bash tools/headless-suite.sh --all`; three wall-clock checks can go red when pages run in parallel and pass alone). Nothing in this wave has been tried on a real phone. Late results the lists below may predate: the knitting audit (`docs/wave-k/knit-audit.md`) and the fix round after it (unsure repeats show the printed sentence; a chart row cannot pass the chart's length; RS / WS through stretches; parts finish after their last stretch), picture charts for knitting (8 of 9 found, 0 false positives, `docs/wave-k/knit-charts.md`), the key-picture reader reading all six potatoes counts, and picture sizes that are wrong now flagging themselves as doubtful (`docs/wave-k/xs-read.md`); `docs/wave-k/STATUS.md` has the order of events and what is still open (parser data not yet wired into the app: `Knits.partStart`, `notRead` / unread parts, `refBlock`, `leadNote`). The owner asked for knitting, cross-stitch and sewing to be "as resource rich as the crochet", ideas first; five brainstorm lenses (`docs/wave-k/brainstorm/00..04`) were all signed off, and about twenty workers built them over four session windows. Shared brief and the coordinator's decisions: `docs/wave-k/BUILD.md`; running log: `docs/wave-k/STATUS.md`; each worker's report `docs/wave-k/<worker>.md` and exact contract `docs/wave-k/api/<worker>.md`; the owner's one-page summary `docs/wave-k/SUMMARY.md`. **Crochet did not move**: patterns 1112, patterns.fixtures 905, and every other crochet count is what it was. Binding decisions: nothing on a server; an "off" check demotes "Use it" behind one confirm and never blocks; estimates are ≈ and become targets only on "Use"; units follow the pattern; the pattern's own symbols / swatches / drawings only when captured cleanly; the text reader is opt-in.
  - **Shared surfaces (shell-ui, shell-data).** New files and globals, all loaded before `js/app.js`: `js/workmode.js` (`window.WorkMode`: crochet's wave I working mode as an engine any craft registers with `def.workMode`; crochet and knitting now run on it unchanged; PageDown / PageUp for a page-turner pedal; `surfaceUnderHud` so a chart can fill the screen under the HUD), `js/checksheet.js` (`window.CheckSheet`: one `Check` shape, sheet and ✓ ≈ ≠ ? badge; crochet's import list shows it per section; an "off" check demotes Create parts / Use it behind "Use it anyway?"), `js/sharecard.js` (`window.ShareCard`: ⋯ → 🖼️ Share a picture, a 1080 px card with the craft's picture, a 3D still via `handle.snapshot()` for crochet / knitting), `js/pageviewer.js` (`window.PageViewer` / `ctx.pageViewer`, used by sewing and cross-stitch), `js/ocr.js` (`window.Ocr`, the 30 KB loader of the opt-in text reader; the engine is `js/vendor/tesseract/`, tesseract.js 5.1.1, Apache-2.0, 8,151,212 bytes, **never precached**, installed only on the maker's tap into a `thready-ocr-*` cache that `sw.js` `activate` keeps; Settings → Read scanned pages; `ctx.ocr` marks everything it reads "Read from a picture — check it"). Templates for every craft (`def.template.fromProject`, 256 KB cap), craft-aware wording (`def.copy`), Settings → Your profile, a backup that restores settings (merge by default), and in `js/store.js`: **heavy data off localStorage** (`heavy: { fields, minBytes }`, IndexedDB under `p:<id>:heavy:…`, `Store.whenReady`, diff undo; on a synthetic 250,000-cell chart store work per tap 2.8 → 0.47 ms, undo memory after 50 taps 1.7 MB in 3 steps → 45 KB in 50, localStorage ~575 KB → 7,322 chars: shell-data report), **count events and sessions** (`Store.counted` / `onCount`, `Project.activity`, `Store.pace` with a ≈ finish only after 5 sessions, goals), the **mark log** (`Store.logMarks` → `p:<id>:marks:<seq>`, carried in `.thready`), step edits / notes (`Store.stepKey`, `Project.overlay`) and `Store.storageUsage`. Contract for craft authors: `docs/CRAFTS.md` → "Wave K: shared surfaces".
  - **Knitting** (knit-parse, knit-store, knit-ui, knit-3d; knit-audit and knit-charts still running at the time of writing). "Work until" lines are **stretches** with their own rows and no target until "I'm at the length" (one Undo), a ≈ estimate only on "Use", and "I measured" re-planning (new knitting projects; older ones opt in from ⋯); the row a repeat lands on is shown (`Store.lineInfo`: Bernat M sleeve rnd 20 resolves "Rep last 6 rnds 8 times more"); panels keep counting through "Cont in pat" (mock neck M Back row 31 reads C 7 / B 3 / A 7 as the research says); chart rows count (lace hat 61 rounds 144 → 84; Stranded Boot Leg 84 rounds, counts stop at an unread cell on chart row 2); markers move with increases (Bernat XS/S neck rows 3/5/7 as printed); shaping schedules from AT THE SAME TIME sentences (`Knits.shaping`, checked against printed totals); mirrored fronts (`Knits.mirror`, 4 of 4 Heathers lines word for word, each row badged "worked out by the app" or "mirror this yourself"); "evenly" and pick-up calculators; sleeves / socks ×2 by default with "Knit both at once" at import; a tap counts a repeat on rows of 40+ sts (`Store.tapStitches`, one Undo); a pattern book imports the single pattern whose tab is open with its own sizes, gauge, checklist and charts (lace book lists all 10); colourwork runs and floats, "Use the chart's colours"; ⋯ → Materials, Schematic, Note on this row, Stretches; Settings → Clicker. In `js/knit-chart.js` key fills are kept (`legend[i].fill`, `keyColours`) and a picture chart can be calibrated by hand with two taps. 3D (`js/diagram-geo.js` / `js/diagram.js` 1.8.0): on a bent sock the foot turns to face the knitter (worst stitch 90° → 0.0° off camera on the synthetic sock), stranded colour from a read chart on the model, the ⤢ viewer's **This part / Whole piece** (a sock's sections chained into one sock; a pullover's flat pieces assembled, side seams 0.000 st apart on the synthetic reference; else a pieces board with the reason), baked fabric on whole garments (SSIM 0.951 against full detail), `handle.setDone` (23 µs, no rebuild) and `handle.snapshot`. **Honest bad results**: `KnitChart.scan` finds no chart in most of the new picture-chart fixtures (intarsia skirt, Cascade colour yoke, Bernie mittens, retro Fair Isle, Red Heart hat, cable yoke; knit-ui report); no real pattern is assembled in 3D yet (the Patons pieces arrive as "(continued)" sections); knit-audit's first real walk (Patons boyfriend L) found a repeating stretch that shows one WS row on every row, "RS?" all through the Front, a cable ring that never says "cable row" inside a stretch, and 8 tabs for 3 pieces.
  - **Cross-stitch** (xs-core, xs-read, xs-keyread, xs-render, xs-app, xs-extras, xs-audit). **The Pac-Man bug is fixed**: it read 9 inks for 10 colours, left 5,000 squares blank and showed nothing; now every vector grid read returns a `check` and `unresolved`, no square is ever left unread, colours the reader cannot tell apart become "?" key rows ("Which colour are these?", `XStitch.resolveClass`, one Undo), and all 7 KG-Chart fixtures read `exact` (Pac-Man 64,512 stitches, Pokémon quadrants 250,000 / 149,000 each). One total everywhere (`XStitch.totals`), skein ranges with "buy N", bulk marks over 1,000 ask first, distinct symbol families, the pattern's own symbols when clean (Pac-Man 10 of 10). **⤢ Stitch mode** on the working-mode engine, the chart drawn under the HUD (100 % of the screen, free rectangle ≈ 75 % at 375 × 812; xs-app had measured 73 % before `surfaceUnderHud`). xs-audit drove the screens on real charts and fixed 16 of 21 defects it found, among them a tap-button count the stitched picture painted over, Stitch mode's main button 70 px off a 375 px screen, "9 of 9 colours" above "All 10 colours match", and chart symbol runs shown as colour names; its verdicts: 15 proposals meet the bar, 9 work but rough, tiles wrong (engine side, now said), symbol-font charts and PDF backstitch not built / not seen. **`js/xstitch-render.js` (`window.XSRender`)**: stitched-fabric WebGL in the tap button (aida / evenweave / linen, two-leg crosses with sheen, backstitch, knots, beads; 250,000 stitches 0.35–0.46 ms a frame on the desktop GPU, 3.27 MB of textures, cold first compile ~2 s off the main thread, Canvas 2D fallback), the "Watch it grow" time-lapse and the framed picture. Parking with "next block in your direction", page outlines and Mark page done, islands, Row by row by page or 10 wide, Find my place, "What are you making?" (diamond painting, needlepoint, filet, fuse beads). **`js/xstitch-keyread.js` (`window.XSKeyRead`)**: a key read from a picture, digits solved as a cipher against the DMC table: the owner's potatoes key 6 of 6 exact, key crops 78 of 90 DMC rows exact with **0 wrong codes**; whole pages are weak (pass a crop). `js/xstitch-read.js` 2.0.0: a page segmenter (Satsuma "Stay home" 88 × 103 → 70 × 97, the true size; a key picture is refused as `looks-like-a-key`), size evidence ("doubtful" with reasons), no fixed 60-colour cap, `readTiles` for charts split over picture pages (synthetic only), key rows with no printed count claim a class by colour; the acceptance screenshot still reads 144 × 85, 5,721 of 5,721. ⋯ extras in `js/app-xstitch-extras.js` (`window.XStitchExtras`): stitching time and goals, fabric / hoop / frame calculator, floss stash and kit list, other brands (**DMC only**, said plainly: no open-licence conversion table exists, fixtures report), Watch it grow, framed picture, print what's left, join files.
  - **Sewing** (sew-core, sew-visual, sew-app, sew-extras, sew-audit). **⤢ Sewing mode** (the step full screen with its set-up chips, size numbers, note and figure; tap = Step done, pedal = done and on). **`js/sew-figures.js` (`window.SewFigures`)**: the step's own drawing beside it when the link is sure, else the page with the step outlined (sundress 5 of 15 cards clean, Harmony 14 of 22, Samford 2 of 15 by rule; no wrong crop seen in the samples checked), swatches (Harmony 16 of 18 clean, Joyous 13 / 13, Catwalk 20 / 20), the tape-up map; **`js/sew-quilt.js` (`window.SewQuilt`)**: Harmony's layout as 17 blocks that fill in with real prints, a picture fallback for Joyous, the cutting board to scale. **Size advisor** in `js/sewing.js`: the designer's rule quoted, a suggestion ("Size 42, with 44 at the hip"), **Use 42** never automatic, every per-size number resolved once (bathers M: 4 elastic lengths + 2 fabrics, 0 unresolved); the bathers' transposed dual-unit chart read in all 78 cells. **What was missed** (`Sewing.importCheck`: missing steps, untaken sentences, picture pages; "off" demotes Import), units in their step on the big button, step edits and notes, milestones, kind and name (bags get no size row), pattern sheets (sundress 10 of 10 pieces, tape-up 5 × 6), interfacing by product (Mabel 5 Shape-flex + 5 Peltex rows), strips apart from pieces (Harmony 183 cuts + 11 strips; Fabric E's strips come up short, said so), quilt calculators checked against the patterns' printed numbers (Joyous binding 310" exact; Moda Charm Monday and Courtyard binding agree). ⋯ extras in `js/app-sewing-extras.js` (`window.SewingExtras`): cutting board, quilt top, quilt calculators, fabric and shopping list across projects (now the only fabric sheet in ⋯), fabric colours, timer (no default time), glossary, fitting log with photos. sew-audit then drove real booklets, fixed or settled 19 of its 23 defects (an empty chart table on first open, Sewing mode clamping every step to 3 lines, seam allowances in the wrong unit first, the Step-done link below the fold on unit steps, Charm Monday renamed "Binding 5/8 yard") and found the `sizeRule` page-one-early bug that made 42 into 44 (fixed by sew-core). Its verdicts: the size advisor, Sewing mode, strips, calculators, set-up chips, timer, glossary, fitting log and milestones meet the bar; figures, pattern sheets, the cutting board, quilt top, swatches, fabric and "what was missed" work but rough; kinds and names are partly wrong in the engine.
  - **Engines** (pdftext, fixtures). `js/pdftext.js`: `handle.layout(n)` (lines with boxes and fonts, pictures, drawing regions, captions joined to figures), `glyphs` / `chart` / `renderGlyph` for symbol-font charts, optional-content layers (`layers()`, render one size), `renderRegion` (works on a hidden page through the print intent), `pageKinds()`, and `setPageText(n, items)` for OCR lines (`extract().ocrPages`); `extract()` text is byte-identical on all 106 earlier fixtures. 76 new fixtures (23 cross-stitch, 20 sewing, 32 knitting, 1 crochet) logged in `tmp-pdf/SOURCES.md`; what could not be found free (a FlossCross PDF + OXS pair, a real knitting-font chart, DROPS, two-at-a-time socks, an open floss conversion table) is in `docs/wave-k/fixtures.md`.
  - **Opt-in text reader, measured** (`docs/wave-k/ocr.md`): 5,150,817 bytes per device once (≈ 3.1 MB served gzip); cropped keys 37 of 38 DMC codes right across five keys, every confident wrong caught by the DMC list; the 1918 Nicoll scan at 1.8 % character error; size tables and whole chart pages produce confident junk and are never offered. Phone speed not measured (estimate 5–10 s a page).
- **Wave J — read a chart from a picture (2026-11-11)** — a cross-stitcher drops, picks or pastes a **picture of a chart** (a screenshot, an image file, or a PDF whose chart is a picture) and gets a real chart plus written row-by-row instructions, all on the device: no inference, no network, no per-user cost. Contract and reports: `docs/wave-j/` (`BRIEF.md`, `CONTRACT.md`, `reader.md`, `key.md`, `app.md`). The owner's acceptance case (two phone screenshots of a "Po Ta Toes" PDF, in `tmp-pdf/xs-potatoes-*`, the real PDF is still owed) reads 144 × 85 from a ~6 px per stitch WebP screenshot with 5,721 of 5,721 stitches, four colours exact and two off by one.
  - **Reader** (`js/xstitch-read.js`, `window.XSRead` 1.0.0, worker built from `String(fn)` like the photo converter, so the same minification caveat applies): `detect` (chart rectangle, sub-pixel grid, size, style) and `read` (per-square colour, clustering, one-to-one matching of colour classes to key rows weighted on the key's printed stitch counts, per-square confidence, a `Check`). Colour styles read exactly from 6 px clean / 8 px degraded; 21 KG-Chart pages agree with the vector reader 99.93–100%. Black-and-white symbol charts are exact only from about 13 px per stitch. Failure is a value with a plain message, never a throw.
  - **Key and instructions** (`js/xstitch.js`): the "Floss list for crosses" key layout (N / Symbol / Number / Name / Stitches, with `totalStitches`), DMC 1–35 (approximate hexes from memory of conversion charts: check against a shade card; DMC 04 looks light), one shared `designSize`, `checkCounts` (the `Check` shape in the contract §3), and `writtenRows` / `rowText` / `rowDone` / `cellsOfRow`. Row progress has no state of its own; it reads the progress bitmap. `normalize` keeps `source.kind: 'picture'`, `source.check`, `source.picture` and `current.rowOpts`.
  - **App** (`js/app-xstitch.js`, `css/xstitch.css`): the import surfaces accept images and a clipboard paste; an unsure detection asks "chart or photo?" rather than routing silently; a PDF whose chart is a picture offers "read the chart from the page pictures"; the **Read a chart picture** review (picture with the grid over it, what was read, the read-versus-key count table and verdict, unsure squares, size / grid / crop / fabric adjustments, assign unmatched classes) and **Use this chart** as one undo step; the project's "Read from a picture…" band reopens the check; the source picture lives in BlobStore under `p:<id>:readsrc:*` and travels in a `.thready` backup (verified by a restore into an empty profile). **Row by row**: run chips, the current row, Row done (marks the row's stitches, second tap unmarks), top / bottom, back and forth, one colour at a time, copy as text, tap a row to move the chart crosshair. `window.XStitchApp.__test` is a test-only hook.
  - **Left**: finding the chart on a busy page (a Satsuma colour sheet reads 90 × 81 for a 70 × 97 chart because the key panel is inside the box, and with no printed counts the screen can only say "unchecked"; a Tiny Modernist page needs a manual crop); perspective photos of paper; charts split across several pages as pictures; backstitch and fractionals; symbol charts under 13 px; a "keep both" import of a picture-read project is untested; `rowOpts` stores `one` (a switch) rather than a palette index; the New project drop zone label lists file extensions (a craft label option in `js/app.js` would fix it).
- **Crochet** (the original app): row/round + stitch counters, parts with make-counts, editable templates (**templates carry pattern text** per part since v19), checklists, pattern paste and in-app PDF import (pdf.js, on-device; **drop the PDF straight into the New project sheet**: sections + checklist picker inline, synthetic "From this PDF" template card, "Also save as a template" toggle; `importPicker` in app.js is shared with the menu → Import pattern sheet) through parser v2.4 (computed counts, multi-size, sections, notes, repeats; header forms `Name – colour:`, `Name in colour:`, `(4x)`, `Rnd 7+8:`, stranded wrapped counts, title-above-header, `Name: (Make 2)`, slash names, duplicate headers, glossary guard, **assembly / finishing pages and in-round placement sentences routed into each part's placement notes** (`section.placement`, `Patterns.placement`); `PdfText` repairs letter-spaced PDFs per page and drops rotated / floating photo captions geometrically), six themes, celebrations, guided tours + FAQ, export/import, proprietary LICENSE. **Live 3D diagram** in the stitch button (raw WebGL, `js/diagram.js` v1.5.0 + the pure `js/diagram-geo.js` v1.4.0): count on release inside 12 px, swipe on the button spins the piece and never counts, drag follows the finger in button and viewer, yarn material + contact shadow. Not yet checked on real touch hardware or a mid-phone GPU.
- **3D wave B (2026-09-24)** — the piece is now legible and honest. **Geometry** moved into `js/diagram-geo.js` (`classify`/`layout`/`fit`, real crochet physics instead of `SH = 1.5` and `asin(R/Rmax)`, polygon / stadium / ripple cross-sections, the per-round bulge gone). **Model v2** from `Store.diagramModel`: per-stitch `h`/`w`, `inc`/`dec` sites, a round window anchored to the round being worked, `shape`, and `deviation`. **Renderer**: ghost alpha multiplied once (0.070 → 0.20 effective, and the ghost colour is picked by WCAG contrast against `--primary`, so future rounds are visible in all six themes), filmic tone mapping + the real sRGB curve + a dither before the encode, a procedural inter-round crease and stitch-V in the fragment shader (fading out below ~2 device px per stitch) so rounds read without the pinecone look, a glow ring on the working round, surplus stitches in `palette.alert`, a deeper seam on a colour-change round, `setSafeInsets`, real `frameMs` (rAF delta) beside the old `submitMs`, an `onStatus` callback and a module-wide cap on live GL contexts. **App**: the caption and the number are pinned to the top of the stitch button so the piece has its own region, per-part **Worked in: Auto / Rounds / Rows** (`Part.workMode`, `Store.partWorkMode`), a one-line deviation hint under the counter, the shape class + Rounds/Rows override in the 3D viewer, and the viewer closes the button's GL context while it is open (ten open/close cycles leave one live context and never a blank canvas).
- **3D waves C–D (2026-09-25)** — the piece now reads as the *thing in the photo*. Both waves started from a review of the gallery against the fixture PDFs: `docs/brainstorm/3d/06-review-amigurumi.md` (stuffed pieces) and `07-review-motifs-garments.md` (motifs, garments, rows-mode sheets). **Geometry** (`js/diagram-geo.js` v1.3.0): the open-rim rule split into three forms so a hat and a turtle shell are not pressed into discs; the ruffle gate now measures against the slack the rise actually spends, which was turning every ordinary amigurumi shaping round into a frill; a magic-ring spiral is lofted on the sphere law instead of coming out a cone; a stuffed segment gets a profile fillet, a cosmetic wall bow and a lid dome so it is a ball and not a tin drum; a text corner prior (`shape.corners`) plus the k-gon flat rate and the granny flat rule make granny squares, hexagons and motifs lie flat; one closure threshold; an orientation flip; two honest fit purposes so a finished rectangle is seen as a rectangle instead of overflowing the frame 8×; misread rows bridged instead of tearing the fabric; row height from the tallest stitch; widths summed over **every** record so a mesh row is not halved. **Parser** (`js/patterns.js`): `expand` v2 records (`{t,c,h,w}`, `inc+`, `inc`/`dec` index arrays, `width`, per-anchor width shares and `LOOP_CHAIN_W`), motif anchors read off the round below, repeat back-references re-read at the row that points at them, `startHint` / `workMode` / `stuffingHint` / `dialectHints` / `gauge`, and gauge-to-rows so "work until it measures 59″" becomes a row count. **Store**: the whole `Model.shape` record (`corners` + `cornersSource`, `upsideDown` + `upsideDownSource`, `dialect`, `stuffed`), `Round.outlier` / `truncated`, `partShape` / `partDialect`, and `importPatternSections` reporting `modeFlipped` / `dialectSet`. **App/renderer**: the fit purpose passed per host, bump amplitude relative to the ring, no band lips, no glow on a finished piece, a bright over-count wedge, a stable viewer summary with the Egg/Sphere/Dome/Capsule/motif naming, Auto/Top-down/Bottom-up chips beside Auto/Rounds/Rows, and the finished-piece viewer crash fixed. `Part.dialect` exists and is honoured (its UI came in wave E).
- **Wave E — accuracy (2026-10-01)** — what the app shows now matches what the PDF says. Every fixture was read page by page (text, photos, keys) as ground truth and compared part by part and round by round with the app; each area's discrepancy table, rules and residuals are in `docs/wave-e/<area>.md` (`crochet-audit`, `3d-geometry`, `3d-renderer`, `app-shell`, `xstitch-audit`, `sewing-audit`; `BRIEF.md` is the shared brief). **Parser** (`js/patterns.js`): a paired part with no make-count that the assembly attaches in the plural ("Sew arms to body") is made twice (`makeCountInferred`); "Rnds 1-5: Work same as First Square" and "the same as the first (Rounds 1-5 above)" copy the rounds; a placing sentence goes to the moving part **and** the host it names, and an unaddressed face detail goes to the Head; the yarn key and a piece's own tension line are carried onto the parts that need them, so Persian Tiles and the hood are coloured and the mitts use their own gauge; a repeat counts the written row ("Rep 3rd Rnd 3 times" = 4 in all) and a designer's "approx. 44 rows" sets the row count; a capitals heading names its sub-blocks ("Sleeves: Ribbing", made twice); an unjoined `R1: … turn` is a row; a granny round closed with only the slip stitch gets its fourth side; stitch records carry `post` / `lp`; a printed total its own plain arithmetic contradicts (Baphomet R29, Cato Feet R3) is kept as printed and flagged (`deviation`); plus the garment-leaflet row and total rules that bring Caron, Patons, Lion Brand, Cabaret and King Cole (all 175 rows) into line. **Geometry** (`js/diagram-geo.js` 1.4.0): fan-and-fill, so Persian Tiles round 4 steps out of round 3 instead of standing up as a wall; lace loops arch; increase sites are placed by width; terrace smoothing takes the wedding cake out of plateau bodies (cato Head 43° → 30.5°) without moving any measured number; open rims are judged by fabric width as well as count; a piece that turns back in with the text silent is stuffed; chains reach the model at height 0; the store flags a stray closing round. **Renderer** (`js/diagram.js`): stitch relief is geometry again. An sc is a V with its top-loop bar, tall stitches get a post and one wrap per yarn-over, front and back posts stand out or sink, BLO leaves a ridge, bobbles and puffs are welts, and a chain space in a tall round is an open hole. All of it is built on four detail tiers chosen by on-screen stitch size, with a vertex budget per purpose. Slices follow ring positions, small rings get a relief floor, the sheen is matte with a ply, and the over-count wedge never paints a finished piece. **App/store**: **Terms: Auto / UK / US** in the part editor and the viewer; templates keep placement notes, workMode, orientation and dialect, and projects made from them get `targetRows`; targets and the pattern line continue past the written rows from the repeat sentence (hood rounds 4–6, the throw's rows 3+); viewer header "Rnd 20 · done"; the last stitch group's real size; home card "Body · Rnd 6 of 20 · 33/36 sts"; backup preview counted per list; "Pattern says 36 · instructions add up to 24" under the counter and in the viewer; the counter fits at 375×640; a `showModal` fallback; focus kept across rerenders; one announcement policy; tour a11y; **Free up space** for cross-stitch; a craft-aware New project drop zone that hands the file to the craft's own importer. **Cross-stitch** (`js/xstitch.js`): footer-glued and wrapped codes (Cosmo 844 is no longer DMC 844), DMC 666 and DMC 1–35 inside a DMC column, `14-ct 2.5" x 3.5"` sizes, KG-Chart's doubled printed size read as over two on linen/evenweave and corrected with a warning on aida, `N HPI` as over two, knot and backstitch strands, newspaper-column keys put back in column order, side-by-side legends, E-codes; the four Pokémon keys are asserted row by row; the photo crop is keyboard-operable and sits on the photo. **Sewing** (`js/sewing.js`): the header follows the pattern's own numbering ("Step 4 of 6", "card 2 of 3"); long steps carry on to "(continued)" cards instead of being cut at 800 characters; optional extras never count; an import with no cutting list removes the template's placeholder pieces; a fabric row without a width reads "any width"; column-printed quilt tables are zipped back; the bathers, Mabel and FreeSpirit cutting lists match the PDF row for row; pattern names come from the text; the SA chip is spelled out.
  - **PDF extractor** (`js/pdftext.js`, report `docs/wave-e/pdftext-audit.md`, 46 faults: 35 fixed, 11 partly): all 85 text-bearing fixtures compared with their page images. Whole-number + fraction and superscript runs kept together ("27 1/2", "4 1/8 yards", "3rd ch"); a double-printed (faux-bold) heading keeps exactly one copy; full-width blocks above or below columns are read whole and in place, a table that closes a region is read row by row, and newspaper-column colour keys are never zipped across; wrapped prose, shade labels and side headings are no longer dropped as captions; line-end hyphens join except beside a stitch abbreviation; a stray "©" no longer deletes an instruction line; folios outside the margin band, repeated footers, the diagonal APL watermark and 1 pt hidden text are dropped. New: an additive `ocrNoise` score on the result, `PdfText.open(file, {signal})`, and `handle.extract(opts)` (the full `extract()` result, running-head pass included, from an already-open document). Its own suite is `test/pdftext.test.html`; `test/pdftext.dump.html` is a dev tool that shows extracted text beside the raw pdf.js rows.
- **Wave I — working mode (2026-10-26)** — two owner requests from a phone screenshot plus a bug seen in it (`docs/wave-i/focus-mode.md`, `docs/wave-i/group-readout.md`). The pattern strip under the row counter is ~1.2× larger (row tag 13.5 px bold, instruction 18 px, two lines at most) with the counter rebalanced to 0 px overflow at 375×812 and 375×640 on crochet and knitting (one knitting row with a marker warning is 15 px over at 640). **⤢ Work in 3D** turns the viewer into a full-screen working mode: the counter's own stitch button stretched over the whole screen with the 3D piece in it (same tap tolerance, swipe, follow, wedge, flash, announcements, celebrations), big rounds-done and stitch numbers, the pattern line and hints copied from the strip, a next-row preview, big −1 / Undo / row − / row + buttons, an Options panel with the chips plus Keep awake / Pattern / Yarn colours / Whole piece, the RS/WS chip, short rows and marker strip for knitting, keyboard (Space/Enter stitch, arrows row, Escape), a landscape layout, and the mode remembered per project in `settings.focusProjects` (outside undo). **Group readout** had no repeat model at all (every row was cut into the project's 10-stitch group size, so "(2sc, inc) x6" only looked right by accident): `Patterns.repeatGroups(lines, row, prevCount)` returns a row's real repeat groups in stitches made (all the "x6" / "repeat around" / "* … * around" / "rep from * to end" forms, through the shared engine so `Knits.repeatGroups` exists), `Store.rowGroups` / `groupAt` / `groupReadout(part, stitch, groupSize, target, approx)` use them only when they add up exactly to the stitch target ("Group 1 of 6 · stitch 0 of 4" on the bee's "Inc, 2sc, repeat around"; "Before group 1 …" / "After group 5 …" outside the repeats; the old 10-stitch text otherwise), and `tapStitch` buzzes at the end of each repeat on repeat rows.
- **Wave H — knitting (2026-10-22)** — the app now counts knitting as carefully as crochet. Knitting is not a `#screen-craft` module: it is a **counter craft**, the crochet counter (`#screen-project`) with its own pattern reader and a few knitting-only widgets, so parts, make-counts, repeats, targets, alerts, placing notes, size-once, size groups, the colour strip, templates, history and the 3D button all work for it unchanged, and nothing on the crochet path moved. The binding names are in `docs/wave-h/CONTRACT.md` (`BRIEF.md` is the shared brief); each area's report, pane checks and residuals are in `docs/wave-h/<area>.md` (`shell`, `knits-parser`, `knit-counter`, `knit-3d`, `knit-chart`, `knit-research`), and the fixtures' ground truth is `docs/research/knitting.md`. The 3D work still has not run on touch hardware or a phone GPU.
  - **Craft registration, parser slot, templates, import, settings** (`docs/wave-h/shell.md`). 🧣 Knitting is in the New project craft picker, on the home card badge and in Settings → Crafts. `js/app-knitting.js` (`window.AppKnitting`) registers it with `App.registerCraft({ usesCounter: true, parser: 'Knits', parserExtras, settingsFields, menuItems, tourId, faq })`. **One parser per craft**: `Store.registerCraftParser(craftId, api, extras)`, `Store.parserFor(x)` and `Store.craftOf(x)` route every store reader that used to call `window.Patterns` (lines, targets, the row index, colours, work mode, dialect, shape, `diagramModel`, `importPatternSections`, `suggestChecklist`, `countReport` …) by craft, and the line cache is keyed on the craft and the parser. A part with no craft of its own is read, indexed and expanded with its project's parser (`bindPartProject`). A registered parser that failed to load gives a plain counter and one line under the part tabs (`#craft-notice`: "the knitting pattern reader did not load…"), never crochet's reading of knitting text. **Six built-in templates** (Single piece, Sweater with Back / Front / Sleeves ×2, Socks ×2, Hat, Shawl, Blanket), each with a checklist and short pattern text whose every count was worked by hand; a heel turn prints no count, so none is invented. **Import**: the New project drop zone and ⋯ → Import pattern read a knitting PDF with the knitting parser (switching the craft after a PDF was read re-reads it, and "Also save as a template" saves under the chosen craft); the front matter's gauge and needle lines go to `Project.gauge` as printed (the largest needle when the gauge line says "with larger needles", the smallest for "smaller"), never into a part and never as a setup row, and a gauge that already has numbers is never overwritten. **Settings → 🧣 Knitting**: Measure in Centimetres / Inches, Needle sizes mm / US / UK (`settings.crafts.knitting = { unit, needleSystem }`; `AppKnitting.settings()`, `AppKnitting.needleLabel(mm, system)`). Three knitting FAQ entries and a "Knitting with the counter" tour (⋯ → Show me around on a knitting project).
  - **`Knits` on the shared engine, and the `Line` additions** (`docs/wave-h/knits-parser.md`). `js/patterns.js` is now a craft-profile engine: `Patterns.createParser(profile)` builds the whole reader over a profile (`window.Patterns = createParser(CROCHET)`, version `2.8/crochet`), and `js/knits.js` instantiates it with the knitting profile (`window.Knits`, version `2.8/knitting-1`). `Knits` has every `Patterns` name with the same arity, plus `readInstruction`, `until` and `profile`; both gained `glossary(text)` and `craft`. Crochet did not move: a differential page compared the old and new `patterns.js` on all 67 fixture PDFs and txt files (parse at two sizes, sections, sizes, gauge, colours, `expand` row by row) with **0 mismatches**. Every knitting row line can carry `side` (only from a printed tag, or by parity strictly between two tags that agree), `delta` ("8 sts inc"), `until` (a length or row count, with `endOn`), `markers` (`BOR` at 0), `shortRow`, `chart`, `cable`, `rowList` ("Rows 2, 4, 6 and 8 (WS)"), per-row `counts` on a repeat line, `workedIn` per row (a flat heel inside a sock knitted in the round) and `sizeSkip`; `expand` returns knitting records (`k p yo k2tog ssk k3tog cdd m1 kfb sl cable co bo`; rows 0.75 of a stitch width tall, garter 0.5, rib 0.8 wide, a crossed cable stitch 0.85). The twelve hard lines of `docs/brainstorm/11-knitting-next-crafts.md` §1.3 are the acceptance list. An ebook imports one size-group per pattern from its contents page (the sock book 8, the lace book 10), parts carry their pattern's size line and the count they start from (Turn Heel after Heel Flap), and the five printed pattern errors are kept as printed (Bernat's XL divide carries `deviation`).
  - **Counter widgets** (`docs/wave-h/knit-counter.md`; knitting only, a crochet project shows none of them). An **RS / WS chip** beside ROW: the line's stated tag, else parity from the last stated tag; a dashed "RS?" before any; a tap flips it and sticks until the pattern next states a side; announced with the row ("Row 5 done. Next: wrong side"). A **short-row strip** ("↩ Short row 3 of 8") that does not move the row number; a numbered heel turn lands on the row after it. A **marker strip** ("7 → m2 · 3 | 12 | 30 | 12 | 3", "Slip marker m2", rename, hold or Delete to remove with Undo, "+ marker"), which says "Markers set on a 60-st row · this row makes 62" rather than show counts it cannot vouch for. **Two at a time** ("Sock 1 | +2": one + advances both, one Undo, "⇄ Sock 2 · Rnd 4"; "Knit both at once" in the part editor splits a part made twice). A **cable ring** ("cable in 3"). A **length chip** on a work-even-until line ("📏 32 cm ≈ 118 rows, not 110 · ≈ row 126"), never a target. A **chart chip** ("▦ Chart A · row 7 of 16") that opens the chart's page image cropped to the chart, with the row written out when the chart was read. A **🧣 Knitting card** in the part editor (the pattern's gauge against your swatch, "Rows: 7% tight"), and **⋯ → 📖 Glossary** ("In this pattern" first). New state: `Project.gauge`, `Part.side / markers / markerTotal / linked / shortRows`, `craftData.charts / chartPages`; templates and backups carry them. One shared fix: the store's row index honours `Line.rowList`, so "Rows 2, 4, 6 and 8" no longer swallows rows 3, 5 and 7.
  - **3D knit fabric and garment shapes** (`docs/wave-h/knit-3d.md`; `js/diagram.js` 1.6.0, `js/diagram-geo.js` 1.5.0). A knitting model (`Model.craft: 'knitting'`) draws knit V columns with no crochet top bar, purl bumps, a WS row as it looks from the RS (so garter alternates ridges), rib columns standing proud and pulled in, open eyelets, k2tog leaning right and ssk left, cables twisting over five rows (C6F left, C6B right), a cast-on cord and a bind-off chain, at 0.75 of a stitch per row (garter 0.5). Shapes: a top-down sock is an **L** (the heel run becomes a bend about the held instep, the gusset does not frill, the grafted toe closes), a toe-up sock stands cuff on top, a top-down raglan yoke widens into a body tube with the sleeve tops falling away, a brim-up hat is crown up, centre-out and edge-up triangle shawls are triangles, flat short rows wedge one side, lace stays a flat sheet with holes. Crochet's reference set is byte-for-byte green.
  - **Chart reader** (`docs/wave-h/knit-chart.md`; `js/knit-chart.js`, `window.KnitChart`). The contract assumed charts set in a symbol font; every fixture chart is a vector drawing, so the reader works from the page's operator list: the grid lattice, each cell's ink as a small descriptor, the page's own key drawn with the same paths, nearest-key matching that never guesses a plain knit (an unmatched cell is `?n` and its row writes nothing), clip paths and white overpaint honoured. A glyph-font reader is the fallback; a raster chart comes back as `image: true` with no cells. `rowText` writes a row in knitting order (RS right to left, WS left to right, in the round right to left) with repeat boxes folded into "*…; rep from *". Read cell by cell: lace p7, p9, p15, p27 and socks p6, p7 (printed sideways, key borrowed from p6), p16 (the 34×44 cable chart), p23 Chart A and p34 Instep; partly (1–4 unknown cells): socks p23 Chart B, the three argyles, p34 Leg. After a knitting import the counter scans the PDF once in the background (`knitAttachCharts` → `KnitChart.scan`, at most 12 chart pages, images to BlobStore as `p:<id>:chartpage:<n>`); the import never waits for it.
  - **Ground truth** (`docs/research/knitting.md`, `docs/wave-h/knit-research.md`). All seven knitting fixtures read page by page: per pattern the construction, sizes, gauge and needles as printed, every section's rows and stitch counts (each re-derived from the instructions), markers with positions, short rows, charts, and a table of verbatim hard lines with IDs (B1…, S1…, T1…, …) that `test/knits.fixtures.html` asserts by name. Sandnes 0216 is a lookbook with no instructions (a negative test), APL Nicoll is scan-only after p2, and five printed pattern errors are flagged "keep as printed".
  - **Integration pass (`docs/wave-h/knit-qa.md`, 38 defects: 21 fixed in the app/store, 15 forwarded to the parser and fixed there).** A knitting part never gets a row target the count cannot support; a pattern book (the sock and lace ebooks) imports ONE pattern by default with that pattern's own sizes, gauge and charts ("pattern", not "size", in the tabs); two sections with the same name become "Foot" / "Foot 2" instead of overwriting; the import preview shows the gauge it will write; "for a further 2 in" counts from where the stretch began; the Socks template draws the sock L; `partLines` passes the size names and keys its cache on the parser version; an unnamed knitting section takes its garment noun else "Part N"; the Glossary shows for every knitting project; "off the needles" / "Raglan yoke" / "Sock" wording. Verified at 375×812 and 375×640 on every fixture and template; `.thready` round trip brings back charts and page images.
  - **Parser polish (`docs/wave-h/knit-parser-polish.md`).** 19 of the 23 KNOWN fixture lines closed (paragraph reflow for mid-paragraph instructions, 6 sizes over 2 numbers, `until` spans continuing the row numbering, "once more" / starred sizes / "as before" / "a total of N", stitch guides and designer names never parts, per-pattern gauge carried into each book pattern); 4 stay KNOWN (Bernat neck/yoke names, T7, T9, R5). A bare FINISHING / MAKING UP / ASSEMBLY / EDGING heading now ends the current part in BOTH crafts (crochet: bernat-lace Sleeves back to 5 rows with the edgings as their own parts; patons-mesh unchanged in counts). **Tunisian crochet** is a vocabulary pack on the crochet profile (`Patterns.version` `'2.8/crochet+tunisian-1'`, `Knits`-style `isTunisian` / `tunisian` helpers): tss/tks/tps/tfs/tdc/tes, a forward + return pass = one row, foundation row, bind-off; the 3D renderer still draws Tunisian records with crochet relief (3D owner item).
  - **Extractor (`docs/wave-h/pdftext-knit.md`).** Columns are chosen per band of rows, not per page (socks p15/p20 and lace p31 read correctly, OCR two-column scans read column by column, Stylecraft spreads page by page); clipped or painted-over text layers are dropped (socks p4/p6/p9); an advert inside a row is moved after the page text (socks p5); "N otes"/"L eg" whole words; chart labels no longer dropped as folios; the dump tool gained `&hidden=1`. The Sandnes "5½" cannot be read: the ½ is vector shapes with no character behind it.
  - **Batch 2 fixtures (2026-10-22/23, `tmp-pdf/SOURCES.md`).** Nine more knitting fixtures with the owner's download approval: four Patons cabled pullovers (mock neck, boyfriend, boxy, cabled yoke — written rows plus vector charts, per-pattern cable glossaries), the Sandnes free top-down raglan (children's and women's halves in one PDF, German short rows at the back neck) and four Project Gutenberg knitting books as plain text (19th-century phrasing). Tin Can Knits' Flax only links through Ravelry and was not taken. Ground truth `docs/research/knitting.md` §9–§17 (`docs/wave-h/knit-research-2.md`, ten printed designer errors catalogued). Parser (`docs/wave-h/knits-parser-3.md`): panel references ("Work 1st row of Panel Pat C") expand to the panel row's stitches with the cable `name` on each record, Sandnes short rows are their own rows (`live` = stitches worked, `onNeedle` = the needle total), prose rounds get honest computed counts or null, a period vocabulary pack (narrow, widen, seam, slip and bind, numbers in words), "Rep … 0 times more" no longer swallows the rows after it, "As 1st row" inside a renumbered block points at that block's row. 3D (`docs/wave-h/knit-3d-2.md`): cable columns with twists at the panel cadence and the fabric pulled in to 0.85 under them, 22 crossing types shaped by the pattern's own glossary, a cabled round yoke that divides and a top yoke flipped by its pick-up, the Sandnes back neck raised by a short-row wedge rather than bent like a heel, `live: 0` treated as unknown (carry the previous part's last count, else `countless`), `test/diagram.knit-synth.js` builds synthetic reference models from the research counts. Counter (`docs/wave-h/knit-qa.md` defects 39–60): the cable ring reads crossings from the panel definitions, the chart chip reads "Panel Pat C · row 2 of 12", groups holding the same parts import as size groups (both Sandnes halves), the import keeps the pattern's abbreviation block (`craftData.glossary`) so the 3D and the glossary use the pattern's own cable definitions, "count unknown" instead of 0. Extractor (`docs/wave-h/pdftext-knit-2.md`): a row-labelled line is never furniture, a column running past a blank keeps its order, capitals restored from glyph names when a font's text map lowercases them (fixed three older fixtures too), a landscape page may have five columns, gutters measured on the ink.
- **Wave G — size groups (2026-10-22)** — the owner's bee booklet (three complete bees, Keyring / Medium / Big, each with its own Body and Wings) imported as the last size only, because `importPatternSections` matched each new section to an existing part by name. Now the parser tags sections with `group: {name, index}` when part headers repeat under size headings (a running head whose suffix varies, a size word or "version N" heading, an explicit "SMALL BEE" block; King Cole's Small / Medium / Large pumpkins are groups too), and a section only matches a part of the same group. `Part.group`, `Project.groups` / `activeGroup`, `Template.groups` are additive. The project screen shows a size tab strip above the part chips (keyboard, `aria-selected`), the counter header reads "Medium · Body", the home card shows the active size and "3 sizes", each size's ⋯ offers "Make this size a template" and "Remove this size" (confirm, Undo toast), and finishing one size's last part offers Finish the project / Go on to the next size. The import preview shows the same tabs with an "Import this size" tick each. Also from that file: the EYES placement paragraph becomes the Body's placing note, a colon-less "Leg (make 2)" after a counted round starts a part, "6..Inc" / "8-11..sc" labels parse, a part that switches from rounds to rows mid-way carries `line.workedIn: 'rows'` and the counter shows "↻ Turn · rows from here" in the colour-change strip. Report: `docs/wave-g/size-groups.md`. Left: 3D still draws a mixed rounds-then-rows wing as a round piece; no rename / move-part-between-sizes; projects imported before this wave are not migrated (re-import adds the sizes).
- **Wave F — enhancements (2026-10-03)** — most of wave 2 of `docs/brainstorm/README.md`, plus the owner's own request that the 3D piece turn with each tap. Each area's contract, what was checked in the pane and what is left are in `docs/wave-f/<area>.md` (`3d-follow`, `crochet-core`, `xstitch`, `sewing`, `shell`; `BRIEF.md` is the shared brief).
  - **3D follow mode** (`docs/wave-f/3d-follow.md`). Each stitch tap turns the piece by 360°/count of the round being worked (10° on 36), so the stitch just made faces you; 36 taps on 36 are exactly one turn and the next round carries on from the seam. The angle is absolute (2π·index/count, walked through the round's real slice widths), so Undo, un-tapping a row and a jump from the pattern sheet all re-aim instead of drifting. The turn eases over 150 ms (up to 420 for a long swing) and snaps under reduced motion. A swipe still spins freely; the next tap blends back the short way. Between taps nothing moves and nothing is drawn. A rows-mode sheet wider than the frame slides to keep the working stitch centred. A finished piece turns slowly as a trophy. A working round with no pattern count and no counter target is marked `countless` and does not turn (the store now sizes a count-less round from the counter's target when there is one). **On by default**: ⚙️ Settings → **"3D follows your stitches"**, and a ↻ button in the ⤢ viewer's header ("Turns with each stitch"); the setting is `settings.crafts.crochet.diagramFollow` (absent means on). Renderer API in `js/diagram.js` **1.5.0**: `mount({follow})`, `setFollow` / `getFollow`, `getStats().follow`, the pure `Diagram.follow` maths. A tap rebuilds no band (0.14 ms per tap on a 2,394-stitch piece).
  - **Crochet core** (`docs/wave-f/crochet-core.md`). **Size once**: a multi-size PDF shows a "Your size" chip row with the leaflet's own size names, and Save / Create parts asks for a pick first; the size lives on the project (`Project.size`), every part follows it (the part editor can set "Only this part"), the counter label reads "ROW · L", and the chosen size is marked in every size list in the pattern line, setup line and pattern sheet, with other sizes' blocks dimmed. A size list that is not one number per size (the Wheat Stitch panels' three lengths) gives no count rather than a guess. Templates saved from a multi-size import keep the size names and the picked size. **Colour changes reach the counter**: a swatch on the row tag, and on the row where the yarn changes a one-line strip ("Change to black at the end of this round"), announced with the row milestone; a change made in the last loops colours the next row (also in the 3D piece). **Confidence line**: "10 counts computed ≈ · 1 count disagrees with the pattern" under each section in the import preview, in the Parts list and the part editor ("made twice (from the assembly text)" shows `makeCountInferred` at last), and a "≈ why" / "≠ why" / "? why" badge on the stitch readout that opens the reason. **Tap the row number** to set the round count (undoable, the same jump as the pattern sheet). **"Until N rows" repeats**: `Part.repeat.mode` `'times' | 'untilRows'`, a repeat between written rows fills the hole for the target, and rows after an unresolved length ("until work measures 13"") show "≈ Row 25" and an estimated target "24 / ≈ 89".
  - **Cross-stitch** (`docs/wave-f/xstitch.md`). **Rulers** on both chart canvases (numbered from 1, step 10/20/50/100 by zoom, crosshair band), red centre marks, 10×10 majors visible down to ~5 px a block, and a **position readout** chip ("col 134 · row 57", "22 right · 88 up from centre"). **Remembered view**: zoom, middle stitch, tool and layer per project, across reloads and devices (Unmark is deliberately not remembered), written through `Store.updateCraftData(id, fn, {undo: false})` so a pan never fills the undo stack. **PDF pages kept** when the grid reader wins, each page recording the stitch range it prints; 📄 opens a full-screen **page viewer** on the page that printed the crosshair stitch, outlined (pinch / wheel / + − / arrow keys, ‹ ›, Mark page done; also from Pages thumbnails and the image-mode strip). **🎯 Next stitch of this colour**. **Block counting**: the big button marks the next stitch inside the crosshair's 10×10 block, then the nearest unfinished block ("block 15,25 · 4 left here · 3 / 12,711"), and −1 takes back the stitch it marked last; 10×10 with a colour isolated marks only that colour. Foxy's key is asserted exactly and the Pokémon key repair is now a fallback (`keyOrder`).
  - **Sewing** (`docs/wave-f/sewing.md`). **Split and merge** a step after import (✂ on every card; both halves keep the printed step number, so the list reads "1 · 1/2"; one Undo; a re-import keeps the sewist's split while the printed text is unchanged). **Cutting chips count pieces**: "0 of 4 cut" with −, a counter sheet above 6 pieces, hints for mirrored pairs and the fold, "Cut 1 pair of pockets" = 2 pieces, and the sheet, home card and table count pieces, not rows. **Optional group**: hack and variation pages outside the instructions (Samford's "PATTERN HACK") become extras in a collapsed "Optional — N extras, not counted" group. **Shopping list** with fabric (chosen size per bolt width), un-ticked notions and thread, Fabric / Notions / Thread toggles. **Cutting layout pages** found and offered as page chips. **Seam-allowance reminder** on a step that names an exception's part ("Seam allowance 6 mm (1/4") · neckline"). Samford's fabric grid is read cell by cell (sizes A–H / I–P groups) and step pages render first.
  - **Shell** (`docs/wave-f/shell.md`). **`.thready` backup**: one zip (`js/zip.js`, `window.Zip`) holding `backup.json` (exactly `Store.exportJSON()`), a manifest, a README and every BlobStore page image, so a backup finally carries chart and booklet pages. **One-project files**: ⋯ → 📦 Send this project / 📂 Open a project file / 📤 Back up everything. Settings → Backup shows **"Last backup: 3 days ago"** and **📥 Back up now** (plus 📤 Share backup where the browser can share a zip); the home nag's button and the quota banner make the same file. Import sniffs the bytes (`.thready` or the older `.json`), caps the file at 50 MB, previews page counts per project, gives a Keep-both copy its own page images, and Undo import takes the images back out and restores any it replaced. The drop zone's **Cancel** now reaches `PdfText.open` and a page render mid-page (`renderPage(n, {signal})`, `wrap.cancel()` / `wrap.signal()`), and the cross-stitch route runs the full `handle.extract` (running-head pass included). A boot-time **BlobStore sweep** deletes page images no project, undo entry or import snapshot references. `test/sw.test.html` now checks that every `<script src>` in `index.html` is precached.
- **Crafts shell** (`docs/CRAFTS.md`): `Project.craft` ('crochet' default; old saves migrate), opaque `Project.craftData`, `Store.registerCraft` / `App.registerCraft`, `#screen-craft`, craft picker in New project (only when a craft module registered), `Store.updateCraftData` (undoable; `{undo: false}` for view state since wave F), `Settings.crafts`, `js/blobstore.js` (IndexedDB for page images), `PdfText.open`, `Tour.register`, `ctx` helper bag incl. `pdfDropZone` and `wake`. Crochet code paths untouched; a crochet-only install is byte-identical.
- **Cross-stitch** (`js/xstitch.js`, `js/app-xstitch.js`, `css/xstitch.css`): OXS import/export with full cell data; PDF import = colour-key parser (KG-Chart, Spriter and DMC-library layouts, confidence banner, declared-colour sanity check, embroidery detection) + chart pages rendered to BlobStore (cap 40) + **grid reader beta** (`XStitch.extractGrid` reads per-stitch coloured rectangles from the page operator list; all 7 KG-Chart fixtures recover exactly in 0.4–8 s, Spriter/DMC fail fast); manual entry; chart viewer with tap / drag / 10×10 / whole-colour marking and a layer switch for backstitch / knots / fractionals; colour key with per-layer tallies; big tap button with a live chart preview that walks backstitch once a colour's crosses are done; floss (skein ranges, shopping list), fabric & size, pages, parking sheets; printable chart (inline-SVG tiles in mm, colour or B&W); oversize-chart guard (1 MB sheet, image-only downgrade keeps tallies); 6 FAQs + tour.
- **Photo → chart** (`js/xstitch-photo.js`): on-device Web Worker (linear-light resample → CIELAB → seeded k-means → nearest DMC by CIEDE2000 → confetti cleanup → symbols), ~90–160 ms for 200×250 / 24 colours on desktop, deterministic, cancellable, crop frame with aspect lock. No LLM, no network, no per-user cost.
- **Wave 1** (2026-09-18, branch `wave-1`, from `docs/brainstorm/README.md`): the data-safety bundle and the bug-hunt items are in. **Store** — a failed write is loud (`onStorageError`, `storageHealth`, `wouldExceedQuota`, one retry with the undo stack cleared), an unreadable key is quarantined as `<KEY>.corrupt.<ts>` and never written over, every write carries `revision`/`writerId` so a second tab is adopted or raises a conflict, `requestPersist` + a `touchDays`-based backup-due signal, tolerant backup versions with `MIGRATIONS` / `previewImport` / per-id choices / `undoImport`, `untapRow` is the inverse of `tapRow` across the piece boundary, terminal states are idempotent (`alreadyDone`), imported sections carry a content `importKey` and set `targetRows`, `allPartsDone` no longer shelves a toy with untouched parts, `finishProject(force)` + `blockingParts`, `makeCountImpact`, a monotonic timer. **Parser** — phantom rows from bare numbers, UK / post-stitch vocabulary + `dialectHints`, per-page `emptyPages`, `maxPages` + cancellable `signal`. **Shell** — persistent storage banners and the corrupt-state recovery screen, the multi-tab conflict bar, the home backup nag, the backup import preview with Undo import, the ⤢ moved out of the tap surface into a labelled "3D view" control (9.9–12.5:1 in all six themes, correct tab order), part chips clip with an ellipsis, a sheet closes when its project is deleted, "→ target 20" and a "Don't set targets" checkbox in the import picker, weak checklist suggestions offered unticked, the empty-pages line, the UK-terms chip, a big-file confirm with a 20-page cap and a Cancel button. Per-tap render on a 1,500-row pattern went from **1,162 ms on a completed row to 0.5 ms** by not mounting the live 3D canvas past 250 rows. (Superseded 2026-09-24: `Store.diagramModel` now builds a row → line index once, a 1,500-row build is under 60 ms, and `DIAGRAM_MAX_LIVE_ROWS` is 2,000 with the measured-time guard and `partIsHeavy` kept.)
- **Sewing** (`js/sewing.js`, `js/app-sewing.js`, `css/sewing.css`): booklet parser (steps incl. titled paragraphs, cutting list incl. quilting WOF/subcut, notions, seam allowance with exceptions, size charts with dual-unit cells, grouped fabric yardage per size, kind detection, reference blocks skipped); step counter with big Step-done button; steps / cutting (tap-to-cycle counts) / notions (copy shopping list) / size & alterations (shared "my measurements") / fabric (chosen-size card) / machine settings + presets / seam-allowance sheets; quilt unit counters; import review list with "Make steps from paragraphs" picker; opt-in page images with pinch-zoom viewer; cutting-table SVG illustration + step ring; Awake toggle; 6 FAQs + tour.

## Tests (wave K, measured 2026-11-13 ~06:30–06:40 UTC in the worktree: 38 pages, 11,783 passed, 2 failed)

Wave L's counts are not in this table: the coordinator records the final full run. New pages in wave L:
`test/crochet.journey.html`, `test/diagram-quality.test.html`, `test/counter.shots.html` (a shots page,
not a suite). The last counts each worker reported are in its report's "Suites" table and in
`docs/wave-l/STATUS.md` (for example patterns 1132, patterns.fixtures 907, crochet.journey 52,
knits.test 519, knits.fixtures 605 / 11 known, knits.journey 158, knit-counter 413, knit-ui 229,
workmode 277, crafts 417, store-safety 591, backup 242, pdftext 192, xstitch.test 1207,
xstitch.fixtures 767 / 9 skipped, xstitch-app 367, xstitch-read 344 / 4 pre-existing, sewing.test
1279, sewing.fixtures 990, sew-visual 208, sewing-app 292).

Measured by the docs worker with `TIMEOUT=600 SHOW_TIME=1 bash tools/headless-suite.sh --all` (about 5 minutes; `ocr.fixtures` alone 168 s; 11,692 passed in that run), then the pages the audit workers were still changing re-run at ~06:40 (xstitch-app 226 → 241, crafts 281 → 283, sewing-app 160 → 171, sewing.test 1175 → 1197, sew-visual 168 → 171, sewing.fixtures 914 → 946, xstitch.test 1120 → 1126); the table has the later numbers. Reds re-run alone. **The 2 failures are `knit-ui.test`**: two stretch-card wording assertions ("· 216 sts" / "· 93 sts") against the new "· 216 sts at the end" wording that knit-audit added on purpose while still editing its own test page (knit-audit report: "mine (fixed: '93 sts at the end')"); red again when re-run alone at ~06:35 UTC, knit-audit still editing. `knit-chart.pictures` (new, knit-charts worker still building it) printed 0 / 0. The wall-clock budgets in `xstitch-read.test` (detect under 400 ms) and `xstitch.test` (parseOXS under 300 ms) can go red under load; both were green in this run. The fixture pages are `test/patterns.fixtures.html`, `test/knits.fixtures.html`, `test/xstitch.fixtures.html` and `test/sewing.fixtures.html`; they have no `.test` in the name. `test/knits.journey.html` is a fixture walk too.

| page | assertions | notes |
|---|---|---|
| `test/workmode.test.html` | 111 | wave K (new): the working-mode engine with a demo craft to copy, keys and the pedal map, remembered state, `surfaceUnderHud` |
| `test/checksheet.test.html` | 58 | wave K (new): the Check shape, badges, the sheet, `guard` / `demote`, the crochet and cross-stitch adaptors |
| `test/sharecard.test.html` | 31 | wave K (new): pixel probes of the card, `snapshot` first, fallbacks |
| `test/pageviewer.test.html` | 37 | wave K (new) |
| `test/ocr.test.html` | 73 | wave K (new): the loader contract, install / cancel / remove, no network after install, character error on synthetic text, sideways pages, codes mode. Nothing is downloaded from outside the repo |
| `test/ocr.fixtures.html` | 4 | wave K (new): real scans and key crops from `tmp-pdf/` at 200 dpi (`?dpis=150,200,300` sweeps); the slowest page (~170–200 s) |
| `test/pdftext.layout.test.html` | 190 (+1 skipped) | wave K (new): `layout`, glyph lattices, `renderGlyph`, layers, captions, page kinds, `setPageText`, `renderRegion({width})`. The skip is the "whenHidden: fail" case, which cannot run while the page paints (the pdftext report says 192) |
| `test/knits.journey.html` | 66 | wave K (new, knit-store; knit-audit appends): real fixtures imported and walked row by row, assertions named E1… |
| `test/knit-ui.test.html` | 110 / **2 failed** | wave K (new): stretch card, I measured, the resolved repeat, panels, shaping, mirror preview, colourwork, materials, schematic, clicker. The two reds: see above |
| `test/knit-chart.pictures.html` | 0 | wave K (new, knit-charts still building it): picture charts from `tmp-pdf/` |
| `test/xstitch-render.test.html` | 62 | wave K (new): the stitched renderer, GPU probes, budgets, a live gallery (61 with `--disable-gpu`, where the video check skips) |
| `test/xstitch-keyread.test.html` | 71 | wave K (new): 17 synthetic keys in eight fonts and the fixture ledger (rows exact / partial / blank / **wrong**, wrong asserted 0) |
| `test/xstitch-app.test.html` | 241 | wave K (new, xs-audit): the cross-stitch screens in a 375 × 812 frame (the count visible in the tap button, Stitch mode's buttons inside 375 px, the grid check wording, Re-letter symbols, the photo-replaces-key confirm, the owner's potatoes flow), plus `XStitchApp.__test.selfCheck()` |
| `test/xstitch-extras.test.html` | 115 | wave K (new): the eight ⋯ sheets; `?phone=375x812&demo=<id>&theme=<theme>` leaves one open for a screenshot |
| `test/sew-visual.test.html` | 171 (245 with `?real=1` per the sew-visual report, at 168) | wave K (new): figures, swatches, quilt top, cutting board, tape-up map; `?real=1` reads the 16 sewing fixtures (sew-visual report); `?view=gallery&f=<fixture>` is a reviewer view |
| `test/sewing-app.test.html` | 171 | wave K (new, sew-audit): the real `index.html` in a 375 × 812 frame on its own key, synthetic projects, `SewingApp.__test` plus the DOM: import and check line, the size advisor end to end, step cards, Sewing mode, edits and notes across a re-import, an "off" check demoting Import, units on the big button at 812 and 640, the ⋯ extras. About 20 s. It was 108 / 12 red earlier in the wave on the size suggestion (`sizeRule`, fixed by sew-core) |
| `test/sewing.gallery.html` | reviewer tool | wave K (new, sew-audit): 22 cards (`?card=<id>&theme=<t>&h=812` or `h=640`); the two figure cards and the quilt top need a real tab (IndexedDB) |
| `test/sewing-extras.test.html` | 124 | wave K (new): the ⋯ sheets on five synthetic projects; `?demo=<id>&theme=<theme>&frame=375x812` for screenshots |
| `test/store-safety.test.html` | 472 | wave K: craft template / settings / heavy hooks, the profile, heavy data in IndexedDB (timings in group "wave K 7"), sessions, pace, goals, the mark log, count events, step overlays, `storageUsage`. Wave 1: save failures, corrupt-state quarantine, multi-tab revision/conflict, persist + backup nag, counter inverses and terminal states, import keys and targets; wave E: `targetRowsFromText` with repeats, targets past the written rows, template targets, checklist line rejoin; wave F: `updateCraftData(…, {undo: false})` (no snapshot, no `updatedAt`, revision and writerId as usual); wave H: the parser slot (`registerCraftParser` / `parserFor` / `craftOf`, the cache key, fallbacks, a lazily resolved global, checklist dispatch, import sizes + gauge + needle, crochet unchanged) and `diagramModel` binding a part to its project's parser |
| `test/knits.test.html` | 461 | wave K: pairs, book patterns, stretches and phases, `shaping`, `mirror`, `evenly` / `pickupRatio`, `materials`, the chart-name fix. Wave H: `window.Knits` on synthetic lines — the twelve hard lines of brainstorm 11 §1.3, the traps (`CO 60 (66, 72) sts`, "Cast On" never a part, numeric size lines, gauge never a setup row), side tags and impostors, enumerations, short-row false positives, repeats that grow row by row, ebook groups, `expand` records |
| `test/knits.fixtures.html` | 595 (+11 known; knit-parse reported 587 with `?heavy=1` at 583) | wave K adds the Cascade saddle and Heathers cardigans and the Red Heart season cardigan. Wave H: the seven knitting PDFs against `docs/research/knitting.md`, assertions named by hard-line ID; the 23 KNOWN lines are listed by cause in `docs/wave-h/knits-parser.md` and print without failing. Without `?heavy=1` on a cold cache the three Sandnes checks skip (165) |
| `test/knit-counter.test.html` | 388 | wave K: panels, the resolved repeat, stretches, I measured, moving markers, `tapStitches`, the book picker re-pointed to the single-choice import. Wave H: knitting state and widgets through a stand-in parser (side, short rows, markers, two at a time, cables, gauge and lengths, glossary, charts with a fake `KnitChart`), plus a group on the real `window.Knits` |
| `test/knit-chart.test.html` | 151 | wave H: `KnitChart` units, a synthetic glyph chart and a synthetic drawn chart (cable, repeat box, the no-guess rule, `cells: false`), and the real lace and sock pages read directly from `tmp-pdf/` (Icelandic shawl rows asserted against the written rows) |
| `test/backup.test.html` | 229 | wave K: settings restored from a backup (the pinned "import ignores settings" gap un-pinned), heavy fields inline in the file. Tolerant backup versions, `MIGRATIONS`, frozen v1 fixture, `previewImport` / choices / `undoImport`, `builtIn` on preview rows; wave F: `Zip` round trip and CRC, bad zips, deflate read, the `.thready` manifest and layout, empty-phone import and undo, replace with undo restoring the local page, Keep both from `.thready` and JSON, partial / missing / re-zipped folders, newer format, the 50 MB guard, one-project export |
| `test/patterns.test.html` | 1112 | crochet parser, synthetic (plus a few `PdfText` column tests); wave F: size names, `sizeCount`, colour changes at the end of a row, `countReport`, length estimates |
| `test/patterns.fixtures.html` | 905 (920 with `?heavy=1`) | 30 crochet + 7 knit + 6 other-craft PDFs, with the wave E ground truth and wave F's sizes and colour plans; files over 17 MB only with `?heavy=1` |
| `test/pdftext.test.html` | 169 (+2 skipped: files over 17 MB without `?heavy=1`; headless real time paints, so the frame-dependent case runs) | the extractor's own suite (see `docs/wave-e/pdftext-audit.md`); wave F: `renderPage` cancels mid-page, `handle.extract({allowEmpty})`. The skipped case needs painted frames (97 with the pane shown) |
| `test/templates.test.html` | 159 | wave K: templates for every craft (the craft hook, `templateDraft`, the 256 KB cap). Templates carry pattern text + placement notes; createProject / templateFromProject / export round-trip; wave F: the Store side of size-once (`setProjectSize`, `partSize`, `Project.size` through a backup round trip), until-N-rows repeats, `rowColorInfo`, `countReport`, and size names plus the picked size travelling with a template |
| `test/crafts.test.html` | 283 | wave K group 12: the real app in a 375 × 812 frame (a demo craft's working mode, Save as template, profile, check sheet, share card, crochet working mode through the engine), the text reader's wording and Settings row, Whole piece (a tap calls `assemble` 0 times), a tap counts a repeat, the single-choice book import, materials at import, the safe page-image sweep. Store craft plumbing; wave J: the cross-stitch module in a frame with a stand-in shell (picture file types, PDF page choice, banner wording, Row by row options) |
| `test/sw.test.html` | 59 | wave K: every new file loaded and precached, load orders, every stylesheet precached, nothing under `js/vendor/tesseract/` precached, `thready-ocr-*` caches kept in production and dev. Service-worker routing policy (dev vs production); wave F: every `<script src>` in `index.html` is in `PRECACHE_URLS` |
| `test/blobstore.test.html` | 78 | wave K: `putManyResult`, `getText`. IndexedDB wrapper; wave F: `entries`, `putMany`, `deleteKeys`, `sweep` |
| `test/xstitch.test.html` | 1126 (1125 / 1 once under load: a wall-clock budget) | wave K: totals, symbol checks, skein plans, bulk plans, parking, pages, islands, Row by row v2, stash and kit lists, brand tables, fabric plans, joins, printable options, kinds, find my place, goals, mark-log replay (10,000 taps bit for bit), ornaments from graphics. Synthetic, incl. "parseKey: wave E ground-truth fixes"; wave F: rulers, centre offsets, `positionLabel`, view normalising, page regions, `pageForCell`, `nextStitchNear`, `keyOrder` |
| `test/xstitch.fixtures.html` | 582 (+9 skipped) | wave K: `cellTruth` on every vector grid (no blank square, each key row's squares equal its printed count, check exact); Pac-Man and all four Pokémon quadrants exact; foxy's symbol-font lattice. Earlier: 34 real charts + the Ursa OXS sample, read directly from the PDFs (~1 min); the Pokémon keys row by row (`keyOrder: 'extractor'`), foxy exact |
| `test/xstitch-photo.test.html` | 131 | + visual QA panel (drop a photo) |
| `test/xstitch-read.test.html` | 292 | wave K (2.0.0): the page segmenter, size evidence, the colour cap, `readTiles`, key rows without counts, and the **Accuracy ledger** (one row per picture-reading case with its pass mark; a row below its mark turns the page red). About 95 s headless. Wave J: the chart-picture reader. Synthetic charts in six styles across pitches and degradations, 21 KG-Chart pages against the vector reader, the owner's acceptance screenshot with and without a declared size, image-only fixtures (no throw), timings; plus a visual QA panel (drop a picture). Needs the pane visible (pdf.js renders) |
| `test/sewing.test.html` | 1197 | wave K: size advisor, transposed / dual-unit charts, pattern sheets, cutting board, strips, quilt calculators, units in their step, `importCheck`, step edits and notes, milestones, glued Moda fractions, `step.fig`. Synthetic; wave E names start "audit:", wave F "wave F:" |
| `test/sewing.fixtures.html` | 946 | wave K: the new Moda / FQS quilts' printed binding and backing against the calculators, Albion, Shannon (nap), the Tiana's A0 / A4 pairs (owner-password PDFs open). 16 real booklets, sheets, quilts and bags, read directly from the PDFs; wave F: optional extras, layout pages, SA reminders, the Samford fabric grid cell by cell |
| `test/diagram.test.html` | 284 unit, 340 with reference fixtures (knit-3d report; the same 56 fixture assertions) | wave K: the bent-sock follow tilt, `snapshot`, chart colours, the sock chain, pullover assembly and pieces board, the bake (SSIM ≥ 0.9), `setDone`. wave H's `// knit` block (36: geometry 17, relief 14, `Knits` end to end 5; the page now loads `js/knits.js` and registers it) and 5 knitting fixture rows; `DiagramGeo` stitch metrics, the arc-length walk with stuffing, the open-rim forms, the polygon / text-corner / granny rules, fan-and-fill, lace loops, terrace smoothing, the ruffle gate, the dome loft, the stuffed profile, the orientation flip, outlier bridging, the two fit purposes, Model v1 and junk; the renderer's "stitch relief and LOD" block (pure, via `Diagram._relief`); wave F's "follow mode" block (the angle, the face-the-viewer check through `Diagram.follow.rotation`, uneven widths, undo / jumps / swipes, easing, rows pan, a live handle with 0 rebuilds, the trophy flag, a count-less round); plus the demo canvas and gesture panel. **Load reference fixtures** adds the real-PDF assertions (see "The reference set" below), each part seeded with its document's dialect |
| `test/diagram-model.test.html` | 529 | `Store.diagramModel` against the Model v2 contract: per-stitch h/w (a chain at h 0), `post` / `lp`, inc/dec positions, the window anchored to the round being worked, rounds-vs-rows per part, the whole `shape` record (corners + source, orientation + source, dialect), `outlier` / `truncated` rounds, the deviation pair and the printed/computed pair, the 1,500-row build budget (a timing check that can read high while other suites run; re-run), and wave F's group 17h (a count-less round sized from the counter's target, else `countless: true`) |
| `test/xstitch.gallery.html` | reviewer tool | wave K (new, xs-audit): 26 cards of the real app in a frame (project screen, loupe, Stitch mode, sheets, the eight extras), for headless pictures |
| `test/knit-ui.shots.html` | screenshot page | wave K: `?scene=…&theme=…` scenes for headless screenshots (not a suite) |
| `test/pdftext.corpus.html` | dev tool | wave K: fingerprints every `extract()` result over the fixtures (106 identical before / after the wave's extractor work; run in a tab, its summary has no "passed") |
| `test/diagram.gallery.html` | reviewer tool | every section of 18 curated fixture PDFs, rendered finished beside the PDF's own page, with shape class, corner count and outlier readouts, verdict controls and a JSON export; wave H adds five knitting chips (Bernat raglan, 8 socks, magic-loop socks, lace, Rico) read through `Knits` |
| `test/celebrate.test.html` | demo page | no assertions |

**The reference set (how the 3D work is kept honest).** The ~40-part table in
`docs/brainstorm/3d/01-geometry-truth.md` §2 is the ground truth: one row per real fixture part,
with the count sequence, the shape class a human sees in the PDF's own photo, and the aspect ratio
it should come out at. `test/diagram.test.html`'s **Load reference fixtures** button *is* that
table — it reads the PDFs from `../tmp-pdf` through `PdfText` → `Store.splitSections` →
`Store.diagramModel` → `DiagramGeo` and asserts the class, the aspect bracket (±35%), the ruffle
count, the caps and the dome, printing the achieved number whether it passes or fails. So the
table is the spec, the test page is the ratchet, and a number in either can only be changed with
the argument written down beside it (several rows carry exactly that: the turtle shell's floor was
moved 0.35 → 0.30 with the reasoning inline). **`test/diagram.gallery.html` is the reviewer's
tool** — it renders every section of the curated fixtures finished, beside the PDF page, so a
person can look and disagree; a verdict recorded there is meant to end up as a row in 01 §2 or as
an item in one of the review documents (`docs/brainstorm/3d/04`, `06`, `07`). Nothing in either
page is committed from `tmp-pdf`; both read it at runtime.

Fixtures: `tmp-pdf/` is gitignored and copyrighted (**never commit it**). The fixture pages extract text from `xs-*.pdf` / `sew-*.pdf` themselves via `PdfText` (sessionStorage cache; a `.txt` of the same name overrides), so adding a fixture = drop the file in and add shape assertions. `tmp-pdf/SOURCES.md` lists what is there and where it came from: 7 KG-Chart LE charts, 1 Spriter chart, 3 DMC library PDFs (one is embroidery, flagged as such), 2 Pattern Runway booklets (their cutting lists live on the pattern sheets, so "no cutting list" is correct), 9 crochet PDFs (bear, bee, cardigan, cato + snowman, turtle, fish, panda, baphomet added 2026-09-17), and the 2026-09-19 scouring batch of 77 files (30 crochet incl. the King Cole UK/US pair and six public-domain scans, 24 cross-stitch incl. the Ursa OXS sample, 12 sewing incl. the first quilts and bags, 7 knitting, 6 other crafts; manifest tmp-pdf/fetch-2026-09-19.txt).

## What's left

The current list is **"Left after wave L"** in "After wave L" at the top of this file. The lists
below are kept as they were written after each earlier wave; wave L closed many of them (among others:
the Boyfriend's repeating stretch, second neck side and RS? rows, the Time Traveler and Stranded Boot
leg counts, the colour yoke's chart links, the picture-chart sizes of Satsuma, autumn and matryoshka,
the FQS sampler's joined size, Anchor-only keys, vector backstitch, symbol-font PDF charts, the
cross-stitch chart's keyboard path, two-tab merging, the sewing template seed, Albion's fabric table,
the alternatives counted twice and the restarting step numbers). Where an older item and the wave L
reports disagree, the wave L report wins.

### After wave K (from the reports' "not done / partly / known gaps / asks"; ranked by harm to a maker)

xs-audit and sew-audit had finished their pass when this was written (their reports are folded
in); knit-audit and knit-charts were still running, so the knitting list may have moved. Items marked **wrong** show a maker something
false; the rest are missing or weaker than they could be.

Knitting:
1. **Wrong on a real sweater** (`docs/wave-k/knit-audit.md`, Patons boyfriend L): inside the "Cont
   even in pat … same length as Back" stretch the resolved line is one WS row ("4th row: …") on
   every row (parser `repeatOf: [23]` should be the 4 pattern rows; store `lineInfo`; a UI guard is
   in); "RS?" on every row of a stretch and of Front (continued) (`sideInfo` in a stretch); the
   cable ring never says "cable row" inside a stretch (`cableInfo`); Shape Neck's second side is
   labelled WS and "slip centre 21 sts" is dropped; after the last stretch of Front nothing says
   "go on to Front (continued)" (`targetRows` stays null; a UI note is in); 8 tabs for 3 pieces
   (E10). Files: the knitting region of `js/store.js`, `js/knits.js`. **Also wrong on the sock
   book** (same report): Time Traveler's toe shows the marker set-up round as "rnd 1 of 2" of every
   increase repeat (`lineInfo` reads "every other rnd" as "last 2 rnds"; UI guard in); its Foot,
   worked in rounds, still shows ROW and "RS?" (E13); the Foot's "7¼ in from tip of toe" estimate
   leaves out the toe's rounds; the Leg's "Work even through Row 11 of Foot chart" shows Foot row 1;
   its 60 charted Leg rounds are not numbered; Stranded Boot Stockings shows Time Traveler's first
   size ("7"") on a one-size pattern, its Foot chip reads "Chart · row 10 of 10" from "ending with
   chart Rnd 10", and its Cuff line starts mid-sentence with the cast-on lost. Noise: a lone BOR
   marker reads "Markers set on a 48-st row" on every decrease round; "↕ 5 rows" in round parts;
   "Before group 1 · stitch 0 of 1" readouts.
2. **Picture charts are not found** (`docs/wave-k/knit-ui.md` P4): `KnitChart.scan` returns no chart
   on the intarsia skirt, the Cascade colour yoke and cable yoke, Bernie mittens, the retro Fair
   Isle and the Red Heart hat, so there is nothing to calibrate (the calibration itself works on a
   chart made by hand). `js/knit-chart.js`; the knit-charts worker was on it.
3. A count-ended stretch read as a part alone stays open (Boyfriend Shape Neck has no start count),
   so it has no shaping card and says "I'm at the length" where it means a count
   (`docs/wave-k/knit-parse.md` P1/P6; `js/knits.js`).
4. Chart-row counts stop at the first unread cell (Stranded Boot Leg chart row 2); Time Traveler's
   toe-up Leg is not counted from its chart; panels do not carry across "(continued)" parts
   (`docs/wave-k/knit-store.md`).
5. Mirroring leaves star repeats, sk2p, wraps and prose with first / last N sts as "mirror this
   yourself"; half charts are not mirrored; the Red Heart cardigan's left front has no part to
   mirror from in the importer's names (`knit-parse.md` P12, `knit-ui.md` P12).
6. No schedule for "AT THE SAME TIME, when band measures …" or lengths as intervals; book
   materials name the yarn "Yarn" or a colour word (`knit-parse.md` P6, P20).
7. 3D (`docs/wave-k/knit-3d.md`): no real pattern is assembled (synthetic proof only); raglans,
   round yokes in parts and cardigans get the pieces board; the set-in sleeve is a rolled cone; the
   bake covers flat whole-garment pieces only; the board is not re-laid when the phone turns;
   `setDone` does not re-bake a piece that just started; **phone GPU unmeasured**.
8. Abbreviations are not tappable inside the pattern line (the 📖 chip does it); the schematic is
   not compared with the printed measurements; history has no UI for `stretchEnd` entries; a stretch
   inside a numbered row line is ignored; older knitting projects keep the old numbering until they
   opt in; short-row and two-at-a-time taps (`knitTapRow`) are not recorded in work sessions
   (`docs/wave-k/shell-data.md`).
9. Nicoll's OCR text (1.8 % error) still gives `Knits.parse` none of its printed counts: the 1918
   phrasing, not the reading (`docs/wave-k/ocr.md`).

Cross-stitch:
1. **Phone photos of paper charts** are not rectified (refused honestly), and **black-and-white
   symbol charts under 13 px a stitch** still read poorly (`opts.symbols` is parsed, not used)
   (`docs/wave-k/xs-read.md` §4–5; `js/xstitch-read.js`).
2. **Symbol charts in a PDF**: `gridFromGlyphs` is built but not wired (foxy reads 68 × 68 with 4 of
   9 colours matched by symbol, 5 left as placeholders); halloween and homestitchhome draw each
   symbol as a picture, which needs a different reader (`xs-core.md` #6, `xs-app.md` #6).
3. **Charts split over picture pages join to the wrong size** on the first real file
   (`docs/wave-k/xs-audit.md` D4–D5): the 5-page FQS sampler joined to 178 × 238 for a stated
   138 × 172 (each page's read box probably takes in the overlap or a gridded margin). The app now
   leaves out the cover photo, says the size disagrees and demotes Use; the engine fix is
   `js/xstitch-read.js` `readTiles` (not placed by printed ruler numbers either).
3b. **Picture reads with a wrong size that is not flagged** (`xs-audit.md` D18–D19): Satsuma "Stay
   home" read through the app reads 70 × 101 (the xs-read test page gets 70 × 97 from a 2,200 px
   render), the WOCS robin page 107 × 141 squares for a 40 × 79 design; neither says "doubtful".
3c. Key text faults (`xs-audit.md`, for `js/xstitch.js`): `parseKey` turns the WOCS robin's chart
   symbol runs into colour names ("Zlnn9999MM"; the app now replaces them with the DMC name and
   says so); `normalize` turns `keyCount: 0` into 1 (one-line fix in that report); an Anchor-only
   key (Yarnspirations) is not read at all; a key read from a picture leaves 3 of the 6 potatoes
   counts unread without saying so per row (`js/xstitch-keyread.js`).
4. Picture keys: whole pages are weak and slow (2.0–2.7 s; ask for a crop); Anchor / Coats / Cosmo
   rows come back blank and letter codes (B5200, E-codes) are not decoded (`xs-keyread.md`).
5. **Only DMC** colour data, so no brand conversion (owner decision below).
6. Backstitch read from PDF graphics is tested only on synthetic data (xs-core found no fixture
   with vector backstitch; the new WOCS charts carry it, `docs/wave-k/fixtures.md`, and were not
   tried).
7. Stitch mode now draws the chart under the HUD (100 % of 375 × 812, free rectangle ≈ 75 %; xs-audit);
   landscape was not looked at; arrows mark / take back rather than move one stitch as the proposal
   said; no long-press parking; 🎯 steps stitch by stitch, not island by island; the photo-replaces-key
   confirm was not driven through the photo converter (`xs-app.md`, `xs-audit.md`). Page rendering
   after a big import takes ~5 s a page with the pane hidden (Pac-Man's 22 pages ~2 minutes) and the
   sheet gives no estimate.
8. The stitched renderer: phone GPU unmeasured, ~2 s cold compile on a first visit, sheen not tuned
   against a photo, no dates in the time-lapse, no cloth outside the hoop (`xs-render.md`).
9. Sizes still off on two picture charts (autumn 81 × 45 for a printed 77 × 41, matryoshka 85 × 70
   for 81 × 66); joining files runs on the main thread and was never run on the four real Pokémon
   files.
10. Heavy data: the last ~150 ms of edits can be lost on a crash, and two tabs editing one chart
    still get the conflict bar, not a merge (`shell-data.md`). (Wave L: two tabs now merge by project
    by default; the bar is kept only under `Store.setConflictPolicy('ask')`, `docs/wave-l/api/data.md` §5.)

Sewing:
1. **A "sure" figure crop can hold the next steps' text** (`docs/wave-k/sew-audit.md`, for
   `js/sew-figures.js`): the sundress step-1 crop (confidence 0.95) contains the drawings and
   paragraphs of the next two steps; a crop should stop at the next step's first line. Otherwise
   figures link only where the app is sure: sundress 5 of 15 cards, Samford 2 of 15 (pictures
   numbered inside the art), the rest show the outlined page (`sew-visual.md`, `sew-app.md`).
2. **Wrong names and kinds from the engine** (`sew-audit.md`, `js/sewing.js` `projectName` / kind):
   BSB block 5 → "Paper", BSB block 4 → "Bella" (the app now refuses amounts such as Charm
   Monday's "Binding 5/8 yard" and "Size …"); the Moda Quick Sew bag reads as a quilt (its fabric
   lines land in notions); BSB block 4 reads as a garment. A long Albion step "got shortened" and
   loses instructions; alternatives ("Curvy size only", long / short cuffs) are both counted in
   `cutTotals`; `importCheck` on a booklet whose numbering restarts per section says "steps 2, 3,
   4, 5 and 1 missing"; "SIZE CHART (cm)" is reported as "prints no unit". Paste-ready fixture
   assertions for these are in that report. (The `sizeRule` page-one-early bug it found, which
   turned 42 into 44, was fixed by sew-core and is asserted in `test/sewing-app.test.html`.)
3. Cutting lists not read: Albion's fabric table, the Shannon wrap's list, drawn piece labels on the
   Tiana's sheets (2–3 pieces read per file); "Fits S, M, L" is not a size chart (`sew-core.md`).
4. Quilt formulas are checked against the patterns' printed numbers, not two published calculators;
   speciality-ruler and triangle-paper methods are not modelled; the quilt model is kept only when
   the text names its layout page; some sashing pieces join the nearest block (`sew-core.md`,
   `sew-visual.md`).
5. Not built: machine presets (05 #16), "print my size only" layer rendering, per-fabric resize
   yardage; the OCR path is wired but never driven; a sewing `template.fromProject` (a sewing
   template keeps only name, emoji and checklist).
6. Pattern sheets (Margo A4): 3 pieces read with one row merging two, the test-square quote a
   fragment, print notes as broken lines (`readSheet`). Booklet swatches and the per-block quilt
   reveal exist only while the PDF is open in this session (colour chips are the fallback); no
   real quilt was seen filling in block by block. A removed fitting entry keeps its photo blob.
   Polish left by sew-audit: "at 40" usable" twice in one strip check; fitting-log labels wrap to
   three lines at 375 px. (sew-audit fixed the Step-done link below the fold, the 3-line step clamp
   in Sewing mode, unit-less resolved sizes, the empty chart table, and looked at 22 gallery cards
   in Stardrop Night, Pixel Wyrm and Pelican Town Spring at 812 and 640.)

Shell:
- `CACHE_VERSION` must be regenerated at commit (`bash tools/sw-version.sh --check` fails now:
  `h425c527b3a` in `sw.js` against `hdcaa462051` hashed).
- Crochet keeps no page images, so it cannot use the page viewer; the working-mode Options have no
  Whole piece switch (it is in the viewer).
- Not seen: the text reader's download sheet and Settings row on a phone, the share and check
  sheets at desktop width in all themes, a screen reader on real hardware.

Owner decisions outstanding (wave K):
1. **Other floss brands** (Anchor, Madeira, Cosmo, Coats): no open-licence conversion table exists
   (`docs/wave-k/fixtures.md`; the GitHub tables have no licence). `XStitch.registerBrandTable`
   refuses a table without a source and licence. Buy or licence one, or stay DMC-only.
2. **Keep shipping the opt-in text reader?** It adds 8,151,212 bytes to the repo
   (`js/vendor/tesseract/`), nothing to the app install (4.75 MB), about 3.1 MB per maker who opts
   in. Recommended scope is two jobs only (`docs/wave-k/ocr.md`).
3. **A real-phone session**: the 3D (follow on a bent sock, Whole piece, the bake), the stitched-fabric
   renderer (`XSRender.benchmark()` on `test/xstitch-render.test.html` is one tap), the readers
   (picture chart, picture key, text reader timing and memory), working mode with a pedal.
4. Still owed from before: the real "Po Ta Toes" PDF; the launch checklist (item 11 below). Helpful
   fixtures: a FlossCross PDF + OXS pair, a real chart set in a knitting symbol font.

Wave 1 of `docs/brainstorm/README.md` is done and lives in **What is live** above — the data-safety
bundle (13 #1–#3, 09 #2–#4, 12 #1/#3), the bug-hunt items 4–11, `targetRows` from import +
`allPartsDone`, checklist fragments, the ⤢ button, the release plumbing and the cheap parser wins
(06 #2–#4, #6). What it left behind (items 13 and 14) was closed in waves E and F.

Wave F shipped most of wave 2: the confidence badge and import line (3), size-once (4), colour
changes to the counter (8), cross-stitch 04 #1–#3, sewing 05 #1–#3, garment "until N rows" repeats
and tap-the-row-number (03 #5, #6), and the `.thready` backup with one-project files (12 #4–#5).
Still open from wave 2: name/role/value and root-relative type for the counters (7, 07 #5; the
announcement policy itself came in wave E), de-wrapping hyphenated garment columns beyond what the
wave E extractor already joins (03 #2), and the share card + session stories + yarn colour as
project identity (9, 10 #1). Wave 3 is unchanged. (Wave K built the share card and the work
sessions; yarn colour as project identity is still open. The UX sweep's "cross-stitch announces
every 100th stitch" is closed: it goes through `ctx.counted` now.)

Wave E closed every 3D residual left by waves C–D (Persian Tiles round 4, the cato terraces, bump
texture, `Part.dialect` UI, the viewer header, the dialect-less reference rows) and most of the
parser items behind the gallery. What each area left open is listed under "Still wrong" /
"Still open" in its `docs/wave-e/` report, and under "What is left" in its `docs/wave-f/` report;
the ones worth knowing:

Knitting (wave H; the "Still wrong" / "Left" sections of each `docs/wave-h/` report have the detail):
- **The 23 KNOWN lines in `test/knits.fixtures.html`**, by cause (`docs/wave-h/knits-parser.md`):
  rows printed mid-paragraph (the lace hat's "Inc. Rnd:", Arrowhead's "Rep Rows 9–20", the Boot
  Stockings toe, a "Next" / "rnd Knit" label split over two lines, "Toe: With … using the" /
  "Eastern method… CO 8") are not read as rows and keep no count; extractor faults (below); vector
  chart rows are not counted ("work Row 1 of Foot chart over 32 sts" → null); "Repeat to end of
  row" after stitches with no star (the magic-loop toe) is not a repeat; Rico's pattern rows (a
  9-st repeat that does not divide the growing count, "according to patt"); Genome G4 reports the
  48 sts on the needles for a heel short row where the research wants no count; a short row after
  the last side tag in its part gets no side; "Rep from * N times" (without "more") directly after
  its block is read as N more workings. Every one of them is a missing count, never a wrong one.
- **Column-mixed pages** (owner of `js/pdftext.js`): three-column pages interleave line by line
  (socks p15 Flying Trapeze, p20 On-Your-Toes, lace p31 gloves), socks p4 and p8–9 carry a
  duplicate overlay text layer, the Time Traveler advert sits inside a heel-flap row (socks p5),
  Sandnes' `½` glyphs and the Albus Argyle chart label `45` are not in the text layer.
- **Flying Trapeze's six sizes are printed over two instruction columns**, two numbers per size
  slot; with no column mapping sizes 3–6 get no count (shown as nothing, not as a wrong number).
- **Bernat's neck rows and yoke rounds have no printed heading**, so those parts are unnamed (the
  importer should label them "Part 1", …; "Neck" / "Yoke" would be invented).
- **Charts.** The Icelandic half charts B / D / F are written for the half that is printed; the
  mirror-image second half is not generated. A chart set in a symbol font has never been seen in a
  real file (the glyph reader is tested synthetically only). The few unknown cells on socks p23
  Chart B, the argyles and the p34 Leg chart leave those rows unwritten. The lace ebook's lines
  rarely carry `Line.chart` ("See Chart C for Rows 38-56", "ending with chart Row 28", "Cont in
  charted patt" are not read), so most of its charts are read but no row points at them.
- **3D** (`docs/wave-h/knit-3d.md`): follow mode turns a sock about the leg's axis, so rounds on
  the foot do not come to the front (and the over-count wedge on a partial row is off by its held
  slices); a one-part sock whose numbering restarts per section ("Row 1" of the heel flap after
  "Rnds 13-60") collides in the row index and never reaches the heel (the importer splits such
  patterns into parts, which avoids it); each part is drawn alone, so a sock imported as Cuff /
  Leg / Heel / … parts is never one sock and a raglan's sleeve tops are thin open wings; heights
  are 0.7496, not 0.75 (`roundMetrics` keys to 3 decimals); cables in the round are unchecked
  against a real cabled sock. The sock L, the raglan divide, both triangles, the lace sheet and the
  hat are asserted on synthetic references until the parser reads those fixtures into whole parts.
- **Counter** (`docs/wave-h/knit-counter.md`): markers do not move on an increase row (the strip
  shows only the marker chips there; moving them through `expand`'s increase positions is next);
  two at a time links exactly two parts, so a part made three or more times does not split;
  "rep the last 2 short rows N times" is read only when the parser gives the repeat line
  `repeatTimes`; the hold-to-remove gesture and the marker rename Save were not driven on a real
  finger.
- **Fixture gaps** (`docs/research/knitting.md` §8, with candidate URLs and terms): a glyph-font
  chart, a cabled sweater, a cabled or colourwork round yoke, a DROPS-style translated pattern,
  a top-down raglan with back-neck short rows, a very wide size range (Tin Can Knits Flax),
  explicit two-at-a-time socks, public-domain text-layer knitting (Project Gutenberg) and a
  knitspeak grammar; brioche, double knitting, entrelac, steeks, flat intarsia and a written
  crown-decrease hat have no candidate yet. Only one APL Nicoll pattern (Plain Socks) is
  transcribed, and the DROPS terms could not be verified (garnstudio.com returned 403).

3D diagram (`docs/wave-e/3d-geometry.md`, `3d-renderer.md`):
- **Very large pieces stay on the basic relief tier.** Detail is chosen per piece, so a 144-row
  shawl drops to the `low` bump tier to stay inside its vertex budget and stays there when zoomed
  ×3 in the viewer. The next step is level of detail by what is on screen (full detail only for
  the bands in view).
- **Frame time is unmeasured on a phone.** `frameMs` was only sampled in bursts on a desktop
  (6–12 ms); the per-purpose vertex budgets (`LOD_BUDGET`) are the knob to tune once it has been
  measured on a mid phone GPU.
- A terrace at the widest ring stays stepped (the cato horn's 15,15 rim is pinned because width and
  aspect are measured on it); an unstuffed staircase (cato Tail & Body) is only smoothed at the yarn
  share; loop height is a first-order sagitta, untested on long loops over tall stitches.
- The bear Arms are photographed unstuffed and pressed flat but model as a stuffed tube (aspect
  right, attitude wrong); rows mode has no frill model (cato Wings); the baphomet tail is a rigid
  whip; plush and chenille yarns cannot be matched by a smooth-yarn material.
- Follow mode (`docs/wave-f/3d-follow.md`): a working round with no pattern count and no counter
  target is `countless` and does not turn; the seam is a straight line (every round starts at angle
  0, so there is no right-handed jog); top-down shows the work travelling the mirror way of a piece
  held opening-down; the 2D fallback does not rotate; the 150 ms ease and the swipe-then-blend are
  tuned on desktop numbers only.

Crochet parser (`docs/wave-e/crochet-audit.md`, `docs/wave-f/crochet-core.md`):
- **AllFree ebook designs are still unnamed or run together**: Princess Leg (×2), the Elegant Sport
  Shawl and the Broomstick Motif (make 19); the Frog's "Work same as Princess Rnds 1-26" names a
  design, not a part, so nothing is copied. Wave F did not attempt it (the headings are design
  titles and lowercase labels; no general rule could be defended).
- **Caron "Cont even in pat until work from beg measures 13"" is not renumbered off the gauge.**
  "From beg" is the Cardigan block's foundation, eight rows before the sleeve's own row 1, which a
  section cannot see. Since wave F the rows after it carry `approxRow` and the counter says
  "≈ Row 25" with a "≈ why" sheet (Bernat lace Body the same); the real fix is cross-section row
  numbering. **Superseded in wave L** (crochet-engine): on a new import the Caron is one part
  "Cardigan" with sections, the sentence is an open stretch ending on "I'm at the length", and the
  rows after it are numbered from where the maker ended it (`docs/wave-l/api/crochet-engine.md` §1, §5).
- **The Wheat Stitch cardigan has a second size axis.** Its panels print `184 (208, 224)`, three
  LENGTHS against nine body sizes, so those rows have no stitch target at any size (honest, but a
  maker who knows their length gets no bar). A length picker needs a per-axis size model.
- Size-once small items: the part editor's "project size" save is two undo steps (part edit + size);
  the colour strip truncates long two-range shade names (the full sentence is its aria-label and
  the announcement).
- Patons: the Back's second-shoulder row is unlabelled and the Band parts are unnamed. Lion Brand:
  the Body of Sleeve "Increase row" reads ~36 (38) and "Rep last 4 (...) rows 13 (14, 15, 15," loses
  its count. Cardigan First Section has two setups (FSC is the alternative). King Cole Festival's
  "Part 1..6" instalments are not part names (the US edition finds 174 of 175 rows). Turtle Feet get
  no placing note (the assembly says "legs"). Snowman colours are bold vs regular type only. The
  hexagon totals are group counts and stay null; Persian's 71 further squares are only implied.
- The hood's first MAKING UP sentence ("Using A …") is not a checklist
  suggestion. A part without a target whose pattern ran out still shows its working row in the
  viewer header. `Store.summaryFor`'s crochet fallback still says "Main · Row 0 · 0 sts" (pinned by
  `test/crafts.test.html`; the home card's new line lives in `js/app.js`).

Cross-stitch (`docs/wave-e/xstitch-audit.md`, `docs/wave-f/xstitch.md`):
- **Image-only keys need OCR**: Tiny Modernist matryoshka and autumn, the Satsuma sheets, three APL
  books.
- Printed symbols are not reproduced (symbol fonts extract as codes, KG-Chart draws glyphs as
  paths; the app assigns its own set). Backstitch drawn only as graphics is not read. DMC 1–35 have
  no swatch or name. Small: metalgreymon key order, the dmc-2168 size line, an image-only preview
  showing the default "2 strands" and calling a flattened JPEG "a scan".
- From the 04 lens, not done in wave F: the rest of **04 #13** (scope 10×10 to the colour that is
  merely current, or a "whole block" chip; only an isolated colour scopes it today, which needs a UI
  decision), **04 #5** (give the chart sheet the full screen), **04 #16** (parking on the chart; the
  natural next item now the crosshair, rulers and `positionLabel` exist), and #4 / #7 / #9–#12 /
  #17 / #18. Page images are still 1400 px JPEGs (legible at about 3×); a region on a rotated page
  keeps its stitch range but has no outline.

Sewing (`docs/wave-e/sewing-audit.md`, `docs/wave-f/sewing.md`):
- **The West End jacket is image-only** (needs OCR; the parser stays quiet with honest warnings).
- **Samford's size letters are not read.** The body chart's A–P column heads are image text, so
  there is no size chart and the fabric grid (read cell by cell since wave F) shows its "Sizes A-H /
  I-P" groups as printed rather than spreading them over invented labels. Its tear-away interfacing
  is missed, and its "Optional Tools" (bodkin, scissors, iron) are read as notions, so they reach
  the shopping list.
- From the 05 lens, not done: **05 #16** (machine presets in the box; opinionated defaults) and
  **05 #17** (quilt-specific chrome; needs `kind` stored in `craftData`, which it is not today).
- **The Riley Blake tote reads 11 of 14 steps** (short paragraphs with no gap merge; one line is
  missing from the extraction).
- The sundress caption "Bodice Shell Bodice Lining" still names the section for steps 2–3; FreeSpirit
  "4/8 yards" (4⅛), a caption inside "6¾"" and interleaved steps 2, 10–12 are extraction faults;
  the Mabel legend is glued to "1) PREPPING"; piece lists that live only on pattern sheets are not
  seen by a booklet import; names that are cover artwork (both AGF quilts, FreeSpirit) stay blank.

Shell and backup (`docs/wave-f/shell.md`):
- **`.thready` is written without compression** and in the simple layout. 12 #4's richer layout
  (`projects/<id>/notes.md`, `chart.oxs`, per-template files, `settings.json`) is not done; the
  reader keeps unknown entries harmlessly.
- **Import ignores the backup's `settings` block** (pinned in `test/backup.test.html` as a known gap),
  so themes, the backup reminder state and per-craft settings do not come back from a backup.
- **No "Share this template"** (12 #5's second half). (`persist()` status and storage usage are
  shown in Settings → Backup and restore since wave L.)
- The craft Stop buttons pass a signal since wave L: cross-stitch's page drawing hands an
  AbortController `signal` to `renderPage`, and sewing's "Keep the pages" renders through the drop
  zone's `zone.progress` with the zone's own Cancel (xs-ux, sew-ux reports).

PDF extractor (`docs/wave-e/pdftext-audit.md`): tables the page gutter cuts mid-page, hidden
duplicate text layers, narrow drifting gutters on OCR pages, `*` read as a bullet in OCR text, and
text-free APL books accepted because their licence page has real text.

Not yet seen or felt (wave F):
- **Screenshots with the pane hidden were never taken.** The sewing pass had no screenshots at all
  (layout was checked from measured DOM rects: no horizontal scroll at 375 px on any sheet), and
  the shell and part of the 3D checks fell back to `getStats()` and DOM reads. One visual pass at
  375×812 with the pane shown is worth doing.
- **Real devices**: follow mode's ease and swipe-then-blend, the page viewer's pinch (synthetic
  pointer events only), and the share sheet for a `.thready` on iOS / Android (Chrome's Web Share
  allowlist has no zip, so it downloads there).

Owner-side (fixtures):
1. A FlossCross export of one of your own photos as **PDF + OXS** (`xs-flosscross.pdf/.oxs`): the only ground-truth pair we can own outright; also settles the fractional-stitch direction → corner mapping, which is unverified against a real generator.
2. A commercial chart in the Artecy / Pattern-Keeper style (a different key layout than KG-Chart). (Quilts and bags are now covered by real fixtures: AGF, FreeSpirit, Riley Blake, Swoon.)
2b. Knitting: a pattern whose chart is set in a knitting symbol font (Stitchmastery / Knit Visualizer export), and one cabled sweater; candidates and terms are in `docs/research/knitting.md` §8 (nothing there was downloaded).
3. A feel-test of the 3D swipe and follow-mode turn, the chart pinch, the page viewer and the compacted counter layout (375×640) on a real phone; nothing here has run on touch hardware.

Small code items (each < half a day):
0. From the UX sweep (`docs/ux-sweep-2026-09-16.md`, 74 findings): the keyboard path for the cross-stitch chart canvas (D1) was done in wave L (arrows move the square, Enter / Space marks, + − zoom, 0 fits, each move spoken: xs-ux report item 5), and cross-stitch's every-100th announcement was closed in wave K (it goes through `ctx.counted`), so nothing from the sweep is open. The photo-crop keyboard path, the focus-preserving rerender (`ctx.preserveFocus`), the `showModal` fallback, the announcement policy, the crochet and sewing home-card lines, the spelled-out seam allowance chip and the short-screen counter were done in wave E.
4. Printable chart does not distinguish done stitches (progress is not part of a print).
7. Steps-from-paragraphs picker re-renders the whole list per edit (fine at ≤ 300 rows).
8. Cross-stitch grid reader recovers full stitches only; backstitch/knots from PDFs would need stroke parsing.

(Items 6, 10 and 14 were done in wave F: the drop zone's `onPages` + `onText` route runs the full `handle.extract`, its Cancel reaches `PdfText.open` and page renders, the foxy / Samford / Pokémon expectations are tightened, and the `.thready` backup carries the page images.)

Bigger / product decisions:
9. Photo → chart: free or the first Pro feature (it costs nothing to run).
11. Launch checklist (business plan): move hosting to Cloudflare Pages (free, private repo, custom domain) then flip the repo private; name/trademark search; rename IP-referencing themes and redraw two mascots; minification + canary strings (note: `js/xstitch-photo.js` builds its Worker from `String(fn)`, so `XSPhotoCore` / `xspWorkerBody` must be excluded from name mangling); later move parser/diagram-model behind an API for Pro. Business plan artifact: https://claude.ai/artifact/YM4khtjkszxfibJDyLNVyq (private).

## How to work on it

- **Run the suites headless (wave K).** From the worktree, with the dev server up on 8766:
  `TIMEOUT=600 SHOW_TIME=1 bash tools/headless-suite.sh --all` runs every `test/*.html` that has a
  `#summary` with a "N passed, M failed" line (38 pages, about 5 minutes; `ocr.fixtures` alone takes
  ~170–200 s, which is why `TIMEOUT=600`: the default is 180 s). Name pages to run a few
  (`bash tools/headless-suite.sh sewing.test 'sew-visual.test?real=1'`). **Real time is the
  default**: `tools/cdp-page.ps1` starts headless Chrome (Edge if Chrome is missing) with a throwaway
  profile and polls `#summary` over the DevTools protocol, so pdf.js, IndexedDB, WebGL and Workers
  all run (the old virtual-time path, `VIRTUAL=1`, cannot run PDF or IndexedDB pages and gives
  false reds). `JOBS=3` pages at once by default (`JOBS=1` to re-run a red page alone: the
  wall-clock budgets in `xstitch-read` and `xstitch` go red under load); `DUMP=<dir outside the
  repo>` saves each page's text so `grep '^FAIL' <dir>/*.txt` lists the failed assertions. It
  exits non-zero on any red, timeout or missing summary, and kills only its own browsers.
  Details and the per-page table: `docs/wave-k/suites.md`.
- **The Browser pane is for looking, not for running suites.** It runs out of tabs with more than
  five or six agents; open one tab when you need to see the real UI and close it. **Agents' pane
  screenshot prompts may be declined by the owner**: take headless screenshots instead
  (`chrome.exe --headless=new --window-size=375,812 --screenshot=<png in your temp dir> <url>`;
  headless Chrome will not lay out under ~500 px, so the test pages offer a phone frame:
  `xstitch-extras.test.html?phone=375x812&demo=<id>`, `sewing-extras.test.html?frame=375x812`,
  `knit-ui.shots.html?scene=…`). Since wave L `tools/headless-shot.sh` drives Chrome over the
  DevTools protocol at an exact viewport, so phone sizes under 500 px work without a frame (see
  "After wave L" → "How to work on it"). Never write screenshots into the repo.
- Local server: `.claude/launch.json` config `stitchkeeper` runs `tools/serve.ps1` on http://localhost:8765 (no node or python on this machine); the `wave-1` worktree's config `wave1` serves http://localhost:8766. Use the Browser pane's preview tools, never Bash, to run it. **The dev server answers only `Host: localhost`**: 127.0.0.1 and `*.localhost` get 400, so there is no second origin to give an agent private storage (use `Store.__setKeyForTests`, below).
- **Caching / service worker** (rewritten 2026-09-18; no more manual bumps, no more clearing ritual):
  - `CACHE_VERSION` in `sw.js` is **generated, never hand-edited**. `tools/sw-version.sh` (Git Bash) hashes every file in `PRECACHE_URLS` — the list is read out of `sw.js` itself — plus `sw.js` minus the version line, and rewrites the line in place (`h<10 hex>`), printing old → new. It is idempotent. `--check` verifies without writing, `--list` prints the precached paths.
  - Run **once per clone**: `git config core.hooksPath .githooks` (already done in this working copy). `.githooks/pre-commit` then regenerates and re-stages `sw.js` whenever a precached file is staged. The hook file must stay LF-only (a CRLF shebang breaks it on Windows); if a fresh clone mangles it, `git config core.autocrlf input` or the `.gitattributes` fix.
  - The deploy is gated: `.github/workflows/pages.yml` runs `bash tools/sw-version.sh --check` before uploading and fails the job if `sw.js` disagrees with the content hash. The hook can be skipped; the gate cannot.
  - **On localhost / 127.0.0.1 the SW precaches nothing and is network-first for everything same-origin** (cache is an offline fallback only, and `activate` deletes every cache). You do **not** need to unregister the worker or clear caches before testing — just reload. Still a new file? Hard-reload once.
  - In production, same-origin requests are **stale-while-revalidate**: the cached copy is served instantly and refreshed in the background, so even a missed version bump heals on the next load. Navigation stays network-first (cached `index.html` when offline), Google Fonts stay SWR. Only precached paths and `icons/` are ever written to the cache; **`/tmp-pdf/` and `/test/` are never cached on any host**, so a swapped fixture PDF is always read fresh.
  - New file that must work offline → add it to `PRECACHE_URLS` in `sw.js`; the hash and the version follow automatically.
  - `test/sw.test.html` (29 assertions) covers the routing decision: it fetches `sw.js` as text and runs its pure `swPolicy` against a fake production location and a fake localhost one, so both stories are checked without registering anything. Since wave F it also fails when a `<script src>` in `index.html` is missing from `PRECACHE_URLS`.
  - On a deploy, `index.html`'s registration script calls `App.updateReady(apply)` (since wave L; it was a "A new version is ready — Reload" toast): a calm "A new version is ready · Update now / Later" banner (`[data-banner="update"]`) shown only while no project is open, then a short What's new after the update (`App.openWhatsNew`). It calls `registration.update()` on `visibilitychange`, at most once per 10 minutes, and never auto-reloads. A maker who never leaves a project gets the update on the next cold start (navigation is network-first).
- Browser pane quirks: the service worker will not register inside the pane (environment, not code); `requestAnimationFrame` is throttled unless a screenshot forces a frame, so take a cheap screenshot before driving a canvas with synthetic pointer events; `window.open` is blocked (the printable chart's blob-URL fallback is what you will exercise). The pane's localStorage is a scratch profile: agents may wipe it. The owner's phone data is separate.
- **The pane's storage is shared by every tab and every agent** (learned in wave E). localStorage is one profile: a store-safety or backup run in another tab resets it, so in-app checks made while those suites run lose their projects mid-import. The fixture pages cache each PDF's extracted text in **sessionStorage**, which lives as long as the tab: after an extractor change, open the fixture page in a **fresh tab** (`tabs_create`) or it keeps testing the old extraction.
- **Private state for in-app checks** (learned in wave F): in your own tab, `Store.__setKeyForTests('stitchkeeper-<your-name>')` points the store at its own localStorage key and reloads from it, so projects you make survive other agents' test pages resetting the shared profile. It is test-only (never called by app code). BlobStore (IndexedDB) is still shared: delete your projects and their `p:<id>:` images when done, remove the key, and never wipe the whole store, which destroys other agents' scratch work mid-task.
- **pdf.js cannot draw pages while the pane is hidden.** Page rendering waits on `requestAnimationFrame`, which never fires in a hidden pane, so a page render (cross-stitch chart pages, sewing page images, `test/pdftext.test.html`'s one frame-dependent case, which then skips) stalls until the pane is shown. Screenshots time out too. Show the pane, or shim rAF with `setTimeout` in your own tab only (never in source); text extraction is unaffected.
- **The fixture pages re-extract through `PdfText`**, so a change to `js/pdftext.js` can turn any parser suite red (patterns, xstitch and sewing fixtures all did, mid-wave). When a parser suite goes red with no parser change, look at the extractor first, and re-run the parser fixture pages (fresh tab) after every extractor change. Since wave H that includes `test/knits.fixtures.html` and the real-page groups of `test/knit-chart.test.html`; and since `js/knits.js` is built on the `js/patterns.js` engine, a change to `patterns.js` must re-run the knitting suites as well as the crochet ones (and a change to `knits.js` must leave the crochet counts untouched: patterns 1132 / patterns.fixtures 907 / crochet.journey 52 at the end of wave L; since wave L the knitting store functions also carry crochet branches for stretches, so a change there re-runs `test/crochet.journey.html` too). A suite run in the middle of another agent's save can also fail transiently; let the file sit, then re-run.
- Git: signed in; pushes work non-interactively with `GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never`. Put commit messages in a short-path file such as `C:\Users\mitch\AppData\Local\Temp\sk-commit.txt` and use `git commit -F`; long scratchpad paths break git on Windows. Git Bash heredocs work; PowerShell here-strings with quotes do not survive as git arguments. End commit messages with the Co-Authored-By line.
- Deploy = push to `main` (single branch; the owner wants everything on main). Verify live files WITHOUT cache-busting query strings (GitHub's CDN returns 404 for `?x=` on fresh deploys); polling `sw.js` for the new `CACHE_VERSION` (now a generated `h…` hash — `bash tools/sw-version.sh --print` tells you what to expect) is the reliable check.
- Delegation pattern that has worked: write the contract (SPEC.md / CRAFTS.md), spawn one Opus agent per independent file group with strict file ownership, tell each to use its own Browser-pane tab (`tabs_create` + `tabId`), integrate, run every test page, verify at 375×812, deploy (the cache version regenerates itself). Research-first for new crafts (one agent writes `docs/research/<craft>.md`, then builders implement Part B).
- Coordinating a wave (as waves E, F and H did; wave H added a binding `docs/wave-h/CONTRACT.md` because its six workers built against each other's names, and each "Contract changes" section in a report records a deviation from it): one shared brief (`docs/wave-e/BRIEF.md`: worktree, ownership, baseline counts, "every fix gets an assertion"), and each worker writes `docs/wave-<x>/<name>.md` (discrepancy table, rules added, still wrong, "For the owner of <file>" notes, decisions for the coordinator) instead of touching `HANDOFF.md` / `SPEC.md` / `CRAFTS.md`; a docs agent integrates afterwards. Cross-file requests travel through those "For the owner of" sections. **On any file another agent may be editing, use Edit (string replacement), never Write**, so concurrent edits to other regions survive (`js/store.js` and `test/diagram.test.html` were each shared by two agents in wave E).
- **Running a wave this size (learned in wave K, about twenty workers over four 5-hour windows;
  `docs/wave-k/STATUS.md` is the log).**
  - **Pace against the session limit.** Ten Opus agents burned about 2.2 points of the 5-hour limit
    a minute, so a full window bought roughly 40–45 minutes of ten-agent work. Check with
    `mcp__ccd_session_mgmt__get_usage`; plan batches to the window; the owner's rule moved from
    "pause at 95 %" to "run to 100 %" mid-wave. Write the "if the limit cuts this window off" plan
    into the status file before it runs out (agents to resume, by id, and what each was doing).
  - **Pause and resume by `SendMessage`.** A stopped agent keeps its context: resume it with
    "continue from where you stopped; re-read BUILD.md; re-run your suites first, other workers'
    files changed". Restart the dev server after a reset (tab ids are gone). Tell workers to
    **finish cleanly rather than widely**: land what is green, keep the report current, then go on.
  - **Backup refs, not commits, mid-wave.** The worktree stayed uncommitted while suites could be
    red; snapshots were saved as `refs/backup/wave-k-0200`, `refs/backup/wave-k-0305` and
    `refs/backup/wave-k-w4-start` (no branch moved, no hooks run). Restore one file with
    `git checkout refs/backup/wave-k-0305 -- <path>`.
  - **Publish the interface first.** Every worker wrote `docs/wave-k/api/<name>.md` in its first
    minutes; others built against it and feature-detected anything not there yet. Batch 2 started
    only when the batch-1 API files it needed existed.
  - **Finished workers are resumed for follow-ups** rather than new ones spawned: shell-ui was
    resumed eight times (OCR wiring, Whole piece, `surfaceUnderHud`, knitting hooks, the book
    import, materials, `setDone`), sew-core and knit-parse twice, xs-core, xs-read and
    pdftext once each, because they still had their files in context.
  - **Ownership moves to audit workers at the end.** When a craft's app worker finished, an audit
    worker took over its files (`js/app-xstitch*.js`, `js/app-sewing*.js`, `js/app-knitting.js`, their
    CSS and tests) to look at the screens on real fixtures, add app-level tests and fix; the
    builder never touched them again.
  - **Split a craft's screen in two** so two workers never share a file: the app file (chart /
    step screen, working mode, import) and an extras file behind the fixed `menuItems` / `open`
    contract (`docs/CRAFTS.md` → "Extras modules"). The coordinator created the placeholders first.
  - Headless first: with the real-time runner no suite needs a pane tab. Many workers on one
    machine make wall-clock budgets flaky; re-run alone before believing a red, and never "fix" a
    red another worker's half-saved file caused.
- File ownership map for parallel work: shell = `js/store.js`, `js/app.js`, `index.html`, `sw.js`, `css/app.css`, `css/themes.css`, `js/pdftext.js`, `js/tour.js`, `js/blobstore.js`, `js/zip.js`; crochet logic = `js/patterns.js`, `js/celebrate.js`, `js/audio.js`; **3D = `js/diagram-geo.js` (pure geometry: layout, shape classes, the fit clamps — no WebGL, no DOM) and `js/diagram.js` (shaders, material, palette, camera, context handling; it CONSUMES `DiagramGeo` and must not re-derive the layout), with `test/diagram.test.html` (geometry assertions + the reference set + demo), `test/diagram-model.test.html` (Store's Model v2) and `test/diagram.gallery.html` (the fixture-by-fixture reviewer tool). The contract and the ground truth live in `SPEC.md` "Live 3D diagram" and `docs/brainstorm/3d/` (01 is the physics and the §2 reference table; 02–05 are the original work packages; 06–07 are the fixture reviews)**; cross-stitch = `js/xstitch.js`, `js/xstitch-photo.js`, `js/app-xstitch.js`, `css/xstitch.css`, `test/xstitch*.html`; sewing = `js/sewing.js`, `js/app-sewing.js`, `css/sewing.css`, `test/sewing*.html`; **knitting (wave H) = `js/knits.js` (the knitting profile; the engine it runs on stays in `js/patterns.js`, so whoever owns one re-runs both crafts' suites), `js/knit-chart.js` (pure, no DOM, no app wiring), `js/app-knitting.js` (registration, templates, settings, FAQ, tour), `test/knits.test.html`, `test/knits.fixtures.html`, `test/knit-counter.test.html`, `test/knit-chart.test.html`, and the ground truth `docs/research/knitting.md`**. Knitting's counter widgets and state live in marked regions of shell files ("Knitting (wave H, knit-counter; …)" in `js/store.js`, "14b. Knitting on the counter" in `js/app.js`, "Wave H — knitting on the counter" in `css/app.css`), and its 3D in the diagram files' knit sections (section "7c. knitting (1.5.0)" in `js/diagram-geo.js`, `prepKnitRound` / `knitDescOf` / `warpGeo` in `js/diagram.js`), so edit those with Edit only. `index.html` must load `js/diagram-geo.js` before `js/diagram.js`, `js/knits.js` after `js/patterns.js`, `js/knit-chart.js` after `js/pdftext.js` and `js/app-knitting.js` after `js/app.js`; `sw.js` precaches all of them. **Wave K additions**: shell also owns `js/workmode.js`, `js/checksheet.js`, `js/sharecard.js`, `js/pageviewer.js` (loaded before `js/app.js`) and the `js/ocr.js` loader (the engine `js/vendor/tesseract/` is never precached; its own README has versions, hashes and the Apache-2.0 notice); cross-stitch also owns `js/xstitch-read.js`, `js/xstitch-keyread.js`, `js/xstitch-render.js` (pure engines, after `js/xstitch.js`) and `js/app-xstitch-extras.js` / `css/xstitch-extras.css` (the ⋯ sheets); sewing also owns `js/sew-figures.js`, `js/sew-quilt.js` (after `js/sewing.js`) and `js/app-sewing-extras.js` / `css/sewing-extras.css`; knitting also owns `css/knitting.css`, and its store work lives in the knitting regions of `js/store.js` (stretches, `lineInfo`, panels, markers). The full order is `docs/wave-k/api/shell-ui.md` §8; `test/sw.test.html` enforces it.
