# Wave M fresh-eyes tester: the crocheter

Persona: crochets amigurumi and the odd cardigan, has never seen the app, a little impatient.
Setup: one Browser pane tab, 375 x 812, private store `stitchkeeper-wavem-tester-crochet`. Every PDF went in
through the real New project sheet (the PDF fetched from `tmp-pdf/` and handed to the sheet's own file input),
then Save, then the real counter, pressing + row by row and reading what the screen said. Each count and
instruction was compared with the printed pattern (`pdftotext -layout` copy in my temp folder). Order: Caron,
Wheat Stitch, Stylecraft hood, bee, then the AllFree ebook last.
I did not read the other testers' reports.

## Wrong things the app told me (ranked, worst first)

Each one was seen twice: on the counter and again in the full pattern sheet or the check, unless it says "not sure".

1. **AllFree ebook, Beginner Granny Afghan: "All parts done! ... off the hook. Time for assembly" after ONE square.**
   The pattern makes 56 squares (Square 1 "Make 7 More" plus 9 other colour sequences of 4-7 each), all joined
   on Rnd 5. The import made "First Square" (×1, 5 rnds), "All Remaining Squares-Joining" (×1, 1 round, and
   **no instruction line at all** on the counter) and "Border". No make count anywhere.
   Repro: New project > ebook PDF > tap "Beginner Granny Afghan" > pick "Size 1" > Save > work the 5 rounds of
   First Square and the 6 border rounds: the "All parts done" sheet appears.
2. **Wheat Stitch cardigan, Sleeves, RND 4: the first decrease round is missing.** The counter shows the
   "Size Small: Continue working ... decreasing under the arm on every sc round until you have 36 sts"
   paragraph as RND 4. The pattern's own Rnd 4 line ("On Rnd 4, begin decreases as follows: Ch 1, blo sc2tog,
   ...") is in the full pattern sheet but never on the counter. I would not know how to decrease.
   Repro: Wheat PDF > size S > Save > Sleeves tab > + three times.
3. **Wheat Stitch, Sleeve Cuff and Front Trim: "All 3 rows done" and a premature finish.** Both are ribbing
   worked "Repeat Rows 2-3 around the sleeve edge" / "Rep Rows 2-3 for ribbing around the front opening"
   (open-ended, dozens of rows). The app sets target 3 and calls the part done after row 3. Worse, the
   finishing sentences are glued onto row 3: Sleeve Cuff row 3 reads "...sl st 2 sts Join last row to beginning
   row by slip stitching..." (row text cut, then the join step), Front Trim row 3 ends "Fasten off." The pattern
   fastens off only after all the repeats. Counts are also off: Sleeve Cuff rows 2 and 3 say "≈ 6", the
   pattern makes 7 sts (Row 1 prints "| 7 sts", the later rows work across all of them); Front Trim row 3 says
   "≈ 9" where Row 1 prints "7 sc, 2 sl sts" and the app itself read 7 there.
   Repro: Wheat > S > Save > Sleeve Cuff tab > + x4; Front Trim tab > + x4.
4. **Stylecraft hood, Motif RND 3: the whole making-up section of BOTH designs is appended to the round.**
   Round 3 ends with "Using A and whip stitch ... attach 3 · Attach the next motif onto the centre motif ...
   · Work as given for motif of 2 colour Hood ... · Fold in half lengthwise and seam one side · Sew or crochet
   the remaining motifs ... scarf ends". That is the assembly of the hood and of the other design (Hood with
   Scarf), in the middle of motif 1, before the three repeat rounds.
   Repro: hood PDF > Save > + twice; the RND 3 line ("More").
5. **AllFree granny, First Square RND 4 cut mid-instruction:** "Rnd 4: Join A in any corner ch-3 space; (ch"
   and nothing else. The rest ("3, 2 dc, ch 3, 3 dc) ... working over the ch-3 of Rnd 3 ...") is a separate
   line in the full pattern sheet. Rnd 1's "Fasten off." moved to Rnd 2's slot and Rnd 3 reads
   "Fasten off. Fasten off."
   Repro: ebook > Beginner Granny Afghan > Size 1 > Save > + x3.
6. **AllFree granny, Border rounds 3-6 name the wrong colour.** "Rnds 3-6: Repeat Rnd 2 with B, D, F, A." The
   counter shows the Rnd 2 text "join E in any st" on all four, so it tells me E for each. (The Stylecraft
   hood does this right: "Using A/B" is rewritten per repeat.)
   Repro: Border tab > + x2 and read RND 3-6.
7. **AllFree ebook: "YOUR SIZE: Size 1 ... Size 10" and Save refused with "Pick your size first".** Those
   numbers are the granny's ten square colour sequences ("SQUARES 1 (2, 3, ... 10)"), not sizes. I had to pick
   a fake "Size 1"; the project then says "size Size 1" in the toast and the counter header "ROWS DONE · Size 1".
   Saving itself worked once a size was picked (that is the known save bug's neighbourhood; I did it last as asked).
8. **AllFree ebook checklist: 17 items from other designs.** With "Beginner Granny Afghan" only, the project's
   Assembly checklist holds "Stuff Body and Legs", "Sew on button eyes with black pearl cotton", "Sew top edge of
   lining to Bag below handle", "Join Base and Motif Strip" ... (Hello Kitty, the bag, the shawls). Footer offers
   "Reload from "Single piece"".
9. **Wheat Stitch First Section has one row too many (not sure, but likely).** The app makes rows 1-29 after a
   separate Setup row (size S). The pattern says the 29 rows "will be 7 total stitch pattern repeats + the setup
   row" (7 x 4 + 1 = 29, so the 29 includes the setup row), and that the second panel has "the same amount of Rows";
   the app's Second Section is 29 rows including its first row. The extra row 29 is a lone puff row ("REPEAT 7 ·
   ROW 1 OF 4") right before Center Back's two puff rows, which breaks the 2-puff / 2-sc rhythm.
10. **Wheat Stitch check ignores the chosen length.** With 26" (or 28") chosen, "See the check" still says
    "The pattern lists numbers that are not one per size here, so no count is set" for First Section rows 1-2,
    Center Back row 1 and Second Section row 1. The counter does use the length (208, 100; 224, 108 after
    switching to 28"), so the check and the counter disagree.
11. **Caron cuff cardigan, Collar Edging row 1 cut and its count denied.** Counter: "...work 1 row of sc up
    Right Front, across back" and no count; the rest ("neck edge and down Left Front - 161 (161-...) sc in
    total") is a loose line in the sheet. The check says "count unknown — the pattern prints none"; M prints 161.
    The same part treats "Rep last row until Edging measures 6"" as a plain repeat with a ≈15 target from the hdc
    gauge (no "I'm at the length" button), while the Cuffs' identical "Rep last row until Cuff measures" gets
    the stretch button. Schematic numbers ("2.5 cm 1" 1"", "13"", "GAUGE...") trail the Collar's pattern sheet.
12. **Caron: the last stretch finishes off by one.** On "Cont even in pat until Sleeve measures same length as
    Right Sleeve. Fasten off." pressing "I'm at the length" with 0 rows in it gives "Stretch done: 0 rows. Next:
    row 123" with an empty line, and the next + shows "All 122 rows done" with "123 of 122". (After that, undoing
    rows did not bring the stretch back.) Minor, but it is a count that is wrong on screen.
13. **Caron check, small: "Row 1 ... No count printed"** for the foundation/first rows where "40 (40-44-...)
    hdc" is printed; and printed counts at the end of repeats (64 after the left sleeve's "Rep last 2 rows twice
    more", 40 after "Rep last 2 rows 11 times more") are shown as "≈ 64", "≈ 40" on the counter instead of as
    printed. The numbers themselves are right.
14. **Stylecraft hood project named "Free"** (the first word on page 1, "FREE online pattern"). The checklist's
    first item is cut ("...centre motif of the first 3-motif") and the first making-up step ("attach 3 motifs
    together to form one strip") is missing, while the other design's "Sew or crochet the remaining motifs to the
    lower front edge ... scarf ends" is in.
15. **Wheat Sleeves RND 1 line:** "Continue working in the established ·" repeated nine times after the round.

## Where I hesitated

1. Caron: the label over the number says "Shape Sleeve row 34 · ROWS DONE · M" while the big number is 40. Two
   row numbers at once; which one do I tell my friend?
2. Caron "Cont even ... until work from beg measures 13"": at gauge (10 rows = 4") I was already at about 13" when
   the stretch started, but nothing said "you are probably there after about 1 row". I could happily press + to
   row 41. The "I'm at the length · 13 in" button is lovely once found.
3. Caron left sleeve: "same length as Right Sleeve between 1st and 2nd set of markers": the app knows I worked
   1 row in that stretch on the right sleeve, but does not say so.
4. Wheat: Swatch is a ticked part by default. I do not want my gauge swatch as part of the cardigan.
5. Wheat: size S and length 26" are both the 2nd number, so I could not tell which one the highlight followed;
   after switching to 28" nothing was highlighted in Center Back row 1 ("88 (100, 108)", "96 (108, 116)").
6. Wheat: First Section says "REPEAT 2" with no "of N"; Second Section says "REPEAT 2 OF 6". Wheat Sleeves:
   after Rnd 1 no counts at all, not even on Rnds 2-3 (still 58).
7. Hood: no counts on any round. The rounds are easy to count (12, 24, 36, 48 ... 84 tr); "the instructions do
   not add up" felt like giving up rather than honesty.
8. Granny: "All Remaining Squares-Joining" as a tab name; I did not understand it was meant to be 55 squares.
   The Border's "RND 3 · 1 OF 4 · REPEAT 2 OF 5" says two different things at once.
9. Ebook import defaults to "How To Crochet In The Round" (a tutorial) with a part named "You Will Always Begin
   With The Same". The message "Parts found so far (page 56 of 56): still reading, so the list may change" stayed
   after reading had finished.
10. Home card for the Caron said "Cardigan · Row 120 of 122" but the project opened on Collar Edging (the part I
    last looked at).
11. Body round 2 of the bee shows "stitch 0 of ≈ 12" while the wing's identical "Inc in each st" shows
    "inc 0 of ≈ 6 · stitch 0 of ≈ 12". Same words, two readouts.

## What worked well (keep it)

- Caron size M, 129 rows walked: every count right (40, 42 ... 64, 68-88 by 4, 114, 140, 69, 140, 88, 80, 72, 64,
  62 ... 40), "REPEAT 5 OF 12 · ROW 1 OF 2" with the actual row text, the foundation row as a Setup line.
- "Cont even ... measures 13"" is now a real step: "1ST OF THIS STRETCH", an "I'm at the length · 13 in" button,
  "Stretch done: 1 row. Next: row 33" with Undo. Same on the left sleeve and the Cuffs ("8½ in" for M).
- "Next 6 rows": 68, 72, 76, 80, 84, then printed 88 on the 6th. "Work a further 15 (15-19-...)": "ROW 3 OF 15".
- Wheat: "Which length?" on the import sheet, and changing it later from ⋯ > Length re-counts (208 -> 224).
  The size S paragraph is the one picked out of nine. Project named "Wheat Stitch Crochet Cardigan".
- Hood colours: rnd 1 B, 2 A, 3 B, 4 A, 5 B, 6 A ("ending with A"), "Change to Cream" banner with the yarn's
  real name, the "Using A/B" rewritten in each repeat round, 8 pieces counted through.
- Bee: "Which size are you making?" now imports one size; Medium counts all right (6 ... 24, 18, 12, 6; wings
  6, 12, 17), "Change to black" banner, "Do Not crochet in the st with st marker" now sits on row 3.
  Nothing got worse.
- Ebook: "This book has 12 designs. Importing ... only" with tabs for each design is exactly the right idea.

## Five worst, for the coordinator

| # | Item | Repro | Likely file |
|---|---|---|---|
| 1 | Granny afghan "All parts done" after 1 of 56 squares; "All Remaining Squares-Joining" part has no line | ebook > Beginner Granny Afghan > Size 1 > Save > work First Square + Border | `js/patterns.js` (ebook design split, make counts from "Square n (Make k)") |
| 2 | Wheat Sleeves RND 4 instruction missing (size paragraph shown instead) | Wheat > S > Save > Sleeves > + x3 | `js/patterns.js` (size-paragraph pick replaces the round line) |
| 3 | Wheat Sleeve Cuff / Front Trim done after 3 rows, join/fasten-off glued to row 3, counts 6/9 for 7 | Wheat > S > Save > Sleeve Cuff / Front Trim > + x4 | `js/patterns.js` ("Repeat Rows 2-3 around ..." as open repeat; trailing finishing lines) |
| 4 | Hood RND 3 carries both designs' making-up text | hood > Save > + x2 | `js/patterns.js` (end of section / second design) |
| 5 | Granny RND 4 cut at "(ch" | ebook > granny > Save > + x3 | `js/patterns.js` / `js/app.js` `joinWrappedPlainLines` (line join across a column break) |

Next in line: fake "Size 1..10" sizes blocking Save (`js/app.js` ~12835/12864), foreign checklist items in a
one-design ebook import (`js/app.js` import sheet), Wheat First Section's extra row (`js/patterns.js` / `js/store.js`
untilRows), check ignoring the chosen length (`js/checksheet.js` line 173).

## Could not test

- A real phone, sound and haptics (silent by design), Work in 3D on these garments, the cuff "I measured" path.
- I did not walk all 49 sleeve rounds; I stopped at 15 once the round text stopped changing.

Cleanup: all five projects deleted, no `p:<id>:` BlobStore entries existed (0 each), my safety copies
(`snap:k8wjocs:*`, `snapidx:v1:k8wjocs:`) and the two `stitchkeeper-wavem-tester-crochet*` localStorage keys removed,
viewport reset, tab closed. Nothing in the repo was touched except this file.

## Re-walk after crochet-engine's fixes (same day, through the real New project sheet)

Fresh tab, private store, each PDF through the sheet's file input, Save, then + on the counter, compared with the printed page.

| Item | Result | What the screen said |
|---|---|---|
| Granny: 1 + 55 squares | right | Parts "First Square", "All Remaining Squares ×55" (tab "0/55"), "Border"; after square 1 of 55 it moved on to piece 2 |
| Granny: "All Remaining Squares" rnds 1-5 | right (text) | Rnds 1-4 as First Square, Rnd 5 is the joining round |
| Granny: colours of the 55 squares | still wrong | Every square says B, C, D, A (Square 1's sequence); the pattern gives 10 sequences (e.g. Square 2: C, D, E, A, A) |
| Granny: Border rnds 3-6 colours | right | join B, D, F, A |
| Granny: First Square RND 4 whole | right | full round, ends "end at **; join." |
| Granny: no sizes asked | right | no size chips; Save made the project at once ("Created Beginner Granny Afghan · 3 parts · 1 checklist item") |
| Granny: checklist | right | only "Weave in ends" |
| Granny: small leftovers | still wrong (minor) | Rnd 3 "Fasten off. Fasten off."; remaining-squares Rnd 5 ends with the stray "Work Rnds 1-4 same as First Square 1 and" |
| Wheat S: Sleeves RND 4 | right | "On Rnd 4, begin decreases as follows: Ch 1, blo sc2tog, ..." |
| Wheat S: Sleeves RND 5 | right | the Size Small paragraph; the nine "Continue working in the established" scraps are gone |
| Wheat S: Sleeve Cuff | right | rows 1-3 then "1ST OF THIS STRETCH" alternating row 2 / row 3 text, 7 sts each, until "I'm at the length"; no join or fasten-off glued to row 3 |
| Wheat S: Front Trim | right | same, 7 sts each row; row 3 no longer says "Fasten off." |
| Wheat: Cuff / Trim leftovers | still wrong (minor) | the import sheet still says "3 rows · → target 3"; the button says "I'm at the length" for "around the sleeve edge"; after ending, "Next: row 7" on a part with no row 7; Front Trim Setup cut at "...of the cardigan, sl" |
| Wheat S: First Section | right | Setup line + 28 rows, "REPEAT 6 OF 6 · ROW 4 OF 4" ends on an sc row, then "All 28 rows done" |
| Hood: RND 3 | right | ends at "sl st to top of first tr. Fasten off." |
| Hood: project name | right | "Crochet Hoods in Special Chunky" |
| Caron M: Collar row 1 | right | whole sentence, "stitch 0 of 161"; check "Row 1 printed 161 ✓" |
| Caron M: Collar "until Edging measures 6"" | still wrong (minor) | plain repeat with ≈15 target, no "I'm at the length" (the Cuffs have it) |
| Ebook, 2nd design: Hello Kitty, Head | right | 17 rounds: 5, 10, 15, 20, 25, 25 ×3, 30, 35, 35 ×3, 30, 25, 20, 15; parts Ears ×2, Arms ×2, Legs ×4 as printed |
| Hello Kitty placing notes | not sure | Head gets "Sew Rnds 1-3 to center top of head" and Body gets "Attach Tail ... Sew beads ... for Eyes"; I find those words only in the later designs of the book |

Cleanup: five projects deleted (0 BlobStore entries each), my safety copies and store keys removed, tab closed.
