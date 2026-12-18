# Wave M API: crochet-engine

Consumers: counter-3d (the ⋯ menu entry, the counter's "no count" line), the New project sheet
(a length question), any screen showing crochet rows. Feature-detect every call. Status per item:
**LIVE** (green, asserted in `test/crochet.journey.html` / `test/patterns.test.html`) or **designed**.

## 1. Older crochet garment → row-phase rules (⋯ opt-in), store side (LIVE)

A crochet project imported before wave L has no `Project.rowPhases`: its "work until it measures"
lines own no rows and "Rep last 2 rows …" is shown as the sentence. The switch existed
(`Store.setRowPhases(id, true)`); wave M adds the offer, keeps the maker's place and labels the undo.

### `Store.rowPhasesOffer(projectId) → null | Offer`
null when there is nothing to offer: not a crochet project, already switched, or no part has a
stretch or a repeat the new rules would change. Otherwise:
```
{ stretches: n,      // "work until it measures …" / "same length as …" lines, all parts
  repeats:   n,      // "Rep last N rows …" lines that would show the row to work
  keeps: [ { partId, partName, row, line } ]   // parts with rows done: row = rows done,
                                               // line = the sentence of the row being worked now
}
```
### `Store.setRowPhases(projectId, true) → true | false` (signature unchanged)
For crochet it now also:
- **keeps the maker's place.** A stretch the maker has already worked past (they have counted at
  least one row after its old rows) is recorded as ended with the rows the old numbering gave it
  (often 0), `Part.stretches[key] = { rows, planned: false, at, kept: true }` (kept survives
  save / load). `Part.row` and the line being worked are the same before and after (Caron M on old
  row 35, "Next 6 rows", stays there; the 13" stretch it passed reads "ended"). A maker inside a
  stretch, before it, or standing on the first row after it with nothing of that step counted, gets
  the stretch open / ahead exactly as a new import (the stretch is the honest next step there).
  If anything else renumbers (a block of known length), the counter moves to the same line.
  Rows done, history and stitch counts are never touched.
- reads the pattern's gauge from the parts' text for a stretch's ≈ estimate when the project has
  none (`Project.lengthGauge`; never `Project.gauge`).
- **one undo step**, `Store.undoLabel()` = "Switched to the new row rules"; `Store.undo()` puts the
  project back exactly (flag, targets, stretch records, row).
`Store.setRowPhases(projectId, false)` switches back (one undo step).

### For counter-3d (the ⋯ entry; the knitting one is `js/app-knitting.js` ~643 / ~1122)
```js
var offer = typeof Store.rowPhasesOffer === 'function' ? Store.rowPhasesOffer(p.id) : null;
if (offer) items.push({ id: 'crochet-row-phases', icon: '📏', label: 'Use the new row rules',
  sub: 'Stretches count their own rows; repeats show the row to work. Undo turns it off',
  group: 'project', run: function () { askCrochetRowPhases(p.id, offer); } });
// confirm sheet: title 'Use the new row rules?'
// message: 'A “work until it measures …” line becomes a stretch you work until you tap “I’m at the
//   length”, and “Rep last 2 rows” shows which row to work. Your rows done and your place stay as
//   they are' + (offer.keeps.length ? ' (' + offer.keeps[0].partName + ': row ' + (offer.keeps[0].row + 1) + ')' : '') +
//   '. Undo switches it back.'
// confirmText 'Switch it on', cancelText 'Not now'
// on yes: if (Store.setRowPhases(p.id, true)) { render(); undoToast('Switched to the new row rules'); }
```

## 2. A garment's lengths beside its sizes (LIVE)
The Wheat Stitch cardigan's lists "184 (208, 224)" are three LENGTHS (23 / 26 / 28") against nine
body sizes; until wave M they gave no count at all. Now:
- `Patterns.lengths(text, sizeCount) → { count, names: ['23"', '26"', '28"'] } | null` ("For 23
  (26, 28)", chain …" or "Length …: 23 (26, 28)""; never when the list is one number per size).
- The import stores `Project.lengths` (names). Nothing is picked: those rows stay blank.
- `Store.lengthChoice(projectId) → { names, pick: index|null, unread: n } | null` (`unread`: lines
  whose printed number waits for a length).
- `Store.setProjectLength(projectId, index|null) → bool`: one undo step ("Picked the 26" length").
  The picked length's numbers are then PRINTED counts (not ≈): Wheat S at 26" First Section rows
  1-6 = 208, Center Back row 1 = 100; nine-size lists still read the body size.
- Parser: `opts.lengthCount` / `opts.lengthPick`; a line whose number came from the length list has
  `Line.forLength = index`.
**For the New project sheet / counter (shell or counter-3d):** when `Store.lengthChoice(id)` has
`pick === null`, ask once beside the size: "Which length? 23" · 26" · 28"" (the pattern's own
words: "the starting chain sets the length") → `Store.setProjectLength(id, i)`. A counter row with
no count whose `Store.countBlankWhy(prt).kind === 'length'` can offer the same question.

## 3. Repeats of one ordinal round with colours (LIVE)
"Rep 3rd Rnd 3 times changing from colours A to B alternately" / "ending with A." (Stylecraft hood):
`Store.lineInfo(prt, row)` resolves rounds 4-6 to the 3rd round, `cycle` k of 3, and `shown.text`
reads the colour of that working ("3rd Rnd: Using A, …" for rounds 4 and 6, the printed B for
round 5). `li.colourSwap = { from: 'B', to: 'A' }` when the yarn was changed from the printed one
(null otherwise): show it ("Yarn A this time"). A colour sentence the store cannot read in full,
or one that disagrees with "ending with …", resolves nothing (the sentence, as before).

## 4. Why a crochet row has no count (LIVE)
`Store.countBlankWhy(prt[, row]) → { kind, text } | null` (null when the row has a count).
kinds: `length` (pick a length), `size` (the list is not one number per size), `shell` (groups into
spaces, nothing printed), `per-working` (inside "Rep 3rd to 5th rows": only each working's last row
is printed), `repeat-end` (only the repeat's last row is printed), `half` (the line stops
mid-instruction). `text` is one plain sentence. **For counter-3d:** crochet today shows nothing
where knitting shows "· count unknown" with a "?"; for crochet, when `countBlankWhy` answers,
show "· no count" and open a sheet with `why.text` (the knitting sheet `openCountWhySheet` /
`countWhy` in `js/app.js` ~4402 has the shape: add `if (!target && Store.countBlankWhy) { var b =
Store.countBlankWhy(prt); if (b) return { kind: 'unknown', tag, line, short: '?', text: b.text }; }`
for crochet parts).

## 5. A book of designs names each one (LIVE)
`Store.splitSections(text)[i].design = { name, index }` when the document is a book with a table of
contents ("Beginner Granny Afghan ...... 32"): each section belongs to the design whose page it
starts on (the contents' page numbers checked against the page marks; chapter headings such as
"Crochet Afghan Patterns" skipped). A section the book left unnamed takes its design's name.
AllFree ebook: 12 designs (2 tutorials that have rounds + the 10 patterns), Hello Kitty's "Head" and the
Tiger's "Head" told apart. Absent on a single pattern. `Store.sectionLabel(sec)` →
"Squares Throw · Border" (the name alone without a design). **For shell-ux (import list):** group
the list under `sec.design.name` headings (or show `Store.sectionLabel(sec)`), and carry the label
into the part name if the project should keep it (part names are not changed by the engine: the
fixture suite keeps the plain names).

## 6. C2C graphs (LIVE, data only)
`Patterns.c2cGraph(text) → { width, height, rows, tiles: [n per diagonal row], colours } | null`:
the Magic Yarn mountain is an 80 × 100 graph in 179 diagonal rows (tiles 1, 2 … 80, held to row
100, then down to 1). Which square is which colour is only in the picture: not read. Not wired: a
screen could offer "C2C: 179 rows" as a counted part with these tile targets (marked worked out).
The Furls shawl PDF has no text layer (pdf.js: "may be scanned images"): it cannot be read as rows.

## 7. Decision: a length the gauge already turns into rows stays a ≈ row target
"Collar Edging … until it measures 6"" with the pattern's gauge (≈ 15 rows), and the Patons
ribbing, keep their ≈ row target and are not stretches. Reasons: the number comes from the
pattern's own gauge (not a guess), it is short trim worked to a count more than to a tape, the
tester liked "row 3 of ≈ 15", and as a stretch it would lose its target and progress bar. It is
marked ≈ ("worked out by the app") so the maker knows to check the length. Body lengths (no
gauge-to-rows in the part) stay stretches.

## 8. Tester round (docs/wave-m/testers/crocheter.md), what moved in the data
- **Square sets** (`splitSections`, crochet): "All Remaining Squares-Joining" / "Work Rnds 1-4 same as
  First Square" / "Square 1 (Make 7 More) … Square 10 (Make 4)" becomes the part "All Remaining
  Squares", `makeCount` 55 (the sum), with the First Square's rounds 1-4 in front of its own Rnd 5.
  "SQUARES 1 (2, 3 … 10)" is a colour-sequence label: no sizes.
- **Ebook import**: `importPatternSections` never lets a section of one design overwrite a same-named
  part of another design in the same import; the second one is named `Store.sectionLabel(sec)`
  ("Blush Rose Afghan · Border"). A design's last part stops at the next design's title line.
- **Colour per repeated round**: "Rnds 3-6: Repeat Rnd 2 with B, D, F, A." → `lineInfo(prt, n).shown`
  is a copy of Rnd 2 with "join E" → that round's colour; `li.colourSwap = { from, to }` (as the hood).
- **Open repeats**: "Repeat Rows 2-3 around the sleeve edge" / "Rep Rows 2-3 for ribbing around the
  front opening" are stretches (`l.stretch = { open: true, ends: { kind: 'around', what } }`): the
  part has no last row. Screens that name a stretch's end by `ends.kind` see `'around'` (say "until
  you are all the way round the <what>").
- **Slip stitches that do not count** (counter only: `parse(text, { counter: true })`, set by the
  store for crochet): a part whose row says "(these do not count as sts)" or prints "7 sc, 2 sl sts"
  counts its worked-out rows without them (Wheat cuff/trim 7). `expand()` still draws every loop.
- **"+ the setup row"**: a "total of N Rows" that counts the setup row ends the numbered rows at
  N - 1 (store, `crochetSetupCounted`; Wheat First Section at S: 28 + setup = 29).
- **Size blocks after an "On Rnd 4, begin decreases as follows: …" sentence**: that sentence is round 4
  (`kind 'row'`), the size's block starts at round 5.
- **Making-up notes** under a "MAKING UP" heading / after a repeat line no longer attach to the last
  written round. **Title**: a cover page that only says "FREE / online / pattern" takes page 2's first
  line ("Crochet Hoods in Special Chunky").
