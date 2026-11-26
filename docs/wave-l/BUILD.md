# Wave L — the friendliest version of every craft. Shared brief for every worker

The owner's request (2026-11-19): "Go ham on making the app as UX friendly as possible ... I also
want as much detail as is on the crochet version to be on the other versions." Free hand on
effort, Opus workers in parallel, no sign-off round: build, look, fix, prove.

Two goals, in this order:
1. **Friendly.** Someone who has never seen the app (the owner's friends: crocheters, knitters,
   stitchers, sewists, on their own phones) can start, import a pattern, work, come back
   tomorrow, and never feel lost, tricked or talked down to.
2. **As detailed as crochet.** Wherever crochet shows a detail (a count, a confidence mark, a
   target, a colour, a note, a tour, a template, a celebration, an alert), the other crafts show
   their equivalent, or say plainly that the pattern did not give it.

Wave K (docs/wave-k/, HANDOFF.md "After wave K") is the starting point. Read HANDOFF.md first
("How to work on it" above all), then the wave K report and API doc for your area, then
`docs/wave-k/brainstorm/00-parity-matrix.md` (the parity table: re-check it against the app as it
is today; much of it is now done).

## Silence (the owner asked twice: they must never hear testing)
- `js/audio.js` is silent on localhost, on file:, and in any automated browser. Never set
  `localStorage['thready.devSound']`. Never add any other sound source (no `<audio>`, no
  `new Audio`, no speech) without routing it through `window.Feedback`.
- Every browser you start yourself gets `--mute-audio`. `tools/headless-suite.sh` already does.

## Where and how
- Work ONLY in `C:\Users\mitch\CrochetBs-wave1` (branch `wave-1`). **Never write to
  `C:\Users\mitch\CrochetBs`** (last wave a worker emptied a file there by mistake: check the
  path of every write and every shell redirect). Do not commit or push; the coordinator commits.
- Plain HTML / CSS / JS, no build step, ES5 IIFEs, one `window` global per file, no new
  dependencies, nothing leaves the device, no per-user cost.
- **Strict file ownership** (table below). Files you do not own: read freely, never edit; write
  what you need under "For the owner of <file>" in your report as a small, exact, paste-ready
  change with the evidence. On a file two workers share by region (`js/app.js`, `css/app.css`,
  `js/store.js`), use Edit only, read the region fresh before each edit, and stay in your region.
- **Publish what others must know** in `docs/wave-l/api/<your-name>.md` (new hooks, classes,
  fields), early, and keep it exact.
- `tmp-pdf/` is copyrighted and gitignored: read it at runtime from test pages; never copy its
  text or pictures into a committed file or a report beyond a short identifying phrase.
  `tmp-pdf/SOURCES.md` and `docs/wave-k/fixtures.md` say what each fixture is.
- Dev server: http://localhost:8766 (running).

## Testing and looking
- Suites: `bash tools/headless-suite.sh <page> ...` from the worktree (real-time headless Chrome;
  `TIMEOUT=600` for fixture pages; `--all` runs all 38 pages in about 6 minutes; `DUMP=<temp dir
  outside the repo>` saves page text, `grep '^FAIL'`). Before your first edit, run every suite
  your files reach and record the counts. At the end they are green at or above that, and every
  change you made has an assertion. Many workers share the machine: a wall-clock assertion that
  fails under load and passes alone is not a regression; a red caused by another worker's
  half-saved file is not yours to fix (let it settle, re-run).
- **Looking is part of the job.** Last wave the green suites hid an invisible counter, an empty
  size chart and wrong instructions; only workers who looked found them. Use headless
  screenshots (the recipe in docs/wave-k/BUILD.md; the gallery / shots pages:
  `test/xstitch.gallery.html`, `test/sewing.gallery.html`, `test/knit-ui.shots.html`,
  `test/diagram.gallery.html`; add cards for what you build), save them in your own temp
  directory, and Read every PNG yourself. Headless Chrome will not lay out narrower than 500 px:
  the galleries draw exact phone frames. Sizes: 375 x 812, 375 x 640, 320 x 568 (small phone),
  landscape 812 x 375, and desktop 1280 x 800. Themes: Stardrop Night (default), Pixel Wyrm
  (wide pixel font: the stress test), one light theme.
- The Browser pane: at most ONE tab, only when you must drive the real UI by hand
  (`tabs_create`, pass `tabId`, `Store.__setKeyForTests('stitchkeeper-wavel-<name>')`); the
  owner may decline its screenshots, so read the DOM there and take pictures headless. Clean up
  your projects and BlobStore `p:<id>:` entries; close the tab.
- **Use it like a person.** For each flow you touch, do it start to finish the way a first-time
  user would, with a real fixture, and write down every hesitation: what did I expect to tap,
  what did the screen say, what happened. Then fix those.

## The friendliness bar (every screen you own must meet it; cite the check in your report)
1. **First look.** Within five seconds a newcomer knows what this screen is for and what to tap
   first. One primary action per screen, visually the strongest. Empty states teach (what goes
   here, the one button to start, a sample to try).
2. **Words.** Plain words a maker uses; no app-internal terms ("craftData", "normalize", "part
   index"), no blame, no jargon without a tap-to-explain. Sentence case. Numbers with units.
   Errors say what happened, what was kept, and what to do next. Never "Something went wrong".
3. **Honesty.** A value the app worked out is marked ≈ or "worked out by the app"; a value it
   could not read says so; a check that disagrees is shown, and never blocks.
4. **Touch.** Targets at least 44 x 44 px with 8 px between; primary actions in thumb reach
   (bottom half) on a phone; nothing important under the notch, the home bar or the keyboard;
   no accidental destructive taps (confirm or undo, undo preferred).
5. **Never lose work.** Every change is undoable or confirmed; long forms keep what was typed;
   leaving a half-done import asks once; the app says when it saved.
6. **Feedback.** Every tap answers within 100 ms (a pressed state at least); anything over
   about 400 ms shows progress with words ("Reading page 3 of 12"), can be cancelled, and never
   freezes scrolling.
7. **Finding things.** A menu has at most about seven items before it is grouped under plain
   headings; the same thing lives in the same place in every craft; settings are searchable by
   eye (grouped, labelled, with a one-line explanation each).
8. **Reading.** Body text at least 16 px, counters large, contrast at least 4.5:1 in every
   theme (3:1 for large text and controls); layouts survive 200% text size and the Pixel Wyrm
   font without clipping; long text wraps, never truncates what matters.
9. **Everyone.** Every control has a name for a screen reader; focus is visible, moves into a
   sheet and returns to the opener; Escape closes; nothing depends on colour alone (the
   colour-blind stitcher); reduced motion is respected; works one-handed, left or right.
10. **Consistency.** The same pattern for the same job in every craft: sheets, lists, the "⋯"
    menu, the check mark, working mode, share, undo, the import review. If crochet does it one
    way, the others do it that way unless the craft truly differs.
11. **Help where you are.** A "?" or tour reachable from the screen it explains; the first time
    a powerful feature appears it introduces itself in one sentence, once.
12. **Fast.** The first screen is usable within about 2 s on a mid phone; a tap on the counter
    costs a few ms; imports stream results as they come.

## Parity with crochet ("as much detail")
Each craft owner writes a table in their report: every detail crochet shows (walk the crochet
counter, import review, part list, working mode, templates, tours, FAQ, celebrations, alerts,
history, settings, backup) against their craft today (has it / partial / missing / does not
apply), then closes every "partial" and "missing" they can, engine owners supplying the data.
Where the craft truly differs, do the craft's own best version, not a copy.

## Ownership (round 1)
| Worker | Owns |
|---|---|
| shell-ux | `index.html`, `sw.js`, `manifest.webmanifest`, `css/themes.css`, `js/themes.js`, `js/tour.js`, `js/celebrate.js`, `js/checksheet.js`, `js/sharecard.js`, `js/pageviewer.js`, `js/ocr.js`; in `js/app.js` and `css/app.css`: everything that is NOT the crochet / knitting project (counter) screen and working mode (home, new project, import sheets, settings, backup, profile, navigation, toasts, sheets, tours wiring, craft registration); `test/crafts.test.html`, `test/sw.test.html`, `test/checksheet.test.html`, `test/sharecard.test.html`, `test/pageviewer.test.html`, `test/celebrate.test.html` |
| counter-ux | in `js/app.js` and `css/app.css`: the crochet / knitting project (counter) screen, part list and part editor, the 3D viewer sheet, working mode HUD for counter crafts; `js/workmode.js`, `js/audio.js`; `test/workmode.test.html`; the crochet side of parity is the benchmark: polish it, never change what crochet counts or numbers |
| knit-ux | `js/app-knitting.js`, `css/knitting.css`, `test/knit-ui.test.html`, `test/knit-ui.shots.html` |
| knit-engine | `js/knits.js`, the knitting-only paths of `js/patterns.js`, the knitting regions of `js/store.js`, `js/knit-chart.js`, `test/knits*.html`, `test/knit-counter.test.html`, `test/knit-chart*.html` |
| xs-ux | `js/app-xstitch.js`, `css/xstitch.css`, `js/app-xstitch-extras.js`, `css/xstitch-extras.css`, `test/xstitch-app.test.html`, `test/xstitch-extras.test.html`, `test/xstitch.gallery.html` |
| xs-core | `js/xstitch.js`, `js/xstitch-render.js`, `test/xstitch.test.html`, `test/xstitch.fixtures.html`, `test/xstitch-render.test.html` |
| xs-read | `js/xstitch-read.js`, `js/xstitch-keyread.js`, `js/xstitch-photo.js`, their test pages |
| sew-ux | `js/app-sewing.js`, `css/sewing.css`, `js/app-sewing-extras.js`, `css/sewing-extras.css`, `test/sewing-app.test.html`, `test/sewing-extras.test.html`, `test/sewing.gallery.html` |
| sew-engine | `js/sewing.js`, `js/sew-figures.js`, `js/sew-quilt.js`, `test/sewing.test.html`, `test/sewing.fixtures.html`, `test/sew-visual.test.html` |
| data | the non-knitting regions of `js/store.js`, `js/blobstore.js`, `js/zip.js`, `js/pdftext.js`, `js/diagram*.js`, their test pages |
Crochet's parser (`js/patterns.js` crochet paths) has no owner this wave: it does not change
(patterns 1112, patterns.fixtures 905 stay exactly).

## Report
Keep `docs/wave-l/<your-name>.md` current as you go (a stop must lose nothing): what a user
sees now that they did not; the friendliness bar, point by point, for your screens (met / not
yet, with the evidence); your parity table; every friction you found walking the flows and what
you did about it; measured results (real numbers, bad ones too); what you looked at, at which
sizes and themes; "For the owner of <file>" notes; what is left, ranked by harm to a maker;
decisions for the coordinator. Finish with a short final message: files changed, suites and
counts, the five biggest improvements, the five worst things still open, asks.
