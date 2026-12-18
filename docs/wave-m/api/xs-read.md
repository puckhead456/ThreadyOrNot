# API: xs-read, wave M (`window.XSRead` 2.1.0 + wave M, `window.XSKeyRead`)

Everything in `docs/wave-l/api/xs-read.md` still holds. Fields are added, never renamed.
Every item below is **LIVE** (in `js/xstitch-read.js` / `js/xstitch-keyread.js` now, with
assertions in `test/xstitch-read.test.html` / `test/xstitch-keyread.test.html`).
Feature-detect: `typeof XSRead.motifs === 'function'`.

## 1. LIVE: `XSRead.motifs(cells, w, h, opts)`: separate designs on one page

```
XSRead.motifs(cells, w, h, opts?) -> {
  count: number,                                   // 0 when nothing is stitched
  motifs: [{ x, y, w, h, squares }],               // in squares of the chart; x, y = top-left; reading order
  union: { x, y, w, h } | null,                    // box round every design (null when count 0)
  text: string                                     // '' for 0 or 1 design
}
opts = { gap?: number (default 4), back?: [{ x1, y1, x2, y2 }], minSquares?: number }
```
- `cells`: one value per square, row by row from the top; empty = negative, `null` or `undefined`
  (Int16Array, Int32Array or plain array). Bad input (`cells` shorter than `w * h`, `w` or `h` ≤ 0)
  returns `{ count: 0, motifs: [], union: null, text: '' }`; never throws.
- Picture read: `XSRead.motifs(r.cells, r.size.w, r.size.h)`.
  Symbol / drawn read (`XStitch.readSymbolChart`, `readDrawnSymbolChart`):
  `XSRead.motifs(s.cells, s.w, s.h, { back: s.back })` (`back` in chart squares, as `chart.back`).
- Rules: squares within `gap` empty squares of each other are one design; designs whose boxes
  overlap are one design; a backstitch line from one design to another ties them; a speck (under
  `minSquares`, default 2 % of the biggest design and at least 6 squares) joins the nearest design
  within twice the gap.
- Reading order: top to bottom by bands of designs, then left to right.
- `text` (sentence case, numbers with ×): 2–6 designs: "This chart has 2 separate designs: 23 × 29 and
  18 × 19 squares." More than 6: "This chart has 9 separate designs (the biggest 61 × 31 squares)."
- Pure, synchronous, main thread: 400 × 400 squares in about 20 ms.
- Measured: robin picture read (1,600 px) → **23 × 29 and 18 × 19** (the vector page's own count, ledger
  row); robin symbol read → 21 × 29 and 18 × 19 until xs-core's patch lands, then 23 × 29 and 18 × 19;
  new baby symbol read → 14 × 20 and 42 × 34; alphabet page 1 → 9 designs.

**For xs-ux (the robin's review):** when `m.count >= 2`, show `m.text`; when the pattern also prints a
size (`sizeCheck` / `join.sizeOk === false`) that matches none of `m.motifs`, add: "The pattern prints
“<the printed sentence>”, which is not the size of any design on this page; the chart was read square
by square." Do not resize anything to the printed size.

## 2. LIVE: `XSRead.read` refuses black-and-white symbols under 13 px a square
- New failure: `{ ok: false, reason: 'symbols-too-small', message }`, message e.g. "The symbols in this
  chart are about 9 pixels across, too small to tell apart for sure: many squares would come out as the
  wrong symbol. Use a bigger or sharper picture of the chart, with each square at least 13 pixels
  across (for a PDF, draw the page larger; for a photo, take it closer)."
- New option `smallSymbols: true`: read anyway (measured 85–91 % of squares right at 9.5–12.5 px).
  Show it only as "Read it anyway (check every symbol against the paper)", and then demote
  "Use this chart".
- Only black-and-white symbol reads (`style: 'symbols-bw'`); colour reads are unchanged.

## 3. LIVE: `XSRead.read` behaviour changes, no call changes
- Squares that each carry a symbol (`style: 'blocks-symbols'`) are read from the band round the
  symbol from **8 px** a square (was 9 px): confetti through JPEG 98.88 % → **99.97 %**.
- The grid may grow up to twice the first box (was at most 40 squares) while the grid goes on:
  Pokémon br page 4 with nothing given **51 × 84** (was 51 × 58).
- A key table printed over the grid is left out of the design area. A small swatch piece is dropped
  only when it lines up with 4 or more dropped swatches of 4 or more colours and has text beside it.
  `stats.debug.design.keySwatches` counts the pieces dropped this way. Robin at 2,000 px: **51 × 56**,
  `motifs` gives 23 × 29 and 18 × 19 (was 92 × 81 with 4 "designs").

## 4. LIVE: `XSKeyRead.read` letter codes
- **B5200** read as the DMC code when the B is clearly a B (never 85200); otherwise the row is blank.
- **E-numbers** (Light Effects, not in the app's DMC list): entry `code: null`, `read.status: 'partial'`,
  `read.text: 'E3852'`, `read.prefix: 'E'`, `read.why: 'a Light Effects thread (E3852): its colour is
  not in the app's DMC list'`. Never a colour guess. xs-ux: show `read.text` as the code and "colour not
  known", as for other brands' unknown colours.
- Measured (synthetic 7-row keys): B5200 exact in Verdana 13 and Calibri 12 (JPEG), blank in Arial 14;
  E3852 kept as printed in all three; no wrong code anywhere. Not read: Arial 12 with letter codes
  (its code column is lost, as before wave M).
