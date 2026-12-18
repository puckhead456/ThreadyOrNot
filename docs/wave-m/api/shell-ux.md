# Wave M API: shell-ux

All LIVE (asserted in `test/crafts.test.html` group 14; `?real=1` for the fixture walks).

## `ctx.openLengthSheet(projectId)` (for counter-3d)
"Which length?" for a crochet garment with `Store.lengthChoice(id)`: the pattern's lengths and
"Decide later"; one tap calls `Store.setProjectLength` (one undo step) and shows an Undo toast.
The counter's crochet "no count · ?" with `Store.countBlankWhy(prt).kind === 'length'` can open it.
The ⋯ menu has the entry (id `garment-length`, group `pattern`), right after the row-rules entry.

## `--edge` (css/themes.css, every theme)
Where a card or a control ends: the theme's border tone, >= 2:1 on bg, surface and surface-2
(`--border` stays the decorative hairline, 1.1-1.7:1). app.css applies it to the shared cards and
outline-only controls. Craft stylesheets: use `border-color: var(--edge, var(--border))` on a card or
control whose outline is its only edge; keep `--border` for dividers and table rules.

## Import sheet (`importPicker`)
- `picker.length()` / `pdf.length()`: the index picked under "Which length?" or null.
- A book of designs (`sec.design.name` on two or more sections, no size groups): tabs per design,
  the open one imported, its own sizes and checklist; sections handed on with `sec.design = { name }`
  and no `group`; with two or more designs each part is named `Store.sectionLabel(sec)`.
- A section named "Swatch" / "Gauge swatch" starts unticked.
- A drop-zone preview fn may return `{ said, parts: [names] }`: the parts are listed under "Stop
  reading" in a fixed-height box that only grows at its bottom while reading.
