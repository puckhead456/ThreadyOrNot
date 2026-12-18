# Wave M: counter-3d (report, kept current)

Owns `js/diagram*.js`, `js/workmode.js`, the counter-screen region of `js/app.js` / `css/app.css`,
`test/diagram*`, `test/workmode.test.html`, `test/counter.shots.html`.

Baseline (wave L code served read-only from the main folder on a side port, same commit):
workmode 277 / 0, diagram 284 / 0, diagram-model 528 / 1 (the known 1,500-row timing, 70 ms vs 60),
diagram-quality 32 / 0.

## 1. The stitch count over a wide knitted strip — FIXED (seen)
Reproduced through `test/counter.shots.html` (Boyfriend Back, knitting): a strip being counted is
drawn wider than its frame on purpose (`DiagramGeo.fit` clamp `height`, row kept in view), and the
canvas lay under the whole button, so the strip ran through the count: row 5 stitch 60 at 375 x 812
23 px under "60"; row 6 stitch 3: 6 px (375), 5 px (320 x 568), 3 px (812 x 375), 7 px Pixel Wyrm.
Now the canvas itself is the right 54 % of the button whenever the number sits left (`.diagram-side`,
css), with an 18 px fade at its left edge, and the piece is fitted to that canvas. Measured after
(the shots page reads the piece's drawn pixels back): 0 px overlap in all of: Boyfriend row 5 st 60
and st 70, row 6 st 3, at 375 x 812, 320 x 568, 812 x 375, Stardrop Night and Pixel Wyrm; bee
(crochet) 375 and Pixel Wyrm 320; Caron cardigan 375 and Pixel Wyrm 812 x 375; 300-round demo
"148" in Pixel Wyrm at 320 (number ends at 140 px, canvas starts at 148).
`test/counter.shots.html` now sets `document.title = 'ready: counter'` and `body[data-report]` with
`piece` (drawn box, `numberOverlapPx`, `captionOverlapPx`, clamp), so
`WAIT_TITLE=ready: bash tools/headless-shot.sh` works on it. workmode.test asserts the canvas starts
right of the count and its caption.

## 2. First tap after a sheet closes (every craft 5) — not reproduced; two real holes closed
Real input over the DevTools protocol (headless Chrome, 375 x 812, the bee): three sheets (Placing
with typing, Go to a round, the ⋯ menu) x three ways to close (✕, backdrop, Escape) x two targets
(the big number, the stitch button) x 0 / 50 / 150 / 300 ms after the close, a 70 ms press: 72 of 72
taps worked with the mouse, 72 of 72 with touch. No backdrop lingers (the dialog is removed in the
same task), no transition, focus returns to the opener.
What the search did find, on the stitch button's own press handling:
- a press whose release never reached the button made `pointerdown` return early (`if (tapState)
  return`): the next tap was eaten (mouse: one tap; touch: every tap until a cancel). Now a primary
  pointer going down (or the same pointer again) ends the stale press; `lostpointercapture` ends it too.
- a finger lifted after a sheet opened over the button counted a stitch under the sheet (measured:
  2 → 3 with "Go to a round" open). Now it counts nothing.
Both asserted in workmode.test with pointer events (they fail on the old code).

## 3. Crochet 2, menu side: ⋯ "Use the new row rules" — DONE (seen)
From `Store.rowPhasesOffer` (crochet-engine). ⋯ → This project → "📏 Use the new row rules ·
Stretches count their own rows; repeats show the row to work. Undo turns it off", only when the store
offers it. The sheet: "4 “work until it measures …” lines become stretches: you work each one until
you tap “I’m at the length”, and the rows after it are numbered from there. 9 “Rep last 2 rows”-style
lines show the row to work instead of the sentence. Your rows done and your place stay as they are
(Cardigan: 19 rows done). Undo switches it back." [Not now] [Switch]. After: toast "Switched to the
new row rules · Undo"; Caron row 20 reads "Row 20 · repeat 7 of 12 · row 1 of 2" with the row's own
text, 19 rows done kept. Seen at 375 x 812 and Pixel Wyrm 320 x 568 (`counter.shots.html
&phases=off&open=rowrules|rowrules-yes`). workmode.test: 10 assertions incl. Undo.


## 4. Knitting 6, the 3D side: one row tap inside an open stretch — FIXED (measured)
Knitting rows come back from the store as new but equal stitch arrays, so every row tap re-laid
the whole piece. `js/diagram.js` now compares a knit round's stitches by content (`sameRecs`, one
canonical list per content) and hands the renderer the previous arrays; `js/diagram-geo.js`
memoises `roundMetrics` and a knit row's drawn list per source list (`knitEase` no longer mutates).
With knit-engine's `openEnd` stretch (one round added per row tap), 1x CPU: Bernat Sleeves row
tap `setModel` 3.3 → 0.7 ms (layout reused); Boyfriend Back open stretch at row 60: layout 4 →
0.2 ms, `setModel` 4.8 → 1.2 ms; at row 10: 1.9 → 0.9–1.2 ms. A stitch tap: 0.1–0.3 ms.
diagram-quality's "layout of the earlier rows is reused" (red once knit-engine's memo began to
hit) is green again.

## 5. Crochet counter: why a row has no count (crochet-engine §4) — DONE (seen)
A crochet row with no target asks `Store.countBlankWhy(prt)`: the readout says "stitch 0 · no
count" with "? why"; the sheet "Why there is no count here" quotes the store's reason and the row
(Patons mesh cardigan Back row 2, shell row; Sleeves row 6, per-working). The tag in the sheet's
quoted row ("ROW 2") no longer wraps one letter a line (seen before / after at 375).
Wheat Stitch (`cardigan.pdf`), kind `length`: the red "Pattern lists 184 / 208 / 224 here — not
one per size" is gone; under the readout: "Which length? It sets this row's count." with one
44 px button per length ("23" long", "26" long", "28" long"), the same words as shell-ux's
"Which length?" sheet; one tap = `Store.setProjectLength` (one undo step), toast "Making the 26"
length · Undo"; then "stitch 0 of 208". The "? why" sheet is titled "Which length?" with a
"Pick your length" button that opens shell-ux's sheet (`ctx.openLengthSheet`). Seen at 375 x 812,
812 x 375; at Pixel Wyrm 320 x 568 the question sits below the fold (scroll), not hidden.
workmode.test: 8 assertions (store answers stood in).

## 6. Knitting 7 — label done; seams made honest; yoke not drawn
- A knitted tube open at both ends (Bernat sleeve) is no longer called "Dome": "Tube" /
  "Tapered tube", and a part the knit engine marks `knitRole: 'sleeve'` is called "Sleeve"
  (seen: "Sleeve · 54 rounds · 46 around").
- Sweater seams: a Back / Front with a "work until it measures" stretch still open has no known
  length, so `DiagramGeo.construction` now gives the pieces board, never a seamed garment 9.7
  stitches apart: "the back's length is not known until you end its “work until it measures”
  stretch, so the pieces are not put together yet" (app marks the item `lengthOpen`; Boyfriend
  seen). diagram.test asserts it, and that the synthetic pullover still assembles.
- Top-down yoke (Bernat) stays "this construction is not put together yet" (not drawn).

## 7. Crochet 4, the wing in rounds then rows — named honestly, NOT drawn open
The Big bee's wing (rounds 1–2, rows 3–6 turned, skipping the marked stitch) is still drawn as a
closed disc. The viewer now says so: "Rounds, then rows · … rows from row 3 are worked back and
forth; the 3D still draws them as rounds", and its header says "Row 4", not "Rnd 4". Drawing the
open slice needs a gap in a crochet ring in DiagramGeo and the renderer; not done this wave.

## Amigurumi unchanged
Layout bands + vertex signature, main code vs this worktree: bee (6 parts), panda (7), snowman (4),
turtle (5): SAME.

## Fixed / not sure / still wrong
| item | state |
|---|---|
| count over a wide strip | fixed, measured 0 px in every case shot |
| first tap after a sheet | not sure: not reproduced (144 real taps); two real causes of an eaten / extra tap closed |
| crochet row rules ⋯ | fixed, walked through the real menu |
| knit row tap in an open stretch | fixed: setModel 4.8 → 1.2 ms (Boyfriend row 60) |
| crochet "no count" why / Which length? | fixed, seen |
| "Dome" sleeve | fixed |
| sweater seams with stretches open | honest board instead of a wrong seam |
| top-down yoke | still not put together (says so) |
| wing rounds then rows | still drawn closed; the viewer says so |

## For other owners
- crochet-engine / store: generic knit rows could keep the same stitch arrays when unchanged (the
  renderer now compares content, but equal arrays would save the compare).
- Pixel Wyrm 320 x 568, 300-round demo: the "≠ why" badge sits on the deviation text (seen).

## 8. The workmode.test hang — FOUND AND FIXED (release blocker)
Cause: my own test block in test/workmode.test.html declared `var ro` in the same function as a
block-level `function ro(row, s)` (line 574): "Identifier 'ro' has already been declared", a
SyntaxError, so the page's whole test script never ran and the summary stayed "running…" (0
assertions; found by compiling each inline script with `new Function` in the page). Not machine
load, and not app code: js/app.js compiles and runs, the real counter never froze. Renamed to
`roB`; workmode.test 301 / 0 (the length group's 8 assertions included).

## 9. Small screen fixes (seen)
- 300-round demo, Pixel Wyrm 320 x 568: the "≠ why" badge sat on the red deviation text. The
  readout (a flex child of the stitch column) was squeezed to one 20 px line while its text
  wrapped; readout, deviation line and length question no longer shrink. Seen: badge on its own
  line, text under it.
- Wheat Stitch at 320 x 568: "Which length?" now sits above the big stitch button (it was below
  the fold), and the buttons say just 23" · 26" · 28" (aria-label "23" long") so three fit across.
  Seen in Pixel Wyrm.
- Slim stretch button: "I have 70 sts → 70 sts" — the "→ N sts" is dropped when the button
  already names that count (code read; no fixture shot).

## 11. A stretch that ends "all the way round" (crochet-engine `ends.kind === 'around'`) — DONE (seen)
Wheat Stitch Sleeve Cuff / Front Trim row 4: the card's title is "Until you’re all the way round
the sleeve edge" (the engine's `what`), the button "I’m all the way round", and so the slim
button and the working-mode HUD say the same (they copy it). app.js `sayAroundEnd`, applied after
knit-ux's painted card. Seen at 375 x 812, counter and working mode. workmode.test: 4 assertions
(a real "Repeat Rows 2-3 around the sleeve edge" import). workmode 305 / 0.
For knit-ux (owner of `AppKnitting.ui.stretchText` / `paintStretchCard`): saying it in the card
itself would let this rewrite go.

## 10. Tap cost at 4x CPU (A/B, same machine, alternating runs)
Wave L code (HEAD copy served from my temp folder) vs this worktree, median ms per tap,
375 x 812, `counter.shots.html …&measure=1`:

| fixture | stitch before → after | row before → after |
|---|---|---|
| Bernat Sleeves row 27 (knit) | 22.7 → 18.4 | 43.1 → 17.3 |
| 300-round demo, row 150 | 10 → 7 | 19.6 → 17 |
| bee row 5 (amigurumi) | 11 → 11.3 | 6.4 → 5.6 |
| Boyfriend Back row 10 | not measured: the DevTools harness errored on both builds at 4x | |

No case got worse (bee stitch +0.3 ms is noise). Earlier same-build numbers (before my changes,
lighter load): Bernat 16.2 / 14.8, Boyfriend 18.5 / 27.4, demo 2.9 / 11.4, bee 8.3 / 2.3.

## State at hand-back
workmode 305 / 0 (final run), diagram 285 / 0, diagram-quality 33 / 0, diagram-model 528 / 1
(the old 1,500-row timing). Side servers on 8771 / 8772 stopped. Hand-over to diagram-3d in
docs/wave-m/api/counter-3d.md.
