# Wave M fresh-eyes tester: the sewist (clothes and bags, a little impatient)

Persona: sews her own clothes and bags, has never seen the app, wants to cut tonight. Every
number on the screen was compared with the booklet page (text pulled with `pdftotext -table` /
`-raw -enc UTF-8` into my own temp folder, never into the repo).

How I drove it: `test/sewing.gallery.html?card=real&pdf=<fixture>&stage=size|cutting|...` in ONE
Browser-pane tab (the gallery's own private store; sheets read with the DOM, Step done tapped
through every card), then a second pass of headless shots (`tools/headless-shot.sh --list`,
375 x 812) of every suspect card. Observed 17 Dec 2026 on the `wave-1` worktree while sew-engine
was editing `js/sewing.js`; nothing broke during the session, but a later build may differ.
Tab closed at the end (the gallery cleans its projects and blobs on pagehide).

Walks: Belle shirt (made-up body 88 / 72 / 96 cm, between D and E on every row), Rozelle at the
narrower 114 cm width (body 96 / 84 / 110 cm, size G), Quick Sew bag, Shannon Cozy Cuddle robe
(regular, then Curvy), AGF Catwalk quilt (not a block-of-the-month booklet).

## What matched the page exactly (checked number by number)

- **Belle** body chart (3 rows x 15 sizes, page 5) and finished chart (7 rows x 15, page 6): all 150
  numbers right. Fabric (page 4): 1.6 / 2.2 m for A–E, 1.6 / 2.6 m for F–J, 2.1 / 2.9 m for K–O,
  shown right for D, E, F, J, K, O; the "one of these, not both" wording is exactly what I needed.
- **Rozelle** body + finished charts (page 7, 16 sizes) and all 64 fabric figures (page 6: main and
  lining x 140 / 114 cm x A–P). At 114 cm wide, size G: main 1.65 m, lining 0.55 m: right. Typing
  120 picks the 114 figure "(safe)"; typing 112 refuses to guess. Hip B and D flagged "?" because
  the page's own cm and inches disagree: true, and honest.
- **Quick Sew bag** cutting: 1 x 22" x WOF bag, 2 x 6" x 30" straps, 1 x 22" x WOF lining; fabric one
  yard + ¾ yard; Soft and Stable 2 x 18" x 22", Timtex 6" x 16": all right.
- **Robe** cutting, all 15 rows (both lengths of main, lining, Curvy 2 x 21" x 48" fronts and
  1 x 38" x 48" back): sizes and counts right, `4½" x 40"` belt and `13" x 2½"` belt loop read
  right (the PDF text says "41/2", a trap the app avoided). Picking Curvy greys out exactly the
  three regular rows; 21 pieces either way: right.
- **Catwalk** cutting: all 64 rows (A–R, sizes and counts, incl. 14 x 35¾" x 1¼" strips, 67 x
  1¼" x 2½" from L, the template from R): right. 164 pieces; board per fabric (L = 82): right.
  Fabric table A–R with codes, binding "included" in E, backing 1¾ yd: right. Rows 1–13 and the
  row-joining order as step text: right. Binding calculator says ≈ 182½" and openly says the
  pattern prints 184".

## Wrong things the app told me (ranked; cutting/sewing-number harm first)

No wrong cutting number found in these five booklets. The worst wrongs are sewing numbers and
lost or misplaced instructions.

1. **The seam-allowance chip contradicts the step's own seam width** (checked twice: pane DOM and
   headless shot). The chip under the step is what I glance at by the machine.
   - Rozelle step 15 (page 17): text "don't forget this seam is 1.5cm", chip **"Seam allowance
     1 cm"**. Sewing the zip seam at 1 cm misplaces the zip and adds 1 cm. (Step 14, which says
     "1.5cm seam allowance", gets the right chip.)
   - Quick Sew bag step 2A (page 1) and 3B (page 2): text "stitch a ½" seam down both sides",
     chip **"Seam allowance 1/4" (6 mm)"**. And the booklet prints no general seam allowance at
     all: the ¼" is the app's "quilting standard" guess, shown as if printed.
   - Belle step 1 (page 10): text "sew each seam at 0.5cm" (French seam), chip **"Seam allowance
     1 cm"**.
   Repro: gallery `card=real&pdf=sew-peppermint-rozelle-slip&stage=step&at=14&pages=0` (and
   `pdf=sew-moda-quick-sew-bag&at=3`, `pdf=sew-peppermint-belle-shirt`). Likely cause:
   `js/sewing.js` `stepSetup()` (about line 8272) only knows "N seam allowance", "seam allowance
   of N" and "sew/stitch … at N"; it misses "a ½" seam" and "this seam is 1.5cm", and Belle's
   glued text "andsew each seam at 0.5cm" defeats the `\bsew` word boundary. When the step text
   names a width the chip should use it, and a guessed pattern-wide value should say so.
2. **Robe: instructions cut off mid-sentence, two of them load-bearing** (checked twice).
   - Step "Section 5" card 2 (page 3) reads only **"With right sides Robe"**. The booklet says to
     sew the Sleeves to the shoulder extensions: the app never tells me to attach the sleeves.
   - "Trim the Robe Back" card 2: **"Unfold the Back. On the upper"**; lost: use the Back Neck
     Trim tool to mark and cut the back neckline.
   - Also cut short: pockets 2 ("fold the Band so the raw"), front bands 3 ("Stitch the raw"),
     front trim 1 ("smooth the Robe left side. Right Front"), left front 3 ("use the (reversed)
     to cut"), hood 3 ("mark the Hood Band"); stray diagram numbers glued in ("measure … 7" 7"
     the sleeve extension 1 1/2" 1 1/2" indent").
   Repro: `pdf=sew-shannon-cuddle-robe&stage=step&at=29&pages=0`. Likely `js/sewing.js` step
   splitting on this multi-column page with call-outs between the text lines (not sure which
   function).
3. **Belle: the facing steps are scrambled into the collar** (checked twice). Booklet page 14–15:
   16 collar, 17 collar, then 18 A (fuse and join facings), B (overlock), C (press 1 cm, stitch at
   0.5 cm). App: step 16 card 1 (collar) ends with **"C - Then press in a 1cm allowance and
   stitch it down at 0.5cm"**, as if for the collar; card 2 of step 16 is facing **B (overlock)**;
   then 17 (collar); then 18 is facing **A**. A first-timer would press 1 cm under on her collar.
   Repro: `pdf=sew-peppermint-belle-shirt&stage=step&at=15&pages=0`, then Step done. Likely
   `js/sewing.js` (column / A-B-C sub-step assignment across the page 14–15 spread).
4. **Belle: step 26 (buttons and buttonholes) is gone as a step** (checked twice). After step 25
   the counter jumps to "Step 27 of 27"; card 1 is the hem and ends "Enjoy & wear! … 26. To mark
   your button positions…", card 2 is the buttonhole how-to as "(continued)" of the hem. Step 25
   also sits under the heading "Attaching the Collar" (it is sleeves). Same file, likely.
5. **Robe: shopping list lacks the grosgrain ribbon** (and every other notion). The booklet's
   "Suggested Notions" (page 1) has ribbon ½" x 6" for the hanging loop (used in "Trim the Robe
   Back" 3), cardstock for the templates, a 90/14 stretch needle, polyester thread…; the app's
   notions are only "Walking foot". The second fabric is named "Luxe Cuddle Hide Natural, Bands:
   Front, Pocket, Sleeve;" and drops "Hood Lining, and Belt" (it is the same fabric, so I'd
   wonder where the belt comes from). Repro: `pdf=sew-shannon-cuddle-robe&stage=fabric`. Likely
   `js/sewing.js` notions heading detection ("Suggested Notions").
6. **Catwalk quilt top drawing is wrong** (checked twice: SVG widths and a headless shot). Every
   sashing cell L (1¼" wide, no size printed in the row list) is drawn as wide as the piece before
   it, so rows come out of different lengths (rows 2, 6, 9, 13 end short) and the picture looks
   nothing like Diagram 1, where all 13 rows are equal (35¼" finished). Some cells have no letter
   (row 1's D, row 2's E). The 14 L strips, the M strip and the top 35¾" x 13" panel are not drawn.
   Cause found: `js/app-sewing-extras.js` about line 985, `return v || last;` gives a cell
   without a size the previous cell's width; it should take the piece's cut size from the
   cutting list (L: 1¼") or a fixed narrow width. Repro: `pdf=sew-agf-catwalk-quilt&stage=quilttop`.
7. **Robe: the "Cuddle Basics" come after the hem.** "Seam allowances are ½"", "increase stitch
   length to 3–4 mm", "reduce presser-foot pressure", "use a walking foot" (page 2, "Read
   Cuddle® Basics before beginning") are 10 "Tips" shown after the last step; the finish counts
   66 steps including two junk cards ("page six page seven [ [ 1 Cut1", "Outer Hood").
8. **Size advice says "the pattern prints no rule for between sizes" when it does.** Belle page
   3: check shoulder and bust and "find the closest match"; Rozelle page 3: "choosing a size
   closest to your hip and waist", with a bust alteration on page 4 (spread or close the
   gathering). The app's pick (D; G) happens to agree, but for Rozelle it adds "cut G and grade
   to F at the bust", which the booklet does not say: it says alter the gathering. Likely
   `js/sewing.js` `sizeRule` / line 6735.
9. **"Less than you: this is cut to stretch" said of a woven bias-cut slip.** Rozelle G against my
   110 cm hip: "Hip -0.1 cm (less than you: this is cut to stretch)". The booklet asks for
   drapey wovens (Tencel, viscose, linen) cut on the bias; nothing stretches. 0.1 cm is also
   just rounding. `js/app-sewing.js` line 3970 adds that sentence whenever any ease is negative.
10. **Group headers count rows, not pieces.** Catwalk: "OTHER · 64 PIECES" over a list the header
   above calls "164 pieces · 64 rows"; robe "MAIN FABRIC · 9 PIECES" (10 regular pieces). Also
   all 64 Catwalk rows sit under "Other" instead of under Fabric A…R.
11. **"No cutting list was found in the instructions" (Belle)** while page 9 prints one in text
   ("Cut 1 Pair: 1 Front, 3 Sleeves, 5 Front Neck Facing; Cut 2 Pairs: 4 Cuffs; Cut Single: 2
   Back, 6, 7, 8"; fusing and binding groups). The page links are offered, so I could find it;
   not sure the reader can be expected to read a layout page.

## Where I hesitated (ranked)

1. **Robe step numbers restart in every section** ("Step 2 of 2 · 44%", "Step 3 of 4"): I lost
   track of where I was in a 66-card make. Belle and Rozelle count through ("Step 16 of 27").
2. **Belle shopping list: 12 fabric-advice lines as notions** ("Linen", "Non-stretchy",
   "Weight of roughly 80-180 GSM"…), each marked "? not sure", and the counter says "0 of 15
   notions ready". Honest, but I'd have to untick 12 rows to see my 3 real notions.
3. **Before I pick a size the Belle fabric sheet shows four "Fabric" rows, two saying "no amount
   printed"**. After picking D it is one clear line. Say "pick your size to see the amount" once.
4. **Belle step text glued together** ("Fronts (1)WRONG SIDES TOGETHER", "andsew", "theunder
   collar") and stray numbers ("… at 0.5cm. 4 11 12 10 9 8", "- 21", "25 24 23 22") and
   "@PeppermintMagazine Modern_Sewing_Co @" on several cards. Readable, but slows me down.
5. **Headings "Section 2/4/5" and Rozelle's every step under "Fusing"**: the heading is the first
   thing I read on a card and it is wrong for 19 of 20 Rozelle steps.
6. **Get ready offers "Print" for the Quick Sew bag**, which is all rectangles; nothing to print.
7. **Belle step 1 card repeats the whole seam-allowance block** ("Seam Allowances: (already
   included): 0.5cm - Collar | 1cm - Everywhere else 7") inside the step text, while the pattern
   seam allowance has no collar exception.
8. **Catwalk quilt top is grey letters on navy cells**: unreadable at arm's length until fabric
   colours are set (the note says so, good).

## What worked well (keep)

- Every chart and fabric number I checked (about 400) was right, including the out-of-order PDF
  text the app re-read from positions, with a page link to check.
- "Buy one of these, not both" and the width logic (exact, safe-narrower, refuses when narrower
  than every printed width).
- Curvy / regular choice on the robe cutting list: one tap, the other rows step aside.
- Fractions: ¼ ½ ¾ ⅝ and "41/2" read right everywhere.
- Nap quotes with page numbers on the robe; "WOF" explained in place.

## Fixed / not sure / still wrong (my view of this build)

| Item | State |
|---|---|
| Belle, Rozelle size charts and fabric tables | right |
| Quick Sew, robe, Catwalk cutting numbers | right |
| Seam-allowance chip vs step text (Rozelle 15, bag 2A/3B, Belle 1) | still wrong |
| Robe truncated steps (sleeves never attached, back neckline) | still wrong |
| Belle facing A/B/C order; step 26 lost | still wrong |
| Robe notions / ribbon; second fabric name cut | still wrong |
| Catwalk quilt-top drawing widths | still wrong |
| "Pattern prints no rule" / "cut to stretch" | still wrong |
| Belle cutting list on page 9 not read | not sure it is in scope |
