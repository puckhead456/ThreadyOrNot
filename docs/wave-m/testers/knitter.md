# Wave M fresh-eyes tester: the knitter

Persona: knits sweaters, socks and lace, reads a pattern line by line, has never seen the app.
Setup: headless Chrome only (`--mute-audio`, throwaway profile, killed after each run), driven over DevTools by
`tools/cdp-page.ps1` on `test/knit-ui.shots.html?walk=…`, which takes the PDF through the REAL New project sheet
(Knitting button, the PDF on the sheet's file input, the size chip, Save) and then presses the real + / "Step done" /
"I'm at the length" buttons on the counter, writing what the screen says after each tap. Each row and count was
compared with the printed pattern (`pdftotext -layout` copy in my temp folder; fractions checked again with
`-enc UTF-8`). Screenshots (375 x 812, 320 x 568) only where layout mattered. One scratch page
(`test/_knitter-undo.html`) for Undo, deleted afterwards. Nothing in the app was changed.

Repro for every walk below (prints every row the counter shows, as text):
`powershell -File tools\cdp-page.ps1 -Url "http://localhost:8766/test/knit-ui.shots.html?walk=<pdf>&size=<chip index>&rows=200&all=1" -WorkDir <temp> -DumpFile <temp>\out.txt`
Size chips are counted from 0. By hand: New project > Knitting > the PDF > the size > Save > the part tab > +.

Patterns and sizes: Saddle Shoulder Cardigan 40" (chip 1), Color Yoke 42" (chip 1), Japanese Lace Shawl (one size),
Boyfriend's Cable L (chip 2), Basic Socks (one size), Bernat Top Down Pullover L (chip 2), plus my two hard ones:
Patons Fair Isle Sock (medium, chip 1: colourwork + heel turn + gusset) and Cascade Brioche Cowl (brioche).

## Wrong things the app told me (ranked, worst first)

1. **Boyfriend's Cable L, "Sleeves (continued)": every stitch count is 6 too high.** The part starts at "≈ 55" after
   row 1 and ends at "≈ 15" after row 42. The previous part ended, correctly, at 51 ("43 (43-51-51) sts rem", L = 51),
   so the 2-row raglan decreases go 49, 47 ... 9, and the pattern says "Leave rem 9 (9-9-9-11-11) sts". The app
   restarts from the 57 after the raglan cast-off and ignores the 4-row decrease block. Seen on both sleeves.
   Repro: `walk=knit-patons-boyfriend-cable.pdf&size=2&rows=200&all=1`, part 7.
2. **Basic Socks: Gusset Decreasing is a "work until 2½ in" stretch of ≈ 28 rows.** The pattern says repeat the
   2 rounds until 18 sts on needles 1 and 3, "(This should be 14 rows.)". 2½" is the Foot's "2.5" shorter than desired
   length" sentence. Followed as shown, the knitter decreases 14 times instead of 7 and ruins the foot.
   Repro: `walk=knit-cascade-basic-socks.pdf&rows=200&all=1`, part 2.
3. **Patons Fair Isle Sock M: the toe is "All 2 rounds done" after 2 rounds**, and "All parts done! ... off the
   needles". The pattern repeats the 2 toe rounds down to 20 sts (48 to 20 = 7 decrease rounds, 14 rounds), then grafts.
   Repro: `walk=knit-patons-fair-isle-sock.pdf&size=1&rows=120&all=1`, part 4.
4. **Fair Isle Sock: both decrease rounds lose the 3rd needle.** Instep decreases line: "1st needle: Knit to last 3 sts.
   K2tog. K1. 2nd needle: Knit." and stops; the printed "3rd needle: K1. Sl1. K1. psso. Knit to end" is missing. Toe
   round 1 ends after the 2nd needle the same way. Only half the decreases would be worked.
   Repro: same walk, part 3 rnd 1 and part 4 rnd 1.
5. **Fair Isle Sock: the whole of Chart I is ONE round.** "Rnd 7: 2nd rnd: Knit. Knit Chart I in rnds to end of Chart
   ..." then Rnd 8 is "With MC, knit". No chart rows, no colours, "count unknown"; the import found no chart at all
   ("CHARTS:" empty). The leg colourwork, the point of the pattern, is skipped.
   Repro: same walk, part 0 rnd 7.
6. **Basic Socks: the sock starts at the heel flap.** No cast-on (CO 72), no 1" cuff rib, no 6" leg, no heel-flap
   set-up, no gusset pick-up (86 sts), no foot. Parts: "Eye Of Partridge Heel ×2 | Heel | Gusset Decreasing ×2 | Toe ×2".
   The cast-on and leg are only in the pattern text. Repro: the socks walk, the parts line after Save.
7. **Heel flaps on the whole sock's count.** Basic Socks heel flap shows "stitch 0 of 72" (flap is worked on needle 2,
   36 sts). Fair Isle Sock heel flap shows "of 48" (the heel is 24 sts: "last 12 ... and first 12"). Both walks, part 1/0.
8. **Saddle Cardigan 40", Left Front: the armhole bind-off is placed at the START of "until as long as Back".** Row 24
   ("1st of this stretch") shows the shaping card "Armhole bind off ✓ 1 of 1" and "≈ 38 sts after this row"; then the
   stretch "Until it is as long as Back" runs on. The pattern binds off WHEN the side seam matches the back (at the end
   of that length). The count is also wrong: 47 after the side-seam increase (the app itself said "46 sts · 47 at the
   end") - 7 - 1 = 39, not 38. The neck decrease "now and every following 3rd row 14 times" shows as "Shaping 0 of 1",
   and no count after that ("count unknown"). The shoulder bind-off of 17 (leaving the 8 band sts) has no counts.
   Repro: `walk=knit-cascade-saddle-cardigan.pdf&size=1&rows=140`, part 1.
9. **Basic Socks heel turn never ends.** "Short row 1 ... Short row 200 · rows 1+": no stop, no count. The pattern ends
   with 14 sts (21 short rows after the set-up). Same walk, part 1.
10. **Fair Isle Sock instep decreases never end.** "Rep last 2 rnds to 48 sts" runs "repeat 2 ... repeat 12" with no
    count and no target (56 to 48 is 4 decrease rounds). The foot "until 6½ in from picked up sts" is missing after it.
11. **Saddle Cardigan Back: 77 sts during the cast-on.** Steps 1-5 (CO 75, K9 rows, change needles, set-up row + 4",
    increase) all show "stitch 0 of 77 · Markers set on a 75-st row · this row makes 77". 77 is right only after the
    increase step. Same walk, part 0, first five lines.
12. **Second sock / second sleeve order and counts.** Each ×2 part repeats itself at once (heel flap twice, then the
    heel turn once), so the parts list makes sock 1 and sock 2 piece by piece in the wrong order, and some pieces are
    ×1: Basic Socks "Heel" ×1, Fair Isle "Heel" (really the gusset/instep) ×1, Color Yoke "Ribbing 2" (the sleeve
    cuff) ×1 between "Sleeves ×2" and "Lower Sleeve Border ×2". After sleeve 1 of the yoke, the counter goes straight to
    sleeve 2's "Sleeve Above Border", skipping sleeve 2's cuff and border.
13. **Lines the pattern prints that never reach the counter (the last rows of a part):**
    - Color Yoke 42": Body ends at "until 16 in" with no "Reserve Underarm Sts" (5+5 to holders, 95 each Front and
      Back); same for the sleeves (60 sts rem); the neckline's "Change to T ... 2 rnds. BO in rib" (part ends after the
      ¾" rib, "All parts done"); the short-row set-up "Tie marker on each side of center 19 sts".
    - Saddle Back: "BO all sts" and the safety-pin step never shown; after "I'm at the length" the line is empty and
      then "All 114 rows done". Same at the end of each sleeve.
    - Japanese Lace Shawl: "Bind off" after the final border.
    - Brioche Cowl: the CO 88 and the first knit round; the end "With CC, work 1 brioche purl rnd ... Knit 1 round and
      BO" ("2 lines not turned into rows"); the counter says "All parts done" after the stretch.
    - Boyfriend's Cable Front: no cast-on step ("Work from ** to ** as given for Back": CO 85 + 2 rows); the part opens
      on the 4" rib stretch.
14. **Knitted pieces not in the parts list:** Saddle "Front to Center Back Band" (8 sts + 1, garter until it fits,
    both sides); Boyfriend's Cable "Neckband" (L: 89 sts picked up, 6" twisted rib). Only seaming lines went to the
    checklist.
15. **Japanese Lace Shawl, final border rows 249-266 show the bare 14-st repeat:** "K14 (14 sts)." / "K1, yo, k5,
    s2tog-k1-p2sso, k5, yo (14 sts)." with no "Sl1, sm, [...] ×8, sm, k1" (the opening border showed the whole row),
    and row 249 jumps to "≈ 114" without saying to increase 6 (108 to 114). Screenshot taken at 375 x 812.

## Missing numbers the pattern prints

- Color Yoke: chart rounds 2-15 of the Lower Body chart and 2-23 of the Lower Yoke chart show "stitch 0" with no
  count (rounds 1 and the last show it); short rows show no count, "K to end of rnd - 278" (M) not shown.
- Boyfriend's Cable sleeve L: "until there are 61 sts" (every 6th row) is a stretch "Until you have 61 sts" with no
  row estimate (8 increases x 6 = 48 rows) and no count while in it.
- Basic Socks: no count anywhere (72, 36, 86, 72, 20 are all printed or simple). Fair Isle: heel turn rows 1-9 no
  count (row 10 says 14, right); pick-up "56 (56-60)" not shown.
- Brioche Cowl: no count on any round (88 sts).
- Saddle sleeves: the increase rows (5, 10, 15 ...) are not marked; only the count bumps (37 to 39 ...).
- Bernat Top Down L: row 7 shows no count (62 printed); in the sleeve's last decrease block ("Rep last 4 rnds 8 times
  more") the decrease round is not marked as one, only the count steps 44, 42 ... 30.

## Where I hesitated (confusing, not wrong)

1. Every knitting import asks "Which length? The pattern's starting chain sets the length" - a crochet sentence, on
   all eight knitting patterns, none of which has a chain.
2. Part names taken from the wrong words: Fair Isle Sock parts "Small", "Small (continued)" ... (from "Small 5/6" in
   the size table); sizes offered as "Size 1 / Size 2 / Size 3" instead of 5/6, 7/8, 9/10; Brioche Cowl part "Brp"
   (from the abbreviation list); Bernat "Part 1", "Part 2" (the yoke). Pair chip: "Knit both sleeves (continued)s at
   once?", "Knit both small (continued 3)s at once?".
3. Fair Isle gauge shown as "21.7 sts × 27.6 rows = 10 cm" (the sheet prints 22 x 28 = 4 in); heel-flap stretch says
   "until it measures 6 cm" though the pattern leads with 2½ in.
4. Saddle Back: "+ counts rows from step 6 on", so the 9 garter rows and the first 4" are steps, not rows; row 1 is
   at 4". Then "ROWS DONE 65" when about 90 rows are on the needle.
5. Short rows (Color Yoke): each short-row line has the whole short-row paragraph glued on after it.
6. The Japanese shawl and Saddle repeat paragraphs ("Repeat Diamond Pattern One Twice ...", "Continue to follow
   Border Pattern ...") are glued after every row line, the decrease sentence included, on rows where it does not apply.
7. Boyfriend's rib stretch "≈ 20 rows in all" starts after rows 1-2 (22 rows of rib); the colour yoke subtracts rows
   already worked, this one does not.
8. Socks are worked in rounds but the Basic Socks counter says "ROWS DONE · RS?".
9. Undo toast "Undone: Changed Saddle Shoulder Cardigan" does not say what was undone (it was one row).

## What I checked and found right (counts)

About 310 rows / numbers compared; about 255 right. Per pattern:

| Pattern (size) | Checked | Right | What was right |
|---|---|---|---|
| Saddle 40" | 30 | 26 | CO 75 / 46 / 37 shown and highlighted; back 77, BO 70, 63; 4" = 24 rows; 15" = 66 rows (90 less the 24 worked: said so); armhole 8" = 48; sleeve increases on rows 5, 10, 15 ... 39 41 43 ... 71 over 85 rows ("5th and every following 5th, 16 times" reads right); 18¾" = 19 more rows "less the 9 rows worked before row 1"; BO 30 x2 to 41, 11; saddle 4½" = 27; parts list "Sleeves 0/2"; Right Front offers "Write it out from Left Front, mirrored" |
| Color Yoke 42" | 45 | 45 | CO 220 highlighted; 110 / 55 repeats; rib 2" = 9 more; 210; chart ×35, ×8, ×46, ×57 around with colours and float warnings; body 16" = 80 rnds; sleeve CO 42 (the 5-number list read right for M), 48, 50, 52; the 9 sleeve increases every 7th rnd 54 ... 70 over 63 rnds exactly; 16" = 20 more; join 310, decs 302, 294, 286, 278 ("repeat 4 of 4"); 276, 228, 170, 120; ¾" rib (glyph right) |
| Japanese Lace Shawl | 45 | 43 | CO 114; all 18 border rows match the written rows, with ×8 and selvedge; 108; the 10 diamond blocks in the printed order D1 D1 D2 D2 D1 D1 D2 D2 D1 D1; target 266 = 6×28 + 4×20 + 18; row texts spot-checked (D1 r3, D2 r1 r3 r7 r11 r19) |
| Boyfriend's Cable L | 95 | 72 | 85, 42 reps, 88, box st 22 reps; raglan 86, 84; 4-row block 82, 80, 78, 78 x4 to 60; 2-row block to 30, target 46; Front 93, 91, 89, then 87 ... 59 and 57 ... 43; neck 10, 9, 7, 6, 4 with the "AT SAME TIME" card right, then 4, 3, 3, 2, 2 and the other side; chart chips C/B/A rows in step; sleeve 35, 37, 39 ... 45, 59, 57, 55, 53, 51, 51; "End on a WS row?" question |
| Basic Socks | 12 | 6 | heel flap 4-row pattern texts; 2½" = 26 more rows; heel turn row texts alternate right |
| Bernat Top Down L | 50 | 50 | CO 38 highlighted; 46, 54, 80; yoke 88 ... 240 ("repeat 20 of 20"); 10" from front neck ≈ 3 more; body 140; 12" = 51; rib 70 reps, 2" = 9; sleeve 54, 2½" = 11, 52, 50, 48, 46, 44 ... 30 at rnd 61; cuff 15 reps; neckband 36 reps, 7 rnds |
| Fair Isle Sock M | 25 | 13 | CO 56 (14 reps), 1" = 6 more, dec to 48 (8 reps), 3 rnds; heel flap 2½" ≈ 15 more ending on RS; heel turn rows 1-10 word for word, 14 sts |
| Brioche Cowl | 8 | 0-1 | 17½" ≈ 72 rnds; "End after a knit round" honoured |

Undo (scratch page, Saddle sleeves, real buttons): "Step done" then Undo goes back to step 1; +6 then Undo twice
goes row 7 to 6 to 5 (count 39 after the row-5 increase, right); the - button then goes to row 4, count 37. Right.
The "I'm at the length" button, "One more row first" for a WS ending, and "Stretch ended after N rows · Open it again"
on the second sleeve all behaved.
Layout: 320 x 568 yoke join round and 375 x 812 shawl row 249 fit; no clipping seen.

## Five worst, for the coordinator

| # | Item | Repro | Likely place |
|---|---|---|---|
| 1 | Boyfriend's Sleeves (continued) counts 55 to 15 instead of 49 to 9 | walk `knit-patons-boyfriend-cable.pdf&size=2`, part 7 | `js/store.js` / `js/knits.js` start count of a "(continued)" part |
| 2 | Basic Socks gusset "until 2½ in" (≈ 28 rows) instead of 14 rows to 18 sts per needle | walk `knit-cascade-basic-socks.pdf`, part 2 | `js/patterns.js` (length borrowed from the next section) |
| 3 | Fair Isle toe done after 2 rounds; 3rd-needle half of decrease rounds missing | walk `knit-patons-fair-isle-sock.pdf&size=1`, parts 3-4 | `js/patterns.js` (line join across "3rd needle:"; "Rep ... to N sts" target) |
| 4 | Fair Isle Chart I = one round; no chart found | same walk, part 0 rnd 7 | `js/knit-chart.js` chart scan on this PDF |
| 5 | Socks start at the heel (no CO / cuff / leg / foot); heel flap counts 72 and 48 | socks walks, parts list | `js/patterns.js` section split for prose sections |

Next in line: Saddle Left Front armhole bind-off at the start of the stretch and 38 for 39; Saddle Back 77 during the
cast-on; heel turn / instep decreases with no end; ×2 order and the ×1 pieces; missing last lines (reserve sts, T rib
+ BO, BO all sts, brioche edge); missing band / neckband parts; "starting chain" on knitting imports.

## Could not test

- A real phone, sound, haptics, the 3D viewer.
- I ended every "work until" stretch at the app's own estimate; I did not test "I measured" with other numbers.
- Charts were only read through the counter's chips, not opened in the chart sheet.

Cleanup: every walk deleted its project and page images and removed its store key (the walk page does this);
`test/_knitter-undo.html` deleted; screenshots and text copies only in my temp folder. Nothing else in the repo touched.
