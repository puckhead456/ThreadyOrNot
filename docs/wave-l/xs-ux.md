# Wave L: xs-ux (cross-stitch screens)

Status: DONE, round 7 (2026-11-26). Owner of `js/app-xstitch.js`,
`css/xstitch.css`, `js/app-xstitch-extras.js`, `css/xstitch-extras.css`, `test/xstitch-app.test.html`,
`test/xstitch-extras.test.html`, `test/xstitch.gallery.html`. Nothing committed.

## Baseline (2026-11-19, before my first edit)
xstitch-app 243 · xstitch-extras 115 · xstitch 1126 · xstitch-render 62 · xstitch-keyread 91 · crafts 309 ·
workmode 111 · checksheet 64 (all 0 failed).

## What a stitcher sees now that they did not (each asserted: see "Suites")
1. **⋯ menu grouped** on the shell's groups (`work` / `pattern` / `tools` / `share`; the shell adds
   `project` and `help`), each item with a one-line `sub` and an `id`. Floss things together and fabric
   things together under "The pattern" (Floss list, Floss stash and kit list, Other brands and substitutes,
   Fabric & size, Fabric hoop and frame); "Cross-stitch tools" = time and goals, join files. One job, one
   place: the app's own "Printable chart" is not listed when the extras "Print the chart" is (renamed
   from "Print what's left": it prints the whole chart, done squares shaded on request); "Read a key from a
   picture" left the menu and lives in Add your pattern; my own help item was dropped because the shell
   adds "Questions about cross-stitch". "Parking notes" → "Parking threads"; "Export as OXS" → "Save as an
   .oxs chart file". Chart and Floss list carry `top: true` (they are also on the bottom bar).
2. **Add your pattern (one front door)**: the import sheet is titled "Add your pattern", opens with what
   the project has now and the next step ("This project has 6 colours with their counts." / "Next: add
   the chart …"), one drop / paste / choose zone that works out what a file is, then "Or tell it what you
   have": A PDF pattern · A picture of the chart · A picture of the colour key · A chart file (.oxs) · A
   photo to turn into a pattern · Type the colours in by hand, each with a one-line why. The empty project
   screen shows "Add your pattern" (or "Now add the chart" when a key is in) with one primary button.
3. **The potatoes journey either way round**: key first → "Use 6 colours" → the toast says "Now add the
   chart" with an **Add the chart** action (8 s); chart first with no key in hand and none inside the
   picture → the read sheet offers **🔑 Add the colour key from another picture**, which reads the key and
   then reads the chart again against it (the existing `reread` path).
4. **Stitch mode readout** never cuts what matters: the caption is the code alone ("DMC 702"), the details
   are one fact per line ("29 left in block 2,6" / "page 3 · 589 of 1,064"), "island 1/1" is dropped (only
   "island 2/5 · next ≈ 0.4 cm" helps), and both cells have full spoken labels. Looked at in Pixel Wyrm at
   375 × 812 and 320 × 568.
5. **Chart feel**: a flicked pan glides and slows (off under reduced motion; any touch stops it);
   double-tap zooms ×3 where you tapped, double-tap on a zoomed chart fits; on the project screen an up /
   down swipe on the chart strip scrolls the page (`touch-action: pan-y`) and a cancelled pointer is never
   a tap. **Keyboard path** (UX sweep D1): the chart takes focus, arrows move the red square (Shift: 10),
   Enter / Space marks with the current tool, + − zoom, 0 fits; each move is announced ("col 12 · row 40,
   DMC 310 Black, to do"). Stitch mode keeps the shell's pedal keys.
6. **First-use sentences, once each** (craft setting `seenHints`): each chart tool (Tap, Drag, 10×10,
   Whole colour; the line under the chart always says what the current tool does), Stitch mode, and the
   big button with its stitched fabric and loupe.
7. **Celebrations at crochet's depth**: "Your first colour is finished: DMC 321 Red ✓", 25 / 50 / 75 %
   ("Halfway there: 2,131 of 4,261 stitches 🎉"), every stitch on a printed page done, and the whole piece;
   each said once per project (craft setting `milestones[projectId]`), so Undo and re-marking never repeat.
8. **`def.sample()`**: "Sample: Strawberry" 🍓, a 22 × 24 chart drawn in code, 4 DMC colours with key
   counts + a black backstitch outline, the bottom six rows done, one parked thread with a note, a
   five-item checklist (≈ 2 KB of craftData).
9. **FAQ at crochet's depth** (16 entries, `def.faq` with `craft` and `topic`): getting a pattern in,
   picture pages, checked / not checked / count not read, Anchor keys, marking a stitch / run / block /
   colour, Stitch mode, finding your place (keyboard too), parking, colour-blind help, celebrations,
   over 2, skeins, printing, backup. Tour: Stitch mode step added, optional steps marked, the words match
   the new gestures and names.
10. **Watch it grow**: the picture and Play come first; the order note is one quiet line under the
    controls; when the renderer cannot start, the piece is painted flat as it is today with a kind
    sentence instead of "could not start".

11. **Empty project = one thing to do**: the colour bar and the big button (which cannot count anything
    yet) are hidden until there is a key or a chart; the chart card is the empty state with its one
    primary button; the key card says the colours come with the pattern, or "＋ Add a colour".
12. **Extras: the answer first** — Floss stash and kit list opens on "Buy ≈ 10 skeins"; Fabric, hoop and
    frame opens on the stitched size and the cut size (settings below); Watch it grow opens on the picture
    and Play (320 × 568 Pixel Wyrm: both in the first screenful). Words: "MIT licence" (was a bare "MIT"),
    Join says "Add the other parts first … (＋ New, then Add your pattern)".
13. **Stitch mode in landscape and on a desktop**: the shell puts the readout in a left column and reports
    only the right part as free, so a tall chart sat small beside an empty column. When the chart fits
    ≥ 8 % bigger in the full width under the readout, that rectangle is used instead.

## Round 2 (2026-11-24, from the coordinator's list)
R1. **The fix-it-right-there review**: the size is on the read review itself ("Is the size right?",
    the steppers, "compare with the size printed on your pattern"), not inside "Adjust the read". A typed
    size or a dragged crop box is read again through `XSRead.reread` (only the box, the decoded picture
    reused): potatoes, 144 → 140 wide: "Read 140 × 85 … Read again in 0.4 s." (699 ms from the keystroke
    to the new check, headless under load). The reader's own measure is shown under the steppers
    ("The squares in the picture fit about 144 x 85 in this box, not the 140 x 85 typed. …", red), and
    "Use this chart" stays available but not primary until it agrees; typing 144 again → "the size typed
    agrees". Any other change (fabric, mode, key, the grid nudges) still reads in full. Picking between
    candidate colours is the wave K "Which colour are these?" sheet (unchanged).
R2. **Waiting is never silent**: after a PDF import the sheet closes as soon as the key and chart are in
    ("Added 10 colours · 224 × 288 stitches from the grid. Drawing the 22 pages now; you can start
    stitching.") and a band on the project screen says "Drawing the chart pages: 7 of 22 · about 1 min
    left" (the estimate only after two pages: "working out how long" before), with a progress bar whose
    spoken value is the same words, and **Stop** (keeps the pages drawn so far, says how many, passes an
    AbortController `signal` to `renderPage`). The chart is usable meanwhile. Same for a chart read from
    a PDF's page pictures. "Something went wrong reading those pages" is gone ("Those pages could not all
    be drawn. The key and chart that were read are kept; add the PDF again to try the pages.").
R4. **Brands as printed** (xs-core §1): `brandOf` keeps the key's brand (Anchor, AuriFloss, …; an
    unknown printed brand stays `brandPrinted`, never turned into DMC as before); `carryKeyMeta` copies
    `hexFrom`, `alt`, `fromMaterials`, `brandPrinted` onto the palette at every key path (PDF import,
    grid read, picture read, key picture). Key rows, the colour bar and the PDF review say "Anchor 0400",
    "colour not known" (hatched swatch, never a made-up grey), "colour from the pattern's own key",
    "≈ colour of the DMC thread the pattern names for it", "Also: Anchor 9046 · Madeira 0510" (the
    pattern's own columns), "from the materials list: check its symbol and stitch type on the key".
R3. Backstitch, knots / beads and fractionals were already drawn, counted and markable (wave K layers);
    the fractional layer's label "Parts" → "Partial". PDF-read ornaments wait on xs-core §2 (PLANNED).
R6. Shell adoption: `C.undoToast` on whole-colour marks and "Mark page done" (Undo one tap away).
R5. `js/workmode.js` has no full-surface side layout yet (checked 2026-11-24); my safe-rectangle switch
    (13 above) stays until it lands.

R7. Friction closed from round 1's list: the colour bar and key rows no longer cut a code or name with "…"
    (Pixel Wyrm at 320 px: "DMC 702 · Kelly Green" wraps; a word breaks only when it alone is wider than
    the line); under 360 px the key row's three buttons go under the name; "Floss" no longer cut off the
    bottom bar in Pixel Wyrm at 320 px; an all-unknown key (AuriFloss, Anchor) no longer says "Read the
    key cleanly" alone: it says the threads were read and their colours are not known, and what still works;
    the join offer no longer says "only tried on made-up charts".

### Real files through "Add your pattern" (round 2, `test/xstitch-app.test.html?real=1`, headless)
A looking tool: each PDF is chosen in the one zone, the review is read, the reader it offers is tried.
| file | the review said | the reader offered | right? |
|---|---|---|---|
| `xs-pacman.pdf` | key cleanly, 10 colours, 224 × 288 · 16 ct linen over 2 (0.9 s) | grid read 3.0 s: "All 10 colours match the key exactly (64,512 stitches)", Use it primary | yes |
| `xs-pokemon-tl.pdf` | 105 colours (first 60 shown), notes: printed size assumes over two, symbols not readable (5.1 s) | grid read offered | yes (grid result as wave K) |
| `xs-satsuma-stayhome-color.pdf` | "These pages are pictures…" + **🔑 Read the key from a picture of it** | page pictures → **70 × 95**, 15 nearest-DMC colours, "🔑 Read the colour key in this picture" | size off by 2 rows (printed 70 × 97), **not flagged doubtful** (xs-read); the new size box makes typing 97 one step |
| `xs-wocs-robin.pdf` | key cleanly, 17 rows, each with "Also: Anchor 2 · Madeira 2402" (the pattern's own columns); 4 names were chart symbols (said); "The pattern does not print its size in stitches." | page pictures → 51 × 56, 18 colours, 385 stitches, "not checked (no count printed)" per row | key yes; chart size doubtful, unflagged (xs-read) |
| `xs-fqs-celebration-sampler.pdf` | "Read the key: 18 AuriFloss threads … colours are not known …" (hatched swatches; 19 names vs 18 numbers not matched, said) | "Each chart page here seems to hold only part …" → Join → **"Joined 1 page as 1 across × 1 down: 35 × 44"** for a stated 138 × 172 | join **wrong** (engine: xs-core §5 / xs-read `readTiles`, both planned); the review says the size disagrees, demotes Use |
| `xs-anchor-new-home.pdf` | "Read the key: 8 Anchor threads …", 2 "from the materials list" | page pictures → offers a join ("page 2 shows about 9 × 14 of the 72 × 66") | join offer is wrong (the chart is one page of vector symbols; xs-core §3 planned) |
| `xs-fqs-current-mood.pdf` | pictures + key-picture offer | "This chart seems to use 172 different symbols, more than the 60 I can sort out…" + crop advice | honest, nothing read (xs-read: phone-free picture of a symbol chart) |
| `xs-ursa-piggies.oxs` (default suite) | 69 × 73 · 7 colours · 1,105 backstitch · 18 knots · 55 fractionals, notes in plain words | — | yes |

**Re-walked 2026-11-25 (round 3, after the restart; engines as live then):**
| file | what changed since round 2 |
|---|---|
| `xs-pacman.pdf` | same: grid 224 × 288 in 3.0 s, all 10 colours exact |
| `xs-pokemon-tl.pdf` | grid 500 × 500 in 12.9 s, 105 colours |
| `xs-satsuma-stayhome-color.pdf` | 70 × 95 again (printed 70 × 97), still not flagged; "Every square was read clearly" |
| `xs-wocs-robin.pdf` | now **92 × 81, flagged "may be wrong"** with the evidence (about 7 % of the box is a block the grid lines do not cross); the message now points at "Is the size right?" |
| `xs-fqs-celebration-sampler.pdf` | the page tile is now seen as 35 × 44 (was 16 × 16); the join is still "1 page as 1 across × 1 down: 35 × 44" for 138 × 172 (said, Use demoted) |
| `xs-anchor-new-home.pdf` | the join offer still appears; **the join itself never answered in 4 minutes** ("Joining 1 page…"): the line now counts the seconds and says after 30 s that it is taking too long and that Cancel keeps everything (xs-read: `readTiles`) |
| `xs-fqs-current-mood.pdf` | "188 different symbols, more than the 60 **the app** can sort out" (the reader's "I" is now said in the app's voice) |


## Round 3 (2026-11-24 / 25)
- **Colour chip in Stitch mode's header**: the readout cell carries `swatch: '#hex'` (counter-ux §5),
  beside the code that names it (never colour alone; none for a colour the app does not know). Looked at
  in Stardrop Night, Pixel Wyrm and Stardrop Spring at 375 × 812, 812 × 375 and 1280 × 800.
- **The freed area on its side**: the shell now reports the bigger rectangle by area (full width under a
  short readout). For a chart the right one is the one it fits bigger in, so both are measured and the
  larger fit wins: the gallery's tall 60 × 80 chart at 1280 × 800 fits at ≈ 8.1 px a stitch in the
  column on the right (≈ 7.4 under), and at 812 × 375 it is bigger than the shell's under-rectangle gave.
  My earlier one-way switch is replaced by this.
- **One voice**: `importLabel` is "Add your chart", and every string of mine that names the action says it
  the same way (empty state "＋ Add your chart" / "Now add your chart", the key-first toast's button, FAQ,
  tour, the join note). (`crafts.test` asserts the old words "Add your pattern" for cross-stitch:
  shell-ux's assertion to update, `crafts.test.html` "the ⋯ import row uses the craft’s own words".)
- **Celebrations through `ctx.milestone`** (`markMilestone`: first colour, a colour, 25 / 50 / 75 %, a page,
  the whole piece), by hand only on an older shell. Undo toasts already go through `ctx.undoToast`.
- **No "I"**: my own strings ("I couldn’t find a colour key…", "I could not read that place.", "I am not
  sure", "I could not find a chart grid") are in the app's voice, and a reader's message or note that
  says "I" is shown as "the app" (`itVoice`: "…more than the 60 the app can sort out"). The maker's own
  words stay ("I own DMC 310", "I am out of this").
- A long tile join counts the seconds and says after 30 s that it is taking too long (Cancel keeps everything).
- `zone.progress`: my long steps after the file is read are the page drawing (now in the background with
  its own band, words, estimate and Stop, after the sheet has closed) and the picture reads (their own
  sheet's status line with stages); none still runs under the drop zone, so there was nothing to move.

## Round 4 (2026-11-25, after xs-read's §0 cancel / budgets)
Start: xstitch-app 347 / 0, xstitch-extras 121 / 0.
1. **Every reader call is stoppable (release blocker).** `XSRead.read / reread / detect / readTiles`
   and `XSKeyRead.read` all get an `AbortSignal`:
   - the read sheet: one AbortController per run (a newer run aborts the older), a visible
     **Cancel reading** while it reads ("Stopped. Nothing was read and nothing was changed.", or the last
     read kept), closing the sheet aborts; asserted: the signal is passed, Cancel stops it in well under
     a second, closing aborts;
   - the import sheet: the picture look (`detect`) has its own Cancel; the PDF page-picture search and the
     join pass the box's Stop signal to `renderPage`, `detect` and `readTiles` (Stop was a plain flag the
     reader never saw); **closing the import sheet aborts every read it started** (`abortImportCtls`);
   - the key sheet: Cancel reading, closing aborts (asserted).
   `too-slow` is shown as the reader's own message (it says what to try) plus "Nothing was changed. The
   size box and “Crop to the chart” below read only the part you choose, which is quicker." The join
   line shows the reader's words ("Reading page 2 of 5…", "Joining the pages…") and the seconds.
2. **One page is never a join.** The join is offered only when two or more pages read as chart
   (`tilePages ≥ 2`); otherwise the review says the page's grid size against the stated one and offers
   "Read page N as W × H anyway" or **"Read page N as it is, and check the size there"**. A
   `readTiles` answer of `one-page` reads the page it names with `read()` straight away.
3. **The size and the seams say why.** `sizeCheck.detail` under "Is the size right?" (round 2); Use
   loses `.primary` with the reason as its description. A join lists every seam with ✓ / ≠ / ? and how it
   was placed ("placed by the printed overlap band"), and when any seam disagrees a sentence says so:
   "N joins between pages read differently on the two pages where they overlap (≠ below). The size can
   be right and a colour still wrong there: compare the joined chart with those pages before you stitch
   them."
4. **Whole-page keys are not cropped by hand first**: `XSKeyRead.read` finds the key (`keyRegion`); the
   sheet then says "The key was found on the page and read on its own … If it missed rows, drag the
   box" and puts the box where the key was found, so the crop is the correction path. (Asserted: the
   crop is closed on a whole page.)

### Round 4, xs-core's pieces put on screen
- **Symbol charts in "Add your chart"**: the PDF review offers "🔣 Read the chart from its symbols"
  (`readSymbolChart`, magazine charts) or, for a key in another brand with no printed symbols,
  "✏️ Read the chart from its drawn symbols" (`readDrawnSymbolChart`, Anchor / Yarnspirations). Both run
  through the same review as the grid read, with the import sheet's signal, a Stop, the reader's words,
  `cancelled` / `too-slow` as plain messages, and: "N of M squares: symbol and colour agree; K do not (≠)",
  "Joined 2 pages by their printed ruler numbers; 541 overlapping squares, all alike", the pattern's stated
  size against what was read ("the chart's empty ruled margin is left out"), the not-sure squares grouped
  by kind ("25 squares are not clearly one key colour: 18 × a drawn mark the key does not show; …"),
  and their backstitch, knots / beads and fractionals onto the chart layers. Use is demoted when more than
  5 % of squares disagree or a join's size is off. `extractGrid` gets the signal too.
- **The sample** is xs-core's generated 40 × 40 strawberry (`XStitch.sample()`, six DMC colours with
  counts, backstitch, knots) with its bottom rows marked; this file's 22 × 24 one is the fallback.
- **Settings → Cross-stitch**: "Stitched picture on the big button: Automatic / Always simple / Always
  stitched" (`XSRender.setPreference`) and "Test the stitched view on this device" (`benchmark()`: its
  title, text and detail as one status line). `XSRender.warmUp()` once when a project screen first shows.
- **⋯ → The pattern → What was read** (`projectSummary(d).lines`, each with ✓ / ≈ / ?).
- **Floss list**: "≈ Time to stitch each colour" (opt-in, at the stitcher's own pace from `Store.pace`,
  `colourProgress`), and "colour not known" (hatched) instead of "no colour data".
- Wording from the walk: an all-unknown key now says "with their symbols" / "with their counts" only
  when the key has them (the Anchor key has neither; it said both); "If your key prints stitch counts,
  type them into the table" (it told the robin, whose key prints none, to type them).

### Round 4 walk (headless gallery card `walk`, real files at runtime, 375 × 812 and 320 × 568, every PNG read)
| file | step | seen |
|---|---|---|
| Pac-Man | review, grid read | key cleanly (10); grid 224 × 288 in 2.2 s, "All 10 colours match the key exactly", Use it primary |
| robin | review | 17 rows with "Also: Anchor … · Madeira …" |
| robin | page pictures | 51 × 56, "may be wrong … where the stitches end" with the fix pointed at "Is the size right?" |
| robin | symbols | **49 × 56, 436 of 436 squares: symbol and colour agree**, 17 colours, backstitch and knots onto the chart |
| Satsuma | page pictures | 70 × 9x, "There is no colour key to check against; the colours are named by the nearest DMC thread", the key-in-picture offer first |
| teatime clock | symbols | **128 × 128 joined from 2 pages by their rulers, 541 overlapping squares all alike**, 3,946 of 4,514 agree (27 ≠ said), 737 backstitch segments, 38 knots |
| Anchor new home | review | "8 Anchor threads … colours not known", hatched |
| Anchor new home | drawn symbols | 61 × 58 (the stated 72 × 66 now said beside it), 1,901 stitches in 9 colours, 25 not-sure squares grouped |
| FQS sampler | join (test page) | **138 × 172 = the stated size** (2 × 2 pages, placed by the printed overlap bands) in 7.3 s; all 4 seams ≠ (0–2 % of the overlap agrees), said in one sentence and per seam; Use demoted. In the phone-sized gallery frame the headless browser dropped its DevTools connection during this join twice (not reproduced in the test page): worth a real-phone look for memory |

## Round 5 (2026-11-26, from xs-read §6 and xs-core's Anchor readers)
- **Join pages as drawing functions**: `readPdfTiles` hands `XSRead.readTiles` one function per page
  (`renderPage` at its read scale, with the box's Stop signal) instead of drawn canvases, so only one
  page is in memory (xs-read measured the sampler's peak 263 → 132 MB). **The sampler join now survives
  the phone-sized gallery frame** at 375 × 812 and 320 × 568 (it had dropped the headless browser's
  connection twice): "Joined 4 pages as 2 across × 2 down: 138 × 172 squares", the four seams ≠ at
  54 / 24 / 12 / 47 % agreement (said in one sentence and per seam), "Use it anyway…".
- **Satsuma reads 70 × 97 on screen** (the printed size): "Read 70 × 97 squares · 13 colours · 4,721
  stitches", no key to check against said, the key-in-picture offer first.
- **Anchor tea time** 54 × 53 (states 60 × 60, said beside it) and **gardening** 54 × 53 (states 54 × 54)
  through "✏️ Read the chart from its drawn symbols", 0.3–0.5 s.
- **Holiday and Halloween samplers**: the reader's sentence reaches the screen under "Why" ("The key's
  thread numbers are not text in this PDF (drawn as outlines or a picture), so its symbols cannot be
  tied to them"), and a new line says what still works ("Import the key and pages … count each colour
  as you go, and Read the chart from the page pictures …").
- Suites: xstitch-app 360 / 0, xstitch-extras 121 / 0; `?real=1` on Satsuma + the four Anchor charts 5 / 0.

## Round 6 (2026-11-26): the first-time stitcher's findings (docs/wave-l/testers/stitcher.md)
Start: xstitch-app 360 / 0, xstitch-extras 121 / 0. End: xstitch-app **367 / 0**, xstitch-extras 121 / 0,
xstitch 1200 / 0, crafts 417 / 0, workmode 274 / 0; `?real=1` (Pac-Man, robin, sampler) 6 / 0.

Blockers (each asserted against the fixture's printed truth or the app's own Floss list):
1. **Skeins, one source of truth** (`skeinBuy`): the shopping list now says "DMC 310 Black — ≈ 84 skeins
   (≈ 56–125)", the Floss list's "buy 84" (was "125 skeins", the top of the range, no ≈), with what it
   assumes in its first line ("≈, estimated from the chart: 16-count over two, 2 strands") and the total;
   a backstitch / knot row whose thread is already a cross colour is not listed twice. Asserted on
   Pac-Man (real) and on every colour of a synthetic chart. The text sheet is titled ("Shopping list")
   and has Copy and Share.
2. **The pattern's own symbols are kept** (`letterPalette` keeps a printed symbol, fills only rows with
   none and never with a letter the pattern uses; `keepPatternSymbols` takes the key's printed symbol or
   the reader's `keyMarks`). Robin after a symbol read: Blanc Z, 317 J, 349 Q, 351 c, 435 l, 436 n, 437 v,
   727 y, 762 3, 799 f, 911 9, 954 M, 3853 Y, 3854 i (asserted, real file).
3. **Strands by kind** (`strandsOf`): backstitch rows show `bsStrands`, knots the knot strands; the
   import takes the strands the key prints for a technique before the cross default. Robin: Blanc and
   3799 backstitch, 3799 knots all "1 strand" (asserted, real file).
4. **The big button whole and in reach** (layout): Stitch mode rides on the chart strip (bottom right),
   the page-drawing band and the key sit below the button, short screens get a shorter strip and button,
   and sideways the screen is two columns (chart left, colour and button right). Looked at: 375 × 812
   (button fully above the bar), 320 × 568 (whole, above the bar), 812 × 375 (two columns, whole).

Majors:
- #7 the reader that fits the PDF is the primary button (Pac-Man: "Try to read the grid"; robin: "Read the
  chart from its symbols"; picture-page PDFs: the page pictures); "Key and pages only, no chart (count
  each colour yourself)" is the quiet choice and says what it does. The drawn-symbol reader is offered
  only for Anchor-style keys, and the symbol-font reader only when the chart pages carry text (the sampler
  was offered the wrong reader first).
- #6 ✕ / Escape on a review that read something asks once (shell-ux `confirmClose`): "Leave without
  adding the chart? … Stay / Leave"; Leave removes the empty project (asserted); an older shell falls back
  to "Keep it / Delete the empty project".
- #9 key swatches never empty (a glyph that draws nothing falls back to the letter); ◐ high contrast on
  the chart sheet itself.
- #10 / #11 the join keeps its Stop visible; when seams disagree: "This join is probably wrong" (under
  50 % agreement), and "Page N on its own" buttons as the real answer to "Is this the layout?".
- #12 Row by row no longer cuts runs at every tenth column.
- #4 robin's printed size now reaches the review ("The pattern states 79 × 40; the stitches read cover
  49 × 56. Check the size on the chart") since xs-core parses "Max stitch count".
Minors: undo says what came back with Redo (#15); "none of this colour in this block" (#16); Stitch mode's
"10×10 tool: every colour in the block" (#17); "2 part stitches" and "Read from the PDF." (#25); the
toast counts threads, not rows (#20); "The chart page is drawn"; ⋯ "Save and share" back to ≤ 7 items
(Framed picture and Watch it grow under cross-stitch tools, shell-ux).

With xs-core round 3 (same day): the PDF review reads the key both ways and keeps the better
(`readKeyFromPdf` + `betterKey`, with the import signal): **the sampler now has all 19 AuriFloss threads
with their printed names** (Paprika, Salmon, …) and no warning blaming the pattern; the shopping list
takes `colourProgress()[i].skeins.buy` when the engine gives it; a symbol-font read keeps the key's
letters and says once that the font's own shapes cannot be drawn yet; drawn (Anchor) rows draw their
`glyph`; "N colour names could not be read" is dropped when every row has its DMC name anyway (#14).

Not mine / still open: #13 strands / over-two provenance (xs-core); #26 the
key-picture row count (xs-read); #19 the Fabric & size table's over-two and decimals (next); #22 the
sample's "we marked a few"; #24 the "I own" box word; #27 contrast of the STITCHES label (shell).

## Round 7 (2026-11-26, the last): xs-core round 4 on screen
- **Printed vs the app's usual** (`key.from`): the review says "2 strands (the app's usual: the pattern
  does not say)" and "≈ over 2 (worked out from the finished size)" on Pac-Man; robin "backstitch in 1
  strand · knots in 1 strand" as printed. Review rows show each row's strands by kind.
- **What the pattern says it contains** (`key.mentions`): robin "The pattern says it contains:
  fractionals, backstitch, french knots", each line quoted on tap, before any chart is read.
- **The pattern's own quantity** (`qty` / `qtyUnit`): sampler and Anchor new home "1 spool (from the
  pattern)" on every row, never "skein"; a printed number counts as skeins only when its unit is skein
  (it no longer lifts the app's ≈ estimate); the Floss list's estimate says "(the app's estimate)".
- Leftovers: the Fabric & size table says "over two" and rounds to ¼ in with ≈; the sample says once
  why a few stitches are already marked; the "I own" box reads "own" / "✓ own".
- Asserted on the real files (`?real=1`, 13 / 0); reviews looked at at 375 × 812 and 320 × 568.
- Suites: xstitch-app 367 / 0, xstitch-extras 121 / 0, xstitch 1207 / 0, xstitch-render 73 / 0,
  xstitch-keyread 118 / 0, crafts 417 / 0, workmode 277 / 0, checksheet 64 / 0.

### The stitcher's wrong-number rows, as seen on screen after round 7
| Fixture | She saw | Now |
|---|---|---|
| Pac-Man shopping list | DMC 310 — 125 skeins | fixed: "≈ 84 skeins (≈ 56–125)", = the Floss list's buy |
| Pac-Man shopping list | 3843 11; 3856 3; 3072 2 | fixed: the middle of each range, with ≈ |
| Pac-Man review | "2 strands" as a fact | fixed: "2 strands (the app's usual: the pattern does not say)" |
| Robin key | backstitch / knots 2 strands | fixed: 1 strand |
| Robin key | ◇ + § … for Z J Q … | fixed: Z J Q c l n v y 3 f 9 M Y i |
| Robin review | "does not print its size" | fixed: 79 × 40 |
| Robin symbol read | 49 × 56, not compared | not sure: "The pattern states 79 × 40 … the stitches read cover 49 × 56. Check the size" |
| Robin review | nothing about fractionals | fixed: "The pattern says it contains: fractionals, backstitch, french knots" |
| Sampler key | 18 threads, 2000 missing | fixed: 19 with names |
| Sampler review | "19 names and 18 numbers" | fixed: gone |
| Sampler key | "1 skein" each | fixed: "1 spool (from the pattern)" |
| Anchor new home | "Added 15 colours" | fixed: counts threads |
| Potatoes key picture | "3 rows of colour swatches" | still wrong (xs-read's guess) |

## Suites (final run, 2026-11-25, headless)
**Round 4 end, all green:** xstitch-app **360 / 0** (round 4 start 347: + cancel / abort on close for read and key sheets, whole-page key not cropped, symbol-read ornaments, What was read, renderer settings, generated sample) · xstitch-extras 121 / 0 · xstitch 1194 / 0 · xstitch-render 73 / 0 · xstitch-keyread 118 / 0 · crafts 413 / 0 · workmode 267 / 0 · checksheet 64 / 0.

Earlier (round 3):
| page | baseline | now |
|---|---|---|
| xstitch-app | 243 / 0 | **347 / 0** (round 3: swatch chip, `itVoice`, `markMilestone`) |
| xstitch-extras | 115 / 0 | **121 / 0** |
| xstitch | 1126 / 0 | 1163 / 0 |
| xstitch-render | 62 / 0 | 62 / 0 |
| xstitch-keyread | 91 / 0 | 91 / 0 |
| crafts | 309 / 0 | 381 / 1: "the ⋯ import row uses the craft's own words (Add your chart)" still expects the old "Add your pattern" for cross-stitch; shell-ux asked for "Add your chart", so the assertion is theirs to update |
| workmode | 111 / 0 | 213 / 0 |
| checksheet | 64 / 0 | 64 / 0 |

Tap on 224 × 288 (64,512 stitches): median 4.1 ms, worst 5.2 ms headless (group 14).

## Looked at (headless, every PNG read)
Gallery cards: stitchmode Pixel Wyrm 375 × 812 / 320 × 568 / 812 × 375 / 1280 × 800, Stardrop Night
812 × 375 / 1280 × 800; menu Pixel Wyrm + Stardrop Night 375 × 812; empty, import, importkey, sample, hint
Stardrop Night 375 × 812; empty, chart, x-fabric, x-kit Stardrop Spring 320 × 568; all eight extras sheets
in Pixel Wyrm 320 × 568 and Stardrop Spring 375 × 812 (the last audit had only seen them in Night);
x-grow renders (swiftshader WebGL). Round 2: pagejob (Pixel Wyrm, Stardrop Spring 375 × 812), brands (both, plus Pixel Wyrm 320 × 568 before and after the wrap fix), main Pixel Wyrm 320 × 568 (colour bar, bottom bar).

14. **History that reads well** (`def.history(body, project, ctx)`): the total done, the milestones with
    their dates, then the stitching sessions ("Today · 25 min · 340 stitches · DMC 321, 444"). The shell's
    History said "No completed rows yet." on every chart; it needs one line in `openHistorySheet` to call
    the hook (asked below).

15. **High-contrast chart** (Settings → Cross-stitch, `highContrast`): white squares to do, one mid grey
    for done, black / white symbols, the current colour a pale tint as a second cue; the chart reads by
    symbol alone. Asserted on the pixels (group 25); looked at (gallery card `contrast`).

Landscape note (13): measured on the gallery's tall 60 × 80 chart, the right-hand rectangle is still the
better fit at 812 × 375 and 1280 × 800, so those pictures are unchanged; the switch helps wide charts. The
empty column under the readout on a desktop is the shell's side layout (counter-ux).

## Parity with crochet
| crochet shows | cross-stitch now |
|---|---|
| counter: big number, target, progress bar | **has it**: the big button (stitched fabric), "N of M" per colour and the whole piece, one total everywhere, `%` with decimals under 1 % |
| confidence mark on what was read (✓ ≈ ? ≠) | **has it**: the grid / picture check (per colour, ✓ ≈ ≠ "not checked"), doubtful sizes said, "≈" on every estimate |
| import review | **has it**: Add your pattern (one door) → the read sheet / key sheet / PDF review, always the next step |
| part list / part editor | **does not apply**: colours are the parts (Floss list, colour editor); pages are the sections (Chart pages, page done) |
| working mode | **has it**: Stitch mode (chart under the HUD, pedal, Space, landscape layout fixed here) |
| templates | **has it**: `XStitch` registers `template.fromProject` (chart, key, fabric, progress dropped) + built-in templates; Save as template in ⋯ |
| tours | **has it**: 7 steps (Stitch mode added; optional steps marked) |
| FAQ | **has it**: 16 entries under the craft's heading with topics (was 6) |
| celebrations | **has it** (was partial: colour done + all done): first colour, 25 / 50 / 75 %, a page done, all done, each once |
| alerts / reminders at a row | **partial**: parking threads (a reminder at a stitch, a triangle in the thread's colour) and goals with dates (extras); no "remind me at row N" alert, because a chart has no row counter: the craft's version is parking |
| history | **has it now** via `def.history` (needs the shell's one-line hook); before: "No completed rows yet." |
| sessions / pace | **has it**: Stitching time and goals (today, week, streak, pace, ≈ finish after 5 sessions) |
| project summary card / share | **has it**: Share a picture and Framed picture (the stitched piece in a hoop, card with name, %, stitches) |
| notes, checklist, status | **has it** (shell) |
| backup of everything | **has it**: `.thready` carries chart, progress, page pictures, parking, goals (shell + heavy store) |
| sample project | **has it**: `def.sample()` strawberry |
| settings | **has it**: The pattern's own symbols; per-craft units for the calculator |

## The friendliness bar (my screens)
1. First look — **met** on the project screen (empty: one primary "Add your pattern"; with a chart: the big
   button), Add your pattern (what you have → next step → one zone), extras (answer first: kit, fabric, grow).
2. Words — **met** where touched: "Add your pattern", "Parking threads", "Save as an .oxs chart file",
   "MIT licence"; the readout says "29 left in block 2,6". Not re-read: every string of the PDF review.
3. Honesty — **met**: ≈ everywhere it is worked out; "not checked (no count printed)"; Watch it grow says
   a made-up order is made up; the sample is named "Sample:".
4. Touch — **met** for what I added (rows ≥ 56 px, buttons ≥ 44 px); Stitch mode buttons 54 px (46 px under
   340 px wide).
5. Never lose work — **met**: every mark undoable; milestones never repeat after Undo; key-first toast keeps
   the key and offers the next step.
6. Feedback — **met**: taps 4.1 ms median; picture reads show words; drawing a big PDF's pages shows a count,
   a rough time after two pages, Stop, and leaves the chart usable (round 2); a typed size re-reads in 0.4 s.
7. Finding things — **met**: ⋯ grouped (Working 7 incl. the shell's 2, The pattern 5, tools 2, Save and
   share 4–5, This project, Help), each with a one-line sub, no job twice.
8. Reading — **met** for Stitch mode in Pixel Wyrm 320 px (no cut facts); new body text uses
   `--text-scale`; contrast: theme variables only (no colour of mine except floss/fabric).
9. Everyone — **improved**: the chart has a keyboard path with spoken positions; symbols on every colour;
   reduced motion turns off the glide. Not done: a real screen reader run.
10. Consistency — **met**: shell grouped menu, shell sheets, shell import naming asked for.
11. Help where you are — **met**: first-use sentences (tools, Stitch mode, the big button), FAQ from ⋯.
12. Fast — **met**: tap 4.1 / 5.2 ms on 64,512 stitches headless; the glide and keyboard path add nothing
    to a tap.

## Not done yet (ranked by harm to a maker)
1. **Joining a chart split over pages is wrong on the real sampler** (35 × 44 for a stated 138 × 172; the
   review says so and demotes Use). Engine: xs-core §5 / xs-read `readTiles` (both planned).
2. **A picture read whose size is off by a little is not always flagged** (Satsuma 70 × 95 for 70 × 97; robin is flagged since 2026-11-25:
   92 × 81, "may be wrong"). The size box on the review makes the fix one step, and `sizeCheck` judges a typed
   size, but on Satsuma nothing tells the stitcher to look. xs-read.
3. The Anchor new-home chart (vector symbols, one page) is offered a page join, and the join never answers (4 min); the app now says it is taking too long, but `readTiles` cannot be cancelled (xs-read, xs-core §3 / §5).
4. A real screen reader, a real thumb (glide, double-tap zoom, the strip's pan-y) and a real phone GPU.
5. Stitch mode header has no colour chip (`swatch` asked of counter-ux); the landscape side column is the
   shell's layout (counter-ux is adding a full-surface option; adopt when it lands).
6. No "remind me at" alert: parking is the craft's version.

## For the owner of `js/xstitch-read.js` (xs-read), as of 2026-11-25
- **`readTiles` on `xs-anchor-new-home.pdf` did not answer in 4 minutes** ("Joining 1 page…"); on the FQS
  sampler it joins 1 page as 1 × 1 = 35 × 44 for a stated 138 × 172. The app now counts the seconds and
  says after 30 s that it is taking too long, but there is no way to cancel `readTiles` itself: a
  `signal` (or `XSRead.cancel(token)`) on it would let Cancel stop it.
- Satsuma stay-home colour, page pictures: **70 × 95** (printed 70 × 97), not doubtful. Robin is now
  flagged (92 × 81, "may be wrong", with the reason): thank you.
- The no-key status "The key gives no stitch counts to check them against." is shown when there is no key
  at all (Satsuma, first read): "No colour key to check against yet" would be true.
- Messages that say "I" ("more than the 60 I can sort out") are shown by the app as "the app" (`itVoice`
  in `js/app-xstitch.js`); changing them at the source would be cleaner.

## For the owner of `js/xstitch.js` (xs-core)
- §1 landed well in the app: AuriFloss and Anchor keys read as themselves; "Also: Anchor 2 · Madeira 2402"
  on every WOCS robin row. The tile detection on the Anchor new-home PDF ("page 2 shows about 8 × 14 of
  the 72 × 66") still offers a join where the chart is one page (§3, §5 planned).

## For shell-ux (`js/app.js`)
- Done on your side (thank you): `importLabelFor` uses `def.copy.importLabel`; `openHistorySheet` calls
  `def.history`. Mine returns nothing (= drew) and draws milestones and sessions.
- `importLabel` is now "Add your chart" as you asked; `test/crafts.test.html`'s assertion "the ⋯ import
  row uses the craft's own words when it gives them" still expects "Add your pattern" for cross-stitch.

## For the owner of `js/workmode.js` (counter-ux)
- Adopted (thank you): `swatch` on the first readout cell; the side layout's bigger rectangle. The app
  measures both rectangles and uses the one the chart fits bigger in (a tall chart is bigger in the
  right-hand column at 812 × 375 and 1280 × 800 than in the full width under the readout).
