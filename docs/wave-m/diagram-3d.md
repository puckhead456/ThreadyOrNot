# Wave M: diagram-3d (report, kept current)

Owns `js/diagram*.js`, `test/diagram*` (handed over by counter-3d; no separate hand-over note was
found at start, 20:06Z: counter-3d.md "Where I stopped" was read as the note; the files were last
touched 19:36Z).

Baseline before my first edit (worktree code, 20:05Z): diagram 285 / 0, diagram-quality 33 / 0,
diagram-model 529 / 0.

## 1. The wing worked in rounds, then rows (Crochet 4) — drawn open (needs the store line to reach the screen)
**Geometry and renderer: done and tested; the real screen needs one line in the store (ask below).**
- `DiagramGeo.classify` / `layout`: a crochet round marked `workedIn: 'rows'` after rounds is a
  turned row. The first turned row is worked into `used` of the round's stitches (an increase is
  one base stitch, a chain none, a decrease two), so `gap = count − used` stitches are left out
  (the bee: 12 − 11 = 1, the marked stitch). Each turned row of c stitches covers c / (c + gap) of
  the circle (17/18 … 35/36) and is walked as a ring of its own fabric plus the gap, so the slot
  has parallel sides one stitch wide and the disc lies flat (height 0.78 vs 1.28 drawn closed: the
  closed drawing made a shallow cup out of rows that only grow 5, then 6). Bands carry `sweep` and
  `turn` (−1 / +1 alternating), `cls.openSlice = { from, sweep, gap }`.
- `js/diagram.js` `buildRoundBand`: a band with `turn` lays its slices over `sweep · 2π` only, and a
  `turn: −1` row runs backwards (as rows on a sheet do), so the done range and follow mode fill
  each row from the end it was started at; the chunk hash includes sweep / turn.
- Looked at (headless, from above, turned, below, finished and mid-row 6 at stitch 9): a flat disc
  with a narrow slot from round 2 to the edge; the working row's wire grid stops at the slot.
- Amigurumi unchanged: every section of bee, panda, snowman, turtle (22 parts) — band layout hash,
  vertex and triangle counts — identical between the main folder (port 8771) and this worktree.
- diagram.test: 5 new assertions (sweeps, parallel slot + alternate ends, flat, nothing changes
  without the flag, renderer angles).

### For the owner of `js/store.js` (crochet region; crochet-engine has finished): the one line
In `buildDiagramModel`, right after `if (knit && line) knitRoundFields(roundRec, line);`:
```js
        // wave M (diagram-3d): a crochet round turned and worked in rows (the bee's wing) is drawn open
        if (!knit && mode === 'rounds' && rowWorkMode(prt, row, proj) === 'rows') roundRec.workedIn = 'rows';
```
(`rowWorkMode` already lets the owner's explicit chip win.) With it, the Big bee's Wings section
draws open on the counter and in the viewer; without it nothing changes anywhere.

### For counter-3d (`js/app.js`, viewer caption) once that line is in
In `shapeSummary(model)` (the block "wave M (crochet 4)", around line 7762), drop the clause
`'; the 3D still draws them as rounds'` from
`bits.push('rows from row ' + turnAt + ' are worked back and forth; the 3D still draws them as rounds');`
so it reads "rows from row 3 are worked back and forth". Keep the name "Rounds, then rows".

## 3. Sweater pieces meeting at the seams (Knitting 7, Boyfriend) — FIXED once the stretches are ended
With every stretch ended (walked in the real app: `test/_d3d-app.html` probe, deleted at the end —
Boyfriend imported through `Store.importPatternSections`, each stretch planned at the app's own
≈ estimate, the Front's "same length as Back to beg of raglan shaping" ended at the Back's 86 rows,
then the viewer's Whole piece): before, `sweater-flat` with "the pieces did not meet (7.4 sts at the
side seam)"; now "The whole pullover · the pieces sewn together", side seam gap 0.0000 st, sleeve
underarms 0 st. Two causes, both in `DiagramGeo` (`sheetWrap`, `sweaterPieces`, `assemble`):
- Each piece was wrapped round half an ellipse of its OWN row width, so a front of another width
  (cabled 75.5 against 76; rib 67.5 against 58.4 / 73 — the store gives the Back's stretch rows as
  plain records, the Front's as rib) stood off the back. Now below the underarm the body is one
  tube whose girth at each height is the back's row plus the front's row drawn at that height
  (`wrap.mate`, a step lookup by height), each piece covering its own share: the seams meet at
  every height by construction. Equal widths give exactly the old wrap.
- The Front's rows add up to another height than the Back's (rib rows read 0.5 high on one,
  0.75 on the other: underarm 60 vs 66). The Front is now eased like a sewn seam: hem to hem,
  underarm to underarm (`wrap.yOwn` / `yHem`), rows above moved up with it. The check pairs each
  back row with the front at the same height (`checks.sideSeamRow` names the worst row).
- Looked at: 375 × 812 real viewer, front / side / back headless: the side seams closed.
  Still visible, not mine: a dark ledge near the Back's hem (its 2 rib rows are drawn at rib width,
  its 18 stretch rows at plain width), and the Front's Shape Neck (both neck sides stacked as one
  strip of 10 → 2 stitches) stands up as a spike over the neck.
- diagram.test: a Front 4 stitches wider and 4 rows longer to the underarm meets the Back (gap 0,
  front underarm 70.46 eased onto 67.46); the plain pullover still 0.
- Per-tap cost (my own probe, 1x CPU, button canvas, `setModel` median of 30 row taps):
  Boyfriend Back (continued) at row 60: 0.7 / 0.8 ms (main folder's wave L code 11 / 12.7 ms);
  Bernat Sleeves: 0.3 ms (main 4.2–6.5 ms); a stitch tap 0.2 ms. The knitted single-piece path
  does not reach the new code. The whole-garment rebuild (assemble + setModel, not on the tap path):
  82 ms for the Boyfriend.

## 2. Top-down yoke (Bernat raglan) — KEPT the honest sentence
The numbers fix the split but not the hang: 204 = 120 + 2·46 − 4·2, so the body takes 58 + 58 yoke
stitches, each sleeve 44, with 2 cast on under each arm. They do not fix the lengths. The Body is one
120-stitch round with an open "until it measures 12"" stretch. The Sleeves are 46 and then rounds with
no count. No divide round reaches the model, and the Yoke group mixes the flat neck rows (36 → 76) with the rounds
(76 → 204). A body and sleeves hung from the yoke would be drawn at lengths the app invented, so
`construction()` still returns "this construction is not put together yet" (roles yoke / body /
sleeve / neckband), and each part's own 3D stays as it is. To draw it truthfully, the store has to put the divide round
(which stitches go to the body, which to the sleeves, and the underarm cast-on) on the Yoke's model,
and the Body's and Sleeves' lengths have to be known (their stretches ended).

## Status (end of the session)
Suites (one at a time): diagram 285/0 → 291/0; diagram-quality 33/0 → 33/0 (once 32/1 on the row-tap
timing, 2.3 vs 2.1 ms, then 1.4 ms on two re-runs); diagram-model 529/0 → 528/1 or 529/0. The 1,500-row
timing (60 ms limit, 61.9–62.7 ms) is flaky. That page loads only store / patterns / pdftext and none of
my files, so it does not come from my changes. Amigurumi (22 parts: bee in 3 sizes, panda, snowman, turtle): same band
hashes, vertices and triangles as the main folder. Probes test/_d3d-* are deleted.

| item | state |
|---|---|
| 1 bee wing, rounds then rows, drawn as an open slice | fixed in the geometry and renderer; needs the store line (above) to reach the screen, then counter-3d's caption drop |
| 3 Boyfriend side seams with the stretches ended | fixed (gap 0 st, caption "The whole pullover") |
| 3 Back hem ledge, Front neck spike | still wrong: comes from the store's row records, not the seam |
| 2 Bernat top-down yoke | kept the honest sentence: the lengths and the divide are not in the model |

Note for the coordinator: the dev server on 8766 stopped answering mid-session (it came back later).
I used my own servers on 8779 (worktree) and 8781 (main folder, read-only), both stopped now.
