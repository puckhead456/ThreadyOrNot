# Wave L — knit-ux report

Owner: `js/app-knitting.js`, `css/knitting.css`, `test/knit-ui.test.html`, `test/knit-ui.shots.html`.
API: `docs/wave-l/api/knit-ux.md` (sample, chip ranks agreed with counter-ux, new `AppKnitting` names).

## Suites
| suite | baseline (2026-11-19) | now (2026-11-24) |
|---|---|---|
| knit-ui.test | 130 / 0 | **229 / 0** (rounds 2–7) |
| knit-counter.test | 405 / 0 | 413 / 0 |
| knits.test | 475 / 0 | 519 / 0 |
| knits.journey | 82 / 0 | 158 / 0 |
| knit-chart.test | 162 / 0 | 162 / 0 |
| crafts.test | 309 / 0 | 417 / 0 |
| workmode.test | — | 277 / 0 |

## Tools
- `test/knit-ui.shots.html` (not a suite: its pass line is built at run time, so `--all` skips it).
  `&frame=375x812` draws the app in an exact phone frame; scenes `stretch work chart chartsheet
  chartwork picture picturegrid busy shaping schematic materials mirror unread pastend sample menu
  stretchsheet measure notes terms`; `&theme=`, `&text=1.3`, `&row=`, `&mark=1`.
  **Walks**: `?walk=<fixture>&size=<i>&rows=<n>` drives the real New project sheet (Knitting →
  the PDF on the file input → size chip → Save), then every part with the real + button, ending each
  stretch with its own button at the ≈ estimate (or after 6 rows), and writes each row's screen as
  text (`DUMP=` through headless-suite).
- My own screenshot runner (cdp-page.ps1 + `Page.captureScreenshot` clipped to the frame) lives in
  my temp dir. Note for the coordinator: the session scratchpad is shared by several workers, and
  another worker overwrote my first `shot.sh`/`shot.ps1` there; mine now live in `scratchpad/knitux/`.

## What a knitter sees now that they did not
1. **One calm row.** The pieces under the pattern line come in the order a knitter needs them:
   what to do *before* this row → the stretch card → shaping now → the app's worked-out help →
   chart and colours → length / the other piece → reference chips (which carry `data-rank="7"` and
   fold behind counter-ux's "+N more"). Chips are 44 px and wrap; nothing ellipsizes.
2. **The stretch card says what is left, in a knitter's words.** Tag: "In this stretch: rnd 2"
   (was "Stretch · rnd 2", a third bare number beside "rounds done"). Title: "≈ 87 rnds to go",
   "Until you have 4 sts", "Until it is as long as Back", "25 rnds to go (planned)". Sub: "until it
   measures 30 cm · ≈ 89 rnds in all at the pattern’s gauge · no rnd target until you end it ·
   128 sts at the end".
3. **AT THE SAME TIME on a real sweater (E19).** Patons boyfriend L, Shape Neck rows 2–5 now show
   the shaping card from knit-engine's numbered block: "Shaping · row 2 of 4 / Neck dec ✓ · 2 of 4 /
   Raglan dec ✓ · 1 of 2 / ≈ 7 sts after this row (worked out by the app)" — 9, 7, 6, 4 as the
   research says.
4. **What the reader could not number, said plainly.** "First: With RS facing, slip center 19 sts
   onto a st holder." above the boyfriend's join row (real walk); "Before row 1, work as given for
   Back:" with the block's lines; an unread part says "The app could not turn Left Front into rows:
   it is written as sentences. Its text is kept…" with a button to read it; "⚠ 3 lines not turned
   into rows" on a part's first rows; ⋯ → Lines not turned into rows (every part, each line as
   printed, why).
5. **Picture charts.** `picture-grid` charts band with no setup ("placed from the grid the app
   measured in the picture"; "Not lined up? Mark the rows yourself"); a tapped square on a symbol
   picture grid gives "Row 10, stitch 12 from the right" and points at the key; "Why the app thinks
   this picture is a chart" (the reader's reasons). `picture` charts: one primary "Show the app where
   the rows are", then **Step 1 of 3** with a tiny chart whose top row is lit and a finger on it,
   step 2 the bottom row, step 3 the count with the band moving live as you type; Start again /
   Cancel; the marks are saved as the knitter's (`calib.by = 'you'`).
6. **Zoom that feels native**: two-finger pinch about the fingers, one finger pans (native
   scroll), ctrl+wheel (trackpad pinch), + / − keys on the focused chart, 44 px ± buttons that keep
   the band centred.
7. **Every chart reachable.** ⋯ → The pattern → "All 3 charts": each chart on its page with its key
   open (the Japanese lace shawl's charts were kept but no chip ever led to them, its rows being
   written out). A chart chip whose "name" is a piece of a sentence ("▦ even until 16 rnds of",
   colour yoke) reads "▦ Chart" and opens the list.
8. **⋯ grouped** under shell-ux's headings with a one-line sub each: Working (Stretches, Chart, Note
   on this row), The pattern (Glossary, All N charts, Lines not turned into rows, Materials,
   Schematic), Knitting tools (Pick-up helper — now reachable without a pick-up row), This project.
9. **Sample** for "Try a sample": "Sample: Little rib hat" (72 sts; a 5 cm rib stretch and a 15 cm
   body stretch with ≈ estimates; "past the end → Go to Crown"; a Crown part with 8 markers and a
   resolved decrease repeat; gauge 22 × 30 / 10 cm; 3 checklist items).
10. **Help**: 7 new FAQ entries (stretches, ≈, following a chart and the two-mark setup, lines not
    read, mirrored fronts, two at a time, clicker); tour has `craft` and two optional steps (the
    stretch card, the chart chip); the ⋯ step describes the groups.
11. **Less noise**: "Use the chart’s colours" only on the chart's first row (was on all 84 rounds
    of the Stranded Leg); everyday words (K, P, RS, Cont, Alt, Rep, Sizes, Beg, Rem …) no longer fill
    the 📖 chip even when the pattern's abbreviation list defines them.

## Friendliness bar (my screens: the knitting pieces on the counter, the chart sheet, my sheets)
| # | verdict | evidence |
|---|---|---|
| 1 First look | met | busy scene: line → card with one primary "I’m at the length" → the rest (busy-375.png) |
| 2 Words | met, mostly | "In this stretch: row 28", "≈ 87 rnds to go", "Lines not turned into rows"; still "Group 1 of ≈ 1 · stitch 0 of 10" in the stitch readout (counter-ux) |
| 3 Honesty | met | every worked-out count ≈ / "worked out by the app"; picture-grid band says how it was placed; unread text kept as printed |
| 4 Touch | met on mine | chips 44 px (asserted), ± 44 px (asserted), calib buttons 44 px; landscape 812×375: the stretch card's big button is below the fold (counter-ux layout) |
| 5 Never lose work | met | stretch end / plan / reopen / mirror / colours all Undo; calibration has Cancel and Start again |
| 6 Feedback | met | live band while typing the row count |
| 7 Finding | met | ⋯ grouped with subs (menu.png); charts reachable from ⋯ |
| 8 Reading | partly | wraps at 320 and in Pixel Wyrm (busy-pixel.png); reading text follows `--text-scale`; contrast of my pieces uses theme variables only — not measured numerically this round |
| 9 Everyone | partly | names on every control, `aria-live` on the setup steps and notes; keyboard + / − zoom; the setup marks need a pointer (no keyboard way to place the two marks) |
| 10 Consistency | met | shell-ux menu groups, `data-rank` folding, sheets via `ctx.openSheet` |
| 11 Help where you are | met | FAQ + tour steps for stretches and charts |
| 12 Fast | not measured | paint is DOM-only; no layout reads added |

## Parity with crochet (counter-ux §1 benchmark)
| crochet detail | knitting today |
|---|---|
| 1–4 header, sizes, part chips, row card | has it (shared counter) |
| 5 repeat readout | has it, better: the resolved row with "repeat 3 of 9 · rnd 1 of 6" |
| 6 setup line | has it |
| 7 yarn / colour change | has it + chart colour runs, floats, "Use the chart’s colours" |
| 8 pattern line, size marked | has it; stretch tag reworded |
| 9–11 stitch button, readout, bar | shared; readout jargon "Group 1 of ≈ 1" on knitting rows (counter-ux) |
| 12 ≈ / ≠ / ? why | has it (shared); shaping counts ≈ with knit-engine's `countWhy` as the tooltip |
| 13 deviation line | shared |
| 14 count unknown | has it |
| 16–19 undo, row −, set the row | shared; every knitting action has Undo |
| 20–22 celebrations | shared (piece / part / size); **missing**: knitting milestones (a turned heel, a finished sleeve) — ask below |
| 23 part editor | shared + 🧣 gauge card |
| 24–28 alerts, placing, menu, timer, awake | shared; menu grouped |
| 29–34 working mode | shared; the stretch card, shaping, chart strip mirror into the HUD |
| templates | 6 built-in; they do not show stretches / markers / charts (their rows are all numbered) — partial |
| tours / FAQ | has it (10 FAQ, 10-step tour) |
| sample | has it |
| confidence marks | has it (≈ everywhere the app worked a number out) |

## Frictions found walking real patterns (real app, real + button)
Walked: Bernat raglan M, Patons boyfriend L, Cascade colour yoke 42", Cascade Japanese lace
shawl, Red Heart toe-up socks, Cascade saddle cardigan 36", Cascade Heathers cardigan 36¾".

| # | where | what the screen said | fixed / routed |
|---|---|---|---|
| 1 | every stretch | "Stretch · rnd 2" tag + card "Stretch · rnd 2 of ≈ 89": the same number twice, a third number beside "rounds done" | fixed (mine) |
| 2 | Bernat Part 2 | "9 in ≈ 4 rnds at the pattern’s gauge" (9 in is from the neck; 4 rnds is what is left) | fixed: "until it measures 9 in · ≈ 4 rnds in all" |
| 3 | every part | 📖 chip full of "K · P · RS", "Cont · Sizes", "Alt" | fixed |
| 4 | colour yoke | chart chip "▦ even until 16 rnds of", "▦ Chart is · row 9" | guarded (mine); root: knit-engine (chart name from the sentence; bind "Lower Body Border" to "Lower Body Chart") |
| 5 | lace shawl | 3 charts kept, no way to open them | fixed: ⋯ → All 3 charts |
| 6 | boyfriend Shape Neck 2nd side | an open count stretch "Until you have 4 sts" with no shaping card (no start count after the join row) | routed: knit-engine |
| 7 | saddle cardigan Back | "57 sts at the end" — 57 is the centre panel; the row has 67 | routed: knit-engine (stretch count) |
| 8 | lace shawl, toe-up socks | "RS?" on every row; parts "Part 1 / Part 2 / Part 4"; socks project named "of socks" | routed: knit-engine / shell-ux (title) |
| 9 | sample | "Rnd 1: *K9, pm; rep from * around" places one marker (m1), not 8 | routed: knit-engine (markers from a repeated pm) |
| 10 | 320 px | "? why" badge overlaps "+ marker" | routed: counter-ux |
| 11 | landscape | stretch card's "I’m at the length" below the fold | routed: counter-ux (short-screen order) |

## Looked at (headless, phone frames)
375×812 Stardrop Night: busy, menu, sample, picture setup step 1, picture-grid; 375×812 Pixel Wyrm
(`dragon-pixel`): busy; 320×568 Stardew Spring: busy, unread; 375×812 Stardew Spring: unread,
picture-grid; 812×375: stretch; 1280×800 Pixel Wyrm: chart sheet. Every PNG read.

## For the owner of `js/app.js` (shell-ux)
1. Import sheet: show `sec.unread` / `sec.notRead` in each section's sub line (paste-ready in my
   API §1).
2. `def.sample()` for knitting returns parts (my API §1); or call `AppKnitting.makeSample()`.
3. Celebrations that fit knitting: when a part named /heel/i finishes, "Heel turned! On to the
   gusset."; /sleeve/i "Sleeve 1 of 2 done"; I can supply `def.milestone(part) → text | null` if you
   add the hook.
4. Toe-up socks project named "of socks" (`Knits.title` or the fallback).

## For the owner of the counter (counter-ux)
1. Stitch readout "Group 1 of ≈ 1 · stitch 0 of 10" / "Before the repeats · stitch 0 of 1" on
   knitting rows with no repeat groups: say "stitch 0" instead.
2. 320×568: "? why" overlaps "+ marker". 812×375: the stretch card's button is below the fold.

## For knit-engine (`js/knits.js`, `js/store.js` knitting regions)
1. Colour yoke: "Work even until 16 rnds of chart are complete" gives the chart the name "even until
   16 rnds of"; "Rnd 9 of chart is complete" → "Chart is". Bind such lines to the part's own chart
   ("Lower Body Border" → "Lower Body Chart").
2. Boyfriend Shape Neck second side: the join row has no count, so the AT SAME TIME stretch after it
   stays open ("Until you have 4 sts", no shaping card): start it on the first side's count.
3. Saddle cardigan Back stretch count 57 (the centre panel) where the row has 67.
4. "*K9, pm; rep from * around" places one marker, not 8 (sample hat crown, a common hat crown).
5. Lace shawl / toe-up socks: "RS?" on every row; "Part 1 / Part 2 / Part 4" names.
6. Journey assertions (paste-ready for `test/knits.journey.html`), from my walk of boyfriend L:
```js
journey('Boyfriend L Shape Neck: AT SAME TIME numbered (E19) and the join row lead note', function () {
  return importFixture('knit-patons-boyfriend-cable.pdf', { size: 2 }).then(function (r) {
    if (!r) { skip('knit-patons-boyfriend-cable.pdf is not in tmp-pdf'); return; }
    var sn = partNamed(r.project, /^Shape Neck$/);
    eq([2, 3, 4, 5].map(function (n) { return Store.targetFor(sn, n); }), [9, 7, 6, 4], 'Shape Neck rows 2-5: 9, 7, 6, 4');
    var join = null;
    for (var n = 1; n < 30 && !join; n++) { var l = Store.lineForRow(sn, n); if (l && /Join yarn/.test(l.text || '')) join = l; }
    ok(join && /slip center/i.test(join.leadNote || ''), 'the join row carries the holder sentence as leadNote');
  });
});
```
7. Journey groups from my round-2 walks (paste-ready; `known()` marks what is still open on your side):
```js
journey('Cascade colour yoke 42": picture charts found, and the border rows name their chart (walk, knit-ux)', function () {
  return importFixture('knit-cascade-color-yoke.pdf', { size: 1 }).then(function (r) {
    if (!r) { skip('knit-cascade-color-yoke.pdf is not in tmp-pdf'); return; }
    var lb = partNamed(r.project, /^Lower Body Border$/);
    ok(lb, 'a Lower Body Border part');
    var ci = lb ? Store.chartInfo(at(r.project, lb, 1)) : null;
    known(ci && ci.name, 'Lower Body Chart', 'Lower Body Border row 2 names the Lower Body Chart (was "even until 16 rnds of")', 'knit-engine');
  });
});
journey('Red Heart toe-up socks, size 1: every part reachable, the heel hands on (walk, knit-ux)', function () {
  return importFixture('knit-redheart-lacy-toeup-socks.pdf', { size: 0 }).then(function (r) {
    if (!r) { skip('knit-redheart-lacy-toeup-socks.pdf is not in tmp-pdf'); return; }
    eq(r.project.parts.map(function (q) { return q.name; }), ['Toe Increases', 'Foot', 'Turn Heel', 'Heel', 'Gusset Decreases', 'Leg'], 'parts as the walk saw them');
    eq(partNamed(r.project, /^Toe Increases$/).targetRows, 48, 'Toe Increases: 48 rounds');
    var th = partNamed(r.project, /^Turn Heel$/);
    ok(th && !Store.lineForRow(th, 13) && Store.lineForRow(th, 12), 'Turn Heel ends at row 12 (the counter then says "carries on in Heel")');
    known(Store.sideInfo(at(r.project, partNamed(r.project, /^Foot$/), 2), r.project).inRound, true, 'the Foot is worked in rounds (no "RS?")', 'knit-engine');
  });
});
```

## Round 2 (2026-11-24)

What a knitter sees now, on top of round 1:
1. **Keyboard and screen reader on the chart.** The chart canvas says how to use it from the
   keyboard. Arrows walk the squares from the start of your row, each one said in words ("Row 2,
   stitch 2 from the right: CC1 (k)") and outlined white-then-dark. The two-mark setup has a
   non-pointer path: ↑ / ↓ move a live dashed line (Shift for big steps), its place is said ("Line
   35% of the way down. Press Enter when it is on the middle of the top row."), Enter sets each
   mark; the step box says so too. When the counter's row moves, the chart row is announced once
   ("Chart A, row 5, read right to left").
2. **Contrast, measured.** knit-ui.test group 14 measures every knitting piece on the counter
   (stretch title and sub, the worked-out help, chips, intros, colours, the repeat position) in all
   six themes: 36 pieces, lowest 5.03:1 (Stardew Spring, the stretch sub in `--text-muted`), none under
   4.5:1. The band over a chart picture, the keyboard outline and the mark lines are drawn as a white
   rim and a #111 line under the theme accent, so the edge is ≥ 3:1 against both a white page and a
   dark picture whatever the theme; the strip in working mode has the same three-line band.
   Not measured: text inside my sheets (they use the shell's `--text` / `--text-muted` on
   `--surface`, the same pair as the 5.03 low).
3. **No inconsistent number shown.** A stretch's total that differs from the stitches already on the
   needle, on a line that neither increases nor decreases, is not shown (the saddle cardigan's "57
   sts at the end" on a 67-stitch row). A finished stretch no longer says "Ended after 5 rows · you
   ended it after 5 rows". A length chip from a stretch already ended no longer sits under a row
   past the pattern's last line (intarsia walk).
4. **New ideas introduce themselves once.** The first time a stretch, a shaping card, a repeat
   position, a panels chip, a chart chip or a marker count appears, one sentence says what it is
   ("New: a stretch has no set number of rows. Knit until it is long enough, then tap “I’m at the
   length”."). It stays while you are on that row and never shows again on this device (not even
   back on that row); one at a time; never in the working-mode HUD.
5. **History**: ⋯ → History starts with "Stretches and measurements" (each stretch you ended with
   its rows, each length you measured), then the counter's day-by-day diary.
6. **⋯ items carry ids** (`data-menu="knit-all-charts"` …) so tours can point at them; the stable
   selectors are in my API doc §4 for shell-ux's knitting tours.

### E16: 3D "Whole piece" on real patterns (viewer driven by `App.__viewerQa` in a walk)
| pattern | Whole piece | caption | working part clear? |
|---|---|---|---|
| Patons boyfriend L | pieces board, not assembled | "All the pieces · cannot tell what Shape Neck is" | yes: header "Back · Row 1 · 0 / 85" |
| Bernat raglan M | pieces board, not assembled | "All the pieces · cannot tell what Part 1, Part 2 are" | yes: "Part 1 · Row 1 · 0 / 38" |
| Interweave socks (Time Traveler) | not reached: the book import did not finish in the walk (the New project sheet needs the pattern tab; my walk does not pick one) | | |
Honest (it says it cannot assemble and why) but no real sweater assembles: the board needs part
names the engine does not give ("Part 1", "Shape Neck"). For knit-engine / data (diagram): name
Bernat's yoke parts; treat "Shape Neck" as part of Front. The caption's words ("cannot tell what
Shape Neck is") are counter-ux's; plainer: "Shown side by side: the app could not tell where Shape
Neck goes".

### Intarsia (Cascade "Ultra Pima Intarsia Lovers Jacket")
Parts Body / Sleeves ×2 / I-Cord Trim / Skirt; **no chart found** (the hand-drawn skirt chart, as
knit-charts reported), so no colour strip or bobbin list to check on a real fixture; no gauge read,
so every stretch says "Until it measures 8½ in · add the gauge (part editor) for an estimate"
(honest). "RS?" on every row (knit-engine). Bobbin blocks remain asserted on the synthetic chart only.

### First ten minutes (sample, then a real pattern)
Checked: the sample's brim stretch introduces itself on its first round and never again (knit-ui.test group 13,
asserted: same row again, next row, back to the first row); a lone BOR marker gets no intro (it has no
counts to explain); the other intros (shaping, repeat position, panels, chart chip, marker counts) are
built the same way but were not each walked on a real pattern this round. On a short phone the stretch
card sits below the stitch button and counter-ux's "📏 I’m at the length · 5 cm" copy rides under
the line, so the intro inside the card is a scroll away there.

### Re-walk after knit-engine's fixes
Not yet: `docs/wave-l/api/knit-engine.md` has no new entries for the 57-sts count, the second-side
shaping or the colour yoke's chart names at the time of writing. My guards cover the first and
third (nothing wrong is shown); the second side shows an honest open count stretch.

## Left, ranked by harm to a maker
1. Engine: the colour yoke's border rows are not linked to their charts (no band on a real
   stranded yoke yet); the boyfriend's second neck side has no shaping card.
2. No real sweater assembles in 3D (pieces board with an honest reason).
3. The intarsia chart is not found, so bobbins are untested on a real fixture.
4. Text inside my sheets is not contrast-measured (same colour pair as the measured 5.03:1 low).
5. Built-in templates do not show stretches / markers / charts.
6. The Interweave sock book cannot be walked by my tool without picking its pattern tab.

## Decisions for the coordinator
- The stretch tag wording "In this stretch: row N" (counter-ux's ask) is live; tests re-worded.
- The yarn-colour chip shows on the chart's first row (and on a part's first row) only.
- Calibrations the knitter makes are stamped `by: 'you'`; a measured picture grid is not redrawn
  with mark lines.
- Intros are kept per device in the knitting craft settings (`introSeen`), outside undo; a backup
  carries them, so a restored phone does not repeat them.

## Round 3 (2026-11-24/25)
1. **Words**: every "Import the PDF again (⋯ → Import pattern)" is now "Add the PDF again (⋯ → Add
   your pattern)" (chart sheet, chart list, materials).
2. **Shared helpers**: every Undo toast goes through `ctx.undoToast` (stretch end / plan / reopen,
   I measured, row gauge, mirrored rows and the new twin part (two-step Undo), the chart's yarn
   colours, the row marks you set on a picture chart (Undo restores the old marks)). Milestones:
   `def.milestone(ev)` speaks knitting ("Heel turned! On to the gusset.", "Heel flap done! Time to turn
   the heel.", "Sleeve 1 of 2 done: on to the second sleeve.", "A pair of socks!", "Back done! Next:
   Front.", "Off the needles!"; null elsewhere = the shell's words); a stretch of 40+ rows ended is a
   `ctx.milestone({ kind: 'stretch', celebrate: 'piece' })`.
3. **Templates show the features** (`js/app-knitting.js`, mine): **Socks** is now Cuff and leg /
   Heel / Gusset and foot / Toe, each ×2: the leg and the foot are "work until it measures"
   stretches (I'm at the length), the gusset places markers and its decreases are a resolved repeat
   ("repeat 2 of 10 · rnd 1 of 2"), the heel turn counts as short rows, the toe repeats. **Hat** is
   Brim and body (two stretches: 5 cm rib, 15 cm body) + Crown. Each stretch ends its part, so no
   row number depends on how long the knitter made the leg. Asserted (group 15). Found on the way:
   an unlabelled sentence after an unlabelled "Rep last 2 rnds …" line is read as part of it (the
   foot stretch swallowed the gusset repeat); the templates now start such a line "Next rnd: Knit.
   Rep this rnd until …" (for knit-engine: the reflow joins them).
   Sweater, Shawl, Blanket keep their numbered rows (their repeats already show the repeat position).
4. **counter-ux's slim copy**: the button keeps `knit-stretch-go`; the card's text always reads
   "… measures <length> · …" (a hidden " · " separator after the title; asserted with counter-ux's
   own regex: "15 cm").
5. **"Whole piece" caption** — `assembledCaption` is in `js/app.js` (counter-ux), paste-ready:
```js
    // wave L (knit-ux): a part the app cannot place, said plainly
    var cm = /^cannot tell what (.+?) (is|are)$/.exec(String(A.reason || ''));
    if (cm) return { name: 'Shown side by side', detail: 'the app could not tell where ' + cm[1] + (cm[2] === 'is' ? ' goes' : ' go') };
```
   (before the last `return` in `assembledCaption`; crafts.test's own board caption case keeps its words).
6. **Re-walk** of the Boyfriend and the saddle cardigan: not yet — `docs/wave-l/api/knit-engine.md`
   still shows no fix for the 57-sts count, the second neck side or the colour yoke's chart names
   (last changed 2026-11-19). My guards keep the wrong values off the screen meanwhile.

## Round 4 (2026-11-25): re-walk after knit-engine's fixes (api/knit-engine.md §4–9)
Walked through the real app again (New project → Knitting → the PDF → size → Save, rows with +):

| pattern | before | now |
|---|---|---|
| Patons boyfriend L, Shape Neck | 2nd side an open "Until you have 4 sts", no card | join row 10 sts, "First: With RS facing, slip center 19 … sts onto a st holder", then the shaping card again: rows 13–16 = 9, 7, 6, 4 (≈, worked out by the app) |
| boyfriend "Whole piece" | "cannot tell what Shape Neck is" | caption now "Shown side by side · the app could not tell where Shape Neck goes" (counter-ux took the wording); still a board until counter-ux merges `Part.knitPiece` |
| saddle cardigan Back | "57 sts at the end" (hidden by my guard) | "67 sts at the end" shown (the guard stays for any total that disagrees with the needle) |
| saddle cardigan Right Front | not offered | "↔ Write it out from Left Front, mirrored" (from `Part.mirrorOf`); an unread mirror part says "Work as Left Front, reversed: the pattern gives Right Front no rows of its own". The offer is now its own class (`.knit-mirror-offer`, order 3) so counter-ux's "+N more" never folds this part's way in |
| colour yoke 42" | "▦ even until 16 rnds of" | "▦ Lower Body · row 1 of 16" … "row 16 of 16", colours per round ("teal 1 · grey 2 · teal 1 · grey 2 · longest float 2"); Lower Sleeve linked too. Round 1 "count unknown" (engine, known: the "? why" says so) |
| Red Heart toe-up socks | "48 rounds" target | "Until you have 48 sts" / "I have 48 sts"; heel rows repeat "repeat 2 of 12 · row 1 of 2"; **Whole piece: "The whole sock · every part joined, in the order you knit it"** |
| intarsia jacket | "add your gauge" | stitch gauge read, no row gauge printed: the card now says "the pattern gives no row gauge: add yours in the part editor for an estimate"; still no chart found (hand-drawn), so bobbins untested on a real fixture |

Also this round: the stretch intro fits a count stretch ("… until it reaches the length (or the
stitch count) the pattern asks for, then tap the big button"); the repeat intro quotes the real tag
("New: “repeat 2 of 12 · row 1 of 2” says …"). The templates keep "Next rnd: Knit. Rep this rnd
until …" (knit-engine fixed the swallowed repeat; the label reads naturally, so it stays).

**For counter-ux (`js/app.js`, the RS / WS chip):** `sideInfo.source === 'inferred'` (knit-engine §6)
is a side the app worked out. Paste-ready in `updateKnitWidgets`:
```js
      var why = si.side
        ? knitSideWord(si.side) + (si.source === 'you' ? ' (set by you)' : si.source === 'parity' ? ' (counted from the pattern)' : si.source === 'inferred' ? ' (worked out by the app: the plain purl rows are the wrong side)' : ' (the pattern says so)')
        : 'side not known';
```
and give the chip a "≈" or dashed style for `inferred` like `parity`.

Known and still open in the engine, said on screen: the colour yoke's round 1 has no count ("count
unknown · ? why"); its "K 1 rnd, dec …" round is read as a note; knitting row taps still rebuild 3D.
The saddle Back's second stretch ("When back measures 14" from beginning") estimates 61 rows from the
stretch's start, not 14 in minus what is knitted (knit-engine: `untilInfo` "from beginning").
Fresh-eyes knitter (docs/wave-l/testers/knitter.md): empty when I read it; nothing to fix yet.

### Round 4, continued (after the resume)
- knit-ui.test settled at 194 / 0 (the "First:" join-row line shows; asserted). All seven suites
  green: knit-counter 413, knits 509, knits.journey 102, knit-chart 162, crafts 407, workmode 251.
- **Knitter tester, item 1** (`testers/knitter.md` §1): "In this stretch: rnd 6" was read as round 6
  while the next line said "Next · Rnd 8". The tag now reads **"Rnd 6 · 5th of this stretch"** with
  5 rounds done: the round counted like every other number on the screen, the stretch's own count
  as an ordinal (looked at: sample, 375×812). The tester's other items so far are the import check
  (wrong size's numbers), the size heading, the stitch readout and screen-reader names: shell-ux /
  counter-ux / knit-engine, not mine.
- **Row notes on the stable row key**: ⋯ → Note on this row now saves to the shared row notes
  (`Store.addRowNote(…, { key: Store.knitRowKey(part, row) })`), so the 📌 strip shows it and it
  stays on its row when a stretch is ended or re-planned; an older overlay note on that row moves
  across on save. My chip now shows only the other piece's note (Sock 1 → Sock 2) and older notes.
  Asserted (shared note, with key).
- **Saddle Right Front**: the mirror offer is `.knit-mirror-offer` (order 3, never folded) and works
  from `Part.mirrorOf`; walked: "↔ Write it out from Left Front, mirrored" on the Right Front.
- **Intarsia**: walked again: "the pattern gives no row gauge: add yours in the part editor".
- Pieces / roles: the toe-up sock assembles ("The whole sock"); the boyfriend is still a board until
  counter-ux merges `knitPiece` (the caption says why). Short rows in the log and "until there are
  48 sts" (shown as "Until you have 48 sts" / "I have 48 sts") are as the engine gives them.

## Release blocker: the stretch card on crochet garments (2026-11-25)
- `AppKnitting.paintStretchCard(project, part, { extra, patternTag })` (api/knit-ux.md §3b, with the
  paste-ready mount for js/app.js): paints knitting's stretch card for any part where
  `Store.isPhasePart(part)` (crochet with `rowPhases`), returns the card or null. Crochet words
  ("row" / "round" in full from `Store.partWorkMode`), no knitting gauge offer after "I measured",
  `knit-stretch-go` and "measures <length> ·" kept for counter-ux's slim copy. Knitting's own
  counterPaint is unchanged.
- Asserted (knit-ui group 16): the card paints on a crochet rowPhases part; no "knit" / "needle" /
  "rnd" in its words; tag "Row N · Mth of this stretch"; no target while open; "I’m at the length"
  gives the row target back; one Undo reopens it; an older crochet project (no rowPhases) gets none.
- Knitting unchanged after crochet-engine's gate edits: knit-counter 413, knits 509, knits.journey
  102, knit-chart 162, knit-ui 204, all 0 failed.
- Looked at (scene `crochet`, mounted as §3b shows): 375×812 Stardrop Night, 320×568 Pixel Wyrm:
  the tag "ROW 4 · 2ND OF THIS STRETCH" reads beside "ROWS DONE 3"; counter-ux's slim copy
  "📏 I’m at the length · 13 in" rides under the line; the card wraps with nothing clipped.

## Round 5 (2026-11-25): the knitter tester's findings that are mine
| tester # | what she saw | done |
|---|---|---|
| 11, W13 | "IN THIS STRETCH: RND 6" beside "NEXT · RND 8" | already "Rnd 7 · 6th of this stretch" (round 4); the HUD and the counter say the same |
| 14, W14 | ending a stretch on the wrong side is not caught | "I’m at the length" asks once when the line says "ending with a WS (RS) row" and the last row worked was the other side: "End on a wrong-side (WS) row? … Knit one more row first … / End it anyway"; flat rows with a known side only. The card's title also says it: "≈ 18 rows to go · end on a WS row" |
| 29 | Pixel Wyrm cuts "ending with a WS row" | the card's title now carries "end on a WS row", in the HUD too; the clamp of the pattern line itself is counter-ux's (ask below) |
| 5, W9 | mirrored Left Front: "ending with a RS row", "on next WS row" badged SAME; "same as Back to end of shoulder" | any unchanged line that names the side a stretch ends on or the side a row falls on ("next WS row") is "mirror this yourself"; a "beginning of <x> shaping" turned into "end of <x> shaping" keeps the pattern's words, to mirror yourself; the counter's warning says how: "Reverse the shaping on this row yourself … Shaping at the beginning of a row goes to the end (k2tog ↔ ssk), and a bind-off at the beginning of a RS row moves to the beginning of a WS row." |
| 28 | landscape working mode hides "I’m at the length" | in working mode the card is its title and big button only (the sub, "Use ≈", "I measured" stay on the counter); looked at 812×375: the button shows |
| 32 | could not find how to link sock 1 and sock 2 | "⇄ Knit both socks at once?" on the first rows of a part made twice and not yet started on its second piece, and ⋯ → Working → Knit both at once; one plain question, then Sock 1 + Sock 2 linked (Undo) |
| 33 | panel chip "Open the charts" shows written rows only | the sheet offers "See the charts on their pages" when the pattern's chart pages were kept |
| counter-ux | "Stretch done" toast carried a whole row of text | "Stretch done: 24 rows. Next: row 25 (Shape armholes)" |

Waiting on knit-engine (not landed when I wrote this; my side is ready): size-only lines hidden
(she saw other sizes' lines under hers) — the engine marks them, counter-ux hides the notes; "change
needles" before the row it belongs to — the engine puts it on `Line.leadNote` and my "First:" line
shows it; "Work Chart X" rounds counted — the chart chip comes from the store's `chartInfo` and needs
nothing from me. Re-walk of the Flying Trapeze sock, the Northern hat and the Red Heart cardigan is
due when the engine lands.

Not mine, for their owners: #24 / #27 (counter-ux: raglan "Before the repeats" readout; 320×568
working-mode buttons), #29 (counter-ux: the pattern line in the HUD truncates; please wrap or
show "More"), #30–31 (shell-ux: red "YOUR SIZE", chip `aria-pressed`, Cancel after a read PDF),
W1–W8, W10–W12, W15–W17 (knit-engine).

**"Whole piece" on the Boyfriend now assembles** (counter-ux merged `knitPiece`), but its caption
says "The whole pullover · the pieces sewn together" while the assembly's own reason is "the pieces
did not meet (9.7 sts at the side seam)". Paste-ready for `assembledCaption` (js/app.js):
```js
    if (A.kind === 'sweater-flat' && A.reason) return { name: 'The whole pullover, roughly', detail: 'the side seams do not quite meet yet (' + String(A.reason).replace(/^the pieces did not meet \(|\)$/g, '') + '): a stretch still open, or a count the app could not read' };
```

Suites at the end of round 5 (one run mid-way went red everywhere while knit-engine's knits.js had a half-saved `lastAny`; re-run once it settled): knit-ui 213, knit-counter 413, knits 509, knits.journey 102, knit-chart 162, crafts 413, workmode 267, all 0 failed. The re-walk of the Flying Trapeze sock, the Northern hat and the Red Heart cardigan waits for knit-engine's round (its API doc had no new section yet).

## Round 6 (2026-11-26): knit-engine round 2 and round 4 wired, re-walk
Wired (each asserted in knit-ui.test groups 18–19):
- `Line.otherSizeNotes`: out of the row, under one closed "For other sizes (N): skipped for you".
- `Line.leadNote` "First: …" (already); `Line.thenNote`: "When this is done: Change to larger
  needles and proceed in pat …" on the row / stretch it follows (Boyfriend Back rib, Northern hat rib).
- `Part.proseWhy` + workable prose parts: "The pattern writes Right Front as sentences (mostly
  sentences: 4 instructions come before …), so the app gives it to you step by step"; "Step 1 of 5"
  with the sentence, **Step done** (one Undo each, her place kept in `craftData.proseAt`), Back a
  step, All the steps.
- `stretchInfo.endCount`: "85 sts · 88 at the end"; `untilInfo.beforeWhy` copied into the card:
  "≈ 58 rows in all … · less the ≈ 22 rows of Back (already worked: counted)".
- "Work Chart X to end of chart": an unread chart's stretch says "Until the end of Chart III · the app
  could not read this chart, so it cannot count its rows" with **I finished the chart** (no "I measured").
- `chartInfo.panels[k].fromPart`: "Carried on from Front: the panel keeps going where it left off".
- `Part.alternatives` / `Store.chooseAlternative`: "Which heel flap? The pattern gives a choice here;
  work one of them, not both." with one button per option (the store's default first), asked until
  she says which (`craftData.altSaid`, no undo step); then "✓ Traditional heel stitch · change" on
  the part's first rows and ⋯ → Working → the question; Undo puts the other option back.
- `lineInfo.pattern`: "Row 6 · 2nd of this stretch · Box st pat row 2 of 4".
- Mirror: the old assertion is now "never 'same as Right Front' on a line naming a side" (the engine
  flips RS ↔ WS surely, "worked out by the app").
- Also: the pair offer names the thing ("⇄ Knit both socks at once?" on a part named "Flying Trapeze
  Socks"); shell-ux's menu pass: "Note on this row" left the ⋯ (one home for notes: Placing, as
  crochet; the 📝 chip keeps the other piece's note), "Stretches as their own rows" with its state
  on the line below.

Re-walk (real app, real + button; pictures 375×812, 320×568, 812×375, read):
| fixture | the screen | the pattern | verdict |
|---|---|---|---|
| Flying Trapeze 8" | rnds 1–44 "▦ Chart · row k of 44"; rnd 45 "all other sizes: Work Rnds 5-24 once" with chart row 5; heel flap at row 65, "stitch 0 of ≈ 34" | rnds 45–64 = chart 5–24, flap at 65 on 34 | right |
| Flying Trapeze 5" (toddler) | flap at row 45, "≈ 30" | flap at 45 on 30 | right |
| Northern mitten | "Repeat 1 of 12 · stitch 0 of 4" on the 48-st rib, stretch "48 sts at the end" | cast on 48 | right |
| Northern hat | rib stretch + "When this is done: Change to larger circ…"; Hat (continued) rnd 3 "▦ Chart III · row 1 of 45", tag "1 of 42", "↕ 42 rounds", rnd 44 "carries on in Shape Crown"; crown 112 → … | Chart III, 42 rounds | counted, but the chart chip says "of 45" beside "of 42" |
| Boyfriend L Back | "85 sts · 88 at the end", "When this is done: Change to larger needles…" | rib on 85, 88 after | right |
| Boyfriend L Back (continued) | "Box st pat row 1 of 4", "≈ 58 rows in all … less the ≈ 22 rows of Back" | ≈ 58 more | right |
| Boyfriend L Front | rib stretch "85 sts · 93 at the end" | cast on 85, 93 after | right; side "RS?" on the rib |
| Red Heart cardigan 36" Right Front | opens on "Bind off 7 (8, 9, 10, 10) sts at beginning of next row" | rib first; the bind-off is last | still wrong (engine §12 not reached on this fixture) |

## Round 7 (2026-11-26): verification through the real New project sheet
Changes: the row / round word comes from `Store.rowWordAt(part, row)` (a sock's leg says Rnd, its
flap Row); a prose part's steps join the PDF's wrapped lines and put a heading in front of its step
("Shape Neck: Bind off 3 (3, 4, 5, 5) sts …"), leave out the reader's "Sizes:" lines, mark her size's
number in each step, and stay above the stitch button on a short phone; no "↕ 6 rows" chip on a
prose part; a chart as wide as a whole fraction of the round says "×4 around". The walk tool can
answer a choice and Undo it from the toast (`&alt=1`) and open every "See the check" (`&check=1`).

The knitter tester's 17 wrong things, as seen on screen now:
| # | where | now |
|---|---|---|
| W1 | Flying Trapeze 8", rnds 45–64 | **fixed**: rnd 45 "all other sizes: Work Rnds 5-24 once", chart row 5; flap at row 65 |
| W2 | Red Heart Right Front row 1 | **fixed**: given as its text, step 1 "Cast on 35 (39, **43**, 47, 51) sts." → rib → neck → shoulder (36" and 44") |
| W3 | Northern hat Chart III | **fixed**: rounds 3–44 = Chart III rows 1–42, each with its colours ("A 7 · B 1 · A 14 · B 1 · A 7 · ×4 around"), 120 sts |
| W4 | Boyfriend Front start | **fixed**: rib "85 sts · 93 at the end", RS / WS alternating |
| W5 | Boyfriend Back rib end | **fixed**: "85 sts · 88 at the end" |
| W6 | Boyfriend Back (continued) | **fixed**: "≈ 58 rows in all … less the ≈ 22 rows of Back" |
| W7 | Bernat check, size M | **fixed**: 80, 88, 128, 128, 30, 46, 72 "size M" |
| W8 | Bernat check, Part 1 rows 2–6 | **still wrong**: "Row 2–6 · 54" (the purl rows are 38 / 46 / 54) |
| W9 | Red Heart Left Front mirrored | **fixed in the mirror** (RS ↔ WS flipped, "worked out by the app"; asserted); not walked on Red Heart, whose front is now prose |
| W10 | Northern mitten | **fixed**: 48 sts, "Repeat 1 of 12" |
| W11 | Flying Trapeze flap count | **fixed**: "≈ 34" (8"), "≈ 30" (5") |
| W12 | two heel flaps | **partly**: one part now (no second flap part), but the "Which heel flap?" choice did not reach the project through the New project sheet (the part has no `alternatives`); the question works on a part that carries them (asserted) |
| W13 | stretch numbering | **fixed**: "Rnd 7 · 6th of this stretch" |
| W14 | ended on the wrong side | **fixed**: asked once ("End on a wrong-side (WS) row?") |
| W15 | needle changes after the row | **fixed**: "When this is done: Change to larger needles …" / "First: …" |
| W16 | lace border marker bar 1 \| 113 | **not re-walked**; the engine lists the marker bar across parts as not done |
| W17 | Bernat Neckband "No count printed" | **now not sure → right number, wrong words**: 72 (≈, worked out), still labelled "No count printed" though the pattern prints 68 (72-…) |

## Round 8 (2026-11-26): the four fixes closed by tests, walked on screen through the New project sheet
| fixture | the screen now | the pattern | verdict |
|---|---|---|---|
| W12 Flying Trapeze 8" (sock book) | at row 65 (the flap's first row): "Which one will you knit? The pattern gives two ways: either linen st or traditional heel st. Work one of them, not both; you can change it later. Until you pick, the rows shown are for linen stitch heel." · [Linen stitch heel] [Traditional heel stitch]; Traditional → row 65 "Row 1: (RS) *Sl 1, k1; rep from * across.", "✓ Traditional heel stitch · change"; change → Linen "Sl 1, *k1, sl 1 with yarn in front (wyf) …"; Undo → Traditional again | either linen st or traditional heel st | right |
| W8 Bernat M, Part 1 check | "Row 2 · 38", "Row 4 · 46", "Row 6 · 54" (≈); counter row 4 "stitch 0 of ≈ 46" | purl rows 38 / 46 / 54 | right (rows listed 1, 2, 4, 6, 3, 5, 7, 8: out of order) |
| W17 Bernat Neckband | check "✓ Round 1 · printed 72 · read 72"; counter "Repeat 1 of 36 · stitch 0 of 2", no "No count printed" | 68 (72-…) sts | right |
| W16 Japanese lace Border row 1 | marker strip "● m1 · 1 → m1" and "This row places more markers than the app could read, so the stitches between them are not counted here: follow the row’s words." | Sl1, pm, … pm, k1 (1 \| 112 \| 1) | right (honest, said) |

Changed (my files, each asserted in knit-ui.test): the choice is asked at the part's start and again
where the options' rows begin, not on every round between (it stays in ⋯ → Working); the engine's
statement becomes a question ("Which one will you knit?") with its words underneath and which
option is shown until she picks; both buttons equal (neither looks recommended). A marker row whose
markers were not all read (`markerInfo.incomplete`) hides any gap counts and says why.

Pictures (headless, read): r8-w12-ask-375.png, r8-w12-chosen-320.png, r8-w8-check-375.png,
r8-w8-counter-320.png, r8-w17-check-320.png, r8-w17-counter-375.png, r8-w16-375.png,
r8-w16-320.png (in my temp folder, scratchpad/knitux/png).

Seen on the way, not mine:
- js/app.js / the toast (shell-ux): after Undo of a change, the earlier toast "Working Linen stitch
  heel · Undo" stays up while the screen shows Traditional (r8-w12-chosen-320.png). When an Undo runs,
  close every toast whose step no longer exists (or the one it came from).
- engine / counter: row 65 (the flap) still carries the leg's note "Work Rnds 1-44 of chart once."
  under its line.
- js/checksheet.js: the per-row split lists rows 2, 4, 6 before 3, 5, 7: sort the check's rows by row number.
