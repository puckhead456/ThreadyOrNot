# API: xs-read, wave L (`window.XSRead` 2.1.0, `window.XSKeyRead`, `window.XSPhoto`)

Status: steps 1–3 BUILT (size, joins, correction loop, cancel / time budgets). Kept exact as each
step lands. Everything in `docs/wave-k/api/xs-read.md` and `docs/wave-k/api/xs-keyread.md` still
holds; this file lists only what wave L adds or changes. Fields may be added, never renamed.
Feature-detect each one (`typeof XSRead.reread === 'function'`).

## 0. Every long call can be stopped, and none runs for ever (read, detect, reread, readTiles)

| option | meaning |
|---|---|
| `signal` | an `AbortSignal`. Aborting it terminates the worker job (measured: stops within 50 ms) and the promise resolves `{ ok: false, reason: 'cancelled', message: 'Stopped.' }`. An already-aborted signal resolves at once. |
| `budgetMs` | the call's own time budget. Defaults: `detect` 30 s, `read` / `reread` 60 s, each page of a `readTiles` 45 s, the whole `readTiles` 40 s a page (at most 180 s). Over it, the work is stopped and the promise resolves `{ ok: false, reason: 'too-slow', message }`, e.g. "Reading this picture took longer than 60 seconds and was stopped. Crop to just the chart (or one page of it), or type its size, and try again." / "Joining the pages took longer than 160 seconds and was stopped (it got to page 3 of 4). Read one page at a time, or a picture of the whole design." |

`readTiles` progress: `onProgress({ phase: 'tiles', pct, text })`, `text` in words ("Reading page 2 of 5…", "Joining the pages…").

`XSRead.cancel(token)` still works as before. **Rule for xs-ux:** pass the import sheet's
`AbortController.signal` to every call (the Cancel button aborts it), and show `message` as is for
`too-slow`.

### `readTiles` never joins one page
- Fewer than two pictures: `{ ok: false, reason: 'one-page', message: 'There is only one page, so there is nothing to join. Read that page on its own.' }` at once.
- Only one page reads as chart (the others left out as cover / key / photo): `{ ok: false, reason: 'one-page', page: <index>, message: 'Only page 3 reads as a chart (the other pages do not), so there is nothing to join. Read page 3 on its own.', tiles: [...] }`.
  Rule for xs-ux: on `one-page`, read that page with `read()` instead.

## 1. Size: the reader picks its own working scale, and finds the design inside the grid

No call changes. What a caller sees:

- **Render width no longer matters** (from about 1,600 px wide up). A picture whose squares
  measure over 30 px (colour pictures) is read at about 22 px a square (area-averaged in the
  worker); every box, lattice and region in the result is still in the caller's source pixels.
  `stats.workScale` (read and detect) is the scale used (1 = as given). `workScale: false` turns it
  off; a number (0–1) forces it (reread passes the earlier one). Black-and-white pictures keep
  their own scale. Squares under ~14 px are not enlarged (a small render stays flagged `doubtful`
  when its evidence objects). xs-ux: 2,000 px wide is a good default.
- **The grid says where it ends** (`opts.grow: false` turns it off). With grid lines on both axes
  and no `size` / `crop` / `lattice` given, the box is grown or shrunk one square at a time until
  each edge square is crossed by the grid like the middle ones, or is a row / column of coloured
  squares (a caption, a ruler band or a margin row is dropped; a grid the first box cut short is
  followed out). Before that, one axis read at twice the other's square size, or with faint lines
  half way between the lines found (every other line bold), is read at the smaller square size.
- **Coloured symbols on white paper** (the Fat Quarter Shop look) are read by the colour of the
  symbol's ink, not the paper: `style: 'symbols-colour'` (new style value).
- **The design inside the grid** (`opts.design: false` turns it off; `readTiles` pages always have
  it off), checked after the squares are read, then the squares are read again inside it:
  - a coloured **frame** drawn on grid lines near the edges with no stitches outside it, or
  - **the stitches** when blank grid runs on at least two squares past them on every side (a
    magazine page gridded edge to edge; Tiny Modernist's grid that runs past the design). A piece
    of "stitches" the grid is not drawn over (a key panel printed over the grid) is not chart.
  The result then carries `designArea: { how: 'frame' | 'stitches', cut: { l, t, r, b } }`
  (squares left out on each side; negative = taken in from outside the first box) and a
  `sizeEvidence` entry `{ kind: 'region', ok: true, detail }` saying what was left out.
  **A size from the stitches alone is `sizeVerdict: 'doubtful'`** unless the thick every-10 lines
  confirm it, with `{ kind: 'region', ok: false, detail: 'This size is where the stitches end;
  nothing else on the page confirms it. If the pattern prints its size in stitches, type it.' }`.
  `detect` applies the same rule (charts up to 40,000 squares), so detect and read agree.
- Messages never speak as "I": "No grid of squares was found in this picture. Crop to just the
  chart, or type the chart size." / "This chart seems to use 172 different symbols, more than the
  60 the app can tell apart. Crop to just the chart, or use a sharper or bigger picture."
- With no key at all, `check.summary` says "Read N stitches. There is no colour key to check them
  against; the colours are named by the nearest DMC thread." ("The key gives no stitch counts…"
  only when a key was given without counts.)

## 2. Charts across pages (`readTiles`)

- Each page's box is found by the rules above (no design trim), with the other pages' square
  size when one page read at a multiple of it (`pitch` hint, see below).
- **A printed overlap band** (grey-shaded columns / rows at a page's joining edge, "OVERLAP")
  places the page: `seams[i].how: 'printed'` (`'from-printed'` for a seam on the same boundary),
  `overlap` = the band's width in squares; the repeated squares only check it (`cells`, `agree`).
  Read result field (per page): `overlapBands: { l, t, r, b } | null` (squares shaded on each side).
- **A declared size** settles the one boundary on an axis that has no evidence (`how: 'size'` /
  `'from-size'`), its agreement still measured.
- `seams[i].ok`: `true` when the overlap's squares agree (≥ 97 % for found overlaps, ≥ 90 % for
  printed / size ones with 20+ squares compared), `false` under 60 % (then a warning "N joins
  between pages read differently on the two pages where they overlap: check the joined chart
  against the pages" and `sizeVerdict: 'doubtful'`), `null` when it cannot be checked.
- New read option `pitch` (source px): the square size known from elsewhere; the lattice is
  found with that pitch. readTiles uses it for a page read at a multiple of the others'.
- Ruler numbers: not used (the sampler prints none; its overlap bands are the evidence).

## 3. Correction loop: `XSRead.reread(prev, change, onProgress) -> Promise<Result>`

For "drag the box / type the size" on the read sheet. `prev` is a result `read` or `detect`
returned (it remembers its picture, not enumerable); `change`:

| field | meaning |
|---|---|
| `crop` | `{x,y,w,h}` source px: the box the stitcher dragged. `null` = no box (read the whole picture again) |
| `size` | `{w,h}` typed. With no `crop` in `change`, the box read before (`prev.crop`) is used. `null` = drop the size |
| `key`, `fabric`, `mode`, `maxColors`, `signal`, `budgetMs` | replace the earlier ones (a signal is never carried over) |

The decoded picture and the working scale are reused (only the box is read). Same `Result` as
`read`, so the Check sheet is rebuilt from it as before. Plus:

```js
sizeCheck: null | {                 // only when a size was typed (read or reread)
  typed:    { w, h },
  measured: { w, h },               // what the squares in this box measure, by the picture's own period
  agrees:   boolean,                // within one square each way
  detail:   'The squares in the picture fit 70 x 97: the size typed agrees.'
          | 'The squares in the picture fit about 72 x 97 in this box, not the 70 x 97 typed. Check the size, or drag the box to the edges of the chart.'
}
```
Rule for xs-ux: show `sizeCheck.detail` under the size steppers; `agrees: false` keeps "Use this
chart" available but not primary (honest, never blocking). `read(source, { crop, size })` also
returns `sizeCheck`. Measured: a 1,200 x 960 px box re-read in 210–240 ms (synthetic, headless).

## 4. Not yet landed (feature-detect; this file will say when)
Symbol matching under 13 px (`opts.symbols` used), phone-photo straightening (`rectified`),
XSKeyRead letter codes (B5200, E-numbers) and whole pages without a crop, photo stash palette.

## 5. `XSKeyRead.read`: keys in other brands (BUILT)
When the key's brand word or the header over its number column names another brand (Anchor,
AuriFloss, Aurifil, Madeira, Cosmo), the rows are **read as that brand** instead of left blank:

- `entry.brand` = that brand (`'Anchor'`), `entry.code` = the number **exactly as printed**
  (`'0403'` keeps its zero), non-null only when every digit is its font's clear best match and no
  other row reads the same number (`read.evidence: ['brand Anchor', 'template']`, `read.confidence`
  0.6–0.97). Otherwise `read.status` is `'partial'` (`read.text` with `?`, `read.candidates`) or
  `'blank'`, with `read.why` ("the Anchor number on this row could not be read clearly: type it",
  "two rows read as the same Anchor number: check them").
- `entry.hex` = the key's own printed swatch colour, `entry.hexFrom = 'pattern-key'` (or `null`
  when the row has no swatch: show "colour not known"). DMC rows now carry `hexFrom: 'dmc-table'`.
- Counts are not read on a non-DMC key (`read.countStatus: 'not-read'`, `countWhy` "not read: only
  the codes of a Anchor key are read").
- `stats.warnings` gains "This key lists Anchor threads. Their numbers are read as printed; the
  colours come from the key's own swatches (the app has no Anchor colour list)."
- `XSKeyRead.read` result `brand` stays `'DMC'` (the table used); look at `entries[i].brand`.
Synthetic proof: Anchor / AuriFloss brand words, an ANCHOR column header, Anchor numbers with
leading zeros: 8 of 8 codes exact each, no wrong code.

## 6. Round 2 (2026-11-25)
- **`readTiles` pages may be functions** `() => canvas | Blob | Promise<canvas | Blob>`. Each is
  called only when its page's turn comes, and a canvas it returns is released (width = height = 0)
  right after that page is read (and drawn again by calling the function if the page must be read
  a second time). Only one page is in memory at a time. Measured on the FQS sampler, 5 pages drawn
  2,000 x 2,588: JS heap peak during the join **286 MB (wave K) → 263 MB (eager canvases, round 2)
  → 132 MB (pages as functions)**, and the caller's own canvases 99 MB → 0. A 2D canvas source is
  read with no second canvas copy; join pages are not kept in the re-read cache.
- `seams[i].compared`: `'colour'` (the classes must match) or `'stitched-or-empty'` (a printed
  grey band: inks print darker under it and different threads become one colour, so only "is
  there a stitch" is compared; `ok` needs ≥ 85 %).
- Pages with squares over 30 px are checked for faint lines half way between the ones found
  (`halfLines`; `true` forces it from 12 px, `false` turns it off).
- When a box shows no grid lines but the segmenter's chart region does, the region is read
  instead (a key panel or text taken into the box spoiled the profile).

Paste-ready for xs-ux (`readPdfTiles` in `js/app-xstitch.js`): instead of drawing every page
first, hand the reader one drawing function per page:
```js
var pages = list.map(function (c) {
  return function () {
    var pitch = c.det.lattice ? Math.min(c.det.lattice.pitchX, c.det.lattice.pitchY) : 0;
    var s1 = Math.max(pdfReadScale(c.base, pitch, c.s0), c.s0);
    return handle.renderPage(c.n, { scale: s1, signal: stop });
  };
});
window.XSRead.readTiles(pages, { key: entries, size: declared, signal: stop.signal }, onProg)
```

## 7. Round 3
`reason: 'looks-like-a-key'` message is now "This looks like a colour key (colour swatches with text beside them), not a chart. Add it as the key, and read the chart from a picture of the chart itself." (no row count: the old count was a guess). Show the key reader's `entries.length` if a number is wanted.
