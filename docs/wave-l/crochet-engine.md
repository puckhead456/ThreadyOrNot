# Wave L: crochet-engine report (running)

Owner: crochet paths of `js/patterns.js`, crochet regions of `js/store.js`, `test/patterns.test.html`,
`test/patterns.fixtures.html`, `test/crochet.journey.html` (new). API: `docs/wave-l/api/crochet-engine.md`.

## Baseline (2026-11-25, before any edit)
patterns.test 1112, patterns.fixtures 905, crafts 392, knit-counter 413, knits.test 508,
knits.fixtures 604 (11 known), knits.journey 102, store-safety 586, templates 159, workmode 232. All 0 failed.

## Caron cuff-to-cuff, size M, before (dump through the store, new project)
- Shape Sleeve row 1 cut after "...first 2 hdc." -> target ≈2 (truth 42 once the 40 is carried).
- Rows 3-24 show "Rep last 2 rows 11 times more." with no row resolved.
- "Cont even ... measures 13"" is a repeat line that owns no row: row 25 is "Next 6 rows".
- Rows 25-30 all target 88 (truth 68, 72 ... 88 at +4 a row).
- Row 82 target 26 (the stitches left at the end; printed count 88 "hdc rem").
- "Next 2 rows: Ch 28 ... 1 hdc in" cut mid-line; no count (truth 114, 140).
- "Shape Left Sleeve" starts at "Rep last 2 rows twice more."; its two rows sit in Shape Sleeve.

## Progress
Items 1-5 LIVE (crochet.journey 27/0; patterns 1112/0, patterns.fixtures 907/0; crafts 392,
knit-counter 413, knits.test 508, knits.fixtures 604 (11 known), knits.journey 102,
store-safety 586, templates 159, workmode 237, backup 241 — all 0 failed).

Caron M after (new import, walked row by row in crochet.journey): one part "Cardigan"; rows 1-7
≈40 ("repeat k of 7"); row 8 the whole sleeve-shaping row ≈42; rows 10-31 resolved to the
increase / plain row with "repeat k of 12", ≈44 … 64 (64 printed); row 32 the 13" stretch (open,
≈2 rows estimate, no target); after "I'm at the length" Next 6 rows ≈68 … ≈84, 88; Shape sides
≈114, 140; "Work a further" rows show their sentence (unsure) on ≈140 / ≈69; row 91 = 88 (was
26); left sleeve decrease rows no count (truth 80, not readable by rule: honest); 64 printed;
the "same length as Right Sleeve" stretch; left sleeve ≈62 … ≈40.

## Round 2 (2026-11-25)
- **diagram-model.test "round 1 counts 240, got 188"** (Stylecraft cowl, `crochet-stylecraft-cowl-mitts.pdf`
  Cowl Rnd 1). The pattern prints NO count for Rnd 1, only the 240-chain ring it is worked into. The old
  240 came from the chain-ring rule firing on a misreading: the PDF wrapped Rnd 1 and the parser read 23
  off its first half; joined, the round reads 188 positions (24 chains used and ~25 positions made per
  repeat). Changed that ONE assertion (data's page, coordinator-approved) to "round 1 reads the whole
  round, not the 23 of half a line" with the evidence in a comment. diagram-model 529/0 (its 60 ms
  budget goes red under load only).
- **Left-sleeve decrease rows** (Caron M rows 93-98): ≈80, 80, 72, 72, 64, 64 — the one unreadable row
  change is solved from the printed end ("Rep last 2 rows twice more. 64 hdc": three workings, 88 → 64),
  only when it comes out whole and every other row's change is known (`crochetSolveFromEnd`).
- **Ordinal ranges** "Rep 3rd to 5th rows 3 times more" resolve (store `knitRepProven`, one added form);
  each working's last row gets its count when the printed end divides evenly (Patons M sleeve rows 8/11/14
  ≈19/≈21/23; the rows inside a working stay unknown). "Rows 5-44: Rep Rows 3 and 4." resolves (the
  line's own label is no longer read as the rows repeated).
- **Rounds with nothing to go round**: "...rep from * around / in spaces between each ... to last ..."
  with no count before it gets no computed count (hex socks leg round was ≈7). A turned row the app could
  not count leaves the next row uncounted (no stale number).
- Wrapped "Rep last 2 rows for Right Front" / "until armhole measures ..." joins (Bernat lace); rows cut at
  "...; rep" / "ending" join (Premier wrap row 2).

### Ledger, round 2 (blankets, accessories, Bernat lace; one size each)
| fixture | rows walked | wrong before | wrong now | not sure |
|---|---|---|---|---|
| Premier simple throw | 24 | 0 | 0 | — (94 even, ≈) |
| Premier sparkling wrap | 24 | rows 5-44 sentence only (not wrong); row 2 cut mid-row | 0 | rows 3-44 ≈405 is evaluate's pre-existing ≈ for a shell row (doubtful: marked ≈, not confirmed) |
| Bernat basketweave | 24 + edging | 0 | 0 | post-stitch rows print no count (none given) |
| Stylecraft Cabaret | 24 | rows 12+ took row 8's 11 (count grows) | 0 (≈ derived per row) | rows 7/11 cluster rows no count |
| Stylecraft hood motif | 4 | 0 | 0 | "Rep 3rd Rnd 3 times changing colours" stays the sentence (resolving would show the wrong colour) |
| Stylecraft cowl / scarf / mitts | 2 + 2 + 2 | 0 | 0 | mesh rounds print no count |
| Stylecraft hex socks | 3 + 8 + 5 + 9 | leg/foot lengthening round 1 ≈7 / ≈6 | 0 | those rounds (printed in 3tr groups) |
| Sandnes scarf | 2 | 0 | 0 | — |
| King Cole festival (US) | 20 | 0 seen | 0 | rows 11-14, 17, 19-20 no count (as before) |
| Red Heart Persian tiles | 6 + 6 + 3 | — | — | rnds 3-6 ≈24 are pre-existing evaluate ≈ (granny rounds grow; doubtful, marked ≈) |
| Bernat lace cardigan (M) | 40 | 0 seen | 0 | the 10" / armhole stretches show their sentence |
| Furls shawl, C2C mountain | — | not readable as rows (no parts / prose) | — | — |
Left, ranked: the pre-existing ≈ guesses on shell / granny rounds (wrap rows 3-44, Persian tiles 3-6) —
marked ≈ but probably wrong; a rule "≈ only when the expansion is exact" would touch amigurumi paths, so
it is left for a decision.

## Round 3 (2026-11-26): ≈ on shell / granny / cluster / mesh rounds only when wholly read
Truth from the patterns' own arithmetic:
- **Premier sparkling wrap**: ch 406 → Row 1 405 sc (printed). Row 2 = 102 sc + 101 ch-3 sps; Row 3 =
  "(tr, dc, hdc, sc) in same ch-3 sp" into each of the 101 sps → 101 shells; Row 4 = 101 sc with ch-3
  sps between; rows 5-44 repeat 3-4. No row after Row 1 prints a count. The old ≈405 on rows 2-44 was
  the reader's open-fill shortcut ("rep from * across" = the row below), wrong for every shell row.
- **Red Heart Persian Tiles**: Rnd 2 24 sc (printed). Rnd 3 = 4 × (3 sc + shell of 6 dc) = 36 sts + 4
  ch-3 corners; Rnd 4 = 12 dc + 8 sc = 20 sts + chain sps; Rnds 5-6 are chain-space rounds (no printed
  count). The old ≈24 on rounds 3-6 was the same shortcut.

Rule (crochet only, `SHELL_ROUND_RE`): a row with no printed count that works a group into one place,
into a chain space, a named shell / cluster, or chains over skips gets no computed count
(`Line.countUnsure = 'shell'`): the counter shows the sentence and no target. Printed counts are never
touched. Amigurumi exactly unchanged: patterns.test 1132/0, patterns.fixtures 907/0 (one garment
assertion re-expected: sparkling wrap rows 5/20/44/45 405 → no target, with the arithmetic above in a
comment), crochet.journey 51/0 (no amigurumi count moved), templates 159/0.

Re-walk (15 fixtures, size index 1, compared row by row with the round-2 walk): no printed count was
lost anywhere. Computed ≈ counts removed: wrap rows 2-44, Persian Tiles rnds 3-6 (both squares), King
Cole row 2 and 18 (mesh rows), Stylecraft Cabaret row 11 and the rows 12+ derived from it (cluster
row: now "not sure", was ≈13 … ≈29, plausible but unverified). Unchanged: Caron, Wheat Stitch, Patons,
Lion Brand, Bernat lace, throw, basketweave, hood, cowl / scarf / mitts, hex socks, Sandnes scarf.
| fixture | wrong before (round 2) | wrong now | not sure added |
|---|---|---|---|
| Premier sparkling wrap | rows 3-44 ≈405 (40+ rows) | 0 | rows 2-44 |
| Persian Tiles | rnds 3-6 ≈24 (×2 squares) | 0 | rnds 3-6 |
| King Cole festival | row 2 / 18 ≈145 (mesh; doubtful) | 0 | rows 2, 18 |
| Stylecraft Cabaret | — | 0 | row 11 on |

## Shell-ux asks (done)
`Patterns.title(text)` (shape in the API doc §6); lines cut at the PDF break joined (bee wing rnd 1;
"... and" / "start stuffing" one note); `Line.noteAttached` so the sheet shows a side note once
(paste-ready line for counter-ux in the API doc). crochet.journey 46/0 after these.

## Final state (2026-11-25)
Suites: patterns.test 1132/0 (1112 + 20 new wave-L synthetic), patterns.fixtures 907/0 (905 + 2),
crochet.journey 41/0 (new), knit-counter 413/0, knits.test 509/0, knits.fixtures 604/0 (11 known),
knits.journey 102/0, store-safety 586/0, templates 159/0, workmode 237/0, backup 241/0.
crafts.test 405/2: both reds are shell-ux's in-progress work (file-name tidy "v 2", toast
position), not crochet paths.

### Ledger (one size each, walked through the store in crochet.journey / ?dump=)
| fixture (size) | rows walked | wrong before | wrong now | not sure (sentence, no target) |
|---|---|---|---|---|
| Caron cuff-to-cuff (M) | 130 | ≥ 22: the 13" stretch skipped (every row after 24 one step off the pattern), row 1 of Shape Sleeve ≈2, rows 3-24 targets 2, rows 25-29 "88", row 82 "26", Shape Left Sleeve split mid-section | 0 | "Work a further N rows even" (47 rows, sentence + ≈ count), left-sleeve decrease rows 93-97 (no count) |
| Wheat Stitch (S) | 29 + 6 + 29 + 49 + 45 | ≥ 50: sleeve rounds 4-49 showed the XS sentence on a target 58 while decreasing; rows 1-4 / 5-8 cut mid-instruction | 0 | sleeve rounds 4-49 (own Size Small block, no target), rows with 3-length lists (no count, as before) |
| Patons mesh (M) | 3 + 9 + 20 + 20 + 12 | 6: V-neck rows 7-9 one row early ("then 1st row once" ignored), sleeve rows 8/11/14 target 17 | 0 | sleeve rows 6-13 ("Rep 3rd to 5th rows", ordinal range not resolved) |
| Lion Brand log cabin (M) | 30 + 26 + 12 × 6 | 2: Front rows 25-26 missing (24 for every size) | 0 | none |
| Bernat lace cardigan (M) | 40 | not audited row by row (scan only): no confident wrong target seen; edging 2nd rnd ≈36 is a computed guess (pre-existing) | — | — |
Not walked: Premier throw / wrap, Bernat basketweave, Stylecraft, King Cole, Sandnes, Furls,
hex socks, C2C (blankets / accessories; time).

### Assertions changed (garments only, with the pattern's truth)
- patterns.fixtures Patons: unchanged in the end (one-piece rule limited to the WHOLE garment).
- patterns.fixtures Caron: sections ['Cardigan/1/1','Shape Sleeve/1/15','Shape Left Sleeve/1/2',…]
  → ['Cardigan/1/18', …] ("Cardigan is worked side to side in 1 piece"); maxRow 7 → rows 1-7
  then row 8 = Shape sleeve 1st row; "Next 6 rows" 25-30 → 32-37 (7 rows above the sleeve
  shaping now counted); Skip first 71 row 47 → 54; maxRow 81 → 116 (XS/S: left sleeve 93-94 +
  22 repeated rows); "2nd row has no total" → row 9 ≈42 (worked even on 42: 1 + 40 + 1).
  Wave F block: section "Shape Sleeve" → "Cardigan", Next 6 rows row 25 → 32 (+2 new
  assertions: the part exists; the 13" sentence is an open stretch).

### Store edits outside my regions (knit regions, one token each, for crochet phases)
`partLines` (knitPhased for crochet too), `knitPhasesOn`, `knitPhaseState`, `stretchInfo`,
`knitSetStretch`, `measureInfo`, `setRowPhases`, `lineInfo` (gate), `knitAfterImport` (crochet
branch first), `knitNormalizeProject` (one call), `gaugeOf` (crochet `lengthGauge` fallback),
`currentTargetInfo` (≈ for `countsComputed`). Knitting behaviour unchanged (its suites green).
