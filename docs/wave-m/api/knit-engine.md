# Wave M API: knit-engine (`js/knits.js`, `js/knit-chart.js`, knitting regions of `js/store.js`)

Feature-detect everything; crochet parts never get these fields. Status per item: **LIVE** (green,
asserted) or **designed**.

## 1. `openEnd`: the open stretch no longer changes on a tap (Knitting 6) - for counter-3d

Before: the line of an open stretch (a "work until it measures ..." the knitter has not ended) was
rebuilt on every tap with `rowEnd` = the row being worked, so `Store` made a new derived entry
(new `partLines(prt).version`, new line objects) on every tap inside it, and the 3D model rebuilt.

Now, on the open stretch's line (`Store.lineForRow(prt, r)` for any `r >= start`, also
`linesFor(prt)` / the entry's `openStretch`):

```
line.row       = start          (the stretch's first row, as before)
line.rowEnd    = start          (NO LONGER the working row; never read the end from it)
line.openEnd   = true           (new: the line owns every row from `row` on, until the knitter ends it)
line.stretch   = { key, start, end: null, open: true, ... }   (unchanged)
```

- `partLines(prt)` (its `version`, its `lines` array and every line object) is the SAME object
  across taps inside an open stretch; it changes only when the stretch is ended / reopened / planned,
  the text, size or charts change (as before). So `diagramKey`'s `|v<version>` stays put and only
  `prt.row` moves: the incremental row tap path can be taken.
- Row lookups are unchanged for callers: `Store.lineForRow`, `Store.targetFor`, `Store.lineInfo`,
  `Store.stretchInfo` already answer every row `>= start` from the open stretch (the row index holds
  `start` only; the rest come from the `openStretch` fallback). `stretchInfo(prt).row` is still
  "row k of the stretch" from the working row.
- If you need the end of an open stretch (how far it has been worked), work it out at lookup time:
  `line.openEnd ? Math.max(line.row, prt.row + 1) : line.rowEnd` (or `Store.stretchInfo(prt)`).
  Do not cache it in the model.
- Lines after an open stretch stay unnumbered (`row: null`), as before.

Status: **LIVE** (`test/knit-counter.test.html` group 19: the line is row 5, rowEnd 5, `openEnd: true`;
two `tapRow`s keep `Store.linesFor(prt)` the same array and `lineForRow` the same object; `stretchInfo`
still counts the row). knit-counter 413 -> 416, knits.journey 164, knits.sheet 14, knits.test 519: all green.

## 2. Ending a stretch on the wrong side (Knitting 2, tester W14) - for knit-ux

`Store.stretchInfo(prt)` now carries `endSide` when the stretch's words say which side it ends on
("... until piece measures 6", ending with a WS row" / "ending on a RS row"), flat work only:

```
si.endSide = { wanted: 'rs'|'ws', last: <last row worked = prt.row>, lastSide: 'rs'|'ws'|null, ok: true|false|null }
```
(null: no side named, or worked in rounds; `ok` null when the last row's side is not known.)
`Store.endStretch(...)` returns, besides what it did, `wrongSide: { wanted, got, row }` when the
stretch was ended after a row of the other side. The end is KEPT (never blocked): say it once, e.g.
"The pattern ends this on a WS row; your last row (9) was a RS row. Work one more row, or Undo."
with Undo (one undo step). Before the tap, `si.endSide.ok === false` can grey-hint the "I'm at the
length" button ("one more row to end on a WS row").

Status: **LIVE** (`test/knit-counter.test.html` group 19: endSide ws/8/ws/true, then 9/rs/false; endStretch
after row 9 gives `wrongSide {ws, rs, 9}`, after row 8 none). knit-counter 420 / 0.

## 3. Named stitch patterns, the order they are worked in, "row 3 of 18" (Knitting 3) - for knit-ux

Japanese lace shawl (and any pattern that spells out "Pattern Two: (Diamond One)" / "(multiple of 20
stitches)" / "Row 1: ... Repeat Rows 1-28 for Pattern."):
- Those definitions are no longer parts: the import gives **Border** (the cast-on, first part, so the
  project opens on it) and the body ("Part 2"). Each part carries the patterns it names as one line at
  the end of its text: `Diamond One (multiple of 20 sts): Row 1: ... | Row 2: ... | ...` (reference;
  `linesFor(prt).panelDefs['diamond one']`).
- "Continue to follow Border Pattern until last Row (Row 18), then decrease ... until 108 stitches
  remain." is now 16 numbered rows (3-18) of the Border Pattern, not an open stretch. Counts 114 to
  row 17, 108 on row 18 (`countSource: 'computed'`, `countWhy` says so: mark ≈). Target 18.
- "Repeat Diamond Pattern One Twice, then ... And Diamond One Twice. So There are a Total of 6
  repeats of Diamond One, and 4 of Diamond Two. ... begin the Border Pattern ... 114 stitches on Row 1,
  then continue the Border Pattern for 18 Rows." is one line (`text` = that paragraph, `chartSeqAt` =
  its pieces) numbered rows 3-266 of the body: D1 rows 3-28 and 1-28, D2 x2, D1 x2, D2 x2, D1 x2,
  Border 1-18. Only when the printed total agrees with the order read (else left as printed).
  Body target 266; "Start with 108 sts."; counts 108, then 114 from the border's row 1 (≈).

What to show (all per row, both parts):
```
Store.lineInfo(prt, row) -> { k, n, pattern, cycle, of, step? }
    k / n   : row k of n of the pattern          ("Row 3 of 18 · Beginning Border")
    pattern : its name ('Beginning Border', 'Diamond One', 'Diamond Two')
    cycle/of: which time through it (Diamond One 2nd of 2); 1/1 for one working
    step    : { index, count } which piece of the order (body only)
Store.chartInfo(prt) (working row) -> { name, row, of, text, textSource: 'pattern'|'chart', seq? }
    the chart chip as for any chart; `text` = that row's own words from the definition
    ("K1, yo, k5, s2tog-k1-p2sso, k5, yo (14 sts)."), or the read chart's
    seq = { index, count, step, pass, passes } on the body
```
The line's `text` stays the pattern's sentence; show k/n and the row's words under it.

Status: **LIVE**. Tests:
- knits.journey "Knitting 3 (App path)" (9 checks).
- knits.sheet lace shawl group (8 checks, through the real New project sheet).

## 4. Colour yoke counts (Knitting 5)

Nothing new to wire. Two things now show through the existing fields:
- Lower Body Border rounds 1 and 16 carry `count` 210 with `countSource: 'computed'` (mark ≈).
- "K 1 rnd, dec ..." is round 17, a normal row line.

Status: **LIVE** (knits.journey colour yoke).

## 5. Sizes, lengths before row 1 (Knitting 9, part)

- `project.sizes` for the Red Heart hat is `['Small', 'Medium', 'Large', 'X-Large']`. Show them as is.
- `Store.untilInfo(prt, row)` can now carry `beforeRows` and `beforeWhy` for a "from beginning"
  length whose first inches were worked before row 1 inside the same part. One example:
  `beforeWhy: 'less the first 4" worked before row 1'`.
  - The ≈ estimate already has those rows taken off. Show `beforeWhy` under the estimate, as for
    wave L's "less the N rows of ...".
  - `rows: null` means no estimate. Say "no estimate: the rows before row 1 are not known", and do
    not guess.

Status: **LIVE** (knits.journey saddle cardigan 40").

## Not changed

- The marker bar across parts (Knitting 4) is still the honest blank.
- Materials (yarn weight, yardage, notions) and the gauge-range note are not done.

## 6. knit-ux's walk: engine fixes (wave M, second pass) - for knit-ux

These need no new wiring unless a field is named below.

**Colour yoke, 42"**
- "1-1/2"" is read as 1½ in. Ribbing 2 is about round 11 from the cast-on (it said about ½ in).
- The yoke is its own part, **Yoke**, from "Join Body and Sleeves".
  - Join round 1 is 310.
  - There is no "Start with" line: the Yoke starts on all the pieces, not on one sleeve's 60.
  - Raglan rounds 2-9 are 302, 302, 294, 294, 286, 286, 278, 278. Before, the count held at 302 to the end.
    - `line.counts` / `countsFrom` / `countsComputed`. Mark them ≈.
  - Back short rows are rows 11-17. Each short row is one row with its own side. The line carries
    `shortRows [{n, side}]`, plus `shortRowsThen: 'round'` for the closing round. It used to show
    "Short row 1 of 1".
  - Lower Yoke chart rounds show "k of 24". "K 0 (2, ...) rnds" and "K 1 (1, ...) rnd(s)" are
    rounds that keep their count. The decrease rounds are 228, 170 and 120.
- Sleeve:
  - The Lower Sleeve Border starts on 48. It used to read "inc 0 (6, ...)" as a count of 6.
  - "Work even until Rnd 9 of chart" is rounds 2-9.
  - The increase round is round 10. It used to be round 2.
  - "Rnds: 13-17" are chart rounds 13-17 of Lower Sleeve. They used to be lost.
  - No chart chip carries onto the plain Sleeve Above Border.
  - The Sleeve Above Border increase schedule is rounds 2-64. It runs 6 plain rounds, then an
    increase round and every 7th after it, until 70. Each round has its own count: 52 ... 70.
    - These are `line.counts` with `countsComputed`. Mark them ≈.
    - It is no longer an open stretch. The stretch after it ("K until sleeve measures 16"") is on
      70. It used to say 52.
- Body:
  - "until Body measures 16" from CO" takes off the rows of the earlier parts of the same piece.
    The rib's "2" from CO" is ≈ 14 rounds at 7/in, which is why knit-ux's 19 → 76 becomes 14 → 80.
  - `untilInfo` gives `targetRow` 98 of Lower Body Border, so about 80 rounds are left from its
    row 19.
  - `Part.knitPiece` now groups "Ribbing", "Lower Body Border" and "Sleeve Above Border" with
    their piece.
- Not done: chart colours are still named from the picture ("red") where the key names its own
  yarn ("Orange").

**Saddle cardigan, 40"**
- "Pattern Stitch:" (Row 1 knit, Row 2 (K1, P1)) is no longer a part. The project opens on Back.
- Sleeves row 1 has no count. It used to say 71, which is the count after the increases; 37 are
  cast on.
- Left Front has no "1" count. The 1 of "decrease 1 st" is not a total.
- "Continue working remaining 11 sts" is a stretch on 11.
- **Rule for the steps before row 1** (Back "K9 rows", "until piece measures 4"", "Increase 1 st
  ..."):
  - These lines have no row numbers. Row 1 is the first numbered line.
  - The engine does not count them as rows. `untilInfo` already takes their length off the
    estimate (`beforeRows`, `beforeWhy`). Where their length is not known, the estimate is blank
    (`rows: null`).
  - **The screen must show them as steps before the count.** List the notes before the first
    numbered row, with one "Done" each, and do not let a + tap advance the row while they are
    open. A row tapped there would land in row 1's stretch and be counted twice.
  - When they are done, row 1 is the stretch's first row.

**Red Heart hat**
- The Stockinette Stitch pattern is no longer a part.
- Hat rows 1-2 are 74.
- Wrong-side rows in the shaping ("K1, purl all stitches to last stitch, k1") keep the count of
  the row before (≈).
- The cast-on is the part's `kind: 'setup'` line at row 0 ("Cast on 66 (74, 82, 90) stitches."
  → 74). **knit-ux: show it as the first step.** It has been in `Store.linesFor(prt)` all along.
- Not done: the hat is still three parts. Each restarts at Row 1 in the pattern itself: rib, St st,
  shaping.

**Lace shawl**
- The cast-on is the Border part's setup line ("Cast on 114 stitches ...", count 114, row 0).
  **knit-ux: show it as the first step.**

**chartInfo.text**
- Where the pattern prints the row in words (`textSource: 'pattern'`), those words are `text`.
- The app's own writing-out of a read chart moves to `chartText`, which you can offer as "from
  the chart".
- The chart key "RS: k; WS: p" now reads as k on RS and p on WS. It used to be written out as
  "RS: k; WS: p 6 times".

Status: **LIVE** once the suites below are green. Tests: knits.journey colour yoke, saddle and hat
groups; knit-chart.test parseMeaning.

## 7. Round 3: knit-ux's walk through the real sheet - for knit-ux

No new wiring is needed unless a field is named. Status: **LIVE** (knits.journey and knits.sheet
groups named below).

**Saddle cardigan, 40"** (the pieces the sheet offers as their sentences, `Part.unread`)
- Sleeves: "Increase 1 st at each end of the 5th row and every following 6 (5, 5) row, 13 (16, 17)
  times. 63 (71, 75) sts." is now **rows 1-85** (`kind: 'row'`, `schedule`, `proseRows: true`,
  `line.counts` with `countsComputed`: mark ≈). It reads 37 on rows 1-4, 39 on row 5, then +2 every
  5th row, 71 on row 85. It is no longer a step before row 1. The schedule is only made when the
  cast-on printed before it plus the increases lands on the printed total (37 + 2 + 2 x 16 = 71);
  otherwise it stays a step with no count.
- The steps before row 1 of the Sleeves are now "CO35 (37,39) sts ..., K9 rows." and "Change to
  larger needles and Pattern st." only. The "When sleeve measures 18.75" from beginning" stretch is
  on 71 from row 86. Its estimate is about row 104 in all: 113 rows at 6 rows/in, less the 9 rows of
  "K9 rows" (`beforeRows` 9).
- "When back measures 14" (15, 16)" from beginning, BO 7 (7 ,9) sts at beginning of next 2 rows."
  is now two lines: the 15" stretch (on 77), then **two rows** of bind-off (`proseRows: true`,
  70 then 63). The same applies to the Sleeves ("BO26 (30, 32) sts at the beginning of the next 2
  rows": 41, then 11).
- Back: "Continue in pattern as established until armhole measures 7" (8, 8.5)"." is a stretch on
  63, measured from the bind-off (`until.relative`; about 48 rows). The part no longer says "All 65
  rows done" after the first stretch.
- Left Front: the 4" stretch is on 46 and ends on 47 (`stretch.endCount`; the readout already
  says "46 sts · 47 at the end").
  - After "BO7 ... and at the same time decrease 1 st ... 12 (14, 14) times", the following
    stretches have **no count** (`stretch.shaping: true`). The shoulder no longer says "46 sts at
    the end". The words do not say the count there, so there is no guess.
- The stray "Eco +" line (the yarn's name between two sentences) is gone from the Back.

**Colour yoke, 42"**
- Sleeve Above Border, "K until sleeve measures 16 (...)", or / to desired length, from CO edge.":
  this is now one sentence, so the estimate takes Ribbing 2 (about 11) and Lower Sleeve Border (17)
  off. It is about round 84 of this part, with 20 left after round 64. It used to say about 48.
- Ribbing 2 rounds 1-2 and its 1½" rib are on **42**. That is the increase round's "inc 0 (6, ...)
  sts evenly spaced - 42 (48, ...)" less its 6. The sleeve cast-on prints 5 numbers for 6 sizes, so
  it gives none.
- Yoke round 1 reads to its end ("... Right sleeve sts to end - 278 (310, ...) sts."). The wrapped
  notes are part of it, not "lines not turned into rows".
- Round 58 (colour round), rounds 59-60 ("Rep the last rnd 2 more times", now real rounds) and
  round 61 (K 1 rnd) are **170**. Round 62 is 120.
- **Upper-yoke numbering, settled from the PDF:**
  - The screen is right: Upper Yoke rounds 46-55, K1 56, decrease to 170 at 57, colour round 58,
    the repeats 59-60, K1 61, decrease to 120 at 62.
  - My round 2 list (47-56, 58, 63) was one round late.
  - The counting from the PDF: 1 join; 2-3 and 4-9 raglan (3 more times for 42"); 10-16 short
    rows (6 wrap-and-turn rows and "K to end of rnd"); 17 decrease; 18-19 K 2; 20-43 Lower Yoke
    (24); 44 K1; 45 decrease to 228; 46-55 Upper Yoke (10).
  - The journey's own checks (`targetFor(yoke, 46)` = 228, `targetFor(yoke, 63)` = 120) were
    already on the screen's numbering. Round 63 is the neck rib on 120.
- Neck rib "work in rnds of k2, P2 rib for ¾"": the ¾ in was already read (`until` 0.75 in). The
  estimate counted it from the cast-on, which ended long before, so there was nothing to show.
  `untilInfo` now measures "for ¾"" from round 63 (`fromRow` 62).

**Red Heart hat, Medium**
- Hat (continued) rows 1-2 and its 7" stretch are on 74. The count the whole document gives the
  part (`Part.startCounts`) now reaches the rows that keep it.
- RS decrease rows 3, 5, 7, 9, 11 (and 1, 13): the engine has their totals (56, 47, 38, 29, 20;
  `Store.targetFor`). **The readout drops them** - see the report, "Round 3", item 4.

**Lace shawl**
- `chartInfo` (and the chart meta of continued panels) now looks up the printed rows
  (`lines.panelDefs`) **even when a chart of the same name was read off the page**. Before, a read
  chart hid them, which is what the real sheet does. The printed words are `text`
  (`textSource: 'pattern'`), and the chart's reading is `chartText`.
- The cast-on step reads "Cast on 114 stitches with long-tail cast-on. Begin Border Pattern."

## §8 Round 4 (LIVE)

- `Store.currentTarget(prt)`: null before row 1 of an unread knit part whose notes before row 1 shape (inc/dec/BO, not the cast-on).
- `Knits.shaping(text)`: a sentence starting "When … measures / is the same as / as long as …," gives no clauses.
- `Knits.partStarts`: if a part's first row matches several places in the document, its next row decides; if several still match, the count is null.
- Parse passes `repeatToCount` and `needleWraps`:
  - A repeat "to/until N sts" gets `until {kind:'count'}` and a stretch with `endCount: N, shaping: true`. In the store, read it as `stretch.parser.endCount`.
  - "(This should be N rows.)" gives `repeatTo: N` and no stretch.
  - A "Nth needle:" note after a row is joined into the row and marked `consumed`.
- No "Start with" carry, and no `partStarts` count, across a heel/instep divide sentence.
- Round 5: parse pass `closingRows`:
  - A part's printed closing lines after its last numbered row become `kind: 'row'` lines with `closing: true` and `proseRows: true`. These are the closing bind-off, a final edge round, "continue rib for N rnds" and a "Reserve …:" sentence.
  - Their count is null.
  - `targetRows` includes them (the lace Part 2 is now 267).
