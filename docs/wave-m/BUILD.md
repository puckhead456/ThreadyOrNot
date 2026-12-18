# Wave M: close the left list. Shared brief for every worker

Owner, 2026-12-17: "ok get back to it. only spin up 5 opus agents at a time and stop at 80% 5 hour
usage". This wave works through `HANDOFF.md` "Left after wave L" (line 281 on), worst harm to a maker
first. Wrong instructions come before missing ones; an honest blank beats a guess.

**`docs/wave-l/BUILD.md` still applies in full** (silence, where and how, testing and looking, the
friendliness bar): read it, then HANDOFF.md "Left after wave L" and "How to work on it (new in wave
L)", then the wave L report and API doc of your area. Differences for this wave:

- Reports go to `docs/wave-m/<name>.md`, API notes to `docs/wave-m/api/<name>.md`. Short: what
  changed for a maker, measured results, what is left, asks. Keep them current as you go: the
  coordinator may stop you at any moment for the usage limit, and the files must then be in a
  working state. Make one change at a time, finished and tested, before starting the next.
- Don't start sub-agents. Read only what you need (these files are large: grep, then read the
  region). Run the suites your files reach, not `--all`; the coordinator does the full run.
- Own temp folder for pictures and scripts, outside the repo. Delete any `test/_*` probe.
- `js/patterns.js`, `js/store.js`, `js/app.js` and `css/app.css` are shared by region: Edit tool only
  (no sed, no whole-file writes), re-read the region right before each edit.
- Amigurumi and existing crochet results do not change: `patterns.test` 1132, `patterns.fixtures`
  907, `crochet.journey` 52 stay green; new assertions are added on top, none edited to fit.
- A fix counts when it is seen through the real import sheet or the real screen, not only in a
  parser test. End your report with a table: fixed / not sure / still wrong.
- Not in this wave (owner decisions): non-DMC colour data, keeping the scanned-page reader, lazy
  loading of crafts, a real-phone session, the sampler seam check by symbol shape.

## Round 1 (five workers)
| Worker | Owns | Items (HANDOFF numbers) |
|---|---|---|
| knit-engine | `js/knits.js`, knitting paths of `js/patterns.js`, knitting regions of `js/store.js`, `js/knit-chart.js`, `test/knits*.html`, `test/knit-counter.test.html`, `test/knit-chart*.html` | Knitting 3, 2, 5, 6 (`openEnd`, tell counter-3d the shape early), 4, 9 |
| crochet-engine | crochet paths of `js/patterns.js`, crochet regions of `js/store.js`, `test/patterns*.html`, `test/crochet.journey.html` | Crochet 1, 2 (the store side of an opt-in), 3, 4 (ebook names) |
| xs-read | `js/xstitch-read.js`, `js/xstitch-keyread.js`, `js/xstitch-photo.js`, their tests | Cross-stitch 6 (count the robin square by square), 5, 7, then symbol charts under 13 px (2) |
| sew-engine | `js/sewing.js`, `js/sew-figures.js`, `js/sew-quilt.js`, `test/sewing.test.html`, `test/sewing.fixtures.html`, `test/sew-visual.test.html` | Sewing 1, 4, 2, 3 |
| counter-3d | `js/diagram*.js`, `js/workmode.js`, the counter-screen region of `js/app.js` and `css/app.css`, `test/diagram*`, `test/workmode.test.html`, `test/counter.shots.html` | the stitch count sitting over a wide knitted strip; Knitting 6 (the 3D side) and 7; Crochet 2 (the menu side) and 4 (the wing); Every craft 5 (first tap after a sheet closes) |

## Round 2 (as slots free up)
Screens wire what the engines publish (knit-ux, xs-ux incl. the contrast item, sew-ux), each
re-walking through the real sheet; then fresh-eyes testers with no files of their own.

## Update 19:20Z: ten workers (owner: "continue but use 10 opus agents"); the 80% stop stays
The five engine workers carry on with their items. Five more join; nobody edits another's files:
| Worker | Owns | Items |
|---|---|---|
| knit-ux | `js/app-knitting.js`, `css/knitting.css`, `test/knit-ui.test.html`, `test/knit-ui.shots.html` | wire what `api/knit-engine.md` marks LIVE; re-walk lace shawl, colour yoke, saddle cardigan, Bernat, Red Heart hat |
| xs-ux | `js/app-xstitch*.js`, `css/xstitch*.css`, `test/xstitch-app.test.html`, `test/xstitch-extras.test.html`, `test/xstitch.gallery.html` | contrast (Cross-stitch 3), separate designs on a page, the robin's sentence, what `api/xs-read.md` publishes |
| xs-core | `js/xstitch.js`, `js/xstitch-render.js`, `test/xstitch.test.html`, `test/xstitch.fixtures.html`, `test/xstitch-render.test.html` | the paste-ready `readSymbolChart` patch in `docs/wave-m/xs-read.md`; motifs as designs; Cross-stitch 4 (backstitch told apart by dashes) |
| sew-ux | `js/app-sewing*.js`, `css/sewing*.css`, `test/sewing-app.test.html`, `test/sewing-extras.test.html`, `test/sewing.gallery.html` | wire `api/sew-engine.md` (page-layout tables first); re-walk Belle, Rozelle, Quick Sew bag |
| shell-ux | `js/app.js` and `css/app.css` outside the counter screen, `js/checksheet.js`, `js/tour.js`, `js/themes.js`, `css/themes.css`, `index.html`, `sw.js`, `test/crafts.test.html`, `test/checksheet.test.html` | "Which length?" on the import sheet (`api/crochet-engine.md` 2); the import list for new engine fields; Every craft 3 and 5 (borders) |
counter-3d keeps the counter region of `js/app.js` / `css/app.css` and no longer has the rest of it.
Screens: wire what is LIVE now, then poll your engine's API file between items; never wait idle.

## Update 20:03Z: round 2 (window reset; ten workers again, same 80% stop)
xs-read and crochet-engine are done. Two join:
| Worker | Owns | Items |
|---|---|---|
| diagram-3d | `js/diagram*.js`, `test/diagram*` (counter-3d hands these over) | the wing worked in rounds then rows (open slice); a top-down yoke; pieces meeting at the seams |
| crocheter | no files; only `docs/wave-m/testers/crocheter.md` | fresh-eyes test of crochet |
Machine load: run one suite at a time, close your headless browsers, and do not leave background runs behind.
