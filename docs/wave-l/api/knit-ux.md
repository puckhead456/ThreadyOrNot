# API: knit-ux (wave L): `window.AppKnitting`, the knitting chips, the sample

Owner: knit-ux. Files: `js/app-knitting.js`, `css/knitting.css`, `test/knit-ui.test.html`,
`test/knit-ui.shots.html`. Report: `docs/wave-l/knit-ux.md`. Wave K contract
(`docs/wave-k/api/knit-ui.md`) still holds; this file lists what changed or is new.

## 1. For shell-ux (`js/app.js`)

### The sample (`def.sample`, shell-ux §4)
The knitting registration now has `sample()`. A counter craft's sample carries **parts**, not
`craftData`:

```js
def.sample() → {
  name: 'Sample: Little rib hat', emoji: '🧢', craft: 'knitting', countMode: 'rounds', groupSize: 0,
  gauge: { sts: 22, rows: 30, over: 10, unit: 'cm', needle: '4 mm' },     // → Store.setGauge
  parts: [{ name: 'Brim and body', makeCount: 1, patternText, workMode: 'rounds' },
          { name: 'Crown', makeCount: 1, patternText, workMode: 'rounds' }],
  checklist: ['Weave in ends', 'Block the hat', 'Make a pom-pom (optional)']
}
AppKnitting.makeSample() → Project   // builds exactly that through the Store (createProject with
                                     // 'knit-blank', updatePart / addPart, setGauge, checklist),
                                     // first part active. Use it if the shell's builder does not
                                     // take parts; mark the result as a sample yourself.
```
What it shows: a "work until it measures 5 cm" rib stretch and a 15 cm body stretch with ≈
estimates and "I'm at the length", the "past the end → Go to Crown" note, crown markers, a
resolved decrease repeat ("repeat 2 of 6 · rnd 1 of 2"), stitch totals.

### Import sheet: lines not read (ask, paste-ready)
knit-engine puts `unread` / `notRead` on each section (`docs/wave-l/api/knit-engine.md` §1). The
import's section list should say so before Save, e.g. in the section row's sub line:

```js
// wave L (knit-ux): say plainly what the reader could not number
if (sec.unread) sub.push('written as sentences: kept as text, no rows');
else if (sec.notRead && sec.notRead.length) sub.push(sec.notRead.length + ' line' + (sec.notRead.length === 1 ? '' : 's') + ' not turned into rows');
```
On the counter knit-ux shows the rest (below).

### FAQ and tour text for knitting
`def.faq` is now 10 entries (see §3). The tour (`Tour.register`, id `knitting`, `craft: 'knitting'`) has 10 steps;
two optional steps (`optional: true`: the stretch card, the chart chip) are skipped
when their target is absent.

## 2. For counter-ux (`js/app.js` counter, `css/app.css`)

**Chip order and ranks (agreed with counter-ux §2).** `css/knitting.css` sets the visual order of
`.knit-extra` children with CSS `order`:

| order | what | classes | counter-ux rank |
|---|---|---|---|
| 0 | before this row | `.knit-lead` ("First: slip centre 21 sts onto a holder"), `.knit-refblock` ("Before row 1, work as given for Back:"), `.knit-unread` | 1 (cards always show) |
| 1 | the stretch card | `.knit-stretch` | 1 |
| 2 | shaping now | `.knit-shaping` | 3 |
| 3 | worked-out help for this row | `.knit-calc` (evenly suggestion, mirror warning, `.knit-past-end`) | cards |
| 4 | chart / panels, this row's colours | `.knit-chart-chip`, `.knit-panels-chip`, `.knit-colours`, `.knit-chart-strip` | 2 / 5 |
| 5 | length, the other piece | `.knit-until-chip`, `.knit-mate-chip` (yours) | 6 / 4 |
| 6 | reference, on demand | `.knit-terms-chip`, `.knit-note-chip`, `.knit-yarn-chip`, `.knit-pickup-chip`, `.knit-mirror-chip`, `.knit-notread-chip` — all carry `data-rank="7"` | 7 (fold) |

Chips in `.knit-extra` are 44 px tall and wrap (no ellipsis), with an 8 px gap.

**Stretch wording.** The pattern tag on a stretch row reads **"Rnd 29 · 28th of this stretch"** (round 4, after the knitter tester read "In this stretch: rnd 6" as round 6; before that it read "In this stretch: row 28", and earlier still
"Stretch · row 28", which read as a third number beside "29 rows done"). The card's title says
what is left ("≈ 87 rnds to go", "Until you have 61 sts", "Until it is as long as Back", "25 rnds
to go (planned)"); `AppKnitting.ui.stretchText(si, word)` returns `{ tag, head, title, sub, say,
countEnd }` (`head` = "Stretch · rnd 2 of ≈ 89", for the HUD / readers).

## 3. `window.AppKnitting` additions

```js
AppKnitting.sample() / makeSample()                 // §1
AppKnitting.notReadAll(project) → { total, parts: [{ part, lines, unread }] }
AppKnitting.openNotReadSheet(projectId, partId?)     // every line kept as printed, this part first
AppKnitting.ui.blockSchedule(line) → { readable, rows, schedule, clauses } | null
   // knit-engine's numbered AT THE SAME TIME block (line.block + line.shapingRows) in the shape
   // ui.shapingText reads; the shaping card uses it before falling back to Knits.shaping
AppKnitting.menuItems(p)   // every item has { group, sub } (shell-ux §3): work / pattern / tools / project
```

Chart sheet: a `picture-grid` chart bands from `chart.calib` with no setup; a calibration the
knitter makes is stored with `calib.by = 'you'`. A `picture` chart's setup is three steps
(`.knit-calib-step`, `.knit-calib-stepno`, `.knit-calib-pic`, live band while typing the row count,
`.knit-calib-again`, `.knit-calib-cancel`). Zoom: `.knit-zoom-in` / `.knit-zoom-out`, two-finger
pinch, ctrl+wheel, + / − keys on the canvas.

## 3b. The stretch card on the CROCHET counter (for counter-ux; LIVE 2026-11-25)

```js
AppKnitting.paintStretchCard(project, part, { extra, patternTag? }) → Element | null
```
- Call it at the end of the crochet counter's paint (every paint is fine: it is DOM-only and cheap),
  with `extra` = a container you own under the pattern line (a `<div>` you keep, shown when the
  call returns a node, hidden when it returns `null`) and `patternTag` = `els.patternTag`.
- It first removes its own previous nodes from `extra` (`[data-knit-ui]`), then paints the card
  only when `Store.isPhasePart(part)` and `Store.stretchInfo(part)` (not on a short row). It
  returns the card (`.knit-stretch.stretch-card-crochet`, with `.knit-stretch-go`), or `null`.
- Words follow the part: "row" / "round" in full on crochet (`Store.partWorkMode`), e.g. tag
  "Row 33 · 2nd of this stretch", title "≈ 1 row to go", "until it measures 13 in · ≈ 3 rows in all at
  the pattern’s gauge · no row target until you end it", buttons "I’m at the length" (→
  `Store.endStretch`, Undo toast "Stretch done: 3 rows. Next: …"), "Use ≈ 3", "I measured", and
  after the end "Not at the length yet". No knitting words (no "needle", no "knit"); no knitting
  gauge offer after "I measured" on crochet (the crochet length gauge is the pattern's).
- The card's text keeps "measures <length> ·" and the button keeps `knit-stretch-go`, so your slim
  "📏 I'm at the length · 13 in" copy works for crochet as it does for knitting.
- Knitting is unchanged: its `counterPaint` paints the same card as before.

Paste-ready for `js/app.js` (crochet counter paint, after the pattern line is set):
```js
    // wave L (knit-ux api §3b): "work until it measures" on a crochet part
    if (!isKnit(p) && window.AppKnitting && typeof AppKnitting.paintStretchCard === 'function') {
      var sx = els.crochetStretch;
      if (!sx) { sx = els.crochetStretch = el('div', 'knit-extra crochet-stretch'); }
      if (!sx.parentNode && els.patternLine && els.patternLine.parentNode) els.patternLine.parentNode.insertBefore(sx, els.patternLine.nextSibling);
      var card = null;
      try { card = AppKnitting.paintStretchCard(p, prt, { extra: sx, patternTag: els.patternTag }); } catch (eS) { card = null; }
      sx.hidden = !card;
    }
```

## 4. Stable selectors (for shell-ux's knitting tours and anyone's tests)

| what | selector |
|---|---|
| stretch card / its big button / "Use ≈" / "I measured" | `#screen-project .knit-stretch` / `.knit-stretch-go` / `.knit-stretch-use` / `.knit-stretch-measure` |
| shaping card ("at the same time") | `#screen-project .knit-shaping` |
| resolved repeat position in the pattern tag | `#pattern-line-tag .knit-rep-tag` |
| chart chip / panels chip | `#screen-project .knit-chart-chip` / `.knit-panels-chip` |
| chart sheet / its canvas / setup button | `dialog.sheet-knit-chart` / `.knit-chart-canvas` / `.knit-calib-start` |
| "All N charts" sheet / a chart in it | `dialog.sheet-knit-chartlist` / `.knit-chartlist-row` |
| lines not read: chip / sheet | `.knit-notread-chip` / `dialog.sheet-knit-notread` |
| before-the-row notes | `.knit-lead`, `.knit-refblock`, `.knit-unread` |
| a one-time intro sentence | `.knit-intro[data-intro="stretch"|"shaping"|"repeat"|"panels"|"chart"|"markers"]` |
| ⋯ items (`data-menu`) | `knit-stretches`, `knit-chart`, `knit-choice`, `knit-both`, `knit-glossary`, `knit-all-charts`, `knit-not-read`, `knit-materials`, `knit-schematic`, `knit-pickup`, `knit-row-phases` |

## 5. Round 2 additions

- `def.history(body, project)` (shell-ux §10): a "Stretches and measurements" section (each stretch
  ended or planned with its rows, each length measured), then returns `false` so the counter's
  day-by-day diary follows. `AppKnitting.history` is the same function.
- One-time intros: settings key `craftSettings('knitting').introSeen = { key: 'partId:row' | 'done' }`
  (no undo). An intro shows only on the part and row where its idea first appears; hidden in the
  working-mode HUD.
- Chart sheet keyboard: arrows walk the squares (each named in `.knit-cell-pop`, role status);
  while marking rows ↑ / ↓ move a live line (Shift for big steps), Enter sets it; + / − zoom.
  A row change on the counter announces the chart row once ("Chart A, row 5, read right to left").
- `AppKnitting.stretchCountShown(part, stretchInfo)` → the stretch total to show, or `null` when it
  disagrees with the stitches already on the needle on a line that changes nothing.
- Band and keyboard outlines are drawn white-then-dark under the theme accent, so they show at 3:1
  or more on any picture in any theme.

## Changelog
- 2026-11-25 (round 4): stretch tag "Rnd 29 · 28th of this stretch"; ⋯ → Note on this row writes the shared row notes (`Store.addRowNote` with `Store.knitRowKey`), the chip shows the other piece's note; `.knit-mirror-offer` (never folded) from `Part.mirrorOf`.
- 2026-11-25 (round 3): `def.milestone`, every Undo toast via `ctx.undoToast`, Socks / Hat templates rebuilt (parts above), the card text keeps "measures <length> ·" (hidden separator `.knit-sep`).
- 2026-11-24 (round 2): §4 selectors, §5 history / intros / keyboard / count guard; ⋯ items carry ids.
- 2026-11-24: first publish.
