/* Thready or Not — js/app-knitting.js
 * window.AppKnitting : knitting's registration (wave H, docs/wave-h/CONTRACT.md §1).
 *
 * Knitting is NOT a #screen-craft module. It registers with
 * `App.registerCraft({ usesCounter: true, parser: 'Knits' })`, so a knitting
 * project renders #screen-project — the crochet counter, with every crochet
 * feature — and its pattern text is read by window.Knits (js/knits.js)
 * instead of window.Patterns. When js/knits.js is missing, a knitting project
 * is a plain counter and the shell says so in one line.
 *
 * This file contributes:
 *   - the built-in knitting templates (Store.registerCraft): Single piece,
 *     Sweater, Socks, Hat, Shawl, Blanket, each with parts, a checklist and
 *     short real pattern text that the counter can follow row by row
 *   - knitting's finishing verbs for the import's checklist suggestions
 *   - Settings → 🧣 Knitting: measuring unit and needle-size system
 *     (Store.craftSettings('knitting') = { unit: 'cm'|'in',
 *      needleSystem: 'metric'|'us'|'uk' })
 *   - FAQ entries and a "Knitting with the counter" tour
 *   - the garment section names the importer offers (`sectionNames`)
 *
 * ES5, one global, never throws at load: a broken file must not take
 * crochet down with it.
 */
(function () {
  'use strict';

  var Store = window.Store;
  var App = window.App;
  if (!Store || !App || typeof App.registerCraft !== 'function') return;

  var CRAFT = 'knitting';

  /* ================================================================== *
   * 1. Settings
   * ================================================================== */

  var UNITS = ['cm', 'in'];
  var NEEDLE_SYSTEMS = ['metric', 'us', 'uk'];

  function defaultUnit() {
    try {
      var lang = String((navigator.languages && navigator.languages[0]) || navigator.language || '');
      return /^en-(US|LR|MM)\b/i.test(lang) ? 'in' : 'cm';
    } catch (e) {
      return 'cm';
    }
  }

  /** `{ unit, needleSystem }`, always both, whatever is stored. */
  function settings() {
    var bag = {};
    try { bag = Store.craftSettings(CRAFT) || {}; } catch (e) { bag = {}; }
    var unit = UNITS.indexOf(bag.unit) >= 0 ? bag.unit : defaultUnit();
    var sys = NEEDLE_SYSTEMS.indexOf(bag.needleSystem) >= 0 ? bag.needleSystem
      : (unit === 'in' ? 'us' : 'metric');
    return { unit: unit, needleSystem: sys };
  }

  function setSetting(key, value) {
    try { Store.setCraftSetting(CRAFT, key, value); } catch (e) { /* settings stay as they were */ }
  }

  /*
   * Needle sizes, metric → US → UK (Craft Yarn Council's table). `null` where
   * a system has no size for that diameter.
   */
  var NEEDLES = [
    [2.0, '0', '14'], [2.25, '1', '13'], [2.5, null, null], [2.75, '2', '12'], [3.0, null, '11'],
    [3.25, '3', '10'], [3.5, '4', null], [3.75, '5', '9'], [4.0, '6', '8'], [4.5, '7', '7'],
    [5.0, '8', '6'], [5.5, '9', '5'], [6.0, '10', '4'], [6.5, '10.5', '3'], [7.0, null, '2'],
    [7.5, null, '1'], [8.0, '11', '0'], [9.0, '13', '00'], [10.0, '15', '000'],
    [12.0, '17', null], [15.0, '19', null], [19.0, '35', null], [25.0, '50', null]
  ];

  /**
   * A needle diameter in the knitter's system: needleLabel(4) → '4 mm' /
   * 'US 6' / 'UK 8'. A size with no equivalent stays in mm rather than
   * guessing.
   */
  function needleLabel(mm, system) {
    var v = typeof mm === 'number' ? mm : parseFloat(String(mm).replace(',', '.'));
    if (!(v > 0)) return '';
    var sys = system || settings().needleSystem;
    var metric = (Math.round(v * 100) / 100) + ' mm';
    if (sys === 'metric') return metric;
    for (var i = 0; i < NEEDLES.length; i++) {
      if (Math.abs(NEEDLES[i][0] - v) < 0.01) {
        var s = sys === 'us' ? NEEDLES[i][1] : NEEDLES[i][2];
        return s ? (sys === 'us' ? 'US ' : 'UK ') + s : metric;
      }
    }
    return metric;
  }

  function settingsFields(body, ctx) {
    var s = settings();
    var unitSeg = ctx.segmented(
      [{ id: 'cm', label: 'Centimetres' }, { id: 'in', label: 'Inches' }],
      s.unit,
      function (v) { setSetting('unit', v); }
    );
    unitSeg.node.setAttribute('aria-label', 'Measuring unit');
    body.appendChild(ctx.field('Measure in', unitSeg.node, 'Gauge and “knit until it measures …” are shown in this unit.'));
    var sysSeg = ctx.segmented(
      [{ id: 'metric', label: 'mm' }, { id: 'us', label: 'US' }, { id: 'uk', label: 'UK' }],
      s.needleSystem,
      function (v) { setSetting('needleSystem', v); }
    );
    sysSeg.node.setAttribute('aria-label', 'Needle sizes');
    body.appendChild(ctx.field('Needle sizes', sysSeg.node, 'How needle sizes are written: 4 mm, US 6 or UK 8.'));
    // wave K (knit-ui, P14)
    try { clickerFields(body, ctx); } catch (e) { /* the settings above still show */ }
  }

  /* ================================================================== *
   * 2. Import: garment section names and finishing steps
   * ================================================================== */

  /** The garment parts a knitting pattern is split into (CONTRACT §1). */
  var SECTION_NAMES = [
    'Back', 'Front', 'Left Front', 'Right Front', 'Sleeve', 'Sleeves', 'Yoke', 'Body', 'Collar',
    'Cuff', 'Neckband', 'Button Band', 'Hood', 'Pocket', 'Heel', 'Heel Flap', 'Heel Turn',
    'Gusset', 'Foot', 'Toe', 'Leg', 'Brim', 'Crown', 'Border', 'Edging'
  ];

  // A finishing step in a knitting pattern: Block, Seam, Graft (Kitchener),
  // Weave in ends, Sew on buttons, Pick up … for the neckband is a part, not
  // a step, so it is not here.
  var CHECKLIST_START = /^(?:block|wet[- ]block|steam|seam|sew|graft|kitchener|weave in|join (?:the )?(?:shoulder|side|sleeve)|set in|attach|make (?:a )?(?:pom|tassel|fringe)|add (?:a )?(?:pom|tassel|fringe)|fold|darn|thread (?:the )?(?:tail|yarn) through)\b/i;
  var CHECKLIST_SECTIONS = /\b(?:finishing|making up|assembly|to finish|blocking|construction)\b/i;

  /* ================================================================== *
   * 3. Built-in templates
   *
   * Every count below was worked through by hand: the stitch totals in
   * brackets are what is on the needles at the end of that row, and a row
   * that works only some of the stitches (short rows, the heel turn) prints
   * no total at all.
   * ================================================================== */

  /*
   * Wave L (knit-ux): the Hat and Socks templates show on row 1 what the
   * knitting counter does with a real pattern: "work until it measures"
   * stretches (the leg, the foot, the brim and body: you knit until it is long
   * enough and tap "I'm at the length"), markers (the gusset), repeats the app
   * resolves round by round ("Rep Rnds 2-3"), short rows (the heel turn).
   * Each stretch ends its part, so every numbered row after it is the next
   * part's own: no row number depends on how long you made the leg.
   */
  var HAT = [
    'Set-up: CO 88 sts. Pm and join to work in the rnd, being careful not to twist. (88 sts)',
    'Rnd 1: *K2, p2; rep from * to end. (88 sts)',
    'Rep Rnd 1 until the brim measures 5 cm (2") from the cast-on edge. (88 sts)',
    'Next rnd: Knit. Rep this rnd until the hat measures 15 cm (6") from the cast-on edge. (88 sts)'
  ].join('\n');

  var HAT_CROWN = [
    'Rnd 1: *K9, k2tog; rep from * to end. (80 sts)',
    'Rnd 2: Knit. (80 sts)',
    'Rnd 3: *K8, k2tog; rep from * to end. (72 sts)',
    'Rnd 4: Knit. (72 sts)',
    'Rnd 5: *K7, k2tog; rep from * to end. (64 sts)',
    'Rnd 6: Knit. (64 sts)',
    'Rnd 7: *K6, k2tog; rep from * to end. (56 sts)',
    'Rnd 8: Knit. (56 sts)',
    'Rnd 9: *K5, k2tog; rep from * to end. (48 sts)',
    'Rnd 10: *K4, k2tog; rep from * to end. (40 sts)',
    'Rnd 11: *K3, k2tog; rep from * to end. (32 sts)',
    'Rnd 12: *K2, k2tog; rep from * to end. (24 sts)',
    'Rnd 13: *K1, k2tog; rep from * to end. (16 sts)',
    'Rnd 14: *K2tog; rep from * to end. (8 sts)',
    'Cut the yarn, thread it through the remaining 8 sts and pull tight.'
  ].join('\n');

  var SOCK = [
    'Set-up: CO 64 sts. Pm and join to work in the rnd, being careful not to twist. (64 sts)',
    'Rnd 1: *K2, p2; rep from * to end. (64 sts)',
    'Rnds 2-16: Rep Rnd 1. (64 sts)',
    'Knit every rnd until the leg measures 15 cm (6") from the cast-on edge, or as long as you like. (64 sts)'
  ].join('\n');

  var SOCK_HEEL = [
    'The heel flap is worked back and forth over the first 32 sts; the other 32 sts wait for the instep.',
    'Row 1 (RS): *Sl1, k1; rep from * to end. (32 sts)',
    'Row 2 (WS): Sl1, p to end. (32 sts)',
    'Rows 3-32: Rep Rows 1-2. (32 sts)',
    'Heel turn',
    'Row 33 (RS): Sl1, k17, ssk, k1, turn.',
    'Row 34 (WS): Sl1, p5, p2tog, p1, turn.',
    'Row 35 (RS): Sl1, k to 1 st before gap, ssk, k1, turn.',
    'Row 36 (WS): Sl1, p to 1 st before gap, p2tog, p1, turn.',
    'Rows 37-44: Rep Rows 35-36.',
    'Row 45 (RS): Sl1, k to 1 st before gap, ssk, turn.',
    'Row 46 (WS): Sl1, p to 1 st before gap, p2tog, turn.',
    '18 heel sts remain.',
    'Row 47 (RS): K9 to the centre of the heel. This is the new beginning of rnd.'
  ].join('\n');

  var SOCK_FOOT = [
    'Rnd 1: K9, pick up and knit 17 sts along the side of the heel flap, pm, k32, pm, ' +
      'pick up and knit 17 sts along the other side of the heel flap, k9. (84 sts)',
    'Rnd 2: K to 3 sts before marker, k2tog, k1, sm, k32, sm, k1, ssk, k to end. (82 sts)',
    'Rnd 3: Knit. (82 sts)',
    'Rep last 2 rnds 9 times more. (64 sts)',
    'Next rnd: Knit. Rep this rnd until the foot measures 5 cm (2") less than the full foot length. (64 sts)'
  ].join('\n');

  var SOCK_TOE = [
    'Rnd 1: K to 3 sts before marker, k2tog, k1, sm, k1, ssk, k to 3 sts before marker, ' +
      'k2tog, k1, sm, k1, ssk, k to end. (60 sts)',
    'Rnd 2: Knit. (60 sts)',
    'Rep last 2 rnds 5 times more. (40 sts)',
    'Rnd 13: Work as Rnd 1. (36 sts)',
    'Rnd 14: Work as Rnd 1. (32 sts)',
    'Rnd 15: Work as Rnd 1. (28 sts)',
    'Rnd 16: Work as Rnd 1. (24 sts)',
    'Rnd 17: Work as Rnd 1. (20 sts)',
    'Rnd 18: Work as Rnd 1. (16 sts)',
    'Graft the remaining 8 instep and 8 sole sts together with Kitchener stitch.'
  ].join('\n');

  // Boat-neck sweater, worked flat in pieces. 18 sts x 24 rows = 10 cm.
  var BACK = [
    'Set-up: CO 90 sts. (90 sts)',
    'Row 1 (RS): K2, *p2, k2; rep from * to end. (90 sts)',
    'Row 2 (WS): P2, *k2, p2; rep from * to end. (90 sts)',
    'Rows 3-14: Rep Rows 1-2. (90 sts)',
    'Rows 15-96: Work in St st (knit RS rows, purl WS rows), beg with a RS row. (90 sts)',
    'Armholes',
    'Row 97 (RS): BO 5 sts, k to end. (85 sts)',
    'Row 98 (WS): BO 5 sts, p to end. (80 sts)',
    'Row 99 (RS): K1, ssk, k to last 3 sts, k2tog, k1. (78 sts)',
    'Row 100 (WS): Purl. (78 sts)',
    'Rows 101-106: Rep Rows 99-100. (72 sts)',
    'Rows 107-144: Work in St st. (72 sts)',
    'Shoulders',
    'Row 145 (RS): BO 5 sts, k to end. (67 sts)',
    'Row 146 (WS): BO 5 sts, p to end. (62 sts)',
    'Row 147 (RS): BO 5 sts, k to end. (57 sts)',
    'Row 148 (WS): BO 5 sts, p to end. (52 sts)',
    'Row 149 (RS): BO 5 sts, k to end. (47 sts)',
    'Row 150 (WS): BO 5 sts, p to end. (42 sts)',
    'BO the remaining 42 sts for the boat neck.'
  ].join('\n');

  var SLEEVE = [
    'Set-up: CO 42 sts. (42 sts)',
    'Row 1 (RS): K2, *p2, k2; rep from * to end. (42 sts)',
    'Row 2 (WS): P2, *k2, p2; rep from * to end. (42 sts)',
    'Rows 3-14: Rep Rows 1-2. (42 sts)',
    'Row 15 (RS): K1, m1, k to last st, m1, k1. (44 sts)',
    'Rows 16-20: Work in St st, beg with a WS row. (44 sts)',
    'Rows 21-86: Rep Rows 15-20. (66 sts)',
    'Rows 87-104: Work in St st. (66 sts)',
    'Sleeve cap',
    'Row 105 (RS): BO 5 sts, k to end. (61 sts)',
    'Row 106 (WS): BO 5 sts, p to end. (56 sts)',
    'Row 107 (RS): K1, ssk, k to last 3 sts, k2tog, k1. (54 sts)',
    'Row 108 (WS): Purl. (54 sts)',
    'Rows 109-130: Rep Rows 107-108. (32 sts)',
    'Row 131 (RS): BO 3 sts, k to end. (29 sts)',
    'Row 132 (WS): BO 3 sts, p to end. (26 sts)',
    'BO the remaining 26 sts.'
  ].join('\n');

  // Top-down garter triangle, four increases every RS row.
  var SHAWL = [
    'Set-up: CO 7 sts. (7 sts)',
    'Row 1 (RS): K2, yo, k1, yo, k1, yo, k1, yo, k2. (11 sts)',
    'Row 2 (WS): Knit. (11 sts)',
    'Row 3 (RS): K2, yo, k to centre st, yo, k1, yo, k to last 2 sts, yo, k2. (15 sts)',
    'Row 4 (WS): Knit. (15 sts)',
    'Rows 5-124: Rep Rows 3-4. (255 sts)',
    'Row 125 (RS): Knit. (255 sts)',
    'BO loosely knitwise on the WS.'
  ].join('\n');

  // Seed-stitch blanket with a garter border, worked flat on a long circular.
  var BLANKET = [
    'Set-up: CO 151 sts. (151 sts)',
    'Rows 1-10: Knit. (151 sts)',
    'Rows 11-290: K5, *k1, p1; rep from * to last 6 sts, k6. (151 sts)',
    'Rows 291-300: Knit. (151 sts)',
    'BO all sts knitwise.'
  ].join('\n');

  var TEMPLATES = [
    {
      id: 'knit-blank',
      name: 'Single piece',
      emoji: '🧣',
      countMode: 'rows',
      groupSize: 10,
      parts: [{ name: 'Main', makeCount: 1 }],
      checklist: []
    },
    {
      id: 'knit-sweater',
      name: 'Sweater',
      emoji: '🧥',
      countMode: 'rows',
      groupSize: 10,
      parts: [
        { name: 'Back', makeCount: 1, patternText: BACK, workMode: 'rows' },
        { name: 'Front', makeCount: 1, patternText: BACK, workMode: 'rows' },
        { name: 'Sleeves', makeCount: 2, patternText: SLEEVE, workMode: 'rows' }
      ],
      checklist: ['Block all pieces', 'Seam the shoulders', 'Set in the sleeves', 'Sew the side and sleeve seams', 'Weave in ends']
    },
    {
      id: 'knit-socks',
      name: 'Socks',
      emoji: '🧦',
      countMode: 'rounds',
      groupSize: 0,
      parts: [
        { name: 'Cuff and leg', makeCount: 2, patternText: SOCK, workMode: 'rounds' },
        { name: 'Heel', makeCount: 2, patternText: SOCK_HEEL, workMode: 'rows' },
        { name: 'Gusset and foot', makeCount: 2, patternText: SOCK_FOOT, workMode: 'rounds' },
        { name: 'Toe', makeCount: 2, patternText: SOCK_TOE, workMode: 'rounds' }
      ],
      checklist: ['Graft the toes with Kitchener stitch', 'Weave in ends', 'Block the socks']
    },
    {
      id: 'knit-hat',
      name: 'Hat',
      emoji: '🧢',
      countMode: 'rounds',
      groupSize: 0,
      parts: [
        { name: 'Brim and body', makeCount: 1, patternText: HAT, workMode: 'rounds' },
        { name: 'Crown', makeCount: 1, patternText: HAT_CROWN, workMode: 'rounds' }
      ],
      checklist: ['Weave in ends', 'Block the hat', 'Make and attach a pom-pom (optional)']
    },
    {
      id: 'knit-shawl',
      name: 'Shawl',
      emoji: '🧣',
      countMode: 'rows',
      groupSize: 0,
      parts: [{ name: 'Shawl', makeCount: 1, patternText: SHAWL, workMode: 'rows' }],
      checklist: ['Weave in ends', 'Wet-block the shawl']
    },
    {
      id: 'knit-blanket',
      name: 'Blanket',
      emoji: '🛏️',
      countMode: 'rows',
      groupSize: 10,
      parts: [{ name: 'Blanket', makeCount: 1, patternText: BLANKET, workMode: 'rows' }],
      checklist: ['Weave in ends', 'Block the blanket']
    }
  ];

  try {
    if (typeof Store.registerCraft === 'function') {
      Store.registerCraft({ id: CRAFT, templates: TEMPLATES });
    }
  } catch (e) { /* the knitting templates are missing; projects still open */ }

  /* ================================================================== *
   * 4. Help: FAQ + tour
   * ================================================================== */

  var FAQ = [
    {
      q: 'Can I count knitting?',
      a: 'Yes — pick 🧣 Knitting when you start a project. It is the same counter as crochet: rows or ' +
        'rounds, stitches, parts you make twice, repeats, alerts and the 3D piece, reading knitting ' +
        'abbreviations (k2tog, ssk, yo, m1, C6F …) from your pattern.'
    },
    {
      q: 'Where does a knitting pattern’s gauge go?',
      a: 'When you import a knitting PDF, its gauge and needle size are kept with the project (not mixed into ' +
        'the rows), so “work until it measures 32 cm” can be turned into a number of rows.'
    },
    {
      q: 'Centimetres or inches, mm or US needles?',
      a: 'Settings → 🧣 Knitting. Pick how you measure and how you write needle sizes (4 mm, US 6 or UK 8).'
    },
    // wave L (knit-ux)
    {
      q: 'What is a stretch, and “I’m at the length”?',
      a: 'A line like “work even until it measures 30 cm” has no fixed number of rows: the app calls it a stretch. ' +
        'Knit it with + as usual; the card says about how many rows are left (≈, from the gauge). When your knitting ' +
        'is long enough, tap “I’m at the length” and the next instruction comes up. “Use ≈ 89” plans the end for you; ' +
        '“I measured” lets you type the length so the estimate follows your knitting. Undo takes any of these back.'
    },
    {
      q: 'What does ≈ mean?',
      a: '≈ marks a number the app worked out rather than read in the pattern: rows from a length and a gauge, a ' +
        'stitch count it added up, a suggestion for “increase 8 sts evenly”. Check it against your knitting; the ' +
        'pattern’s own numbers have no ≈.'
    },
    {
      q: 'How do I follow a chart?',
      a: 'When a row says to work a chart, a ▦ chip shows the chart row. Tap it: the chart opens with your row ' +
        'banded, an arrow showing which way to read it, the stitches you have done shaded, and the key one tap away. ' +
        'Tap a square to hear what it means. Pinch or use + and − to zoom. If the chart is a picture the app could not ' +
        'measure, tap “Show the app where the rows are”: tap the top row, the bottom row, and say how many rows that is.'
    },
    {
      q: 'Some lines say “not turned into rows”. Why?',
      a: 'The app reads most knitting patterns into numbered rows, but some sentences are written in a way it cannot ' +
        'number safely. Rather than guess, it keeps them exactly as printed: ⋯ → Lines not turned into rows. Your ' +
        'counter still counts every row you knit.'
    },
    {
      q: 'The pattern says “work as for Right Front, reversing shaping”.',
      a: 'Tap “↔ Write it out from Right Front, mirrored”. The app turns each row round (k2tog ↔ ssk, beginning ↔ end) and ' +
        'marks every row “worked out by the app”; rows it is not sure of are left as printed with “mirror this yourself”. ' +
        'Check them before you knit; Undo puts the pattern’s sentence back.'
    },
    {
      q: 'Can I knit two socks or sleeves at once?',
      a: 'Yes. A part made twice can be split into two linked pieces (“Knit both at once” in the part editor, or at ' +
        'import): one + moves both, and a chip takes you to the other piece.'
    },
    {
      q: 'Can I use a clicker or a foot pedal?',
      a: 'Page Down and Page Up move the row on the knitting counter. If your clicker sends another key, Settings → ' +
        '🧣 Knitting → Clicker or foot pedal → Teach, then press it.'
    }
  ];

  /** Open a knitting project for the tour, making a Socks one when there is none. */
  function ensureKnittingProject(ctx) {
    var cur = null;
    try { cur = Store.project(Store.getState().activeProjectId); } catch (e) { cur = null; }
    if (cur && cur.craft === CRAFT) return cur;
    var list = Store.projects().filter(function (p) { return p.craft === CRAFT && p.status !== 'finished'; });
    var p = list[0];
    if (!p) {
      p = Store.createProject({ name: 'Practice socks', emoji: '🧦', templateId: 'knit-socks', craft: CRAFT });
      try { Store.clearUndo(); } catch (e) { /* ignore */ }
      if (ctx) ctx.sampleId = p.id;
    }
    Store.setActiveProject(p.id);
    if (typeof App.render === 'function') App.render();
    return p;
  }

  var TOUR = {
    craft: CRAFT,
    id: CRAFT,
    title: 'Knitting with the counter',
    blurb: 'Rows and rounds, right and wrong side, markers and the sock or sweater in 3D.',
    steps: function () {
      return [
        {
          target: '#part-tabs',
          before: function (c) {
            if (typeof App.closeAllSheets === 'function') App.closeAllSheets();
            ensureKnittingProject(c);
          },
          title: 'One tab per piece',
          body: 'Back, Front, Sleeves ×2 — or a sock’s Cuff and leg, Heel, Foot and Toe, each made twice. Each piece counts on its own, ' +
            'and tapping the open tab edits it.'
        },
        {
          target: '[data-tour="row-counter"]',
          title: 'Rows and rounds',
          body: '+ finishes a row (or round). Your pattern’s own row numbers follow along, including ' +
            '“Rep Rows 3-4 60 more times”.'
        },
        {
          target: '[data-tour="knit-side"]',
          title: 'Right side or wrong side',
          body: 'The RS / WS chip says which side you are on, from the pattern’s (RS) and (WS). Tap it ' +
            'if your knitting disagrees. Worked in the round, there is no chip.'
        },
        {
          target: '[data-tour="knit-markers"]',
          title: 'Stitch markers',
          body: 'Markers from the pattern show here with the stitches left to the next one as you tap.'
        },
        {
          target: '#stitch-btn',
          title: 'Stitches on the needle',
          body: 'Tap for every stitch. The number beside it is what the row should end with, ' +
            'straight from the pattern’s (88 sts).'
        },
        {
          target: '#stitch-3d',
          title: 'Your piece, in 3D',
          body: 'The fabric grows as you count. Tap 3D view to turn it around.'
        },
        {
          target: '#pattern-line',
          title: 'The row you are on',
          body: 'The pattern line for this row. Tap it for the whole pattern.'
        },
        {
          target: '#screen-project .knit-stretch',
          optional: true,
          title: '“Work until it measures …”',
          body: 'A stretch has no fixed rows. The card says about how many are left (≈ from the gauge); when it is ' +
            'long enough, tap “I’m at the length”.'
        },
        {
          target: '#screen-project .knit-chart-chip',
          optional: true,
          title: 'Your row on the chart',
          body: 'Tap to open the chart with your row banded, the way to read it, and the key.'
        },
        {
          target: '#p-menu',
          title: 'Everything else',
          body: 'Grouped under plain headings: Working (stretches, the chart, a note on this row), The pattern ' +
            '(glossary, materials, schematic), Knitting tools, This project — the same menu as crochet.'
        }
      ];
    }
  };

  /* ================================================================== *
   * 4b. Wave L (knit-ux): the "Try a sample" project (def.sample)
   *
   * A small brim-up hat, written here (synthetic, no PDF),
   * small enough to finish in a sitting yet showing what the knitting counter
   * does: a "work until it measures" stretch with its ≈ estimate and "I'm at
   * the length", rounds, markers, a decrease repeat the app resolves round by
   * round ("repeat 2 of 6 · rnd 1 of 2"), stitch totals, a gauge, a checklist.
   * Every count was worked by hand: 72 sts, 8 decreases a dec round.
   * ================================================================== */

  var SAMPLE_HAT = [
    'Cast on 72 sts. Pm for beg of rnd and join to work in the rnd, being careful not to twist.',
    'Rnd 1: *K2, p2; rep from * around.',
    'Rep Rnd 1 until brim measures 5 cm from cast-on edge.',
    'Next rnd: Knit.',
    'Cont in St st (knit every rnd) until hat measures 15 cm from cast-on edge.'
  ].join('\n');
  var SAMPLE_CROWN = [
    'Rnd 1: *K9, pm; rep from * around. (72 sts)',
    'Rnd 2: *K to 2 sts before marker, k2tog, sm; rep from * around. (64 sts)',
    'Rnd 3: Knit. (64 sts)',
    'Rep last 2 rnds 5 more times. (24 sts)',
    'Rnd 14: *K2tog; rep from * around. (12 sts)',
    'Cut the yarn, thread it through the remaining 12 sts and pull tight.'
  ].join('\n');

  /** The sample's data (docs/wave-l/api/knit-ux.md): a counter craft's sample carries parts. */
  function sample() {
    return {
      name: 'Sample: Little rib hat',
      emoji: '🧢',
      craft: CRAFT,
      countMode: 'rounds',
      groupSize: 0,
      gauge: { sts: 22, rows: 30, over: 10, unit: 'cm', needle: '4 mm' },
      parts: [{ name: 'Brim and body', makeCount: 1, patternText: SAMPLE_HAT, workMode: 'rounds' },
        { name: 'Crown', makeCount: 1, patternText: SAMPLE_CROWN, workMode: 'rounds' }],
      checklist: ['Weave in ends', 'Block the hat', 'Make a pom-pom (optional)']
    };
  }

  /** Make the sample project with the store (for a shell that does not build counter samples itself). */
  function makeSample() {
    var d = sample();
    var p = Store.createProject({ name: d.name, emoji: d.emoji, templateId: 'knit-blank', craft: CRAFT });
    if (!p) return null;
    try {
      Store.updateProject(p.id, { countMode: d.countMode, groupSize: d.groupSize });
      Store.updatePart(p.id, p.parts[0].id, d.parts[0]);
      if (typeof Store.addPart === 'function') { var c2 = Store.addPart(p.id, { name: d.parts[1].name }); if (c2) Store.updatePart(p.id, c2.id, d.parts[1]); }
      if (typeof Store.setGauge === 'function') Store.setGauge(p.id, d.gauge);
      d.checklist.forEach(function (t) { Store.addChecklistItem(p.id, t); });
      if (typeof Store.setActivePart === 'function') Store.setActivePart(p.id, Store.project(p.id).parts[0].id);
    } catch (e) { /* a plainer sample is still a sample */ }
    return Store.project(p.id);
  }

  /* ================================================================== *
   * 5. ⋯ menu extras
   * ================================================================== */

  /** knit-counter's glossary sheet, when it is there (CONTRACT §3). */
  /**
   * Wave L (knit-ux): every item carries a `group` and a one-line `sub`, so the
   * shell's grouped ⋯ menu (docs/wave-l/api/shell-ux.md §3) puts it under a
   * plain heading: Working / The pattern / Knitting tools / This project.
   */
  function menuItems(p) {
    var items = [];
    var prt = safe(function () { return Store.activePart(p); }, null);
    var word = prt ? wordOf(p, prt) : 'row';
    // Working: what you need while knitting this part
    // wave K (knit-ui, P1): the part's "work until" stretches, to end or reopen
    if (prt && has(Store, 'stretchList') && safe(function () { return Store.stretchList(prt).length; }, 0)) {
      items.push({ id: 'knit-stretches', icon: '📏', label: 'Stretches', sub: '“Work until it measures …”: end one, or open it again', group: 'work',
        run: function () { openStretchSheet(p.id, prt.id); } });
    }
    // wave L: the chart with your row on it, from the menu too (not only from the chip)
    var chi = prt ? safe(function () { return has(Store, 'chartInfo') ? Store.chartInfo(prt) : null; }, null) : null;
    if (chi) {
      items.push({ id: 'knit-chart', icon: '▦', label: 'Chart', sub: chi.name + (chi.row ? ': your ' + word + ' marked on it' : ''), group: 'work',
        run: function () { openChartSheet(p.id, prt.id); } });
    }
    // (round 6, shell-ux: a note on a row has one home, the same as crochet's: Placing → notes;
    // the counter's 📌 strip shows it, and the 📝 chip shows the other piece's note)
    // round 6: a choice the pattern gives (which heel flap), always reachable
    if (prt && prt.alternatives && Array.isArray(prt.alternatives.options) && prt.alternatives.options.length > 1) {
      items.push({ id: 'knit-choice', icon: '⑂', label: String(prt.alternatives.question || 'Choose an option'), sub: typeof prt.alternatives.chosen === 'number' ? 'You chose ' + (prt.alternatives.options[prt.alternatives.chosen] || {}).label + '; change it here' : 'The pattern gives a choice: pick one', group: 'work',
        run: function () { openAltSheet(p.id, prt.id); } });
    }
    // round 5: "Knit both at once", findable where the pair is started
    if (prt && pairOfferable(p, prt)) {
      items.push({ id: 'knit-both', icon: '⇄', label: 'Knit both at once', sub: prt.name + ': two linked pieces, one + moves both', group: 'work',
        run: function () { askBothAtOnce(p.id, prt.id); } });
    }
    // The pattern
    // wave H (knit-qa): Store.glossary has its own table, so any knitting project gets it
    var open = App.openGlossarySheet || App.openKnitGlossary;
    if (typeof open === 'function') {
      items.push({ id: 'knit-glossary', icon: '📖', label: 'Glossary', sub: 'What k2tog, ssk, C6F … mean, the pattern’s own first', group: 'pattern',
        run: function () { open(p.id); } });
    }
    // wave L: every chart kept with the project, named by a row or not
    var nCharts = chartEntries(p.id).length;
    if (nCharts) {
      items.push({ id: 'knit-all-charts', icon: '▦', label: nCharts === 1 ? 'The chart' : 'All ' + nCharts + ' charts', sub: 'Each chart on its page, with its key', group: 'pattern',
        run: function () { openChartList(p.id); } });
    }
    // wave L (knit-ux): lines the reader could not turn into rows, kept as printed
    var nr = notReadAll(p);
    if (nr.total) {
      items.push({ id: 'knit-not-read', icon: '⚠️', label: 'Lines not turned into rows', sub: nr.total + ' line' + (nr.total === 1 ? '' : 's') + ' kept as printed, for you to read', group: 'pattern',
        run: function () { openNotReadSheet(p.id, prt ? prt.id : null); } });
    }
    // wave K (knit-ui, P20 / P17)
    items.push({ id: 'knit-materials', icon: '🧶', label: 'Materials', sub: 'Yarn for your size and needles; tick what you have', group: 'pattern',
      run: function () { openMaterialsSheet(p.id); } });
    items.push({ id: 'knit-schematic', icon: '📐', label: 'Schematic', sub: 'Each piece drawn to size from its stitch counts', group: 'pattern',
      run: function () { openSchematicSheet(p.id); } });
    // Knitting tools
    items.push({ id: 'knit-pickup', icon: '🧮', label: 'Pick-up helper', sub: 'How many stitches to pick up for every few rows', group: 'tools',
      run: function () { openPickupSheet(p.id, null, ''); } });
    // This project
    // wave K (knit-ui, P1): a project saved before stretch numbering can switch to it
    if (!p.rowPhases && has(Store, 'setRowPhases')) {
      items.push({ id: 'knit-row-phases', icon: '📏', label: 'Stretches as their own rows', sub: 'Off for this project (started before stretches). Turn it on: Undo turns it off', group: 'project',
        run: function () { askRowPhases(p.id); } });
    }
    return items;
  }

  /* ================================================================== *
   * 6. Wave K (knit-ui): what the knitter sees on the counter
   *
   * docs/wave-k/api/knit-ui.md. The counter is js/app.js's; this paints
   * into the nodes it already has (the .knit-extra row under the pattern
   * line, the pattern tag and text), so the working mode's HUD, which
   * mirrors those nodes, shows the same thing. Every Store / Knits call is
   * feature-detected: a missing one paints today's screen.
   * ================================================================== */

  var MINE = 'data-knit-ui';

  function C() { return App.ctx || {}; }
  function has(o, k) { return !!(o && typeof o[k] === 'function'); }
  function safe(fn, dflt) { try { var v = fn(); return v === undefined ? dflt : v; } catch (e) { return dflt; } }

  function mk(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function btn(cls, text, label) {
    var b = mk('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  function mine(n) { n.setAttribute(MINE, ''); return n; }

  /** 15.5 → '15½', 6.25 → '6¼', 2.375 → '2⅜'; anything else to one decimal. */
  function frac(v) {
    var n = Number(v);
    if (!isFinite(n)) return '';
    var whole = Math.floor(n + 1e-9), f = n - whole;
    var map = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [0.375, '⅜'], [0.5, '½'], [0.625, '⅝'], [0.75, '¾'], [0.875, '⅞']];
    for (var i = 0; i < map.length; i++) {
      if (Math.abs(f - map[i][0]) < 0.01) return (whole || !map[i][1] ? String(whole) : '') + map[i][1];
    }
    if (Math.abs(f - 1) < 0.01) return String(whole + 1);
    return String(Math.round(n * 10) / 10);
  }

  function unitWord(u) { return u === 'in' || u === '"' ? 'in' : u === 'mm' ? 'mm' : 'cm'; }

  /** 'row' or 'rnd' for this part's row being worked. */
  function wordOf(p, prt) {
    // wave L (crochet stretches): a crochet part says "row" / "round", in full, as crochet does
    if (p && p.craft !== CRAFT) {
      var wm = has(Store, 'partWorkMode') ? safe(function () { return Store.partWorkMode(prt, p); }, null) : null;
      return wm === 'rounds' || (!wm && p.countMode === 'rounds') ? 'round' : 'row';
    }
    // round 7 (knit-engine §16d): the store says, row by row (a sock's leg is rounds, its flap rows)
    if (has(Store, 'rowWordAt')) {
      var Wn = safe(function () { return Store.repeatInfo(prt).patternRow; }, null);
      var rw = safe(function () { return Store.rowWordAt(prt, Wn >= 1 ? Wn : 1); }, null);
      if (rw === 'rnd' || rw === 'row') return rw;
    }
    var si = safe(function () { return Store.sideInfo(prt, p); }, null);
    if (si && si.inRound) return 'rnd';
    return si && !(si.side === 'rs' || si.side === 'ws') && partInRounds(prt) ? 'rnd' : 'row';
  }

  /**
   * The stretch card's words.
   * @returns {{tag, title, sub, of, approx, say}}
   */
  function stretchText(si, word) {
    word = word || 'row';
    var est = si.estimate || null;
    // round 5 (Fair Isle Sock M heel, "Rep last 2 rnds to 48 sts"): a stretch that ends on a stitch
    // count has no length; an estimate the store made of "48 sts" as a length ("until it measures 48
    // cm · ≈ 130 rnds") is not shown
    var endsU = si.line && (si.line.until || (si.line.stretch && si.line.stretch.ends));
    if (est && endsU && endsU.kind === 'count') est = null;
    // wave L (knit-ux, one calm row): the pattern tag already says "Stretch · rnd 2";
    // the card's title says what is LEFT, the way a knitter says it ("≈ 87 rnds to
    // go"), and `head` keeps the full "Stretch · rnd 2 of ≈ 89" for the HUD / readers
    // round 4 (knitter tester): "In this stretch: rnd 6" read as round 6 while the next line said
    // "Next · Rnd 8": the tag gives the round you are on, counted like everything else, and the
    // stretch's own count as an ordinal ("Rnd 7 · 6th of this stretch")
    var ordn = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
    var wcap = word.charAt(0).toUpperCase() + word.slice(1);
    var out = { tag: (si.absRow >= 1 ? wcap + ' ' + si.absRow + ' · ' + ordn(si.row) + ' of this stretch' : 'In this stretch: ' + word + ' ' + si.row), title: '', head: '', sub: '', of: null, approx: false, say: '' };
    var bits = [];
    var plural = function (n) { return n + ' ' + word + (n === 1 ? '' : 's'); };
    if (si.state === 'open') {
      if (est && est.rows >= 1) {
        out.of = est.rows;
        out.approx = true;
        out.head = 'Stretch · ' + word + ' ' + si.row + ' of ≈ ' + est.rows;
        var left = est.rows - si.row;
        out.title = left > 0 ? '≈ ' + plural(left) + ' to go' : 'About at the length: measure it';
        bits.push('until it measures ' + frac(est.value) + ' ' + unitWord(est.unit) + ' · ≈ ' + plural(est.rows) + ' in all at ' + (est.gaugeSource === 'swatch' ? 'your gauge' : 'the pattern’s gauge'));
        // round 6 (knit-engine §14): "from beg" counts the earlier parts of the piece
        if (est.beforeWhy) bits.push(String(est.beforeWhy) + ' (already worked: counted)');
      } else {
        out.head = 'Stretch · ' + word + ' ' + si.row;
        var ends = si.line && si.line.stretch && si.line.stretch.parser && si.line.stretch.parser.ends ||
          (si.line && si.line.stretch && si.line.stretch.ends && si.line.stretch.ends.kind === 'count' ? si.line.stretch.ends : null);
        // round 6 (knit-engine §11): "Work Chart III to end of chart" before the chart was read
        if (ends && ends.kind === 'chartEnd') { out.title = 'Until the end of ' + (ends.chart || 'the chart'); bits.push('the app could not read this chart, so it cannot count its rows: tap the button when you finish it'); }
        else if (ends && ends.kind === 'sameAs') out.title = 'Until it is as long as ' + ends.of + (ends.at ? ' to ' + ends.at : '');
        // knit-audit: "until there are 61 sts" (an increase) is not "61 sts remain"
        else if (ends && ends.kind === 'count') out.title = 'Until you have ' + ends.value + ' sts';
        else if (ends && ends.kind === 'length') {
          out.title = 'Until it measures ' + frac(ends.value) + ' ' + unitWord(ends.unit);
          // wave M (knit-engine §5): untilInfo `rows: null` with a row gauge known = rows before row 1 not known
          bits.push(si.noEstimate ? 'no estimate: the ' + word + 's before ' + word + ' 1 are not known' :
            si.noRowGauge ? 'the pattern gives no row gauge: add yours in the part editor for an estimate' : 'add the gauge (part editor) for an estimate');
        } else out.title = 'Until the pattern’s length';
      }
      // round 5 (knitter tester #29): "ending with a WS row" is the part of the line a clamped
      // pattern line cuts first, and it matters: the title says it (the HUD shows the title)
      var endOn = stretchEndSide(si);
      if (endOn) out.title += ' · end on a ' + endOn.toUpperCase() + ' row';
      // the part's row target waits for the stretch's end
      bits.push('no ' + word + ' target until you end it');
    } else {
      out.of = si.of;
      out.head = 'Stretch · ' + word + ' ' + si.row + ' of ' + si.of;
      var left2 = si.of - si.row;
      out.title = si.state === 'planned' ? (left2 > 0 ? plural(left2) + ' to go (planned)' : 'Last ' + word + ' of the plan') : 'Ended after ' + plural(si.of);
      // (the title already says "Ended after 5 rows": the sub does not say it again)
      bits.push(si.state === 'planned' ? 'planned from your gauge · measure to be sure' : 'not long enough after all? Open it again');
    }
    // knit-audit: the count a stretch line prints is the one it ENDS on (a rib that
    // "inc 8 sts evenly across last row. 93 sts" is worked on 85 until then)
    // round 6 (knit-engine §13): the count during the stretch and the count it leaves ("85 sts · 88 at the end")
    if (si.endCount > 0 && si.count > 0 && si.endCount !== si.count) bits.push(si.count + ' sts · ' + si.endCount + ' at the end');
    else if (si.endCount > 0) bits.push(si.endCount + ' sts at the end');
    else if (si.count) bits.push(si.count + ' sts at the end');
    out.sub = bits.join(' · ');
    out.countEnd = countEnd(si);
    out.say = (out.head + '. ' + out.title + '. ' + out.sub).replace(/≈/g, 'about');
    return out;
  }

  /** The stitch count a "work until N sts" stretch ends on, or null (a length or "same as" stretch). */
  function countEnd(si) {
    var ends = si && si.line && si.line.stretch && si.line.stretch.parser && si.line.stretch.parser.ends;
    return ends && ends.kind === 'count' && ends.value > 0 ? ends.value : null;
  }

  /** "repeat 3 of 9 · rnd 1 of 6", or '' when the store did not resolve the row. */
  function repeatText(li, word) {
    if (!li || !li.via || !(li.n >= 1) || !(li.k >= 1)) return '';
    var w = word || 'row';
    // knit-audit: "3rd row: As 1st row." is not a repeat worth counting ("repeat 1 of 1")
    // round 6: "repeat 2" with no "of" (a repeat inside an open stretch) says nothing a knitter can use
    var s = li.cycle >= 1 && !(li.of === 1 && li.cycle === 1) && (li.of >= 1 || !li.pattern) ? 'repeat ' + li.cycle + (li.of >= 1 ? ' of ' + li.of : '') : '';
    // round 6 (knit-engine §16c): a named stitch block worked through a stretch: "Box st pat row 2 of 4"
    var pname = li.pattern ? String(li.pattern).trim() : '';
    if (pname) pname = pname.charAt(0).toUpperCase() + pname.slice(1).toLowerCase() + ' ';
    if (li.n > 1) s += (s ? ' · ' : '') + (pname ? pname + w : w) + ' ' + li.k + ' of ' + li.n;
    return s;
  }

  /** "Cable Panel C" → "C", "Chart A" → "A", "Leg chart" → "Leg". */
  function panelShort(name) {
    var n = String(name || '').replace(/\s+/g, ' ').trim();
    var m = /(?:panel|chart)\s*(?:pat(?:t(?:ern)?)?\s*)?([A-Z0-9]{1,3})$/i.exec(n);
    if (m) return m[1].toUpperCase();
    n = n.replace(/\s*\bchart\b\s*/i, ' ').trim();
    return n.length > 12 ? n.slice(0, 11) + '…' : n || '?';
  }

  function panelChip(panels) {
    var parts = [], said = [];
    (panels || []).forEach(function (q) {
      var s = panelShort(q.name);
      if (q.row >= 1) {
        parts.push(s + ' ' + q.row + (q.of ? '/' + q.of : ''));
        said.push(q.name + ' row ' + q.row + (q.of ? ' of ' + q.of : ''));
      } else {
        parts.push(s + ' row ?');
        said.push(q.name + ', row not known');
      }
    });
    // round 6 (knit-engine §16b): panels carried on from the part that placed them say so
    var from = (panels || []).map(function (q) { return q.fromPart; }).filter(Boolean)[0];
    return { text: parts.join(' · '), label: said.join('; ') + (from ? '; carried on from ' + from : ''), from: from || null };
  }

  /** "MC 3 · CC1 1 · ×17", from KnitChart.colourRuns (times = repeats in the row, or null). */
  function colourText(info, times) {
    if (!info) return '';
    var runs = info.repeat ? info.repeat.runs : info.runs;
    var s = runs.map(function (x) { return x.label + ' ' + x.n; }).join(' · ');
    if (info.repeat) s += times > 1 ? ' · ×' + times : ' · repeat';
    return s;
  }

  /* ---- the paint ---- */

  function removeMine(root) {
    if (!root) return;
    Array.prototype.slice.call(root.querySelectorAll('[' + MINE + ']')).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
  }

  function counterPaint(p, prt, host) {
    if (!host) return;
    var extra = host.extra;
    // (first, for every craft: a crochet project never keeps a knitting card in its DOM)
    removeMine(extra);
    removeMine(host.patternText);
    removeMine(host.patternTag);
    if (!p || p.craft !== CRAFT || !prt || typeof Store.sideInfo !== 'function') return;
    if (!extra || host.finished) return;
    var ri = safe(function () { return Store.repeatInfo(prt); }, null);
    if (!ri) return;
    var W = ri.patternRow;
    var word = wordOf(p, prt);
    var sr = safe(function () { return has(Store, 'shortRowInfo') ? Store.shortRowInfo(prt) : null; }, null);
    var si = !sr && has(Store, 'stretchInfo') ? safe(function () { return Store.stretchInfo(prt); }, null) : null;
    var li = !sr && has(Store, 'lineInfo') ? safe(function () { return Store.lineInfo(prt, W); }, null) : null;

    if (si) paintStretch(p, prt, si, word, host);
    if (li && li.via && li.shown && li.shown.text && li.shown !== li.line) {
      if (repeatTrusted(p, prt, si, li)) paintRepeat(p, prt, li, word, host);
      // not shown: the chips below read the sentence on screen, not the row behind it
      else li = { line: li.line, shown: li.line, via: null };
    }
    var chi = safe(function () { return Store.chartInfo(prt); }, null);
    if (chi) paintChart(p, prt, chi, word, host, W);
    if (chi && li && !li.via) paintChartWords(p, prt, chi, li, host);
    paintShaping(p, prt, si, li, word, host, W);
    paintCalc(p, prt, li, si, word, host, W);
    paintPastEnd(p, prt, si, word, host, W);
    // wave L (intarsia walk): past the last line and no stretch open, a length chip from a stretch already ended is not about this row
    if (!si && W > 1 && !safe(function () { return Store.lineForRow(prt, W); }, null)) {
      Array.prototype.slice.call(extra.querySelectorAll('.knit-until-chip')).forEach(function (n) { n.parentNode.removeChild(n); });
    }
    paintBefore(p, prt, li, word, host, W);
    paintPairOffer(p, prt, host, W);
    paintAlternatives(p, prt, host, W);
    paintMirror(p, prt, host, W);
    paintMarkerExtras(p, prt);
    paintTerms(p, prt, li, host, W);
    paintRowNote(p, prt, word, host, W);
    paintProseFirst(p, prt, li, word, host);
    paintPreSteps(p, prt, word, host);
    if (sr) paintShortRowWords(p, prt, sr, host);
    if (sr) paintShortRowEnd(p, prt, sr);

    // wave L: the first time an idea shows, one sentence says what it is (one at a time)
    var introAt = [
      ['stretch', extra.querySelector('.knit-stretch'), 'in'],
      ['shaping', extra.querySelector('.knit-shaping'), 'in'],
      ['repeat', host.patternTag && host.patternTag.querySelector('.knit-rep-tag'), 'top'],
      ['panels', extra.querySelector('.knit-panels-chip'), 'chart'],
      ['chart', extra.querySelector('.knit-chart-chip:not(.knit-panels-chip)'), 'chart'],
      ['markers', document.querySelector('#screen-project .knit-markers:not(.work-markers):not([hidden]) .knit-segments'), 'markers']
    ];
    for (var ia = 0; ia < introAt.length; ia++) {
      var it = introAt[ia];
      if (!it[1]) continue;
      var into = it[2] === 'in' ? it[1] : it[2] === 'markers' ? document.querySelector('#screen-project .knit-markers:not(.work-markers)') : extra;
      var shown = introOnce(it[0], prt, W, into, it[0] === 'repeat' ? 'New: “' + String(it[1].textContent || '').replace(/^\s*·\s*/, '') + '” says which time through the repeat you are on, and which of its ' + word + 's.' : null);
      if (shown) {
        if (it[2] === 'top') shown.classList.add('knit-intro-top');
        if (it[2] === 'chart') shown.classList.add('knit-intro-chart');
        break;
      }
    }

    // wave L (counter-ux §2): reference chips rank 7, so they fold behind "+N more"
    Array.prototype.forEach.call(extra.querySelectorAll('.knit-terms-chip, .knit-note-chip, .knit-yarn-chip, .knit-pickup-chip, .knit-mirror-chip, .knit-notread-chip'), function (n) { n.setAttribute('data-rank', '7'); });
    var any = false;
    for (var c = extra.firstChild; c; c = c.nextSibling) if (!c.hidden) any = true;
    extra.hidden = !any;
  }

  /* P1: the stretch card */
  /**
   * Wave L: a stretch's printed total that disagrees with the stitches already on
   * the needle when the stretch line changes nothing (saddle cardigan Back: "57 sts"
   * is the centre panel, the row has 67) is not shown — neither number is
   * presented as the stretch's end. Returns the count to show, or null.
   */
  function stretchCountShown(prt, si) {
    if (!si || !(si.count > 0)) return null;
    var before = si.start > 1 ? safe(function () { return Store.targetFor(prt, si.start - 1); }, null) : null;
    if (!(before > 0)) {
      var su = safe(function () { return Store.setupLine(prt); }, null);
      before = su && su.count > 0 ? su.count : null;
    }
    var text = String(si.line && si.line.text || '');
    var changes = /\b(?:inc(?:rease)?s?|dec(?:rease)?s?|m1[lr]?|k2tog|ssk|p2tog|k3tog|sk2p|cdd|yo|bind|cast|bo|co|evenly|kfb|pfb)\b/i.test(text);
    if (before > 0 && before !== si.count && !changes) return null;
    return si.count;
  }

  /**
   * Wave L (crochet-engine §1): the stretch card for ANY counter part whose
   * "work until it measures" stretches number on their own (knitting, or a crochet
   * project with rowPhases: `Store.isPhasePart(prt)`). js/app.js mounts it on the
   * crochet counter; knitting's own paint calls the same card.
   * host = { extra: the node the card goes in (first child), patternTag?: the pattern line's tag }
   * @returns {Element|null} the card (null: no stretch on this row, or not a phase part)
   */
  function paintStretchCard(p, prt, host) {
    if (!p || !prt || !host || !host.extra) return null;
    removeMine(host.extra);
    var phase = has(Store, 'isPhasePart') ? safe(function () { return Store.isPhasePart(prt); }, false) : p.craft === CRAFT;
    if (!phase || !has(Store, 'stretchInfo')) return null;
    if (has(Store, 'shortRowInfo') && safe(function () { return Store.shortRowInfo(prt); }, null)) return null;
    var si = safe(function () { return Store.stretchInfo(prt); }, null);
    if (!si) return null;
    var word = wordOf(p, prt);
    paintStretch(p, prt, si, word, host);
    var card = host.extra.querySelector('.knit-stretch');
    if (card && p.craft !== CRAFT) card.classList.add('stretch-card-crochet');
    return card;
  }

  function paintStretch(p, prt, si, word, host) {
    var shownCount = stretchCountShown(prt, si);
    if (shownCount !== si.count) { si = JSON.parse(JSON.stringify(si)); si.count = shownCount; }
    // round 4 (intarsia walk): a stitch gauge with no row gauge is said plainly
    var gg = p.craft === CRAFT ? safe(function () { return Store.gaugeOf(p); }, null) : null;
    if (si.absRow === undefined) { si = JSON.parse(JSON.stringify(si)); si.absRow = (prt.row || 0) + 1; }
    // round 6 (knit-engine §14): what of the piece the estimate already takes off lives on untilInfo
    if (si.estimate && !si.estimate.beforeWhy && has(Store, 'untilInfo')) {
      var uiB = safe(function () { return Store.untilInfo(prt); }, null);
      if (uiB && uiB.beforeWhy) { si = JSON.parse(JSON.stringify(si)); si.estimate.beforeWhy = uiB.beforeWhy; }
    }
    if (gg && gg.sts > 0 && !(gg.rows > 0) && !(gg.swatch && gg.swatch.rows > 0)) { si = JSON.parse(JSON.stringify(si)); si.noRowGauge = true; }
    // wave M (knit-engine §5): a row gauge is known, but the rows worked before row 1 are not: no estimate, no guess
    else if (gg && (gg.rows > 0 || (gg.swatch && gg.swatch.rows > 0)) && !(si.estimate && si.estimate.rows >= 1) && has(Store, 'untilInfo')) {
      var uiN = safe(function () { return Store.untilInfo(prt); }, null);
      if (uiN && uiN.kind === 'length' && uiN.rows === null) { si = JSON.parse(JSON.stringify(si)); si.noEstimate = true; }
    }
    var t = stretchText(si, word);
    if (host.patternTag) {
      host.patternTag.textContent = t.tag.charAt(0).toUpperCase() + t.tag.slice(1);
    }
    // the length chip said the same as the card, less well
    Array.prototype.slice.call(host.extra.querySelectorAll('.knit-until-chip')).forEach(function (n) { n.parentNode.removeChild(n); });
    var card = mine(mk('div', 'knit-stretch knit-stretch-' + si.state));
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', t.say);
    card.appendChild(mk('div', 'knit-stretch-title', t.title));
    // (a separator in the text only: counter-ux's slim copy of the button reads "measures <length> ·" from the card)
    var sep = mk('span', 'knit-sep', ' · ');
    sep.setAttribute('aria-hidden', 'true');
    card.appendChild(sep);
    if (t.sub) card.appendChild(mk('div', 'knit-stretch-sub', t.sub));
    var row = mk('div', 'knit-stretch-btns');
    if (si.state === 'open' || si.state === 'planned') {
      var worked = Math.max(0, (prt.row || 0) - si.start + 1);
      // a stretch that ends on a stitch count is not ended by measuring
      var endsK = si.line && si.line.stretch && si.line.stretch.parser && si.line.stretch.parser.ends;
      var goText = t.countEnd ? 'I have ' + t.countEnd + ' sts' : endsK && endsK.kind === 'chartEnd' ? 'I finished the chart' : 'I’m at the length';
      var go = btn('btn primary knit-stretch-go', goText, goText + ': end this stretch after its ' + worked + ' ' + word + (worked === 1 ? '' : 's') + ' worked');
      go.addEventListener('click', function (e) { e.stopPropagation(); endStretchChecked(p.id, prt.id, word); });
      row.appendChild(go);
    }
    // (round 5: not for a stretch that ends on a stitch count: its "estimate" read the count as a length)
    if (si.state === 'open' && si.estimate && si.estimate.rows >= 1 && !t.countEnd) {
      var use = btn('btn ghost knit-stretch-use', 'Use ≈ ' + si.estimate.rows,
        'Use the estimate: plan the stretch to end after about ' + si.estimate.rows + ' ' + word + 's');
      use.addEventListener('click', function (e) { e.stopPropagation(); useEstimateNow(p.id, prt.id, word); });
      row.appendChild(use);
    }
    if (si.state !== 'ended' && !t.countEnd && !(endsK && endsK.kind === 'chartEnd') && has(Store, 'addMeasurement')) {
      var meas = btn('btn ghost knit-stretch-measure', 'I measured', 'I measured: enter how long it is now');
      meas.addEventListener('click', function (e) { e.stopPropagation(); openMeasureSheet(p.id, prt.id); });
      row.appendChild(meas);
    }
    if (si.state !== 'open' && has(Store, 'reopenStretch')) {
      var re = btn('btn ghost knit-stretch-reopen', si.state === 'planned' ? 'Drop the plan' : 'Not at the length yet',
        si.state === 'planned' ? 'Take the planned end off this stretch' : 'Reopen this stretch');
      re.addEventListener('click', function (e) {
        e.stopPropagation();
        if (Store.reopenStretch(p.id, prt.id, si.key)) {
          C().fb && C().fb('tap');
          C().render();
          undoToast('Stretch open again');
        }
      });
      row.appendChild(re);
    }
    card.appendChild(row);
    // wave M (knit-engine §2): before the tap, say that ending here would end on the other side
    var es = si.state === 'open' && si.endSide && si.endSide.ok === false && si.endSide.wanted ? si.endSide : null;
    if (es && (es.wanted === 'rs' || es.wanted === 'ws')) {
      var sideName = es.wanted === 'ws' ? 'wrong-side (WS)' : 'right-side (RS)';
      card.appendChild(mk('div', 'knit-stretch-side', 'The pattern ends this on a ' + sideName + ' row: one more ' + word + ' first.'));
    }
    host.extra.insertBefore(card, host.extra.firstChild);
  }

  /** Every reversible action's toast goes through the shell's (ctx.undoToast: 6 s, a real 44 px Undo). */
  function undoToast(msg, undoFn) {
    var c = C();
    var fn = typeof undoFn === 'function' ? undoFn : function () { Store.undo(); c.render(); };
    if (c.announce) c.announce(msg);
    if (typeof c.undoToast === 'function') { c.undoToast(msg, fn); return; }
    if (c.toast) c.toast(msg, { actionText: 'Undo', onAction: fn });
  }

  /**
   * Round 5 (knitter tester #14, W14): "… ending with a WS row" and the last row worked
   * was a RS row: ask once before ending (End anyway / one more row). Flat rows with a
   * known side only; otherwise the stretch ends at once.
   * @returns {'rs'|'ws'|null} the side the stretch must end on, when its line says so
   */
  function stretchEndSide(si) {
    var t = String(si && si.line && si.line.text || '');
    var m = /\bending\s+(?:with|on|after)\s+(?:a|an)?\s*(RS|WS|right[- ]side|wrong[- ]side)\b/i.exec(t);
    if (!m) return null;
    return /^(rs|right)/i.test(m[1]) ? 'rs' : 'ws';
  }

  function endStretchChecked(projectId, partId, word) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    var si = prt ? safe(function () { return Store.stretchInfo(prt); }, null) : null;
    var want = stretchEndSide(si);
    var cur = prt && p.craft === CRAFT ? safe(function () { return Store.sideInfo(prt, p); }, null) : null;
    // the row being worked is on cur.side, so the last row worked was the other side
    var last = cur && !cur.inRound && (cur.side === 'rs' || cur.side === 'ws') ? (cur.side === 'rs' ? 'ws' : 'rs') : null;
    // wave M (knit-engine §2): the engine's own reading of the side, when it gives one
    var es = si && si.endSide;
    if (es && (es.wanted === 'rs' || es.wanted === 'ws')) {
      want = es.wanted;
      last = es.lastSide === 'rs' || es.lastSide === 'ws' ? es.lastSide : last;
    }
    var c = C();
    if (!want || !last || last === want || typeof c.confirmSheet !== 'function') return endStretchNow(projectId, partId, word);
    var W = { rs: 'right-side (RS)', ws: 'wrong-side (WS)' };
    c.confirmSheet({
      title: 'End on a ' + W[want] + ' row?',
      message: 'The pattern ends this stretch with a ' + W[want] + ' row; your last row was a ' + W[last] + ' row. ' +
        'Knit one more row first so the next instruction starts on the side it expects, or end it here anyway.',
      confirmText: 'End it anyway',
      cancelText: 'One more row first'
    }).then(function (yes) { if (yes) endStretchNow(projectId, partId, word); });
    return null;
  }

  function endStretchNow(projectId, partId, word) {
    if (!has(Store, 'endStretch')) return null;
    var res = Store.endStretch(projectId, partId);
    if (!res || res.event !== 'stretchEnd') return res;
    var c = C();
    if (c.fb) c.fb('row');
    c.render();
    var next = res.next && res.next.text ? String(res.next.text) : '';
    // counter-ux: the toast names the next row, it does not carry its whole text (the line shows it)
    var nlab = /^\s*([A-Z][A-Za-z ]{2,24}?)\s*:/.exec(next);
    var nrow = res.end >= 1 ? (word || 'row') + ' ' + (res.end + 1) : '';
    var msg = 'Stretch done: ' + res.rows + ' ' + (word || 'row') + (res.rows === 1 ? '' : 's') + (nrow ? '. Next: ' + nrow + (nlab && !/^(?:rows?|rnds?|rounds?|next)\b/i.test(nlab[1]) ? ' (' + nlab[1].trim() + ')' : '') : '');
    // wave M (knit-engine §2): ended after a row of the other side (kept, never blocked): said once, with Undo
    var ws = res.wrongSide;
    if (ws && (ws.wanted === 'rs' || ws.wanted === 'ws')) {
      var S2 = function (s) { return s === 'ws' ? 'WS' : s === 'rs' ? 'RS' : '?'; };
      msg = 'Stretch done after ' + (word || 'row') + ' ' + ws.row + ', a ' + S2(ws.got) + ' ' + (word || 'row') +
        '; the pattern ends it on a ' + S2(ws.wanted) + ' ' + (word || 'row') + '. Work one more, or Undo.';
    }
    // wave L (shell-ux §11): a long stretch finished is a milestone, marked the shell's way
    // (its celebration, buzz and one announcement); the Undo toast still follows
    if (res.rows >= 40 && typeof c.milestone === 'function') {
      var pp = Store.project(projectId);
      try { c.milestone({ kind: 'stretch', text: res.rows + ' ' + (word || 'row') + 's in one stretch: done!', project: pp, part: pp ? Store.part(pp, partId) : null, n: res.rows, celebrate: 'piece' }); } catch (eM) { /* the toast says it */ }
    }
    undoToast(msg);
    return res;
  }

  /**
   * Wave L (shell-ux §11): the counter's milestones in a knitter's words.
   * ev = { kind: 'piece'|'part'|'group'|'project'|'stretch', part?, name?, n?, of?, next? }
   * @returns {string|null} null = the shell's own words
   */
  function milestone(ev) {
    if (!ev) return null;
    var nm = String(ev.name || (ev.part && ev.part.name) || '').trim();
    var next = ev.next ? String(ev.next.name || ev.next || '').trim() : '';
    if (ev.kind === 'stretch') return null;
    if (ev.kind === 'part' || ev.kind === 'piece') {
      if (/\bheel\s*(?:turn|turning)\b|\bturn(?:ing)?\s+(?:the\s+)?heel\b/i.test(nm)) return 'Heel turned!' + (next ? ' On to the ' + next.toLowerCase() + '.' : '');
      if (/\bheel\s*flap\b/i.test(nm)) return 'Heel flap done!' + (next ? ' Next: ' + next.toLowerCase() + '.' : ' Time to turn the heel.');
      if (/\btoe\b/i.test(nm) && ev.kind === 'part') return 'Toe done!' + (next ? ' Next: ' + next.toLowerCase() + '.' : '');
      if (/\bsleeves?\b/i.test(nm) && ev.of >= 2 && ev.kind === 'piece') {
        return ev.n >= ev.of ? 'Both sleeves done!' : 'Sleeve ' + ev.n + ' of ' + ev.of + ' done: on to the second sleeve.';
      }
      if (/\bsocks?\b/i.test(nm) && ev.of >= 2 && ev.kind === 'piece') {
        return ev.n >= ev.of ? 'A pair of socks!' : 'Sock ' + ev.n + ' done: one more and they are a pair.';
      }
      if (/\b(?:back|front|body|yoke)\b/i.test(nm) && ev.kind === 'part') return nm + ' done!' + (next ? ' Next: ' + next + '.' : '');
    }
    if (ev.kind === 'project') return 'Off the needles!';
    return null;
  }

  function useEstimateNow(projectId, partId, word) {
    if (!has(Store, 'useStretchEstimate')) return null;
    var res = Store.useStretchEstimate(projectId, partId);
    if (!res) return null;
    C().render();
    undoToast('Planned: the stretch ends after ' + res.of + ' ' + (word || 'row') + 's. Measure to be sure.');
    return res;
  }

  /** ⋯ → switch an older project to stretch numbering (one Undo). */
  function askRowPhases(projectId) {
    var c = C();
    if (typeof c.confirmSheet !== 'function') return;
    c.confirmSheet({
      title: 'Number stretches as their own rows?',
      message: 'A “work until it measures …” line becomes a stretch: you knit it until you tap “I’m at the length”, ' +
        'and the rows after it are numbered from there. Your rows done stay as they are. Undo switches it back.',
      confirmText: 'Switch it on',
      cancelText: 'Not now'
    }).then(function (yes) {
      if (!yes) return;
      if (Store.setRowPhases(projectId, true)) { c.render(); undoToast('Stretches are numbered on their own now'); }
    });
  }

  /* P10: "I measured" */
  function openMeasureSheet(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    if (!prt || !has(Store, 'addMeasurement')) return;
    var c = C();
    var mi = has(Store, 'measureInfo') ? safe(function () { return Store.measureInfo(prt); }, null) : null;
    var g = safe(function () { return Store.gaugeOf(p); }, null) || {};
    var unit = (mi && mi.unit) || g.unit || settings().unit;
    var input, seg;
    c.openSheet({
      subject: projectId,
      title: 'I measured',
      cls: 'sheet-knit-measure',
      build: function (body) {
        input = document.createElement('input');
        input.type = 'number';
        input.inputMode = 'decimal';
        input.step = 'any';
        input.min = '0';
        input.placeholder = unit === 'in' ? '14' : '35';
        input.className = 'knit-measure-input';
        seg = c.segmented([{ id: 'cm', label: 'cm' }, { id: 'in', label: 'in' }], unit === 'in' ? 'in' : 'cm', function () {});
        seg.node.setAttribute('aria-label', 'Measured in');
        var w = mk('div', 'row-flex knit-measure-row');
        w.appendChild(input);
        w.appendChild(seg.node);
        body.appendChild(c.field('How long is it now?', w,
          'After ' + prt.row + ' ' + wordOf(p, prt) + 's. Measure flat, from where the pattern says.'));
        if (mi && mi.pairs && mi.pairs.length) {
          var list = mk('div', 'knit-measure-list');
          list.appendChild(mk('div', 'field-label', 'Measured before'));
          mi.pairs.slice(-5).forEach(function (m) {
            list.appendChild(mk('div', 'knit-measure-item', frac(m.value) + ' ' + unitWord(m.unit) + ' after ' + m.row + ' ' + wordOf(p, prt) + 's'));
          });
          body.appendChild(list);
        }
        body.appendChild(mk('div', 'field-hint', 'The app works out the ' + wordOf(p, prt) + 's left from this (≈). It never changes your gauge without asking.'));
        setTimeout(function () { try { input.focus(); } catch (e) { /* ignore */ } }, 50);
      },
      footer: [
        { text: 'Cancel', cls: 'btn ghost', onClick: function (api) { api.close(); } },
        {
          text: 'Save', cls: 'btn primary', onClick: function (api) {
            var v = parseFloat(String(input.value).replace(',', '.'));
            if (!(v > 0)) { c.toast('Type how long it is, e.g. ' + (seg.get() === 'in' ? '14' : '35')); return; }
            api.close();
            measured(projectId, partId, v, seg.get());
          }
        }
      ]
    });
  }

  /** After "I measured": what it means, and the gauge as a question. */
  function measured(projectId, partId, value, unit) {
    var c = C();
    var res = Store.addMeasurement(projectId, partId, value, unit);
    if (!res) { c.toast('That measurement could not be saved'); return null; }
    var p = Store.project(projectId);
    var prt = Store.part(p, partId);
    var word = wordOf(p, prt);
    c.render();
    var msg = 'Saved ' + frac(value) + ' ' + unit;
    if (res.atLength) msg += '. That is the length: tap “I’m at the length”';
    else if (res.rowsLeft !== null && res.rowsLeft !== undefined) msg += '. About ' + res.rowsLeft + ' ' + word + (res.rowsLeft === 1 ? '' : 's') + ' to go';
    if (res.replanned) msg += ' (the planned end moved to ' + word + ' ' + res.endRow + ')';
    undoToast(msg);
    // (a crochet project's length gauge is the pattern's own (Project.lengthGauge): no knitting gauge offer)
    var off = p && p.craft === CRAFT ? res.gaugeOffer : null;
    if (off && off.rows > 0 && typeof c.confirmSheet === 'function') {
      c.confirmSheet({
        title: 'Use your row gauge?',
        message: 'Your measurements come to ' + frac(off.rows) + ' ' + word + 's over ' + frac(off.over) + ' ' + unitWord(off.unit) +
          (off.was ? ' (the gauge in use says ' + frac(off.was) + ')' : '') + '. Use ' + frac(off.rows) +
          ' as your row gauge on this project? The ≈ estimates will follow it.',
        confirmText: 'Use it',
        cancelText: 'Not now'
      }).then(function (yes) {
        if (!yes) return;
        Store.setGauge(projectId, { swatch: { rows: off.rows } });
        c.render();
        undoToast('Row gauge set to ' + frac(off.rows) + ' over ' + frac(off.over) + ' ' + unitWord(off.unit));
      });
    }
    return res;
  }

  /**
   * knit-audit: show a resolved row only when it can be right. A "Cont in pat
   * until …" stretch resolved to ONE row (boyfriend Front: "4th row: P0 …" on
   * every row, RS rows too) is a wrong instruction; so is a row whose printed
   * side is not the side being worked. Then the pattern's own sentence stays.
   */
  function repeatTrusted(p, prt, si, li) {
    if (si && !(li.n >= 2)) return false;
    var tx = String(li.shown.text || '');
    // a round that places the markers or casts on is a set-up, never the one a
    // "rep Inc rnd every other rnd" repeats (Time Traveler toe: it named the
    // marker set-up round as "rnd 1 of 2" of every repeat)
    if (li.cycle >= 2 && /\b(?:pm|place\s+(?:a\s+)?markers?|cast\s+on|co)\b/i.test(tx)) return false;
    // nor is a short row ("… and turn") the plain round of a round repeat
    // (Sandnes raglan: "Work and turn 2 sts pass previous turning …" as rnd 1 of 2)
    if (wordOf(p, prt) === 'rnd' && /\bturn(?:ing)?\b|\bshort[- ]rows?\b/i.test(tx) && !/\bturn(?:ing)?\b|\bshort[- ]rows?\b/i.test(String(li.via && li.via.text || ''))) return false;
    var m = /^\s*(?:[^:]{0,40}:\s*)?\(\s*(RS|WS|right side|wrong side)\s*\)/i.exec(tx) ||
      /^\s*(?:rows?|rnds?)\s+\d+[^:(]{0,12}\(\s*(RS|WS|right side|wrong side)\s*\)/i.exec(tx);
    var side = sideFor(p, prt);
    if (m && (side === 'rs' || side === 'ws')) {
      var printed = /^(rs|right side)$/i.test(m[1]) ? 'rs' : 'ws';
      if (printed !== side) return false;
    }
    return true;
  }

  /* P2: the resolved row first, the repeat sentence under it */
  function paintRepeat(p, prt, li, word, host) {
    var pt = host.patternText;
    if (!pt) return;
    // its own "Rnds 2-6:" label would name rows you are not on; a named
    // label ("Dec rnd:") stays
    var shown = stripRowLabel(String(li.shown.text));
    var c = C();
    while (pt.firstChild) pt.removeChild(pt.firstChild);
    if (typeof c.fillSizeMarked === 'function') {
      var holder = mk('span', 'knit-shown');
      c.fillSizeMarked(holder, shown, prt, p);
      pt.appendChild(holder);
    } else {
      pt.appendChild(document.createTextNode(shown));
    }
    var via = mine(mk('span', 'knit-via', String(li.via.text)));
    pt.appendChild(via);
    var where = repeatText(li, word);
    if (where && host.patternTag) {
      host.patternTag.appendChild(mine(mk('span', 'knit-rep-tag', ' · ' + where)));
    }
  }

  /*
   * Wave M (knit-engine §3; lace shawl walk): a line that only says which stitch pattern to follow
   * ("Repeat Diamond Pattern One Twice, then …", "Continue to follow Border Pattern …") is not the
   * row: the row is "Diamond Two, row 4 of 20". Its own words (`chartInfo.text`: the pattern's
   * definition, or the chart written out) go first, the sentence under them, as for a repeat (P2).
   * On a small phone the chart chip sits below the stitch button; this keeps the row on screen.
   */
  function paintChartWords(p, prt, chi, li, host) {
    var pt = host.patternText;
    if (!pt || !chi || !chi.text || !(chi.row >= 1) || !li || !li.pattern || li.k !== chi.row) return;
    if (String(li.pattern).toLowerCase() !== String(chi.name || '').toLowerCase()) return;
    var line = li.line || li.shown;
    var sentence = String(line && line.text || pt.textContent || '');
    if (!sentence) return;
    var side = sideFor(p, prt);
    // round 3 (knit-engine §6): the pattern's printed words stand as printed; only the app's own
    // writing-out of a chart it read is tidied (and labelled below)
    var printed = chi.textSource === 'pattern';
    var words = printed ? String(chi.text).trim() : chartWords(String(chi.text), side);
    // the row's edge stitches and how many times the chart goes across, from the part's own
    // set-up row ("Sl1, k3, pm, * … * repeat … 5 times, pm, k4 (108 stitches)"), only when they add up
    // round 5 (lace rows 249-266): the frame may be printed in another part (the end border's, in
    // Part 1), and is used only when it adds up to this row's own count; when none does, the printed
    // words stand and their count is named as one repeat's, never left looking like the whole row
    var rowTotal = safe(function () { return Store.currentTarget(prt); }, null);
    var fr = rowFrame(prt, chartWidth(chi), side, p, rowTotal);
    var oneRep = null;
    if (!fr) {
      var mr = /\((\d+)\s*(?:sts?|stitches)\)\.?\s*$/i.exec(words);
      if (mr && Number(mr[1]) === chartWidth(chi) && rowTotal !== Number(mr[1])) oneRep = Number(mr[1]);
    }
    // (round 4: the printed row's own "(14 sts)." is one repeat's count: not inside "[…] ×8")
    if (fr) words = fr.before + '[' + words.replace(/\s*\(\d+\s*(?:sts?|stitches)\)\.?\s*$/i, '').replace(/\.\s*$/, '') + '] ×' + fr.times + fr.after;
    var c = C();
    while (pt.firstChild) pt.removeChild(pt.firstChild);
    // which pattern and row go in the tag (in place of "58 of 264": the counter shows that), so the
    // two lines the line has on a phone hold the stitches
    var lead = chi.name + ' row ' + chi.row + (chi.of ? ' of ' + chi.of : '');
    // knit-engine §3: which time through it ("Diamond One, 2nd of 2"); not for one working
    if (li.of >= 2 && li.cycle >= 1 && li.cycle <= li.of) lead = chi.name + ', ' + ordinal(li.cycle) + ' of ' + li.of + ' · row ' + chi.row + (chi.of ? ' of ' + chi.of : '');
    if (host.patternTag) {
      var run = host.patternTag.querySelector('.pline-run');
      if (run) run.textContent = ' · ' + lead;
      else host.patternTag.appendChild(mine(mk('span', 'knit-rep-tag knit-chart-tag', ' · ' + lead)));
    }
    var holder = mk('span', 'knit-shown knit-chart-words');
    holder.appendChild(document.createTextNode(words));
    if (oneRep) holder.appendChild(mk('span', 'knit-chart-src knit-one-rep', ' (' + oneRep + ' sts is one repeat: work it across the row' + (rowTotal >= 1 ? ', ' + rowTotal + ' sts in all' : '') + ')'));
    // honest: words the app wrote out from a chart it read are its reading, not the page's
    if (!printed) holder.appendChild(mk('span', 'knit-chart-src', ' (written out from the chart by the app)'));
    pt.appendChild(holder);
    var via = mine(mk('span', 'knit-via', sentence));
    if (typeof c.fillSizeMarked === 'function') { via.textContent = ''; c.fillSizeMarked(via, sentence, prt, p); }
    pt.appendChild(via);
    // the app's own reading of the chart for the same row (`chartText`), offered under the printed
    // words, one tap away, and always called the app's
    if (printed && chi.chartText && host.extra) {
      var alt = mine(document.createElement('details'));
      alt.className = 'knit-chart-alt';
      alt.appendChild(mk('summary', '', 'From the chart (the app’s reading)'));
      alt.appendChild(mk('div', 'knit-chart-alt-text', chartWords(String(chi.chartText), side)));
      alt.setAttribute('data-rank', '7');
      host.extra.appendChild(alt);
    }
  }

  function chartWidth(chi) {
    var ch = chi && (chi.chart || (chi.page && chi.page.chart));
    return ch && ch.cols >= 1 ? ch.cols : null;
  }

  /** Stitches a piece of a row works: "Sl1, k3, sm" → 4 (markers count none). */
  function edgeSts(s) {
    var n = 0;
    String(s).split(/\s*,\s*/).forEach(function (bit) {
      var m = /^(?:k|p|sl|k1tbl|p1tbl)(\d*)$/i.exec(bit.trim());
      if (m) n += m[1] ? Number(m[1]) : 1;
      else if (bit.trim() && !/^(?:pm|sm|place marker|slip marker)$/i.test(bit.trim())) n = NaN;
    });
    return n;
  }

  /**
   * Wave M (lace shawl walk): the frame of a row worked across in a stitch pattern, read off the
   * part's own numbered row "Row 1 (RS): Sl1, k3, pm, * … * repeat between stars for pattern 5 times,
   * pm, k4 (108 stitches)". Returned only when its edges + times × the chart's width = its count.
   * @returns {{before: string, after: string, times: number}|null}
   */
  function rowFrame(prt, width, side, p, total) {
    if (!(width >= 1)) return null;
    function linesOf(q) {
      var ls = safe(function () { return Store.linesFor(q); }, null);
      if (ls && !Array.isArray(ls)) ls = ls.lines;
      return Array.isArray(ls) ? ls : [];
    }
    // this part's own set-up rows first (rows 1-4), then (round 5) the other parts', where the same
    // chart may be framed in full: the lace shawl's end border is framed only in Part 1, rows 1-2
    var sources = [{ lines: linesOf(prt), own: true }];
    ((p && p.parts) || []).forEach(function (q) { if (q && q.id !== prt.id) sources.push({ lines: linesOf(q), own: false }); });
    for (var s = 0; s < sources.length; s++) {
      var got = frameIn(sources[s].lines, sources[s].own, width, side, total);
      if (got) return got;
    }
    return null;
  }

  function frameIn(lines, own, width, side, total) {
    var re =/^\s*(?:rows?\s+\d+\s*(?:\((RS|WS)\))?\s*:\s*)?(.*?)\*\s*[^*]+?\s*\*\s*(?:repeat|rep)\b[^,]*?(\d+)\s+times\s*,\s*(.*?)\s*\(\s*(\d+)\s+(?:stitches|sts)\s*\)/i;
    var best = null;
    for (var i = 0; i < lines.length && i < (own ? 12 : 80); i++) {
      var l = lines[i];
      if (!l || (own && (!(l.row >= 1) || l.row > 4))) continue;
      var m = re.exec(String(l.text || ''));
      if (!m) continue;
      var before = m[2].replace(/[\s,]+$/, ''), after = m[4].replace(/^[\s,]+|[\s.]+$/g, ''), times = Number(m[3]), tot = Number(m[5]);
      if (!(times >= 1) || edgeSts(before) + edgeSts(after) + times * width !== tot) continue;
      // a frame for another count is not this row's (Part 2's border is on 114, not the diamonds' 108)
      if (total >= 1 && tot !== total) continue;
      var fr = { before: before.replace(/\bpm\b/gi, 'sm') + ', ', after: ', ' + after.replace(/\bpm\b/gi, 'sm'), times: times };
      var ls = m[1] ? m[1].toLowerCase() : null;
      if (!best || (ls && ls === side)) best = fr;
      if (ls && ls === side) break;
    }
    return best;
  }

  function ordinal(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  /** A chart key named for both sides ("RS: k; WS: p") reads as this row's side; in rounds, as RS. */
  function chartWords(text, side) {
    return String(text).replace(/\bRS:\s*([a-z0-9-]+)\s*;\s*WS:\s*([a-z0-9-]+)/gi, function (all, rs, ws) {
      if (side === 'ws') return ws;
      if (side === 'rs' || side === null) return rs;
      return all;
    })
      // round 3 (lace shawl Border row 4: "WS: k 14 times"): a key named for this row's side only
      .replace(/^\s*(RS|WS):\s*/i, function (all, s) { return !side || s.toLowerCase() === side ? '' : all; })
      // written as the page writes it: "k 4 times" → "k4", a lone "k" → "k1" (Diamond Two row 3)
      .replace(/\b([kp]) (\d+) times\b/gi, '$1$2')
      .replace(/(^|,\s*|:\s*)([kp])(?=\s*(?:,|$))/gi, '$1$21');
  }

  /** "Rnds 2-6: Knit." → "Knit."; "Row 3 (RS): K2" → "K2"; "Dec rnd: K2tog" stays. */
  function stripRowLabel(t) {
    var m = /^\s*(?:rows?|rnds?|rounds?)\s+\d+(?:\s*(?:[-–—]|to|,|&|and)\s*\d+)*\s*(?:\((?:rs|ws|right side|wrong side)\))?\s*[:.]\s*/i.exec(t);
    return m && m[0].length < t.length ? t.slice(m[0].length) : t;
  }

  var lastChartSay = {};   // part id → 'id:row' the chart row was last said for

  /* P3 / P4 / P11: the chart chip, the panel stack, the strip, the colours */
  function paintChart(p, prt, chi, word, host, W) {
    var extra = host.extra;
    var old = extra.querySelector('.knit-chart-chip');
    var panels = Array.isArray(chi.panels) ? chi.panels : null;
    var label, text;
    if (panels && panels.length >= 2) {
      var pc = panelChip(panels);
      text = '▦ ' + pc.text;
      label = pc.label + '. Open the charts';
    } else if (old) {
      text = old.textContent;
      label = old.getAttribute('aria-label') || text;
      if (chi.row === null && chi.panels && chi.panels.length === 1 && chi.continued) {
        text = '▦ ' + chi.name + ' · row ?';
        label = chi.name + ', row not known. Open the chart';
      }
      // wave L (colour yoke walk): a "name" that is a piece of the sentence
      // ("even until 16 rnds of", "Chart is") and no chart kept under it: say "Chart"
      if (!chi.page && /\b(?:until|even|is|are|complete|of|the)\b|^chart\s+(?:is|are)\b/i.test(String(chi.name || ''))) {
        text = '▦ Chart' + (chi.row ? ' · row ' + chi.row + (chi.of ? ' of ' + chi.of : '') : '');
        label = 'Chart' + (chi.row ? ' row ' + chi.row : ', row not known') + '. Open the charts';
      }
    } else {
      return;
    }
    var chip = mine(btn('knit-chip knit-chart-chip' + (panels && panels.length >= 2 ? ' knit-panels-chip' : ''), text, label));
    chip.addEventListener('click', function (e) {
      e.stopPropagation();
      // no chart kept under this name: the list of the charts that were kept
      if (!chi.page && !chi.text && !chi.chart && chartEntries(p.id).length) openChartList(p.id); else openChartSheet(p.id, prt.id);
    });
    if (old) { old.parentNode.replaceChild(chip, old); }
    else extra.appendChild(chip);
    // wave L (screen reader): when the row moves on, say where the band is now, once
    var sayKey = prt.id + ':' + (prt.row || 0);
    if (chi.row && lastChartSay[prt.id] !== undefined && lastChartSay[prt.id] !== sayKey && host.hook) {
      var sd = sideFor(p, prt);
      var sayTxt = (chi.panels && chi.panels.length >= 2 ? panelChip(chi.panels).label : chi.name + ', row ' + chi.row + (chi.of ? ' of ' + chi.of : '')) +
        (sd === 'ws' ? ', read left to right' : sd === 'rs' || sd === null ? ', read right to left' : '');
      setTimeout(function () { var c = C(); if (c.announce) c.announce(sayTxt); }, 700);
    }
    lastChartSay[prt.id] = sayKey;

    var ch = chi.page && chi.page.chart ? chi.page.chart : chi.chart && chi.chart.cells ? chi.chart : null;
    var KC = window.KnitChart;
    if (!ch || !KC || !chi.row) return;
    var side = sideFor(p, prt);
    // P11: colours of this row
    if (typeof KC.colourRuns === 'function') {
      var cr = safe(function () { return KC.colourRuns(ch, chi.row, side); }, null);
      if (cr && cr.colours.length) {
        var target = safe(function () { return Store.currentTarget(prt); }, null);
        var times = cr.repeat && target && cr.repeat.width ? Math.round(target / cr.repeat.width) : null;
        if (times && Math.abs(times * cr.repeat.width - target) > cr.repeat.width) times = null;
        // round 7 (Northern hat): a chart with no repeat box, as wide as a whole fraction of the round
        // (30 sts on 120) is worked that many times around: say "×4"
        var wholeTimes = !cr.repeat && target > 0 && ch.cols >= 2 && target % ch.cols === 0 && target / ch.cols >= 2 ? target / ch.cols : null;
        var box = mine(mk('div', 'knit-colours'));
        box.setAttribute('role', 'note');
        var strip = mk('span', 'knit-colour-runs', colourText(cr, times) + (wholeTimes ? ' · ×' + wholeTimes + ' around' : ''));
        box.appendChild(strip);
        var tail = [];
        if (cr.longestFloat && cr.longestFloat.n >= 2) {
          tail.push('longest float ' + cr.longestFloat.n + (cr.longestFloat.n >= 5 ? ': catch it' : ''));
        }
        if (!cr.repeat && side !== null && cr.runs.length >= 2) {
          tail.push(cr.runs.length + ' blocks (' + cr.bobbins.join(', ') + ') if worked with bobbins');
        }
        if (cr.unknown) tail.push(cr.unknown + ' cell' + (cr.unknown === 1 ? '' : 's') + ' not read (?)');
        if (tail.length) box.appendChild(mk('span', 'knit-colour-more', ' · ' + tail.join(' · ')));
        box.setAttribute('aria-label', 'Colours this ' + word + ': ' + box.textContent.replace(/×/g, 'times '));
        extra.appendChild(box);
      }
    }
    // P11: the key's printed colours as the project's yarn colours (one tap, Undo)
    var kc = typeof KC.keyColours === 'function' ? safe(function () { return KC.keyColours(ch); }, []) : [];
    var fresh = kc.filter(function (x) { return x.hex && has(Store, 'setYarnColor') && !safe(function () { return Store.hasYarnColor(p, x.label); }, true); });
    // knit-audit / wave L: offered on the chart's first row (and always in the chart
    // sheet), not on all 84 rounds of a stranded leg
    var firstRow = (ch.startRow != null ? ch.startRow : 1);
    if (fresh.length && (chi.row <= firstRow || (prt.row || 0) <= 1)) {
      var yb = mine(btn('knit-chip knit-yarn-chip', '🎨 Use the chart’s colours (' + fresh.map(function (x) { return x.label; }).join(', ') + ')',
        'Use the colours printed in the chart key as this project’s yarn colours: ' + fresh.map(function (x) { return x.label; }).join(', ')));
      fresh.forEach(function (x) {
        var sw = mk('span', 'knit-yarn-sw');
        sw.style.background = x.hex;
        sw.setAttribute('aria-hidden', 'true');
        yb.appendChild(sw);
      });
      yb.addEventListener('click', function (e) {
        e.stopPropagation();
        var n = 0;
        fresh.forEach(function (x) { if (Store.setYarnColor(p.id, x.label, x.hex)) n++; });
        var c = C();
        c.render();
undoToast('Yarn colours set from the chart key', function () { for (var i = 0; i < n; i++) Store.undo(); c.render(); });
      });
      extra.appendChild(yb);
    }
    // P4: the thin strip, shown in working mode (css hides it on the counter)
    var svg = safe(function () { return chartStripSvg(ch, chi.row, side, prt.stitch); }, null);
    if (svg) extra.appendChild(mine(svg));
  }

  /** 'rs' | 'ws' | null (in the round) for the row being worked; undefined = let the chart say. */
  function sideFor(p, prt) {
    var si = safe(function () { return Store.sideInfo(prt, p); }, null);
    if (!si) return undefined;
    if (si.inRound) return null;
    if (si.side === 'rs' || si.side === 'ws') return si.side;
    // knit-audit: side unknown on a part whose lines are all rounds (Time Traveler's
    // Foot: "Next rnd …", "Cont in patt") — read a chart right to left, not
    // "left to right (WS)" because the chart row number is even
    return partInRounds(prt) ? null : undefined;
  }

  /** The part's text speaks of rounds and never of RS / WS rows. */
  function partInRounds(prt) {
    var t = String(prt && prt.patternText || '');
    if (prt && prt.rowWord === 'rnd') return true;
    return /\b(?:rnds?|rounds?)\b/i.test(t) && !/\b(?:RS|WS|right side|wrong side)\b|\brows?\s+\d/i.test(t.replace(/\b(?:Row|Rows)\s+\d+(?:\s*[-–]\s*\d+)?\s+of\s+(?:the\s+)?[A-Z][\w ]{0,20}chart\b/gi, ''));
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  /** The current row ± 2 of a read chart, drawn from its cells (an SVG survives the HUD's clone). */
  function chartStripSvg(ch, rowNo, side, stitches) {
    var KC = window.KnitChart;
    if (!ch || !Array.isArray(ch.cells) || !ch.cells.length || typeof KC.rowBand !== 'function') return null;
    var band = KC.rowBand(ch, rowNo);
    if (!band || band.unit !== 'pt') return null;
    var R = band.r, cols = ch.cols || ch.cells[0].length;
    var lo = Math.max(0, R - 2), hi = Math.min(ch.cells.length - 1, R + 2);
    var n = hi - lo + 1, cell = 10;
    var done = safe(function () { return KC.doneCols(ch, rowNo, side, stitches); }, null);
    var doneSet = {};
    if (done) done.cols.forEach(function (c) { doneSet[c] = true; });
    var svg = svgEl('svg', { viewBox: '0 0 ' + (cols * cell) + ' ' + (n * cell), preserveAspectRatio: 'xMidYMid meet', 'class': 'knit-chart-strip', role: 'img' });
    var colourCls = {}, fills = {};
    if (typeof KC.keyColours === 'function') safe(function () { return KC.keyColours(ch); }, []).forEach(function (x) { if (x.hex) fills[x.label] = x.hex; });
    var palette = 0;
    for (var r = hi; r >= lo; r--) {
      var y = (hi - r) * cell;
      var row = ch.cells[r] || [];
      for (var c = 0; c < cols; c++) {
        if (row[c] == null) continue;
        var e = null;
        for (var i = 0; i < (ch.legend || []).length; i++) if (ch.legend[i].sym === row[c]) { e = ch.legend[i]; break; }
        var col = KC.colourOf ? KC.colourOf(e) : null;
        var cls = 'kcs-cell';
        if (col) {
          if (colourCls[col] === undefined) colourCls[col] = palette++ % 4;
          cls += ' kcs-c' + colourCls[col];
        } else if (!e || e.kind === 'unknown') cls += ' kcs-unk';
        else if (e.kind === 'nostitch') cls += ' kcs-none';
        else if (e.stitch && e.stitch !== 'k') cls += ' kcs-sym';
        if (r === R) cls += ' kcs-now';
        if (r === R && doneSet[c]) cls += ' kcs-done';
        var rect = svgEl('rect', { x: c * cell + 0.5, y: y + 0.5, width: cell - 1, height: cell - 1, 'class': cls });
        // the colour the key prints, when it was read (an inline style wins over the theme's stand-in)
        if (col && fills[col]) rect.style.fill = fills[col];
        svg.appendChild(rect);
      }
    }
    var yb = (hi - R) * cell;
    ['kcs-band-out', 'kcs-band-mid', 'kcs-band'].forEach(function (cl) {
      svg.appendChild(svgEl('rect', { x: 0.5, y: yb + 0.25, width: cols * cell - 1, height: cell - 0.5, 'class': cl }));
    });
    var t = svgEl('title', {});
    var step = ch.rowStep || 1, first = ch.startRow != null ? ch.startRow : 1;
    t.textContent = 'Chart rows ' + (first + lo * step) + ' to ' + (first + hi * step) + ', row ' + rowNo + ' highlighted';
    svg.insertBefore(t, svg.firstChild);
    svg.setAttribute('aria-label', t.textContent);
    return svg;
  }

  /* P6: "at the same time" */
  function shapingText(res, row) {
    if (!res || !res.readable || !Array.isArray(res.schedule) || !res.schedule.length || !(row >= 1)) return null;
    var entry = null, i;
    for (i = 0; i < res.schedule.length; i++) if (res.schedule[i].row === row) { entry = res.schedule[i]; break; }
    if (!entry) return null;
    var names = [];
    res.clauses.forEach(function (cl) { var w = cl.what || 'shaping'; if (names.indexOf(w) < 0) names.push(w); });
    var lines = names.map(function (w) {
      var total = 0, every = null, op = null;
      res.clauses.forEach(function (cl) {
        if ((cl.what || 'shaping') !== w) return;
        total = cl.times === null || total === null ? null : total + cl.times;
        every = every || cl.every;
        op = op || cl.op;
      });
      var here = entry.changes.some(function (x) { return x.what === w; });
      var done = entry.done && entry.done[w] ? entry.done[w] : 0;
      // the next row this shaping falls on
      var inRows = null;
      if (!here) {
        for (i = 0; i < res.schedule.length; i++) {
          var s = res.schedule[i];
          if (s.row > row && s.changes.some(function (x) { return x.what === w; })) { inRows = s.row - row; break; }
        }
      }
      var name = w.charAt(0).toUpperCase() + w.slice(1);
      var opWord = op === 'inc' ? 'inc' : op === 'bo' ? 'bind off' : 'dec';
      return {
        what: w, here: here, done: done, total: total,
        text: name + ' ' + (here ? opWord + ' ✓' : '—') + ' · ' + done + ' of ' + (total === null ? '?' : total) +
          (inRows ? ' · ' + opWord + ' ' + (inRows === 1 ? 'next row' : 'row in ' + inRows) : '')
      };
    });
    var say = 'This row: ' + lines.map(function (l) { return l.what + (l.here ? ' yes' : ' no'); }).join(', ');
    return { lines: lines, count: entry.count, say: say };
  }

  function paintShaping(p, prt, si, li, word, host, W) {
    var K = window.Knits;
    var line = li ? li.line : safe(function () { return Store.lineForRow(prt, W); }, null);
    // wave L (E19, knit-engine §2): an AT THE SAME TIME block numbered by the store
    var bs = line ? blockSchedule(line) : null;
    if (bs) {
      var k = W - line.block.start + 1;
      var st0 = shapingText(bs, k);
      if (st0) paintShapingCard(host, word, k, bs.rows, st0, line.countWhy);
      return;
    }
    if (!K || typeof K.shaping !== 'function') return;
    if (!line || !line.text || !/\bat\s+the\s+same\s+time\b|\bevery\s+(?:following\s+)?(?:\d+|alt|other|rs|ws|4th|6th|8th|\d+(?:st|nd|rd|th))\b/i.test(line.text)) return;
    var startRow = si ? si.start : (line.row >= 1 ? line.row : null);
    if (!(startRow >= 1)) return;
    var before = safe(function () { return Store.targetFor(prt, startRow - 1); }, null);
    if (!(before > 0)) return;
    var sizes = Array.isArray(p.sizes) ? p.sizes.length : 0;
    var res = safe(function () { return K.shaping(line.text, { size: prt.sizeIndex || 0, sizeCount: sizes, start: before }); }, null);
    var st = shapingText(res, W - startRow + 1);
    if (!st) return;
    paintShapingCard(host, word, W - startRow + 1, res.rows, st, null);
  }

  function paintShapingCard(host, word, k, rows, st, why) {
    var card = mine(mk('div', 'knit-shaping'));
    card.setAttribute('role', 'group');
    card.appendChild(mk('div', 'knit-shaping-title', 'Shaping · ' + word + ' ' + k + (rows ? ' of ' + rows : '')));
    st.lines.forEach(function (l) { card.appendChild(mk('div', 'knit-shaping-line' + (l.here ? ' on' : ''), l.text)); });
    if (st.count) card.appendChild(mk('div', 'knit-shaping-count', '≈ ' + st.count + ' sts after this ' + word + ' (worked out by the app)'));
    if (why) card.title = String(why);
    card.setAttribute('aria-label', st.say + '. ' + card.textContent.replace(/≈/g, 'about'));
    host.extra.appendChild(card);
  }

  /**
   * knit-engine (wave L §2): `line.block` + `line.shapingRows` → the shape
   * shapingText reads ({ readable, rows, schedule, clauses }), or null.
   */
  function blockSchedule(line) {
    if (!line || !line.block || !line.block.shaping || !(line.block.start >= 1) || !Array.isArray(line.shapingRows) || !line.shapingRows.length) return null;
    var done = {}, times = {}, ops = {};
    line.shapingRows.forEach(function (r) {
      (r.changes || []).forEach(function (c) {
        var w = c.what || 'shaping';
        times[w] = (times[w] || 0) + 1;
        if (!ops[w]) ops[w] = c.delta > 0 ? 'inc' : 'dec';
      });
    });
    var schedule = line.shapingRows.slice().sort(function (a, b) { return a.row - b.row; }).map(function (r) {
      (r.changes || []).forEach(function (c) { var w = c.what || 'shaping'; done[w] = (done[w] || 0) + 1; });
      var snap = {};
      Object.keys(done).forEach(function (w) { snap[w] = done[w]; });
      return { row: r.row, count: r.count, changes: (r.changes || []).map(function (c) { return { what: c.what || 'shaping', delta: c.delta }; }), done: snap };
    });
    // rows with no shaping still get a card line ("Neck — · 2 of 4 · dec row in 2")
    var rows = line.block.rows || (line.block.end - line.block.start + 1);
    var full = [];
    var bi = 0, last = { done: {}, count: null };
    for (var k = 1; k <= rows; k++) {
      if (bi < schedule.length && schedule[bi].row === k) { last = schedule[bi]; full.push(last); bi++; }
      else full.push({ row: k, count: last.count, changes: [], done: last.done });
    }
    return {
      readable: true, rows: rows, schedule: full,
      clauses: Object.keys(times).map(function (w) { return { what: w, times: times[w], op: ops[w], every: null }; })
    };
  }

  /**
   * knit-audit: past the last row a part's pattern gives (no row target, e.g.
   * after its "work until" stretches were ended), the counter went blank and
   * silent. Say where the rows end and which part carries on.
   * @returns {{last:number, next:Object|null}|null}
   */
  function pastEnd(p, prt, si, W) {
    if (si || prt.targetRows >= 1 || !(W > 1)) return null;
    if (safe(function () { return Store.lineForRow(prt, W); }, null)) return null;
    var last = 0;
    for (var r = W - 1; r >= Math.max(1, W - 800); r--) {
      if (safe(function () { return Store.lineForRow(prt, r); }, null)) { last = r; break; }
    }
    if (!last) return null;
    // a gap inside the part (rows the reader did not number) is not its end
    for (var f = W + 1; f <= W + 400; f++) {
      if (safe(function () { return Store.lineForRow(prt, f); }, null)) return null;
    }
    var next = null;
    for (var i = 0; i < p.parts.length; i++) if (p.parts[i].id === prt.id) { next = p.parts[i + 1] || null; break; }
    return { last: last, next: next };
  }

  function paintPastEnd(p, prt, si, word, host, W) {
    var pe = pastEnd(p, prt, si, W);
    if (!pe) return;
    // the length chip of the stretch just ended is not about this row
    Array.prototype.slice.call(host.extra.querySelectorAll('.knit-until-chip')).forEach(function (n) { n.parentNode.removeChild(n); });
    var box = mine(mk('div', 'knit-calc knit-past-end'));
    box.setAttribute('role', 'note');
    box.appendChild(mk('span', null, 'The pattern’s ' + word + 's for ' + prt.name + ' end at ' + word + ' ' + pe.last + '.' +
      (pe.next ? ' It carries on in ' + pe.next.name + '.' : '')));
    if (pe.next) {
      var nx = pe.next;
      var go = btn('knit-chip knit-past-end-go', 'Go to ' + nx.name, 'Open ' + nx.name);
      go.addEventListener('click', function (e) {
        e.stopPropagation();
        if (has(Store, 'setActivePart')) { Store.setActivePart(p.id, nx.id); C().render(); }
      });
      box.appendChild(go);
    }
    host.extra.appendChild(box);
  }

  /**
   * Wave L (shell-ux §10): ⋯ → History for knitting. The counter's own day-by-day
   * diary covers rows; above it, what only knitting has: the stretches you ended
   * (and how many rows they took) and the lengths you measured. Returns false, so
   * the shell's diary follows underneath.
   */
  function history(body, p) {
    var rows = [];
    (p.parts || []).forEach(function (q) {
      var word = wordOf(p, q);
      var list = has(Store, 'stretchList') ? safe(function () { return Store.stretchList(q); }, []) || [] : [];
      list.forEach(function (x) {
        if (x.state === 'open' || x.end === null) return;
        var n = x.end - x.start + 1;
        var what = String(x.line && x.line.text || '').replace(/\s+/g, ' ').trim();
        rows.push({ part: q.name, text: (x.state === 'planned' ? 'Planned: ' : '') + n + ' ' + word + (n === 1 ? '' : 's') + ' (' + word + 's ' + x.start + '–' + x.end + ')',
          sub: what.length > 90 ? what.slice(0, 89) + '…' : what });
      });
      var mi = has(Store, 'measureInfo') ? safe(function () { return Store.measureInfo(q); }, null) : null;
      (mi && mi.pairs || []).forEach(function (m) {
        rows.push({ part: q.name, text: 'Measured ' + frac(m.value) + ' ' + unitWord(m.unit) + ' after ' + m.row + ' ' + word + (m.row === 1 ? '' : 's'), sub: '' });
      });
    });
    if (!rows.length) return false;
    var sec = mk('section', 'hist-day knit-hist');
    sec.appendChild(mk('h3', 'hist-day-head', 'Stretches and measurements'));
    var listEl = mk('div', 'list');
    rows.forEach(function (r) {
      var it = mk('div', 'hist-item');
      var main = mk('span', 'hist-what');
      main.appendChild(mk('strong', null, r.part));
      main.appendChild(document.createTextNode(' · ' + r.text));
      it.appendChild(main);
      if (r.sub) it.appendChild(mk('span', 'knit-hist-sub', r.sub));
      listEl.appendChild(it);
    });
    sec.appendChild(listEl);
    body.appendChild(sec);
    return false;
  }

  /**
   * Round 6 (knit-engine §16c, tester W12): "use either linen st or traditional heel st" is ONE
   * part with a choice. Asked once where she reaches it (the part's first rows), in plain words;
   * after that a quiet line says what was chosen, with "Change" (Undo puts it back).
   */
  function paintAlternatives(p, prt, host, W) {
    var alt = prt.alternatives;
    if (!alt || !Array.isArray(alt.options) || alt.options.length < 2 || !has(Store, 'chooseAlternative')) return;
    var chosen = typeof alt.chosen === 'number' && alt.options[alt.chosen] ? alt.chosen : null;
    // the store keeps the first option as chosen until she picks: ask until she has said which
    var cdA = p.craftData && typeof p.craftData === 'object' ? p.craftData : {};
    var said = cdA.altSaid && cdA.altSaid[prt.id];
    // round 8: where she reaches the flap (a row whose words are one of the options'), the choice
    // is said again: asked if she has not answered, else "✓ … · change" on the flap's first rows
    var inOption = function (row) {
      var l = row >= 1 ? safe(function () { return Store.lineForRow(prt, row); }, null) : null;
      var key = String(l && l.text || '').replace(/\s+/g, ' ').trim().slice(0, 28).toLowerCase();
      if (key.length < 12) return false;
      return alt.options.some(function (o) { return String(o.text || '').replace(/\s+/g, ' ').toLowerCase().indexOf(key) >= 0; });
    };
    // the flap's first rows: this row is one of the options' and the row 4 back is not
    var atAlt = inOption(W) && !inOption(W - 4);
    // asked at the start of the part and again where she reaches the options' rows; not on every row between
    if (!said && (W <= 3 || atAlt || inOption(W))) {
      var card = mine(mk('div', 'knit-calc knit-alt'));
      card.setAttribute('role', 'group');
      // a question she can answer: the engine's words are often a statement ("The pattern gives two ways: …")
      var qA = String(alt.question || '').trim();
      card.appendChild(mk('div', 'knit-alt-q', /\?$/.test(qA) ? qA : 'Which one will you knit?'));
      card.appendChild(mk('div', 'knit-alt-why', (qA && !/\?$/.test(qA) ? qA.replace(/\.?$/, '. ') : '') + 'Work one of them, not both; you can change it later.' +
        (chosen !== null ? ' Until you pick, the rows shown are for ' + String(alt.options[chosen].label || 'the first option').toLowerCase() + '.' : '')));
      var row = mk('div', 'knit-stretch-btns');
      alt.options.forEach(function (o, i) {
        var b = btn('btn knit-alt-pick', String(o.label || ('Option ' + (i + 1))), 'Work ' + (o.label || 'option ' + (i + 1)));
        b.addEventListener('click', function (e) { e.stopPropagation(); chooseAlt(p.id, prt.id, i, o.label); });
        row.appendChild(b);
      });
      card.appendChild(row);
      host.extra.appendChild(card);
      return;
    }
    if (W > 3 && !atAlt) return;
    var chip = mine(btn('knit-chip knit-alt-chip', '✓ ' + String(alt.options[chosen].label || 'Option ' + (chosen + 1)) + ' · change',
      'You chose ' + (alt.options[chosen].label || 'option ' + (chosen + 1)) + '. Change it'));
    chip.addEventListener('click', function (e) { e.stopPropagation(); openAltSheet(p.id, prt.id); });
    host.extra.appendChild(chip);
  }

  function chooseAlt(projectId, partId, i, label) {
    // "she has said which" is view state (no undo step); the choice itself is one undo step
    if (has(Store, 'updateCraftData')) {
      Store.updateCraftData(projectId, function (cd) { cd.altSaid = cd.altSaid && typeof cd.altSaid === 'object' ? cd.altSaid : {}; cd.altSaid[partId] = true; }, { undo: false });
    }
    var p0 = Store.project(projectId), pr0 = p0 ? Store.part(p0, partId) : null;
    if (pr0 && pr0.alternatives && pr0.alternatives.chosen === i) { C().render(); if (C().announce) C().announce('Working ' + (label || 'option ' + (i + 1))); return; }
    var res = Store.chooseAlternative(projectId, partId, i);
    if (!res) { C().toast('That choice could not be made'); return; }
    C().render();
    undoToast('Working ' + (label || 'option ' + (i + 1)));
  }

  function openAltSheet(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    var alt = prt && prt.alternatives;
    if (!alt || !Array.isArray(alt.options)) return;
    C().openSheet({
      subject: projectId,
      title: String(alt.question || 'Which one?'),
      build: function (body, api) {
        body.appendChild(mk('p', 'field-hint', 'The pattern gives a choice; the part follows the one you pick. Undo puts the last choice back.'));
        alt.options.forEach(function (o, i) {
          var b = btn('knit-chartlist-row knit-alt-option' + (alt.chosen === i ? ' on' : ''), '', 'Work ' + (o.label || 'option ' + (i + 1)));
          b.setAttribute('aria-pressed', alt.chosen === i ? 'true' : 'false');
          b.appendChild(mk('span', 'knit-chartlist-name', (alt.chosen === i ? '✓ ' : '') + String(o.label || 'Option ' + (i + 1))));
          b.appendChild(mk('span', 'knit-chartlist-sub', clip(o.text, 160)));
          b.addEventListener('click', function () { if (api && api.close) api.close(); else C().closeAllSheets(); if (alt.chosen !== i) chooseAlt(projectId, partId, i, o.label); });
          body.appendChild(b);
        });
      }
    });
  }

  /**
   * Round 5 (knitter tester #32, "could not find how to link sock 1 and sock 2"): a part made
   * twice, not started on its second piece and not linked, offers "Knit both at once" where
   * the knitter starts it (its first rows) and in ⋯ → Working.
   */
  function pairOfferable(p, prt) {
    if (!p || p.craft !== CRAFT || !prt || prt.makeCount !== 2 || prt.piecesDone > 0 || !has(Store, 'splitTwoAtATime')) return false;
    if (has(Store, 'linkedPart') && safe(function () { return Store.linkedPart(p, prt); }, null)) return false;
    return true;
  }

  /** "Sock", "Sleeve" … for a part made twice: a part named after the pattern ("Flying Trapeze Socks") is still a sock. */
  function pairStem(prt) {
    var n = String(prt.name || '');
    var m = /\b(sock|sleeve|mitten|glove|slipper|cuff|leg warmer)s?\b/i.exec(n);
    if (m && n.trim().split(/\s+/).length > 2) return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    return n.replace(/([^s])s$/i, '$1');
  }

  function askBothAtOnce(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    if (!pairOfferable(p, prt)) return;
    var c = C();
    var stem = pairStem(prt);
    c.confirmSheet({
      title: 'Knit both ' + (stem.toLowerCase() || 'pieces') + 's at once?',
      message: 'The app makes ' + stem + ' 1 and ' + stem + ' 2, linked: one + moves both, and a chip takes you from one to the other ' +
        '(two at a time on one long circular, or two sets of needles). Undo puts the one part back.',
      confirmText: 'Knit both at once',
      cancelText: 'One at a time'
    }).then(function (yes) {
      if (!yes) return;
      var res = Store.splitTwoAtATime(projectId, partId);
      if (!res) return;
      c.render();
      undoToast((has(Store, 'linkedLabel') ? Store.linkedLabel(projectId, res.a) : stem + ' 1+2') + ': one row tap moves both');
    });
  }

  function paintPairOffer(p, prt, host, W) {
    if (W > 2 || !pairOfferable(p, prt)) return;
    var stem = pairStem(prt);
    var b = mine(btn('knit-chip knit-pair-chip', '⇄ Knit both ' + (stem.toLowerCase() || 'piece') + 's at once?',
      'Knit ' + stem + ' 1 and ' + stem + ' 2 at the same time: one row tap moves both'));
    b.setAttribute('data-rank', '6');
    b.addEventListener('click', function (e) { e.stopPropagation(); askBothAtOnce(p.id, prt.id); });
    host.extra.appendChild(b);
  }

  /* ---- wave L (knit-ux): a new idea introduces itself once, in one sentence ---- */

  var INTROS = {
    stretch: 'New: a stretch has no set number of rows. Knit until it reaches the length (or the stitch count) the pattern asks for, then tap the big button.',
    repeat: 'New: “repeat 3 of 9 · rnd 1 of 6” says which time through the repeat you are on, and which of its rounds.',
    panels: 'New: each letter is a cable panel with the row of it you are on. Tap to see the charts.',
    chart: 'New: ▦ opens the chart with this row marked on it.',
    shaping: 'New: for “at the same time”, this card counts both shapings for you, row by row.',
    markers: 'New: the numbers are the stitches between your markers on this row.'
  };

  /**
   * Show INTROS[key] where the idea first appears (this part, this row), then
   * never again on this device's settings: once the row moves on it is gone.
   * @returns {Element|null}
   */
  /** Record an intro's state after the paint (a settings write never inside the render), merged fresh. */
  function markIntro(key, val) {
    setTimeout(function () {
      var bag = safe(function () { return Store.craftSettings(CRAFT) || {}; }, {});
      var next = bag.introSeen && typeof bag.introSeen === 'object' ? JSON.parse(JSON.stringify(bag.introSeen)) : {};
      if (next[key] === 'done' || next[key] === val) return;
      next[key] = val;
      setSetting('introSeen', next);
    }, 0);
  }

  function introOnce(key, prt, W, parent, text) {
    if (!INTROS[key] || !parent) return null;
    var bag = safe(function () { return Store.craftSettings(CRAFT) || {}; }, {});
    var seen = bag.introSeen && typeof bag.introSeen === 'object' ? bag.introSeen : {};
    var here = prt.id + ':' + W;
    if (seen[key] === 'done') return null;
    if (seen[key] && seen[key] !== here) {
      // the row moved on: said, and never again (not even back on that row)
      markIntro(key, 'done');
      return null;
    }
    if (!seen[key]) markIntro(key, here);
    var n = mine(mk('div', 'knit-intro', text || INTROS[key]));
    n.setAttribute('role', 'note');
    n.setAttribute('data-intro', key);
    parent.appendChild(n);
    return n;
  }

  /* ---- wave L (knit-ux): what the reader could not number, said plainly ---- */

  /** Every part's lines the reader kept as printed: { total, parts: [{ part, lines, unread }] }. */
  function notReadAll(p) {
    var out = { total: 0, parts: [] };
    (p && p.parts || []).forEach(function (q) {
      var lines = Array.isArray(q.notRead) ? q.notRead.filter(function (x) { return String(x || '').trim(); }) : [];
      if (q.unread) {
        out.parts.push({ part: q, lines: lines, unread: true });
        out.total += Math.max(1, lines.length);
      } else if (lines.length) {
        out.parts.push({ part: q, lines: lines, unread: false });
        out.total += lines.length;
      }
    });
    return out;
  }

  /** The part's lines that were not turned into rows (a part read as unread: its whole text). */
  function openNotReadSheet(projectId, partId) {
    var p = Store.project(projectId);
    if (!p) return;
    var all = notReadAll(p);
    var c = C();
    // this part first, then the others
    all.parts.sort(function (a, b) { return (b.part.id === partId ? 1 : 0) - (a.part.id === partId ? 1 : 0); });
    c.openSheet({
      subject: projectId,
      title: 'Lines not turned into rows',
      cls: 'sheet-knit-notread',
      build: function (body) {
        if (!all.parts.length) { body.appendChild(mk('p', 'muted', 'Every line of this pattern was turned into rows.')); return; }
        body.appendChild(mk('p', 'knit-notread-intro', 'The app could not turn these lines into numbered rows, so it kept them exactly as printed. ' +
          'Read them where they fall in the pattern; the counter still counts every row you knit.'));
        all.parts.forEach(function (x) {
          var box = mk('section', 'knit-notread-part');
          box.appendChild(mk('h3', 'knit-notread-head', x.part.name + (x.unread ? ': no rows read' : ': ' + x.lines.length + ' line' + (x.lines.length === 1 ? '' : 's'))));
          if (x.unread) {
            box.appendChild(mk('p', 'field-hint', 'This piece is written as sentences the app could not number. Here is its text; count its rows with + as you go.'));
            var t = String(x.part.patternText || '').trim();
            box.appendChild(mk('div', 'knit-notread-text', t || '(no text was kept)'));
          }
          x.lines.forEach(function (l) { box.appendChild(mk('div', 'knit-notread-line', String(l))); });
          body.appendChild(box);
        });
      }
    });
  }

  /**
   * Before the row: what the pattern says to do first ("slip centre 21 sts onto a
   * holder" before the join row: Line.leadNote), the block "Work from ** to ** as
   * given for Back" names (Part.refBlock, at the start of the part), a part the
   * reader could not number (Part.unread), and the lines it kept as printed
   * (Part.notRead, on the part's first rows; always in ⋯).
   */
  function paintBefore(p, prt, li, word, host, W) {
    var line = li ? li.line : safe(function () { return Store.lineForRow(prt, W); }, null);
    // (round 4: on a part given as sentences the steps say it, once; not on each of 85 rows)
    if (line && line.leadNote && !prt.unread) {
      var ln = mine(mk('div', 'knit-calc knit-lead'));
      ln.setAttribute('role', 'note');
      ln.appendChild(mk('span', 'knit-lead-tag', 'First: '));
      ln.appendChild(mk('span', 'knit-lead-text', String(line.leadNote)));
      host.extra.appendChild(ln);
    }
    // round 6 (knit-engine §16): a note printed after this row / stretch ("Change to larger
    // needles and proceed in pat") is what to do when it is done
    if (line && line.thenNote) {
      var tn = mine(mk('div', 'knit-calc knit-then'));
      tn.setAttribute('role', 'note');
      tn.appendChild(mk('span', 'knit-lead-tag', 'When this is done: '));
      tn.appendChild(mk('span', 'knit-lead-text', String(line.thenNote)));
      host.extra.appendChild(tn);
    }
    // round 6 (knit-engine §10): lines for sizes she did not pick are out of the row, one quiet tap away
    if (line && Array.isArray(line.otherSizeNotes) && line.otherSizeNotes.length) {
      var os = mine(document.createElement('details'));
      os.className = 'knit-othersizes';
      var osS = document.createElement('summary');
      osS.textContent = 'For other sizes (' + line.otherSizeNotes.length + '): skipped for you';
      os.appendChild(osS);
      line.otherSizeNotes.forEach(function (t2) { os.appendChild(mk('div', 'knit-othersizes-line', String(t2))); });
      host.extra.appendChild(os);
    }
    var rb = prt.refBlock;
    if (rb && Array.isArray(rb.lines) && rb.lines.length && (W <= 1 || (line && /\bas\s+(?:given\s+)?for\b|\*\*/i.test(String(line.text || ''))))) {
      var box = mine(mk('div', 'knit-calc knit-refblock'));
      box.setAttribute('role', 'note');
      box.appendChild(mk('div', 'knit-refblock-head', 'Before ' + word + ' 1, work as given for ' + (rb.from || 'the piece before') + ':'));
      rb.lines.slice(0, 3).forEach(function (l) { box.appendChild(mk('div', 'knit-refblock-line', String(l))); });
      if (rb.lines.length > 3) {
        var more = btn('linkish knit-refblock-more', 'All ' + rb.lines.length + ' lines', 'Show all ' + rb.lines.length + ' lines worked as given for ' + rb.from);
        more.addEventListener('click', function (e) {
          e.stopPropagation();
          C().openSheet({ subject: p.id, title: 'As given for ' + (rb.from || 'the piece before'), build: function (body) {
            body.appendChild(mk('p', 'field-hint', 'The pattern says to work these first, as for ' + (rb.from || 'the piece before') + '. They are not counted as rows of ' + prt.name + '.'));
            rb.lines.forEach(function (l) { body.appendChild(mk('div', 'knit-notread-line', String(l))); });
          } });
        });
        box.appendChild(more);
      }
      host.extra.appendChild(box);
    }
    var nr = Array.isArray(prt.notRead) ? prt.notRead.length : 0;
    if (prt.unread) {
      // round 7: a part the app gives as sentences has no rows, so no "↕ 6 rows" length chip either
      Array.prototype.slice.call(host.extra.querySelectorAll('.knit-until-chip')).forEach(function (n) { n.parentNode.removeChild(n); });
      var u = mine(mk('div', 'knit-calc knit-unread'));
      u.setAttribute('role', 'group');
      // round 6 (knit-engine §12): why it is offered as its text, in the engine's plain words
      var why = prt.proseWhy ? ' (' + String(prt.proseWhy).replace(/\.$/, '') + ')' : '';
      u.appendChild(mk('div', 'knit-unread-why', prt.mirrorOf
        ? 'Work as ' + prt.mirrorOf + ', reversed: the pattern gives ' + prt.name + ' no rows of its own.'
        : 'The pattern writes ' + prt.name + ' as sentences' + why + ', so the app gives it to you step by step. + still counts your ' + word + 's.'));
      // workable: one sentence at a time, "Step done" keeps her place (one Undo each)
      var steps = proseSteps(prt);
      if (steps.length) {
        var at = Math.min(proseAt(p, prt), steps.length);
        var box2 = mk('div', 'knit-prose-step');
        if (at < steps.length) {
          box2.appendChild(mk('div', 'knit-prose-no', 'Step ' + (at + 1) + ' of ' + steps.length));
          var ptx = mk('div', 'knit-prose-text');
          // her size's number marked inside "35 (39, 43, 47, 51)", as on every row
          if (typeof C().fillSizeMarked === 'function') { try { C().fillSizeMarked(ptx, steps[at], prt, p); } catch (eF) { ptx.textContent = steps[at]; } } else ptx.textContent = steps[at];
          box2.appendChild(ptx);
        } else {
          box2.appendChild(mk('div', 'knit-prose-no', 'All ' + steps.length + ' steps done'));
        }
        u.appendChild(box2);
        var acts = mk('div', 'knit-stretch-btns');
        if (at < steps.length) {
          var doneB = btn('btn primary knit-prose-done', 'Step done', 'Step ' + (at + 1) + ' done: show the next one');
          doneB.addEventListener('click', function (e) { e.stopPropagation(); setProseAt(p.id, stepKey(prt), at + 1, steps.length); });
          acts.appendChild(doneB);
        }
        if (at > 0) {
          var backB = btn('btn ghost knit-prose-back', 'Back a step', 'Show step ' + at + ' again');
          backB.addEventListener('click', function (e) { e.stopPropagation(); setProseAt(p.id, stepKey(prt), at - 1, steps.length); });
          acts.appendChild(backB);
        }
        var rd = btn('btn ghost knit-unread-go', 'All the steps', 'Read every step of ' + prt.name);
        rd.addEventListener('click', function (e) { e.stopPropagation(); openNotReadSheet(p.id, prt.id); });
        acts.appendChild(rd);
        u.appendChild(acts);
      }
      host.extra.appendChild(u);
    } else if (nr && (W <= 3 || !safe(function () { return Store.lineForRow(prt, W); }, null))) {
      var ch = mine(btn('knit-chip knit-notread-chip', '⚠ ' + nr + ' line' + (nr === 1 ? '' : 's') + ' not turned into rows',
        nr + ' line' + (nr === 1 ? '' : 's') + ' of ' + prt.name + ' could not be turned into rows. Read them as printed'));
      ch.addEventListener('click', function (e) { e.stopPropagation(); openNotReadSheet(p.id, prt.id); });
      host.extra.appendChild(ch);
    }
  }

  /*
   * Wave M (saddle cardigan walk): a part given as sentences whose later sentence is also read as
   * rows (Back: steps "CO 67 (75, 81) sts", "K9 rows", … and, as row 1, the armhole stretch "When
   * back measures 14" (15, 16)" …"). Row 1 showed both: two instructions. While the steps before
   * that sentence are not done, the line is the step (tag "First · step 1 of 9"), the step
   * card keeps only its buttons, and the stretch card waits for its own step.
   */
  function paintProseFirst(p, prt, li, word, host) {
    if (!prt.unread || prt.mirrorOf || !host.patternText) return;
    // round 3: only before row 1 (nothing counted yet); once rows are counted the line is the row's
    var ps = preSteps(p, prt);
    if (!ps || ps.kind !== 'prose') return;
    var steps = proseSteps(prt), k = ps.k, at = ps.at, lt = ps.line;
    var pt = host.patternText, c = C();
    var why = host.extra.querySelector('.knit-unread .knit-unread-why');
    if (why) why.textContent = why.textContent.replace(/\s*\+ still counts your \w+s\.$/, ' + counts ' + word + 's from step ' + (k + 1) + ' on.');
    while (pt.firstChild) pt.removeChild(pt.firstChild);
    var holder = mk('span', 'knit-shown knit-prose-line');
    if (typeof c.fillSizeMarked === 'function') { try { c.fillSizeMarked(holder, steps[at], prt, p); } catch (eF) { holder.textContent = steps[at]; } } else holder.textContent = steps[at];
    pt.appendChild(holder);
    pt.appendChild(mine(mk('span', 'knit-via knit-prose-later', 'Then, from step ' + (k + 1) + ': ' + lt)));
    if (host.patternTag) host.patternTag.textContent = 'First · step ' + (at + 1) + ' of ' + steps.length;
    var extra = host.extra;
    var card = extra.querySelector('.knit-stretch');
    if (card && card.parentNode) card.parentNode.removeChild(card);
    var stepText = extra.querySelector('.knit-unread .knit-prose-step .knit-prose-text');
    if (stepText) stepText.textContent = 'Shown above, as the line.';
  }

  /*
   * Round 3 (knit-engine §6, "steps before row 1"): what is worked before row 1 (the cast-on, the
   * part's `kind: 'setup'` line at row 0; on a part written as sentences, the sentences before the
   * one read as row 1) is a list of steps, each with "Done". + does not count a row while one is
   * open (a row tapped there would land in row 1 and be counted twice); each Done is one Undo.
   * Only while nothing of the part is counted yet (prt.row 0): a part already under way keeps going.
   * @returns {{kind: 'setup'|'prose', steps: string[], at: number, total: number, k?: number, line?: string}|null}
   *   the steps still open (at < total), or null
   */
  function preSteps(p, prt) {
    if (!p || p.craft !== CRAFT || !prt || prt.finished || prt.mirrorOf || (prt.row | 0) !== 0) return null;
    var li1 = has(Store, 'lineInfo') ? safe(function () { return Store.lineInfo(prt, 1); }, null) : null;
    var row1 = (li1 && (li1.line || li1.shown)) || safe(function () { return Store.lineForRow(prt, 1); }, null);
    var lt = String(row1 && row1.text || '').replace(/\s+/g, ' ').trim();
    if (prt.unread) {
      var steps = proseSteps(prt);
      if (steps.length < 2 || lt.length < 12) return null;
      var key = lt.slice(0, 28), k = -1;
      for (var i = 0; i < steps.length; i++) if (steps[i].replace(/\s+/g, ' ').indexOf(key) >= 0) { k = i; break; }
      if (k < 1) return null;
      var at0 = Math.min(proseAt(p, prt), steps.length);
      return at0 < k ? { kind: 'prose', steps: steps.slice(0, k), at: at0, total: k, all: steps.length, k: k, line: lt } : null;
    }
    var lines = safe(function () { return Store.linesFor(prt); }, null);
    if (lines && !Array.isArray(lines)) lines = lines.lines;
    if (!Array.isArray(lines)) return null;
    var pre = [];
    for (var j = 0; j < lines.length; j++) {
      var l = lines[j];
      if (!l || l.consumed) continue;
      if (l.row >= 1) break;
      if (l.kind === 'setup' || (l.row === 0 && l.kind !== 'header' && l.kind !== 'note')) {
        var t = String(l.text || '').replace(/\s+/g, ' ').trim();
        // "Start with 210 sts." is the reader's own note of the count carried in, not a step
        if (t && !/^start with\b/i.test(t)) pre.push(t);
      }
    }
    if (!pre.length) return null;
    var at = Math.min(preAt(p, prt), pre.length);
    return at < pre.length ? { kind: 'setup', steps: pre, at: at, total: pre.length, line: lt } : null;
  }
  function preAt(p, prt) {
    var cd = p.craftData && typeof p.craftData === 'object' ? p.craftData : {};
    var m = cd.preAt && typeof cd.preAt === 'object' ? cd.preAt : {};
    var n = parseInt(m[stepKey(prt)], 10);
    return n >= 0 ? n : 0;
  }
  /** Done / back on a step before row 1: one Undo each (updateCraftData snapshots). */
  function setPreAt(projectId, partId, kind, n, total) {
    if (!has(Store, 'updateCraftData')) return;
    var fwd = false;
    Store.updateCraftData(projectId, function (cd) {
      var f = kind === 'prose' ? 'proseAt' : 'preAt';
      cd[f] = cd[f] && typeof cd[f] === 'object' ? cd[f] : {};
      var was = parseInt(cd[f][partId], 10) || 0;
      fwd = n > was;
      cd[f][partId] = Math.max(0, n);
    });
    var c = C();
    if (c.fb) c.fb(fwd ? 'row' : 'undo');
    c.render();
    var msg = n >= total ? 'Done: on to row 1' : 'Step ' + (n + 1) + ' of ' + total;
    // wave M: the toast's Undo says what it undid, like the counter's Undo
    if (fwd) undoToast(msg, function () { var cc = C(); if (typeof cc.undoWithWords === 'function') cc.undoWithWords(); else { Store.undo(); cc.render(); } });
    else if (c.announce) c.announce(msg);
  }

  /** The open step before row 1 as the line, with its Done (setup lines; a prose part has its own card). */
  function paintPreSteps(p, prt, word, host) {
    var ps = preSteps(p, prt);
    var sl = document.getElementById('setup-line');
    if (!ps) return;
    // app.js's "Setup" line says the same cast-on: the step says it now
    if (sl) sl.hidden = true;
    if (ps.kind !== 'setup' || !host.patternText) return;
    var pt = host.patternText, c = C(), at = ps.at, step = ps.steps[at];
    while (pt.firstChild) pt.removeChild(pt.firstChild);
    var holder = mk('span', 'knit-shown knit-pre-line');
    if (typeof c.fillSizeMarked === 'function') { try { c.fillSizeMarked(holder, step, prt, p); } catch (eF) { holder.textContent = step; } } else holder.textContent = step;
    pt.appendChild(holder);
    if (ps.line) pt.appendChild(mine(mk('span', 'knit-via knit-prose-later', 'Then, ' + word + ' 1: ' + ps.line)));
    if (host.patternTag) host.patternTag.textContent = 'Before ' + word + ' 1 · step ' + (at + 1) + ' of ' + ps.total;
    var extra = host.extra;
    var card0 = extra.querySelector('.knit-stretch');
    if (card0 && card0.parentNode) card0.parentNode.removeChild(card0);
    var card = mine(mk('div', 'knit-calc knit-pre'));
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', 'Before ' + word + ' 1');
    card.appendChild(mk('div', 'knit-pre-why', 'Before ' + word + ' 1: tap Done when this step is done. + starts counting after it.'));
    var acts = mk('div', 'knit-stretch-btns');
    var doneB = btn('btn primary knit-pre-done', 'Done', 'Step ' + (at + 1) + ' of ' + ps.total + ' done');
    doneB.addEventListener('click', function (e) { e.stopPropagation(); setPreAt(p.id, stepKey(prt), 'setup', at + 1, ps.total); });
    acts.appendChild(doneB);
    if (at > 0) {
      var backB = btn('btn ghost knit-pre-back', 'Back a step', 'Show step ' + at + ' again');
      backB.addEventListener('click', function (e) { e.stopPropagation(); setPreAt(p.id, stepKey(prt), 'setup', at - 1, ps.total); });
      acts.appendChild(backB);
    }
    card.appendChild(acts);
    extra.insertBefore(card, extra.firstChild);
  }

  /*
   * Round 3 (colour yoke walk, Back short rows): the pattern prints the short rows as one
   * paragraph ("Next row (RS): … wrap and turn. (WS) P to … wrap and turn. … K to end of rnd").
   * Short row 3 of 7 is that paragraph's 3rd sentence: it goes first, as printed, the paragraph
   * under it. Only when the paragraph cuts into exactly as many rows as the engine counts.
   */
  function shortRowPieces(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return [];
    return t.replace(/\.\s+(?=\((?:RS|WS)\)|[KP] to end of (?:rnd|round|row)\b)/gi, '.\u0001').split('\u0001');
  }
  function paintShortRowWords(p, prt, sr, host) {
    var pt = host.patternText;
    if (!pt || !sr || !(sr.n >= 1) || !(sr.of >= 2) || !sr.line) return;
    var full = String(sr.line.text || '').replace(/\s+/g, ' ').trim();
    var bits = shortRowPieces(full);
    if (bits.length !== sr.of || sr.n > bits.length) return;
    var c = C();
    while (pt.firstChild) pt.removeChild(pt.firstChild);
    var holder = mk('span', 'knit-shown knit-short-words');
    if (typeof c.fillSizeMarked === 'function') { try { c.fillSizeMarked(holder, bits[sr.n - 1], prt, p); } catch (eF) { holder.textContent = bits[sr.n - 1]; } } else holder.textContent = bits[sr.n - 1];
    pt.appendChild(holder);
    var via = mine(mk('span', 'knit-via', full));
    if (typeof c.fillSizeMarked === 'function') { try { via.textContent = ''; c.fillSizeMarked(via, full, prt, p); } catch (eV) { via.textContent = full; } }
    pt.appendChild(via);
  }

  /**
   * Round 5 (Basic Socks heel turn, knitter #9): short rows with no number of them ("Repeat rows 1 & 2
   * until all stitches have been knit. End with 14 stitches.") still have an end: the engine's
   * `stretch.endCount`. The short-row card says it, so the turn is not "Short row 40" for ever.
   */
  function paintShortRowEnd(p, prt, sr) {
    if (!sr || sr.of >= 1) return;
    var box = document.querySelector('#screen-project .knit-short');
    if (!box || box.hidden) return;
    var end = null, why = '';
    var lines = safe(function () { return Store.linesFor(prt); }, null);
    if (lines && !Array.isArray(lines)) lines = lines.lines;
    var cand = [sr.line].concat(Array.isArray(lines) ? lines : []);
    for (var i = 0; i < cand.length && !end; i++) {
      var l = cand[i];
      var st = l && l.stretch;
      var n = st && (st.endCount > 0 ? st.endCount : st.parser && st.parser.endCount > 0 ? st.parser.endCount : null);
      if (!n && st && l.until && l.until.kind === 'count' && l.until.value > 0) n = l.until.value;
      if (n) { end = n; why = String(l.text || ''); }
    }
    if (!end) return;
    var m = /\buntil ([^.;]+)/i.exec(why);
    box.appendChild(mine(mk('span', 'knit-short-endnote', (m ? 'Until ' + m[1].trim() + ': ' : '') + 'you end on ' + end + ' sts. Then tap Done.')));
  }

  /** + while a step before row 1 is open: no row is counted; the step's Done is pointed at. */
  function guardPlus(e) {
    var t = e.target && e.target.closest ? e.target.closest('#row-plus, #row-minus') : null;
    if (!t) return;
    var st = safe(function () { return Store.getState(); }, null);
    var p = st ? safe(function () { return Store.project(st.activeProjectId); }, null) : null;
    var prt = p ? safe(function () { return Store.activePart(p); }, null) : null;
    if (!p || !prt || p.craft !== CRAFT) return;
    var word = wordOf(p, prt);
    if (t.id === 'row-minus') {
      // − on row 0 with steps done goes back a step (nothing else to take back there)
      if ((prt.row | 0) !== 0) return;
      var all = preStepsAll(p, prt);
      if (!all || !(all.at > 0)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      setPreAt(p.id, stepKey(prt), all.kind, all.at - 1, all.total);
      return;
    }
    var ps = preSteps(p, prt);
    if (!ps) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var c = C();
    var msg = 'Not counted: step ' + (ps.at + 1) + ' of ' + (ps.all || ps.total) + ' comes before ' + word + ' 1. Tap ' + (ps.kind === 'prose' ? 'Step done' : 'Done') + ' when it is done.';
    if (c.announce) c.announce(msg);
    // the step's Done is in the toast too: on a small phone the step card is below the fold
    var doneNow = function () { if (ps.kind === 'prose') setProseAt(p.id, stepKey(prt), ps.at + 1, ps.all || ps.total); else setPreAt(p.id, stepKey(prt), 'setup', ps.at + 1, ps.total); };
    if (c.toast) c.toast(msg, { actionText: 'Done', onAction: doneNow });
    var d = document.querySelector('#screen-project .knit-extra:not(.work-hint) ' + (ps.kind === 'prose' ? '.knit-prose-done' : '.knit-pre-done'));
    if (d) { d.classList.remove('knit-nudge'); void d.offsetWidth; d.classList.add('knit-nudge'); }
  }
  /** The steps before row 1 whatever how many are done (for − going back a step). */
  function preStepsAll(p, prt) {
    var saved = p.craftData;
    var tmp = {};
    for (var key in (saved || {})) if (Object.prototype.hasOwnProperty.call(saved, key)) tmp[key] = saved[key];
    tmp.preAt = {}; tmp.proseAt = {};
    var ps = preSteps({ craft: p.craft, craftData: tmp }, prt);
    if (!ps) return null;
    var at = ps.kind === 'prose' ? Math.min(proseAt(p, prt), ps.total) : Math.min(preAt(p, prt), ps.total);
    return { kind: ps.kind, at: at, total: ps.total };
  }

  /** A prose part's steps: its text cut into sentences (its heading, the part's own name, left out). */
  function proseSteps(prt) {
    var lines = String(prt.patternText || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    // round 7: the reader's own bookkeeping lines ("Sizes: …", "Numbers: …", "Size words: …") are not steps to knit
    lines = lines.filter(function (l) { return !/^(?:sizes?|numbers|size words|start with)\s*:/i.test(l); });
    if (lines.length && lines[0].toLowerCase().replace(/[:.]$/, '') === String(prt.name || '').trim().toLowerCase()) lines.shift();
    // round 7 (Red Heart walk): a PDF line wraps mid-sentence ("Change to St" / "st and work even …"):
    // join until the sentence ends; a short heading ("Shape Neck") leads the step after it
    var isHeading = function (l) { return l.length <= 40 && !/[.,;:!?\d]/.test(l.replace(/:$/, '')) && /^[A-Z]/.test(l) && l.split(/\s+/).length <= 4; };
    var joined = [], buf = '', head = '';
    lines.forEach(function (l) {
      if (!buf && isHeading(l)) { head = l.replace(/:$/, ''); return; }
      buf = buf ? buf + ' ' + l : l;
      if (/[.!?)"”]$/.test(buf)) { joined.push((head ? head + ': ' : '') + buf); buf = ''; head = ''; }
    });
    if (buf) joined.push((head ? head + ': ' : '') + buf);
    var out = [];
    joined.forEach(function (l) {
      // sentences, never cutting "1.5", "approx.", "beg." or a size list "(4, 4.5)"
      var parts = l.replace(/([a-z\)"”]{2}\.)\s+(?=[A-Z])/g, '$1\u0001').split('\u0001');
      parts.forEach(function (s) { if (s.trim()) out.push(s.trim()); });
    });
    return out.slice(0, 200);
  }
  /** Where the steps of a part are kept: per piece, so the 2nd sleeve casts on again. */
  function stepKey(prt) { return String(prt.id) + (prt.piecesDone > 0 ? '#' + prt.piecesDone : ''); }
  function proseAt(p, prt) {
    var cd = p.craftData && typeof p.craftData === 'object' ? p.craftData : {};
    var m = cd.proseAt && typeof cd.proseAt === 'object' ? cd.proseAt : {};
    var n = parseInt(m[stepKey(prt)], 10);
    return n >= 0 ? n : 0;
  }
  function setProseAt(projectId, partId, n, total) {
    if (!has(Store, 'updateCraftData')) return;
    var fwd = false;
    Store.updateCraftData(projectId, function (cd) {
      cd.proseAt = cd.proseAt && typeof cd.proseAt === 'object' ? cd.proseAt : {};
      fwd = n > (parseInt(cd.proseAt[partId], 10) || 0);
      cd.proseAt[partId] = Math.max(0, Math.min(total, n));
    });
    var c = C();
    if (c.fb) c.fb('row');
    c.render();
    var msg = n >= total ? 'All steps done' : 'Step ' + (n + 1) + ' of ' + total;
    // round 3: a step done is one Undo, offered at once (it brings the step back)
    // wave M: the toast's Undo says what it undid, like the counter's Undo
    if (fwd) undoToast(msg, function () { var cc = C(); if (typeof cc.undoWithWords === 'function') cc.undoWithWords(); else { Store.undo(); cc.render(); } });
    else if (c.announce) c.announce(msg);
  }

  /* P15: "inc 8 sts evenly across" → a suggestion, from knit-parse (feature-detected) */
  // a line that ends on its own stitch total ("… across last row. 81 (85-93) sts.")
  var PRINTED_TOTAL = /(?:^|[.:]\s+)\(?\d+\s*(?:\([^)]*\)\s*)?(?:sts?|stitches)\.?\)?\s*(?:rem(?:ain)?\.?)?\s*$/i;

  function paintCalc(p, prt, li, si, word, host, W) {
    var K = window.Knits;
    if (!K) return;
    var line = li ? li.shown : safe(function () { return Store.lineForRow(prt, W); }, null);
    if (!line || !line.text) return;
    var sizes = Array.isArray(p.sizes) && p.sizes.length >= 2 ? p.sizes.length : 0;
    if (typeof K.evenlyRow === 'function' && /\bevenly\b/i.test(line.text)) {
      // the stitches on the needle before this row
      var start = safe(function () { return W > 1 ? Store.targetFor(prt, W - 1) : null; }, null);
      if (!(start > 0)) {
        var su = safe(function () { return Store.setupLine(prt); }, null);
        start = su && su.count > 0 ? su.count : null;
      }
      var ev = function (n) {
        return n > 0 ? safe(function () {
          return K.evenlyRow(line.text, { count: n, size: prt.sizeIndex || 0, sizeCount: sizes, round: word === 'rnd' ? true : undefined });
        }, null) : null;
      };
      // knit-audit: the total a line prints ("… inc 8 sts evenly across last row.
      // 93 sts.") is AFTER the increases; the count the counter carries into a
      // stretch is that total too. Work from the total back: 93 − 8 = 85, never
      // "from 93 sts" (that makes 101, a wrong instruction).
      var after = safe(function () { return Store.targetFor(prt, W); }, null);
      var probe = ev(after > 0 ? after : start);
      var change = probe && typeof probe.change === 'number' ? probe.change : null;
      var printed = PRINTED_TOTAL.test(line.text);
      if (printed && after > 0 && change && after - change > 0) start = after - change;
      var res = ev(start);
      if (res && printed && after > 0 && typeof res.to === 'number' && res.to !== after) res = null;   // it would not come to the printed total: say nothing
      if (res && res.text) {
        var box = mine(mk('div', 'knit-calc'));
        var lastRow = !!si && /\blast\s+(?:row|rnd|round)\b/i.test(line.text);
        box.appendChild(mk('span', 'knit-calc-tag', 'Suggestion, worked out by the app from ' + start + ' sts' + (lastRow ? ', for the last ' + word + ' of this stretch' : '') + ': '));
        box.appendChild(mk('span', 'knit-calc-text', res.text));
        box.setAttribute('role', 'note');
        host.extra.appendChild(box);
      }
    }
    var pm = /\bpick\s*up\s+(?:and\s+knit\s+)?(\d+)\b/i.exec(line.text);
    if (pm && typeof K.pickupRatio === 'function') {
      var ch = mine(btn('knit-chip knit-pickup-chip', '🧮 Pick-up helper', 'Work out how many stitches to pick up for every few rows'));
      var sts = parseInt(pm[1], 10);
      ch.addEventListener('click', function (e) { e.stopPropagation(); openPickupSheet(p.id, sts, line.text); });
      host.extra.appendChild(ch);
    }
  }

  /** "Pick up and knit 68 sts": how many for every few rows, given the rows along the edge. */
  function openPickupSheet(projectId, sts, text) {
    var c = C();
    var K = window.Knits;
    var rowsIn, stsIn, outN;
    c.openSheet({
      subject: projectId,
      title: 'Pick-up helper',
      build: function (body) {
        if (text) body.appendChild(mk('div', 'knit-terms-line', '“' + String(text).slice(0, 160) + '”'));
        stsIn = document.createElement('input');
        stsIn.type = 'number'; stsIn.inputMode = 'numeric'; stsIn.min = '1'; stsIn.value = sts > 0 ? String(sts) : '';
        stsIn.placeholder = '68';
        rowsIn = document.createElement('input');
        rowsIn.type = 'number'; rowsIn.inputMode = 'numeric'; rowsIn.min = '1'; rowsIn.placeholder = '90';
        var r = mk('div', 'row-flex knit-calib-form');
        r.appendChild(c.field('Stitches to pick up', stsIn));
        r.appendChild(c.field('Rows along the edge', rowsIn));
        body.appendChild(r);
        outN = mk('div', 'knit-calc');
        outN.setAttribute('aria-live', 'polite');
        body.appendChild(outN);
        function paint() {
          var s = parseInt(stsIn.value, 10), rw = parseInt(rowsIn.value, 10);
          var res = s > 0 && rw > 0 ? safe(function () { return K.pickupRatio(s, rw); }, null) : null;
          outN.textContent = res && res.text ? 'Suggestion, worked out by the app: ' + res.text + (res.exact ? '' : ' (≈)') + '.'
            : 'Count the rows (or rounds) along the edge and type them in.';
        }
        rowsIn.addEventListener('input', paint);
        stsIn.addEventListener('input', paint);
        paint();
        setTimeout(function () { try { (sts > 0 ? rowsIn : stsIn).focus(); } catch (e) { /* ignore */ } }, 50);
      }
    });
  }

  /* P12: "Work Left Front as Right Front, reversing shaping" */
  var MIRROR_HEAD = 'Worked out by the app from ';
  var MIRROR_FLAG = ' [mirror this yourself]';

  /** The part this part says to mirror, or null. */
  function mirrorSource(p, prt) {
    var t = String(prt.patternText || '');
    if (t.indexOf(MIRROR_HEAD) === 0) return null;
    // wave L round 4 (knit-engine §9): the reader marks "Work as for left front, reversing
    // shaping" as Part.mirrorOf — that part, by name, when it has text
    if (prt.mirrorOf) {
      var want0 = String(prt.mirrorOf).trim().toLowerCase(), hit = null;
      p.parts.forEach(function (q) { if (!hit && q.id !== prt.id && String(q.name || '').trim().toLowerCase() === want0 && String(q.patternText || '').trim()) hit = q; });
      if (hit) return hit;
    }
    var m = /\bas\s+(?:for\s+(?:the\s+)?)?([a-z][a-z ]{1,24}?)\s*,?\s*(?:but\s+)?revers(?:e|ing)\s+(?:all\s+)?shaping/i.exec(t);
    if (!m) return null;
    var want = m[1].trim().toLowerCase();
    var src = null;
    p.parts.forEach(function (q) {
      if (!src && q.id !== prt.id && String(q.name || '').trim().toLowerCase() === want && String(q.patternText || '').trim()) src = q;
    });
    return src;
  }

  /**
   * knit-audit: "Work same as Right Front, reversing all shaping." at the end of
   * the Right Front's OWN text (Red Heart season cardigan: the Left Front heading
   * was lost, so there is no Left Front part). → { newName: 'Left Front',
   * srcText: the Right Front's text before that sentence } when no part of that
   * name exists yet; else null.
   */
  function mirrorTwin(p, prt) {
    var t = String(prt.patternText || '');
    if (t.indexOf(MIRROR_HEAD) === 0) return null;
    var re = /(?:^|\n)[^\n]*?\bas\s+(?:for\s+)?(?:the\s+)?([a-z][a-z ]{1,24}?)\s*,?\s*(?:but\s+)?revers(?:e|ing)\s+(?:all\s+)?shaping[^\n]*/i;
    var m = re.exec(t);
    var own = String(prt.name || '').trim().toLowerCase();
    if (!m || m[1].trim().toLowerCase() !== own) return null;
    var twin = /\bleft\b/i.test(prt.name) ? prt.name.replace(/\bleft\b/i, function (w) { return w.charAt(0) === 'L' ? 'Right' : 'right'; })
      : /\bright\b/i.test(prt.name) ? prt.name.replace(/\bright\b/i, function (w) { return w.charAt(0) === 'R' ? 'Left' : 'left'; }) : null;
    if (!twin) return null;
    var exists = p.parts.some(function (q) { return String(q.name || '').trim().toLowerCase() === twin.toLowerCase(); });
    if (exists) return null;
    var srcText = t.slice(0, m.index).replace(/\s*(?:left|right)\s+front\s*:?\s*$/i, '');
    if (!srcText.trim()) return null;
    return { newName: twin, srcText: srcText };
  }

  function mirroredFrom(prt) {
    var t = String(prt.patternText || '');
    if (t.indexOf(MIRROR_HEAD) !== 0) return null;
    var m = /^Worked out by the app from ([^.(\n]+)/.exec(t);
    return m ? m[1].trim() : '?';
  }

  function paintMirror(p, prt, host, W) {
    var K = window.Knits;
    var from = mirroredFrom(prt);
    if (from) {
      var tag = mine(btn('knit-chip knit-mirror-chip', '↔ Worked out by the app from ' + from,
        'These rows were worked out by the app by mirroring ' + from + '. Check each one'));
      tag.addEventListener('click', function (e) { e.stopPropagation(); openMirrorInfo(from); });
      host.extra.appendChild(tag);
      var line = safe(function () { return Store.lineForRow(prt, W); }, null);
      if (line && line.text && line.text.indexOf(MIRROR_FLAG.trim()) >= 0) {
        host.extra.appendChild(mine(mk('div', 'knit-calc knit-mirror-warn', 'Reverse the shaping on this row yourself: the app could not mirror it safely. Shaping at the beginning of a row goes to the end (k2tog ↔ ssk), and a bind-off at the beginning of a RS row moves to the beginning of a WS row.')));
      }
      return;
    }
    var tw = K && typeof K.mirrorText === 'function' ? mirrorTwin(p, prt) : null;
    if (tw) {
      var bt = mine(btn('knit-chip knit-mirror-offer knit-mirror-twin', '↔ Make the ' + tw.newName + ' from this, mirrored',
        'The pattern says to work the ' + tw.newName + ' as ' + prt.name + ', reversing the shaping. Let the app write its rows out mirrored, as a new part'));
      bt.addEventListener('click', function (e) { e.stopPropagation(); openMirrorSheet(p.id, prt.id, prt.id, tw); });
      host.extra.appendChild(bt);
      return;
    }
    var src = K && typeof K.mirrorText === 'function' ? mirrorSource(p, prt) : null;
    if (!src) return;
    var b = mine(btn('knit-chip knit-mirror-offer', '↔ Write it out from ' + src.name + ', mirrored',
      'The pattern says to work this as ' + src.name + ', reversing the shaping. Let the app write the rows out mirrored'));
    b.addEventListener('click', function (e) { e.stopPropagation(); openMirrorSheet(p.id, prt.id, src.id); });
    host.extra.appendChild(b);
  }

  function openMirrorInfo(from) {
    C().openSheet({
      title: 'Worked out by the app',
      build: function (body) {
        body.appendChild(mk('p', 'muted', 'The pattern only wrote ' + from + ' out. The app turned each of its rows round (k2tog ↔ ssk, ' +
          'left ↔ right, beginning ↔ end of the row). Rows it was not sure of are left as printed and say “mirror this yourself”. ' +
          'Check them against your knitting; Undo puts the pattern’s own sentence back.'));
      }
    });
  }

  /**
   * opts.newName: the mirrored rows become a NEW part of that name (the pattern
   * wrote "Work same as Right Front, reversing all shaping" at the end of the
   * Right Front's own text, so there is no Left Front part to fill);
   * opts.srcText: the source rows (the source part's text without that sentence).
   * knit-parse's mirrorText keeps a row's printed total at the end of the row now
   * (api §10), so the rows are used as it returns them.
   */
  function openMirrorSheet(projectId, partId, srcId, opts) {
    opts = opts || {};
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    var src = p ? Store.part(p, srcId) : null;
    if (!prt || !src) return;
    var srcText = typeof opts.srcText === 'string' ? opts.srcText : String(src.patternText || '');
    var res = safe(function () { return window.Knits.mirrorText(srcText); }, null);
    if (!res || !Array.isArray(res.lines)) { C().toast('The app could not mirror ' + src.name); return; }
    // knit-parse's mirror keeps "—43 sts." / "(38 sts)." at the end now, but still
    // turns ". 29 sts." round into the row ("Knit to last 3 sts. 29 sts, k2tog,
    // k1" — knit-audit, 2026-11-13). Where the source row ends on a total and the
    // mirrored row does not, mirror the stitches alone and put the total back.
    var TAIL = /(\.\s*\(?\s*\d+\s*(?:sts?|stitches)\s*(?:rem(?:ain)?)?\s*\)?\.?\s*)$/i;
    if (typeof window.Knits.mirror === 'function') {
      res.lines = res.lines.map(function (l) {
        var from = String(l.from || ''), tm = TAIL.exec(from);
        if (!tm || l.mirrorYourself || TAIL.test(String(l.to || ''))) return l;
        var m = safe(function () { return window.Knits.mirror(from.slice(0, tm.index) + '.'); }, null);
        if (!m || !m.text) return l;
        return { from: from, to: String(m.text).replace(/\.\s*$/, '') + tm[1], mirrored: !!m.mirrored, mirrorYourself: !!m.mirrorYourself, unknown: m.unknown };
      });
    }
    var target = opts.newName || prt.name;
    // knit-audit: a bind-off is worked at the BEGINNING of a row; "bind off 7 sts
    // at end of next row" (beg ↔ end swapped) is not something a knitter can do —
    // the mirror is "at the beginning of the next WS (or RS) row". Leave such a
    // row as printed and say so rather than show a wrong instruction.
    res.lines = res.lines.map(function (l) {
      if (l && l.mirrored && /\b(?:bind|cast)\s+off\b[^.]*\bat\s+(?:the\s+)?end\s+of\b|\bBO\b[^.]*\bat\s+(?:the\s+)?end\s+of\b/i.test(String(l.to || ''))) {
        return { from: l.from, to: l.from, mirrored: false, mirrorYourself: true, unknown: ['(bind-off side)'] };
      }
      return l;
    });
    // round 5 (knitter tester #5, W9): a line left "the same" that names the side a stretch
    // ends on or the side a bind-off falls on must swap RS / WS on the mirrored piece
    // ("ending with a RS row", "Bind off 8 sts on next WS row"): never "same as", always
    // "mirror this yourself"; and "beginning of shoulder shaping" is not a row's beginning:
    // a flip of it is not worked out, the pattern's words stay, to mirror yourself
    var SIDE_BOUND = /\bend(?:ing)?\s+(?:with|on)\s+(?:a|an)?\s*(?:RS|WS|right[- ]side|wrong[- ]side)\b|\b(?:next|following|every)\s+(?:RS|WS|right[- ]side|wrong[- ]side)\s+rows?\b|\b(?:RS|WS)\s+rows?\s+only\b/i;
    res.lines = res.lines.map(function (l) {
      if (!l || l.mirrorYourself) return l;
      var same = !(l.mirrored && String(l.to) !== String(l.from));
      if (same && SIDE_BOUND.test(String(l.from || ''))) return { from: l.from, to: l.from, mirrored: false, mirrorYourself: true, unknown: ['(RS / WS)'] };
      if (!same && /\bbeg(?:inning)?\s+of\s+(?:the\s+)?\w+\s+shaping\b/i.test(String(l.from || '')) && /\bend\s+of\s+(?:the\s+)?\w+\s+shaping\b/i.test(String(l.to || ''))) {
        return { from: l.from, to: l.from, mirrored: false, mirrorYourself: true, unknown: ['(shaping)'] };
      }
      return l;
    });
    var unsure = res.lines.filter(function (l) { return l.mirrorYourself; }).length;
    var changed = res.lines.filter(function (l) { return l.mirrored && String(l.to) !== String(l.from); }).length;
    var c = C();
    c.openSheet({
      subject: projectId,
      title: target + ' from ' + src.name,
      cls: 'sheet-knit-mirror',
      build: function (body) {
        body.appendChild(mk('div', 'field-hint', 'Worked out by the app: ' + changed + ' row' + (changed === 1 ? '' : 's') + ' mirrored' +
          (unsure ? ', ' + unsure + ' left as printed for you to mirror yourself' : '') + '. Check them before you knit.'));
        var list = mk('div', 'knit-mirror-list');
        res.lines.forEach(function (l) {
          if (!String(l.from || '').trim()) return;
          var changedHere = !!(l.mirrored && String(l.to) !== String(l.from));
          var r = mk('div', 'knit-mirror-row' + (l.mirrorYourself ? ' unsure' : changedHere ? ' done' : ''));
          r.appendChild(mk('span', 'knit-mirror-badge', l.mirrorYourself ? 'mirror this yourself' : changedHere ? 'worked out by the app' : 'same as ' + src.name));
          r.appendChild(mk('div', 'knit-mirror-to', l.to));
          if (changedHere) r.appendChild(mk('div', 'knit-mirror-from', src.name + ': ' + l.from));
          list.appendChild(r);
        });
        body.appendChild(list);
      },
      footer: [
        { text: 'Cancel', cls: 'btn ghost', onClick: function (api) { api.close(); } },
        {
          text: 'Use these rows', cls: 'btn primary', onClick: function (api) {
            var text = MIRROR_HEAD + src.name + ' (mirrored). Check each row.\n' +
              res.lines.map(function (l) { return l.mirrorYourself && String(l.to || '').trim() ? l.to + MIRROR_FLAG : l.to; }).join('\n');
            api.close();
            if (opts.newName) {
              var made = has(Store, 'addPart') ? Store.addPart(projectId, { name: opts.newName, makeCount: src.makeCount || 1 }) : null;
              if (!made) { c.toast('The app could not add ' + opts.newName); return; }
              Store.updatePart(projectId, made.id, { patternText: text });
              c.render();
              var cc = C();
              // two store steps (the part, then its rows): Undo takes both back
              undoToast(opts.newName + ' added: rows worked out by the app from ' + src.name, function () { Store.undo(); Store.undo(); cc.render(); });
              return;
            }
            Store.updatePart(projectId, partId, { patternText: text });
            c.render();
            undoToast(prt.name + ': rows worked out by the app from ' + src.name);
          }
        }
      ]
    });
  }

  /* P20: needles and yarn for your size */
  function materialsOf(p) {
    var K = window.Knits;
    var cd = p.craftData && typeof p.craftData === 'object' ? p.craftData : {};
    if (cd.materials && typeof cd.materials === 'object') return cd.materials;
    if (!K || typeof K.materials !== 'function') return null;
    var text = typeof cd.materialsText === 'string' ? cd.materialsText
      : p.parts.map(function (q) { return String(q.placementNotes || '') + '\n' + String(q.patternText || ''); }).join('\n');
    return safe(function () { return K.materials(text); }, null);
  }

  function ownedSet(projectId) {
    var bag = safe(function () { return Store.craftSettings(CRAFT) || {}; }, {});
    var all = bag.materialsOwned && typeof bag.materialsOwned === 'object' ? bag.materialsOwned : {};
    return Array.isArray(all[projectId]) ? all[projectId].slice() : [];
  }

  function setOwned(projectId, list) {
    var bag = safe(function () { return Store.craftSettings(CRAFT) || {}; }, {});
    var all = bag.materialsOwned && typeof bag.materialsOwned === 'object' ? JSON.parse(JSON.stringify(bag.materialsOwned)) : {};
    if (list.length) all[projectId] = list; else delete all[projectId];
    setSetting('materialsOwned', all);
  }

  /** Text cut at a word boundary with "…" (and a dangling "[61" or "(5" dropped). */
  function clip(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim().replace(/\s*[\[(][^\])]*$/, '');
    if (s.length <= n) return s;
    var cut = s.slice(0, n).replace(/\s+\S*$/, '').replace(/\s*[\[(][^\])]*$/, '').replace(/[\s,;:.\-–]+$/, '');
    return (cut || s.slice(0, n)) + '…';
  }

  /** The yarn amount for the chosen size: '2 balls' (or the printed list when it cannot tell). */
  function yarnFor(y, size, sizeNames) {
    var per = Array.isArray(y.per) ? y.per : [];
    if (!per.length) return '';
    var n = per.length === 1 ? per[0] : (y.bySize && size < per.length ? per[size] : null);
    var unit = y.unit || 'balls';
    if (n === null || n === undefined) return per.join(' / ') + ' ' + unit + ' (one per size)';
    return n + ' ' + (n === 1 ? unit.replace(/s$/, '') : unit) + (per.length > 1 && sizeNames && sizeNames[size] ? ' (size ' + sizeNames[size] + ')' : '');
  }

  function openMaterialsSheet(projectId) {
    var p = Store.project(projectId);
    if (!p) return;
    var c = C();
    var prt = Store.activePart(p);
    var size = prt ? prt.sizeIndex || 0 : 0;
    var mat = materialsOf(p) || { yarn: [], needles: [] };
    var g = safe(function () { return Store.gaugeOf(p); }, null) || {};
    var owned = ownedSet(projectId);
    c.openSheet({
      subject: projectId,
      title: 'Materials',
      cls: 'sheet-knit-materials',
      build: function (body) {
        var any = false;
        function item(key, label, sub) {
          var r = mk('label', 'knit-mat-row');
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = owned.indexOf(key) >= 0;
          cb.addEventListener('change', function () {
            owned = owned.filter(function (k) { return k !== key; });
            if (cb.checked) owned.push(key);
            setOwned(projectId, owned);
            paintNeed();
          });
          r.appendChild(cb);
          var t = mk('span', 'knit-mat-text');
          t.appendChild(mk('span', 'knit-mat-main', label));
          if (sub) t.appendChild(mk('span', 'knit-mat-sub', sub));
          r.appendChild(t);
          return r;
        }
        var keys = [];
        if (mat.yarn && mat.yarn.length) {
          body.appendChild(mk('div', 'parts-group-head', 'Yarn'));
          mat.yarn.forEach(function (y, i) {
            var k = 'y' + i;
            keys.push({ k: k, label: (y.name || 'Yarn') + ': ' + yarnFor(y, size, p.sizes) });
            body.appendChild(item(k, (y.name || 'Yarn') + (y.alternative ? ' (or)' : ''), yarnFor(y, size, p.sizes)));
          });
          any = true;
        }
        if (mat.needles && mat.needles.length) {
          body.appendChild(mk('div', 'parts-group-head', 'Needles'));
          mat.needles.forEach(function (n, i) {
            var k = 'n' + i;
            var sizes = (n.mm || []).map(function (mm) { return needleLabel(mm); }).filter(Boolean).join(' and ');
            // knit-audit: plain words ("double-pointed", "24 in long"), and the printed
            // line cut at a word with "…", not mid-word ("… 24" [61")
            var kw = { dpn: 'double-pointed', circular: 'circular', straight: 'straight' };
            var kind = (n.kind || []).map(function (x) { return kw[x] || x; }).join(', ') +
              (n.length && n.length.value ? ', ' + n.length.value + ' ' + n.length.unit + ' long' : '');
            keys.push({ k: k, label: 'Needles ' + (sizes || n.text) });
            body.appendChild(item(k, sizes || clip(n.text, 80), [kind, sizes ? '“' + clip(n.text, 100) + '”' : ''].filter(Boolean).join(' · ')));
          });
          any = true;
        } else if (g.needle) {
          body.appendChild(mk('div', 'parts-group-head', 'Needles'));
          body.appendChild(item('g', String(g.needle), 'from the gauge'));
          keys.push({ k: 'g', label: 'Needles ' + g.needle });
          any = true;
        }
        if (!any) {
          body.appendChild(mk('div', 'field-hint', 'No yarn or needle list was read from this pattern. The materials list is usually before the instructions; add the PDF again (⋯ → Add your pattern) to read it.'));
          return;
        }
        var need = mk('div', 'knit-mat-need');
        need.setAttribute('aria-live', 'polite');
        body.appendChild(need);
        function paintNeed() {
          var left = keys.filter(function (x) { return owned.indexOf(x.k) < 0; });
          need.textContent = left.length ? 'Still to get: ' + left.map(function (x) { return x.label; }).join(' · ') : 'You have everything on the list.';
        }
        paintNeed();
        body.appendChild(mk('div', 'field-hint', 'Read from the pattern' + (Array.isArray(p.sizes) && p.sizes.length > 1 ? ', for your size' : '') + '. Needle sizes follow Settings → Knitting.'));
      }
    });
  }

  /* P17: a schematic from the numbers */
  /**
   * The width of the piece row by row, from the stitch counts the counter
   * knows: [{ row, sts }] (rows with no count carry the one before).
   */
  function widthProfile(prt) {
    // to the part's target; with none (an open stretch), to the last row with a count
    var last = prt.targetRows >= 1 ? Math.min(prt.targetRows, 1500) : 0;
    if (!last && has(Store, 'stretchList')) {
      // an open stretch keeps its count for ever: draw it to where the knitter is
      var open = safe(function () { return Store.stretchList(prt); }, []).filter(function (x) { return x.state === 'open'; })[0];
      if (open && open.start) last = Math.max(prt.row || 0, open.start);
    }
    var su = safe(function () { return Store.setupLine(prt); }, null);
    var cur = su && su.count > 0 ? su.count : null;
    var out = [], miss = 0;
    if (cur) out.push({ row: 0, sts: cur });
    for (var r = 1; r <= (last || 1500); r++) {
      var t = safe(function () { return Store.targetFor(prt, r); }, null);
      if (t > 0) { cur = t; miss = 0; } else if (!last && ++miss > 80) break;
      if (cur) out.push({ row: r, sts: cur });
    }
    if (!last) while (out.length > 1 && miss-- > 0) out.pop();
    return out.length >= 2 ? out : null;
  }

  function schematicSvg(prof, g, unit) {
    var perSt = g && g.sts && g.over ? g.over / g.sts : null;
    var perRow = g && g.rows && g.over ? g.over / g.rows : null;
    var mySt = g && g.swatch && g.swatch.sts && g.over ? g.over / g.swatch.sts : null;
    if (!perSt || !perRow) return null;
    var maxSts = 0;
    prof.forEach(function (x) { if (x.sts > maxSts) maxSts = x.sts; });
    var rows = prof[prof.length - 1].row || 1;
    var Wd = maxSts * perSt, H = rows * perRow;
    var scale = 220 / Math.max(Wd, H);
    var w = Wd * scale, h = H * scale;
    var VW = Math.max(w, 120) + 140, VH = h + 60;
    var cx = VW / 2, top = 20;
    var svg = svgEl('svg', { viewBox: '0 0 ' + Math.round(VW) + ' ' + Math.round(VH), 'class': 'knit-schematic', role: 'img' });
    var left = [], right = [];
    prof.forEach(function (x) {
      var hw = x.sts * perSt * scale / 2, y = top + h - x.row * perRow * scale;
      left.push((cx - hw).toFixed(1) + ',' + y.toFixed(1));
      right.unshift((cx + hw).toFixed(1) + ',' + y.toFixed(1));
    });
    svg.appendChild(svgEl('polygon', { points: left.concat(right).join(' '), 'class': 'ks-shape' }));
    function lab(x, y, text, cls) {
      var t = svgEl('text', { x: x, y: y, 'class': cls || 'ks-label', 'text-anchor': 'middle' });
      t.textContent = text;
      svg.appendChild(t);
    }
    var first = prof[0], lastP = prof[prof.length - 1];
    function len(v) { return frac(Math.round(v * (unit === 'in' ? 8 : 10)) / (unit === 'in' ? 8 : 10)) + ' ' + unit; }
    lab(cx, top + h + 16, first.sts + ' sts · ' + len(first.sts * perSt));
    if (lastP.sts !== first.sts) lab(cx, top - 6, lastP.sts + ' sts · ' + len(lastP.sts * perSt));
    var vt = svgEl('text', { x: cx + w / 2 + 8, y: top + h / 2, 'class': 'ks-label', 'text-anchor': 'start' });
    vt.textContent = len(H);
    svg.appendChild(vt);
    var say = 'Widest ' + maxSts + ' sts, ' + len(Wd) + '; ' + rows + ' rows, ' + len(H) + ' long at the pattern’s gauge';
    var diff = null;
    if (mySt) {
      diff = maxSts * mySt - Wd;
      if (Math.abs(diff) >= (unit === 'in' ? 0.25 : 0.5)) {
        lab(cx, top + h + 34, 'your gauge makes this ' + len(Math.abs(diff)) + (diff > 0 ? ' wider' : ' narrower'), 'ks-label ks-warn');
        say += '. Your gauge makes it ' + len(Math.abs(diff)) + (diff > 0 ? ' wider' : ' narrower');
      } else diff = null;
    }
    svg.setAttribute('aria-label', say);
    return { svg: svg, say: say, width: Wd, length: H, diff: diff };
  }

  function openSchematicSheet(projectId) {
    var p = Store.project(projectId);
    if (!p) return;
    var g = safe(function () { return Store.gaugeOf(p); }, null);
    var unit = g && g.unit === 'in' ? 'in' : 'cm';
    C().openSheet({
      subject: projectId,
      title: 'Schematic',
      cls: 'sheet-knit-schematic',
      build: function (body) {
        if (!g || !g.sts || !g.rows) {
          body.appendChild(mk('div', 'field-hint', 'Add the pattern’s gauge (stitches and rows) in the part editor to draw the pieces to size.'));
          return;
        }
        body.appendChild(mk('div', 'field-hint', 'Drawn by the app from the stitch counts at the pattern’s gauge' +
          (Array.isArray(p.sizes) && p.sizes.length > 1 ? ', for your size' : '') + '. An open “work until” stretch is drawn to where you are.'));
        var drawn = 0;
        p.parts.forEach(function (q) {
          var prof = widthProfile(q);
          var s = prof ? schematicSvg(prof, g, unit) : null;
          var box = mk('div', 'knit-schematic-part');
          box.appendChild(mk('div', 'parts-group-head', q.name + (q.makeCount > 1 ? ' ×' + q.makeCount : '')));
          if (s) { box.appendChild(s.svg); box.appendChild(mk('div', 'field-hint', s.say + '.')); drawn++; }
          else box.appendChild(mk('div', 'field-hint', 'Not enough stitch counts in this part to draw it.'));
          body.appendChild(box);
        });
        if (!drawn) body.appendChild(mk('div', 'field-hint', 'No part has enough numbers yet.'));
      }
    });
  }

  /* P9: markers that move, marked stitches, markers carried on (the strip is app.js's) */
  function paintMarkerExtras(p, prt) {
    var strip = document.querySelector('#screen-project .knit-markers:not(.work-markers)');
    if (!strip || strip.hidden) return;
    removeMine(strip);
    var mi = safe(function () { return Store.markerInfo(prt); }, null);
    if (!mi || !mi.markers || !mi.markers.length) return;
    // a marker around a stitch is a ringed stitch
    var btns = strip.querySelectorAll('.knit-marker');
    mi.markers.forEach(function (m, i) {
      var b = btns[i];
      if (!b || m.kind !== 'stitch') return;
      b.textContent = '◉ ' + (m.name ? m.name + ' st' : 'st ' + (m.at + 1));
      b.classList.add('knit-marked-st');
      b.setAttribute('aria-label', 'Marked stitch' + (m.name ? ' ' + m.name : '') + ', stitch ' + (m.at + 1) + '. Tap to rename, hold (or press Delete) to remove');
    });
    var info = strip.querySelector('.knit-marker-info');
    if (mi.marked && Array.isArray(mi.plain) && info) {
      var segs = info.querySelector('.knit-segments');
      if (segs) {
        while (segs.firstChild) segs.removeChild(segs.firstChild);
        mi.plain.forEach(function (n, i) {
          if (i) segs.appendChild(mk('span', 'knit-seg-bar knit-seg-st', ' ◉ '));
          segs.appendChild(mk('span', 'knit-seg', n === null ? '…' : String(n)));
        });
        segs.setAttribute('aria-label', 'Plain stitches between the marked stitches: ' + mi.plain.map(function (n) { return n === null ? 'unknown' : n; }).join(', '));
      }
    }
    var notes = [];
    if (mi.moved) notes.push('moved with this row’s increases');
    // round 8 (W16, knit-engine §16e): the row places more markers than the app read: no gap
    // counts are shown (never "1 | 113"), and the strip says why instead of looking merely bare
    if (mi.incomplete) {
      var segsI = strip.querySelector('.knit-segments');
      if (segsI) segsI.hidden = true;
      // wave M (lace shawl walk): said on the row that places the markers only; on the 265 rows
      // after it "This row places …" was not true (they only slip them)
      var Wm = safe(function () { return Store.repeatInfo(prt).patternRow; }, null);
      // (a set-up row before row 1 places them: said on row 1)
      if (!(typeof mi.basisRow === 'number' && Wm !== null && Wm > Math.max(1, mi.basisRow))) {
        var inc = mine(mk('div', 'knit-marker-incomplete', 'This row places more markers than the app could read, so the stitches between them are not counted here: follow the row’s words.'));
        inc.setAttribute('role', 'note');
        strip.appendChild(inc);
      }
    }
    if (mi.source === 'carried' && mi.from) notes.push('carried on from ' + mi.from);
    if (notes.length) {
      var n = mine(mk('div', 'knit-marker-moved', notes.join(' · ')));
      strip.appendChild(n);
    }
  }

  /* P16: the pattern's own words for the terms on this line */
  function lineTerms(p, text) {
    var list = safe(function () { return Store.glossary(p) || []; }, []);
    var t = ' ' + String(text || '').toLowerCase() + ' ';
    var hits = [];
    list.forEach(function (g) {
      if (!g || !g.abbr || !g.meaning || hits.length >= 12) return;
      var a = String(g.abbr).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (a.length < 2 && !g.fromPattern) return;
      if (new RegExp('(^|[^a-z0-9])' + a + '(?![a-z])').test(t)) hits.push(g);
    });
    // the pattern's own definitions first
    hits.sort(function (a, b) { return (b.fromPattern ? 1 : 0) - (a.fromPattern ? 1 : 0); });
    return hits;
  }

  function paintTerms(p, prt, li, host, W) {
    if (!has(Store, 'glossary')) return;
    var line = li ? li.shown : safe(function () { return Store.lineForRow(prt, W); }, null);
    if (!line || !line.text) return;
    // wave L: words every knitter knows stay out of the chip even when the pattern defines them ("Cont", "Alt", "K", "RS")
    var EVERYDAY = /^(k|p|knit|purl|st|sts|rs|ws|rnd|rnds|row|rows|rep|repeat|pat|patt|pattern|cont|continue|beg|begin|end|rem|alt|alternate|foll|following|inc|dec|tog|approx|est|cm|in|mm|sizes?|st st|stst|garter|rib)$/i;
    var hits = lineTerms(p, line.text).filter(function (g) { return !EVERYDAY.test(String(g.abbr).trim()) && (g.fromPattern || !/^(tbl|yo|sl|pm|sm|rm|mc|cc|cc1|cc2|rev)$/i.test(g.abbr)); });
    if (!hits.length) return;
    var names = hits.slice(0, 3).map(function (g) { return g.abbr; }).join(' · ') + (hits.length > 3 ? ' …' : '');
    var chip = mine(btn('knit-chip knit-terms-chip', '📖 ' + names, 'What ' + hits.map(function (g) { return g.abbr; }).join(', ') + ' mean' + (hits.length === 1 ? 's' : '')));
    chip.addEventListener('click', function (e) { e.stopPropagation(); openTermsSheet(p.id, line.text); });
    host.extra.appendChild(chip);
  }

  function openTermsSheet(projectId, text) {
    var p = Store.project(projectId);
    if (!p) return;
    var hits = lineTerms(p, text);
    C().openSheet({
      subject: projectId,
      title: 'On this row',
      build: function (body) {
        body.appendChild(mk('div', 'knit-terms-line', '“' + String(text).slice(0, 200) + (String(text).length > 200 ? '…' : '') + '”'));
        hits.forEach(function (g) {
          var r = mk('div', 'knit-gloss-row');
          r.appendChild(mk('span', 'knit-gloss-abbr', g.abbr));
          r.appendChild(mk('span', 'knit-gloss-meaning', g.meaning));
          r.appendChild(mk('span', 'knit-gloss-src', g.fromPattern ? 'this pattern' : 'usual meaning'));
          body.appendChild(r);
        });
        if (typeof App.openGlossarySheet === 'function') {
          var all = btn('btn ghost', 'Whole glossary');
          all.addEventListener('click', function () { App.openGlossarySheet(projectId); });
          body.appendChild(all);
        }
      }
    });
  }

  /* P19: your own note on a row, kept for the second sleeve or sock */
  function noteKey(prt, row) {
    // the pair's two halves ("Sock 1", "Sock 2") and the second piece of a ×2 part share notes
    var base = String(prt.name || '').toLowerCase().replace(/\s*(?:\d+|[ab]|left|right|first|second)\s*$/i, '').replace(/\s+/g, ' ').trim() || 'part';
    var h = 5381;
    for (var i = 0; i < base.length; i++) h = ((h * 33) ^ base.charCodeAt(i)) >>> 0;
    return 's' + h.toString(36).slice(0, 9) + '~' + Math.max(0, Math.min(9999, row));
  }

  function rowNote(projectId, prt, row) {
    if (!has(Store, 'stepOverlay')) return '';
    var ov = safe(function () { return Store.stepOverlay(projectId); }, null) || {};
    var e = ov[noteKey(prt, row)];
    return e && e.note ? String(e.note) : '';
  }

  /*
   * Wave L round 4: row notes live in the shared store (Store.addRowNote, data's API) under
   * knitting's stable row key (Store.knitRowKey, knit-engine §8), so a note stays on its row when a
   * stretch is ended or re-planned, and the counter's 📌 strip shows it on that row. This chip adds
   * what the strip does not: the note from the OTHER piece of a pair (Sock 1 → Sock 2), and older
   * notes kept in the steps overlay.
   */
  function sharedNotes() { return has(Store, 'addRowNote') && has(Store, 'rowNotes') && has(Store, 'editRowNote'); }
  function rowKeyOpts(prt, row) {
    var k = has(Store, 'knitRowKey') ? safe(function () { return Store.knitRowKey(prt, row); }, null) : null;
    return k ? { key: k } : undefined;
  }
  function ownRowNote(prt, row) {
    if (!sharedNotes()) return null;
    var list = safe(function () { return Store.rowNotes(prt, row, rowKeyOpts(prt, row)); }, []) || [];
    return list[0] || null;
  }

  function paintRowNote(p, prt, word, host, W) {
    var note = rowNote(p.id, prt, W), from = '';
    var mate = has(Store, 'linkedPart') ? safe(function () { return Store.linkedPart(p, prt); }, null) : null;
    if (!note && mate && sharedNotes()) {
      var mn = ownRowNote(mate, W);
      if (mn && mn.text) { note = String(mn.text); from = mate.name; }
    }
    if (!note) return;
    var chip = mine(btn('knit-chip knit-note-chip', '📝 ' + (from ? from + ': ' : '') + (note.length > 40 ? note.slice(0, 39) + '…' : note),
      (from ? 'Your note from ' + from : 'Your note') + ' on ' + word + ' ' + W + ': ' + note + '. Edit it'));
    chip.addEventListener('click', function (e) { e.stopPropagation(); openRowNoteSheet(p.id, prt.id); });
    host.extra.appendChild(chip);
  }

  function openRowNoteSheet(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    if (!prt || !(sharedNotes() || has(Store, 'setStepNote'))) return;
    var c = C();
    var W = Store.repeatInfo(prt).patternRow;
    var word = wordOf(p, prt);
    var own = ownRowNote(prt, W);
    var area;
    c.openSheet({
      subject: projectId,
      title: 'Note on ' + word + ' ' + W,
      build: function (body) {
        area = document.createElement('textarea');
        area.className = 'knit-note-area';
        area.maxLength = 2000;
        area.rows = 3;
        area.value = own ? String(own.text || '') : rowNote(projectId, prt, W);
        area.placeholder = 'picked up 2 extra at the underarm, switched to 4 mm…';
        body.appendChild(c.field('Your note', area, 'It stays on this ' + word + ' even when a stretch before it is ended or re-planned, and shows on ' + word + ' ' + W + ' of the other ' +
          (prt.makeCount > 1 || (Store.linkedPart && Store.linkedPart(p, prt)) ? 'piece' : 'piece, if you make it again') + '.'));
      },
      footer: [
        { text: 'Cancel', cls: 'btn ghost', onClick: function (api) { api.close(); } },
        {
          text: 'Save', cls: 'btn primary', onClick: function (api) {
            var text = area.value.trim() ? area.value : '';
            api.close();
            if (sharedNotes()) {
              if (own) Store.editRowNote(projectId, own.id, { text: text });
              else if (text) Store.addRowNote(projectId, partId, W, text, rowKeyOpts(prt, W));
              // an older overlay note on this row moves into the shared notes
              if (rowNote(projectId, prt, W) && has(Store, 'setStepNote')) Store.setStepNote(projectId, noteKey(prt, W), null);
            } else {
              Store.setStepNote(projectId, noteKey(prt, W), text || null);
            }
            c.render();
            if (text || own) undoToast(text ? 'Note saved on ' + word + ' ' + W : 'Note removed');
          }
        }
      ]
    });
  }


  /* P14: a clicker or pedal, outside working mode too, and a key you teach it */
  function learnedKeys() {
    var bag = safe(function () { return Store.craftSettings(CRAFT) || {}; }, {});
    return { forward: typeof bag.clickerForward === 'string' ? bag.clickerForward : '', back: typeof bag.clickerBack === 'string' ? bag.clickerBack : '' };
  }

  function keyName(k) {
    return k === ' ' ? 'Space' : k || '—';
  }

  /** 'forward' | 'back' | null for a key on the knitting counter. */
  function clickerAction(e, inWork) {
    var k = e.key, lk = learnedKeys();
    // the shell's own pedal map runs in working mode; here only what it does not know
    var shell = window.WorkMode && typeof WorkMode.keyAction === 'function' ? WorkMode.keyAction(e) : null;
    if (inWork && shell) return null;
    if (lk.forward && k === lk.forward) return 'forward';
    if (lk.back && k === lk.back) return 'back';
    if (!inWork && (k === 'PageDown')) return 'forward';
    if (!inWork && (k === 'PageUp')) return 'back';
    return null;
  }

  function onClickerKey(e) {
    if (learning || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable)) return;
    if (document.querySelector('dialog.sheet') || (window.Tour && typeof Tour.isRunning === 'function' && Tour.isRunning())) return;
    var scr = document.getElementById('screen-project');
    if (!scr || scr.hidden) return;
    var p = safe(function () { return C().currentProject(); }, null);
    if (!p || p.craft !== CRAFT) return;
    var wm = App.workMode;
    var inWork = !!(wm && typeof wm.isOn === 'function' && wm.isOn());
    var act = clickerAction(e, inWork);
    if (!act) return;
    var b = document.getElementById(act === 'forward' ? 'row-plus' : 'row-minus');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    b.click();
  }

  var learning = false;
  function clickerFields(body, ctx) {
    var lk = learnedKeys();
    var wrap = mk('div', 'knit-clicker');
    function row(which, label) {
      var r = mk('div', 'row-flex knit-clicker-row');
      var cur = mk('span', 'knit-clicker-key', keyName(lk[which]));
      var b = btn('btn ghost', 'Teach', 'Teach the ' + label + ' key');
      b.addEventListener('click', function () {
        learning = true;
        cur.textContent = 'Press your clicker now…';
        function got(e) {
          if (e.key === 'Escape') { done(); cur.textContent = keyName(learnedKeys()[which]); return; }
          if (/^(Shift|Control|Alt|Meta)$/.test(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          setSetting(which === 'forward' ? 'clickerForward' : 'clickerBack', e.key);
          cur.textContent = keyName(e.key);
          done();
          if (ctx && ctx.announce) ctx.announce(label + ' key set to ' + keyName(e.key));
        }
        function done() { learning = false; document.removeEventListener('keydown', got, true); clearTimeout(tm); }
        var tm = setTimeout(function () { done(); cur.textContent = keyName(learnedKeys()[which]); }, 15000);
        document.addEventListener('keydown', got, true);
      });
      var clr = btn('btn ghost', 'Clear', 'Forget the ' + label + ' key');
      clr.addEventListener('click', function () { setSetting(which === 'forward' ? 'clickerForward' : 'clickerBack', ''); cur.textContent = keyName(''); });
      r.appendChild(mk('span', 'knit-clicker-label', label));
      r.appendChild(cur);
      r.appendChild(b);
      r.appendChild(clr);
      return r;
    }
    wrap.appendChild(row('forward', 'Row done'));
    wrap.appendChild(row('back', 'Row back'));
    body.appendChild(ctx.field('Clicker or foot pedal', wrap,
      'Page Down / Page Up already work on the counter. Tap Teach and press a button on your clicker if it sends something else.'));
  }

  /* ---- P4: the chart sheet, with your row on it ---- */

  var PAD = 10;   // points of page round the chart, as app.js crops

  function openChartSheet(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    var c = C();
    if (!prt) return;
    var chi = safe(function () { return Store.chartInfo(prt); }, null);
    if (!chi) return;
    var urls = [];
    var KC = window.KnitChart;
    var side = sideFor(p, prt);
    c.openSheet({
      subject: projectId,
      title: chi.name + (chi.row ? ' · row ' + chi.row + (chi.of ? ' of ' + chi.of : '') : ''),
      cls: 'sheet-knit-chart',
      onClose: function () { urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } }); },
      build: function (body) {
        var panels = Array.isArray(chi.panels) && chi.panels.length ? chi.panels : [chi];
        panels.forEach(function (q) {
          var w = mk('div', 'knit-chart-row');
          var dir = side === null ? 'read right to left' : side === 'ws' ? 'WS, read left to right' : side === 'rs' ? 'RS, read right to left' : '';
          if (q.textSource === 'pattern') dir = 'as the pattern writes it';
          w.appendChild(mk('div', 'field-label', (panels.length > 1 ? q.name + ' · ' : '') + (q.row ? 'Row ' + q.row + (q.of ? ' of ' + q.of : '') : 'Row ? (its length is not known)') + (dir && q.row ? ' (' + dir + ')' : '')));
          if (q.fromPart) w.appendChild(mk('div', 'field-hint knit-panel-from', 'Carried on from ' + q.fromPart + ': the panel keeps going where it left off.'));
          if (q.text) w.appendChild(mk('div', 'knit-chart-text', q.text));
          else if (q.row) w.appendChild(mk('div', 'field-hint', q.page && q.page.chart && q.page.chart.image ? 'This chart is a picture, so the app cannot write the row out: read it from the chart below.' : 'This row could not be written out from the chart; read it from the page.'));
          body.appendChild(w);
        });
        // round 5 (knitter tester #33): the panels' rows are written out, but the chart pages exist: one tap away
        if (!chi.page && chartEntries(projectId).length) {
          var pagesB = btn('btn ghost knit-chart-pages', 'See the charts on their pages', 'Open the chart pages kept with this pattern');
          pagesB.addEventListener('click', function () { openChartList(projectId); });
          body.appendChild(pagesB);
        }
        var rc = chi.page && chi.page.chart ? chi.page.chart : null;
        if (rc && Array.isArray(rc.legend)) {
          var legend = rc.legend.filter(function (l) { return l && (l.meaning || l.text); });
          if (legend.length) {
            var key = document.createElement('details');
            key.className = 'knit-gloss-more';
            var ks = document.createElement('summary');
            ks.textContent = 'Key (' + legend.length + ')';
            key.appendChild(ks);
            legend.slice(0, 40).forEach(function (l) {
              var r = mk('div', 'knit-gloss-row');
              r.appendChild(mk('span', 'knit-gloss-abbr', String(l.stitch || l.text || l.sym || '').slice(0, 14)));
              r.appendChild(mk('span', 'knit-gloss-meaning', String(l.meaning || l.text || '')));
              key.appendChild(r);
            });
            body.appendChild(key);
          }
        }
        var stage = mk('div', 'knit-chart-stage');
        body.appendChild(stage);
        var B = window.BlobStore;
        if (!chi.page || !chi.page.key || !B || typeof B.get !== 'function') {
          if (rc && rc.cells && KC) drawFromCells(stage, rc, chi, side, prt);
          else if (chi.textSource !== 'pattern') stage.appendChild(mk('div', 'field-hint', 'The page this chart is printed on is not kept with the project. Add the PDF again (⋯ → Add your pattern) to keep its chart pages.'));
          return;
        }
        stage.appendChild(mk('div', 'field-hint', 'Loading page ' + chi.page.page + '…'));
        B.get(chi.page.key).then(function (blob) {
          while (stage.firstChild) stage.removeChild(stage.firstChild);
          if (!blob) {
            if (rc && rc.cells && KC) drawFromCells(stage, rc, chi, side, prt);
            else stage.appendChild(mk('div', 'field-hint', 'Page ' + chi.page.page + ' is not on this device any more. Add the PDF again (⋯ → Add your pattern) to keep it.'));
            return;
          }
          var url = URL.createObjectURL(blob);
          urls.push(url);
          var img = new Image();
          img.onload = function () { drawOnPage(stage, img, chi, side, prt, p); };
          img.onerror = function () { stage.appendChild(mk('div', 'field-hint', 'The page picture could not be opened.')); };
          img.src = url;
        });
      }
    });
  }

  /**
   * The cropped page with the band, the arrow, the repeat box, the done cells;
   * tap for a cell's meaning; pinch / ctrl+wheel / + − to zoom, one finger to pan.
   * A picture chart: `picture-grid` bands from the grid the app measured (no
   * setup); `picture` gets the two-mark setup, shown step by step.
   */
  function drawOnPage(stage, img, chi, side, prt, p) {
    var KC = window.KnitChart;
    var ch = chi.page.chart || null;
    var s = chi.page.scale > 0 ? chi.page.scale : null;
    var b = ch && ch.bbox;
    var turned = !!(ch && ch.turned);
    var kind = ch && ch.kind ? ch.kind : ch && ch.image ? 'picture' : 'vector';
    var full = false, zoom = 1;
    var tools = mk('div', 'row-flex knit-chart-tools');
    var wholeB = btn('btn ghost', 'Whole page', 'Show the whole page');
    var minus = btn('btn ghost knit-zoom-out', '−', 'Zoom out');
    var plus = btn('btn ghost knit-zoom-in', '+', 'Zoom in');
    tools.appendChild(wholeB);
    tools.appendChild(minus);
    tools.appendChild(plus);
    stage.appendChild(tools);
    var note = mk('div', 'field-hint knit-chart-note');
    note.setAttribute('aria-live', 'polite');
    stage.appendChild(note);
    var wrap = mk('div', 'knit-chart-wrap');
    var cv = document.createElement('canvas');
    cv.className = 'knit-chart-canvas';
    cv.tabIndex = 0;
    wrap.appendChild(cv);
    stage.appendChild(wrap);
    var pop = mk('div', 'knit-cell-pop');
    pop.hidden = true;
    pop.setAttribute('role', 'status');
    stage.appendChild(pop);
    var calRow = mk('div', 'knit-calib-bar');
    stage.appendChild(calRow);

    var canCrop = !!(b && s && !turned && b.x1 > b.x0);
    var vectorBand = !!(ch && ch.cells && canCrop && typeof KC.rowBand === 'function');
    // a measured picture grid without cells (a symbol chart): its rows and columns are
    // known, so a tapped square still has a row and a stitch number
    var gridGeom = !!(ch && !ch.cells && kind === 'picture-grid' && canCrop && ch.rows >= 1 && ch.cols >= 1);
    var frame = null;   // {sx, sy, sw, sh} in image px
    var preview = null; // a calibration being set up, banded live

    function frameNow() {
      if (full || !canCrop) return { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight };
      var sx = Math.max(0, (b.x0 - PAD) * s), sy = Math.max(0, img.naturalHeight - (b.y1 + PAD) * s);
      return { sx: sx, sy: sy, sw: Math.min(img.naturalWidth - sx, (b.x1 - b.x0 + 2 * PAD) * s), sh: Math.min(img.naturalHeight - sy, (b.y1 - b.y0 + 2 * PAD) * s) };
    }
    // PDF points → canvas px of the current frame
    function ptX(x) { return x * s - frame.sx; }
    function ptY(y) { return img.naturalHeight - y * s - frame.sy; }
    function fracX(f) { return f * img.naturalWidth - frame.sx; }
    function fracY(f) { return f * img.naturalHeight - frame.sy; }

    function calOf() { return ch && ch.calib && typeof KC.calib === 'function' ? KC.calib(ch.calib) : null; }
    // marks the knitter set (saveCalib stamps them), not the grid the reader measured
    function calByYou() { return !!(ch && ch.calib && ch.calib.by === 'you'); }

    var bandBox = null;
    function paint() {
      frame = frameNow();
      cv.width = Math.max(1, Math.round(frame.sw));
      cv.height = Math.max(1, Math.round(frame.sh));
      cv.style.width = (zoom * 100) + '%';
      var g = cv.getContext('2d');
      g.drawImage(img, frame.sx, frame.sy, frame.sw, frame.sh, 0, 0, frame.sw, frame.sh);
      var hl = cssVar('--accent') || '#f0a868';
      var pr = cssVar('--primary') || '#7cb342';
      var band = null;
      bandBox = null;
      if (chi.row && vectorBand) band = KC.rowBand(ch, chi.row);
      var k = preview || (!vectorBand ? calOf() : null);
      if (chi.row && k && !band) band = KC.calibBand(k, chi.row);
      if (band) {
        var x0 = band.unit === 'pt' ? ptX(band.x0) : fracX(band.x0), x1 = band.unit === 'pt' ? ptX(band.x1) : fracX(band.x1);
        var y0 = band.unit === 'pt' ? ptY(band.y1) : fracY(band.y0), y1 = band.unit === 'pt' ? ptY(band.y0) : fracY(band.y1);
        bandBox = { x0: x0, y0: y0, x1: x1, y1: y1 };
        g.save();
        g.globalAlpha = 0.28;
        g.fillStyle = hl;
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.globalAlpha = 1;
        // wave L (contrast): the band's edge is a dark line inside a light one, so it
        // stands out at 3:1 or more on a white page and on a dark picture alike, in
        // any theme; the theme's accent rides in the middle
        var lw = Math.max(2, (y1 - y0) * 0.08);
        g.lineWidth = lw + 4;
        g.strokeStyle = '#ffffff';
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        g.lineWidth = lw + 2;
        g.strokeStyle = '#111111';
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        g.lineWidth = lw;
        g.strokeStyle = hl;
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        // stitches done on this row, shaded darker
        if (vectorBand && prt.stitch > 0 && typeof KC.doneCols === 'function') {
          var d = KC.doneCols(ch, chi.row, side, prt.stitch);
          if (d && d.cols.length) {
            g.globalAlpha = 0.35;
            g.fillStyle = pr;
            d.cols.forEach(function (cc) {
              var bx = KC.cellBox(ch, band.r, cc);
              if (bx) g.fillRect(ptX(bx.x0), ptY(bx.y1), ptX(bx.x1) - ptX(bx.x0), ptY(bx.y0) - ptY(bx.y1));
            });
            g.globalAlpha = 1;
          }
        }
        // the way to read it: ← on RS and in the round, → on WS
        var ltr = side === 'ws' || (side === undefined && KC && ch && chi.row % 2 === 0 && !(ch.labelSide && ch.labelSide[chi.row] === 'right'));
        var ah = Math.max(8, Math.min(28, y1 - y0));
        // inside the band at the end you start from, so the row numbers stay readable
        var ax = ltr ? x0 + ah * 0.5 : x1 - ah * 0.5, ay = (y0 + y1) / 2;
        g.fillStyle = hl;
        g.beginPath();
        if (ltr) { g.moveTo(ax + ah * 0.6, ay); g.lineTo(ax - ah * 0.2, ay - ah * 0.45); g.lineTo(ax - ah * 0.2, ay + ah * 0.45); }
        else { g.moveTo(ax - ah * 0.6, ay); g.lineTo(ax + ah * 0.2, ay - ah * 0.45); g.lineTo(ax + ah * 0.2, ay + ah * 0.45); }
        g.closePath();
        g.fill();
        g.restore();
        var how = band.unit !== 'frac' ? '' : preview ? ' · placed from the marks you just made: check it lines up'
          : calByYou() ? ' · placed from your two marks' : kind === 'picture-grid' ? ' · placed from the grid the app measured in the picture' : ' · placed from your two marks';
        note.textContent = 'Row ' + chi.row + ' is marked' + (side === null ? ', read right to left (in the round)' : ltr ? ', read left to right (WS)' : ', read right to left') +
          how + '.' + (vectorBand || gridGeom ? ' Tap a stitch for what it means.' : '');
      } else if (chi.row) {
        note.textContent = turned ? 'This chart is printed sideways, so the row cannot be marked on it: count from the row numbers.'
          : (ch && ch.cells ? 'Row ' + chi.row + ' is not drawn on this chart.' : 'This chart is a picture. Two taps tell the app where its rows are; then it marks your row every time.');
      }
      // the repeat box outlined
      if (vectorBand && ch.repeatBox && ch.repeatBox.c1 >= ch.repeatBox.c0) {
        var rb = ch.repeatBox, r0 = rb.r0 || 0, r1 = rb.r1 == null ? ch.cells.length - 1 : rb.r1;
        var lo = KC.cellBox(ch, r0, rb.c0), hi = KC.cellBox(ch, r1, rb.c1);
        if (lo && hi) {
          g.save();
          g.setLineDash([6, 4]);
          g.lineWidth = 3;
          g.strokeStyle = pr;
          g.strokeRect(ptX(lo.x0), ptY(hi.y1), ptX(hi.x1) - ptX(lo.x0), ptY(lo.y0) - ptY(hi.y1));
          g.restore();
        }
      }
      // the mark lines only for marks a person made (a measured grid needs none drawn over its numbers)
      if (k && !vectorBand && (preview || calByYou() || kind !== 'picture-grid')) drawCalHandles(g, k);
      // the square the arrow keys are on
      if (kcell && !calibrating) {
        var kr = cellRect(kcell.r, kcell.c);
        if (kr) {
          g.save();
          g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.strokeRect(kr.x0, kr.y0, kr.x1 - kr.x0, kr.y1 - kr.y0);
          g.lineWidth = 3; g.strokeStyle = '#111111'; g.strokeRect(kr.x0, kr.y0, kr.x1 - kr.x0, kr.y1 - kr.y0);
          g.restore();
        }
      }
      // a mark being placed with the keyboard: a thick dashed line, light under dark
      if (calibrating && kbY !== null) {
        var yk = fracY(kbY);
        g.save();
        g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(0, yk); g.lineTo(cv.width, yk); g.stroke();
        g.lineWidth = 3; g.setLineDash([8, 5]); g.strokeStyle = '#111111'; g.beginPath(); g.moveTo(0, yk); g.lineTo(cv.width, yk); g.stroke();
        g.restore();
      }
      (calibrating && calMarks || []).forEach(function (m) {
        g.save(); g.fillStyle = cssVar('--primary') || '#7cb342'; g.fillRect(0, fracY(m.y) - 1, cv.width, 3); g.restore();
      });
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', chi.name + ', page ' + chi.page.page + (chi.row ? ', row ' + chi.row + (band ? ' marked' : ' not marked') : '') +
        (calibrating ? '. Up and down arrows move the line, Enter sets it' : vectorBand || gridGeom ? '. Arrow keys move from square to square and say what each one is; plus and minus zoom' : '. Plus and minus zoom'));
    }

    function drawCalHandles(g, k) {
      var col = cssVar('--primary') || '#7cb342';
      g.save();
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.setLineDash([4, 4]);
      [k.top, k.bottom].forEach(function (f) {
        var y = fracY(f);
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(cv.width, y);
        g.stroke();
      });
      g.restore();
    }

    // zoom: keep the point under the fingers (or the band) where it is
    function setZoom(z, cx, cy) {
      z = Math.max(1, Math.min(6, z));
      if (Math.abs(z - zoom) < 0.001) return;
      var r = wrap.getBoundingClientRect();
      var px = cx === undefined ? r.width / 2 : cx - r.left, py = cy === undefined ? r.height / 2 : cy - r.top;
      var fx = (wrap.scrollLeft + px) / (wrap.scrollWidth || 1), fy = (wrap.scrollTop + py) / (wrap.scrollHeight || 1);
      zoom = z;
      cv.style.width = (zoom * 100) + '%';
      wrap.scrollLeft = fx * wrap.scrollWidth - px;
      wrap.scrollTop = fy * wrap.scrollHeight - py;
      minus.disabled = zoom <= 1;
      plus.disabled = zoom >= 6;
    }
    // after a zoom with the buttons: the band in the middle
    function centreOnBand() {
      if (!bandBox || zoom <= 1) return;
      var k = cv.clientWidth / (cv.width || 1);
      wrap.scrollTop = Math.max(0, ((bandBox.y0 + bandBox.y1) / 2) * k - wrap.clientHeight / 2);
      wrap.scrollLeft = Math.max(0, ((bandBox.x0 + bandBox.x1) / 2) * k - wrap.clientWidth / 2);
    }

    wholeB.addEventListener('click', function () {
      full = !full;
      wholeB.textContent = full ? 'Just the chart' : 'Whole page';
      paint();
    });
    if (!canCrop) wholeB.hidden = true;
    minus.addEventListener('click', function () { setZoom(zoom / 1.5); centreOnBand(); });
    plus.addEventListener('click', function () { setZoom(zoom * 1.5); centreOnBand(); });
    minus.disabled = true;
    // pinch with two fingers; one finger pans (the browser scrolls the box natively)
    var pts = {}, pinch = null, moved = false;
    function pinchState() {
      var ids = Object.keys(pts);
      if (ids.length < 2) return null;
      var a = pts[ids[0]], c2 = pts[ids[1]];
      return { d: Math.max(1, Math.sqrt((a.x - c2.x) * (a.x - c2.x) + (a.y - c2.y) * (a.y - c2.y))), x: (a.x + c2.x) / 2, y: (a.y + c2.y) / 2 };
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var st = pinchState();
      if (st) { pinch = { d: st.d, z: zoom }; moved = true; }
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var st = pinchState();
      if (pinch && st) { e.preventDefault(); setZoom(pinch.z * st.d / pinch.d, st.x, st.y); }
    });
    function lift(e) {
      delete pts[e.pointerId];
      if (Object.keys(pts).length < 2) pinch = null;
      if (!Object.keys(pts).length) setTimeout(function () { moved = false; }, 50);
    }
    wrap.addEventListener('pointerup', lift);
    wrap.addEventListener('pointercancel', lift);
    wrap.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;   // a trackpad pinch arrives as ctrl + wheel
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(zoom * 1.5); centreOnBand(); return; }
      if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(zoom / 1.5); centreOnBand(); return; }
      if (calibrating) { if (calKey) calKey(e); return; }
      // wave L (keyboard / screen reader): the arrows walk the squares, each one named
      if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key) || !(vectorBand || gridGeom)) return;
      e.preventDefault();
      var nr = vectorBand ? ch.cells.length : ch.rows, nc = vectorBand ? (ch.cols || ch.cells[0].length) : ch.cols;
      if (!kcell) {
        var r0 = 0;
        if (chi.row) { var first0 = ch.startRow != null ? ch.startRow : 1, st0 = ch.rowStep || 1; r0 = Math.max(0, Math.min(nr - 1, Math.round((chi.row - first0) / st0))); }
        kcell = { r: r0, c: nc - 1 };   // knitting starts at the right
      } else {
        if (e.key === 'ArrowUp') kcell.r = Math.min(nr - 1, kcell.r + 1);
        if (e.key === 'ArrowDown') kcell.r = Math.max(0, kcell.r - 1);
        if (e.key === 'ArrowLeft') kcell.c = Math.max(0, kcell.c - 1);
        if (e.key === 'ArrowRight') kcell.c = Math.min(nc - 1, kcell.c + 1);
      }
      paint();
      sayCell(kcell.r, kcell.c);
    });
    var kcell = null, calKey = null;
    /** The square at chart row index r (0 = bottom), column c (0 = left), in canvas px. */
    function cellRect(r, c) {
      if (vectorBand) { var bx = KC.cellBox(ch, r, c); return bx ? { x0: ptX(bx.x0), y0: ptY(bx.y1), x1: ptX(bx.x1), y1: ptY(bx.y0) } : null; }
      var ph = (b.y1 - b.y0) / ch.rows, pw = (b.x1 - b.x0) / ch.cols;
      return { x0: ptX(b.x0 + c * pw), x1: ptX(b.x0 + (c + 1) * pw), y0: ptY(b.y0 + (r + 1) * ph), y1: ptY(b.y0 + r * ph) };
    }
    function sayCell(r, c) {
      var first = ch.startRow != null ? ch.startRow : 1, step = ch.rowStep || 1, cols = vectorBand ? (ch.cols || ch.cells[0].length) : ch.cols;
      if (vectorBand) {
        var sym = ch.cells[r] ? ch.cells[r][c] : null, en = null;
        for (var i = 0; i < (ch.legend || []).length; i++) if (ch.legend[i].sym === sym) { en = ch.legend[i]; break; }
        if (sym == null) { pop.hidden = false; pop.textContent = 'Row ' + (first + r * step) + ', stitch ' + (cols - c) + ' from the right: no stitch here.'; return; }
        showCell({ r: r, c: c, rowNo: first + r * step, sym: sym, entry: en });
        return;
      }
      pop.hidden = false;
      pop.textContent = 'Row ' + (first + r * step) + ', stitch ' + (cols - c) + ' from the right. The app cannot read the symbols in a picture: match it against the key on the page.';
    }

    // tap a cell: its key meaning
    cv.addEventListener('click', function (e) {
      if (calibrating || moved) return;
      if (!(vectorBand && typeof KC.cellAt === 'function') && !gridGeom) return;
      var r = cv.getBoundingClientRect();
      var px = (e.clientX - r.left) * (cv.width / r.width) + frame.sx;
      var py = (e.clientY - r.top) * (cv.height / r.height) + frame.sy;
      var x = px / s, y = (img.naturalHeight - py) / s;
      if (vectorBand) { showCell(KC.cellAt(ch, x, y)); return; }
      // a symbol picture grid: the square's row and stitch, from the grid measured
      var rr = Math.floor((y - b.y0) / ((b.y1 - b.y0) / ch.rows)), cc = Math.floor((x - b.x0) / ((b.x1 - b.x0) / ch.cols));
      if (rr < 0 || rr >= ch.rows || cc < 0 || cc >= ch.cols) { pop.hidden = true; return; }
      var first = ch.startRow != null ? ch.startRow : 1, step = ch.rowStep || 1;
      pop.hidden = false;
      pop.textContent = 'Row ' + (first + rr * step) + ', stitch ' + (ch.cols - cc) + ' from the right. The app cannot read the symbols in a picture: match it against the key on the page.';
    });
    function showCell(hit) {
      if (!hit) { pop.hidden = true; return; }
      var en = hit.entry;
      pop.hidden = false;
      pop.textContent = 'Row ' + hit.rowNo + ', stitch ' + (ch.cols - hit.c) + ' from the right: ' +
        (en && en.meaning ? en.meaning : en && en.text ? en.text : 'a symbol the key does not explain') +
        (en && en.text && en.meaning && en.text !== en.meaning ? ' (' + en.text + ')' : '');
    }

    // why the app thinks a picture is a chart (knit-charts' reasons), on demand
    if ((kind === 'picture-grid' || kind === 'picture') && Array.isArray(ch.reasons) && ch.reasons.length) {
      var why = document.createElement('details');
      why.className = 'knit-chart-why';
      var ws = document.createElement('summary');
      ws.textContent = 'Why the app thinks this picture is a chart';
      why.appendChild(ws);
      why.appendChild(mk('div', 'field-hint', ch.reasons.join(' · ') + (kind === 'picture-grid' && ch.rowNosRead === false ? ' · rows numbered 1 to ' + ch.rows + ' from the bottom (the printed numbers were not read)' : '')));
      stage.appendChild(why);
    }

    // P4 picture: the one-time two-mark setup
    var calibrating = false, kbY = null, calMarks = null;
    if (!vectorBand && !turned) {
      var needsMarks = !calOf();
      var calB = btn('btn ' + (needsMarks ? 'primary' : 'ghost') + ' knit-calib-start',
        needsMarks ? 'Show the app where the rows are' : kind === 'picture-grid' && !calByYou() ? 'Not lined up? Mark the rows yourself' : 'Mark the rows again');
      calRow.appendChild(calB);
      calB.addEventListener('click', function () { startCalib(); });
    }

    /** A tiny chart with the row to tap lit, and a finger on it: the step shown, not told. */
    function stepPicture(which) {
      var svg = svgEl('svg', { viewBox: '0 0 84 60', 'class': 'knit-calib-pic', 'aria-hidden': 'true' });
      for (var r = 0; r < 5; r++) {
        for (var c = 0; c < 7; c++) {
          var lit = (which === 'top' && r === 0) || (which === 'bottom' && r === 4) || (which === 'count');
          svg.appendChild(svgEl('rect', { x: 4 + c * 10, y: 4 + r * 10, width: 9, height: 9, 'class': 'kcp-cell' + (lit && which !== 'count' ? ' on' : '') }));
        }
        if (which === 'count') {
          var tn = svgEl('text', { x: 78, y: 12 + r * 10, 'class': 'kcp-num', 'text-anchor': 'middle' });
          tn.textContent = String(5 - r);
          svg.appendChild(tn);
        }
      }
      if (which !== 'count') {
        var fy = which === 'top' ? 8 : 48;
        svg.appendChild(svgEl('circle', { cx: 39, cy: fy + 1, r: 6, 'class': 'kcp-finger' }));
      }
      return svg;
    }

    function startCalib() {
      calibrating = true;
      preview = null;
      paint();
      while (calRow.firstChild) calRow.removeChild(calRow.firstChild);
      var marks = calMarks = [];
      var kbHint = mk('div', 'field-hint knit-calib-keys', 'With a keyboard: focus the chart, move the line with ↑ ↓ (Shift for big steps) and press Enter.');
      var stepBox = mk('div', 'knit-calib-step');
      var stepNo = mk('div', 'knit-calib-stepno', 'Step 1 of 3');
      var hint = mk('div', 'knit-calib-hint', 'Tap the middle of the TOP row of the chart.');
      hint.setAttribute('aria-live', 'polite');
      var picHolder = mk('div', 'knit-calib-picbox');
      picHolder.appendChild(stepPicture('top'));
      var stepText = mk('div', 'knit-calib-steptext');
      stepText.appendChild(stepNo);
      stepText.appendChild(hint);
      stepBox.appendChild(picHolder);
      stepBox.appendChild(stepText);
      calRow.appendChild(stepBox);
      calRow.appendChild(kbHint);
      var rowsIn = document.createElement('input');
      rowsIn.type = 'number';
      rowsIn.inputMode = 'numeric';
      rowsIn.min = '1';
      rowsIn.max = '999';
      rowsIn.className = 'knit-calib-rows';
      if (ch && ch.rows >= 1) rowsIn.value = String(ch.rows);
      var firstIn = document.createElement('input');
      firstIn.type = 'number';
      firstIn.inputMode = 'numeric';
      firstIn.min = '0';
      firstIn.value = '1';
      firstIn.className = 'knit-calib-first';
      var save = btn('btn primary knit-calib-save', 'Save the marks');
      save.disabled = true;
      var again = btn('btn ghost knit-calib-again', 'Start again', 'Clear the marks and tap again');
      var cancel = btn('btn ghost knit-calib-cancel', 'Cancel', 'Stop marking; nothing is changed');
      var form = mk('div', 'row-flex knit-calib-form');
      form.appendChild(C().field('Rows from the top mark to the bottom mark (both counted)', rowsIn));
      form.appendChild(C().field('The bottom row is row', firstIn));
      form.hidden = true;
      calRow.appendChild(form);
      var acts = mk('div', 'row-flex knit-calib-acts');
      acts.appendChild(save);
      acts.appendChild(again);
      acts.appendChild(cancel);
      calRow.appendChild(acts);
      function livePreview() {
        if (marks.length < 2) return;
        var top = Math.min(marks[0].y, marks[1].y), bottom = Math.max(marks[0].y, marks[1].y);
        preview = KC.calib({ top: top, bottom: bottom, rows: parseInt(rowsIn.value, 10), first: parseInt(firstIn.value, 10) || 1,
          x0: frame.sx / img.naturalWidth, x1: (frame.sx + frame.sw) / img.naturalWidth });
        save.disabled = !preview;
        paint();
        if (!preview) note.textContent = 'Type how many rows there are from the top mark to the bottom mark.';
      }
      function onTap(e) {
        if (moved) return;
        var r = cv.getBoundingClientRect();
        var fy = ((e.clientY - r.top) * (cv.height / r.height) + frame.sy) / img.naturalHeight;
        var fx = ((e.clientX - r.left) * (cv.width / r.width) + frame.sx) / img.naturalWidth;
        setMark(fx, fy);
      }
      // the keyboard path: a line that ↑ ↓ move (drawn live), Enter sets the mark
      calKey = function (e) {
        if (marks.length >= 2) return;
        var top0 = frame.sy / img.naturalHeight, bot0 = (frame.sy + frame.sh) / img.naturalHeight;
        if (kbY === null) kbY = marks.length ? bot0 - (bot0 - top0) * 0.1 : top0 + (bot0 - top0) * 0.1;
        var stepF = (bot0 - top0) * (e.shiftKey ? 0.05 : 0.005);
        if (e.key === 'ArrowUp') { e.preventDefault(); kbY = Math.max(top0, kbY - stepF); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); kbY = Math.min(bot0, kbY + stepF); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var yk = kbY; kbY = null; setMark(0.5, yk); return; }
        else return;
        paint();
        pop.hidden = false;
        pop.textContent = 'Line ' + Math.round((kbY - top0) / (bot0 - top0) * 100) + '% of the way down. Press Enter when it is on the middle of the ' + (marks.length ? 'bottom' : 'top') + ' row.';
      };
      function setMark(fx, fy) {
        marks.push({ x: fx, y: fy });
        paint();
        if (marks.length === 1) {
          stepNo.textContent = 'Step 2 of 3';
          hint.textContent = 'Now tap the middle of the BOTTOM row.';
          pop.hidden = true;
          picHolder.replaceChild(stepPicture('bottom'), picHolder.firstChild);
        }
        if (marks.length >= 2) {
          cv.removeEventListener('click', onTap);
          pop.hidden = true;
          kbHint.hidden = true;
          stepNo.textContent = 'Step 3 of 3';
          hint.textContent = 'How many rows are there from the top mark to the bottom mark, both counted? The band moves as you type: check it sits on your row.';
          picHolder.replaceChild(stepPicture('count'), picHolder.firstChild);
          form.hidden = false;
          livePreview();
          try { rowsIn.focus(); } catch (e2) { /* ignore */ }
        }
      }
      rowsIn.addEventListener('input', livePreview);
      firstIn.addEventListener('input', livePreview);
      cv.addEventListener('click', onTap);
      function stop() {
        cv.removeEventListener('click', onTap);
        calibrating = false;
        preview = null;
        kbY = null;
        calMarks = null;
        calKey = null;
        while (calRow.firstChild) calRow.removeChild(calRow.firstChild);
      }
      again.addEventListener('click', function () { stop(); startCalib(); });
      cancel.addEventListener('click', function () {
        stop();
        paint();
        var cb = btn('btn ' + (calOf() ? 'ghost' : 'primary') + ' knit-calib-start', calOf() ? 'Mark the rows again' : 'Show the app where the rows are');
        cb.addEventListener('click', function () { startCalib(); });
        calRow.appendChild(cb);
      });
      save.addEventListener('click', function () {
        if (!preview) { C().toast('Type how many rows the chart has'); return; }
        var cal = preview;
        cal.by = 'you';
        var calOf0 = ch && ch.calib ? ch.calib : null;   // for Undo
        if (saveCalib(p.id, chi, cal)) {
          ch = ch || {};
          ch.calib = cal;
          stop();
          undoToast('Rows marked. The app places each row from these marks.', function () { Store.undo(); ch.calib = calOf0; C().render(); paint(); });
          paint();
          var cb = btn('btn ghost knit-calib-start', 'Mark the rows again');
          cb.addEventListener('click', function () { startCalib(); });
          calRow.appendChild(cb);
        }
      });
    }
    paint();
  }

  /**
   * Wave L (knit-ux): every chart kept with the project, even one no row names
   * (the lace shawl's three charts are written out row by row, so no chip ever
   * led to them). ⋯ → Charts lists them; a tap opens the page with zoom and the key.
   */
  function chartEntries(projectId) {
    var list = has(Store, 'chartPages') ? safe(function () { return Store.chartPages(projectId); }, []) || [] : [];
    var seen = {};
    return list.filter(function (e) {
      var nm = String(e.name || (e.chart && e.chart.name) || '').trim();
      var k = e.page + '|' + nm;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  function openChartList(projectId) {
    var p = Store.project(projectId);
    if (!p) return;
    var list = chartEntries(projectId);
    var c = C();
    c.openSheet({
      subject: projectId,
      title: 'Charts in this pattern',
      cls: 'sheet-knit-chartlist',
      build: function (body) {
        if (!list.length) {
          body.appendChild(mk('p', 'muted', 'No charts were found in this pattern. A chart printed as a picture is looked for when the PDF is imported.'));
          return;
        }
        body.appendChild(mk('p', 'field-hint', 'Each chart on its page, with its key. When a row of the pattern names a chart, the ▦ chip on the counter opens it with your row marked.'));
        list.forEach(function (e) {
          var nm = String(e.name || (e.chart && e.chart.name) || 'Chart').trim() || 'Chart';
          var ch = e.chart || {};
          var kind = ch.kind === 'picture-grid' ? 'a picture the app measured' : ch.kind === 'picture' || ch.image ? 'a picture' : 'read square by square';
          var b = btn('knit-chartlist-row', '', 'Open ' + nm + ', page ' + e.page);
          b.appendChild(mk('span', 'knit-chartlist-name', '▦ ' + nm));
          b.appendChild(mk('span', 'knit-chartlist-sub', 'Page ' + e.page + (ch.rows && ch.cols ? ' · ' + ch.rows + ' rows × ' + ch.cols + ' sts' : '') + ' · ' + kind));
          b.addEventListener('click', function () { openChartPage(projectId, e); });
          body.appendChild(b);
        });
      }
    });
  }

  function openChartPage(projectId, e) {
    var p = Store.project(projectId);
    var prt = p ? Store.activePart(p) : null;
    if (!p || !prt) return;
    var nm = String(e.name || (e.chart && e.chart.name) || 'Chart').trim() || 'Chart';
    var chi = { name: nm, row: null, of: null, page: e };
    var urls = [];
    var side = sideFor(p, prt);
    C().openSheet({
      subject: projectId,
      title: nm,
      cls: 'sheet-knit-chart',
      onClose: function () { urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (er) { /* ignore */ } }); },
      build: function (body) {
        var rc = e.chart;
        if (rc && Array.isArray(rc.legend)) {
          var legend = rc.legend.filter(function (l) { return l && (l.meaning || l.text); });
          if (legend.length) {
            var key = document.createElement('details');
            key.className = 'knit-gloss-more';
            key.open = true;
            var ks = document.createElement('summary');
            ks.textContent = 'Key (' + legend.length + ')';
            key.appendChild(ks);
            legend.slice(0, 40).forEach(function (l) {
              var r = mk('div', 'knit-gloss-row');
              r.appendChild(mk('span', 'knit-gloss-abbr', String(l.stitch || l.text || l.sym || '').slice(0, 14)));
              r.appendChild(mk('span', 'knit-gloss-meaning', String(l.meaning || l.text || '')));
              key.appendChild(r);
            });
            body.appendChild(key);
          }
        }
        var stage = mk('div', 'knit-chart-stage');
        body.appendChild(stage);
        var B = window.BlobStore;
        if (!e.key || !B || typeof B.get !== 'function') {
          if (rc && rc.cells) drawFromCells(stage, rc, { name: nm, row: (rc.startRow != null ? rc.startRow : 1) }, side, prt);
          else stage.appendChild(mk('div', 'field-hint', 'The page this chart is printed on is not kept with the project. Add the PDF again (⋯ → Add your pattern) to keep its chart pages.'));
          return;
        }
        stage.appendChild(mk('div', 'field-hint', 'Loading page ' + e.page + '…'));
        B.get(e.key).then(function (blob) {
          while (stage.firstChild) stage.removeChild(stage.firstChild);
          if (!blob) { stage.appendChild(mk('div', 'field-hint', 'Page ' + e.page + ' is not on this device any more. Add the PDF again (⋯ → Add your pattern) to keep it.')); return; }
          var url = URL.createObjectURL(blob);
          urls.push(url);
          var img = new Image();
          img.onload = function () { drawOnPage(stage, img, chi, side, prt, p); };
          img.src = url;
        });
      }
    });
  }

  /** Keep a calibration with the chart (craftData.charts[n].calib). */
  function saveCalib(projectId, chi, cal) {
    if (!has(Store, 'chartPages') || !has(Store, 'setChartPages')) return false;
    var list = safe(function () { return Store.chartPages(projectId); }, []) || [];
    var hit = false;
    list.forEach(function (e) {
      if (e.page === chi.page.page && (!chi.name || !e.name || e.name === chi.page.name || e.name === chi.name)) {
        e.chart = e.chart && typeof e.chart === 'object' ? e.chart : { name: e.name, image: true, cells: null };
        e.chart.calib = cal;
        hit = true;
      }
    });
    if (!hit) return false;
    Store.setChartPages(projectId, list);
    return true;
  }

  /** No page picture: draw the read chart from its cells. */
  function drawFromCells(stage, ch, chi, side, prt) {
    var svg = chartStripSvg(ch, chi.row, side, prt.stitch);
    if (!svg) return;
    stage.appendChild(mk('div', 'field-hint', 'The page is not kept with the project; this is the chart as the app read it, around row ' + chi.row + '.'));
    svg.setAttribute('class', 'knit-chart-strip knit-chart-strip-sheet');
    stage.appendChild(svg);
  }

  function cssVar(name) {
    try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { return ''; }
  }

  /* ---- the stretch list sheet (⋯ → Stretches) ---- */

  function openStretchSheet(projectId, partId) {
    var p = Store.project(projectId);
    var prt = p ? Store.part(p, partId) : null;
    if (!prt || !has(Store, 'stretchList')) return;
    var c = C();
    var word = wordOf(p, prt);
    c.openSheet({
      subject: projectId,
      title: 'Stretches in ' + prt.name,
      build: function (body) {
        var list = safe(function () { return Store.stretchList(prt); }, []);
        if (!list.length) { body.appendChild(mk('div', 'field-hint', 'No “work until it measures” stretches in this part.')); return; }
        body.appendChild(mk('div', 'field-hint', 'A stretch is worked until you say it is long enough. Nothing after an open stretch has a ' + word + ' number yet.'));
        list.forEach(function (x) {
          var r = mk('div', 'knit-stretch-item knit-stretch-' + x.state);
          var where = x.start === null ? 'after the one before it' : x.end === null ? 'from ' + word + ' ' + x.start + ', open' : word + 's ' + x.start + '–' + x.end + (x.state === 'planned' ? ' (planned ≈)' : '');
          r.appendChild(mk('div', 'knit-stretch-where', where));
          r.appendChild(mk('div', 'knit-stretch-line', String(x.line && x.line.text || '').slice(0, 140)));
          if (x.end !== null && has(Store, 'reopenStretch')) {
            var b = btn('btn ghost', 'Reopen', 'Reopen this stretch');
            b.addEventListener('click', function () {
              if (Store.reopenStretch(projectId, partId, x.key)) { c.closeAllSheets(); c.render(); undoToast('Stretch open again'); }
            });
            r.appendChild(b);
          }
          body.appendChild(r);
        });
      }
    });
  }

  /* ================================================================== *
   * 7. Registration
   * ================================================================== */

  App.registerCraft({
    id: CRAFT,
    name: 'Knitting',
    label: 'Knitting',
    emoji: '🧣',
    tagline: 'The row counter, reading knitting patterns: RS/WS, markers, k2tog and C6F.',
    usesCounter: true,
    parser: 'Knits',
    parserExtras: { checklistStart: CHECKLIST_START, checklistSections: CHECKLIST_SECTIONS },
    sectionNames: SECTION_NAMES.slice(),
    settingsFields: settingsFields,
    menuItems: menuItems,
    tourId: CRAFT,
    faq: FAQ,
    // wave K (knit-ui): called by js/app.js at the end of updateKnitWidgets
    counterPaint: counterPaint,
    // wave L (shell-ux §11): milestones in a knitter's words
    milestone: milestone,
    // wave L (shell-ux §10): stretches and measurements above the counter's diary
    history: history,
    // wave L (knit-ux): "Try a sample" (shell-ux §4)
    sample: sample,
    onInit: function () {
      if (window.Tour && typeof window.Tour.register === 'function') {
        try { window.Tour.register(TOUR); } catch (e) { /* the counter tour still runs */ }
      }
      try { document.addEventListener('keydown', onClickerKey); } catch (e3) { /* no clicker keys */ }
      // round 3: + does not count a row while a step before row 1 is open (capture: before app.js)
      try { if (!guardPlus.on) { document.addEventListener('click', guardPlus, true); guardPlus.on = true; } } catch (e4) { /* + counts as before */ }
    }
  });

  window.AppKnitting = {
    counterPaint: counterPaint,
    // wave L: the stretch card for a crochet part too (Store.isPhasePart): js/app.js mounts it
    paintStretchCard: paintStretchCard,
    openChartSheet: openChartSheet,
    openStretchSheet: openStretchSheet,
    openMeasureSheet: openMeasureSheet,
    openRowNoteSheet: openRowNoteSheet,
    openTermsSheet: openTermsSheet,
    openMirrorSheet: openMirrorSheet,
    openMaterialsSheet: openMaterialsSheet,
    openSchematicSheet: openSchematicSheet,
    openPickupSheet: openPickupSheet,
    mirrorSource: mirrorSource,
    mirrorTwin: mirrorTwin,
    pastEnd: pastEnd,
    repeatTrusted: repeatTrusted,
    partInRounds: partInRounds,
    clip: clip,
    materialsOf: materialsOf,
    widthProfile: widthProfile,
    schematicSvg: schematicSvg,
    yarnFor: yarnFor,
    __hookOnly: true,
    menuItems: menuItems,
    sample: sample,
    makeSample: makeSample,
    notReadAll: notReadAll,
    history: history,
    stretchCountShown: stretchCountShown,
    milestone: milestone,
    openNotReadSheet: openNotReadSheet,
    openAltSheet: openAltSheet,
    measured: measured,
    noteKey: noteKey,
    clickerAction: clickerAction,
    endStretch: endStretchNow,
    useEstimate: useEstimateNow,
    ui: {
      frac: frac,
      stretchText: stretchText,
      repeatText: repeatText,
      panelShort: panelShort,
      panelChip: panelChip,
      colourText: colourText,
      shapingText: shapingText,
      blockSchedule: blockSchedule,
      proseSteps: proseSteps,
      shortRowPieces: shortRowPieces,
      chartStripSvg: chartStripSvg,
      chartWords: chartWords,
      rowFrame: rowFrame
    },
    settings: settings,
    needleLabel: needleLabel,
    needleSizes: NEEDLES.map(function (n) { return { mm: n[0], us: n[1], uk: n[2] }; }),
    sectionNames: SECTION_NAMES.slice(),
    templates: TEMPLATES.map(function (t) { return t.id; })
  };
})();
