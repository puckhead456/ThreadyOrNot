# Wave L — counter-ux report (crochet / knitting counter screen, working-mode HUD)

Status: round 1 done (2026-11-24); kept current after every step. API and the crochet benchmark
list: `docs/wave-l/api/counter-ux.md`.

Files: `js/app.js` (counter regions only, by Edit), `css/app.css` (new section "17c. Wave L
(counter-ux)" plus two clamp lines in 17b), `js/workmode.js`, `test/workmode.test.html`, NEW
`test/counter.shots.html`. `js/audio.js` untouched by me (the coordinator's silence change kept).
Crochet counting, numbering and parsing unchanged: patterns 1112 / patterns.fixtures 905 exact.

## Round 4, the knitter tester's items (2026-11-25)
45. Work in 3D at 320 × 568: the readout stack has a ceiling and scrolls, so the corner buttons are
    always whole (+ ROW was half cut off); asserted at 320 × 568 and 812 × 375.
46. An open stretch's "📏 I'm at the length · 4 in" rides in the Work in 3D foot, above the buttons,
    upright and on its side (it was clipped behind NEXT); the card's own button is then not repeated.
47. The HUD no longer repeats "stitch 0 of 93" under the big "0 / 93".
48. + and − are named in the part's word: "Complete round 12", "Back one round" (were "Complete row"
    / "Previous row" on round projects). The undo label "Finished row 4" on a round part is the
    store's (data).
49. Outside the repeats the readout counts without a size ("Before the repeats · stitch 2"): the
    engine's lead-in size was wrong on the raglan ("of 8" where the knitter knits 2).
Row numbering in working mode and on the counter is the same tag (the HUD mirrors the counter's
tag, knit-ux's "Row 30 · 28th of this stretch" wording on both).
Looked at: Boyfriend Back row 30 in Work in 3D at 320 × 568 and 812 × 375, Stardrop Night and Pixel
Wyrm, before and after.

## Round 5 (2026-11-26)
Baseline: workmode 267/0, crafts 413/0, knit-counter 413/0, knit-ui 212/1 (the mirror "same as"
case: knit-ux / knit-engine). End: workmode 269/0, crafts 413/0, knit-counter 413/0, knit-ui 212/1
(same, not mine).
50. Whole piece caption: "The whole pullover, roughly · the side seams do not quite meet yet (9.7
    sts at the side seam): a stretch still open, or a count the app could not read" when the
    assembly says the pieces did not meet (knit-ux's words).
51. Work in 3D: the pattern line wraps to its end (no clamp; the stack scrolls with a fade); the next
    line up to 3 lines. Looked at 320 × 568 in Pixel Wyrm and Stardrop Night on the Bernat Part 1 row 7:
    the whole "5th row: …" readable by scrolling, the four corner buttons whole.
52. Walked through the real counter (`?dump=` in test/counter.shots.html, rows 1–170 of the Caron M
    with "I'm at the length" on rows 34, 90, 130; the Patons mesh M Sleeves parts): the words match the
    engine. ≈ on every worked-out count (left sleeve 80 → 72 → 64; decreases 62 → 40; "Next 6 rows"
    68 → 84 then the printed 88), printed counts plain (88, 140, 69), the "same length as Right Sleeve"
    stretches shown as stretches, the left sleeve's "Rep 2 rows" as "repeat 2 of 3 · row 1 of 2", the
    mesh sleeve's 3-row repeat as "repeat 2 of 4 · row 1 of 3", and the sentence where the engine is not
    sure ("Work a further 14 (16-…) rows even in pat" on each of its rows, no count invented). For
    crochet-engine: that "Work a further 14 rows" line has no `rowEnd`, so the counter cannot say "3 of
    14" on it; the mesh "Next row … Rep last row" reads "repeat k of 82" (82 looks like the rows left, not
    the times).
53. The crocheter's "first tap after a sheet closes": tried with real input over the DevTools protocol
    (mouse and touch taps on the big number, closing "Go to a round" with Escape and with Cancel, then
    tapping again at once): every tap opened the sheet; focus is on the number after the close, as
    shell-ux said. Not reproduced, nothing changed.

## Round 7 (2026-11-26)
58. A knitting part's row word per row from `Store.rowWordAt` (knit-engine §16d) through the shared
    `rowWordAt` / `shortRowWordAt`, so the counter label, the pattern tag, the row buttons' names, Work in
    3D's cap and buttons, and the check table all say "Round" on the leg and "Row" on the heel flap of
    one part. Crochet unchanged (the store returns null for it).
59. A part named like its size group ("Flying Trapeze Socks · Flying Trapeze Socks") is said once.
Suites: workmode 277/0, crafts 417/0, knit-counter 413/0, knit-ui 229/0.

## Round 6 (2026-11-26)
54. "Work a further 16 rows even" says where in them: Caron M rows 42–57 read "Row 42 · row 1 of 16"
    … "Row 57 · row 16 of 16" (then "Row 59 · row 1 of 15" on the back neck), the pattern's sentence
    as the line, ≈ 140 on each (`lineInfo().span`).
55. A repeat to a length says "repeat k" alone: Patons mesh M sleeve rows 16–24 "repeat 2" … "repeat
    10" (was "of 82"); "of null" can never show.
56. The pattern sheet puts a needle change in its place: "First: …" before the row (`leadNote`),
    "When this is done: …" after the last one (`thenNote`); other-size lines are no longer in a row's
    notes (the engine moved them to `otherSizeNotes`, which the counter does not show).
57. The stretch's slim copy (counter and Work in 3D foot) adds what the stretch leaves:
    "📏 I'm at the length · 4 in → 101 sts" (`stretchInfo().endCount`; the big "0 / 93" stays the count
    during it). Boyfriend XL Front in Work in 3D at 320 × 568, Pixel Wyrm and Stardrop Night: the
    "3rd of this stretch" line wraps, the copy and all four corner buttons are whole.
Suites: workmode 274/0, crafts 413/0, knit-counter 413/0, knit-ui 213/1 (knit-ux's unread-part
wording, mid-edit; not mine).

## Suites (round 4 end, 2026-11-25)
workmode 267/0 · crafts 407/0 · knit-ui 213/0 · knit-counter 413/0 · patterns 1132/0 ·
patterns.fixtures 907/0 · xstitch-app 360/0 · sewing-app 282/0 · templates 159/0 · diagram 284/0 ·
diagram-model 526/3 (data / crochet-engine; see below).

## Suites (round 4, earlier)
workmode 260/0 · crafts 407/0 · knit-counter 413/0 · knit-ui 204/0 · patterns 1132/0 (crochet-engine's
garment additions; amigurumi assertions unchanged) · templates 159/0 · diagram 284/0 ·
diagram-model 526/3 (two 60 ms build budgets under load, and "round 1 counts 240 … got 188",
the garment parser's change: crochet-engine / data) · patterns.fixtures, xstitch-app, sewing-app: see
the final message.
The crochet stretch card is now knit-ux's own (`AppKnitting.paintStretchCard`, api §3b), mounted in
`#crochet-extra`; the copy built here stays only as the fallback for an older app-knitting.js.
Caron M walked at 375 × 812 and 320 × 568: row 32 "Row 32 · 1st of this stretch" + card + "📏 I'm at
the length · 13 in"; row 33 "2nd of this stretch"; "I'm at the length" → "Stretch done: 1 row" (Undo),
row 33 "Next 6 rows · 1 of 6" ≈ 68, row 34 "2 of 6" ≈ 72.

## Suites (round 3 end, 2026-11-25)
workmode 232/0 · crafts 392/0 · knit-counter 413/0 · knit-ui 189/2 (knit-ux's new "First:" lead
line, mid-edit) · patterns 1112/0 · patterns.fixtures 905/0 · templates 159/0 · diagram 284/0 ·
diagram-model 528/1 (60 ms build budget under load) · xstitch-app 347/0 · sewing-app 259/0.

## Suites (round 2 end, 2026-11-24)
workmode 213/0 · crafts 372/0 · knit-ui 182/0 · knit-counter 407/0 · patterns 1112/0 ·
patterns.fixtures 905/0 · templates 159/0 · diagram 284/0 · diagram-model 528/1 (the 60 ms build
budget at 61.4 ms under load, data's) · xstitch-app 342/0 · sewing-app 254/0.

## Suites (round 1)
| page | baseline (11-19) | now |
|---|---|---|
| workmode.test | 111 / 0 | **167 / 0** (+56, all mine: app-level groups in a 375 × 812 frame) |
| crafts.test | 309 / 0 | 362 / 0 (full run 11-24); a later run had 6 reds, all cross-stitch registration while xs-ux's `js/app-xstitch.js` was mid-save |
| knit-counter.test | 405 / 0 | 405 / 0 |
| knit-ui.test | 130 / 0 | 151 / 9 — knit-ux's work in progress (stretch card titles, chart picture sheet, not-read chip) and two BlobStore puts under load; none touches my code |
| xstitch-app.test | — | 301 / 0 |
| sewing-app.test | — | 192 / 2 (sew-ux's new wave L group, mid-work) |
| patterns.test | 1112 / 0 | 1112 / 0 |
| patterns.fixtures | 905 / 0 | 905 / 0 |
| templates.test | 159 / 0 | 159 / 0 |
| diagram.test | 284 / 0 | 284 / 0 |
| diagram-model.test | — | 529 / 0 (one later run 528 / 1: the 60 ms build budget at 61.0 ms under load) |

## What a maker sees now that they did not
1. **The instruction is never hidden.** A long knitting tag ("STRETCH · ROW 28 · REPEAT 15 · ROW 2 OF
   2") left the instruction 0 px wide on the Patons boyfriend (counter and working mode); the tag now
   wraps above it. The instruction is never cut to one line (it was, at 320 × 568 with a colour
   change: "5. Sc in…"); three lines on a tall phone.
2. **"More ▾" / "Next ▾" under the pattern line**: open shows every word of the row and its notes,
   plus the next row with the size marked ("Next · Row 8 · 8th row: (WS). Cast on 16 (18-**18**-…)"),
   "same as this round", "Last: this is the last round of Body", "Then: Wings 2 of 2, from rnd 1".
   Stays open row to row until closed. On a short phone (≤ 700 px) only "More ▾", and only when the
   row really is cut short.
3. **"ROUNDS DONE"** over the big number (it was "ROUND" over "4" while the line said "RND 5"); the
   working mode's own words. Row bar "4 of 10", 15 px, full text colour.
4. **Stitch readout in a maker's words**: "Repeat 3 of 20 · stitch 2 of 4", "Before the repeats ·
   stitch 1 of 1", "After the repeats · stitch 2 of 2" (was "Before group 1 · stitch 0 of 1"). Same
   numbers as `Store.groupAt`. Counting groups of the project's group size keep "Group 2 of ≈ 3".
5. **Undo says what it undid**: "Undone · back to 4 rounds done", "stitches back to 3", "back on
   Wings", "the alert is gone" (toast + screen reader).
6. **Finishing a part points at the next one**: "Body complete ✓ · next: Wings" + "Go to Wings"
   (next unfinished part after it, same size), announced.
7. **Every part chip shows its progress**: a 3 px bar inside the chip's foot; its accessible name says
   "4 of 10 rounds done" / "piece 2 of 2 · …" / "done".
8. **Working mode**: "− RND" beside "+ RND" (the bare "−" read as a second −1); title, notes and next
   row wrap (Pixel Wyrm cut them to "Keyring · B…", "Colour change t…", "6. Sc in eac…"); the four
   buttons fit 320 px; **Options → "✋ Buttons on the left"** swaps the corners for a left hand
   (every craft's working mode, remembered on the device); "tap = 1 sts" no longer shown.
9. **Chips never fight for one line**: with more than three small chips, the reference ones (terms,
   notes, yarn, pick up, mirror, not read) fold behind "+N more" (per row; the HUD mirrors it).
10. **"count unknown" explains itself** ("? why": no printed count and nothing before it counted;
    your taps are kept).
11. **⋯ → Working → "Go to a round"** ("Set where you are, or tap the big number").
12. **Alerts: "＋ Stitch 3 (where you are)"** in one tap, and a line saying an alert buzzes on every
    round of the part.
13. **History reads like a diary**: "Today · 14 rounds done", then "**Body** · rnds 3–14 · 12 rounds ·
    10:02–11:15" (was one line per row with a timestamp, up to the history cap).
14. **Row taps paint first**: the 3D piece follows one frame later (see Measured).

## Round 2 (2026-11-24): what a maker sees now
15. **Short phones and sideways**: the whole stitch button is above the bottom bar at 320 × 568,
    375 × 640 (knitting cards showing), 375 × 812 and 812 × 375 (asserted). Chips and cards step
    below the button on short screens; sideways the screen splits in two, the button pinned on the
    right, the row card and the instruction on the left.
16. **"Go to a round" asks "Which round are you on?"** and says "So 4 rounds are done of 10";
    "Count rounds done instead" flips it; both mean the same place.
17. **Targets say where they came from**: "4 of 10 · from the pattern" / "≈ worked out by the app" /
    "set by you" (data's `Store.targetInfo`), on the counter and in the part editor.
18. **Notes on a round**: 📌 Placing → "A note for a round" (pre-filled with the round you are on),
    the part's round notes with Remove + Undo, then the part-level box. On that round the counter
    shows "📌 Place the eyes 6 sts apart" under the line (and working mode, and it is announced).
19. **No wait after a row tap**: the 3D piece moves at once with `setDone` and rebuilds in idle time;
    a run of 20 quick row taps rebuilt 0 times (measured: 20 `setDone`, 1 pending idle rebuild).
20. **"I'm at the length · 4 in"** sits under the row card wherever the stretch card is below the
    button (knitting), so the primary action of an open stretch is always on screen.
21. Knitting rows with one counting group read "stitch 0 of ≈ 7" (was "Group 1 of ≈ 1"); at 320 px
    "+ marker" is never swallowed by the "? why" badge's hit area.
22. The current part's chip scrolls into view (the boyfriend's Sleeves sat off the right edge).
23. Undo off the counter uses the store's words ("Undone · added a note to round 2 of Wing") and the
    toast offers Redo.
24. Working mode for every craft: `swatch` colour chips in readout cells (xs-ux); sideways, a short
    readout hands the chart the full width under it (xs gallery stitch mode at 812 × 375 and
    1280 × 800 looked at: the chart now fills the width under the readout); a readout column taller
    than its room scrolls so a third hint never hides behind Next (sew-ux's case, asserted); no stray
    foot strip when there is no next line.

## Round 3 (2026-11-25): what a maker sees now
25. **Undo is the shell's `ctx.undoWithWords()`** (store's sentence + Redo, the same in every craft);
    the counter's own sentence only where the store has no words.
26. **3D after a row tap is pushed on the tap** when the last push was cheap (< 12 ms; data's
    incremental model): panda row tap median 3.7 ms with the 3D; a knitting part (boyfriend, ≈ 12 ms
    builds) still uses `setDone` + idle rebuild.
27. **3D detail level per phone**: the one-second self-check runs once, 1.5 s after the first piece
    is on screen (or on the viewer's first open), off the tap path; the counter's piece follows
    Settings → "Simple view for 3D" (`Diagram.quality.onChange`, remount when needed); the viewer has
    its own "Looks slow? Use the simple view" switch.
28. **A short, wide stitch button lays the number left and the piece right** (the tester's "20 px bee
    sitting on STITCHES" on the 3-size bee).
29. **The readout leads with the stitch**: "stitch 3 of ≈ 15 · group of 10: 1 of ≈ 2" (the tester read
    "Group 1 of 2 · stitch 1 of 6" as the pattern's structure on an "inc x6" round).
30. **A line for a run of rounds says where in it**: "RND 13 · 2 of 3" on "12-14. Sc in each st".
31. A note the PDF wrapped reads as one sentence ("Add safety eyes (see photo) and start stuffing").
32. **Sideways, the part chips ride at the top of the right half** (always on screen, asserted); the
    size tabs are a scroll below the instruction.
33. **The target's source on short screens**: "4 of 10 · pattern", and a tap on the bar's label says
    the whole sentence ("… the 10 is from the pattern").
34. "Whole piece" caption: "Shown side by side · the app could not tell where Shape Neck goes".
35. Round notes on knitting rows carry the knit-engine's stable row key (`Store.knitRowKey`), and the
    notes list shows the row each is on now (`knitRowFromKey`).

Tester items not mine (for shell-ux): the toast sits over the −1 / Work in 3D / reset row for a few
seconds; the tour names two homes for itself (⋯ › Help and Settings); the counter tour card quotes
"Group 2 of 3 · stitch 4 of 10" (now "stitch 13 of 24 · group of 10: 2 of 3"); the PDF picker accepts
PDF only though the words promise a picture; Save imported all three sizes and opened on Keyring.
For the parser (no owner this wave): side notes appear twice in the pattern sheet.

## Round 4 (2026-11-25): what a maker sees now
36. **Crochet garments on the counter** (crochet-engine §1, §3, §4, §5; walked: Caron cuff-to-cuff
    M, rows 1 → 8 → 10 → 32 → "I'm at the length" → 33, at 375 × 812 and 320 × 568):
    - row 32 is the stretch: tag "In this stretch: row 1", the line "Cont even in pat until work
      from beg measures 13" …", the card "≈ 1 row to go" with "I'm at the length", "Use ≈ N",
      "I measured" (knit-ux's words via `AppKnitting.ui.stretchText`, same classes and actions;
      `AppKnitting.paintStretch` is used as soon as knit-ux exports it), "📏 I'm at the length · 13
      in" in reach on every screen; after it, row 32 is "Next 6 rows · 1 of 6", ≈ 68 → ≈ 72 …;
    - row 10: "ROW 10 · REPEAT 2 OF 12 · ROW 1 OF 2", the 1st row's own text, and the sentence as
      the note ("The pattern: “Rep last 2 rows 11 times more.”");
    - "Shape Sleeve row 3 · ROWS DONE · M" (the section and its own row; not shown when the section
      is the part itself);
    - ≈ on every row whose count was worked out (`currentTargetInfo().computed`: "Next 6 rows").
    Amigurumi: none of it (no phases); the bee's counter is as before.
37. **The stitch button has one inside** whenever the piece is on: caption and number in the left
    46 %, the piece on the right, "tap" under the number (never through it), gone after the first
    count; the number does not move between states; the instruction keeps two lines' room so the
    button does not jump between rounds (asserted). Pixel Wyrm's "2 of 2 · piece 1 of 2" wraps
    under the bar instead of squeezing it.
38. **One unit word**: the working-mode cap, − and + all use the word of the row being worked;
    the check table names each line with the counter's word for it (`relabelCheckRows`).
39. **The readout says what the hands do**: "inc 3 of 6 · stitch 5 of 12" on "inc x6", "Inc in each
    st", "sc2tog around"; written repeats as before; elsewhere a plain "stitch 13 of 42". The buzz
    grouping still buzzes, but is never words.
40. **One name: "Work in 3D"** (agreed with shell-ux §19) on the button and in the session's
    announcements; the button is there even with the 3D piece off.
41. Whole piece: parts sharing a `knitPiece` are merged with their role (Boyfriend: 3 pieces, not 8;
    the 8-socks Time Traveler assembles as "The whole sock"). The Boyfriend still falls back to the
    board: "the front and the back are not the same length" (open stretches have no length yet —
    for knit-engine / data). The Bernat raglan: "this construction is not put together yet"
    (DiagramGeo has no top-down yoke).
42. A side the app worked out reads "≈ WS" (dashed) and says "worked out by the app".
43. The pattern sheet shows a note once (under its row) and joins a plain line the PDF broke
    ("64 (64-…) hdc. Place first set of markers at each end of last row.").
44. Options in Work in 3D: "Start from" (was "Way up").

## For the owner of `js/checksheet.js` (shell-ux), paste-ready
I relabel the counter's check rows myself (`relabelCheckRows`), so nothing is needed for the
counter. For every other caller, in `fromCountReport` (crochet-engine §6):
```js
        var w = l.workedIn === 'rows' ? 'Row' : (l.workedIn === 'rounds' ? 'Round' : Word);
        var label = w + ' ' + l.row + (end > l.row ? '–' + end : '');
```
in place of `var label = Word + ' ' + l.row + …`.

## For shell-ux
- The first tap swallowed after a sheet closes (the tester, twice): not reproduced headless; the
  sheet close / focus return is the shell's.
- The tour still calls the button "Work in 3D" (right) and its readout card should quote
  "inc 3 of 6 · stitch 5 of 12" / "stitch 13 of 42".

## For knit-ux
- Please export `AppKnitting.paintStretch(p, prt, si, word, host)` (host = `{ extra, patternTag,
  patternText }`) so a crochet part gets your card exactly; until then the counter builds the
  same card from `ui.stretchText` + `endStretch` / `useEstimate` / `openMeasureSheet`.
- The stretch-done toast is long ("Stretch done: 0 rows. Next: Next 6 rows: Ch 6. 1 hdc in 3rd ch
  from hook. 1 hdc in each of next 3 ch. *1 hdc …"): the row name alone would do.

## For knit-engine / data
- Knitting row taps still rebuild 3D (~12 ms; the counter pushes on the tap under 12 ms, else
  `setDone` + idle).
- Boyfriend Whole piece: front and back "not the same length" while their stretches are open.

## The friendliness bar (counter screen, part list / editor, viewer, working-mode HUD)
| # | | Evidence |
|---|---|---|
| 1 First look | met | big + and the stitch button are the strongest; "ROUNDS DONE"; shots 375 × 812 all fixtures |
| 2 Words | met (better) | F2, F5, F6, "tap = 1 sts" gone; "count unknown" explained |
| 3 Honesty | met | ≈ / ≠ / ? why badges all explain; ≈ on targets from lengths kept |
| 4 Touch | met, one gap | toggle has a 44 px hit area; HUD buttons ≥ 56 px; gap: at 320 × 568 the stitch button is below the fold (F11) |
| 5 Never lose work | met | everything on the counter is undoable and now says what came back |
| 6 Feedback | met | pressed states unchanged; row tap 3 ms to paint |
| 7 Finding things | met | ⋯ grouped (shell-ux's helper); Go to a round added under Working |
| 8 Reading | met | contrast ≥ 4.5:1 for every counter colour in all six themes (table below); wraps, never "…" on the line or HUD title |
| 9 Everyone | met | names on every new control (`aria-expanded`, `aria-pressed`), part progress in names, announcements on row / part / undo only, left-hand layout |
| 10 Consistency | met | the hand toggle and wrap rules live in the shared engine |
| 11 Help where you are | partly | tour cards unchanged (shell-ux); the new toggle says what it does |
| 12 Fast | met | stitch tap 0.7–1.5 ms median; row tap 3 ms (was 57–75 ms with 3D on a 300-round part) |

## Parity table (crochet side)
The benchmark list is §1 of `docs/wave-l/api/counter-ux.md` (34 details: where am I, what do I tap,
mistakes, parts and celebrations, honest detail, working mode). Knitting runs on the same screen and
has all of them, plus its own (RS/WS, markers, stretches, charts, short rows).

## Frictions found walking (first-time crocheter / knitter) and what I did
| # | Where | What I expected / what happened | Done |
|---|---|---|---|
| F1 | boyfriend Back row 30 (375 × 812) | instruction invisible: the tag took the whole line | tag wraps |
| F2 | bee Body rnd 5 | big "4", line "RND 5": which round am I on? | "ROUNDS DONE" |
| F3 | raglan row 7 | "Knit to…" — where is the rest? | More ▾ in place |
| F4 | any row | what's next? only in working mode | Next ▾ |
| F5 | raglan, sock cuff | "Before group 1 · stitch 0 of 1" | "Before the repeats · stitch 0 of 1" |
| F6 | Undo | "Undone" — what did it undo? | says it |
| F7 | finishing Body | "Body complete ✓" — where now? | next part + Go |
| F8 | part chips | which parts are started, how far? | progress bar + name |
| F9 | working mode | "−" next to "−1" | "− RND" |
| F10 | working mode, Pixel Wyrm | title / notes / next row cut with "…"; + RND off screen at 320 | wrap; tighter buttons |
| F11 | 320 × 568 | the stitch button sits below the fold (the page scrolls) | not fixed: working mode is the small-phone answer |
| F12 | sock in working mode | "· tap = 1 sts" | hidden unless > 1 |
| F13 | knitted row, no total | "count unknown" — why? | "? why" sheet |
| F14 | "I'm actually on row 37" | only by tapping the number (no cue) | ⋯ → Go to a round |
| F15 | alerts | typing stitch numbers I just counted | "＋ Stitch N (where you are)" |
| F16 | history | a timestamp per row, hundreds of lines | days and runs |
| F17 | left-handed in working mode | + RND under the right thumb only | ✋ Buttons on the left |
| F18 | sock cuff, tap-a-repeat on | "Tap = 1 repeat (1 st) · hold = 1 st" on the edge stitch | "Here a tap = 1 st · on the repeats a tap counts a whole repeat" |

## Measured
- Tap-to-paint (`test/counter.shots.html?demo=big&row=150&measure=1`: 300 rounds, live 3D on; each
  tap's synchronous work plus a forced layout, headless Chrome, machine shared with other workers):
  stitch tap median 0.7–1.5 ms, p95 1.4–3.2 ms; **row tap median 3.0–3.3 ms, p95 3.9–5.7 ms** (was
  57–75 ms, p95 71–101 ms: the model build alone is 22–28 ms in `Store.diagramModel`, the rest
  `setModel`; now both run one frame after the paint). Patons boyfriend row 30: stitch 5.8 ms
  median, row 20 ms (before the deferral).
- Contrast (text colour against the first opaque background behind it), lowest per theme:
  Pelican Town Spring 4.53 (stitch number on the stitch button), Stardrop Night 4.54, Harvest 4.53,
  Night Fury 7.14, Fire & Blood 6.27, Pixel Wyrm 5.90. Every probe (big number, label, bar label, tag,
  line, notes, More ▾, stitch number / caption / readout / bar, part chips, +, Undo) ≥ 4.5.

## Looked at
Headless (CDP device metrics; my scratch tool outside the repo) through `test/counter.shots.html`
with real imports: bee (3 sizes), panda, Caron cuff cardigan (L), Bernat top-down raglan (L), Patons
boyfriend (XL), 8-socks Time Traveler cuff. 375 × 812, 375 × 640, 320 × 568, 812 × 375, 1280 × 800;
Stardrop Night, Pixel Wyrm, Pelican Town Spring; counter, More open, working mode (portrait,
landscape, Pixel Wyrm 375 and 320), part editor, ⋯ menu, history, 3D viewer.

## For the owner of `js/app-knitting.js` (knit-ux)
- The stretch tag "STRETCH · ROW 28" sits over a big "29 rows done" (working row 30): the tag's row
  number reads as a third number. Suggest "Stretch · its row 28", or the row only in the card.
- If you add a reference chip, give it `data-rank="7"` (or one of the folded classes) so it folds.

## For the owner of `js/tour.js` (shell-ux)
- The counter tour's "Groups and targets" card quotes "Group 2 of 3 · stitch 4 of 10": still right for
  counting groups; a row worked in repeats now reads "Repeat 3 of 20 · stitch 2 of 4". One sentence
  could say both. A card for "More ▾" (`#pline-more-btn`, optional) would introduce it once.

## Left, ranked by harm to a maker (after round 2)
1. The idle 3D rebuild still costs 50–70 ms when it runs (after the taps stop); a stitch tap that
   lands in that idle slice waits. The build itself is data's (`Store.diagramModel` ≈ 25 ms,
   `setModel` the rest).
2. Round notes are tied to row numbers only: knitting's stable row `key` (stretch renumbering) is not
   passed yet, so a note on a stretch row can move if the stretch is re-planned.
3. Sideways, the left column scrolls under the row card on parts with long instructions and size
   tabs (the tabs are a scroll below the instruction by design).
4. The "From the pattern" line is hidden on screens ≤ 700 px tall (room); it stays in the part editor.
5. Knitting engine numbers seen on the walk: the Patons cabled yoke's stretch reads "until it
   measures 45 in · ≈ 292 rows" (knit-engine), the stretch tag's own row number beside "rows done".

## Measured (round 2)
- Row taps on the 300-round part with live 3D: median 2.7–3.2 ms, p95 3.7–4.0 ms; 20 row taps →
  `setDone` 20 times, 0 rebuilds during the run, 1 idle rebuild pending after.

## Decisions for the coordinator
- I changed the counter's label to "ROWS / ROUNDS DONE" (words only; the number is unchanged).
- The hand preference is per device (localStorage), not in backups, as BUILD.md allows for a
  per-viewer convenience.
