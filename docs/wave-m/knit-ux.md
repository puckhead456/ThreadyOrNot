# Wave M: knit-ux report

Owner: `js/app-knitting.js`, `css/knitting.css`, `test/knit-ui.test.html`, `test/knit-ui.shots.html`.

## Suites
| suite | before (2026-12-17) | round 2 | round 3 (now) |
|---|---|---|---|
| knit-ui.test | 234 / 0 | 259 / 0 | 281 / 0 |
| knit-counter.test | 416 / 0 | 420 / 0 | 420 / 0 |
| knits.journey | - | - | 195 / 0 |
| crafts.test | 420 / 0 | 441 / 0 | 443 / 0 |
| workmode.test | 293 / 0 | not run | not run (known to hang; counter-3d has it) |

## knit-engine API (docs/wave-m/api/knit-engine.md) wired
- §1 `openEnd` (LIVE): `js/app-knitting.js` never reads a line's `rowEnd` (checked: no use of
  `rowEnd` / `openEnd` in the file; stretch ends come from `stretchInfo` and `stretch.end`). The walks
  below show "Row 9 · 7th of this stretch" counting from the working row on every open stretch.
  Nothing to change on the knitting screens.

- §2 `endSide` (LIVE): wired (change 4).
- §3 named stitch patterns / `chartInfo.text` (no status line yet, but live in the store: the walk
  shows Border first, rows 3-18 and the body's order): wired (change 3).

## Changes (each asserted in knit-ui.test)
1. **The "more markers than the app could read" sentence is said on the row that places the markers
   only** (Japanese lace shawl: it showed on all 266 rows of Part 2, where "This row places …" is
   not true). The gap counts stay hidden on every row.
2. Walk tool (`test/knit-ui.shots.html`): when ending a stretch asks "End on a wrong-side (WS) row?",
   the walk taps "One more row first" and knits it, as a knitter would (before, it tapped the end
   button forever and the rest of the part was never walked). `&info=1` adds what `lineInfo` /
   `chartInfo` say for each row.
3. **The row's own stitches lead a "follow the stitch pattern" line** (knit-engine §3). The lace
   shawl's body line is "Repeat Diamond Pattern One Twice, then Continue with…" on all 264 rows; on a
   320 x 568 phone the chart chip is below the stitch button, so the row itself was off screen. Now
   the tag reads "ROW 59 · DIAMOND TWO ROW 3 OF 20" and the line "yo, s2tog-k1-p2sso, yo, k4, k2tog,
   k1, yo, k3, yo, k1, ssk, k4" (printed: "Yo, s2tog-k1-p2sso, yo, k4, k2tog, k1, yo, k3, yo, k1, ssk,
   k4 (20 sts)": same), the pattern's sentence under it ("from: …"). Words the app wrote out from a
   chart it read say "(written out from the chart by the app)"; the pattern's own definition words
   are not marked. The chart key "RS: k; WS: p" is read for the row's side ("p20" on a WS row) and
   "k 4 times" / a lone "k" are written as the page writes them ("k4", "k1"). Only when the line's
   pattern row and the chart row agree (`lineInfo.pattern/k` = `chartInfo.name/row`).
   Seen: lace-border5-320-night, lace60b-375-night, lace59-320-wyrm (Border row 5 "k1, yo, k5,
   s2tog-k1-p2sso, k5, yo" = printed row 3/5). The Northern hat's Chart III rounds are unchanged.
4. **Ending on the wrong side is said on the card before the tap** (knit-engine §2 `endSide`): "The
   pattern ends this on a wrong-side (WS) row: one more row first." under the buttons while
   `endSide.ok === false`; the ask on the tap now uses the engine's `endSide.wanted / lastSide` when
   given (my own reading of "ending with a WS row" stays as the fallback). Seen: hat-side-375-tall
   (Red Heart hat row 8). On a short phone only the slim copy of the button shows (counter's); the
   tap still asks.
5. **Ended anyway on the wrong side: said once, with Undo** (§2 `endStretch().wrongSide`): the toast
   reads "Stretch done after row 9, a RS row; the pattern ends it on a WS row. Work one more, or
   Undo." (one Undo opens the stretch again).
6. **"Diamond One, 2nd of 2"** (§3 `lineInfo.cycle/of`): the tag reads "ROW 60 · DIAMOND TWO, 1ST OF
   2 · ROW 4 OF 20"; one working says no ordinal.
7. **The lace line holds the whole row** (my own, from the first walk): the edge stitches and how many
   times the chart goes across come from the part's own set-up row ("Sl1, k3, pm, * … * repeat …
   5 times, pm, k4 (108 stitches)", the WS one on WS rows), used only when edges + times × the chart's
   width = the printed count. Row 60 now reads "Sl1, k3, sm, [p20] ×5, sm, k4" (printed Row 2 (WS):
   "Sl1, k3, sm, * P20 * … 5 times, sm, k4": same). The end border (14 sts wide) does not fit the
   108-st frame, so it shows the chart row alone (honest). Seen: lace60c-320-wyrm, lace60c-375-night.
8. **Saddle Back row 1 shows one instruction** (my own): a part given as sentences whose later
   sentence is also read as rows showed both the step ("CO 67 (75, 81) …") and the armhole stretch
   at row 1. While the steps before that sentence are not done, the line is the current step (tag
   "FIRST · STEP 1 OF 9"), "Then, from step N: When back measures …" underneath, the step card keeps
   its buttons ("Shown above, as the line."), and the stretch card waits for its step. Seen:
   saddle-back1b-375-night, saddle-back1b-320-wyrm.
9. **"no estimate: the rows before row 1 are not known"** (§5 `untilInfo().rows === null` with a row
   gauge known) instead of "add the gauge for an estimate" (saddle Sleeves, seen in the re-walk).
   `untilInfo().beforeWhy` shows under an estimate ("less the first 4" worked before row 1", saddle
   Back). The ≈ mark on computed counts is the counter's readout: seen on the colour yoke ("stitch 0
   of ≈ 210 ≈ why").

## Walks through the real New project sheet (2026-12-17), screen against the printed page
`?walk=<fixture>&size=<i>`; dumps and pictures in my temp folder (scratchpad/knitux-m).

### Japanese lace shawl (one size)
| where | screen | printed | verdict |
|---|---|---|---|
| Border rows 3-18 | "Row 3 · 1 of 16", ▦ Beginning Border row 3 of 18, ≈ 114, row 18 ≈ 108 | Border rows 1-18, dec to 108 on row 18 | **right** (wave L item 3 closed by the engine) |
| Part 2 rows 3-248 | ▦ Diamond One rows 1-28 ×2, Diamond Two ×2, D1 ×2, D2 ×2, D1 ×2 | "6 repeats of Diamond One, and 4 of Diamond Two" in that order | **right** |
| Part 2 rows 249-266 | ▦ Beginning Border rows 1-18, ≈ 114, "All 266 rows done" | end border, inc to 114, 18 rows, bind off | **right** |
| start | project opens on "Border" row 1 | "Cast on 114 sts with long-tail cast-on" first | missing (engine): no cast-on step shown |
| 320 x 568 | was: the line "Repeat Diamond Pattern One Twice, then Continue with…", the chart chip off screen. Now: tag "ROW 60 · DIAMOND TWO, 1ST OF 2 · ROW 4 OF 20", line "Sl1, k3, sm, [p20] ×5, sm, k4" | Row 2 (WS): Sl1, k3, sm, * P20 * ×5, sm, k4 | **fixed (mine, changes 3, 6, 7)** |
| every row of Part 2 | "This row places more markers than the app could read" | rows 3-266 only slip markers | **fixed** (change 1) |

### Colour yoke, size 42" (re-walked after the engine's fixes, 2026-12-17)
| where | screen now | printed | verdict |
|---|---|---|---|
| parts | … Sleeve Above Border ×2, **Yoke** | + Join, raglan decs, Back Short Rows, Begin Yoke, Lower / Upper Yoke charts, neck | **fixed (engine)**: the yoke is a part |
| Ribbing rnd 19 | dec rnd 210, "(k20, k2tog) 10 times" | 220 − 10 = 210 | right |
| Lower Body Border rnds 1, 16 | "stitch 0 of ≈ 210 ≈ why" | 210 sts | **fixed (engine)**, marked ≈ |
| Lower Body Border rnd 17-18 | "K 1 rnd, dec 2 (0, …) - 190 (210 …)" 210, then the side-marker rnd | same | **fixed (engine)** |
| chart colours | "grey, teal, red, blue, yellow" | MC Silver Grey, G green, Y yellow gold, O orange, B dark blue, T turquoise | **still wrong-ish (engine)**: picture colour names, not the pattern's yarns |
| Body "until 16 in from CO" | ≈ 94 rnds in all | 112 from CO less rib 19 + border 18 = ≈ 75 | **still wrong (engine)** |
| Sleeve rib | "until it measures 1½ in", ≈ 11 rnds | 1½ in | **fixed (engine)** |
| Sleeve inc rnd | "stitch 0 of 48" | 48 | **fixed (engine)** |
| Lower Sleeve Border | rnd 1 ≈ 48; rnds 2-9 "Work even until Rnd 9"; rnd 10 inc → 50; 11-12; 13-17 chart rows 13-17 | same | **fixed (engine)** |
| Sleeve Above Border rnd 2+ | stretch "until there are 70 sts" | "K 6 more rnds, then inc on next rnd and every 7th rnd until 70" | **still missing (engine)**: the increase schedule |
| Sleeve Above Border, chart | no chart chip | none | **fixed (engine)** (the Upper Yoke chart is gone from the sleeve) |
| after "I have 70 sts" | "stitch 0 of 52" | 70 sts | **still wrong (engine)** |
| Yoke rnd 1-2 | 310, dec rnd 302 | 310, 302 | right |
| Yoke rnds 4-9 "repeat 2 of 4" | 302 on every round | 294, 286, 278 after each dec rnd | **wrong (engine)**: the repeat's count does not go down |
| Yoke short rows | "Short row 1 of 1" holding all six turns | six short rows (3 RS, 3 WS) | **wrong (engine)** |
| Yoke rnd 12-40 | 276, K 2 rnds, Lower Yoke chart rows 1-24, K 1, dec rnd 228 with "(k4, k2tog) 36 times, (k3, k2tog) 12 times" | same | right ("1 of 23" against "↕ 24 rounds" on the chart line: small mismatch) |

### Saddle shoulder cardigan, size 40" (re-walked)
| where | screen now | printed | verdict |
|---|---|---|---|
| parts | "Part 1" (Row 1 knit, Row 2 (K1, P1)) first | "Pattern Stitch" is a stitch pattern | **still wrong (engine)** |
| Back row 1 | "FIRST · STEP 1 OF 9 · CO 67 (75, 81) sts …" (75 marked), "Then, from step …: When back measures …" | cast on first | **fixed (mine, change 8)** |
| Back stretch | "until it measures 15 in · ≈ 66 rows · less the first 4" worked before row 1" | 15 in for 40" | **fixed (engine + change 9)** |
| Sleeves stretch | "Until it measures 18¾ in · no estimate: the rows before row 1 are not known" | 18.75 in | **fixed (engine + change 9)** |
| Back markers | 5 \| 65 \| 5 | K5, PM, K65, PM, K5 | right |
| Left Front "BO 15 (17, 19) for shoulder" | "stitch 0 of 1" | 17 bound off | **still wrong (engine)** |
| Sleeves row 1 | "stitch 0 of 71" | CO 37, increasing to 71 | **still wrong (engine)** |
| Sleeves saddle | "11 sts … for 4" (4.5, 5)"" ≈ 22 rows, 4½ in; count "of 71" | 11 sts | **wrong (engine)**: count 71 on the 11-st saddle |

### Bernat top-down raglan, size M
| where | screen | printed | verdict |
|---|---|---|---|
| neck rows 1-8 | markers 1\|2\|4\|2\|20\|2\|4\|2\|1, 46, 54, 62, cast on → 80 | same | right |
| yoke rnds | "repeat 2 of 17 · rnd 1 of 2", 88, 96 … 216 | 16 times more → 216 | right |
| yoke inc rnds | "Before the repeats · stitch 0" (no count) | 88, 96 … | missing (known item 4) |
| divide | 128 | 128 | right |
| Body, rib | 12 in, 64 repeats | same | right |
| Sleeves | 48, 3 in, dec to 46, "repeat 2 of 9" | 48, 3", 46, 8 times more → 30 | right |
| Neckband | 36 repeats of 2 (72) | 72 | right |
| part names | Part 1, Part 2 | neck, yoke | weak (engine) |

### Red Heart Fair Isle hat, size Medium
| where | screen | printed | verdict |
|---|---|---|---|
| sizes | Size 1 … Size 4 (first walk); "Medium" on the counter by the second | Small, Medium, Large, X-Large | **fixed by the engine during this wave** (counter shows "Rows done · Medium") |
| parts | Stockinette, Hat, Hat (continued), Hat (continued 2) | one hat: cast on, rib, St st, shaping | **wrong (engine)**: the stitch pattern is part 1; the hat is split at the page columns |
| Hat row 1 | "count unknown" | Cast on 74 | **missing (engine)**: no cast-on, no count |
| rib stretch | 1½ in, WS end asked once, 74 sts | 1½", end on WS | right |
| shaping RS rows | 65, 56, 47, 38, 29, 20, 11 | same | right |
| shaping WS rows | "count unknown" | unchanged from the row before | weak (engine): a row with no count that changes nothing could carry the last count |
| after row 13 | + goes on past the end ("rows end at row 13"), no target | finishing: draw through, seam, pompom | weak |

## Round 3 (2026-12-17, after knit-engine's second pass, api §6)

### Changes (each asserted in knit-ui.test)
10. **Steps before row 1 are steps, with Done** (api §6 rule). Two kinds:
    - The cast-on, which is the part's `kind: 'setup'` line at row 0 (Red Heart hat, lace shawl Border).
      - The line is the step, for example "Cast on 66 (**74**, 82, 90) stitches."
      - Under it is "Then, row 1: …".
      - The tag reads "BEFORE ROW 1 · STEP 1 OF 1".
      - A card holds "Done" and, after the first step, "Back a step".
      - The engine's own "Start with 210 sts." note is not a step.
    - The sentences of a part written as sentences, up to the sentence that is row 1 (saddle Back,
      Left Front, Sleeves). These keep the step card's "Step done", and the tag reads "FIRST · STEP 2 OF 9".
      - The card now says "+ counts rows from step 6 on." It used to say "+ still counts your rows".
    - **While a step is open, + counts nothing.** A capture listener sits on `#row-plus`, so it covers
      the Work mode button and the clicker keys too. The toast says "Not counted: step 1 of 9 comes
      before row 1. Tap Step done when it is done." and has a **Done** button, because on a 320 phone
      the step card is below the fold. The card's Done button shakes once (it stays still under
      reduced motion).
    - **Each Done is one Undo.** The toast offers it at once, and Undo brings the step back. − on row 0
      also goes back a step.
    - Steps are kept per piece, so the 2nd sleeve casts on again.
    - The guard only applies while nothing of the part is counted (`row 0`). A part already under way is
      never stopped.
    - The app's "SETUP" strip (`#setup-line`) is hidden while a step shows, so the cast-on is not said twice.
    - Seen: r3b-hat-cast-wide-night, r3-hat-cast-320-wyrm, r3-lace-cast-320-night,
      r3b-saddle-back-320-night.
11. **The printed words come first, and the app's chart reading is labelled** (api §6 `chartText`).
    - With `textSource: 'pattern'`, the row shows `chartInfo.text` exactly as printed (no rewriting).
    - `chartText` is offered under it as a closed "From the chart (the app's reading)".
    - A row with no printed words still shows the chart reading marked "(written out from the chart
      by the app)".
12. **The chart key for one side only.** "WS: k 14 times" now reads "k14". Before, the lace Border's
    WS rows showed "[WS: k14] ×8". Printed Row 4: "K14". Seen: r3-lace-b4-320-wyrm.
13. **Each short row shows its own sentence** (colour yoke Back short rows).
    - Short row 3 of 7 reads "(RS) K to 30 sts after center marked sts, wrap and turn."
    - The whole printed paragraph is under it.
    - This only happens when the paragraph cuts into exactly as many rows as the engine counts.
    - Before, all 7 rows showed the same paragraph, cut off after the first two sentences.
14. Walk tool: taps a step's Done as a knitter would. On the first step it taps + first and logs that
    the row did not move.

### Walks, row by row, screen against the PDF
All four went through the real New project sheet, with the size picked from the sheet's chips. The
saddle's chips ("36" | 40" | 44"") are in now, after the shell-ux fix, so the saddle was walked through
the sheet at 40".

**Red Heart hat, Medium**

| where | screen | printed | verdict |
|---|---|---|---|
| parts | Hat · Hat (continued) · Hat (continued 2) | the pattern restarts at Row 1 three times | right as printed; still 3 parts (engine knows) |
| Hat row 0 | step "Cast on 66 (**74**, 82, 90) stitches.", + counts nothing, Done → row 1 | Cast on 74 | **right (new)** |
| Hat rows 1-2 | edge st + rib, "stitch 0 of ≈ 74" | 74 | right |
| Hat rows 3-9 | stretch "until it measures 1½ in · end on a WS row · 74 sts" | 1½" (Medium), ending on a WS row | right |
| Hat (continued) rows 1-2 | "count unknown?" | 74 carried on | **wrong (engine)**: the count does not carry into the next part |
| Hat (continued) row 3 on | stretch 7 in, WS end | 7" (Medium) | right |
| Hat (continued 2) row 1 | dec, of 65 | 65 | right |
| … rows 2, 4, 6, 8, 10, 12 (WS) | ≈ 65, ≈ 56, ≈ 47, ≈ 38, ≈ 29, ≈ 20 | the RS count before | right (≈) |
| … rows 3, 5, 7, 9, 11 (RS dec) | "Before the repeats · stitch 0", no total | 56, 47, 38, 29, 20 | **wrong**: the total is missing from the readout (row 1 and row 13 show theirs). Not sure whose; the readout is app.js |
| … row 13 | of 11 | 11 | right |

**Japanese lace shawl** (Border, and rows 1-8 of the body)

| where | screen | printed | verdict |
|---|---|---|---|
| Border row 0 | step "Cast on 114 stitches with long-tail cast-on. Begin Border" | "… cast-on. Begin Border Pattern." | **right, but the step is cut off**: the last word "Pattern." is lost at a line wrap (engine's setup text) |
| Border rows 1-2 | 114 | 114 | right |
| Border rows 3, 5 | "Sl1, sm, [k1, yo, k5, s2tog-k1-p2sso, k5, yo] ×8, sm, k1" | Row 3: K1, yo, k5, s2tog-k1-p2sso, k5, yo | right |
| Border rows 4, 6, 8 | "[k14] ×8" | K14 | **right (fixed, mine)**: it was "[WS: k14]" |
| Border row 7 | "k1, yo, ssk, yo, ssk, yo, k1, s2tog-k1-p2sso, k1, yo, k2tog, yo, k2tog, yo" | K1, yo, [ssk, yo] twice, k1, s2tog-k1-p2sso, k1, yo, [k2tog, yo] twice | right (written out) |
| Border rows 3-8 source | "(written out from the chart by the app)" | the page prints these rows in words | **wrong (engine)**: on the real import `chartInfo.textSource` is `'chart'` for the Border and Diamond rows, so the printed words are never used (`panelDefs` not found?) |
| Part 2 rows 1-2 | 108 | 108 | right |
| Part 2 rows 3-8 | "Diamond One, 1st of 2 · row 3 of 28", "Sl1, k3, sm, [k6, k2tog, k1, yo, k3, yo, k1, ssk, k5] ×5, sm, k4" | Row 3: K6, k2tog, k1, yo, k3, yo, k1, ssk, k5 | right |

The second-round walk of rows 1-266 (Border 3-18, D1/D2 order, end border 249-266) is unchanged in the
engine. A new long walk was not run this round.

**Colour yoke, 42"** (engine's re-walk list, plus the Ribbing parts)

| where | screen | printed | verdict |
|---|---|---|---|
| Ribbing rnds 1-5, 6 on | rib, stretch 2 in, 220, dec rnd 210 "(k20, k2tog) 10 times" | 220, 2", 210 | right; the "Start with 220" step is gone (mine, fixed) |
| Lower Body Border rnd 1 | ≈ 210, chart 1 of 16 | 210 | right |
| … rnds 2-16, 17, 18 | chart 2-16; "K 1 rnd" 210; side marker 210 | 210 | right |
| … rnd 19 | stretch 16 in, "≈ 80 rnds in all · less the 14 rounds of Ribbing" | 16" from CO, 7 rnds/in | right (112 − 14 − 18 = 80) |
| Ribbing 2 rnds 1-2 | "count unknown?" | CO 42 (in the Sleeves part) | **wrong (engine)**: the sleeve's cast-on count does not reach its rib |
| Ribbing 2 rnds 3-11 | stretch 1½ in, ≈ 9 rnds → about rnd 11 | 1-1/2" from CO | right |
| … inc rnd | 48 | 48 | right |
| Lower Sleeve Border 1, 2-9, 10, 11-12, 13-17 | 48; chart 2-9; inc 50; 50; chart 13-17, 50 | 48, 50 | right |
| Sleeve Above Border 1-8, 15, 64 | 52; 52 to rnd 7; 54 on 8; 56 on 15; … 70 on 64 | 52, K 6, inc next and every 7th to 70 | right (≈) |
| … rnd 65 (stretch) | "until 16 in · ≈ 48 rnds in all · 70 sts" | "K until sleeve measures 16", … from CO edge" | **wrong (engine)**: only this part's 64 rnds are taken off. Ribbing 2 (≈ 11) and Lower Sleeve Border (17) are not (the page says ≈ 4.5" by then), so about 20 rnds are left, not 48 |
| Yoke rnd 1 | 310; the line ends "… place NEW BEG" | "… NEW BEG OF RND marker at beg of BACK, then K 95 Back sts, PM, K 60 …" | **count right, words wrong (engine)**: the line is cut at a PDF line break; the rest sits in "⚠ 1 line not turned into rows" |
| Yoke rnds 2-9 | 302, 302, 294, 294, 286, 286, 278, 278 | 302, then 3 more times to 278 | **right (fixed, engine)** |
| Yoke short rows (rows 10-16) | Short row 1-7 of 7, sides RS/WS/…/RS, each with its own sentence | 6 wrap-and-turn rows + "K to end of rnd" | **right (fixed: engine for the rows and sides, mine for the words)** |
| Yoke rnd 17 | dec 276 | 276 | right |
| … rnds 18-19 | "K 0 (2, …) rnds", 2 rnds, ≈ 276 | K 2 rnds | right |
| … rnds 20-43 | Lower Yoke 1-24 of 24 | 24 rnds | right |
| … rnd 44, 45 | K 1 rnd; dec 228 "(k4, k2tog) 36 times, (k3, k2tog) 12 times" | K 1 rnd; 228 | right |
| … rnds 46-55, 56, 57 | Upper Yoke 1-10; K 1; dec 170 | 170 | right. Not sure: knit-engine's list numbers these 47-56 / 58 (170) / 63 (120); the screen and the page give 46-55 / 57 / 62 |
| … rnd 58 | colour rnd, "count unknown?" | 170 (a plain round) | **wrong (engine)**: the count does not carry |
| … "Rep the last rnd 2 more times" | not rows ("⚠ 1 line not turned into rows"), rnds 59-60 blank | 2 more colour rnds | **wrong (engine)** |
| … rnd 61 | K 1 rnd, "count unknown?" | 170 | **wrong (engine)** |
| … rnd 62 | dec 120 | 120 | right |
| … neck rib | stretch "Until the pattern's length", 120 | rib for ¾" | **wrong (engine)**: the ¾" is not read (the PDF's "¾" glyph) |
| chart colours | "grey / teal / red …" | the key names its yarns | still wrong (engine knows) |

**Saddle shoulder cardigan, 40"** (through the sheet: "36" | 40" | 44"" chips, 40" picked)

| where | screen | printed | verdict |
|---|---|---|---|
| parts | Back · Left Front · Right Front · Sleeves ×2, opens on Back | Back, Left Front, Right Front, Sleeves | **right (fixed, engine)** |
| Back steps 1-5 | CO **75** / K9 rows / change needles / setup row + "until 4"" / increase; + counts nothing | the same 5 | right (new), but step 3 reads "Eco +: Change to larger needles." |
| Back step 3 | "Eco +: Change to larger needles." | "Change to larger needles." | **wrong**: a stray line "Eco +" sits in the Back's text (engine); my step reader takes it as a heading |
| Back row 1 | "≈ 66 rows in all · less the first 4" worked before row 1", 15 in | 15" from beginning, 6 rows/in | **right (fixed, engine)** |
| Back after the armhole stretch | "All 65 rows done" | BO 7 at beg of next 2 rows, then until armhole measures 8" | **wrong (engine)**: the BO rows and the armhole stretch are not rows (the part is prose) |
| Left Front steps 1-4, row 1 | CO **46** … PM; stretch 4 in ≈ 24 | CO 46, 4" | right |
| Left Front count | "stitch 0" (no count) | 46, then 47 | **wrong (engine)**: no count |
| Left Front, shoulder | "46 sts at the end" | BO 17 for the shoulder, the rest to a holder | **wrong (engine)**: 46 is the cast-on, not the shoulder |
| Left Front "1" count | gone | | **right (fixed, engine)** |
| Sleeves steps 1-3 | CO **37** + K9 / larger needles / **"Increase 1 st at each end of the 5th row …" (16 times, to 71)** | the same | **wrong (engine)**: the increase schedule (≈ 80 rows, 37 → 71) is one "step before row 1", so its rows are never counted. It should be numbered rows, like the colour yoke's schedule |
| Sleeves row 1 | no count; stretch 18¾ in, "no estimate: the rows before row 1 are not known" | 18.75" | **right (fixed, engine)**; the estimate is blank because of the row above |
| Sleeves BO / saddle | 11 sts, 4½ in ≈ 24 rows | BO 30, 11 sts, 4.5" | right |
| 2nd sleeve | cast-on steps again | | **right (mine, new)** |
| 2nd sleeve stretches | "Ended after 3 rows · not long enough after all?" | a fresh sleeve | **wrong**: a stretch's end is kept per part, not per piece (store / counter) |

## Left, ranked by harm (mine)
1. The step reader joins a short stray line to the next sentence as a heading ("Eco +: …"). It
   cannot tell a real heading ("Armhole:") from page debris. That is fixed best at the source (engine).
2. Steps before row 1 are only guarded at `row 0`. A knitter who taps + before reading the step on
   a part already counted is not stopped, by design.
3. The lace shawl 266-row walk was not repeated this round; only rows 1-8 of each part were.

## For knit-engine
(worst first; each with pattern, size, row, printed and shown)
1. **Saddle 40" Sleeves**: "Increase 1 st at each end of the 5th row …" (16 times, to 71) is a step before row 1. Its ≈ 80 rows are never counted and the count never goes
   37 → 71. It should be numbered rows (as the colour yoke's "every 7th rnd" schedule now is), and
   row 1 should be the cast-on's first row.
2. **Colour yoke 42" Sleeve Above Border rnd 65**:
   - The page says "K until sleeve measures 16" … from CO edge"; the screen says "≈ 48 rnds in all".
   - Ribbing 2 and Lower Sleeve Border (≈ 28 rnds, the page's "≈ 4.5"") are not taken off. ≈ 20
     are left.
   - Body has this rule; the sleeve piece does not.
3. **Saddle 40" Back** after "When back measures 15"": the BO 7 rows and "until armhole measures 8""
   are not rows; the part ends "All 65 rows done".
   **Saddle Left Front**:
   - There is no stitch count, though it is cast on 46.
   - At the shoulder it says "46 sts at the end"; printed: BO 17, the rest to a holder.
4. **Colour yoke 42" Yoke rnd 1**:
   - The line is cut at "… place NEW BEG". The rest (K 95 Back, PM, K 60 sleeve, …) is in the
     not-read chip.
   - Rnds 59-60 ("Rep the last rnd 2 more times") are not rows.
   - Rnds 58 and 61 have no count (170).
   - The neck rib's ¾" is not read ("Until the pattern's length").
5. **Counts that do not carry into the next part**: Red Heart "Hat (continued)" rows 1-2 (74), colour
   yoke Ribbing 2 rnds 1-2 (42, cast on in Sleeves).
6. **Lace shawl**: on the real import `chartInfo.textSource` is `'chart'` on Border and Diamond rows,
   though the page prints every row in words (§6 says those words win). The cast-on step loses
   "Pattern." at a line break.
7. **Saddle Back text** has a stray "Eco +" line before "Change to larger needles."
8. Still open from before:
   - Chart colours are named from the picture.
   - The hat is three parts.
   - The marker bar is not carried across parts.
   - Materials.

## For counter-3d / store
- **Saddle Sleeves ×2**: on the 2nd sleeve, each stretch still shows the 1st sleeve's end ("Ended after
  3 rows · not long enough after all?"). A stretch's end needs keeping per piece (`piecesDone`).
- **Red Heart Hat (continued 2)** RS decrease rows 3, 5, 7, 9, 11: the stitch readout "Before the
  repeats · stitch 0" shows no total (56, 47, 38, 29, 20). Rows 1 and 13 show theirs. Not sure
  whether the count or the readout drops it.

## For shell-ux
- The knitting import sheet for the Northern hat & mittens shows "Which length? The pattern's
  starting chain sets the length …" (crochet-engine's opt-in): a knitted pattern has no starting
  chain. Show it for crochet projects only.

## For counter-3d (`js/app.js` counter region)
- The slim stretch button reads "📏 I have 70 sts → 70 sts" (colour yoke sleeve): when the card's
  button already names the count (`/^I have \d+ sts$/`), leave out the " → N sts".

## Round 4 (2026-12-17, the last look, after knit-engine's round 3, api §7)

### Changes
15. **The stitch readout shows the row's total before and after the repeats** (`js/app.js`
    `stitchReadoutText`, the one edit there). Red Heart Hat (continued 2) row 3 now reads "Before the
    repeats · stitch 0 · 56 sts". It used to read "… stitch 0" with no total.
    - Crochet uses the same readout. The total is added only when the row has one.
    - `test/workmode.test.html` pins this text, so its row-2 expectation now ends "· 61 sts".
    - Seen at 320: r4-hat-dec3-320-night (one line).
    - I also shot a crochet row with a repeat: r4-crochet-basket-r2-320-wyrm, Bernat basketweave row 2
      ("Ch 3. *Dcfp …"). That row has no total, so its readout stays "stitch 0" and nothing is added.
16. **The New project sheet says what the app does with a part written as sentences** (`js/app.js`).
    - Where the import's own reading of the section has rows or stretches, it says "written as
      sentences: the app gives it to you step by step and counts the rows it can". For the saddle at
      40", that is Back, Left Front and Sleeves.
    - Elsewhere, for example Right Front ("work as for left front") and the colour yoke's Body and
      Sleeves (cast-on and join only), it still says "kept as text, no rows".
    - The check reads the section with the picked size, as the import will (`proseSectionCounts`).
17. **No "First: …" note on a part written as sentences.** On the saddle Sleeves, "First: Change to
    larger needles …" showed on all 85 increase rows. The step list already says it once.
18. **A printed row inside the lace frame drops its per-repeat count.** It now reads "Sl1, sm, [K1, yo,
    k5, s2tog–k1–p2sso, k5, yo] ×8, sm, k1". Before, the bracket ended "… yo (14 sts).] ×8", which
    read as if the row had 14 sts. Seen: r4-lace-b3-320-night.
19. Walk tool: `&craft=croch` picks Crochet in the craft picker, for the crochet row at 320.

### Walks (real New project sheet, size from its chips), row by row against the PDF

**Saddle cardigan, 40"**

| where | screen | printed | verdict |
|---|---|---|---|
| sheet | Back, Left Front, Sleeves: "… step by step and counts the rows it can"; Right Front: "kept as text, no rows" | | right (new) |
| Back steps 1-5 | CO 75 … increase; "stitch 0 of 77" | 75 + 2 = 77 | right; "Eco +" gone |
| Back rows 1-65 | 15" stretch on 77, ≈ 66 | 15" from beginning, less the first 4" | right |
| Back rows 66, 67 | "BO 7 … next 2 rows" 1 of 2 / 2 of 2: ≈ 70, ≈ 63 | BO 7 twice: 70, 63 | **right (fixed)** |
| Back row 68 on | stretch "until it measures 8 in", ≈ 48 rows, 63 sts | until armhole measures 8" (40") | **right (fixed)**; before, the part said "All 65 rows done" |
| Left Front row 1-24 | 4" stretch, "46 sts · 47 at the end" | CO 46, inc 1 at side seam | **right (fixed)** |
| Left Front after "at the same time" | stretches with no count ("stitch 0" / "count unknown?") | decreasing every 3rd row | right: no guess |
| Left Front shoulder | "Until it is as long as Back", no count | BO 17, rest to holder | **right (fixed)**: no false 46 |
| Sleeves steps | CO 37 + K9 rows; larger needles (2 steps) | | right |
| Sleeves rows 1-4 / 5 / 10 / 25 / 30 / 80 / 85 | ≈ 37 / 39 / 41 / 47 / 49 / 69 / 71 | 5th row, then every 5th, 16 times → 71 | **right (fixed)** |
| Sleeves rows 86-104 | stretch 18¾ in, "≈ 19 rows in all · less the 9 rows worked before row 1", 71 | 18.75" from beginning | right: it ends at row 104 |
| Sleeves rows 104, 105 | BO 26 … 1 of 2 / 2 of 2: ≈ 41, ≈ 11 | BO 30 (40") twice → 11 | **right (fixed)**. The line shows "BO26 (30, 32)" with 30 marked; the count is from 30 |
| saddle rows 106 on | 4½ in on 11, ≈ 27 rows | 4.5" | right |

**Colour yoke, 42"**

| where | screen | printed | verdict |
|---|---|---|---|
| Ribbing 2 rnds 1-2 | ≈ 42 | 42 | **right (fixed)** |
| Sleeve Above Border rnd 64 / 65-84 | 70; stretch "≈ 20 rnds in all · less the 28 rounds of Ribbing 2, Lower Sleeve Border" | 16" from CO edge | **right (fixed)**: 20 left after rnd 64 |
| Yoke rnd 1 | the whole sentence (… K 95 Back, PM, K 60 Left sleeve, PM, K 95 Front …), 310 | the same | **right (fixed)** |
| Yoke rnd 57 | dec 170 | 170 | right |
| Yoke rnds 58, 59, 60, 61 | ≈ 170 each; 59-60 "repeat 2 of 3 / 3 of 3" | colour rnd, rep 2 more times, K 1 | **right (fixed)** |
| Yoke rnd 62 | dec 120 | 120 | right |
| neck rib rnds 63-67 | "until it measures ¾ in · ≈ 5 rnds in all", 120 | rib for ¾" | **right (fixed)** |

**Red Heart hat, Medium**

| where | screen | printed | verdict |
|---|---|---|---|
| Hat (continued) rows 1-2 | ≈ 74 | 74 | **right (fixed)** |
| Hat (continued) 7" stretch | 7 in, WS end | 7" | right |
| Hat (continued 2) rows 3, 5, 7, 9, 11 | "Before the repeats · stitch 0 · 56 / 47 / 38 / 29 / 20 sts" | 56, 47, 38, 29, 20 | **right (fixed, change 15)** |

**Lace shawl**

| where | screen | printed | verdict |
|---|---|---|---|
| Border step | "Cast on 114 stitches with long-tail cast-on. Begin Border Pattern." | the same | **right (fixed)** |
| Border rows 3-8 | printed words, e.g. "Sl1, sm, [K1, yo, [ssk, yo] twice, k1, s2tog–k1–p2sso, … twice] ×8, sm, k1", with "From the chart (the app's reading)" closed under it | Rows 3-8 as printed | **right (fixed)** |
| Part 2 rows 3-8 | "[K6, k2tog, k1, yo, k3, yo, k1, ssk, k5] ×5" / "[P20] ×5", with the chart reading under it | Diamond One rows 3-8 | right |

### Left
- Not wrong, but noted: on the saddle, the Left Front's blank counts after "at the same time" read
  "count unknown?" on some rows and a bare "stitch 0" on others (the readout's own rule).
- The lace shawl's full 266 rows were not walked again this round.
- I could not shoot a crochet row that has both a repeat and a printed total at 320: Bernat
  basketweave row 2 has no total. The text added is at most "· ≈ 140 sts".

### Suites after round 4 (one at a time)

| suite | result |
|---|---|
| knit-ui.test | 281 / 0 |
| knit-counter.test | 420 / 0 |
| knits.journey | 209 / 0 |
| knits.sheet | 35 / 0 (TIMEOUT 900, alone) |
| crafts.test | 443 / 0 |
| crochet.journey | 149 / 0 |
| patterns.test | 1143 / 0 |
| workmode.test | 305 / 0 (did not hang) |

## Round 5 (fresh-eyes knitter, docs/wave-m/testers/knitter.md; knit-engine round 4 and 5)

### Changes

20. **Lace final border, rows 249-266 (release blocker).** `rowFrame` (js/app-knitting.js) now looks for a
    frame in the part's own rows 1-4 first, then in the project's other parts (the end border is framed
    only in Part 1 rows 1-2: "Sl1, pm, * K14 * … 8 times, pm, k1 (114 stitches)"). A frame is used only
    when edges + times × the chart's width equal its printed total, and (new) that total equals the row's
    own count. When no frame fits, the printed words stand with
    "(14 sts is one repeat: work it across the row, 114 sts in all)", never a bare repeat.
21. **"?" where a knitted count is blank** (js/app.js `knitBlank` / `knitStretchEnd`, used by the readout
    and the "? why"): repeat rows and stretch rows now say "count unknown? why" like plain rows (before:
    a bare "stitch 0"). The why says what kind of blank it is: a shaping stretch ("no count while you
    shape here: it ends on 48 sts"), a part written as sentences ("gives no stitch count here rather than
    guess one"), or a plain row. Knit-engine's printed last lines (`line.closing`, "BO all sts.") read
    "no count? why" ("the last thing the pattern prints for this part … work it on the stitches you have").
22. **A stretch that ends on a stitch count** ("Rep last 2 rnds to 48 sts"): the card no longer shows the
    store's estimate of it as a length ("until it measures 48 cm · ≈ 130 rnds", and a "Use ≈ 130" button).
    It now reads "Until you have 48 sts · … · 48 sts at the end", with "I have 48 sts".
23. **Short rows the pattern does not number** (Basic Socks heel turn): the short-row card adds
    "Until all stitches have been knit: you end on 14 sts. Then tap Done." (from the line's count end).
24. Walk tool (test/knit-ui.shots.html): `&from=N` (say nothing before row N), `&lines=1` (the part's
    lines as the store has them), `&undoStep=1` (tap the step-done toast's Undo), and the INFO line now
    gives the line kind, the target, untilInfo and stretchInfo.

### Lace shawl, Part 2 rows 249-266 (the end border), on the real screen

Printed (Part 1): Row 1 (RS) "Sl1, pm, * K14 * … 8 times, pm, k1 (114)"; Row 2 (WS) the same with sm;
Border rows: 1-2 K14; 3 "K1, yo, k5, s2tog-k1-p2sso, k5, yo"; 4 K14; 5-6 as 3-4; 7 the [ssk, yo] row;
8 K14; 9-14 as 3-8; 15 as row 3's words; 16 K14; 17-18 as 15-16.

| rows | screen | verdict |
|---|---|---|
| 249, 250 | "Sl1, sm, [K14] ×8, sm, k1" · Beginning Border row 1 / 2 of 18 · of ≈ 114 | **right (fixed)** |
| 251, 253, 257, 259, 263, 265 | "Sl1, sm, [K1, yo, k5, s2tog–k1–p2sso, k5, yo] ×8, sm, k1" | **right (fixed)** |
| 252, 254, 256, 258, 260, 262, 264, 266 | "Sl1, sm, [K14] ×8, sm, k1" | **right (fixed)** |
| 255, 261 | "Sl1, sm, [K1, yo, [ssk, yo] twice, k1, s2tog–k1–p2sso, k1, yo, [k2tog, yo] twice] ×8, sm, k1" | **right (fixed)** |
| 267 | "Bind off, weave in ends." · no count? why · then "All 267 rows done" | right (knit-engine round 5) |

Noted: row 249 does not say "increase 1 stitch every 14 stitches" on its own; that is only in the sentence
under the row (the printed Row 1 has no increase either; 108 → 114 is implied). Diamond rows 246-248 still
read "Sl1, k3, sm, [ … ] ×5, sm, k4".

### Other rows from knit-engine round 4, on the real screen

| pattern, where | screen | printed | verdict |
|---|---|---|---|
| Boyfriend L, Sleeves (continued) rows 1-42 | 49, 49, 47, 47 … 11, 11, 9, 9 (≈), repeat 2-21 of 21; second sleeve the same | 57 − 6 → 51; row 1 −2 = 49; 20 more times → 9 | **right** |
| Basic Socks, Eye of Partridge heel flap | rows 1-4 "count unknown? why"; the 2½" stretch now "count unknown? why" too (was a bare "stitch 0") | no count printed (36 on the needle) | right: no 72 (**fixed: the "?"**) |
| Basic Socks, Heel (turn) | short rows "Short row N · rows 1+" with "Until all stitches have been knit: you end on 14 sts. Then tap Done." | "Repeat rows 1 & 2 until all stitches have been knit. End with 14 stitches." | **right (fixed, change 23)**; the counter still numbers past the real number of short rows until Done (store's short-row run has no `of`) |
| Basic Socks, Gusset Decreasing rows 3-14 | repeat 2-7 of 7, then "All 14 rows done" | "Repeat rows 1 & 2 until you have 18 sts on each of needles 1 & 3 (This should be 14 rows.)" | right |
| Basic Socks, Gusset row 14 | "stitch 0 of 18" | 18 is the count on needles 1 and 3 each (18 + 18 + 36 = 72) | **wrong (engine/store)**: the per-needle 18 is still row 14's target |
| Basic Socks, Toe | stretch "Until you have 20 sts · 20 sts at the end", "I have 20 sts" | "until 20 stitches remain" | **right (fixed, change 22: the "Use ≈ 92" is gone)** |
| Fair Isle M, Heel flap | rows 1-2 "count unknown? why", the 2½" stretch "count unknown? why", ends on a RS row | no 48 | right (**fixed: the "?"**) |
| Fair Isle M, Heel rnds 1 and 3 | "1st needle: Knit to last 3 sts. K2tog. K1. 2nd needle: Knit. 3rd needle: K1. Sl1. K1. psso. Knit to end of needle." | the same | **right** |
| Fair Isle M, Heel stretch | "Until you have 48 sts · 48 sts at the end", "I have 48 sts" | "Rep last 2 rnds to 48 sts" | **right (fixed, change 22: was "until it measures 48 cm · ≈ 130 rnds")** |
| Fair Isle M, Toe | "Until you have 20 sts", "I have 20 sts" | "to 20 (20-24) sts" | **right (fixed, change 22: was "Use ≈ 53")** |
| Saddle 40" Back steps 1-5 | "stitch 0 · count unknown? why" (the why: written as sentences, no count rather than a guess) | CO 75; "Increase 1 st at each side" → 77 | right: no 77 during the cast-on (**fixed: the "?"**) |
| Saddle 40" Back stretch row 1 | "count unknown? why", then 77 from row 2 | 77 | right (blank by knit-engine's design, now explained) |
| Saddle 40" Left Front stretch row 1 | stretch card only ("46 sts · 47 at the end"), no armhole card, of 46 | 46 → 47 | **right** |

Noted, not fixed (not mine): on the saddle Back the marker strip says "Markers set on a 75-st row · this
row makes 77" during steps 1-5 while the count is blank.

### Step-done toasts (coordinator's `undoWithWords` change)

Saddle Back, step 1 Done → toast "Step 2 of 9 · Undo"; tapping Undo → "Undone: Step 1 done on Back · Redo",
and the screen is back on "First · step 1 of 9". **Right**: it says what it undid.

### Last lines (knit-engine round 5, `closingRows`)

| pattern, where | screen | verdict |
|---|---|---|
| Saddle 40" Back | after the 7" armhole stretch: Row 115 "BO all sts." · no count? why · then "All 115 rows done" | right |
| Saddle 40" Sleeves | BO26 rows 104-105 (41, 11), saddle stretch, Row 132 "BO all sts." · no count? why | right |
| Lace shawl Part 2 | Row 267 "Bind off, weave in ends."; the 266 knitted rows and the frame unchanged; "All 267 rows done" | right |
| Brioche cowl | Rnd 74 "With CC, work 1 brioche purl rnd (Round 1).", Rnd 75 "Knit 1 round and BO loosely.", both "no count? why"; "All 75 rounds done" | right |
| Colour yoke 42" Lower Body Border | last: Rnd 98 "Reserve Underarm Sts: Sl first 5 … sts and last 5 …" · no count? why | right |
| Colour yoke 42" Yoke | Rnds 67-68 "Change to T and continue rib as established for 2 rnds." (1 of 2, 2 of 2), Rnd 69 "BO in rib." | right |

### Left
- Basic Socks Gusset row 14 shows "of 18" (a needle's count, not the round's): engine / store.
- Basic Socks heel turn: the short-row counter itself has no end (it counts "Short row 17, 18 …" until
  Done); the card now says when to stop. A real end needs `shortRowInfo.of` (store).
- The saddle marker strip during the Back's steps (above).

### Suites after round 5 (one at a time)

| suite | result |
|---|---|
| knit-ui.test | 286 / 0 (5 new: the border frame from Part 1, the count check, the "one repeat" words) |
| knit-counter.test | 420 / 0 |
| knits.journey | 224 / 0 |
| crafts.test | 444 / 0 |
| workmode.test | 305 / 0 (js/app.js readout touched) |
| knits.sheet | 35 / 0 (TIMEOUT 900, alone) |

Shots at 320: r5-lace-249-320-night (row 249 "Sl1, sm, [K14] ×8, sm, k1", of ≈ 114),
r5-fairisle-heel-r3-320-wyrm ("I have 48 sts"), r5-socks-turn-320-night (the short-row card with its end;
the card wraps, a CSS-only fix after the suites).
