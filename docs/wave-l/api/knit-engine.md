# Wave L API: knit-engine (`js/knits.js`, `js/knit-chart.js`, the knitting regions of `js/store.js`)

Consumers: knit-ui / knit-ux (`js/app-knitting.js`), counter-ux and shell-ux (`js/app.js`).
Everything is knitting only: crochet parts never get these fields, and no existing return shape
changed (new data is in new fields). Feature-detect everything (`if (prt.notRead) ...`,
`if (Knits.sample) ...`). Status per item: **LIVE** (green, asserted) or **designed**.

---

## 1. What the reader could not number, on the part (LIVE)

`Store.splitSections(text, 'knitting')` sections, and the parts `Store.importPatternSections`
makes from them, now carry (absent when there is nothing to say; saved, loaded and backed up with
the project; a re-import that reads the part fully drops them):

| field | shape | show it as |
|---|---|---|
| `unread` | `true` | a piece whose instructions are all prose (Cascade saddle cardigan "Back", "Left Front"): the part's `patternText` is the pattern's own words; the counter has no rows for it. Say "The app could not turn this piece into rows: here is the pattern's text" and show `patternText`. Never invent rows. |
| `notRead` | `[sentence, ...]` (≤ 40) | instructions inside a part the reader did not number ("Work in Rib pattern for 6 rows. Change to St st and work even until ..."). A collapsed "Not counted by the app (N)" list on the part, each sentence as printed. |
| `refBlock` | `{ from: 'Back', lines: [...] }` | "Work from ** to ** as given for Back.": the block it stands for (cast-on, rib rows), stars removed. Show it as a quoted block before row 1 ("As for Back: Cast on 85 sts. 1st row …"). The part's numbering is NOT changed (row 1 stays what it was: every saved project keeps its rows). The line that says it also has `Line.refBlock`. |
| `startCounts` | `[n|null per size]` | internal: the count the part's first row starts on when its own text does not say (`Knits.partStarts` at import; passed to the parse as `startCount`). Boyfriend L "Shape Neck" starts on 43, so its "Turn" row is 10 and its AT SAME TIME shaping is numbered (§2). Never taken across pieces: only a part that goes on from the one before it ("(continued)", "Shape …", "Divide …", heel / gusset / foot / toe …), never a piece with its own cast-on or a `refBlock`. |

`Line.leadNote` (wave K, LIVE in the parse, now reaches the counter unchanged through
`Store.lineInfo(prt,row).line.leadNote`): on a "Join yarn to rem sts" row, the sentence before it
that puts the centre stitches on a holder. Show it above the row's line ("First: With RS facing,
slip center 21 sts onto a st holder.").

## 2. "AT THE SAME TIME" shaping as numbered rows (E19, LIVE)

A count-ended stretch the reader can close from its shaping sentence (`Line.stretch.open ===
false`, `rows: N`) is no longer dropped: it becomes N numbered rows where it is worked, and the
rows after it move on. On those rows `Store.lineForRow(prt, row)` is the shaping line with:

```
line.block        = { rows, start, end, shaping: true }
line.counts       = [count after each row]   (countsFrom = start; targetFor reads them)
line.shapingRows  = [{ row: k (1-based in the block), delta, count, changes: [{ what: 'neck'|'raglan'|..., delta }] }]
line.countSource  = 'computed'
line.countWhy     = 'worked out by the app from 10 sts and the shaping sentence'
```

Rows with no shaping keep the count before them. When the schedule cannot be worked out exactly
(no start count, unreadable, a printed end it does not reach) only the last row carries the
printed end count. Mark these counts ≈ / "worked out by the app" with `countWhy` as the why.
Proof: boyfriend L Shape Neck rows 2–5 = 9, 7, 6, 4 (research F23), row 6 "P4".

## 3. Parser additions

- `Knits.partStarts(docText, parts, sizeCount)` → `[null | [n|null per size]]`, `parts` =
  `[string | { text, name, continues?, refBlock? }]`. The document is parsed once per size.
  (`Knits.partStart(docText, partText, size)` from wave K is unchanged.)

## For shell-ux (`js/app.js`)

- `Knits.title(text)` (wave K, LIVE) is the project name source for a single-pattern import: the
  printed title, or null (book, nothing title-like): fall back to the file name. app.js 4195
  already calls it.

---

# Wave L round 2 (2026-11-25): all LIVE, asserted in the suites named

## 4. Wrong numbers removed (knits.test "never a confident wrong number"; knits.journey "Saddle cardigan")

- A row's or stretch's stitch count is the whole row or nothing. Never read as a count: the
  stitches of part of a row ("Pattern st on center 57 (65, 71) sts", "in first and last 5 sts"), a
  length with its size list ("5 (6)"") or its bracketed conversion ("[12.5 (15) cm]"), a
  "Sizes: 18 (21)"" line. **Saddle cardigan Back: the stretch is on 67 (was 57); knit-ux may show
  it again.**
- "Repeat Rounds 1 and 2 until there are 48 (56, 64) sts in total": an open count stretch
  (`stretch.ends.kind === 'count'`, `endCount 48`), never "48 rounds" (Red Heart toe target).
- Patons cabled yoke "until it measures 45 in · ≈ 292 rows": **the pattern really prints inches**
  (`approx 43 (44-45-46-47.5-49)" [109 ...] cm`: the cable band is worked flat and sewn round the
  yoke). Not a unit misread: `Knits.until` already takes the first number with its own unit.
- A chart's name is a name, or the unnamed chart: "Work even until 16 rnds of chart are complete"
  and "Rnd 9 of chart is complete" give `chart.name === 'Chart'` (were "even until 16 rnds of" and
  "Chart is"). An unnamed "chart" after a line that names one in the same section is that chart:
  colour yoke Lower Body Border round 1 = "Lower Body" chart row 1 ("beg at right of Lower Body
  chart, rep 6 sts of rnd 1"), "Work even until 16 rnds of chart are complete" = chart rows 2-16
  (15 rounds), and the plain "With MC, K in rnds" stretch after it runs no chart (knits.journey).
- "Rep last 2 rnds 9 times more. (64 sts)" then "Knit every rnd until ...": two lines now (the
  second is a stretch of its own). Templates need no "Next rnd:" label workaround.

## 5. Counts carried where they were missing

- **Second side of a neck.** `Knits.partJoins(docText, partTexts, sizeCount)` at import gives
  `Part.joinStarts = [ {rowWords: count} | null per size ]` (saved; passed to the parse as
  `joinStarts`): a "Join yarn to rem sts" row starts on the count read from the whole document.
  Boyfriend L Shape Neck: join row 10 sts, then 9 ... 4, with the shaping card
  (`line.block.shaping`) on the second side too. Same row words with two different counts in the
  document: no count (never a guess).
- **A chart worked N times** ("work Rows 1-12 of Leg chart for your size 5 times"): a 60-round
  block, `line.chart.times = 5`, chart row cycles 1-12. The chart for the knitter's size is found
  from names like "Leg, size 8½"" (only when exactly one matches). The marked chart rows listed
  after "working marked rows as foll:" are inside that line ("Chart row 6: ..."), never rows 6
  and 10 of the part.
- A chart row with one unread cell between two read rows takes its count from them;
  `line.countsInferred = [pattern rows]` says which (show ≈). Stranded Boot Leg rounds 2-83 have
  counts, 84 → 60, never growing.
- "Work even through Row 11 of Foot chart": an open stretch with `ends: { kind: 'chartRow',
  chart: 'Foot', row: 11, endOn }`, ended by the knitter (never "Foot row 1" again).
- "Next row (WS) ... Work sts as set ... for 2 more rows." = 3 rows (the buttonhole row comes
  after them).
- Size-only rows: "2nd and 3rd Sizes Only-Row 9: ..." are notes at size 1; "All Sizes-Row 9 (11,
  13): ..." is this size's row number (13 at size 3). Red Heart Turn Heel size 1 = rows 1-10.
- A part after a pick-up the reader did not count (Red Heart Gusset "pick up and K12 ...") gets no
  "Start with" line rather than the heel's 14.
- "Finished Measurements: 36" (40", 44") chest" names the sizes when there is no size line.
- Markers: "*K9, pm; rep from * around" places 8 markers; in rounds the last sits at the round's
  start, so `Store.markerInfo` gives 8 segments of 9. A "markers set on a 48-st row · this row makes
  46" result carries `markerInfo.quiet = true` on every row after the first it is true for: say it
  once.

## 6. Sides (`Store.sideInfo`)

- A line that says it goes round ("every round", "rep from * around", "in the round") is
  `inRound` (toe-up Foot, intarsia skirt).
- Untagged flat rows whose one parity is all plain purl rows ("Row 2: P20 (20 sts).") make that
  parity the WS, `source: 'inferred'` (Japanese lace Parts 1-2). Show it like `'parity'`.
- "Work from ** to ** as given for Back. Rep last 2 rows ... for 4"": the stretch rows take the
  quoted block's tags (Patons Front rib now RS / WS).
- Still null (honest, the pattern never says): intarsia jacket Body and Sleeves, Boyfriend Sleeves
  rib before its "1st row: (RS)".

## 7. Pieces and roles for the whole-piece 3D view (`Part.knitPiece`, `Part.knitRole`)

Set at import, saved with the part. `Store.knitPieces(projOrId)` → `[{ piece, role|null, group,
partIds }]` in pattern order. Roles in DiagramGeo's words (`back front left-front right-front sleeve
neckband yoke body cuff leg heel-flap heel-turn gusset foot toe`); absent when not knowable.
"(continued)" parts belong to their piece; "Shape Neck" / "Divide ..." / "Armhole ..." / "Shoulder
..." right after a piece belong to it; an unnamed "Part N" is `yoke` only when its words show
raglan increases ("M1. SM. K2. SM. M1"). "Lacy Toe-Up Socks" (a title) has no role.
**For counter-ux (app.js `assembledFor`)**: pass `role: q.knitRole` in each list item and merge the
parts of one `knitPiece` (their models' rounds in order) before `DiagramGeo.assemble`:
`construction()` wants one entry per piece. Boyfriend L: Back 3 parts, Front 3, Sleeves 2.

## 8. Stable row key for round notes (`Store.knitRowKey`, `Store.knitRowFromKey`)

`Store.knitRowKey(part, row)` → `'L<line index>:<6-char hash of the line's words>#<k>'` (under 30
chars), k = the row's place inside its line; null for crochet or a row with no line.
`Store.knitRowFromKey(part, key)` → the row number now, or null (line gone, text changed, past a
closed stretch's end). It survives an earlier stretch being ended, re-planned or reopened. Pass
it as `key` to `Store.addRowNote` / `Store.rowNotes` (data's API). Asserted in knit-counter.test.

## 9. Other

- Knitting short-row taps and untaps reach the activity log and journal (`counterCounted`, data's
  paste-ready lines).
- `Knits.title` returns null for a sentence tail ("of socks").
- Prose pieces: one `unread` part per heading (saddle cardigan Back, Left Front, Right Front,
  Sleeves x2; the finishing is no piece); `Part.mirrorOf = 'Left Front'` on "Work as for left front,
  reversing shaping" (show "Work as Left Front, reversed").
- `Knits.sample()` → `{ name, fileName, text, sizes, size, synthetic: true }`: a hat written for
  the app (rib stretch, cable panel run through "Cont in pat", crown with a count on every round).
- Intarsia gauge: "6 sts = 1" in st st" IS read (`stsPer4in 24`); the pattern prints no row gauge,
  so `rowsPer4in` is null and length estimates need the knitter's own gauge.
- Not done: knitting row taps still rebuild the 3D model. Knitting's model is built per row from
  the expanded row text, shaping and markers; an incremental path needs a per-row cache keyed by
  the stable row key (§8). Next round.

---

# Round 3 (2026-11-26): the knitter tester's wrong instructions (docs/wave-l/testers/knitter.md). All LIVE, journey-asserted.

## 10. Size-conditional lines (W1, W11)
- "Toddler size only: ..." is read through the words the pattern calls its sizes ("To fit a toddler
  (child, woman's small, ...)": a part carries a `Size words: 5" = toddler; ...` line like its
  `Sizes:` / `Numbers:` lines). "all other sizes: ..." right after it is every size it did not name.
  Both scope ONE line, then every size again. An "all other sizes" with no "<x> only" just before it
  scopes nothing: the line stays for every size. A line is never dropped.
- Flying Trapeze 8": rounds 45-64 are chart rounds 5-24, the heel flap starts at round 65 on 34 sts
  ("Flap is worked back and forth / over 30 (34) sts" read over the wrap; it said 68). 5": flap at
  round 45 on 30. An unnamed "Work Rnds 5-24 once" after "Work Rnds 1-44 of chart" is that chart.
- **For knit-ux:** a line for sizes not picked has `Line.sizeSkip: true` (as before). New: the notes
  the engine hangs on a row no longer include such lines; they move to `Line.otherSizeNotes: [text]`
  (show "for other sizes: skipped for you", or nothing). A sentence's lower-case tail ("now in
  position.") is no longer a note.

## 11. "Work Chart X to end of chart" (W3)
- A stretch whose `ends.kind === 'chartEnd'` (`{ kind, chart, endOn }`). When that chart has been
  read (`setChartPages`) it becomes counted rounds: chart rows 1..N (`line.chart = { name, row: 1,
  rowEnd: N }`, `line.chartEndRows = N`), later rows move on, `chartInfo` gives "Chart III · row k
  of N". Patons Northern hat: rounds 3-44 = Chart III rows 1-42 (it said "All 2 rounds done").
  Before the chart is read: an open stretch naming the chart, never "done". A chart whose row labels
  were guessed (`rowNumbersGuessed`) takes its length from its rows, not the labels.

## 12. Parts written in sentences (W2)
- A part whose only numbered row(s) come after 3+ instructions the reader could not number is offered
  as its text, in the pattern's order: `Part.unread: true` plus `Part.proseWhy` ("mostly sentences:
  4 instructions come before the first row the app could number"). Red Heart Right Front no longer
  opens on the shoulder bind-off. Show `patternText` as steps, as for any unread part.

## 13. Starting and ending counts (W4, W5)
- "Work from ** to ** as given for Back" puts the block's cast-on in the part's text (`Start with 73
  (77, 85, 93, 105, 117) sts.`): Boyfriend Front rib on 85 (it said 93). A part whose first numbered
  row comes after a stretch it works gets no "Start with" from that row.
- `Store.stretchInfo(...).endCount`: what the stretch leaves ("... inc 3 sts evenly across last row.
  76 (80-88-...) sts." → 88); `count` stays the count during it (85). Show "85 sts · 88 at the end".

## 14. "Measures N from beg / cast-on" across parts (W6)
- `untilInfo` (and `stretchInfo.estimate`) take off the rows of earlier parts of the same piece
  (`Part.knitPiece`): worked rows when done, else their rows plus their stretches' estimates. New
  fields `beforeRows`, `beforeApprox`, `beforeWhy` ("less the ≈ 22 rows of Back"). An earlier part
  whose rows cannot be known → no estimate. Boyfriend L Back (continued): ≈ 58 rows to go (was 80).

## 15. Mirroring (W9)
- `Knits.mirror`: "RS row" / "WS row" swap ("ending with a RS row" → WS, "on next WS row" → RS);
  "beginning" / "end" swap only as a row's side ("at beg of next row", "beg of every RS row"), never
  "to beginning of shoulder shaping"; a bind-off "at beginning of next row" (no side) is
  `mirrorYourself`; a line naming a side that nothing changed is `mirrorYourself`.
- `Knits.mirrorText(text).lines`: one entry per SENTENCE (wrapped printed lines joined: no line
  starts "3 (3, 3) sts ..."), each with `swaps`, and `same: true` only when it changed nothing;
  headings `heading: true`. `Knits.mirrorSentences(text)` is the raw list.
- **For knit-ux:** knit-ui.test's "'ending with a RS row' and 'on next WS row' are mirror this
  yourself" now fails because they are worked out correctly (RS → WS, WS → RS, "worked out by the
  app"). Please make that assertion "never same as Right Front".

## 16. Needle changes (W15)
- "Change to larger needles ..." printed BEFORE a row is that row's `Line.leadNote` (the same
  "First:" line as the neck holder): Bernat M body rib round and sleeve cuff. Printed after the last
  row or stretch of a part, it is that line's `Line.thenNote` (show "When this is done: ..."):
  Boyfriend Back rib stretch. It is no longer a note under the row before.

## 16b. Cable panels across parts (tester #8)
- `Store.chartInfo` on a "(continued)" part of the same piece whose row says "Pat ..." carries the
  panels the earlier part placed: `panels[k].fromPart` names it. Rows are known once the earlier
  part's rows are (its target, after its stretches end); before that no panel chip (no guess).
  Boyfriend L Front (continued) row 1 = C 5/6 · B 3/4 · A 17/22.

## 16c. Round 4 (2026-11-26), LIVE
- **Per-needle counts (W10):** "Divide evenly on 3 needles (16, 16, 16)" is never the row's count;
  a cast-on whose lead wrapped onto the line above ("needles, cast on 48 sts.") is read. Patons
  Northern mitten: 48 (it said 16).
- **Alternatives (W12):** "use either linen st or traditional heel st as described below" gives ONE
  part with `Part.alternatives = { question, options: [{ label, text }], chosen }` (Flying Trapeze:
  "Linen stitch heel" / "Traditional heel stitch"; the second flap is no longer a part). Ask once:
  "Which heel flap?" with the option labels. `Store.chooseAlternative(projectId, partId, index)` →
  the alternatives object (chosen = index) or null; swaps the option's text into the part, one undo
  step. A chart block worked "once" ends with its rows: the flap shows no leg chart chip.
- **Named stitch block in a stretch (tester #23):** "These 4 rows form Box St Pat." then "Cont in
  Box St Pat until ...": `Store.lineInfo` on the stretch rows gives `shown` = that box row, `k`/`n`
  ("row 2 of 4"), `cycle`, and `pattern: 'Box St Pat'` (also `line.stretch.patRows`).

## 16d. Round 5 (2026-11-26), LIVE (knits.journey "App path ..." groups)
- **Why §12 / §13 / §6 did not reach the screen:** the New project sheet's `checkedSections()`
  (`js/app.js`, shell-ux) hands over only name / makeCount / text / placement / group, dropping
  `unread`, `refBlock`, `alternatives`, `rowWord`, `proseWhy`, `mirrorOf`, `continues`, `notRead`.
  `Store.importPatternSections` now finds them again from the document by each section's text, so
  every import path carries them. (For shell-ux, optional: copy those fields in `checkedSections`.)
- An `unread` knitting part has no rows on the counter at all (every parsed row is a note,
  `notSure: true`, no target): Red Heart Right Front, every size, shows its text cast-on → shoulder.
- `Store.rowWordAt(part, row)` → 'rnd' | 'row' (null for crochet): use it for the row label of a
  part that mixes rounds and flat rows (Flying Trapeze leg rounds, heel flap rows).
- "Rep Rows 1-4 five more times" after a renumbering block resolves again (`lineInfo` k of 4).
- Flying Trapeze parts: Flying Trapeze Socks (leg + flap, with the choice), Turn Heel, Gusset, Toe
  ("Turn heel:" is a heading; "Next / rnd:" joined). The doubled label "Flying Trapeze Socks ·
  Flying Trapeze Socks" is the group name beside a part of the same name: counter-ux's display.
- Chart III: guessed row labels number the drawn rows 1..N (it read 4-45): one length, 42. Its key
  "= Contrast A / = Contrast B" is read as colours, so every chart round carries `color` per cell
  (`KnitChart.rowCells`) and its stitch counts (120 on every round).

## 16e. Round 6 (2026-11-26), LIVE; asserted by DRIVING THE REAL SHEET (`test/knits.sheet.html`)
- **W12 through the sheet:** for a book pattern the sheet hands over the book's sections and the
  pattern's own PAGES as the text; the store's re-reading now also matches a section by its first
  instruction lines (the book names the piece "Leg", the pages name it after the pattern), so
  Flying Trapeze's flap part carries `Part.alternatives` through the real sheet. knits.sheet drives
  🧣 Knitting → PDF → the pattern tab → 8" → Save and checks it, plus (Boyfriend L, single PDF)
  `refBlock`, the Front on 85, the rib's `thenNote`, `otherSizeNotes`, `joinStarts`, the join row's
  `leadNote`; (Red Heart 36") `unread` + `proseWhy`, no row 1; (Bernat M) the rib `leadNote`;
  (sock book) Gusset `rowWord: 'rnd'`.
- **W17:** a round whose count equals the printed count of the pick-up line just before
  it, and which neither adds nor takes away, is `countSource: 'explicit'`, `printedOn: 'setup'`
  (Bernat Neckband round 1: 72, printed).
- **W16:** `Store.markerInfo(...).incomplete: true` and no `segments` when the row places more
  markers (outside its star repeats) than were read (Japanese lace Border: was 1 | 113).
- **W8 (data right, display is shell-ux's):** "2nd and alt rows: Purl." carries `rowList [2, 4, 6]`
  and `counts [38, null, 46, null, 54]` (`countsFrom` = its first row); `Store.targetFor` gives 38,
  46, 54 row by row (journey). `js/checksheet.js` `fromCountReport` reads only `l.count`. **For
  shell-ux, paste-ready**, in `fromCountReport` after `var label = ...;`:
  ```js
        // (knit-engine W8) a run of rows with different counts: each its own
        var per = Array.isArray(l.counts) && l.rowList ? l.rowList.map(function (r) { return l.counts[r - (l.countsFrom || l.row)]; }) : null;
        if (per && per.every(function (c) { return typeof c === 'number'; }) && per.some(function (c) { return c !== per[0]; })) {
          l.rowList.forEach(function (r, k) {
            rows.push({ label: LW + ' ' + r, printed: l.countSource === 'explicit' ? per[k] : null, read: per[k],
              verdict: l.countSource === 'explicit' ? 'exact' : 'computed', why: l.countSource === 'explicit' ? '' : 'No count printed; worked out from the instructions (≈).', page: typeof l.page === 'number' ? l.page : null });
          });
          return;
        }
  ```

## 17. Not done this round
Lace border rows inside a stretch (the border pattern is defined in another part); the marker bar
across parts (Bernat Part 1 → Part 2: the row-8 cast-on at the centre front leaves the marker
places unknown, so none is shown - honest); colour-yoke round 1 count and its "K 1 rnd, dec" round
(no rule I could make sure of); `openEnd` for incremental 3D (not shown to be safe); wrong-side
stretch ends (W14); colour-yoke round 1 count; `openEnd`
for incremental 3D (data's ask).
