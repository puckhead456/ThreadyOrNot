# Wave L - knit-engine report

Owner: `js/knits.js`, the knitting paths of `js/patterns.js`, the knitting regions of `js/store.js`,
`js/knit-chart.js`, `test/knits*.html`, `test/knit-counter.test.html`, `test/knit-chart*.html`.
API: `docs/wave-l/api/knit-engine.md` (sections 1-17; 17 is what is not done).

## Suites (2026-11-26)
| suite | start of wave | now |
|---|---|---|
| knits.test | 475 / 0 | 519 / 0 |
| knits.fixtures | 605 / 0, 11 known | 605 / 0, 11 known |
| knits.journey | 82 / 0 | 158 / 0 (incl. "App path" groups through the sheet's own sections) |
| knit-counter.test | 405 / 0 | 413 / 0 |
| patterns.test / patterns.fixtures / crochet.journey | 1112 / 905 / - | 1132 / 907 / 52 (crochet-engine's; unchanged by me) |
| knit-ui.test / crafts / store-safety | 130 / 309 / 472 | 229 / 0, 417 / 0, 591 / 0 |

## Ledger per fixture (wrong before → now; "not sure" = the pattern's sentence shown)
| fixture | wrong before (tester / audits) | now |
|---|---|---|
| Flying Trapeze 8" | 20 leg rounds skipped (W1); flap "≈ 68" (W11); two flap parts (W12) | one flap part with the linen / traditional choice;  rounds 45-64 = chart rounds 5-24, flap at 65 on 34; toddler 5": flap at 45 on 30 |
| Patons Northern hat + mittens | Chart III never counted (W3), then "of 45"; mitten "16 sts" (W10) | Chart III one length 42, colours per cell, 120 sts each round; mitten 48;  rounds 3-44 = Chart III rows 1-42; chart not read → open stretch naming it |
| Red Heart season cardigan | Right Front row 1 = shoulder bind-off (W2; still on screen in round 4: the sheet dropped `unread`); mirror "same" on lines that flip (W9) | Right Front is its text in order (proseWhy); mirror flips RS/WS rows, keeps "beginning of shoulder shaping", "at beg of next row" bind-off = mirror yourself |
| Patons boyfriend L | Front start 93 (W4); rib "85 at the end" (W5); "≈ 80 rows" (W6); needle change under row 2 (W15); 4/5XL line under the raglan (#12); panels gone in Front (continued) (#8) | box st row k of 4 in the stretch; panels carried (C 5/6 · B 3/4 · A 17/22 at row 1); Front 85; rib endCount 88; ≈ 58 to go; needle change is the rib's thenNote; other-size lines in otherSizeNotes. Neck second side counted (round 1) |
| Bernat raglan M | needle changes after their round (W15); L-only decrease under the M rib (#12) | lead notes of the rib rounds; L-only line in otherSizeNotes; every count right (tester) |
| Cascade saddle cardigan | "57 sts at the end" | 67; prose pieces one per heading; Right Front = Left Front reversed |
| Cascade colour yoke | chart names from fragments; rows unlinked | Lower Body chart rows 1-16 linked. Not done: round 1 count, "K 1 rnd, dec" round |
| Red Heart toe-up socks | "48 rounds"; "RS?" Foot; "of socks" title | stitch target; rounds; no title |
| Japanese lace shawl | "RS?" | purl-row parity (inferred). Not done: border rows, project order |
| Stranded Boot / Time Traveler | blank leg counts; leg not counted | counts from the chart (one unread cell inferred); 60 Leg rounds on the size's chart |
| Henley (lace book) | - | Hem offered as text (mostly sentences): honest |

## Round 6 (2026-11-26)
- W12 now survives the REAL New project sheet for the sock book (new `test/knits.sheet.html` drives
  the sheet itself: 12 assertions over the sock book, a single PDF, Red Heart, Bernat).
- W17 Neckband round 1 printed; W16 lace border bar withheld (incomplete); W8 per-row counts are in
  the data (38, 46, 54); the check sheet's display is shell-ux's (paste-ready in API §16e).

## Left, ranked by harm
1. Ending a stretch on the wrong side is not caught (W14).
2. Lace border rows inside a stretch (#9); marker bar across parts (#24: honest blank on Bernat Part 2).
3. Colour yoke round 1 count and its "K 1 rnd, dec" round.
4. Knitting 3D still rebuilt per tap (data's `openEnd` ask, not shown safe).
