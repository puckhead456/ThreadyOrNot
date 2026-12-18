# Wave M: crochet-engine report

Owner: crochet paths of `js/patterns.js`, crochet regions of `js/store.js`, `test/patterns*.html`,
`test/crochet.journey.html`. API: `docs/wave-m/api/crochet-engine.md`.

## Counts
Start (wave L end, from the brief): patterns.test 1132, patterns.fixtures 907, crochet.journey 52.
(My own pre-edit run was lost to a wrong page path, so the brief's numbers are the baseline.)
End: patterns.test 1143/0, patterns.fixtures 907/0, crochet.journey 106/0, knits.test 521/0,
knits.journey 164/0, templates.test 159/0, store-safety.test 591/0. No existing assertion edited.

## What changed for a maker
1. **Older garments can switch to the new row rules and keep their place** (the store side of the ⋯
   opt-in; counter-3d wired the menu). `Store.rowPhasesOffer`; `Store.setRowPhases` keeps the
   row and the line being worked, records stretches already passed as done (`kept`), one undo
   ("Switched to the new row rules"). Seen on screen (counter.shots, Caron M, old row 35): before,
   the confirm sheet; after, still "Row 35 · 4 of 6, Next 6 rows", stitch target ≈ 80, Undo toast.
2. **Wheat Stitch three-length lists**: `Patterns.lengths` reads the pattern's 23 / 26 / 28"; once
   the maker picks one (`Store.setProjectLength`) First Section / Center Back / Second Section
   rows show that length's PRINTED count (S at 26": 208, Center Back 100). Before a pick: blank,
   reason "pick your length". shell-ux wires "Which length?" on the import sheet.
3. **Hood motif "Rep 3rd Rnd 3 times changing colours"**: rounds 4-6 show the 3rd round as
   "Using A / B / A", "repeat k of 3". Seen on screen: round 4 reads "3rd Rnd: Using A …", the
   colour chip says "Change to Black" (A = Black), "no count · ? why".
4. **Every blank says why** (`Store.countBlankWhy`: length / size / shell / per-working /
   repeat-end / half). counter-3d wired it ("no count · ? why").
5. **AllFree ebook**: every section carries its design from the contents (12 designs), unnamed
   sections take the design's name, two "Head" parts are told apart; `Store.sectionLabel`.
6. **C2C mountain**: `Patterns.c2cGraph` reads it as 179 diagonal rows of an 80 × 100 graph with
   tiles per row (colours only in the picture; not wired). **Furls shawl**: no text layer, cannot
   be read as rows (said).
7. **Decision (item 3)**: a length the pattern's gauge turns into rows (Collar Edging 6" ≈ 15) stays
   a ≈ row target, not a stretch (API §7 has the reasons).

## Left as honest blanks (the pattern's truth)
- Patons sleeve rows inside "Rep 3rd to 5th rows": the 3rd and 4th rows end on half X-sts, so no
  whole count; per-working ≈ 19 / 21 / 23 stays (existing assertion), others blank + reason.
- Hood rounds 1-6: nothing printed, and round 2 as printed omits the 4th side (33 by the words, 36
  by the granny's shape): no count rather than either guess.
- Premier wrap / Persian Tiles / King Cole mesh / Cabaret cluster rows: what to count is itself
  unclear (102 sc and 101 chain spaces; 101 shells of 4 sts): blank + "shell" reason. A shell
  count with its own unit ("101 shells") would need a unit on the target: not done.

## For other owners
- counter-3d (`js/app.js` counter): on Wheat rows before a length is picked the readout still says
  "Pattern lists 184 / 208 / 224 here — not one per size" in red; when `Store.countBlankWhy(prt).kind
  === 'length'` say "This number depends on your length: pick one" and offer the length question.
- shell-ux: group the import list by `sec.design.name` (or `Store.sectionLabel(sec)`).

| Item | Fixed | Not sure | Still wrong / not done |
|---|---|---|---|
| 1 ordinal repeat rows | reason given | — | inner rows blank (truth: half X-sts) |
| 1 "Rep 3rd Rnd … colours" | rows, colours, k of 3 | — | no count (nothing printed) |
| 1 shell / granny / mesh | reasons given | — | no counts (unit unclear / pattern omits) |
| 1 Wheat three-length lists | counts once a length is picked | screen wiring (shell-ux) | — |
| 2 row-rules opt-in, store | yes, seen on screen | blocks of known length renumbering (code path untested on a fixture) | — |
| 3 printed-length decision | kept as ≈ target, reasons | — | — |
| 4 AllFree designs | named and separate (data) | import list grouping (shell-ux) | — |
| 4 C2C mountain | rows + tiles (data) | — | not wired; colours not read |
| 4 Furls shawl | — | — | scanned PDF, not readable |

## Tester round (docs/wave-m/testers/crocheter.md, the crocheter's 15)
Counts after: patterns.test 1143/0, patterns.fixtures 907/0, crochet.journey 137/0 (31 new, 5 new
journeys), knits.test 521/0, knits.journey 195/0, templates.test 159/0, store-safety.test 591/0.
No existing assertion edited; amigurumi untouched (bee/bear/cato fixtures green). Caron M journey
(129 rows) still green. Seen on the counter (test/counter.shots.html, real fixtures, 375 × 812).

| # | Tester item | Fixed | Seen on screen |
|---|---|---|---|
| 1 | Granny "All parts done" after 1 square; empty "All Remaining Squares-Joining" | part "All Remaining Squares" ×55, rounds 1-5 (1-4 same as First Square + its joining Rnd 5) | "0 of 5 · piece 1 of 55", RND 1 "With B ch 4 …" |
| 2 | Wheat Sleeves RND 4 replaced by "Size Small" | RND 4 is the decrease sentence, Size Small from RND 5 | RND 4 "On Rnd 4, begin decreases …" |
| 3 | Cuff / Front Trim "done" after 3, join glued on, ≈6 / ≈9 | open repeat (no last row), row 3 ends at its "turn.", rows count 7 | trim row 3 "≈ 7"; cuff row 5 "2nd of this stretch", "I'm at the length" |
| 4 | Hood RND 3 carries both designs' making up | notes under MAKING UP / after the repeat go nowhere near round 3 | RND 3 card has no making-up text |
| 5 | Granny RND 4 cut at "(ch" | joined whole (also Rnd 5's "ch-" / "1 space", "repeat from *" / "around") | RND 4 whole |
| 6 | "Size 1 … Size 10" became sizes | "SQUARES 1 (2 … 10)" is no size list; project has no sizes | no size chip |
| 7 | Wheat First Section 29 + setup | 28 numbered + setup = the printed 29 | "27 of 28", row 28 last |
| 8 | Caron collar row 1 cut; "no count printed" | row 1 whole to "… sc in total.", 161 printed | "stitch 0 of 161" |
| 9 | Hood named "Free" | title from page 2: "Crochet Hoods in Special Chunky" | (title data; journey) |
| — | Border "Rnds 3-6: Repeat Rnd 2 with B, D, F, A." all "join E" | each round its colour (B, D, F, A), `colourSwap` | RND 4 "join D" |
| — | Whole ebook in one project: every "Border" overwrote the granny's | each design keeps its own part ("Blush Rose Afghan · Border") | tabs show both |

Two more designs walked (first part): **Blush Rose Afghan** - rows 1 and 2 were cut at "skip next 3
ch," and "repeat from * across" (joined now); row 1 read ≈ 127 for a petal/cluster row (now no count,
"? why"); 59 rows. **Broomstick Lace Shawl** Border - carried the next design's title page
(materials, abbreviations): it now stops at the "Daisy Bag and Poncho" title. **Squares Throw**
(looked at, NOT fixed): its first part is the stitch-pattern swatch; "SMALL SECTIONS (Make 4; 2 using
A and 2" / "using B)" is a header the PDF wrapped, so Small Sections is not its own part, and "Work in
St patt until piece measures 21"" sections have no rows to count.

Not sure / still wrong (not mine or not done): Wheat Sleeves RND 1's nine size-block notes still all
show under "More"; the Wheat repeat sentence quote is cut at "total of 25 (29," (the size list
wrapped on a repeat line); Caron last stretch off-by-one and printed end-of-repeat ≈ (not reached);
the checklist's foreign items (app.js) and "check ignores chosen length" (checksheet.js) are other
owners'.

Screens must wire: `ends.kind === 'around'` on the stretch card ("until all the way round the
sleeve edge"); `li.colourSwap` (a chip "colour changed from E to D" if wanted); the import sheet's
design pick should import one design (`sec.design.name`).

## Re-walk follow-up (coordinator, two fixes)
1. **Granny "All Remaining Squares" ×55 colours**: the pattern prints ten colour orders, so the
   remaining squares' rounds no longer name Square 1's colours ("With B" → "With this round's
   colour"; "join with a slip st" untouched); the pattern's own list ("Square 1 (Make 7 More): B, C,
   D, A, A. … Square 10 (Make 4): …") leads the part as a note. The First Square keeps "With B".
   Per-piece colour order was not attempted (would need piece → square mapping on the counter).
2. **Placing notes stay in their design**: in a book whose designs share part names (Hello Kitty's
   Head / Body and later designs' Head / Body), assembly text is handed out per design, like the
   size groups. Hello Kitty's Head no longer has "Sew Rnds 1-3 to center top of head", her Body no
   "Attach Tail / beads". Single patterns unchanged (the baphomet placing assertions stay green).
Counts: patterns.test 1143/0, patterns.fixtures 907/0, crochet.journey 142/0 (5 new assertions; one
of my own assertions from this session's tester round widened to accept the new colour wording).

## Round 4
1. **Done - which square, which colour (general rule).** `Store.lineInfo(prt, n).pieceColours`: when a
   part prints "Square N (Make K [More]): X, Y, …" groups whose counts add up exactly to its make
   count, the piece being made picks the group in the pattern's order (`{ exact, label, k, of, more,
   colours }`), and the round's line names its colour (`li.roundColour`; "With C" on round 1 of
   piece 8). Counts that do not add up: `{ exact: false }`. Counter (`js/app.js`, counter line only,
   `updatePieceColours`): "Square 2 (1 of 5) · colours by round, in the pattern's order: C, D, E, A,
   A", or "Colours: see the list at the top of the pattern". The whole list stays the part's first
   note (Pattern sheet / More). Seen at 375 and 320.
2. **Done - border preview and label.** The next-round peek says "same as this round" only when the
   shown lines are equal; "same as this round, with D" when only the colour differs; otherwise the
   next round's own line (`samePeekText`, counter and work mode). The label is now "RND 3 · 1 OF 4"
   (no "repeat 2 of 5"); `li.stretchRound = { k, of }`.
3. **Leftovers.** Done: granny "Fasten off. Fasten off." (a bare "Fasten off." stays with the round
   above when the next round already says it); the stray "Work Rnds 1-4 same as First Square 1 and"
   and the old list lines after Rnd 5 (the list leads the part instead); Wheat trim setup whole to
   its "turn."; the import target for a part whose repeat goes "around the sleeve edge" is none (was
   "3 rows · target 3"). Not done: "Next: row 7" after ending the cuff, the repeat sentence cut at
   "total of 25 (29," (repeat lines are not joined by the wrap rules; risky), Caron last-stretch
   off-by-one, Squares Throw "Small Sections".
Assertions changed (mine, added in round 3, none older): "the remaining squares' rounds name no one
square's colour" now reads the printed line (`Store.lineForRow`) since the counter now names each
piece's colour by design. Tests (one suite at a time): patterns.test 1143/0, patterns.fixtures
907/0, crochet.journey 149/0, workmode.test 305/0, crafts.test 443/0.
