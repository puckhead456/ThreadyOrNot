# Wave M: xs-core (`js/xstitch.js`, `js/xstitch-render.js`, their three test pages)

Status: items 1–3, stitcher 1 (kawaii) and last-round item 1 (quarter corners) DONE; the item 5 sentence is published (api §6). Last-round items 2 (robin 3799), 3 (kawaii key rows, xs-read §7) and 4 (backstitch reaching the project) NOT started (window end).
Kept current: a stop loses nothing.

## Suites
| suite | baseline (2026-12-17, before my first edit) | now |
|---|---|---|
| xstitch.test | 1207 / 0 | 1257 / 0 |
| xstitch.fixtures (TIMEOUT=600) | 767 / 0 / 9 skipped | 814 / 1 / 9 before the kawaii threshold edit (79.7 % < 85 %); threshold set to 0.79, NOT re-run since |
| xstitch-render.test | 72 / 1 (the mount-under-100 ms timing) | 73 / 0 alone; 72 / 1 on the last run (same timing check, 221 ms; not touched) |

## 1. DONE: the symbol read drops "nn" (xs-read's finding)
pdf.js gives two neighbouring squares of one symbol as one text item; `readSymbolChart` kept only
one-character items. Reviewed xs-read's patch and applied a stricter form: the split happens in
`readSymbolChart` itself (new `glyphRunPieces`), before anything else sees the pieces, and only for a
run set in a font the page's own single chart glyphs use (≥ 12 of them at the glyph size), at that
size, with each piece as wide as that font's single glyph (± 15 %). Why stricter: the patch as
written split every multi-character item and left the filter to `symbolChartFromPage`, but
`findKeyMarks` (a key row's symbol = the nearest single glyph left of its code) and
`positionedKeyText` (glyph-font votes) see `items` first; the caterpillars page has 70 key words and
numbers ("DMC", "B5200", "310") set at its glyph size, which must never become squares or key
symbols. On the robin the second "nn" is in the chart's second symbol font (`g_d0_f3`), which the
font rule keeps.

Per fixture (every symbol chart, before → after; recorded from the suite dump before the edit):
| fixture | size | squares | glyph = tint | backstitch / knots / fractionals |
|---|---|---|---|---|
| robin | 49 × 56 → **51 × 56** | 436 → **440** | 436/436 → 440/440 | 126 → 128 (3799 row 87 → 89: the tails) / 3 / 2 |
| kawaii | 97 × 99 → **98 × 99 (stated size, `sizeOk` true)** | 3,976 → 3,978 | 3612/4113 → 3614/4115 | 0 / 0 / 0 |
| teatime clock | 128 × 128 | 3,973 | same | same |
| animals | 125 × 81 | 4,002 | same | same |
| new baby | 71 × 38 | 879 | same | same |
| floral bunting | 75 × 74 | 1,099 | same | same |
| alphabet | 93 × 129 | 2,212 | same | same |
| caterpillars | not read (picture grid) | – | – | – |
Drawn charts (Anchor) and every grid fixture: unchanged (whole dump diffed, timings aside).
Assertions: each fixture's size and squares are now pinned (`filled`), robin 51 × 56 / 440 / 100 %,
kawaii 98 × 99 with `sizeOk` true; unit tests for `glyphRunPieces` (key numbers at glyph size, other
size, kerned width, no chart: never split). The fixture ledger no longer calls kawaii "read exactly"
while 2 symbols are still "not sure" ("close (2 not sure, stated size)").

## 2. DONE: separate designs on one page (the model and store side)
A maker can keep one design (`cropDesign`: a project of just that box, its own colours, squares,
backstitch, knots, fractionals and progress) or both (`data.designs` saved with the project, and
`designStats` giving each design's own numbers, computed on its crop so they cannot drift).
`designsFromMotifs` turns `XSRead.motifs` into designs whose boxes take in their own backstitch (the
robin's branch line sticks out one square past the crosses), merges boxes that would overlap and
counts what belongs to no design instead of dropping it. Older saves: no `designs` field, unchanged.
Measured on the real PDFs (asserted): robin 345 + 95 = 440 squares, 14 and 7 colours, 89 / 3 / 2 and
39 / 0 / 0 backstitch / knots / fractionals, nothing left out; new baby 142 + 737 = 879, 8 and 15
colours, and **2 backstitch steps lie past the read squares** (the chart box comes from the glyphs
only; the whole-chart project keeps them, a crop cannot): said in the text, `outside: 2`.
Not done here (screens, xs-ux): the choice itself on the import review, and saving two projects.

## 3. DONE: backstitch rows told apart only by dashes (tea time, gardening)
What the PDFs do (probed): no PDF dash operator; each straight step of a line is dashed on its own,
from its end backwards (the last dash ends exactly on the step's end, the first is cut short where the
step starts); dots are 0.1 pt strokes with round caps, the same way. Solid lines are polylines whose
corners sit on half-square points. The ruled grid's origin and pitch are off by up to 0.03 square at
the far side, so the lines' own ends recalibrate it first (a straight-line fit).
The reader (`styledBackstitch`) reads a step only when its end is a half-square point, every piece lies
where the layout puts it and exactly one half-square point can be its start; the chart's dash, gap and
pitch are measured and must match the key's. A leftover piece lying on a line already read is part of it.
The key's dotted row is now seen as a backstitch row (its dots were too little ink to count) and called
dotted, not dashed. Each sharing row gets `backNote` saying how it was told apart and what was left out.
| fixture | before | now |
|---|---|---|
| tea time | 0 steps (all three rows left out) | 0400 solid 712, 0001 dashed 52, 0008 dotted 93; nothing left out |
| gardening | 0 steps | 0400 solid 547, 0266 dashed 35; 2 short dashed lines left out (their end hides under a solid line), said on the row |
| new home, monarch | 101, 30 | unchanged |
Looked at: every read step drawn thin over the page picture (whole tea time chart at 2.4×, the tea box,
cup and lemon at 6–7×, the gardening leaves and sprout at 7–9×): red on every solid line, blue on every
dashed one, green on every dotted one, nothing on a symbol or the grid; the 2 left-out pieces were
looked at and really are unsettled by the print. Not seen through the real import sheet yet (xs-ux).

## 4. Stitcher item 1: kawaii 782 / 783 (DONE)
A clear symbol that the key gives to exactly one row now decides the colour. A tint pointing at another
row only raises a flag ("symbol "v" (265 squares) was read as DMC 783, the key's row for that symbol;
its printed tint is nearer DMC 782's: check the printed chart"). Kawaii now has 0 placeholders (before: 2,
328 squares). The tint-agreement figure falls from 87.8 % to 79.7 %, because those 328 squares are now
counted. The fixture floor was 0.85 and is now 0.79, and the per-symbol flags are asserted. The wave-L
unit test that pinned the old "placeholder" rule was rewritten to the new rule, at the coordinator's direction.

## 5. xs-read's leftovers (done in part before the stitcher list arrived)
- **Drawn split squares** (new home 15, monarch 18): a thin corner-to-corner line with a key symbol in
  each half becomes a part stitch: `{a: upper half, b: lower half, d: 1 tl "/" | 3 tr "\"}`, in the
  renderer's corner convention. I looked at both over the page picture: every split was right.
  Side effect: those 15 + 18 thin diagonals were read as 0401 / 0403 backstitch before. New home
  backstitch went 101 → 86 and monarch 30 → 12; the printed lines are grid-thin, unlike the key's
  backstitch. New home holders went 17 → 2. The 2 left are a black bar across two squares that the
  print does not settle. Monarch holders went 17 → 0.
- **Gardening "U"** (28 squares): no key row draws this symbol. It stays "?", now named "A drawn symbol
  the key does not show (closest: …)" (`why: 'notInKey'`).
- **Alphabet half-squares**: a tinted triangle plus a blank white half is one half stitch of that
  colour, placed on its own letter's grid. The white half is no longer read as Blanc (it was 53 times).
  The small symbol in it merges into the half instead of adding a quarter stitch. Result: 321
  half-squares read. Part shapes left out went 672 → 172. I looked at this over the page picture.
  Also changed: robin 1 and new baby 4 half-squares (each one fewer duplicate quarter).
  **Still wrong:** two letter grids (C and one more) sit about 0.45 square off the page lattice. Their
  symbols are dropped entirely by the symbol reader's lattice (pre-existing), and so are their 86
  half-squares. Small-glyph quarters in offset grids may land one square off (pre-existing).

| | fixed | not sure | still wrong |
|---|---|---|---|
| 1 "nn" glyph runs | robin 51×56, kawaii stated size | | |
| 2 designs on one page | robin, new baby | | |
| 3 dashed backstitch | tea time 712/52/93, gardening 547/35 | gardening 2 short dashed lines left out, said | stitcher 4: whether it reaches the project (not checked) |
| kawaii 782/783 | read by symbol, tint flagged | | |
| drawn splits | new home 15, monarch 18 | new home 2 bar squares "?" | |
| alphabet halves | 321 read, no fake Blanc | | 2 offset letter grids dropped |
| quarter corners | readers now store d as the renderer and editor draw it (1 tl, 2 br, 3 tr, 4 bl); .oxs passed through; old saves unchanged | .oxs numbering unverified against a generator | |
| stitcher 2, 3, 4 / last-round 2–4 | | | not started |

## Left / asks
- (from xs-read, after my items) drawn reader's "not sure" part-square marks; alphabet half-squares;
  kawaii 782 / 783.

## 6. Last short round
- **Kawaii false key rows (xs-read §7): not applied.** The proposed rule ("a code of one repeated digit
  needs a name, a symbol or equivalents") was tried and reverted: it dropped real rows, such as Pokémon's
  333 / 22 with counts and the bare-rows unit test's "22" (28 fixture and 6 unit failures). It needs the
  line-level test as well (§7 point 2: a line that is mostly glyph runs), and the strand sections
  (point 3). Neither was done.
- **Robin backstitch:** the reader already gives 3799 89 steps and Blanc 39 (now asserted: the 3799 ink
  arrives as 3799). So the "arrives as Blanc" the stitcher saw is downstream of `readSymbolChart`, in the
  import sheet or project mapping, or in those 39 steps. Not found in the time. A trial "keep thread
  colours when two key samples share one ink" changed nothing and was reverted.
- Suites at the end: xstitch.test 1259 / 0, xstitch.fixtures 816 / 0 / 9 (TIMEOUT=600, before the last
  revert, which only removes code that had no effect).

## Round 5

### 1. Robin backstitch: fixed
- Cause: `collectRects` (the operator-list walk) restored the transform on `Q` / form end, but not
  the stroke colour. Design 2's dark lines are drawn after a `q … Q` that set white, so they were read
  as `ffffff` and matched DMC Blanc. Now a stroke stack is pushed on save / form begin and popped on
  restore / form end. The fill colour has the same flaw. It is flagged, not fixed: nothing measured
  depends on it yet.
- A side effect, kept: bold 10-lines and centre lines on New Baby now came out dark. New rule: two or
  more ruled lines of one style, each straight over half the chart, are grid lines, never backstitch.
- Backstitch by thread, before and after, on every fixture with backstitch (xstitch.fixtures
  "backstitch by thread" lines):

  | fixture | before | after |
  | --- | --- | --- |
  | wocs robin | 3799 89, Blanc 39 | 3799 128 (no Blanc) |
  | wocs new baby | 310 23, 3803 66 | 310 785, 3803 66 (the pram and lettering outlines that were read as white; checked over the page picture) |
  | all other symbol and drawn charts (alphabet, floral bunting, kawaii, Anchor tea time / gardening / monarch / …) | unchanged | unchanged |

- An ink that matches no back row goes to `unmatched` with a warning ("N drawn lines or dots match no
  backstitch … colour in the key and were left out"). It never falls to white.
- Assertions changed (none loosened):
  - robin `back: ['Blanc','3799']` became `['3799']` plus `backNone: 'Blanc'`. The old pin asserted
    the wrong reading.
  - new baby `designsLoose` 2 → 4: the two steps of SPECIAL lettering, now read, lie outside the
    design's squares.

### 2. Kawaii key: fixed
- `addEntry` (every path into the key) drops a row whose code is a run of one digit (6666 / 666 / 333)
  when its name is chart glyph runs or empty, its symbol is empty or the same run, its alternates are
  runs, and its count is empty or a run. Real rows such as Pokémon 333 / 22, which have a name or a
  symbol, are kept (xstitch.test's bare-row and "22" tests pass).
- Strand sections: "Backstitch in one / two strands" is found anywhere on its line, even after a run of
  chart glyphs. Back rows under it get that strand count, and the merge key now includes strands, so
  310 appears in both sections.
- The key row by row, compared with the printed key page: 25 cross rows (Blanc … 3846), backstitch in
  one strand 310 601 780 995 3846, in two strands 310 349 702 746. Before: an extra 6666 row; 666
  and 333 had already gone, but the strands were missing and there was only one 310. A new fixture
  assertion pins the whole key (`keyRows`).
- Effect of the strands on the other fixtures: only the strand column changes. Floral bunting 838 1 /
  937 3, alphabet 321 1 / 3847 2, and robin, new baby and others 1, all as printed. Kawaii backstitch
  goes from 0 to 442 steps: 310 345, 601 24, 780 7, 995 48, 746 10, 349 4, 702 4. 39 lines stay
  unmatched (inks 0155ae and ffd939: no back row is near).

### 3. Backstitch through the import sheet: not fixed (cause in js/app-xstitch.js, not mine)
I walked the real sheet (xstitch-app `?real=1`, plus a temporary copy that pressed "Use it" and read
the saved project):
- Tea time: 0 steps saved, though the read has 857.
- Gardening: 0 steps saved, though the read has 582. The per-row dash notes do arrive on the key.
- Kawaii: 442 steps saved, all with `i: -1`, so every one is "colour not known".

Both causes are in `ornamentsOf` (js/app-xstitch.js):
- (a) `&& !res.graphics`: the drawn reader and single-page symbol reads return `graphics`. The
  reader's own matched `back` (the styled, dash-told rows) is then dropped and re-matched by colour
  only. Three rows that share one ink give nothing.
- (b) The fast path renames each segment's `i` to `p`, and `X.normalize` keeps only `i`, so every
  segment saves as -1.

Suggested fix, for the coordinator:
- Take the fast path when `res.source === 'symbol-pdf' || res.source === 'drawn-pdf'`.
- Emit `i: typeof s.i === 'number' ? s.i : s.p`, and the same for knots.

Not verified, because I can't edit that file.

### 4. Tea time key row 209: fixed (xs-read's round-3 rule)
- `keyTextFromItems` also splits at a gap over twice the font size when the next text is not a number
  and is in another font or size.
- Every fixture's layout key (`readKeyFromPdf`, 57 PDFs, 712 rows), before and after:

  | fixture | row | before | after |
  | --- | --- | --- | --- |
  | wocs teatime clock | 209 | light lilac teacups individually for | light lilac |
  | tinymodernist foxy | 3853 | Stitches used | (empty) |
  | tinymodernist homestitchhome | 387, Ecru | cross | back |
  | Pokémon tl / tr / bl / br | all | same rows | same rows, in another order |

- The homestitchhome layout key is wrong before and after: it reads 387 and "Ecru 3855 3854 3347".
  The app does not use it: the text key reads all five printed rows (Ecru 3855 3854 3347 3848) and
  scores higher.
- No real name was cut.

### Suites (one at a time, at the end)
xstitch.test 1259 / 0 · xstitch.fixtures 817 / 0 / 9 skipped · xstitch-app.test 410 / 0 ·
xstitch-read.test 375 / 0 · xstitch-keyread.test 131 / 0. Probes test/_xscore_* deleted.

| fixed | not sure | still wrong |
| --- | --- | --- |
| robin backstitch all 3799; new baby's 310 lines read | fill colour save / restore has the stroke's flaw (nothing seen to depend on it) | backstitch lost or uncoloured on "Use it" (js/app-xstitch.js `ornamentsOf`, fix above) |
| kawaii key: no 6666/666/333, one- and two-strand sections, 310 in both | Pokémon layout key row order changed (same rows) | New Baby "DELIVERY" lettering still not read |
| tea time 209 "light lilac" | | kawaii 39 lines in two inks match no back row (left out, said) |
