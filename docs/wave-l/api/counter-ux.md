# API: the counter screen (wave L, counter-ux)

Status: LIVE in `js/app.js` / `css/app.css` (crochet / knitting project screen, working-mode HUD for
counter crafts). Every name here is feature-detectable. Owner: counter-ux. Read this if you own a
craft (the parity list in §1 is the benchmark) or paint into the counter (knitting, §2–§4).

---------------------------------------------------------------------------------------------------
## 1. The crochet benchmark: every detail the counter shows a maker

Walked on real imports (bee amigurumi with three sizes, panda, Caron cuff cardigan) at 375 × 812.
Each craft's report should say has it / partial / missing / does not apply for each line, or its
own best version where the craft differs (a cross-stitch "row" is a block or a colour; a sewing
"row" is a step).

**Where am I**
1. Project name and emoji in the header; tap to edit.
2. Size tabs for a multi-size booklet (one per size, ✓ when done, "⋯" per size: progress, make a
   template, remove the size with Undo).
3. Part chips: name, "made N of M" badge (`Wings 0/2`), ✓ when done, **a progress bar along each
   chip's foot** and "4 of 10 rounds done" in its accessible name (wave L), "＋ part".
4. Row card: **"ROUNDS DONE"** (the big number counts rows *completed*; wave L says so in the label,
   the same words as working mode), the size the numbers are for ("· M"), the big number (tap = set
   the row count, Enter on keyboard), − / + buttons, the row bar with **"4 of 10"** (≈ when the total
   came from a length), "· piece 1 of 2" when made twice.
5. Repeat readout above the card when a row repeat is on ("Repeat 2 of 5 · row 3 of 4").
6. Setup / foundation line on row 1 ("Setup · Ch 31").
7. Yarn: the current yarn as a swatch in the pattern tag; on the row it changes, a coloured strip
   "● Change to black" (or "at the end of this round"); the rounds → rows turn ("↻ Turn · rows from here").
8. Pattern line: "RND 5" tag (≈ when the row number is counted on past an "until it measures"),
   the instruction with **the chosen size's numbers marked**, the parser's notes under it. Tap =
   the whole pattern sheet. Wave L: the tag wraps above when long; the line is never cut to one line;
   **"More ▾" when it is cut short, "Next ▾" otherwise**: open, every word plus the next row
   ("Next · Rnd 6 · …", "same as this round", "Last: this is the last round of Body", "Then: Wings
   2 of 2, from rnd 1").

**What do I tap**
9. The stitch button (largest target; the 3D piece lives inside it when on); "tap" hint until the
   first count.
10. Stitch readout: plain "stitch 7", or groups of the project's group size ("Group 2 of ≈ 3 ·
    stitch 4 of 10"), or the row's own repeats in a maker's words (wave L): "Repeat 3 of 20 · stitch
    2 of 4", "Before the repeats · stitch 1 of 1", "After the repeats · stitch 2 of 2".
11. Stitch bar "13 / ≈ 24" (≈ = worked out from the instructions, not printed).
12. "≈ why" / "≠ why" / "? why" badge: one sheet saying what the count rests on, the line quoted,
    the part's count report and "See every round checked" (CheckSheet).
13. Deviation line: "3 more than the pattern's 24"; "Pattern says 36 · instructions add up to 24";
    "Pattern lists 6 / 8 / 10 here — not one per size".
14. "count unknown" when a knitted row has no total (knitting).
15. −1, Undo, reset stitches, ⤢ Work in 3D (working mode), 3D view.

**Mistakes are cheap**
16. Undo in the bottom bar (and in working mode); **wave L: the toast and the announcement say what
    came back** ("Undone · back to 4 rounds done", "Undone · stitches back to 3", "Undone · back on
    Wings", "Undone · the alert is gone").
17. Row −, "Back to round 5" announced; row 0 of the first piece does nothing (no history eaten).
18. Set the row count: tap the big number ("Rounds completed", − / + steppers, a sentence saying
    what the counter will show and which round you will be working).
19. "Already finished — undo a row to keep counting" once, when tapping past the end.

**Parts and celebrations**
20. Piece done: confetti, "Wings 1 of 2 done! Starting wings 2."
21. Part done: confetti; **wave L: "Body complete ✓ · next: Wings" with a Go button** (the next
    unfinished part after it, same size), announced "Body complete. Next: Wings".
22. Size done (multi-size): sheet "finish here or go on"; project done: finish sheet listing parts
    still open, "Finish anyway".
23. Part editor (tap the current chip): name, how many, worked in (auto / rounds / rows), orientation,
    terms, target rows, pattern text; Parts sheet in ⋯.

**Honest detail and notes**
24. Alerts on a stitch / row (🔔 Alerts N in the bottom bar; flash + toast "Stitch 12 — check your
    pattern").
25. Placing notes (📌, lit when the part has one).
26. History, checklist, notes, status, yarn colours, save as template, import pattern — in the
    grouped ⋯ menu (Working / The pattern / Tools / This project / Save and share / Help).
27. Timer chip (⏱ until started).
28. Keep awake (☀).

**Working mode (the same engine for every craft, `def.workMode`)**
29. Header: ✕, whose part (wraps to two lines, never "…"), Options ▾ (worked in, way up, terms,
    keep awake).
30. Readouts: ROUNDS DONE big + "/ 10", STITCHES big + "/ ≈ 15", the stitch readout under it,
    "piece 1 of 2", RS/WS chip (knitting).
31. The pattern line (same nodes as the counter), hints (setup, yarn change, turn, short rows,
    knitting chips, deviation), next row.
32. Corner buttons: −1, Undo, **− RND** (wave L: the word beside the glyph), **+ RND**; keys: Space /
    Enter count, arrows and PageUp / PageDown (pedal) move rows, Escape closes. **Options → "✋ Buttons
    on the left"** (wave L, every craft's working mode, remembered on the device) swaps the corners.
33. Tip "Tap anywhere to count · swipe to turn" until the first stitch.
34. Announcements: open / close say the count ("Round 4: 3 of 18 stitches").

---------------------------------------------------------------------------------------------------
## 2. How a counter craft paints into the screen — `def.counterPaint(p, prt, nodes)`

Called at the end of every counter paint (row and stitch taps included: keep it cheap, no layout
reads). `nodes = { extra, patternLine, patternTag, patternText, patternNotes, rowLabel, finished,
hook }`. `extra` is the chip row under the pattern line (`.knit-extra`; the shell creates it and
puts it right after the "More ▾" toggle).

**Chip order (wave L rule, so chips never fight for one line).** The visual order is knit-ux's CSS
`order` in `css/knitting.css` (cards first, then where-in-the-pattern, shaping, chart, length / pair,
reference chips last) — the table below is the same order in words; a new chip takes the rank of its
kind (or `data-rank="7"` for a reference chip). Cards (anything not a `.knit-chip`) always show.
**Folding (live):** with more than three small `.knit-chip`s showing, the reference ones
(`.knit-terms-chip`, `.knit-note-chip`, `.knit-yarn-chip`, `.knit-pickup-chip`, `.knit-mirror-chip`,
`.knit-notread-chip`, `[data-rank="7"]`) get `.chip-folded` (hidden) behind one `.chip-fold`
"+N more" chip, only when at least two would fold. A tap shows them all until the row changes. The
working-mode HUD mirrors the same row.

| rank | what | examples |
|---|---|---|
| 1 | what to do on this row, needs an answer | "I'm at the length" card, short-row card |
| 2 | where in the pattern | chart row, stretch, repeat position |
| 3 | shaping now | "dec 1 each end" |
| 4 | the other piece | two at a time |
| 5 | panels, markers summary | "Panel B · row 3 of 8" |
| 6 | length estimates | "📏 2 in ≈ 9 rows" |
| 7 | reference | 📖 glossary, terms |

Unranked chips count as rank 5. RS / WS and the cable ring go in the row label (`rowLabel`), not
in `extra`.

## 3. Working-mode readout rules (counter crafts and `def.workMode.readout`)

- Big digits for the two things a maker checks from the lap: the row (or step / block) and the
  stitches, each with its "of N" beside it ("/ 10", "/ ≈ 15"). Never more than two big cells.
- Captions in caps, the maker's word: ROUNDS DONE / ROWS DONE, STITCHES, STEP, BLOCK.
- The sub line under a cell is one short phrase from §1 item 10; no internal words ("group 1 of 1",
  "part index").
- The line: tag + text, the tag wraps above when long, text up to 3 lines (2 on short screens),
  notes up to 2 lines, never "…" on the title. The next row: up to 2 lines.
- Corner buttons carry a word when a glyph alone is ambiguous (− RND beside + RND).
- `say` is one sentence for open / close: "Round 4: 3 of 18 stitches".
- Announce on row change and milestones (group / repeat done, colour change, part done), not on
  every stitch.

## 4. Hooks and classes

- `#pline-more` (`.pline-more`, `.only-next` when there is nothing cut short), `#pline-more-btn`
  (`aria-expanded`), `#pline-next` (`.pline-next-tag`, `.pline-next-text`); `.pattern-line.expanded`.
- `.counter-label .row-word` — the "ROUNDS DONE" word.
- `.tab.has-progress` with `--part-pct` — the part chip's progress bar.
- `App.__counterQa` (QA only): `readout(prt, stitch, g, target, approx)`, `peek(p, prt)`,
  `more()`, `undoSentence(a, b)`, `snap()`, `nextPart(p, prt)`, `partProgress(p, prt)`,
  `openHistory()`, `openParts()`, `openJump()`.
- `test/counter.shots.html` — a real fixture opened on the counter for headless screenshots
  (`?file=bee.pdf&row=5&open=work|more|menu|part|viewer|history|parts|jump&theme=…`; sets
  `window.__shotReady` / `window.__shotInfo`).

- Working mode engine (`js/workmode.js`): the Options panel gets `.btn.work-hand` ("✋ Buttons on
  the left", `aria-pressed`) unless the spec says `buttons: false`; the HUD gets `.work-left`;
  `localStorage['thready.workHand'] = 'left' | 'right'` (per device, guarded). Nothing for a craft
  to do.
- More details on the counter (items 12, 16, 18, 24, 26 above): "count unknown" has a "? why"
  badge and sheet; ⋯ → Working → "Go to a round" (`data-menu="goto-row"`); Alerts sheet has
  "＋ Stitch N (where you are)" (`.alert-here`); History reads as days ("Today · 14 rounds done")
  of runs ("**Body** · rnds 3–14 · 12 rounds · 10:02–11:15").
- A row change pushes the 3D piece one frame later (`pushDiagramSoon`), so the numbers paint first.

---------------------------------------------------------------------------------------------------
## 5. Round 2 (2026-11-24)

**Working-mode engine (`js/workmode.js`), for every craft**
- `readout().cells[i].swatch = '#hex'` (3 or 6 hex digits only): a 28 px bordered chip
  (`.work-swatch`, `aria-hidden`) before the big value. Never the only signal: name the colour in
  `cap` or `sub` (xs-ux: "DMC 310" / "Black").
- On its side (landscape), a craft's own surface (not `adopt`) gets the **bigger** free rectangle:
  right of the readout column, or the full width under a short readout (`.work-stack-short` on the
  stack while that is so). `surface().insets(ins)` / `api.insets()` report it; nothing to opt into.
- On its side, a readout column taller than its room scrolls (`.work-stack-scroll`, it then takes
  its own touches): every hint a craft gives is reachable, none hides behind Next (sew-ux's
  three-hint step, asserted at 812 × 375).
- `.work-foot.work-foot-empty` when there is neither a next line nor a tip (no scrim strip).
- ✋ Buttons on the left (above).

**Counter screen**
- Short screens (height ≤ 700 px; ≤ 860 px when an open stretch's card is showing): the stitch
  section comes before `.knit-extra` (the chips and cards step below the button, a scroll away);
  the row card loses its part prefix. Sideways (landscape, ≤ 500 px tall): two halves, the stitch
  section pinned on the right between the bars; the row card, "I'm at the length", the
  instruction on the left; size and part tabs a scroll below. Asserted at 320 × 568, 375 × 640,
  375 × 812, 812 × 375: the whole stitch button above the bottom bar, the instruction on screen.
- `#stretch-proxy` (`.btn.primary.stretch-proxy`): a copy of the open stretch's `.knit-stretch-go`
  ("📏 I'm at the length · 10 cm"), shown only where the card is below the button; it clicks the
  card's own button. knit-ux: keep the class `knit-stretch-go` on that button and "measures <length>
  ·" in the card's text, and the copy follows.
- Readout: one counting group (or none) reads "stitch 0 of ≈ 7" (was "Group 1 of ≈ 1").
- "Go to a round" asks "Which round are you on?" (the one on the hook), says "So 36 rounds are
  done of 40", and "Count rounds done instead" flips the question. `App.__counterQa.goToPlan`.
- Targets say where they came from, from `Store.targetInfo(prt)` (data, wave L): "4 of 10 · from
  the pattern" / "· ≈ worked out by the app" / "· set by you" (`.target-src`, hidden ≤ 700 px tall;
  under the numbers ≤ 860 px), and the same in the part editor's target hint.
- Notes on a round (`Store.rowNotes / addRowNote / removeRowNote`, feature-detected): 📌 Placing
  opens with "A note for a round" (round field = the round being worked, "Add to round 5"), the
  list of the part's round notes (Remove + Undo), then the part-level box ("For the whole part").
  On that round the counter shows `#row-note-strip` ("📌 Place the eyes 6 sts apart", tap = the
  notes), working mode mirrors it as a hint, the row change announces it, 📌 is lit. Knitting's
  stable row `key` is not passed yet (row numbers only).
- Undo: off the counter, the store's own label ("Undone · ticked “Buy toy eyes”"); a Redo button on
  the toast where `Store.canRedo()`.
- The 3D piece after a row change: `handle.setDone` at once (no rebuild), the full rebuild in idle
  time (`requestIdleCallback`, 700 ms timeout), cancelled and asked again by the next row tap,
  dropped when a stitch tap rebuilds first. `App.__counterQa.diagramSoon()` → `{ pending, ran, quick }`.
- The current part's chip scrolls into the strip when the part changes.

**Chip ranks agreed with knit-ux** (their CSS `order` in `css/knitting.css` is the source of truth):
cards first (lead / reference block / not read, then stretch, shaping, calc), then chart / colours,
then until / pair chips, then reference chips (terms, note, yarn, pick up, mirror, not read), which
are the ones "+N more" folds. Walked on the boyfriend Back and Sleeves, the Bernat raglan Body, the
Patons cabled yoke and the Stranded Boot Leg: at most one card and two chips at once on these, so
nothing folds there yet; nothing said twice except the stretch's button and its copy, which are
never on screen together.

## 6. Round 3 (2026-11-25)
- Readout without repeats: "stitch 3 of ≈ 15 · group of 10: 1 of ≈ 2" (the stitch first; the buzz
  group named as one). Repeats unchanged. shell-ux: the counter tour's "Groups and targets" card.
- Pattern tag on a run line: `.pline-run` " · 2 of 3".
- `.stitch-btn.diagram-side`: a wide, short button with the 3D piece lays the head left (46 %), the
  piece right (insets follow).
- Landscape: `.tabs` fixed at the top of the right half; the stitch section starts under it.
- `.target-src-short` (≤ 700 px tall) and a tap on `#row-bar-label` (role button) says the target
  sentence.
- 3D: pushes timed; a row tap pushes at once when the last push was < 12 ms, else `setDone` + idle;
  `Diagram.quality.measure` once, `Diagram.quality.onChange` → live `setQuality` / remount;
  viewer `.viewer-simple` switch. Undo → `ctx.undoWithWords()` when the store has a label.
- Round notes: `{ key: Store.knitRowKey(prt, row) }` on add and look-up when available.
- `App.__counterQa`: `undoWithLabel`, `joinNotes`, `goToPlan`, `quality()`, `diagramSoon()` (+ `direct`, `lastMs`).

## 7. Round 4 (2026-11-25)
- **Crochet phases on the counter** (`#crochet-extra.knit-extra.crochet-extra`, only when
  `Store.isPhasePart(prt)` on a crochet part): the stretch card (knit-ux's `AppKnitting.paintStretch`
  when exported, host `{ extra, patternTag, patternText }`; else built here with the same classes
  `.knit-stretch`, `.knit-stretch-go`, `.knit-stretch-use`, `.knit-stretch-measure`,
  `.knit-stretch-reopen`), the resolved repeat (`.pline-repeat` " · repeat 2 of 12 · row 1 of 2",
  the row's own text, the sentence as the note), the section (`.row-section-tag` "Shape Sleeve row 3 · ").
- ≈ on a target when `Store.isComputed(line)` OR `Store.currentTargetInfo(prt).computed`.
- Readout: single-action rows → "inc 3 of 6 · stitch 5 of 12" (`inc`, `dec`, `sc2tog`, `invdec`,
  `hdc2tog`, `dc2tog`; an inc makes 2, a decrease 1); written repeats as before; else
  "stitch n of N". No buzz-group words.
- Stitch button with the piece: always `.diagram-side` (number left 46 %, piece right).
- One unit word (`unitWordNow`: `Store.partUnitWord(prt, row)` when the engine exposes it, else the
  working row's word) for the label, the Work in 3D cap and both row buttons.
- The feature's name: **"Work in 3D"** (button, session label, announcements).
- Whole piece: parts with the same `knitPiece` merge (rounds in order, `role: knitRole`), only the
  open group's parts; `wholeBase.ref / offset` move the merged piece with `setDone`.
- Knitting side chip: `source === 'inferred'` → "≈ RS/WS", `.knit-side-chip.inferred` (dashed).
- Pattern sheet: a note line already attached to a row is skipped; broken plain lines join
  (display only).

## Changelog
- 2026-11-24: first publish; same day: chip folding live, ✋ hand toggle, Go to a round, alert
  here, history as days. Round 2 (§5): short screens, Go to a round, target source, round notes,
  idle 3D, swatch, landscape insets, scrolling readout column, stretch copy, one-group readout.
