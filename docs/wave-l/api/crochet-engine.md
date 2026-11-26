# Wave L API: crochet-engine (crochet paths of `js/patterns.js`, crochet regions of `js/store.js`)

Consumers: counter-ux and shell-ux (`js/app.js`), knit-ux (the stretch card in `js/app-knitting.js`).
Status per item: **LIVE** (green, asserted) or **designed**. Feature-detect everything. Amigurumi
output is unchanged (every amigurumi assertion in patterns.test / patterns.fixtures unchanged).

**New imports only.** A crochet project gets `Project.rowPhases = true` on its first import when
nothing has been counted on it yet (`crochetAfterImport`, called from `importPatternSections`).
Everything below that changes numbering or resolves repeats applies to those projects only; a
saved project keeps its numbering until the maker switches (`Store.setRowPhases(id, true)`, now
accepted for crochet projects, one undo step).

## 1. "Work until it measures" is a stretch on the counter (LIVE)
Crochet uses knitting's stretch phases unchanged (`docs/wave-k/api/knit-store.md` P1):
`Store.stretchInfo(prt[, row])`, `Store.stretchList(prt)`, `Store.endStretch(projectId, partId)`
("I'm at the length"), `Store.useStretchEstimate` ("Use ≈ N"), `Store.reopenStretch`,
`Store.measureInfo` / `Store.addMeasurement` ("I measured") all answer for a crochet part in a
`rowPhases` project. New: `Store.isPhasePart(prt)` → true when the part's stretches number on
their own (knitting, or crochet with `rowPhases`).

The parser marks the sentence: `Line.stretch = { open: true, ends: { kind: 'length', value, unit } |
{ kind: 'sameAs', of: 'Right Sleeve' }, text }` and, for a length, `Line.until = { kind: 'length',
value, unit, fromStart? }` (crochet only). The estimate comes from the pattern's printed gauge,
kept on `Project.lengthGauge` (crochet; never `Project.gauge`, never a target until "Use").
A length the pattern's own gauge already turned into rows inside the part (Collar Edging 6" ≈ 15
rows) keeps its ≈ row target as before (templates.test asserts it; the tester liked it) and is
not a stretch — decision for the coordinator if every length should be a stretch.
Caron cuff-to-cuff M: row 32 = "Cont even in pat until work from beg measures 13" ...", open,
`estimate.rows ≈ 2`; after "I'm at the length" the "Next 6 rows" are numbered from its end.

**For counter-ux (js/app.js) — paste-ready.** The knitting card is painted by
`AppKnitting`'s `counterPaint` → `paintStretch`, which returns early for `p.craft !== 'knitting'`.
Ask knit-ux to export it, or copy its shape for crochet:
```js
// in the crochet counter paint, after the pattern line is set:
var si = Store.isPhasePart && Store.isPhasePart(prt) ? Store.stretchInfo(prt) : null;
if (si) {
  // tag:  "In this stretch: row " + si.row
  // title: si.estimate ? "≈ " + (si.estimate.rows - si.row) + " rows to go"
  //        : si.line.stretch.parser && si.line.stretch.parser.ends.kind === 'sameAs'
  //          ? "Until it is as long as " + ends.of : "Until it measures " + ends.value + " " + ends.unit
  // buttons: "I'm at the length" -> Store.endStretch(p.id, prt.id) (undo toast "Stretch done: N rows")
  //          "Use ≈ N" (only si.state === 'open' && si.estimate) -> Store.useStretchEstimate(p.id, prt.id)
  //          "Not at the length yet" (si.state !== 'open') -> Store.reopenStretch(p.id, prt.id, si.key)
  // no row target while si.state === 'open' (Part.targetRows is null then)
}
```
The simplest route: knit-ux exports `AppKnitting.paintStretch(p, prt, si, word, host)` and its
`counterPaint` guard lets a crochet part through when `Store.isPhasePart(prt)` (only the stretch
card; the other knitting chips stay knitting-only).

## 2. Wrapped instruction lines are joined; no count from half a line (LIVE)
A garment row the PDF wrapped is one `Line.text` ("1st row: (RS). Ch 2. 2 hdc in sp between first
2 hdc." / "*1 hdc ..." / "Rep from * ..." / "hdc. Turn."), with its own count line after the turn
("88 (...) hdc rem.", "... at end of 6th row."). A row that still stops mid-instruction gets no
computed count. Rows of the "1 hdc in sp between next 2 hdc" fabric are worked out by their own
rule (`Line.rowDelta`, the change per row), else not at all: Caron M row 8 (sleeve shaping row 1)
≈ 42, row 1 ≈ 40. Wrapped size lists join ("ch 42" / "(42-46-46-50-50)." is one line, so the size
highlight finds it). Nothing to call.

## 3. Counts at the end of a step (LIVE)
- A row's count is read from its end ("Turn. 40 (...) hdc.", "88 (...) hdc rem."), never from
  "Skip first 26 (...)" / "to last 26 (...)": Caron M row 91 (shape sides) = 88.
- A total line under a repeat ("Rep last 2 rows 11 times more." / "64 (...) hdc.") is what the
  repeat ends on: `Line.printedEnd` on the repeat line.
- A repeat's rows get their own counts from the written rows' changes (`Line.counts`,
  `countsFrom`, `countsWhy: 'repeat'`, `countSource: 'computed'`, so ≈), checked against
  `printedEnd`; when they cannot be worked out only the last row has the printed count and the
  others none (`countsWhy: 'printed-end'`). Never the count of the row repeated.
- "Next 6 rows ... 88 at end of 6th row": `Line.counts = [68, 72, 76, 80, 84, 88]`,
  `Line.countsComputed = true`; `Store.currentTargetInfo` marks every row but the last
  `computed: true` (≈). When the per-row change is unknown: `counts = [null ×5, 88]`,
  `Line.count = null`, `Line.printedEnd = 88` (no target until the 6th row).
- The check table: rows now carry these counts. For counter-ux / shell-ux: a row line with
  `countsComputed` is "≈ worked out" for its first N−1 rows; `printedEnd` is the printed count of
  its last row.

## 4. Repeats say which row to work (LIVE, new imports)
`Store.lineInfo(prt, row)` resolves crochet repeats with knitting's proven rule (only when the
sentence names its rows and they match): Caron M row 10 → `shown` = the sleeve's "1st row",
`k 1, n 2, cycle 2, of 12` ("repeat 2 of 12 · row 1 of 2"). "Work a further 14 rows even in pat"
names no rows: `unsure: true`, the sentence is shown. **For counter-ux:** show `li.shown.text` as
the row's instruction and "Repeat {cycle} of {of} · row {k} of {n}" when `li.via`; show the
sentence (today's line) when `li.unsure`. (`AppKnitting`'s `repeatText(li, word)` is the wording.)

**Round 4 additions (LIVE):**
- `lineInfo(prt, row).span = { k, of }` on a "Work a further 14 (16-…) rows even in pat" line when
  this size's number is read surely (Caron M rows 42-57: k of 16). `shown === line` (the pattern's
  sentence), `unsure: false`. Absent → keep today's `unsure`. Show "row {k} of {of}".
- A repeat worked "until it measures …" whose rows came only from the gauge has `of: null`
  (Patons M sleeve: "repeat 3", never "repeat 3 of 82"); show "repeat {cycle}" alone.

## 5. One-piece garments: sections inside a part (LIVE)
When the pattern says the garment "is worked ... in 1 piece", a "Shape …" heading whose "1st row"
restarts is a section of the piece before it, numbered on: Caron = one part "Cardigan" (rows
1-7, Shape Sleeve 8-31, the 13" stretch, Next 6 rows, Shape Sides, Shape Back Neck, Shape Sides,
Shape Left Sleeve ...). Only for the WHOLE garment: Patons' "Body is worked in one piece to
armholes" keeps its parts as before. Only when every row before the restart is known (a repeat
whose times cannot be read keeps the old split). The part's text starts with the pattern's own
sentence ("Cardigan is worked side to side in 1 piece.").
- `Store.partSections(prt)` → `[{ name, from, to|null }]` (counter rows; `[]` when none).
- `Store.sectionAt(prt[, row])` → `{ name, index, of, from, row }` (row = the row within the
  section) or null. **For counter-ux:** show it beside the row label ("Shape Sleeve · row 3"), so
  numbering never restarts silently.

## 6. Smaller truths
- **Title (LIVE).** `Patterns.title(text)` → the pattern's printed title from page 1 ("Amigurumi
  Bee", "Wheat Stitch Crochet Cardigan", "Log Cabin Pullover", "Little Panda"), or null when
  page 1 opens on front matter (Caron: null). **For shell-ux (app.js ~8977):** for crochet,
  `if (!patch.name.trim() && secs.length && chosenCraft === 'crochet' && Patterns.title) patch.name = Patterns.title(pdf.text()) || ''`
  before the file-name fallback.
- **Size booklets (data exists, LIVE since wave G).** `Store.splitSections(text)[i].group =
  { name, index }` (bee: Keyring / Medium / Big). **For shell-ux:** when the sections carry 2+
  groups and no garment size list, ask "Which size are you making?" with the group names, tick
  only that group's sections (`pdf.checkedSections()` filtered by `s.group.name`), and set the
  project's `activeGroup` to it after import; "Import this size" stays the way to add more.
- **"Size XS:" / "Size Small:" blocks (LIVE).** A repeat in another size's block owns no rows;
  the maker's own block is the line for those rows (`Line.sizeBlock`), with no target while it
  shapes (Wheat Stitch S sleeve rounds 4-49). Needs `Project.sizes` (the store passes them).
- **Multi-size times / row ends (LIVE).** "Rep last row 1 (1-3-3-5-5) time(s) more" and "Rows 2-24
  (26, 28, ...):" read this size's number (Patons M Right Front 3 rows; Lion Brand M Front 26).
  "Rep last 2 rows 2 times more, then 1st row once" adds that row (`Line.repeatThenOnce`).
- **Title, exact shape (LIVE):** `Patterns.title(text: string) → string | null`. `text` is the
  extracted document (`=== PAGE n ===` markers allowed; only page 1 is read). Returns the printed
  name, trademark signs and pattern codes removed, ALL CAPS title-cased, a trailing "Pattern"
  dropped; null when page 1 opens on front matter, a sentence, numbers, or nothing name-like.
  Asserted: bee "Amigurumi Bee" (crochet.journey), synthetic cases in patterns.test.
- **Lines cut at the PDF's line break (LIVE):** a row ending on "that / which / your / a / an" or a
  preposition joins the next line (bee wing rnd 1 "...the loop that" + "is currently on your
  hook"); a side note "Add safety eyes (see photo) and" / "start stuffing" is ONE note (no " · ").
- **Notes twice (LIVE in the parse):** a note line whose paragraph the parser attached to a row
  carries `Line.noteAttached = true`. counter-ux's sheet (app.js ~12489) already hides single-line
  duplicates by text; also skip `line.noteAttached`:
  `if (!hasRow && line.kind === 'note' && (line.noteAttached || attached[normNote(line.text)])) return;`
- **For counter-ux (pattern sheet): notes shown twice.** A note line is also attached to a row
  (`Line.notes` / `Line.notesAfter`). In the full-pattern sheet render either the note lines or
  the row's `notes`, not both (skip a note line whose text is in the previous/next row's
  `notesAfter`/`notes`); `Line.consumed` lines are already part of the row before them and
  must never be shown on their own.
- **For counter-ux / CheckSheet: rows vs rounds per row.** A line in a part that switches to rows
  carries `Line.workedIn === 'rows'` (wave G). Label check rows and the working-mode header from
  it: `var w = l.workedIn === 'rows' ? 'Row' : Word;` in `CheckSheet.fromCountReport`.
- Not done: the stitch readout's buzz-group wording (counter-ux), "Rep 3rd to 5th rows" (ordinal
  ranges) stay unresolved (sentence shown, honest), left-sleeve "Sl st across first 4 sts" rows
  print no count and get none.
