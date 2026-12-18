# counter-3d API notes (wave M)

## DiagramGeo
- `construction(parts)` / `assemble(parts)`: a part item with `lengthOpen: true` (a piece whose
  "work until it measures" stretch is not ended) keeps a back + front + sleeves set on the pieces
  board: `{ kind: 'board', reason: 'the back’s length is not known until you end its … stretch, so
  the pieces are not put together yet' }`. app.js sets it on the merged piece items.
- `roundMetrics(round)` is memoised per stitch list (WeakMap; checked against count and height,
  returns a copy). Callers must not rely on mutating its result.
- Knit rows: the drawn list per source list is memoised when no cable pull / partial applies;
  `knitEase` builds scaled copies (it no longer mutates `w`).

## Diagram (renderer)
- Knitting rounds whose stitches / inc / dec are content-equal to the previous model's are reused
  (layout not re-run). The store may hand new but equal arrays; that stays cheap.

## Counter screen (app.js, counter region)
- `#length-ask` (under `#stitch-dev`): "Which length?" buttons `.length-ask-chip` on a crochet row
  whose `Store.countBlankWhy(prt).kind === 'length'` while `Store.lengthChoice(id).pick === null`.
  A tap: `Store.setProjectLength(id, i)`, toast "Making the 26" length · Undo".
- countWhy kinds added: `blank` (any other countBlankWhy) and `length` (sheet "Which length?" with
  "Pick your length" → `ctx.openLengthSheet`).
- ⋯ → This project → "Use the new row rules" (`data-menu="crochet-row-phases"`) when
  `Store.rowPhasesOffer(id)`; confirm → `Store.setRowPhases(id, true)`, toast with Undo.
- Stitch button: a press whose release opened a sheet counts nothing; a stale press is ended by the
  next primary pointer or `lostpointercapture`.
- Viewer caption: knitted open tubes "Tube" / "Tapered tube", `knitRole: 'sleeve'` → "Sleeve";
  a crochet part that turns from rounds to rows → "Rounds, then rows" with a note.

## test/counter.shots.html
`?file=…&craft=…&part=<regex>&nth=<k>&row=…&stitch=…&theme=…&open=work|menu|check|viewer|length|
rowrules|rowrules-yes&phases=off&whole=1&report=full` → title `ready: counter`, `body[data-report]`.

## Hand-over to diagram-3d (js/diagram*.js, test/diagram*)
- The workmode.test hang was NOT in your files: a SyntaxError in my own test block (`var ro`
  beside a block-level `function ro` in test/workmode.test.html), so the page's script never ran.
  Fixed; workmode 301 / 0. The real counter never froze (app.js parses and runs).
- State of your files: diagram 285 / 0, diagram-quality 33 / 0, diagram-model 528 / 1 (the old
  1,500-row timing, 63 ms vs 60 under load; red on the wave L baseline too).
- Mine in them this wave: knit round reuse by content (`sameRecs`, `CANON` in diagram.js);
  `roundMetrics` memo and `KNIT_ROW_MEMO` in diagram-geo.js; `knitEase` copies instead of
  mutating; `construction()` puts a set with `lengthOpen` pieces on the board (asserted in
  diagram.test, K1 block).
- Open, yours now: (1) the bee's wing in rounds then rows (Big size, rows 3–6 turned, a slice
  left out) is drawn as a closed disc; it needs a gap in a crochet ring (geometry + renderer).
  The viewer caption says "Rounds, then rows … the 3D still draws them as rounds" (app.js
  `roundsThenRowsAt`); drop that note when it is drawn open. (2) top-down yoke (Bernat) is
  "this construction is not put together yet". (3) Amigurumi check I used: layout bands + vertex
  signature of bee / panda / snowman / turtle against the main folder: all SAME at hand-over.
- `test/counter.shots.html` (still mine) reads the drawn piece back: `&report=full` gives
  `numberOverlapPx` etc.
