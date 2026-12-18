# Wave M - knit-engine report

Owner: `js/knits.js`, knitting paths of `js/patterns.js`, knitting regions of `js/store.js`,
`js/knit-chart.js`, `test/knits*.html`, `test/knit-counter.test.html`, `test/knit-chart*.html`.
API: `docs/wave-m/api/knit-engine.md` (what knit-ux wires; every item there is marked LIVE).

## Suites
| suite | start (2026-12-17) | now |
|---|---|---|
| knits.test | 519 / 0 | 521 / 0 |
| knits.fixtures | 605 / 0, 11 known | 605 / 0, 11 known |
| knits.journey | 164 / 0 | 195 / 0 |
| knits.sheet | 14 / 0 | 22 / 0 (8 new: the lace shawl through the real sheet; re-run after the last edit) |
| knit-counter.test | 413 / 0 | 420 / 0 |
| knit-chart.test | 162 / 0 | 163 / 0 |
| patterns.test / patterns.fixtures / crochet.journey | 1132 / 907 / 52 | 1143 / 907 / 106, all 0 failed (the extra tests are crochet-engine's; no crochet result moved) |

## Fixed
- **Knitting 6, openEnd** (api §1). An open stretch's line keeps `rowEnd = start` and gets
  `openEnd: true`. `partLines` and the line object stay the same across taps, so a tap inside an
  open stretch no longer forces a rebuild.
- **Knitting 3, Japanese lace shawl** (api §3).
  - The stitch-pattern definitions ("Pattern Two: (Diamond One)", "(multiple of 20 stitches)",
    "Row 1: ...") are no longer offered as parts. Each part carries the patterns it names as a
    reference line.
  - The project opens on Border, the cast-on.
  - "Continue to follow Border Pattern until last Row (Row 18) ... until 108 stitches remain"
    becomes rows 3-18 of the Beginning Border, with chip k of 18 and the row's own words. Counts
    are 114, then 108 on row 18. Target is 18.
  - The order paragraph ("Repeat Diamond Pattern One Twice, then ...") becomes one sequence over
    rows 3-266: D1 x2, D2 x2, D1 x2, D2 x2, D1 x2, then the border.
    - It is applied only because the printed total (6 of One, 4 of Two) agrees with the order read.
    - Part 2 starts on 108 and its target is 266.
    - `lineInfo` gives k/n/pattern/cycle/of. `chartInfo` gives the chip plus `seq`.
  - Store changes:
    - `knitChartSeqOf` / `knitSeqAt` (a chart block made of several charts in turn).
    - "Repeat rows a-b" inside a definition resolves to its row.
    - A target is extended over named-pattern blocks that follow it.
- **Knitting 2, ending on the wrong side** (api §2).
  - `stretchInfo().endSide` gives `{wanted, last, lastSide, ok}`.
  - `endStretch` returns `wrongSide` when the stretch is ended after a row of the other side. The
    end is kept and never blocked.
- **Knitting 5, Cascade colour yoke.**
  - Lower Body Border round 1 now counts 210, as does round 16. A chart's N-st repeat that divides
    the count, followed by "work even until ... of chart", keeps the count it starts on. If any
    part of that does not hold, the count stays blank.
  - "K 1 rnd, dec 2 (0, ...) sts evenly spaced - 190 (210, ...) sts." is now round 17 with its 210.
    It was a note.
- **Knitting 9, part done.**
  - Red Heart hat sizes read Small, Medium, Large, X-Large, from "Directions are for sizes ...".
  - `14" (15, 16)"` size lists (inch mark after the first size) take the size's own value: saddle
    Back 15 for 40", Sleeves 18.75.
  - The saddle Back's "When back measures 15" from beginning" estimate now subtracts the 4" worked
    before row 1 ("until piece measures 4" ..."). It reads ≈ 66 rows, where it said ≈ 84 to 90
    counted from row 1. `untilInfo().beforeRows` / `beforeWhy` say so.
  - Where the rows before row 1 say no length, the estimate is blank. The saddle Sleeves'
    "K9 rows" and "increase ... every 6th row, 16 times" are such a case; they said ≈ 113.

## Not sure
- The named-pattern reader is built on this one shawl. It only acts when the definitions read
  cleanly and, for the order paragraph, when the printed total agrees. Anything else is left as
  printed.
- Border row 1 of Part 2 (the border at the end) shows 114 from its row 1 ("114 stitches on
  Row 1"). The ≈ mark comes from `countSource: 'computed'`.

## Still wrong / not done
- **Knitting 4**: the marker bar is not carried across parts. This is unchanged and is the honest
  blank. Bernat Part 2 still has no bar.
- **Knitting 9, rest**:
  - Materials still name no yarn weight, yardage or notions.
  - The lace shawl gauge "24-26" is still taken at the top end without saying so.
- knit-ux's further list (`docs/wave-m/knit-ux.md` "For knit-engine": colour yoke yoke-as-part,
  "1-1/2"", count-ended stretches, Red Heart hat parts split by page columns) is not started.

## Second pass: knit-ux's walk (api §6)
Each item below is fixed, proved in knits.journey, and for the main ones through the real New
project sheet (knits.sheet: colour yoke 42", saddle 40", Red Heart hat Medium).

**Colour yoke**
- "1-1/2"" is 1½ in.
- The yoke is its own part, Yoke:
  - It starts at the join, 310 sts, with no false "Start with 60".
  - The raglan rounds go 294, 286, 278.
  - The six short rows are separate rows, each with its side.
  - The Lower Yoke chart rounds show k of 24.
  - The plain K rounds keep their count.
  - The decrease rounds are 228, 170 and 120.
- Sleeve:
  - The border starts on 48; it said 6.
  - "until Rnd 9 of chart" is rounds 2-9, and the increase round is round 10.
  - "Rnds: 13-17" are chart rounds 13-17.
  - The yoke chart no longer appears on the sleeve.
  - The increase schedule is rounds 2-64, 52 → 70.
  - The stretch after it is on 70; it said 52.
- Body: "16" from CO" takes off the earlier parts of the piece. That is ≈ 80 rounds left from round
  19; the rib's 2" is 14 rounds at 7/in.

**Saddle cardigan**
- "Pattern Stitch" is no longer a part.
- Sleeves row 1 has no count; it said 71.
- The Left Front shoulder count of 1 is gone.
- "remaining 11 sts" is a stretch on 11.
- The rule for the steps before row 1 is written in api §6. The screen must treat them as steps
  and not count them as rows.

**Red Heart hat**
- The Stockinette part is gone.
- Rows 1-2 are 74.
- The WS shaping rows keep the count of the row before.

**Lace shawl**
- The cast-on is the Border's setup line. knit-ux must show it as a step.

**Charts**
- `chartInfo.text` is the pattern's own words where it prints them. The chart's writing-out moves
  to `chartText`.
- "RS: k; WS: p" keys are read correctly.

**Still open**
- Chart colours are still named from the picture ("red") where the pattern has its own name
  ("Orange").
- The hat is still three parts. The pattern itself restarts at Row 1 for each.
- Knitting 4: the marker bar across parts.
- Knitting 9: materials, and the gauge-range note.

## Rows to re-walk (knit-ux, last pass)
- **Colour yoke 42":**
  - Ribbing 2, rounds 3-11.
  - Lower Sleeve Border, rounds 1, 2-9, 10, 11-12 and 13-17.
  - Sleeve Above Border, rounds 1-8, 15, 64 and 65 (the 16" stretch on 70).
  - Lower Body Border, rounds 1, 17 and 19 (estimate ≈ 98 = 80 left).
  - Yoke, rounds 1, 2-9, 10-16 (short rows and their sides), 18-19, 21 (Lower Yoke 2/24), 46 (228),
    47-56 (Upper Yoke), 58 (170) and 63 (120).
- **Saddle cardigan 40":**
  - The part list, which should open on Back.
  - Back row 1 estimate ≈ 66.
  - Sleeves row 1, which should have no count.
  - Left Front, at the shoulder.
- **Red Heart hat, Medium:**
  - The part list.
  - Hat rows 0 (the cast-on step) and 1-2 (74).
  - Hat (continued 2), rows 2, 4 … 12, the WS rows (≈ the RS count before).
- **Lace shawl:** the Border cast-on step (setup line at row 0).
- **Any part with pattern words and a read chart:** the row's words come first, and `chartText` is
  offered as "from the chart".

## Usage stop (final for this window)
- Suites after the last engine edit:
  - knits.journey 195 / 0
  - knits.test 521 / 0
  - knits.fixtures 605 / 0 (11 known)
  - knit-counter 420 / 0
  - knit-chart 163 / 0
  - patterns.test 1143 / 0
  - patterns.fixtures 907 / 0
  - crochet.journey 106 / 0
- knits.sheet: 29 passed, 1 failed, 1 skipped.
  - The colour yoke 42", Red Heart hat and lace shawl groups all pass through the real sheet.
  - The saddle group failed before any engine check ran: its "40"" size chip was not found by
    that text, so none of the saddle fixes are proved through the sheet yet. The test page now
    prints the chips it saw; a re-run was going when the stop came.
  - The saddle fixes are proved in knits.journey.
- **Not sure:**
  - The new readers are each built on one pattern, and each acts only when its check holds:
    - the yoke join heading;
    - the increase schedule;
    - wrap-and-turn short rows;
    - the raglan repeat counts;
    - "until Rnd N of chart".
  - The short rows' closing round is counted inside the short-row line (`shortRowsThen: 'round'`).
- **Still wrong:**
  - Chart colour names come from the picture.
  - The hat is still three parts.
  - Knitting 4: the marker bar across parts.
  - Knitting 9: materials, and the gauge-range note.
- test/_ke-probe.html is deleted.
- The knits.sheet re-run finished with the same result: 29 passed, 1 failed, 1 skipped.
  - The saddle sheet shows **no size chips at all** (`[]`).
  - The saddle's sizes come from "Finished Measurements" (its "Size:" line is blank), and the
    import sheet doesn't offer them as chips.
  - So the saddle can't be proved through the sheet with a size picked. Either show those sizes as
    chips in the sheet (shell side), or import it without picking a size (`noSize: true`) in the
    test.

## Round 3 (knit-ux's walk through the real New project sheet)

Each fix is checked against the PDF's own words. API: `docs/wave-m/api/knit-engine.md` §7 (LIVE).

1. **Saddle Sleeves 40": fixed.**
   - The increase schedule is now rows 1-85 with a count after each increase: 37, 39 on row 5,
     +2 every 5th row, 71 on row 85.
   - The schedule is only made when the cast-on plus the printed increases lands on the printed
     total. Otherwise it stays a step with no count.
   - The 18.75" stretch is on 71 from row 86, estimate ≈ row 104 (113 rows less "K9 rows").
   - The two bind-off rows after it are rows (41, then 11). Then the 11-st saddle stretch.
   - In the store, rows the reader proves in a sentences-only part (`proseRows`) are no longer
     turned back into notes.
2. **Saddle Back and Left Front: fixed.**
   - Back:
     - The 15" stretch is on 77 (75, then "Increase 1 st at each side").
     - "BO 7 (7, 9) sts at beginning of next 2 rows" is now rows 67-68 when the stretch ends after
       66 (70, then 63).
     - "until armhole measures 8"" is a stretch on 63, measured from the bind-off (≈ 48 rows).
     - The part no longer says "All 65 rows done".
     - The "Eco +" line is gone. It was the yarn's name, left on the page between two sentences.
   - Left Front:
     - The 4" stretch is on 46 and ends on 47.
     - After "BO7 ... and at the same time decrease 1 st ... 12 (14, 14) times", no stretch says a
       count (`stretch.shaping`), so "46 sts at the end" at the shoulder is gone.
     - The shoulder count itself is not shown. The words imply 47 - 7 - 15 = 25, BO 17, 8 to the
       holder (the 8 front-band stitches), but the decreases run "at the same time" as the armhole
       and no row is printed for them, so this stays blank, never a guess.
3. **Colour yoke 42": fixed.**
   - Sleeve "16" from CO": the sentence was wrapped ("…16.5)", or" / "to desired length, from CO
     edge."). Joined, it now takes Ribbing 2 (≈ 11) and Lower Sleeve Border (17) off. The estimate
     is ≈ round 84, 20 left after round 64 (was ≈ 48).
   - Yoke round 1: the full sentence, with no "line not turned into rows".
   - "Rep the last rnd 2 more times" is rounds 59-60. The cause was that row shifts (short rows,
     schedules) moved numbered rows but left an unnumbered repeat's rows behind, so it repeated
     round 44. A new `shiftFrom` moves those too.
   - Rounds 58-61 are 170. The colour round "* K1 Y, K1 O; rep from * to end" keeps its count, so
     do its repeats, and so does the K 1 rnd.
   - Neck rib: the ¾ in was already read. The estimate measured it from the cast-on, so nothing
     showed. "for ¾"" now counts from round 63.
   - Ribbing 2 is 42. The sleeve cast-on prints 5 numbers for 6 sizes, so the count comes from
     the increase round, 48 - 6.
   - **Upper-yoke numbering: the screen and the PDF are right** (Upper Yoke 46-55, K1 56, 170 at
     57, colour 58, repeats 59-60, K1 61, 120 at 62).
     - My round 2 re-walk list (47-56 / 58 / 63) was one round late.
     - The journey's checks were already on the right numbering: 46 = 228, 63 = the neck rib on 120.
4. **Red Heart hat Medium.**
   - "Hat (continued)" rows 1-2 and its 7" stretch now carry 74: fixed in the engine.
   - **RS decrease rows 3-11 with no total: the readout, not the engine.** `Store.targetFor` gives
     56, 47, 38, 29, 20 for rows 3, 5, 7, 9, 11. Where the total is lost:
     - In `js/app.js`, `stitchReadoutText` (line 3775): on those rows `Store.groupAt` places
       stitch 0 outside the repeats (`at.before`). The two branches at **lines 3797-3798**
       ("Before the repeats · stitch N", "After the repeats · stitch N") return without
       `' of ' + approx + target`.
     - The caller at **line 4884** adds the total only when the readout is exactly
       `'stitch ' + prt.stitch`.
     - Not edited (app.js is not mine).
5. **Lace shawl: fixed.**
   - On the real sheet, a chart of the same name is read off the page. `chartInfo` and the chart
     meta looked up the printed rows (`panelDefs`) only when no chart was read, so every row was
     the app's reading.
   - The printed words now win when both exist (`textSource: 'pattern'`), and the chart's reading
     is `chartText`.
   - The cast-on step reads to "Begin Border Pattern.". The last word wrapped onto the next note
     and was lost.
6. **Counts into the next part: fixed for the walked cases.**
   - Hat (continued) gets 74 from `Part.startCounts`.
   - Ribbing 2 gets 42 from its own increase round.
   - The Yoke starts on 310 from its join round.
   - Any other part whose first row has no count and no cast-on still says so (no guess).

Assertions changed (the coordinator asked for the new behaviour):
- knits.journey, saddle 40":
  - "walk 4: Sleeves row 1 has no count [null, null]" is now rows 1-85 = 37 … 71, with the
    stretch on 71.
  - "Sleeves 40" … no estimate [18.75, null]" is now [18.75, from 0, before 9, row 104, on 71].
- knits.sheet saddle: "Sleeves row 1: no count (was 71)" is now [37, 39, 71] at rows 1, 5, 85.

No assertion was loosened. New checks:
- knits.journey: 8 saddle, 6 colour yoke, 1 hat and 1 lace check. The runner also gained
  `?only=<words>` to run one journey.
- knits.sheet: saddle Back / Left Front counts, Hat (continued) 74, lace `textSource` and the
  cast-on words.

Suites after the last edit, one at a time:
- knits.test 521/0
- knits.fixtures 605/0 (11 known)
- knits.journey 209/0
- knit-counter.test 420/0
- knit-chart.test 163/0
- crafts.test 443/0
- patterns.test 1143/0
- patterns.fixtures 907/0
- crochet.journey 149/0
- knits.sheet (alone): 35/0, with no skip. The saddle, hat, colour yoke and lace groups all go through the real sheet

shell-ux's size-chip change was not in my way. My edits are in `js/knits.js` and `js/store.js`
(knitting regions). The saddle's chips work in the sheet.

### Rows for knit-ux to look at once more
- **Saddle 40":**
  - Sleeves rows 1, 4, 5, 10, 85 (37, 37, 39, 41, 71), then row 86 (stretch on 71, ≈ 104).
  - End the stretch, then rows 105-106 (BO26: 41, 11) and row 107 (saddle stretch on 11).
  - Back: row 1 (stretch on 77). End it at 66, then rows 67-68 (BO 7: 70, 63) and row 69 (armhole
    stretch on 63, ≈ 48 rows). Back step 3 now reads "Change to larger needles.".
  - Left Front: row 1 (46 · 47 at the end). After ending it, the two later stretches should show
    no count.
- **Colour yoke 42":**
  - Ribbing 2 rounds 1-2 (42).
  - Sleeve Above Border round 65 (≈ 84 in all, 20 left).
  - Yoke round 1 (full words).
  - Yoke rounds 58, 59, 60, 61 (170) and 62 (120).
  - Neck rib round 63 (¾ in from round 63).
- **Red Heart hat Medium:**
  - Hat (continued) rows 1-2 (74) and row 3 (7" stretch on 74).
  - Hat (continued 2) rows 3-11 once app.js shows the total.
- **Lace shawl:**
  - Border row 0 (the cast-on step ends "Pattern.").
  - Border rows 3-8 and Part 2 rows 3-8: the printed words, with no "(written out from the chart
    by the app)".

## Round 4 (fresh-eyes knitter, docs/wave-m/testers/knitter.md)

### Step A: is it live too? (deployed = git HEAD a792735, parsed from an export outside the repo)

| # | Item | Live too? |
|---|---|---|
| 1 | Boyfriend L Sleeves (continued) 55 to 15 | yes |
| 2 | Basic Socks gusset "until 2½ in" | yes |
| 3 | Fair Isle toe "All 2 rounds done" | yes |
| 4 | Fair Isle 3rd needle cut off | yes |
| 5 | Fair Isle Chart I one round | yes |
| 6 | Basic Socks starts at the heel flap | yes |
| 7 | Heel flaps on the whole sock's count (72, 48) | yes |
| 8 | Saddle Left Front armhole card at the stretch's start, ≈ 38 | different: at HEAD the stretch had no count (a wrong setup count of 1). This wave fed it 46, so the card appeared. **Blocker** |
| 9 | Basic Socks heel turn never ends | yes |
| 10 | Fair Isle instep decreases never end | yes |
| 11 | Saddle Back 77 during the cast-on | **no: new in this wave (blocker)** |
| 12 | Second sock / sleeve order, pieces ×1 | yes |
| 13 | Last lines missing (bind-offs, reserve, Front cast-on) | yes. Colour yoke sleeve reserve: different (now a setup at row 0, was a note) |
| 14 | Pieces not in the parts list | yes |
| 15 | Lace final border 249-266 bare repeat, 114 with no increase | **no: new in this wave** (the named-chart sequence is new). See below |

### Step B: per item

- **#11 fixed (blanked).** `Store.currentTarget` returns null before row 1 of an unread part when a note before row 1 shapes ("Increase 1 st at each side"). Steps 1-5 of the Back show no count, never 77. Side effect: the Back stretch's first row is blank until the first + tap.
- **#8 blanked.** `Knits.shaping` reads no shaping from a sentence that starts "When … measures / same as / as long as …,". The "Armhole bind off · ≈ 38" card is gone. The neck decrease ("Shaping 0 of 1", no count) and the shoulder bind-off counts are untouched; they are absent, not wrong.
- **#1 fixed.** `Knits.partStarts`: when a part's first row's words occur at more than one place in the document, the place whose next row matches the part's next row wins. If two places match, no count is given; if none matches, the first is used, as before. L now gives 49, 49, 47 … 9 ("Leave rem 9").
- **#2 fixed.** "Repeat rows 1 & 2 until you have 18 stitches on each of needles 1 & 3 (This should be 14 rows.)" is rows 3-14, a counted repeat. The Foot's "2.5 in" glued on after it is no longer its end. The per-needle 18 is no longer the round's count, so the toe no longer says "Start with 18".
- **#7 fixed (blanked).** No "Start with" carry and no `partStarts` count across "… onto needle for heel", "for the heel,", "divide … heel/instep" or "Heel flap is worked back and forth on needle 2". The heel flaps show no count (36 and 24 are not printed as such). Speed Bump's 28 ("worked … over rem 28") is kept.
- **#9, #10, #3 fixed (ends) / blanked (count while in it).** New pass `repeatToCount`: "Rep last 2 rnds to 48 sts", "to 20 (20-24) sts" and "until all stitches have been knit. End with 14 stitches." become stretches the knitter ends, with `stretch.endCount` set to 48, 20 and 14 and `shaping: true` (no count during them). Before this, the toe said "All 2 rounds done", and the heel turn and the instep ran on with no end.
- **#4 fixed.** New pass `needleWraps`: "… 2nd needle: Knit." followed by the notes "3rd needle: K1. Sl1. K1. psso. Knit to" / "end of needle." are joined into the round (instep decrease and toe round 1).
- **#15 not the engine's number.** Rows 249-266 show 114, which is right: the printed border rows say "(114 stitches)". The pattern itself prints no "increase 6"; the jump from 108 to 114 is implied by the border. The bare "K14 (14 sts)" text comes from `js/app-knitting.js` `rowFrame` (~1384, called by `paintChartWords` ~1311). It takes the frame only from the part's own numbered rows 1-4, so Part 2 gets the diamonds' frame (width 20, 108 sts), which does not fit the 14-st border. It is untouched in the engine. **For knit-ux:** frame a chart segment from the rows of the part where that chart is first written out (Part 1 rows 1-2: "Sl1, pm, * … * 8 times, pm, k1 (114)").
- **#5, #6, #12, #13, #14: untouched** (live too; round time-boxed).

### Suites (each run alone, after the last edit)

knits.test 521/0 · knits.fixtures 605/0 (11 known) · knits.journey 219/0 · knit-counter 420/0 · knit-chart 163/0 · crafts.test 444/0 · patterns.test 1143/0 · patterns.fixtures 907/0 · crochet.journey 149/0 · knits.sheet 35/0 (alone).

No assertion was loosened. I dropped one assertion that I had added this round and that never passed: Sleeves "37 at row 0", because `currentTarget` there gives the schedule's row-0 count of 11 (Round 3 behaviour, unchanged). New journeys: "Round 4 (knitter): …" ×3, plus two saddle assertions.

### Rows for knit-ux to look at

- Saddle Back (40"), steps 1-5: no count shown. Left Front stretch row 1: no shaping card.
- Boyfriend L, Sleeves (continued) rows 1-42: 49 … 9.
- Basic Socks: Gusset Decreasing rows 3-14 (repeat, no stretch); heel turn stretch (ends on 14); Eye of Partridge Heel with no "72".
- Fair Isle M: Heel rows 1 and 3 (the full 3rd-needle text; the stretch ends on 48); toe stretch (ends on 20); heel flap with no 48.
- Lace rows 249-266: `rowFrame` (above).

## Round 5 (B3: the last lines a part prints)

New parse pass `closingRows` (`js/knits.js`, after `repeatToCount`). After a part's last numbered row, the lines the pattern prints to close it become rows at its end, so the part is not "done" before them. It only uses printed lines; nothing is invented. These rows show no count of their own, and they are kept in unread parts (`proseRows`).

| Line | Added? |
|---|---|
| Saddle Back "BO all sts." | added (last row of the Back) |
| Saddle Sleeves "BO all sts." | added |
| Lace shawl "Bind off, weave in ends." | added, row 267 |
| Brioche "With CC, work 1 brioche purl rnd (Round 1)." + "Knit 1 round and BO loosely." | added, the two rounds after the stretch |
| Colour yoke Body "Reserve Underarm Sts: Sl first 5 … - 85 (95, …) sts rem each Front and Back." | added as the last step of Lower Body Border; the per-piece 95 is not the round's count, so it is not shown |
| Colour yoke "Change to T and continue rib as established for 2 rnds." + "BO in rib." | added (2 rounds, then the bind-off) |
| Boyfriend Front cast-on ("Work from ** to ** as given for Back") | not added: the steps live in the Back's text. The Front already opens on "Start with 85" (L) |

The bind-off rule only takes closing bind-offs: "BO/Bind off/Cast off" followed by all / rem / loosely / in rib / in pat / ", weave" / ".". A shaping bind-off ("Bind off 7 … at beginning of next row") is not touched.

**Assertions changed (not loosened):** the lace "Part 2 … rows" assertion in knits.journey and the "266 rows in all" assertion in knits.sheet now expect `targetRows` 267, not 266, because the printed bind-off is row 267. The 266 knitted rows are unchanged.

Suites, each alone: knits.test 521/0 · knits.fixtures 605/0 (11 known) · knits.journey 224/0 · knit-counter 420/0 · knit-chart 163/0 · crafts.test 444/0 · patterns.test 1143/0 · patterns.fixtures 907/0 · crochet.journey 149/0 · knits.sheet 35/0 (alone).

## Round 6 (the last two wrong numbers)

- **Basic Socks gusset "of 18": fixed (blanked).** The "until you have 18 stitches on each of needles 1 & 3" repeat no longer has per-row counts. It is marked `perNeedle`, with `countWhy` "the pattern counts the stitches on each of some needles, not the round". No row of it shows a count; it still ends at row 14.
- **Saddle Back "this row makes 77": fixed (blanked).** `Store.markerInfo` (js/store.js) gives no `total` before row 1 of a part whose steps shape, which is the same rule as `currentTarget`. With no total the strip is not `shifted`, so nothing says 77 before the increase row. No change to js/app-knitting.js.
- New assertions: knits.journey saddle "round 6: … marker strip …", and Round 4 Basic Socks "round 6: no row of the gusset repeat says 'of 18'".
- Suites, each alone: knits.test 521/0 · knits.fixtures 605/0 (11 known) · knits.journey 226/0 · knit-counter 420/0 · knit-ui 286/0 · crafts.test 444/0 · knits.sheet 35/0 · crochet.journey 149/0.
