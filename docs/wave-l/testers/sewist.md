# Wave L fresh-eyes tester: the sewist (garments, new to quilting)

Persona: sews her own clothes, just started quilting, phone propped sideways by the machine.
Never seen the app. Driven in one Browser-pane tab at 375 x 812 on a private store
(`stitchkeeper-wavel-tester-sew`), pictures headless.

Severity: blocker (could not go on / misled), major (hesitated / went the wrong way),
minor (rough edge), delight (keep this). "F#" = friendliness-bar point.

Environment note: the Browser pane was hidden for the whole session, so the tab did not
paint (requestAnimationFrame never fired) unless a screenshot was taken. Saving the step pages
after Import stalled at "page 7 (2 of 9)" until I took screenshots; that is the harness, not
the app, so I did not count import speed against the app.

Observed 25 Nov 2026, before and after a dev-server restart; other workers were editing the
sewing files, so a later build may already differ. Items 20, 23, 28 and 51 are worth a
re-look on the current build before they are fixed.

**Counts:** 2 blockers (23, 51), 14 major (11, 18, 20, 27, 28, 35, 36, 40, 52, 55, 60, 73,
74, 76), 31 minor, 30 delights. Item 17 was checked and is not a bug.

## Friction list (in journey order)

### 1. First open, cold

1. **Welcome card** (delight, F1). "Welcome! ... What do you make?" with four big tiles, then
   picking Sewing turns into "+ Start a sewing project" and "Try a sample first". I knew in two
   seconds what to tap. Keep.
2. **Welcome: no word for quilts** (minor, F1/F2). I quilt too; the tile says only "Sewing". I
   guessed quilts live there. Suggestion: tile subtitle "clothes, bags, quilts".
3. **Sample tote opens with the tour offer drawn under the Step done button** (minor, F1/F6).
   For a moment "Want a quick look round?" sat half-transparent behind the purple Step done
   card, and the "A sample to play with. Delete it whenever you like." toast covered the
   "0 of 8 pieces cut" row. It settled, but the first frame looked broken. Suggestion: show the
   tour offer after the toast, above everything, and keep toasts clear of list rows.
4. **The sample teaches** (delight, F1/F11). 7-step tour, big "STEP DONE / TAP WHEN YOU HAVE
   DONE IT", chips for "page 2", "Seam allowance 1 cm", a "Fuse" timer, Get ready chips
   (Fabric / Print / Cut / Mark). From the sample alone I understood the idea: one step at a
   time, tick, move on.
5. **"back a step" on step 1** (minor, F2). The link "↺ back a step" shows on the very first
   step, where there is nothing to go back to. Suggestion: hide or disable it on step 1.
6. **Step done button moves with the text length** (minor, F4). Step 1 put Step done at about
   y 400, step 2 (longer text) pushed it to about y 520. At the machine I tap by feel.
   Suggestion: pin it (or Sewing mode only, see later).
7. **Awake toggle is silent about itself** (minor, F6/F11). I tapped "Awake" by mistake (it
   sits right under the thumb, next to Steps). It lit up; nothing said what it does until I
   left and a toast said "Screen can sleep again". Suggestion: first tap says "Screen stays on
   while this project is open" once.

### 2. A garment from my PDF (Gathered Sundress)

8. **New project sheet: the Garment template is pre-picked, and dropping a PDF made the
   project from it** (minor, F2/F3). "OR START FROM A TEMPLATE" shows Garment highlighted, each
   template labelled "Main" (what is "Main"?). The project appeared first as "sew-sundress" (the
   file name) with "0 of 6 pieces cut / 0 of 4 notions ready" from the template, before the
   import replaced them. It was cleaned up after Import (good), but if I had cancelled I would
   have had a project of made-up pieces. Suggestion: no template picked by default; drop the
   word "Main"; name the draft project "Reading your pattern…".
9. **Wording on the drop sheet** (minor, F2). "The project is made from this sheet, then the
   sewing importer reads the file" (app talk), and "Drop the PDF, a picture or paste the text
   below" while the file picker accepts only PDF and the paste box is hidden behind "Paste
   instead". Suggestion: "Add the instruction booklet PDF. We read it on your phone and show
   you what we found before saving anything."
10. **Reading progress** (delight, F6). "Reading page 2 of 9" with a bar and Cancel, then
    "Keeping the step pages first: page 6 (1 of 9)". Exactly what I want.
11. **Import review numbers do not agree** (major, F2/F3). The review says "Steps 11 found (8
    printed steps on 11 cards · + 4 optional extras, not counted)", the check says "All 8
    numbered steps were read", the step list says "0 of 8 steps done · 4 optional extras", and
    the toast after import said "Found the drawing for 7 steps of 15". 8, 11, 15: which is it?
    Booklet truth: 8 numbered steps, plus a "Pattern Variations" box (4 ideas). Suggestion: one
    number everywhere, "8 steps (2 long ones split over two cards)", and the drawing toast
    "Found the drawing for 7 of the 8 steps".
12. **Jargon in the review** (minor, F2). "Read 9 pages · 8 columns untangled · 15,057
    characters". I don't know what an untangled column is, nor care about characters.
    Suggestion: "Read all 9 pages."
13. **Cutting list honesty** (delight, F3). The check says the booklet "has no cutting list:
    the pieces and their counts are on the pattern sheets. Add the sheets to read them." True to
    the booklet (the cutting page is layout pictures). But the review's own warning says the
    opposite next step: "No cutting list found — add the pieces yourself." (minor, F2: pick
    one; the sheet advice is the better one).
14. **Pattern name and kind** (delight). "“Gathered Sundress” reads as a garment." and the
    project renamed itself "Gathered Sundress". Sizes 36–44, seam allowance "1 cm (3/8") + 1
    exception" (booklet: 1 cm except neckline, armhole and pocket edge 6 mm): right.
15. **Notions list has the fusing twice and lining as a notion** (minor, F3). Notions read:
    "1x 40cm (15 3/4") Invisible zip", "1 x Hook and eye", "Matching linings", "Lightweight
    Fusing", "LIGHTWEIGHT FUSING 0.10m / 4" (all sizes)". Lining and fusing are already in
    Fabric. Shopping from this I would buy fusing twice. Suggestion: merge notions that are
    also fabric lines; keep zip and hook and eye; sentence-case the shouty lines.
16. **Fabric names** (minor, F2). Fabric rows are "Fabric", "Fabric", "LIGHTWEIGHT FUSING",
    "LINING". The booklet calls the first two "MAIN" at 150 cm and 115 cm. Amounts are right
    (150 cm: 1.9 m all sizes; 115 cm: 2.3 m for 36–40, 2.4 m for 42–44). Suggestion: "Main
    fabric, 150 cm wide" / "Main fabric, 115 cm wide (or)".
17. **Step 6 carries the gathering and the skirt join** (checked: the app is right). Card
    "6 · 1/2 Side Seams" goes on into gathering and joining the skirt to the bodice. I
    suspected a mix-up, opened page 7 in the app and found the booklet itself prints those
    paragraphs under its "6. Side Seams" heading. The app follows the booklet faithfully, and
    the step 6 drawing (skirt with pockets) is the one printed under that heading. Not a bug;
    noted so nobody "fixes" it.
18. **Get ready has no Cut stage for my garment** (major, F10). The sample tote's Get ready
    chips are Fabric / Print / Cut / Mark; the sundress's are Size / Fabric / Print / Mark.
    Cutting out is the biggest part of getting ready. Because there is no cutting list yet the
    Cut stage vanished instead of saying "Add the pattern sheet to list the pieces".
    Suggestion: always show Cut, with that sentence as its empty state.
19. **Size suggestion** (delight, F3/F2). After my three measurements: "Size 42, with 44 at
    the hip", with a reason per line ("Hip 104 cm sits between 42 (102 cm) and 44 (106 cm):
    44, between sizes, so the larger, as the pattern says."), "Between sizes: cut 42 and grade
    to 44 at the hip. This is a suggestion; the pattern pieces decide.", and both of the
    booklet's own sentences quoted with "page 3". This is exactly the booklet's advice applied
    honestly, and better than I would have done. Keep. (Small thought: on a fully gathered
    skirt the hip hardly matters; a line "your pattern's skirt is gathered, the hip has lots
    of room" would be a bonus, not a must.)
20. **Measurement fields lose my typing** (major, F5/F4). Typing bust, then tapping Waist:
    the sheet redraws (the suggestion block appears and "YOUR SIZE" jumps above the fields), my
    tap lands on the old position and the keyboard closes; my "79" went nowhere. Same again
    from Waist to Hip: the tap focused nothing. I had to tap each field twice. Suggestion:
    don't re-render the form while a measurement field is focused; update the suggestion in
    place below the fields, and keep the field order fixed.
21. **Placeholder "96" in every measurement field** (minor, F2/F3). Bust, waist and hip all
    show "96" as grey placeholder; at a glance it looks filled in, and a 96 cm waist example
    is odd. Suggestion: empty fields, or "e.g. 92" per measurement from the middle size.
22. **Size chart check** (delight, F3). "The size chart reads cleanly: 5 sizes, every row grows
    with the size." and the chart itself shown with a "Body / Finished" switch. Matches the
    booklet's cm chart exactly (the booklet's own inch chart is jumbled in the PDF, and the app
    sensibly used the cm one: "The pattern prints cm.").
23. **What to buy lists both widths as if I need both** (blocker: I was misled, F3/F2). Before
    I typed my fabric width, "What to buy" read "Fabric 1.9 m / 2 1/4 yd size 42." then
    "Fabric 2.4 m / 3 yd size 42." with no width on either line, and the shopping list
    showed both under FABRIC. I would have bought 4.3 m. Booklet truth: 150 cm wide 1.9 m, OR
    115 cm wide 2.4 m for size 42. After typing 150 it became right and explained itself
    ("The app picks the widest width the pattern prints that is not wider than yours, and never
    guesses between widths") (delight). Suggestion: until a width is known, show one block
    "Main fabric, size 42: 1.9 m if 150 cm wide, or 2.4 m if 115 cm wide", and put the same
    "or" in the shopping list.
24. **Shopping list** (delight, F1). One list with fabric, notions with "Already have"
    tick boxes, "Thread to match", "Copy the list", and a switch for "All my sewing
    projects". I could shop from it once fixed as above. Fabric lines cannot be ticked
    (minor): let me tick "bought" on fabric too.
25. **Pattern sheet: pieces read well** (delight, F3). Added the 30-page sheet PDF: "10 pieces
    read, tiles 5 × 6", the tape-up map 1A–5F matches the sheet's own "1 a … 5 f" labels, and
    every piece has its count right ("1 pair main + 1 pair lining", "1 on the fold main + 1 on
    the fold lining", waistbands with fusing). Cutting board totals 24 = 14 main + 8 lining +
    2 fusing: matches the sheet.
26. **Piece numbers lost on four pieces** (minor, F3). The sheet numbers every piece 1–10;
    the app shows "8 · Pocket Facing", "2 · Side Front Bodice" but plain "Back Bodice" (sheet:
    4), "Front Bodice" (1), "Front Skirt" (7), "Back Waistband" (6), and the cutting board
    drops all numbers. The list is in sheet-page order, not piece order. When I hunt for
    pieces on 30 taped pages, the number is what I look for. Suggestion: show the number on
    every piece (and on the cutting board), sort by number.
27. **Print and tape: no printing advice** (major, F1/F3). Get ready promised "Add the
    pattern-sheet PDF for its test square and tiles", but the sheet screen says nothing about
    a test square, printing at 100% / "Actual size", or that all 30 pages are needed. The
    sheet's text has no test square the app could read; it should say so. Suggestion: a
    first line "Print all 30 pages at 100% (Actual size, no fit to page). No test square
    could be read: measure one tile edge or a known piece before cutting."
28. **"Use these pieces as the cutting list" doubles the list on a second tap** (major,
    F5/F4). The button stays live after the toast "Cutting list made from the sheet"; a second
    tap took the list from 18 to 36 pieces. Undo (bottom bar) did put it back, with the vague
    toast "Undone · Changed Gathered Sundress" (minor, F2: say what was undone). Suggestion:
    after use, the button becomes "✓ In your cutting list" (or replace, never append).
29. **Cut appears in Get ready only after the sheet** (see 18). Once pieces existed the chips
    became Size / Fabric / Print / Cut / Mark; good, but nothing told me beforehand that the
    sheet would add Cut.
30. **Interfacing note is garbled** (minor, F2). Under "Lightweight Fusing · fusible":
    "Fusible: iron it on, glue side to the wrong side of the fabric. Product the only
    interfacing on the materials list." The second sentence is broken. Suggestion: "This is
    the only interfacing on the materials list."
31. **Cutting board** (delight, F4/F6). "By fabric / By piece", per-fabric headers, a big
    "0 of 2 cut" button per piece with a "−" to take one back, "1 of 24 pieces cut" at the top.
    Exactly how I cut: all the main fabric first, then lining, then fusing.

### 3. Sewing an afternoon (normal screen, then Sewing mode sideways at 812 x 375)

32. **Step card with its own drawing** (delight, F3). Step 1 shows the bodice drawing from page
    6 beside the text, chips "page 6", "Seam allowance 1 cm (3/8") +1", "Press". I checked
    page 6 and page 7: the drawings on steps 1, 2 and 6 are the ones the booklet prints for
    those steps.
33. **A caption became a section title** (minor, F2/F3). Step 2's heading line reads "Bodice
    Shell Bodice Lining" (in the step list as a section "BODICE SHELL BODICE LINING", and in
    the undo toast "Undone · finished a step of Bodice Shell Bodice Lining"). In the booklet
    that is the caption under the last drawing of step 1. Suggestion: don't take two short
    words under a drawing as a section heading.
34. **Long steps are cut short on the card** (minor, F8). Step 1 shows about four lines then
    "Show the whole step ▾" on top of the text. At the machine I want the whole step; there is
    room below. Suggestion: show the full step when it fits on the screen; "Split this card"
    is a nice option to keep.
35. **Sewing mode sideways: the step text is small and boxed** (major, F8). At 812 x 375 the
    step sits in a 320 px wide box, 18 px text, four lines visible with its own scroll bar
    inside another scrolling column, while the middle third of the screen is empty purple and
    the drawing sits on the right. From a metre away I can read "1 / 8" (huge) but not the
    instruction. Suggestion: in landscape give the text the left half at 24 px or more, the
    drawing the right half, and drop the "NEXT Step 2 · ..." preview to one line.
36. **Sewing mode sideways hides the seam allowance** (major, F3/F8). The chip "Seam
    allowance 6 mm (1/4") · this step" exists (lovely: it changes per step, 6 mm on step 2 as
    the booklet says for necklines and armholes) but in landscape it sits below the clipped
    scroll box, so it is not visible without scrolling the text column. The one number I
    need at the machine is off screen. Suggestion: put the seam allowance next to the big step
    number, always visible.
37. **Sewing mode controls** (delight, F4/F5). Big "NEXT" (Step done, next step) and "BACK"
    bottom right in thumb reach, Undo bottom left, "Buttons on the left" option for
    left-handers, "Keep awake" offered. Back went to step 1; Undo after a double tap took me
    back one step and offered "Redo". Note on this step saved with "Note saved · Undo" and
    shows under the step text.
38. **The keyboard tip disappears before I can use it** (minor, F11). "Tip: a page-turner
    pedal or the ← → keys move between steps; Space marks a step done. Keep the screen
    awake?" covered the step text and the next-step preview, then vanished in a few seconds
    while I was reading it, taking its "Keep awake" button with it. Also, → did mark the
    steps done (steps 2 to 6 all became done), which the tip does not say. Suggestion: keep
    the tip until tapped, away from the step text; say "→ marks the step done and moves on".
39. **Photo is hidden in the note sheet sideways** (minor, F1). "📷 Add a photo of your make"
    is under the note box, below the fold of the landscape sheet. The Options menu itself has
    no photo entry. Adding the photo worked.
40. **Page viewer opens as a tiny strip in landscape** (major, F8). "The page for this step"
    in Sewing mode at 812 x 375 showed page 7 as a 20 px thumbnail; after turning the phone
    upright it stayed a tiny thumbnail in the corner until I tapped "Fit". Then page 7 was
    clear and useful. Suggestion: fit the page on open and on every rotate; in landscape,
    use the full height.
41. **Options menu stays open after the page viewer closes** (minor). Closing page 7 with
    "Done" left the Options menu open over the step text.
42. **Coming back tomorrow** (delight + minor, F5). Reloading put me straight back in Sewing
    mode on step 2 with my note showing. But nothing said so: no "Welcome back, step 2 of 8,
    last sewn yesterday". (minor, F5: "the app says when it saved"). The screen-reader line
    did say "Half-way there: 4 of 8 steps done": a small celebration I would like to see too.
43. **Back does not show that the step is already done** (minor, F3). After "BACK" to step
    1 nothing on the card says "done ✓"; I wondered whether Back had un-done it (it had not).
44. **"+1" next to the seam allowance** (minor, F2). The step chip reads "Seam allowance 1 cm
    (3/8") +1". I guessed "+1 exception" only because the import review said so. Suggestion:
    "Seam allowance 1 cm (6 mm at neck, armhole, pocket edge)".
45. **Home card shouts** (minor, F2). The project card reads "GATHERED SUNDRESS # 1301 · step 6
    of 8 · 1 of 24 cut". Suggestion: sentence case the pattern line.

### 4. Quilts (Harmony, FreeSpirit; Moda Charm Monday headless)

46. **The quilt review checks the maths for me** (delight, F3). "1 thing did not add up":
    "Fabric E · 2 × 3 1/2" x WOF strip: 2 strips × 11 a strip at 40" usable = 22; the
    pattern needs 24. It works only if your fabric gives 42" usable". True to the booklet
    ((2) strips subcut (24) 3 1/2" squares = 12 a strip). Binding and backing checks shown
    with the working. This is the thing I would have discovered with the last strip.
47. **"Use it anyway?" after I already read the check** (minor, F5). Import asked again "1
    thing did not add up. You can still use it and fix it afterwards." with "Go back and
    check / Use it anyway". Fine once, but I had just read the check. Suggestion: skip the
    question when the check was opened.
48. **Review words** (minor, F2). "Cutting list 30 found (other 30)" ("other"?), "Read 17
    pages" for an 18-page booklet (the last page is probably the back cover: say so),
    "Block counters 18 found (Unit 2a)".
49. **Notions: none found** (minor, F3). The booklet's "Additional Recommendations": thread,
    72" x 72" batting, template plastic, spray starch, marking tool. None came in, and the
    review just said "none found" without saying the booklet has a list it could not read.
50. **Fabric names exactly as the booklet** (delight, F2). "Fabric A — Blue Magic Panel
    (PWCG001.PANEL)" … "Fabric P — Designer Essential Solid Navy (CSFSESS.NAVY)", and both
    backing options "(option 1)" / "(option 2)". "Read the swatches from the booklet" filled
    every fabric with the real print swatch: on the cutting board this is how I'd recognise
    Fabric J vs K. (minor: a grey colour box still sits beside each real swatch.)
51. **Wrong cut sizes and counts on the cutting board** (blocker: misled, F3). Checked against
    the booklet's cutting pages:
    - Fabric M: booklet "(2) 6 3/4" x WOF; subcut (8) 6 3/4" squares, (8) 3 1/2" squares".
      Board: "each4" square, 0 of 4 cut" under the 6 3/4" strip. The 6 3/4" squares are gone
      and replaced by a garbled 4-count line. Step 4 then asks for "8 Fabric M 6 3/4"
      squares" I would not have cut.
    - Template pieces cut "(4) each": booklet "(4) each D1 and D2" (8 pieces), "(4) each
      I1 … I6" (24), "(4) each J1 … J5" (20), N "Cut 4 each" of N1–N4 (16). Board: one line
      each, "0 of 4 cut". So "0 of 183 pieces cut" is far short.
    - Fabric I's templates are listed as "cut from the strip above" (the 5 1/4" strip);
      the booklet cuts them with the templates, oriented as in its diagram.
    Suggestion: when a count is "each" over a list, multiply and show one row per template
    (I1 ×4, I2 ×4 …); when a size reads oddly ("each4"") mark the row "? check page 7"
    rather than inventing a size; a row that fails to parse should be honest (F3).
52. **Get ready for a quilt has no Print step** (major, F10). Harmony's "Preparation" step 1
    is "Print all the template patterns (pages 13-17) at 100%" and make plastic templates.
    The quilt's Get ready shows only "Fabric, Cut", although the ⋯ menu says Get ready is
    "Size, fabric, print, cut and mark". Suggestion: when the booklet has template pages,
    add "Print the templates (pages 13–17) at 100% and check the 1" square".
53. **Making units with the big button** (delight, F1/F4). Step 3 shows "UNITS 2a 0/4 2b
    0/4", a big purple "UNIT 2A 2 / 4 · tap for each one you make · 7 5/8" x 6 1/4"
    unfinished" with the unit's own picture cut from the figure, "−1" to take one back and
    "✓ Step done". This is the best part of the quilt side.
54. **Step text carries figure labels** (minor, F2). Step 1 ends "Fig. 1 Fig. 1"; step 3
    ends "Fig. 3 Unit 2a Unit 2b Make 4 Make 4". Labels from the drawing leak into the
    words.
55. **Quilt top is a grey line drawing** (major, F1/F8). "0 of 72 units made", "0 of 17
    blocks made", then a grey and navy outline of the layout with no fabric colours even
    after the swatches were read, and the block list "B2a / B3 ×4 / B1 / B2b…" out of
    order. I could not see my quilt in it. Suggestion: fill the layout with the swatches /
    colours, light up blocks as they are made, list blocks in quilt order (Block 1, 2a–2d,
    3).
56. **Binding question answered with the working** (delight, F3). Quilt calculators:
    "Length: ≈ 268" · 7 strips across 40" usable · ≈ 1/2 yd" with "(64 1/2" + 64 1/2") × 2 +
    10" for the joins and corners". The booklet asks 5/8 yd of Fabric P (marked "* binding")
    and 7 strips: the strip count agrees. Small wish: name Fabric P and say "the pattern
    allows 5/8 yd" so I know which to trust.
57. **Cancelling the page saving is honest** (delight, F5/F6). "Imported 22 steps and 30
    pieces. Kept 1 page (219 kB), then stopped as you asked."
58. **Status says "frogged"** (minor, F2/F10). The ⋯ menu's Status reads "Active, paused,
    finished or frogged". Frogging is a knitting/crochet word; for sewing, "set aside" or
    "unpicked".
59. **The ⋯ menu is grouped** (delight, F7). WORKING / THE PATTERN / SEWING TOOLS / THIS
    PROJECT / SAVE AND SHARE / HELP, one line of explanation each. I found the calculators,
    swatches and quilt top without help.
60. **Moda "Charm Monday": no steps found** (major, F3). Headless, real booklet through the
    app's own drop zone. Review: "Steps none found", "Cutting list 4 found (main fabric 3 ·
    contrast 1)". The booklet has three plainly numbered steps ("1 To make Block A…", "2 To
    make Block B…", "3 Two rows work together…"), and also "Binding: cut 8-2 1/2" x WOF",
    which I did not see on the board. On the cutting board the charm squares all sit under
    "Main fabric 0 of 560 cut": a charm quilt has no main fabric; the booklet's own groups
    are "Light squares" and "Dark charm squares". The review at least offered "+ Make steps
    from paragraphs". Suggestion: accept "1 To make…" (number, space, capital) as a step.
61. **Wrong file, honestly told** (delight, F3/F2). Giving a pattern-sheet PDF (Peppermint
    apron A0, Tiana's Colette A0) as the instructions: "This file is the pattern sheets (the
    pieces you print and tape), not the instructions. Import keeps it as this project's
    pattern sheet … Then add the instruction booklet with ⋯ → Add your pattern; the sheet
    stays." Exactly the way forward I needed.

### 5. A bag (Mabel) and hard cases

62. **Mabel reads cleanly** (delight). "Everything checked out.", "“Mabel Vintage Handbag”
    reads as a bag.", "13 found (6 printed steps on 13 cards)", cutting "17 found (main
    fabric 4 · lining 3 · interfacing 10)", Get ready Fabric / Print / Cut / Mark, seam
    allowance 1/2" (1.3 cm).
63. **Mabel step 1 starts with a key's labels** (minor, F2). Card 1 reads "PREPPING Exterior
    Lining Wrong Side Print the pattern…": "Exterior / Lining / Wrong Side" is the swatch key
    printed beside the heading. Also "Print the pattern" is both step 1 and a Get ready
    stage (minor, F10).
64. **Pages without text are named** (delight, F3). The sundress sheet: "Pages 2, 5, 10, 15,
    17–18, 21–22, 25–26, 29–30 had no readable text (they are probably images)". Settings
    also offers "Read scanned pages: Optional: read patterns that are pictures". I did not
    get to a fully picture-only sewing booklet (see "Could not test").

### 6. Housekeeping

65. **Help where I am** (delight, F11). ⋯ → "Questions about sewing": three short tours and 16
    plain questions ("Can I take the notions list to the shop?", "Does it work with the phone
    on its side, or on a tablet?") plus "Make a sewing sample". The word "importer" appears
    in one question (minor, F2).
66. **Fitting log** (delight + minor). "Note each change as you fit: where, how much, which
    piece and why. Next time you sew this pattern they are still here." Saved as "hip, graded
    out · +2 cm · Front and Back Skirt", with a toast "Change noted". Minor: the date shows
    as "2026-11-25" (write "25 Nov"); the fields' screen-reader names are their placeholders
    ("e.g. 3"), not their labels (F9).
67. **Save as template** (minor, F2/F9/F10). Worked ("Saved “Gathered Sundress template”").
    But the name field's screen-reader name is "Sheep" (the first emoji), the default emoji
    is a ball of yarn 🧶 for a sewing template, and hidden crochet fields ride along ("Part 1
    name = Main", which is why the New project templates all say "Main", see 8).
68. **Back up everything downloads at once** (minor, F5/F6). ⋯ → "Back up everything" saved
    a file straight away with the toast "Backup downloaded · 63 page images"; no sheet, no
    file name, no "where did it go". (Tester's note: this put one backup file in the Browser
    pane's download folder; I had not meant to download anything.) Settings → "Backup and
    restore" is excellent: what a backup is in one paragraph, "Last backed up today ·
    nothing changed since", "Restoring shows you what will change first, project by project
    … Undo restore puts everything back", ten dated safety copies with project names, and
    space per project (delight, F5/F7).
69. **Settings lists some crafts, not sewing** (minor, F10). Settings → CRAFTS shows
    Knitting and Cross-stitch only; nothing for Sewing (or crochet). Where would I set my
    usual seam allowance or cm/inches for sewing?
70. **Coming back four hours later** (delight + minor, F5). After the dev server restart the
    app opened on the home list ("Gathered Sundress ACTIVE … step 6 of 8 · 1 of 24 cut · 4h
    ago"); tapping it put me on step 6, card 1 of 2, exactly where I stopped. Still no
    "you were here" line (see 42).
71. **Finishing the dress** (delight + minor, F5/F11). The last Step done said "Hemmed. Every
    step is done 🎉 — marked finished" and offered "📷 Add a photo of your make". Undo put it
    back to active and the last step ("Undone · Finished a step of Skirt": the hem is not in
    the skirt section, see 33). Minor: after finishing, the card shows "Optional extra 1 of 4"
    (the booklet's Pattern Variations box) as if there were more to sew. Minor: it marked the
    project finished with 1 of 24 pieces cut and nothing ticked in Get ready; one gentle
    line ("You never ticked off cutting: all cut?") would be kind, not blocking.
72. **Restore shows what changes first** (delight, F5). Giving the app a backup made a minute
    earlier: "Projects: 1 older in the file · 2 already here", "Gathered Sundress · This
    phone's copy is newer: restoring it goes back to 25 Nov · 17 page images" with "Skip /
    Replace / Keep both". Minor: "goes back to 25 Nov" when both copies are from today:
    give the time ("goes back to 07:37, 4 hours ago").

### 7. Sizes and themes (headless pictures, gallery cards)

73. **My size's number is a small chip, every size stays in the big text** (major, F3/F8). The
    step "Turn up the hem by 50 (52, 54, 56, 58) cm" stays as printed, with a chip "SIZE 42
    …up the hem by 56 cm" (the "…" cuts the start). In Sewing mode sideways that chip is
    half-hidden behind the "NEXT" preview (812 x 375); on a tablet it is the fourth grey bar
    under the text. From a metre away I read "50", which is the smallest size's number.
    Suggestion: in the step text itself, show my size's number large and the others dimmed
    (or hidden behind "all sizes"), as knitting/crochet do.
74. **Small phone (320 x 568): Step done is under the bottom bar** (major, F4). The big
    button starts at y 434 and runs to 584, below the 568 screen and behind Undo / Steps /
    Awake / Cut / Note. Only its top shows. Suggestion: on short screens shrink the button
    or the step card so the whole button is above the bar.
75. **Tablet landscape (1024 x 768) Sewing mode is half empty** (minor, F8). The text column
    is 450 px wide on the left, the right half is empty purple (no drawing on this step), and
    "TAP HERE WHEN THE STEP IS DONE" floats above the next-step preview with nothing that
    looks like a button. Suggestion: let the text use the width when there is no drawing;
    frame the tap area.
76. **Sideways unit counting has no visible target** (major, F1/F4). Sewing mode at 812 x 375
    on a quilt unit step: "STEP 2/4" and "UNIT 1A 1/4" big, "−1" and undo bottom left,
    BACK / NEXT bottom right, but nothing says where to tap to count one unit (portrait says
    "tap for each one you make"; here that line is gone). Suggestion: keep the line, and
    frame the counting area.
77. **Tablet portrait (768 x 1024)** (delight). Clean: a centred column, big Step done,
    chips readable.
78. **Pixel Wyrm** (delight, F8). The size suggestion wraps fully in the wide pixel font; no
    clipping on the step card or the size sheet.
79. **Light theme (Pelican Town Spring)** (delight, F8). Cutting board readable, the strip
    check box ("✓ Adds up. 2 strips × 16 a strip at 40" usable = 32; the pattern needs
    12.") clear on cream. The synthetic quilt top there shows lettered cells and explains
    itself ("Set fabric colours to see it in your fabrics"): better than what Harmony's real
    layout gave me (55).

## What was genuinely good

- The welcome, the sample and the 7-step tour: I understood "one step at a time" before I
  had a pattern (1, 4).
- Reading progress in words, Cancel that says what it kept (10, 57).
- The size suggestion: it applies the booklet's own rule, quotes it with the page, explains
  each measurement, and says "cut 42 and grade to 44 at the hip" (19, 22).
- Pattern sheet: 10 pieces with the right counts, a tape-up map matching the sheet's labels,
  a cutting board grouped by fabric that totals correctly for the garment (25, 31).
- The step's own drawing, and a seam allowance that changes per step (6 mm for necklines)
  (32, 36).
- Sewing mode's big Next / Back, undo with Redo, left-handed option, notes and photos (37).
- Quilt: fabric names and real swatches exactly as the booklet, strip maths that warns
  "needs 42" usable", the unit counter with the unit's picture, a binding calculator that
  shows its working (46, 50, 53, 56).
- Honesty about the wrong file and unread pages, with a way forward (61, 64, 13).
- Finishing with a 🎉 and an undo; restore that shows what changes first; backup and
  safety copies explained in plain words (71, 72, 68).
- Help reachable from the ⋯ menu with real questions a sewist asks (65).

## Ten most valuable fixes, ranked

1. **Quilt cutting rows must not invent or shrink** (51): multiply "(4) each A, B, C" into one
   row per template, never show a garbled size ("each4""); flag a row it could not read.
2. **"What to buy" must say "or" between bolt widths** until my width is known (23).
3. **My size's number in the step text**, big, others dimmed, and visible in Sewing mode
   sideways (73).
4. **Sewing mode sideways: bigger step text, seam allowance always on screen, page viewer
   that fits** (35, 36, 40).
5. **Measurement fields must not redraw under my finger** (20).
6. **"Use these pieces as the cutting list" once only** (replace, not append) (28).
7. **Get ready always has Cut and, when there are template pages or a sheet, Print with
   "print at 100%" advice** (18, 27, 52).
8. **One step count everywhere** in the review, the check, the list and the toasts (11).
9. **Step done fully visible on a 320 x 568 phone; a visible count target sideways** (74, 76).
10. **Quilt top in my fabrics, blocks in quilt order** (55); and recognise "1 To make…" steps
    (Moda, 60).

## Verdict, in her voice

I'd sew the sundress from this. It picked my size better than I would have, and it says why,
quoting the booklet. It knew the neckline is 6 mm, showed me the right drawing for each step
and kept my place overnight. I'd still check two things against the paper: the fabric I buy
(it nearly had me buying both widths) and, for quilts, every cutting row, because Harmony's
board had sizes and counts that were wrong. At the machine with the phone on its side the
words are too small and the seam allowance hides, so I'd use it upright for now. Would I tell
my quilting group? Yes, about the strip maths and the unit counter, but I'd tell them to
check the cutting list against the booklet until that is fixed. **Would I trust it with a
real project? A garment, yes, with the booklet beside me; a quilt, not yet for cutting.**

## Could not test, and why

- The Browser pane was hidden, so the tab did not paint without screenshots; saving page
  pictures crawled, and I cancelled it on Harmony (only 1 of 17 pages kept). Import and
  page-saving speed were not judged.
- Moda, Mabel and the A0 sheets were looked at headless (review, board, step pictures) only,
  not driven by hand.
- A fully picture-only sewing booklet: none found among the sewing fixtures; only
  picture pages inside the sundress sheet were seen.
- 200% text size and a screen reader end to end: not done (checked only a few names).
- The real "Back up now" file was downloaded once by mistake (one file in the pane's
  download folder); restore was tested with a backup made in the page, and cancelled
  before importing.
- Clean-up done: the tester's three projects, their 63 BlobStore `p:<id>:` page entries and
  the saved template were deleted; the tab is closed.
