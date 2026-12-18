// js/patterns.js
// window.Patterns - crochet pattern-text parser (v2). Pure functions, no DOM.
//
// Sections of this file:
//   1. small helpers / normalisation
//   2. stitch vocabulary
//   3. row + setup markers
//   4. explicit stitch counts (multi-size aware)
//   5. size names
//   6. evaluate() - computed counts (tokenizer + vocabulary)
//   7. headers / sections / notes / repeat suggestions
//   8. parse(), targetFor(), lineFor(), summary(), splitSections()
//   9. expand() - the stitch-by-stitch reading (cells, colours, geometry)
//   9b. motif anchors - how many corners / spaces / group-gaps the round
//       below left, which is the only place a motif round's repeat count is
//       written down (roundStruct, anchorHits, anchorReps)
//  10. row plumbing, back-references (refTarget)
//  11. shape hints (startHint, workMode, stuffingHint)
'use strict';

(function () {

  // =====================================================================
  // 0. The craft profile. Everything below that is CROCHET rather than
  //    pattern-reading lives in this one object; Patterns.createParser(p)
  //    builds the same engine over another craft's profile (js/knits.js).
  //    A key a profile leaves out falls back to crochet's (profileWith).
  // =====================================================================

  var CROCHET = {
    id: 'crochet',
    // [regexSource, produced, consumed]; produced/consumed may also be
    // functions of the match (m = the exec of '^(?:source)$' on the word),
    // for names whose count is in the name (knitting's C6F).
    vocab: [
      // compound forms first ("Hdc Inc" / "HdcInc" behave like inc)
      ['(?:hdc|sc|dc|tr)\\s*inc(?:rease)?', 2, 1],
      ['(?:hdc|sc|dc|tr)\\s*dec(?:rease)?', 1, 2],
      ['sl\\s*st(?:itch)?(?:es)?', 1, 1],
      ['slst', 1, 1],
      ['slip\\s+stitch(?:es)?', 1, 1],
      // Post stitches (06 #3): the backbone of ribbing, baskets, cuffs and
      // textured blankets. They must sit above the plain stitches so "fpdc"
      // never reads as an "f" and a "dc".
      ['(?:fp|bp)(?:trtr|dtr|htr|hdc|sc|dc|tr)', 1, 1],
      ['(?:sc|hdc|dc|tr)3tog', 1, 3],
      ['sc2tog', 1, 2],
      ['hdc2tog', 1, 2],
      ['dc2tog', 1, 2],
      ['inv\\.?\\s*dec', 1, 2],
      ['invdec', 1, 2],
      ['decrease', 1, 2],
      ['dec', 1, 2],
      ['increase', 2, 1],
      ['incr', 2, 1],
      ['inc', 2, 1],
      ['fsc', 1, 0],
      ['spike\\s*(?:sc|hdc|dc|tr)?', 1, 1],
      // A STANDING stitch is an ordinary stitch begun on a fresh loop instead of
      // a turning chain - "1 standing tr in any 2ch sp" is how every Stylecraft
      // motif joins a new colour, and it is one stitch made for one consumed.
      // Without this the whole segment failed to tokenise and the round lost it.
      ['standing\\s*(?:sc|hdc|dc|htr|dtr|trtr|ttr|tr)', 1, 1],
      ['crossed\\s+(?:dc|tr)', 2, 2],
      ['x[- ]?st(?:itch)?', 2, 2],
      ['v[- ]?st(?:itch)?', 2, 1],
      ['picot', 0, 0],
      // UK terms. "htr" and "ttr"/"trtr" have to be matched before "tr" or the
      // leading letter is left behind and the row never computes.
      ['trtr', 1, 1],
      ['ttr', 1, 1],
      ['dtr', 1, 1],
      ['htr', 1, 1],
      ['hdc', 1, 1],
      ['tr(?:eble)?', 1, 1],
      ['dc', 1, 1],
      ['sc', 1, 1],
      ['puff(?:\\s*st(?:itch)?)?', 1, 1],
      ['bobble', 1, 1],
      ['popcorn', 1, 1],
      ['cluster', 1, 1],
      ['shell', 1, 1],
      ['bbl', 1, 1],
      ['skip', 0, 1],
      ['miss', 0, 1],
      ['sk', 0, 1]
    ],
    // Segments that contribute nothing to the stitch count.
    zeroRes: [
      /^ch(?:ain)?\s*\d*\s*(?:st|sts|ch|chs)?$/i,
      /^ch(?:ain)?\s*\d+\b/i,
      /^ch(?:ain)?\b\s*$/i,
      /^turn\b/i, /^do\s*not\b/i, /^don't\b/i, /^join\b/i, /^fasten\s+off\b/i,
      /^tie\s+off\b/i, /^flip\b/i, /^with\b/i, /^using\b/i, /^pull\b/i,
      /^leave\b/i, /^leaving\b/i, /^cut\b/i, /^stuff\b/i, /^start\s+stuffing\b/i,
      /^place\b/i, /^add\b/i, /^put\b/i, /^mark\b/i, /^before\b/i, /^after\b/i,
      // "12sc, Attach tail (3sc through both sides of Tail and into body), 21sc"
      // - "attach X" costs nothing by itself; the stitches that do the joining
      // are spelled out in the bracket beside it and are counted there.
      /^attach\b/i,
      /^now\b/i, /^instead\b/i, /^this\b/i, /^these\b/i, /^colou?r\s+change\b/i,
      /^change\s+to\b/i, /^switch\s+to\b/i, /^in\s+(?:yellow|black|white|mc|cc|a|b)\s*$/i,
      /^(?:mr|magic\s*ring|magic\s*circle)\s*$/i,
      /^[a-z]$/i, /^into\b/i, /^fold\b/i, /^sew\b/i, /^lay\b/i, /^pinch\b/i,
      // a stray stitch total, e.g. the "30" of a trailing "(30)" / "30 sts"
      // (NOT "2sc", which is two single crochets)
      /^\d+\s*(?:sts?|stitches?|total)?$/i
    ],
    // the count-from-nothing start: "6 sc in MR" / "MR with 6" / "MR 6 sc."
    mrRe1: new RegExp('^(\\d+)\\s*(?:sc|sts?|dc|hdc|tr)?\\s*(?:in|into)\\s+(?:a\\s+|the\\s+)?(?:mr|magic\\s*ring|magic\\s*circle|magic\\s*loop|ring|circle)\\b', 'i'),
    mrRe2: new RegExp('^(?:mr|magic\\s*ring|magic\\s*circle)\\s*(?:with\\s+)?(\\d+)', 'i'),
    mrOnlyRe: /^(?:make\s+(?:a\s+)?)?(?:mr|magic\s+(?:ring|circle|loop))\s*(?:with|,|:)?\s*(\d+)\s*(?:sc|hdc|dc|htr|tr)\b\s*(?:in(?:to)?\s+(?:the\s+)?(?:ring|mr|[a-z]+))?\s*\.?$/i,
    prefixRe: /^(?:blo|flo|back\s+loop\s+only|front\s+loop\s+only|work\s+a|work|then|and)\s+/i,
    imperativeRe: /^(?:make|use|using|start|begin|work|continue|repeat|rep|sew|stuff|fasten|join|attach|turn|skip|insert|place|add|cut|leave|change|weave|thread|pull|fold|close|mark|pinch|do|don'?t|now|then|next|follow|check|keep|take|hold|count)\b/i,
    // wave G: the pieces a part header names
    partNounRe: /\b(?:heads?|body|bodies|arms?|legs?|ears?|eyes?|tails?|wings?|feet|foot|hands?|paws?|horns?|antlers?|antennae?|nose|snout|muzzle|beak|fins?|shell|hat|scarf|sleeves?|cuffs?|stalks?|leaf|leaves|petals?|spikes?|mane|cheeks?|hood|mitts?|mittens?|boots?|shoes?|base|motif|square|panel)\b/i,
    // the things a placing note places
    placeNounRe: /\b(?:eyes?|nose|noses|mouth|muzzles?|snouts?|beaks?|ears?|arms?|legs?|feet|foot|hands?|paws?|tails?|horns?|wings?|fins?|heads?|body|bodies|buttons?|key\s*rings?|keyrings?|eyebrows?|eyelids?|cheeks?|whiskers?|antennae?|pupils?|hats?|scarf|scarves|bows?|stars?|hearts?|petals?|leaf|leaves|spots?|stripes?|patch(?:es)?|pieces?|limbs?)\b/i,
    // [prefix, type, US height, UK height] - see section 10
    stitchH: [
      [/^(?:trtr|ttr|quad)/, 'dtr', 3.3, 3.3],
      [/^dtr/, 'dtr', 3.3, 2.68],
      [/^htr/, 'hdc', 1.34, 1.34],
      [/^hdc/, 'hdc', 1.34, 1.34],
      [/^(?:tr|treble)/, 'tr', 2.68, 2.01],
      [/^dc/, 'dc', 2.01, 1],
      [/^(?:slst|slipst|slip|sl|ss)/, 'sl', 0.3, 0.3],
      [/^(?:fsc|sc)/, 'sc', 1, 1],
      [/^ch/, 'ch', 0, 0]
    ],
    slWidth: 0.7,
    // [abbr, meaning, optional regex source] for glossary(): only the entries
    // a pattern actually uses are offered
    glossary: [
      ['ch', 'chain'], ['sl st', 'slip stitch', 'sl\\s*st|slst'], ['sc', 'single crochet (US)'],
      ['hdc', 'half double crochet (US)'], ['dc', 'double crochet (US; UK treble)'],
      ['tr', 'treble crochet (US)'], ['htr', 'half treble (UK)'], ['dtr', 'double treble'],
      ['inc', 'increase: 2 stitches in one'], ['dec', 'decrease: 2 stitches worked together'],
      ['sc2tog', 'single crochet 2 together'], ['invdec', 'invisible decrease', 'inv\\.?\\s*dec'],
      ['MR', 'magic ring', 'mr|magic\\s*ring'], ['BLO', 'back loop only'], ['FLO', 'front loop only'],
      ['FPdc', 'front post double crochet'], ['BPdc', 'back post double crochet'],
      ['sk', 'skip'], ['sp', 'space'], ['st(s)', 'stitch(es)', 'sts?'], ['rnd', 'round', 'rnds?'],
      ['rep', 'repeat'], ['beg', 'beginning'], ['FO', 'fasten off'], ['yo', 'yarn over'],
      ['tog', 'together'], ['RS', 'right side'], ['WS', 'wrong side']
    ]
  };

  function profileWith(p) {
    var out = {}, k;
    for (k in CROCHET) if (Object.prototype.hasOwnProperty.call(CROCHET, k)) out[k] = CROCHET[k];
    if (p && p !== CROCHET) for (k in p) if (Object.prototype.hasOwnProperty.call(p, k)) out[k] = p[k];
    return out;
  }

  /**
   * The whole reader, built over one craft profile. `window.Patterns` is
   * createParser(CROCHET); js/knits.js builds window.Knits the same way.
   * (The body below keeps its original indentation.)
   */
  function createParser(profile) {
  var PROFILE = profileWith(profile);
  // wave L (crochet-engine): rules for crochet garments only (knitting keeps its own)
  var IS_CROCHET = PROFILE.id === 'crochet';
  // =====================================================================
  // 1. Helpers
  // =====================================================================

  var DASHES = /[\u2010-\u2015\u2212]/g;

  function normDashes(s) { return s.replace(DASHES, '-'); }

  // --- Unicode hygiene (06 #7) -----------------------------------------
  // Text pasted from a web page, a Google Doc or a justified-typeset PDF
  // carries characters none of the rules below would ever match: a soft
  // hyphen inside "in-crease", a zero-width space in front of "Rnd 6", a
  // fullwidth "\uff17", a "\u25aa" bullet, a curly quote in a 6" measurement, a
  // non-breaking space between a number and its unit. Each one used to make
  // a whole round disappear from the count, silently. Fold them all to ASCII
  // before anything looks at the line.
  var INVISIBLE_RE = /[\u0000\u00ad\u200b-\u200d\u2060\ufeff]/g;
  var NBSP_RE = /[\u00a0\u2007\u202f]/g;
  // "exotic" bullets: any of these in front of a round is the same "-".
  var BULLET_RE = /[\u2022\u2023\u25e6\u25aa\u25ab\u25cf\u25cb\u25fe\u00b7\u2027\u2043\u2219]/g;
  var FULLWIDTH_RE = /[\uff01-\uff5e]/g;
  var SQUOTE_RE = /[\u2018\u2019\u201a\u201b\u2032]/g;
  var DQUOTE_RE = /[\u201c\u201d\u201e\u201f\u2033]/g;

  function normUnicode(s) {
    return String(s == null ? '' : s)
      .replace(INVISIBLE_RE, '')
      .replace(FULLWIDTH_RE, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      })
      .replace(NBSP_RE, ' ')
      .replace(BULLET_RE, '-')
      .replace(SQUOTE_RE, '\'')
      .replace(DQUOTE_RE, '"');
  }

  function trimLine(s) {
    return normDashes(normUnicode(s))
      .replace(/\s+$/, '')
      .replace(/^\s+/, '');
  }

  function titleCase(s) {
    return s.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  function num(s) { var n = parseInt(s, 10); return isNaN(n) ? null : n; }

  // Typos seen in real PDFs.
  function fixTypos(s) {
    return s
      .replace(/\binx\b/gi, 'inc')
      .replace(/\beact\b/gi, 'each')
      .replace(/\bevry\b/gi, 'every')
      .replace(/\bstich(es)?\b/gi, 'stitch$1');
  }

  // =====================================================================
  // 2. Stitch vocabulary  (produced, consumed)
  // =====================================================================

  var VOCAB = PROFILE.vocab;

  // A profile's entry may capture ("c(\\d+)[fb]" for a cable), but the
  // alternation is spliced into regexes whose own groups are read by number,
  // so inside it every group is made non-capturing.
  function uncapture(src) {
    return String(src).replace(/(^|[^\\])\((?!\?)/g, '$1(?:').replace(/(^|[^\\])\((?!\?)/g, '$1(?:');
  }

  // One alternation, longest-first (the table above is already ordered).
  var STITCH_ALT = '(?:' + VOCAB.map(function (v) { return uncapture(v[0]); }).join('|') + ')';

  var VOCAB_RES = VOCAB.map(function (v) { return new RegExp('^(?:' + v[0] + ')$', 'i'); });

  function vocabVal(v, m) { return typeof v === 'function' ? v(m) : v; }

  function stitchInfo(word) {
    var w = word.toLowerCase().replace(/\s+/g, ' ').trim();
    for (var i = 0; i < VOCAB.length; i++) {
      var m = VOCAB_RES[i].exec(w);
      if (m) return { p: vocabVal(VOCAB[i][1], m), c: vocabVal(VOCAB[i][2], m) };
    }
    return null;
  }

  // --- UK / US terms (06 #3) -------------------------------------------
  // sc/dc/tr are all one-produced-one-consumed, so a UK pattern computes
  // exactly the same numbers as a US one and there is nothing to convert.
  // The hint is purely informational: the import review shows "Looks like UK
  // terms" so the maker knows the app read the pattern the way it is written.
  // "miss" is also an ordinary English verb ("be careful not to miss any
  // stitches"), so it only counts as the UK word for skip when it is used as
  // an instruction - otherwise half the US patterns in the world grow a UK
  // chip.
  // [token, dialect, pattern, kind]. `kind` is what the token is evidence OF:
  //   'voc'  - a stitch abbreviation that exists in one dialect only. The only
  //            trustworthy evidence, and the only thing the verdict counts.
  //   'said' - the pattern naming its own dialect. A good tie-breaker for a
  //            pattern whose stitches are all dialect-neutral (dc, slst), but
  //            NOT decisive: crochet-kingcole-festival-us reuses the UK
  //            edition's abbreviations page and so calls itself "UK TERMS"
  //            while every instruction in it says sc and hdc.
  //   'style'- house style, not dialect ("Tension" vs "Gauge", and "miss",
  //            which the US edition of the King Cole blanket uses 103 times).
  //            Kept for the informational chip; ignored by the verdict.
  // UK publishers glue the count to the stitch ("1htr in next st", "5tr in
  // next 1-ch-sp"), so `\bhtr\b` never matches - a digit and a letter are both
  // word characters and there is no boundary between them. LEAD is the
  // boundary that does hold: anything that is not a letter.
  var LEAD = '(?:^|[^a-z])';
  var TAIL = '(?![a-z])';
  var DIALECT_TOKENS = [
    ['htr', 'uk', LEAD + 'htr' + TAIL, 'voc'],
    ['dtr', 'uk', LEAD + 'dtr' + TAIL, 'voc'],
    ['trtr', 'uk', LEAD + '(?:trtr|ttr)' + TAIL, 'voc'],
    ['miss', 'uk', '\\bmiss\\s+(?:\\d+|the\\s+next\\b|next\\b|a\\s+st)', 'style'],
    ['tension', 'uk', '\\btension\\b', 'style'],
    ['uk terms', 'uk', '\\buk\\s+(?:term|terminolog)', 'said'],
    ['sc', 'us', LEAD + 'sc' + TAIL, 'voc'],
    ['hdc', 'us', LEAD + 'hdc' + TAIL, 'voc'],
    ['gauge', 'us', '\\bgauge\\b', 'style'],
    ['us terms', 'us', '\\b(?:us|american)\\s+(?:term|terminolog)', 'said']
  ];

  var DIALECT_MARGIN = 2;      // the winner must be this many times the loser
  var DIALECT_MIN_HITS = 3;    // ...and be used at least this often

  function countMatches(s, src) {
    var re = new RegExp(src, 'ig');
    var n = 0;
    while (re.exec(s) !== null) {
      n++;
      if (n > 5000) break;                 // a 200-page scan is not a contest
    }
    return n;
  }

  // Knitting (and weaving, and macrame) files land in the crochet importer all
  // the time, and a knitted "Row 1: K2, p2" looks exactly like a crocheted row
  // to a row-marker regex. These words never appear as crochet instructions,
  // so a file that is full of them and short of hooks is not ours (#19-ish);
  // the caller can say so instead of offering phantom parts.
  var KNIT_RE = '\\b(?:k\\d+|p\\d+|k2tog|p2tog|ssk|psso|yo\\b|yfwd|knit(?:wise)?|purl(?:wise)?|cast\\s+on|bind\\s+off|cast\\s+off|stockinette|stocking\\s+st|garter|dpns?|circular\\s+needles?|needles?\\b)';
  var HOOK_RE = '\\b(?:sc|hdc|dc|tr|htr|dtr|ch\\s*\\d|chain\\s*\\d|sl\\s*st|slst|crochet|hook|magic\\s*ring)\\b';

  /**
   * @returns {{uk:boolean, us:boolean, tokens:string[],
   *            dialect:('uk'|'us'|null), craft:('crochet'|'knit'|null)}}
   */
  function dialectHints(text) {
    var s = normUnicode(text).toLowerCase();
    var res = { uk: false, us: false, tokens: [], dialect: null, craft: null };
    var voc = { uk: 0, us: 0 };
    var said = { uk: 0, us: 0 };
    for (var i = 0; i < DIALECT_TOKENS.length; i++) {
      var hits = countMatches(s, DIALECT_TOKENS[i][2]);
      if (!hits) continue;
      var side = DIALECT_TOKENS[i][1];
      res[side] = true;
      res.tokens.push(DIALECT_TOKENS[i][0]);
      if (DIALECT_TOKENS[i][3] === 'voc') voc[side] += hits;
      else if (DIALECT_TOKENS[i][3] === 'said') said[side] += hits;
    }
    if (voc.uk >= DIALECT_MIN_HITS && voc.uk >= voc.us * DIALECT_MARGIN) res.dialect = 'uk';
    else if (voc.us >= DIALECT_MIN_HITS && voc.us >= voc.uk * DIALECT_MARGIN) res.dialect = 'us';
    // A pattern whose stitches are all dialect-neutral (dc, slst, ch) decides
    // it on what it calls itself - King Cole's pumpkins say "This pattern is
    // written in UK terminology" and nothing else gives it away.
    else if (said.uk && !said.us) res.dialect = 'uk';
    else if (said.us && !said.uk) res.dialect = 'us';
    // ...and failing that, on an absence: a crochet pattern that never once
    // writes `sc` or `hdc` but does write htr/dtr, or "miss"/"tension", is UK.
    else if (!voc.us && (voc.uk || res.uk)) res.dialect = 'uk';
    else if (!voc.uk && voc.us) res.dialect = 'us';

    var knit = countMatches(s, KNIT_RE);
    var hook = countMatches(s, HOOK_RE);
    if (hook >= DIALECT_MIN_HITS && hook >= knit) res.craft = 'crochet';
    else if (knit >= DIALECT_MIN_HITS && knit > hook * DIALECT_MARGIN) res.craft = 'knit';
    return res;
  }

  // =====================================================================
  // 3. Row / setup markers
  // =====================================================================

  // "Row 1", "Row 1 (WS)", "Rows 3-4", "Rows 5 to 8", "Rows 5 & 6",
  // "Rnd1", "Rounds 6-10", "R5", "R 5". The keyword must be followed by a
  // number, so "Repeat"/"Rep" never match.
  // The far end of a range may repeat the keyword ("R12-R17:") and may be
  // joined with a plus ("Rnd 7+8:"), both of which are common in translated
  // amigurumi patterns; without that the range reads as a single row.
  var KEYWORD_RE = new RegExp(
    '^[-*\\u2022]?\\s*(?:rnds?|rounds?|rows?|r)\\.?\\s*' +
    '(\\d+)\\s*(?:(?:-|to|&|and|\\+)\\s*(?:rnds?|rounds?|rows?|r)?\\.?\\s*(\\d+))?' +
    '\\s*(?:\\((?:ws|rs|wrong side|right side)\\))?' +
    '\\s*(?::|\\.|-|\\)|\\s|$)', 'i');

  // Bare numbers need adjacent punctuation: "1.", "5:", "6..", "5-6.", "8-11.."
  // A single dot followed by a digit is a decimal point, not a row marker, so
  // a measurement on the cover page ('15.7"') stops opening a phantom row 15.
  var BARE_RE = /^[-*\u2022]?\s*(\d+)(?:\s*-\s*(\d+))?(\.\.\.?|\.(?!\d)|:|\))/;

  // Ordinal markers: "1st row:", "2nd Rnd:", "3rd round-", "21st row". The
  // whole Yarnspirations / Stylecraft / King Cole house style numbers its rows
  // this way, and so does every Victorian magazine the Antique Pattern Library
  // scanned ("1st round-Make 12 ch."), so without this a Bernat blanket yields
  // no rows at all.
  var ORDINAL_RE = new RegExp(
    '^[-*\\u2022]?\\s*(\\d+)\\s*(?:st|nd|rd|th)\\s*' +
    '(?:-|to|&|and)?\\s*(?:(\\d+)\\s*(?:st|nd|rd|th)\\s*)?' +
    '(?:rows?|rnds?|rounds?)\\b\\s*' +
    '(?:\\(?(?:ws|rs|wrong side|right side)\\)?)?' +
    '\\s*(?::|\\.|-|\\)|\\s|$)', 'i');

  // "Next row:", "Next Rnd", "Next 6 rows:", "Next 2 rows", and the multi-size
  // "Next 5 (5, 5, 1, 1, 1) row(s):" - a run of N unnumbered rows that carries
  // on from wherever the section had got to.
  var NEXT_ROW_RE = /^next\s+(?:(\d+)\s*(?:\([^)]*\))?\s*)?(?:rows?|rnds?|rounds?)\b\s*(?:\(\s*s\s*\))?\s*:?/i;

  // "Setup:", "Foundation row:", "Foundation Rnd RS:", "Base rnd -".
  var SETUP_RE = /^(?:[a-z]+\s+)?(?:setup(?:\s+(?:rows?|rnds?|rounds?))?|foundation(?:\s+(?:rows?|rnds?|rounds?))?|base(?:\s+(?:rows?|rnds?|rounds?))?|starting\s+row)\s*(?:\(?(?:ws|rs)\)?)?\s*[:.-]/i;

  // When a keyword marker is separated from its instruction by nothing but a
  // space ("Round 6 if you wish."), the rest must look like crochet or it is
  // just prose that happens to mention a round.
  var ROW_REST_OK_RE = new RegExp('^(?:[(\\[*]|\\d|with|using|work|into|fold|turn|join|magic|mr\\b|ch(?:ain)?\\b|' + STITCH_ALT + '\\b)', 'i');

  var ROW_REST_REF_RE = /^(?:rep(?:eat)?|work)\s+(?:as\s+(?:for\s+)?)?(?:rows?|rnds?|rounds?)(?:\s*\d|\s*$)/i;

  // --- bare-number rejections (06 #2, 03 #4) ---------------------------
  // BARE_RE takes any line-initial number with punctuation after it and has
  // never had a rest-check of its own, so a video timestamp, a table of
  // contents and a numbered materials list each opened a phantom section at
  // the front of the import - and because those rows start at 1, the
  // expected-next-row matcher happily handed real page-4 rounds to it.
  // ROW_REST_OK_RE stays the primary allow ("1. 6 sc in MR" is a round);
  // everything below is a rejection of last resort.
  var TIMESTAMP_RE = /^[-*•]?\s*\d{1,2}:\d{2}\b/;            // "3:40 Attaching the head"
  var DOT_LEADER_RE = /\.{3,}/;                                   // "5. Assembly ..... 12"
  var TOC_TAIL_RE = /[ .]\d{1,3}\s*$/;                            // "...Assembly 12"
  var UNIT_SRC = '(?:mm|cm|mtr|m|yds?|yards?|g|gr|oz|inch(?:es)?|in|")';
  var MEASURE_LEAD_RE = new RegExp('^\\d+(?:[.,]\\d+)?\\s*' + UNIT_SRC + '(?![a-z])', 'i');
  var MEASURE_RE = new RegExp('\\d+(?:[.,]\\d+)?\\s*' + UNIT_SRC + '(?![a-z])', 'i');
  var STITCH_WORD_RE = new RegExp(
    '\\b(?:' + STITCH_ALT + '|ch(?:ain)?s?|sts?|stitch(?:es)?|magic\\s*ring|mr|rnds?|rounds?|rows?)\\b', 'i');
  // A wrapped multi-size list puts its tail at the head of the next printed
  // line: "...leaving the remaining 96 (108," / "116) sts unworked, turn."
  // reads as Row 116 (03 #4). Nothing real starts a round with "sts".
  var STS_REST_RE = /^\s*(?:sts?|stitches?)\b/i;

  // A numbered PROSE step, not a round. Tutorial ebooks and the "NOTES" block
  // of every Lion Brand pattern number their paragraphs, and those paragraphs
  // pass ROW_REST_OK_RE on words like "Work" ("1. Work along the edge of a
  // finished item.") or STITCH_WORD_RE on the word "row" ("5. Repeat step 4
  // across the row."). What separates a round from a paragraph is not the
  // vocabulary but the NOTATION: a real round is written in abbreviations
  // (sc, ch 3, dc2tog), while prose spells the stitches out in full.
  var ABBREV_STITCH_RE = new RegExp(
    '(?:^|[^a-z])(?:' + STITCH_ALT + '|ch|chs|mr|blo|flo|sts?|yoh|yo|rep)(?:[^a-z]|$)', 'i');
  // Wave E: three words are enough - the AllFree stitch tutorials number their
  // steps "1. Start with a chain." / "4. Hook onto the yarn.", and those opened
  // rows 1, 4, 1, 4, 6, 8 ... inside the Crazy Shell part.
  var PROSE_MIN_WORDS = 3;

  function bareIsProseStep(rest) {
    var r = String(rest).trim();
    // "7. Rnd: If you crocheted a white belly for your fish..." - the number is
    // followed by the word Rnd, so it is a round however prose-y the rest is.
    if (/^(?:rnds?|rounds?|rows?)\b/i.test(r)) return false;
    // "5. Repeat round 4." / "6. Same as Rnd 3" - a back-reference is a round
    if (/\b(?:rep(?:eat)?|same\s+as|as)\b[^.]*\b(?:rnds?|rounds?|rows?|r)\s*\d/i.test(r)) return false;
    if (!/^[A-Z(]/.test(r)) return false;                 // rounds start lowercase or capped
    if (r.split(/\s+/).length < PROSE_MIN_WORDS) return false;
    if (/[(\[]\s*\d+\s*(?:sts?|stitches?)?\s*[)\]]/.test(r)) return false;  // it has a count
    return !ABBREV_STITCH_RE.test(r);
  }

  function bareLooksWrong(line, rest) {
    var r = String(rest).trim();
    if (STS_REST_RE.test(r)) return true;
    var stitchy = STITCH_WORD_RE.test(r);
    if (!stitchy && TIMESTAMP_RE.test(line)) return true;
    if (!stitchy && MEASURE_LEAD_RE.test(r)) return true;         // "1. 4 mm hook"
    if (bareIsProseStep(r)) return true;                          // "1. Pullover is made in 4 pieces:"
    if (ROW_REST_OK_RE.test(r)) return false;                     // "1. 6 sc in MR"
    if (DOT_LEADER_RE.test(line)) return true;
    if (!stitchy && TOC_TAIL_RE.test(line)) return true;
    if (!stitchy && MEASURE_RE.test(line)) return true;           // "2) Safety eyes, 8 mm"
    return false;
  }

  // Returns { row, rowEnd, rest, bare } or null.
  // profile hook: a craft may read this its own way, falling back on ours
  function detectMarker(line) {
    return PROFILE.detectMarker ? PROFILE.detectMarker(line, baseDetectMarker, E) : baseDetectMarker(line);
  }

  function baseDetectMarker(line) {
    var m = KEYWORD_RE.exec(line);
    if (m) {
      var r = num(m[1]);
      var rest = line.slice(m[0].length);
      var sep = m[0].charAt(m[0].length - 1);
      // King Cole writes no colon at all: "Row 20 (RS) Keep RS facing and
      // re-join Yarn I...", "Row 8 Repeat Row 6 joining with Yarn C". A side
      // tag, or a rest that is itself a back-reference, is a row whatever
      // words follow (wave E: 40 of the Festival blanket's 175 rows were lost).
      if (/\s/.test(sep) && rest.trim() && !ROW_REST_OK_RE.test(rest.trim()) &&
          !/\((?:ws|rs|wrong side|right side)\)/i.test(m[0]) &&
          !ROW_REST_REF_RE.test(rest.trim())) return null;
      return { row: r, rowEnd: m[2] !== undefined ? num(m[2]) : r, rest: rest, bare: false };
    }
    var o = ORDINAL_RE.exec(line);
    if (o) {
      var ro = num(o[1]);
      var resto = line.slice(o[0].length);
      var sepo = o[0].charAt(o[0].length - 1);
      if (/\s/.test(sepo) && resto.trim() && !ROW_REST_OK_RE.test(resto.trim())) return null;
      return { row: ro, rowEnd: o[2] !== undefined ? num(o[2]) : ro, rest: resto, bare: false };
    }
    var b = BARE_RE.exec(line);
    if (b) {
      var rest2 = line.slice(b[0].length);
      if (bareLooksWrong(line, rest2)) return null;
      var r2 = num(b[1]);
      return { row: r2, rowEnd: b[2] !== undefined ? num(b[2]) : r2, rest: rest2, bare: true };
    }
    return null;
  }

  // profile hook: a craft may read this its own way, falling back on ours
  function detectNextRow(line) {
    return PROFILE.detectNextRow ? PROFILE.detectNextRow(line, baseDetectNextRow, E) : baseDetectNextRow(line);
  }

  function baseDetectNextRow(line) {
    var m = NEXT_ROW_RE.exec(line);
    if (!m) return null;
    var span = m[1] === undefined ? 1 : num(m[1]);
    if (!span || span < 1 || span > 60) span = 1;
    return { rest: line.slice(m[0].length), span: span };
  }

  // profile hook: a craft may read this its own way, falling back on ours
  function detectSetup(line) {
    return PROFILE.detectSetup ? PROFILE.detectSetup(line, baseDetectSetup, E) : baseDetectSetup(line);
  }

  function baseDetectSetup(line) {
    var m = SETUP_RE.exec(line);
    if (!m) return null;
    return { rest: line.slice(m[0].length) };
  }

  // =====================================================================
  // 4. Explicit stitch counts
  // =====================================================================

  // A multi-size list: "184 (208, 224)" or "58 (58, 62, 64, 66) (68, 72, 72, 74)".
  // At least two numbers inside the first bracket, so "x6 (30)" is NOT a list.
  // Yarnspirations, Stylecraft and King Cole separate the sizes inside the
  // bracket with DASHES, not commas: "158 (176-194-212-242-260) sc". Allowing
  // either separator is what makes every Bernat/Patons/Caron cardigan in the
  // corpus resolve a size at all. A list of pure integers only, so a measure
  // ("[25.5 (26.5-28-30-33-33) cm]") never reads as a stitch count - see
  // MEASURE_AFTER_RE, which rejects the ones that are integers anyway
  // ('10 (10-10-11-12-13)"').
  var MULTI_INNER = '\\d+(?:\\s*[,\\-]\\s*\\d+)+';
  var MULTI_SRC = '(\\d+)\\s*\\(\\s*(' + MULTI_INNER + ')\\s*\\)(?:\\s*\\(\\s*(' + MULTI_INNER + ')\\s*\\))?';
  var MULTI_ANY = new RegExp(MULTI_SRC);
  // Units, loosely: "sts", "sc", "hdc", "X-sts", "shells", "3tr groups".
  var COUNT_UNIT = '(?:[a-z]+-)?(?:sts?|stitches?|sc|hdc|dc|htr|dtr|trtr|tr|shells?)';
  var MULTI_TAIL = new RegExp(MULTI_SRC + '\\s*' + COUNT_UNIT + '?\\s*[.,;!]*\\s*$', 'i');
  // ...and the same list with a unit but prose after it: "88 (88-92-92-96-96)
  // hdc at end of 6th row." / "140 (140-148-148-156-156) hdc rem."
  var MULTI_UNIT_G = new RegExp(MULTI_SRC + '\\s*' + COUNT_UNIT + '\\b', 'ig');
  // A measurement wearing a size list's clothes. Checked on what FOLLOWS the
  // bracket, because the numbers inside are often plain integers.
  var MEASURE_AFTER_RE = /^\s*(?:"|''|in\b|inch|cm\b|mm\b|m\b|yds?\b|yards?\b|g\b|oz\b|\[|time|ball|skein|button|row|rnd|round)/i;

  function flattenMulti(m) {
    var out = [num(m[1])];
    var push = function (grp) {
      if (!grp) return;
      grp.split(/[,\-]/).forEach(function (x) { var n = num(x.trim()); if (n !== null) out.push(n); });
    };
    push(m[2]); push(m[3]);
    return out;
  }

  // Wave F (size-once): how many sizes the DOCUMENT names, set by parse() from
  // `opts.sizeCount` for the length of one call. A list of another length is
  // not one number per size - the Wheat Stitch cardigan's "184 (208, 224)" is
  // three LENGTHS against nine body sizes - so it resolves to no number at
  // all rather than to whichever entry the clamp lands on (size L read the
  // 28" length's 224). 0 = unknown, the old clamping behaviour.
  var SIZE_COUNT = 0;
  // ...and, for a profile's hooks, the size being read and the document's
  // size names (opts.sizes), for the same call.
  var CUR_SIZE = 0;
  var DOC_SIZES = null;
  // scratch state a profile keeps for the length of one parse() call
  var RUN = null;
  // wave M (crochet-engine): a SECOND list the document runs on, the garment's
  // length ("For 23 (26, 28)", chain 185 (209, 225)" against nine body sizes),
  // and the one the maker picked (opts.lengthCount / opts.lengthPick). A list
  // of exactly that many entries reads the picked one; without a pick it stays
  // no number at all (as before).
  var LENGTH_COUNT = 0;
  var LENGTH_PICK = -1;

  function isLengthList(sizes) {
    return LENGTH_COUNT >= 2 && LENGTH_PICK >= 0 && LENGTH_COUNT !== SIZE_COUNT && !!sizes && sizes.length === LENGTH_COUNT;
  }

  function sizeListFits(sizes) {
    if (isLengthList(sizes)) return true;
    return !(SIZE_COUNT >= 2 && sizes && sizes.length > 1 && sizes.length !== SIZE_COUNT);
  }

  function pickSize(sizes, size) {
    if (!sizes || !sizes.length) return null;
    if (isLengthList(sizes) && sizes.length !== SIZE_COUNT) {
      if (RUN) RUN.lengthUsed = true;
      return sizes[Math.min(LENGTH_PICK, sizes.length - 1)];
    }
    if (!sizeListFits(sizes)) return null;
    var i = (typeof size === 'number' && size >= 0) ? size : 0;
    if (i > sizes.length - 1) i = sizes.length - 1;
    return sizes[i];
  }

  var BRACKET_TAIL_RE = /[(\[]\s*([^()\[\]]*?)\s*[)\]]\s*[.,;!]*\s*$/;
  var BRACKET_CONTENT_RE = /^(?:\d+\s*,\s*)*(\d+)\s*(?:(?:sts?|stitches?|sc|total)\s*)*$/i;
  // "... repeat from * around = 15 sc" (wave E, the AllFree ebook: every counted
  // round of Hello Kitty read as a computed guess because the unit was "sc")
  var EQUALS_TAIL_RE = /=\s*(\d+)\s*(?:sts?|stitches?|sc|hdc|dc|htr|tr|dtr)?\s*[.,;!]*\s*$/i;
  // "join with a sl st to top of ch-3" is a stitch NAME with a number in it,
  // not a total, so the dash has to stand alone: "... turn - 16 sts".
  var DASH_TAIL_RE = /(?:^|\s)-\s*(\d+)\s*(?:sts?|stitches?)?\s*[.,;!]*\s*$/i;
  // ...or glued to the stitch before it, with a unit, and a closing sentence
  // after it: "sc2tog-1 st. Fasten off." (the AllFree broomstick shawl's last row)
  var DASH_GLUED_RE = /(?:tog|sc|dc|tr|inc|dec|st)-(\d+)\s*(?:sts?|stitches?)\b\s*(?:[.;]|$)/i;
  var PLAIN_TAIL_RE = /(\d+)\s*(?:sts?|stitches?)\s*[.,;!]*\s*$/i;
  var PLAIN_POS_BEFORE_RE = /(?:\b(?:next|first|last|remaining|over|in|into|of|skip|sk|miss)|\bsl\s*st|\bslst|\b(?:sc|hdc|dc|tr|blo|flo))\s*$/i;
  var LABEL_TAIL_RE = /\b(?:st|stitch)\s*count\s*:?\s*(\d+)|\bsts?\s*:\s*(\d+)\s*$/i;
  // Hobbii's generator declares "< > = stitch count" in its abbreviations and
  // then writes every total that way: "... Turn. <5 sts>".
  var ANGLE_TAIL_RE = /<\s*(\d+)\s*(?:sts?|stitches?)?\s*>\s*[.,;!]*\s*$/i;
  // A total whose unit is the stitch's own name, not the word "sts":
  // "turn. 98 sts." but also "... 2htr." / "... Turn. 11htr." / "10 sc."
  // (Stylecraft, Premier). The count has to be its own clause - after a full
  // stop, a dash, a pipe or at the start of the line - or every Yarnspirations
  // row that happens to end "...to last 2 hdc." would report a count of 2.
  // The full stop at the end is load-bearing: a printed line that WRAPS ends
  // mid-clause ("...Rep from * to last st. 1 dc" / "in top of turning ch 3."),
  // and without it every Bernat row reports a total of 1.
  var CLAUSE_TAIL_RE = new RegExp(
    '(?:^|[.;:|]\\s*|[-=]\\s*)(\\d+)\\s*' + COUNT_UNIT + '\\s*[.;!]\\s*$', 'i');
  // "ch 42 (42-46-46-50-50)." is a starting chain, not a stitch total.
  var MULTI_CH_BEFORE_RE = /\b(?:ch|chain)\s*$/i;
  // "Pat across first 4 (5-5-5-6-7) shells, ending..." / "to last 2 (2-2-2-3-3)
  // shells" / "Miss first 2 (2-2-2-3-3) shells": which stitches to work, not
  // how many the row ends with (wave E, crochet-bernat-lace-cardigan).
  var MULTI_POS_BEFORE_RE = /\b(?:first|last|next|each|every|over)\s*$/i;
  // "...join with a sl st to top of ch-3 - 16 sts. Fasten off." Red Heart and
  // Coats put the total mid-line with a finishing instruction after it, so
  // none of the end-of-line rules ever reaches it. The lookahead stops the
  // match before the note, so TRAILING_NOTE_RE can pick the note up as usual.
  var DASH_NOTE_G = new RegExp(
    '(?:^|\\s)[-=]\\s*(\\d+)\\s*(?:sts?|stitches?|sc|hdc|dc|htr|tr)\\b\\s*[.,;!]*\\s*' +
    '(?=(?:fasten\\s+off|fo\\b|stuff\\b|tie\\s+off|sl\\s*st|slst|weave\\b|do\\s*not\\b))', 'ig');

  // Fragments that are page furniture, not instructions. Removed from the
  // line before anything else looks at it.
  var FRAGMENT_RES = [
    /\(\s*photos?\s+[a-z](?:\s*-\s*[a-z])?\s*\)/ig,
    /\(\s*\d+\s*rounds?\s+total\s*\)/ig,
    /\(\s*\d+\s*rounds?\s*[x\u00d7][^()]*\)/ig
  ];

  function stripFragments(s) {
    var out = String(s == null ? '' : s);
    for (var i = 0; i < FRAGMENT_RES.length; i++) out = out.replace(FRAGMENT_RES[i], ' ');
    return out.replace(/[ \t]{2,}/g, ' ').replace(/\s+$/, '');
  }

  // A bracket whose whole content is a stitch total: "(30)", "(30 sts)",
  // "(6 sc made)".
  var PLAIN_BRACKET_RE = /[(\[]\s*(\d+)\s*(?:sts?|stitches?|sc|hdc|dc)?\s*(?:total|made)?\s*[)\]]/ig;

  // Text that follows a count and is really a note on that row.
  var TRAILING_NOTE_RE = /^[\s.,;:-]*((?:fasten\s+off|fo\b|stuff\b|tie\s+off|sl\s*st|slst|don'?t\s+fo|do\s+not\s+fasten)[\s\S]*)$/i;

  // Returns { sizes:[..], start, end } (character range of the match) or null.
  // ...only when nothing but "ch 1, turn" follows: "from the hook: 1 hdc, 1 dc,
  // 1 hdc" (the fish's fins) is the start of a list, not a total.
  var SQUARE_MULTI_RE = /(?:^|[\s.;:,])(\d+)\s*\[\s*(\d+(?:\s*:\s*\d+)+)\s*\]\s*(?:sts?|stitches?|sc|dc|htr|tr|dtr|hdc)\b\s*[.;!]?\s*$/i;
  var HOOK_COLON_TOTAL_RE =/\bfrom\s+(?:the\s+)?hook\s*:\s*(\d+)(\s*(?:sc|hdc|dc|htr|tr|sts?))\b(?=\s*(?:[,.]\s*)?(?:ch\s*\d+\s*[,.]?\s*)?(?:turn\s*)?[.,]?\s*$)/i;

  // profile hook: a craft may read this its own way, falling back on ours
  function findExplicit(line) {
    return PROFILE.findExplicit ? PROFILE.findExplicit(line, baseFindExplicit, E) : baseFindExplicit(line);
  }

  function baseFindExplicit(line) {
    // (0) "sc in the 2nd chain from the hook: 70sc, ch1, turn" - the number
    //     after the colon is what the row comes to, not one more stitch on
    //     top of the first (wave E, crochet-snowman Scarf R2 read 71).
    var hc = HOOK_COLON_TOTAL_RE.exec(line);
    if (hc) {
      var hcAt = line.indexOf(hc[1], hc.index + hc[0].indexOf(':'));
      return { sizes: [num(hc[1])], start: hcAt, end: hcAt + hc[1].length + hc[2].length };
    }
    // (1) after a pipe: first number / multi-size list there
    var bar = line.indexOf('|');
    if (bar >= 0) {
      var after = line.slice(bar + 1);
      var first = /\d+/.exec(after);
      if (first) {
        var tail = after.slice(first.index);
        var mm = MULTI_ANY.exec(tail);
        if (mm && mm.index === 0) {
          return { sizes: flattenMulti(mm), start: bar, end: line.length };
        }
        return { sizes: [num(first[0])], start: bar, end: line.length };
      }
      return null;
    }

    // (2) the LAST plain-number bracket anywhere, even with text after it
    //     ("(30) (PHOTO A)", "- (18) touching round 6", "(12) Fasten off")
    PLAIN_BRACKET_RE.lastIndex = 0;
    var pb = null, hit;
    while ((hit = PLAIN_BRACKET_RE.exec(line)) !== null) pb = hit;
    if (pb) return { sizes: [num(pb[1])], start: pb.index, end: pb.index + pb[0].length };

    // (3) end of line
    var an = ANGLE_TAIL_RE.exec(line);
    if (an) return { sizes: [num(an[1])], start: an.index, end: line.length };

    // (3-) Stylecraft's sizes in square brackets with colons: "30[34:36:40:48]
    //      dc." / "24[27:30:33:42] dc" (wave E: every counted round of the hex
    //      socks' rib and toe came out with no count at all).
    var sq = SQUARE_MULTI_RE.exec(line);
    if (sq && !MULTI_CH_BEFORE_RE.test(line.slice(0, sq.index)) &&
        !MULTI_POS_BEFORE_RE.test(line.slice(0, sq.index))) {
      var sqs = [num(sq[1])];
      sq[2].split(/\s*:\s*/).forEach(function (x) { if (num(x) !== null) sqs.push(num(x)); });
      return { sizes: sqs, start: sq.index, end: sq.index + sq[0].length };
    }

    var m = MULTI_TAIL.exec(line);
    if (m && !MULTI_CH_BEFORE_RE.test(line.slice(0, m.index)) &&
        !MULTI_POS_BEFORE_RE.test(line.slice(0, m.index)) &&
        !MEASURE_AFTER_RE.test(line.slice(m.index + m[0].length))) {
      return { sizes: flattenMulti(m), start: m.index, end: line.length };
    }

    // (3b) a multi-size list with a unit and prose after it, last one wins:
    //      "88 (88-92-92-96-96) hdc at end of 6th row."
    MULTI_UNIT_G.lastIndex = 0;
    var mu = null, muHit;
    while ((muHit = MULTI_UNIT_G.exec(line)) !== null) {
      if (!MULTI_CH_BEFORE_RE.test(line.slice(0, muHit.index)) &&
          !MULTI_POS_BEFORE_RE.test(line.slice(0, muHit.index))) mu = muHit;
    }
    if (mu) return { sizes: flattenMulti(mu), start: mu.index, end: mu.index + mu[0].length };

    DASH_NOTE_G.lastIndex = 0;
    var dn = null, dnHit;
    while ((dnHit = DASH_NOTE_G.exec(line)) !== null) dn = dnHit;
    if (dn) {
      var dnAt = line.indexOf(dn[1], dn.index);
      return { sizes: [num(dn[1])], start: dnAt < 0 ? dn.index : dnAt,
               end: dn.index + dn[0].length };
    }

    // "With A, ch 21 (23, 25, 27, 29, 31)." is a chain in six sizes; its
    // bracket is not a total, and the last size is not the first (wave E,
    // crochet-lionbrand-logcabin-pullover First Block read 31).
    // Nor is "sl st in first 8 (9, 10, 11, 12, 13)" at the end of a wrapped
    // line: a position in six sizes (the Lion Brand shoulders read 13).
    var chm = MULTI_TAIL.exec(line);
    if (chm && (MULTI_CH_BEFORE_RE.test(line.slice(0, chm.index)) ||
                MULTI_POS_BEFORE_RE.test(line.slice(0, chm.index)))) return null;

    var br = BRACKET_TAIL_RE.exec(line);
    if (br) {
      var inner = BRACKET_CONTENT_RE.exec(br[1].trim());
      if (inner) return { sizes: [num(inner[1])], start: br.index, end: line.length };
    }

    var lab = LABEL_TAIL_RE.exec(line);
    if (lab) return { sizes: [num(lab[1] || lab[2])], start: lab.index, end: line.length };

    var eq = EQUALS_TAIL_RE.exec(line);
    if (eq) return { sizes: [num(eq[1])], start: eq.index, end: line.length };

    var da = DASH_TAIL_RE.exec(line);
    if (da) return { sizes: [num(da[1])], start: da.index, end: line.length };

    var dg = DASH_GLUED_RE.exec(line);
    if (dg) {
      var dgAt = line.indexOf('-', dg.index);
      return { sizes: [num(dg[1])], start: dgAt, end: dg.index + dg[0].length };
    }

    var pl = PLAIN_TAIL_RE.exec(line);
    // "...flo sl st in next 2 sts," / "...sl st 2 sts" at the end of a WRAPPED
    // line says where to work, not what the row comes to (wave E, cardigan
    // Front Trim and Sleeve Cuff row 3 both read "= 2").
    if (pl && !PLAIN_POS_BEFORE_RE.test(line.slice(0, pl.index))) {
      return { sizes: [num(pl[1])], start: pl.index, end: line.length };
    }

    var cl = CLAUSE_TAIL_RE.exec(line);
    if (cl) {
      var at = line.indexOf(cl[1], cl.index);
      return { sizes: [num(cl[1])], start: at < 0 ? cl.index : at, end: line.length };
    }

    return null;
  }

  // =====================================================================
  // 5. Size names
  // =====================================================================

  var SIZE_TOKEN_RE = /^(?:x{0,3}s|s|m|l|x{0,3}l|\d+\s*x(?:l)?|\d+\s*x?s)$/i;
  var SIZE_LINE_RE = /^([a-z0-9]{1,4})\s*\(\s*([^()]+?)\s*\)(?:\s*\(\s*([^()]+?)\s*\))?\s*[:.]?\s*$/i;

  // Wave F (size-once): the two other ways a leaflet names its sizes.
  //  - Yarnspirations: "Sizes XS/S M L XL 2/3XL 4/5XL" - a label and the size
  //    names separated by spaces, with paired sizes written "XS/S", "2/3XL".
  //  - Stylecraft: "To Fit 4-6yrs 7-9yrs 10-12yrs Adult S Adult L" - ages,
  //    and a word in front of a size letter ("Adult S").
  // Each token is checked, so "Sizes U.S. E/4 (3.5 mm) ... crochet hooks" and
  // "To fit chest measurement" are never size names.
  var SIZE_LABEL_LINE_RE = /^(?:sizes?|to\s+fit)\s*:?\s+(.+?)\s*\.?$/i;
  var SIZE_PAIR_TOKEN_RE = /^(?:x{0,3}[sml]|\d?x{0,3}l|\d+x)\/(?:x{0,3}[sml]|\d?x{0,3}l|\d+x)$|^\d+\/\d+\s*x{0,3}[sl]$/i;
  var SIZE_AGE_TOKEN_RE = /^\d+(?:[½¼¾]|\s*[-–]\s*\d+[½¼¾]?)?\s*(?:yrs?|years?|mths?|months?)$/i;
  var SIZE_WORD_RE = /^(?:adult|child|children|kids?|teen|baby|toddler|ladies|women'?s|men'?s|youth)$/i;

  function sizeLabelLine(t) {
    var m = SIZE_LABEL_LINE_RE.exec(t);
    if (!m) return null;
    var raw = m[1].split(/\s+/);
    var out = [];
    var hasSize = false;
    for (var i = 0; i < raw.length; i++) {
      var tk = raw[i].replace(/[,;]$/, '');
      if (!tk) continue;
      if (SIZE_WORD_RE.test(tk) && i + 1 < raw.length) {
        var nx = raw[i + 1].replace(/[,;]$/, '');
        if (SIZE_TOKEN_RE.test(nx) && /[a-z]/i.test(nx)) {
          out.push(tk.charAt(0).toUpperCase() + tk.slice(1).toLowerCase() + ' ' + nx.toUpperCase());
          hasSize = true;
          i++;
          continue;
        }
        return null;
      }
      if (SIZE_AGE_TOKEN_RE.test(tk)) { out.push(tk); hasSize = true; continue; }
      if (SIZE_PAIR_TOKEN_RE.test(tk)) { out.push(tk.toUpperCase()); hasSize = true; continue; }
      if (SIZE_TOKEN_RE.test(tk) && /[a-z]/i.test(tk)) { out.push(tk.toUpperCase().replace(/\s+/g, '')); hasSize = true; continue; }
      return null;
    }
    return hasSize && out.length >= 2 ? out : null;
  }

  /**
   * Where the chosen size's number sits in every size list of a line, so the
   * pattern sheet and the counter can mark it (wave F, size-once):
   * "184 (208, 224) sts" at size 1 -> [{ start: 5, end: 8, value: 208 }].
   * A list whose length is not `sizeCount` (when given) is not one number per
   * size, so nothing in it is marked. Square-bracket lists ("30[34:36:40:48]")
   * count too.
   * @returns {Array<{start:number,end:number,value:number}>}
   */
  var SIZE_LIST_G = /(\d+)\s*\(\s*(\d+(?:\s*[,\-]\s*\d+)+)\s*\)(?:\s*\(\s*(\d+(?:\s*[,\-]\s*\d+)+)\s*\))?|(\d+)\s*\[\s*(\d+(?:\s*:\s*\d+)+)\s*\]/g;

  function sizeMarks(text, size, sizeCount) {
    var out = [];
    if (text === null || text === undefined) return out;
    var s = String(text);
    var want = (typeof size === 'number' && size >= 0) ? Math.floor(size) : 0;
    var n = (typeof sizeCount === 'number' && sizeCount >= 2) ? Math.floor(sizeCount) : 0;
    var m, tok, at;
    SIZE_LIST_G.lastIndex = 0;
    while ((m = SIZE_LIST_G.exec(s)) !== null) {
      var toks = [];
      var re = /\d+/g;
      while ((tok = re.exec(m[0])) !== null) toks.push({ at: m.index + tok.index, len: tok[0].length, v: num(tok[0]) });
      if (toks.length < 2) continue;
      if (n && toks.length !== n) continue;
      // (a measurement in sizes - "19 (21, 23) in." - is per size too)
      at = Math.min(want, toks.length - 1);
      out.push({ start: toks[at].at, end: toks[at].at + toks[at].len, value: toks[at].v });
    }
    return out;
  }

  /**
   * Which sizes a line is written for, when it says so up front (wave F,
   * 03 #14): "Size XS:", "Size Small:", "Sizes M, L, 2/3XL and 4/5XL only:
   * 2nd row: ...", "For 2nd, 3rd, 4th and 5th sizes only", "All sizes:".
   * @param {string} text
   * @param {string[]} names  the document's size names (Project.sizes)
   * @returns {{indices:number[]|null, label:boolean}|null} null = the line
   *   names no sizes; indices null = all sizes; `label` = the line is only
   *   the scope ("Size XS:"), so it covers the lines below it.
   */
  var SIZE_SCOPE_RE = /^(?:for\s+(?:the\s+)?)?(all\s+sizes?|sizes?\s+([^:]{1,60}?)(?:\s+only)?|((?:\d+(?:st|nd|rd|th)\s*(?:,|and|&)?\s*)+)sizes?(?:\s+only)?)\s*(?::|$)/i;
  var SIZE_WORDS = { 'extra small': 'XS', small: 'S', medium: 'M', large: 'L', 'extra large': 'XL' };

  // profile hook: a craft may read this its own way, falling back on ours
  function sizeScope(text, names) {
    return PROFILE.sizeScope ? PROFILE.sizeScope(text, names, baseSizeScope, E) : baseSizeScope(text, names);
  }

  function baseSizeScope(text, names) {
    var t = trimLine(String(text == null ? '' : text));
    var m = SIZE_SCOPE_RE.exec(t);
    if (!m) return null;
    var label = t.replace(/[:\s]+$/, '').length <= m[0].replace(/[:\s]+$/, '').length;
    if (/^all\s+sizes?$/i.test(m[1])) return { indices: null, label: label };
    var out = [];
    if (m[3]) {
      m[3].replace(/(\d+)(?:st|nd|rd|th)/gi, function (_, d) { out.push(parseInt(d, 10) - 1); return _; });
      return out.length ? { indices: out, label: label } : null;
    }
    if (!names || !names.length) return null;
    var want = m[2].split(/\s*(?:,|\band\b|&)\s*/);
    for (var i = 0; i < want.length; i++) {
      var w = want[i].replace(/\.$/, '').trim();
      if (!w) continue;
      var key = SIZE_WORDS[w.toLowerCase()] || w;
      var hit = -1;
      for (var k = 0; k < names.length; k++) {
        if (String(names[k]).toLowerCase() === String(key).toLowerCase()) { hit = k; break; }
      }
      if (hit < 0) return null;       // not a size list at all ("Size 5.5 mm hook:")
      out.push(hit);
    }
    return out.length ? { indices: out, label: label } : null;
  }

  // profile hook: a craft may read this its own way, falling back on ours
  function detectSizes(text) {
    return PROFILE.detectSizes ? PROFILE.detectSizes(text, baseDetectSizes, E) : baseDetectSizes(text);
  }

  function baseDetectSizes(text) {
    if (text == null) return null;
    var lines = String(text).split(/\r\n|\r|\n/);
    for (var i = 0; i < lines.length; i++) {
      var t = trimLine(lines[i]);
      var lab = sizeLabelLine(t);
      if (lab) return lab;
      var m = SIZE_LINE_RE.exec(t);
      if (!m) continue;
      var toks = [m[1]];
      var ok = true;
      [m[2], m[3]].forEach(function (grp) {
        if (!grp) return;
        grp.split(',').forEach(function (x) { toks.push(x.trim()); });
      });
      var hasLetter = false;
      for (var j = 0; j < toks.length; j++) {
        var tk = toks[j];
        if (!tk || !SIZE_TOKEN_RE.test(tk)) { ok = false; break; }
        if (/[a-z]/i.test(tk)) hasLetter = true;
      }
      if (ok && hasLetter && toks.length >= 2) {
        return toks.map(function (t2) { return t2.toUpperCase().replace(/\s+/g, ''); });
      }
    }
    return null;
  }

  // =====================================================================
  // 6. evaluate() - computed stitch counts
  // =====================================================================

  // Segments that contribute nothing to the stitch count.
  var ZERO_RES = PROFILE.zeroRes;

  var WORK_EVEN_RE = /^(?:work\s+even|work\s+in\s+(?:the\s+)?(?:established\s+)?pattern|continue\s+in\s+(?:the\s+)?established\s+pattern|work\s+in\s+pattern)/i;

  var MR_RE1 = PROFILE.mrRe1;
  var MR_RE2 = PROFILE.mrRe2;

  var PREFIX_RE = PROFILE.prefixRe;

  var R_NEXT_N = new RegExp('^(?:(\\d+)\\s+)?(' + STITCH_ALT + ')\\s+(?:in|into)\\s+(?:each\\s+(?:of\\s+)?)?(?:the\\s+)?next\\s+(\\d+)', 'i');
  var R_FROM_HOOK = new RegExp('^(' + STITCH_ALT + ')\\s+(?:in|into)\\s+(?:the\\s+)?\\d+(?:st|nd|rd|th)\\s+(?:ch|chain|st|stitch)\\s+from', 'i');
  // "hdc in back loop only of each st across" / "sc in flo of each st around":
  // the loop phrase sits BETWEEN the stitch and "each", where PREFIX_RE (which
  // only strips a leading one) never sees it, and without it the whole row
  // computes as a single stitch instead of "same as the row before".
  var LOOP_PHRASE = '(?:(?:back|front)\\s+loops?\\s+only|blo|flo)\\s*(?:of|in)?\\s*';
  var R_EACH = new RegExp('^(?:(\\d+)\\s*)?(' + STITCH_ALT + ')\\s*(?:sts?|stitch(?:es)?)?\\s*(?:in|into)?\\s*(?:' + LOOP_PHRASE + ')?(?:each|every|all)\\b', 'i');
  // ...and the same with the post-stitch preposition: "Dcfp around each of
  // next 4 sts", "fpdc behind every st".
  var R_EACH_AROUND = new RegExp('^(?:(\\d+)\\s*)?(' + STITCH_ALT + ')\\s*(?:sts?|stitch(?:es)?)?\\s*(?:around|over|behind|through)\\s*(?:' + LOOP_PHRASE + ')?(?:each|every|all)\\b', 'i');
  var R_AROUND = new RegExp('^(' + STITCH_ALT + ')\\s*(?:sts?|stitch(?:es)?)?\\s*(?:in|into)?\\s*(?:' + LOOP_PHRASE + ')?\\s*(?:around|across|to\\s+end)\\b', 'i');
  var R_N_IN_NEXT = new RegExp('^(\\d+)\\s*(' + STITCH_ALT + ')\\s+(?:in|into)\\s+(?:the\\s+)?(?:next|same)\\b', 'i');
  var R_N_ST = new RegExp('^(\\d+)\\s*(' + STITCH_ALT + ')\\b', 'i');
  var R_ST_N = new RegExp('^(' + STITCH_ALT + ')\\s+(\\d+)\\b', 'i');
  // "Inc x 8", "Decx9", "Hdc Inc x 13" - N repetitions of the stitch
  var R_ST_X = new RegExp('^(' + STITCH_ALT + ')\\s*[x\\u00d7]\\s*(\\d+)\\b', 'i');
  var R_ST = new RegExp('^(' + STITCH_ALT + ')\\b', 'i');

  // Parse one comma-separated segment.
  // -> { p, c } | { fill:{p,c} } | { abs:n } | null
  function parseSegment(seg) {
    var s = seg.trim().replace(/\s+/g, ' ');
    if (!s) return { p: 0, c: 0 };

    var i, m;
    for (i = 0; i < ZERO_RES.length; i++) if (ZERO_RES[i].test(s)) return { p: 0, c: 0 };
    if (WORK_EVEN_RE.test(s)) return { fill: { p: 1, c: 1 } };

    m = MR_RE1.exec(s); if (m) return { abs: num(m[1]) };
    m = MR_RE2.exec(s); if (m) return { abs: num(m[1]) };

    s = s.replace(PREFIX_RE, '');
    for (i = 0; i < ZERO_RES.length; i++) if (ZERO_RES[i].test(s)) return { p: 0, c: 0 };
    m = MR_RE1.exec(s); if (m) return { abs: num(m[1]) };

    var st;
    m = R_NEXT_N.exec(s);
    if (m) {
      st = stitchInfo(m[2]); if (!st) return null;
      var lead = m[1] ? num(m[1]) : 1;
      var n = num(m[3]);
      return { p: n * lead * st.p, c: n * st.c };
    }
    m = R_FROM_HOOK.exec(s);
    if (m) { st = stitchInfo(m[1]); return st ? { p: st.p, c: 0 } : null; }

    m = R_EACH.exec(s);
    if (m) {
      st = stitchInfo(m[2]); if (!st) return null;
      var lead2 = m[1] ? num(m[1]) : 1;
      return { fill: { p: lead2 * st.p, c: st.c } };
    }
    m = R_AROUND.exec(s);
    if (m) { st = stitchInfo(m[1]); return st ? { fill: { p: st.p, c: st.c } } : null; }

    m = R_N_IN_NEXT.exec(s);
    if (m) { st = stitchInfo(m[2]); return st ? { p: num(m[1]) * st.p, c: st.c } : null; }

    m = R_N_ST.exec(s);
    if (m) { st = stitchInfo(m[2]); return st ? { p: num(m[1]) * st.p, c: num(m[1]) * st.c } : null; }

    m = R_ST_X.exec(s);
    if (m) { st = stitchInfo(m[1]); return st ? { p: num(m[2]) * st.p, c: num(m[2]) * st.c } : null; }

    m = R_ST_N.exec(s);
    if (m) { st = stitchInfo(m[1]); return st ? { p: num(m[2]) * st.p, c: num(m[2]) * st.c } : null; }

    m = R_ST.exec(s);
    if (m) { st = stitchInfo(m[1]); return st ? { p: st.p, c: st.c } : null; }

    return null;
  }

  // Split a string on , ; . and " and ", ignoring nothing (groups are handled
  // by the scanner before this is called).
  function splitSegments(s) {
    return s.split(/[,;.:]|\band\b/i);
  }

  // Sum a list of plain segments. -> { p, c, fill } | null
  function sumSegments(list) {
    var p = 0, c = 0, fill = null;
    for (var i = 0; i < list.length; i++) {
      var r = parseSegment(list[i]);
      if (!r) return null;
      if (r.abs !== undefined) return { abs: r.abs };
      if (r.fill) { if (fill) return null; fill = r.fill; continue; }
      p += r.p; c += r.c;
    }
    return { p: p, c: c, fill: fill };
  }

  var MULT_RE = /^\s*[,]?\s*(?:x|\u00d7|\*)\s*(\d+)|^\s*[,]?\s*(?:rep(?:eat)?(?:\s+from\s*\*)?\s*)?(\d+)\s*(more\s+)?times?\b|^\s*[,]?\s*(twice)\b/i;
  var FILL_AROUND_RE = /^[\s,]*(?:rep(?:eat)?\s+)?(?:around|across|to\s+end)\b/i;

  // "(3tr, 2ch) five times in ring" - UK and translated patterns spell the
  // multiplier out. Only the expander reads these (`rich`), so no count that
  // parse() already computes can move.
  var MULT_WORD_RE = /^\s*[,]?\s*(?:rep(?:eat)?\s*)?(twice|thrice|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(more\s+)?times?\b/i;

  // Scan an instruction into items: plain text runs and bracket groups.
  function scanItems(s, rich) {
    var items = [];
    var buf = '';
    var i = 0;
    while (i < s.length) {
      var ch = s.charAt(i);
      var close = null;
      if (ch === '(') close = ')';
      else if (ch === '[') close = ']';
      else if (ch === '*' && /[a-z0-9]/i.test(s.charAt(i + 1) || '')) close = '*';
      if (!close) { buf += ch; i++; continue; }
      var end = s.indexOf(close, i + 1);
      if (end < 0) { buf += ch; i++; continue; }
      var inner = s.slice(i + 1, end);
      var after = s.slice(end + 1);
      var mult = 1, consumed = 0, filled = false;
      var mm = MULT_RE.exec(after);
      if (mm) {
        consumed = mm[0].length;
        if (mm[4]) mult = 2;
        else {
          mult = num(mm[1] || mm[2]);
          if (mm[3]) mult += 1; // "5 more times" = 6 total
        }
      } else {
        var wm = rich ? MULT_WORD_RE.exec(after) : null;
        if (wm) {
          consumed = wm[0].length;
          mult = wordNum(wm[1]);
          if (!(mult > 0)) mult = 1;
          else if (wm[2]) mult += 1;
        } else {
          var fm = FILL_AROUND_RE.exec(after);
          if (fm) { filled = true; consumed = fm[0].length; }
        }
      }
      if (buf.trim()) { items.push({ kind: 'text', text: buf }); }
      buf = '';
      items.push({ kind: 'group', text: inner, mult: mult, filled: filled });
      i = end + 1 + consumed;
    }
    if (buf.trim()) items.push({ kind: 'text', text: buf });
    return items;
  }

  // Fill `prev` stitches with a repeating group of (gp produced, gc consumed).
  function fillGroup(gp, gc, prev) {
    if (prev == null || gc <= 0) return null;
    var groups = Math.floor(prev / gc);
    var leftover = prev - groups * gc;
    return groups * gp + leftover;
  }

  // Open-ended fills: the row says "keep going in the established pattern to
  // the end of the row", so the count is simply the previous count. Token
  // math is NOT attempted on the rest of the line (the bracketed stitch
  // pattern of such a row - e.g. "[skip the next st, sc in next, work a puff
  // st into the skipped st]" - is net-neutral, not literally countable).
  var OPEN_FILL_RE = new RegExp(
    '\\bwork\\s+across\\b' +
    '|\\bwork\\s+(?:even\\s+)?in\\s+(?:the\\s+)?(?:established\\s+)?pattern\\b' +
    '|\\bcontinue\\s+(?:working\\s+)?in\\s+(?:the\\s+)?(?:established\\s+)?pattern\\b' +
    '|\\brep(?:eat)?\\s+from\\s*\\*\\s*(?:across|around|to\\s+(?:the\\s+)?end)\\b' +
    '|\\bto\\s+(?:the\\s+)?end\\b', 'i');

  // The subset of OPEN_FILL_RE that says outright "keep going in the stitch
  // pattern" - a net-neutral bracket the expander must NOT try to count
  // ("[skip the next st, sc in next, work a puff st into the skipped st] work
  // across" eats two stitches and makes two, and reads as three). A
  // `rep from *` is not in here: that one the expander can read stitch for
  // stitch, and a granny round depends on it.
  var OPEN_FILL_VAGUE_RE = new RegExp(
    '\\bwork\\s+across\\b' +
    '|\\bwork\\s+(?:even\\s+)?in\\s+(?:the\\s+)?(?:established\\s+)?pattern\\b' +
    '|\\bcontinue\\s+(?:working\\s+)?in\\s+(?:the\\s+)?(?:established\\s+)?pattern\\b', 'i');

  var LOOP_ONLY_EVAL_RE = /^(?:(?:work(?:ing)?\s+)?(?:in(?:to)?\s+(?:the\s+)?)?(?:(?:front|back)\s+loops?(?:\s+only)?|flo|blo)\s*(?:only\s*)?[:,.]?\s*)+/;
  var CLOSING_SLST_RE = /([.,;])\s*(?:join\s+(?:with\s+(?:a\s+)?)?)?(?:sl\s*st|slst|slip\s+stitch)\s*(?:(?:to|in|into)\s+(?:the\s+)?(?:first|1st|top|beg(?:inning)?)\b[^.;]*|,?\s*(?:and\s+)?fasten\s+off\b[^.;]*)(?=[.;]|$)/g;

  // profile hook: a craft may read this its own way, falling back on ours
  function evaluate(instruction, prevCount) {
    return PROFILE.evaluate ? PROFILE.evaluate(instruction, prevCount, baseEvaluate, E) : baseEvaluate(instruction, prevCount);
  }

  function baseEvaluate(instruction, prevCount) {
    if (instruction == null) return null;
    var prev = (typeof prevCount === 'number' && isFinite(prevCount)) ? prevCount : null;
    var s = normDashes(normUnicode(instruction));
    s = fixTypos(s);

    // Drop a leading row marker if the caller passed a whole line. A bare
    // numeral marker ("3.") leaves the keyword behind ("3. Rnd: ..."), so take
    // that off too or the whole instruction reads as prose (03 #12).
    var mk = detectMarker(s.trim());
    if (mk) s = stripRowKeyword(mk.rest);
    s = s.toLowerCase().trim();
    // Which loop to work into changes nothing about how many stitches the
    // round makes, and the slip stitch that closes a round or ends the piece
    // is a join, not a stitch of the round (wave E: the snowman's hat brim,
    // "FRONT LOOP ONLY: (sc, sc inc) around. Slst, fasten off", came to
    // nothing, and without the prefix to 71 instead of 72).
    s = s.replace(LOOP_ONLY_EVAL_RE, ' ').replace(CLOSING_SLST_RE, '$1')
      // "working in front loops only," mid-row and a dangling "-" before a total
      .replace(/,?\s*working\s+(?:in|into)\s+(?:the\s+)?(?:front|back)\s+loops?(?:\s+only)?\s*,?/g, ', ')
      .replace(/[\s,;:-]+$/, '').trim();
    if (!s) return null;
    // "... rep from ** around" with no round below to size it by: whatever the
    // words before the star add up to is not the round's total (wave E: the
    // Persian Tiles border - worked around a whole afghan - read "= 1").
    if (prev === null && /\brep(?:eat)?\s+from\s*\*+[^.;]*?\b(?:around|across|to\s+(?:the\s+)?(?:next\s+corner|end))\b/.test(s)) return null;
    // A row that is nothing but its chain - the snowman's scarf prints its
    // foundation as "R1: Ch71, turn." - holds that many chains.
    var chOnly = /^(?:ch(?:ain)?\s*-?\s*(\d+)|(\d+)\s*ch(?:ain)?s?)\s*(?:,?\s*(?:and\s+)?turn)?\s*\.?$/.exec(s);
    if (chOnly) return num(chOnly[1] || chOnly[2]);

    if (prev !== null && OPEN_FILL_RE.test(s)) return prev;

    // "X, Y, repeat around" - the comma list before the marker is the group.
    var repAround = /\b(?:rep(?:eat)?)\s+(?:around|across|to\s+end)\b/i.exec(s);
    var tailFill = false;
    if (repAround) { s = s.slice(0, repAround.index); tailFill = true; }

    var items = scanItems(s);
    if (!items.length) return null;

    var total = 0, consumed = 0, fill = null, filledGroup = null;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.kind === 'text') {
        var r = sumSegments(splitSegments(it.text));
        if (!r) return null;
        if (r.abs !== undefined) return r.abs;
        if (r.fill) { if (fill) return null; fill = r.fill; }
        total += r.p; consumed += r.c;
      } else {
        var g = sumSegments(splitSegments(it.text));
        if (!g || g.abs !== undefined || g.fill) {
          // Un-parsable parenthetical with no multiplier: treat as commentary.
          if (it.mult === 1 && !it.filled && (!g || !g.fill)) continue;
          return null;
        }
        if (it.filled) {
          if (filledGroup) return null;
          filledGroup = g;
        } else {
          total += g.p * it.mult;
          consumed += g.c * it.mult;
        }
      }
    }

    if (filledGroup) {
      var rest = (prev == null) ? null : prev - consumed;
      var got = fillGroup(filledGroup.p, filledGroup.c, rest);
      return got == null ? null : total + got;
    }

    if (tailFill) {
      if (total === 0 && consumed === 0) return null;
      var rest2 = (prev == null) ? null : prev;
      return fillGroup(total, consumed, rest2);
    }

    if (fill) {
      if (prev == null) return null;
      var remaining = prev - consumed;
      if (remaining < 0) return null;
      if (fill.c <= 0) return null;
      var whole = Math.floor(remaining / fill.c);
      var left = remaining - whole * fill.c;
      return total + whole * fill.p + left;
    }

    if (total === 0 && consumed === 0) return null;
    return total;
  }

  // =====================================================================
  // 7. Headers, notes, repeat suggestions
  // =====================================================================

  // Words that are never a part on their own; stripped from the end of a
  // header ("BODY EYES" -> "Body"). If nothing is left the line is a note.
  var NON_PART = ['eyes', 'eye', 'assembly', 'notes', 'note', 'materials',
    'terminology', 'abbreviations', 'finishing', 'tips', 'tip', 'gauge',
    'sizing', 'sizes', 'size', 'instructions', 'instruction', 'or', 'and',
    'supplies', 'difficulty', 'pattern', 'placement', 'facial', 'sculpting',
    'finished', 'shaping', 'colours', 'colors',
    // the reference furniture of the commercial one-pagers
    'special', 'abbreviation', 'explanation', 'guide', 'stitches', 'stitch',
    'contents', 'tension', 'measurements', 'measurement', 'notions', 'level',
    'skill', 'chart', 'charts', 'key', 'diagram', 'diagrams', 'yarn', 'yarns',
    'hook', 'hooks', 'information', 'info', 'required', 'requirements',
    'general', 'your', 'used', 'needed', 'questions', 'warning', 'copyright',
    // "Shape V-neck only: 1st row: (WS)." (wave E, crochet-patons-mesh-cardigan)
    'only'];

  // Whole headings that are never a part, however they are worded. NON_PART
  // only strips words off the END of a name, so "Warning - Copyright",
  // "Stitches Used" and "Yarn Requirements" survived it and turned into parts
  // in the Stylecraft and Lion Brand one-pagers.
  var NON_PART_PHRASE_RE = new RegExp('^(?:' + [
    'warning\\b.*', 'special\\b.*', 'stitch(?:es)?\\s+(?:used|guide|explanation|key)',
    'abbreviations?\\b.*', 'yarn\\s+(?:requirements?|quality)', 'materials?\\s+required',
    'you\\s+will\\s+need', 'what\\s+you\\s+(?:will\\s+)?need',
    '(?:finished\\s+)?measurements?', 'tension', 'gauges?', 'skill\\s+level',
    'table\\s+of\\s+contents', 'contents', 'notions?', 'pattern\\s+(?:notes?|information)',
    'info(?:rmation)?\\s+and\\s+tips', 'additional\\s+materials?', 'stitch\\s+guide',
    'difficulty', 'questions?', 'hashtags\\b.*', 'to\\s+fit\\b.*',
    // "All sizes: 3rd row:" / "Sizes M, L, 2/3XL and 4/5XL only: 2nd row:"
    // qualify a row; they name nothing (wave E, crochet-patons-mesh-cardigan)
    'all\\s+sizes?', 'sizes?\\b.*',
    '(?:to\\s+)?mak(?:e|ing)\\s+up', 'adult\\b.*', 'one\\s+size',
    'letter\\s+from\\s+the\\s+editors?', 'the\\s+antique\\s+pattern\\s+library',
    // a stray row keyword that a column break left standing on its own
    'rows?', 'rnds?', 'rounds?',
    // a designer credit on the cover ("By Eleonora Tully of Coastal Crochet")
    'by\\s+[a-z].*', 'design(?:ed)?\\s+by\\b.*'
  ].concat(PROFILE.nonPartPhrases || []).join('|') + ')$', 'i');

  // ...but a couple of those are a crocheted piece in their own right in some
  // patterns ("Eye" with its own rounds) and only a face-detail caption in
  // others ("BODY / EYES" above a note on eye placement). A header that is
  // nothing but such a word comes back marked `weak`; classify() promotes it
  // to a real header only when the very next line starts its rounds.
  var STANDALONE_OK = { eye: true, eyes: true };

  // A part name is a noun phrase. Crochet instructions are written as
  // imperatives and "Make a Magic Ring" / "Use Orange Yarn" happen to be in
  // Title Case, so rule the verbs out before Title Case lets them through.
  // One-word lines are left alone: a part really can be called "Join".
  var IMPERATIVE_RE = PROFILE.imperativeRe;

  // Photo captions / column labels: "A", "E F", "I J K", "(PHOTO M-N)".
  var PHOTO_LABEL_RE = /^(?:\(?\s*photos?\s+[a-z](?:\s*-\s*[a-z])?\s*\)?|(?:[A-Z]\s+)*[A-Z])$/;

  function isPhotoLabel(t) { return !!t && t.length <= 24 && PHOTO_LABEL_RE.test(t); }

  var MAKE_RES = [
    /^(.*?)\s*\(\s*(?:make\s*)?x?\s*(\d+)\s*\)\s*$/i,
    /^(.*?)\s*\(\s*(\d+)\s*x\s*\)\s*$/i,          // "Feet - green (4x)"
    /^(.*?)\s*-\s*make\s*(\d+)\s*$/i,
    /^(.*?)\s+x\s*(\d+)\s*$/i,
    /^(.*?)\s+make\s*(\d+)\s*$/i,
    // "Cuffs (make 2 - worked lengthwise)": the bracket carries a note as well
    // as the count, so the strict forms above never saw it.
    /^(.*?)\s*\(\s*make\s+(\d+)\b[^)]*\)\s*$/i,
    // "Mitts (make two alike)" - Stylecraft spells the count out.
    /^(.*?)\s*\(\s*make\s+(two|three|four|five|six|seven|eight|nine|ten)\b[^)]*\)\s*$/i
  ];

  // Translated patterns hang the yarn colour off the part name:
  //   "Shell - brown:"   "Feet - green (4x):"   "Body in light blue:"
  // That is a note about the piece, not part of its name. The tail is only
  // dropped when colorHex() actually recognises it as a colour, so a part
  // genuinely called "Front - Back" or "Hat in Rounds" keeps its name.
  var HEADER_DASH_COLOUR_RE = /^(.+?[A-Za-z])\s*-\s*([A-Za-z][A-Za-z -]*?)\s*$/;
  var HEADER_IN_COLOUR_RE = /^(.+?[A-Za-z])\s+in\s+([A-Za-z][A-Za-z -]*?)\s*$/i;

  function stripColourSuffix(s) {
    var res = [HEADER_DASH_COLOUR_RE, HEADER_IN_COLOUR_RE];
    for (var i = 0; i < res.length; i++) {
      var m = res[i].exec(s);
      if (m && m[1].trim() && colorHex(m[2])) return m[1].trim();
    }
    return s;
  }

  var ALLCAPS_RE = /^[A-Z][A-Z '&\/-]*$/;
  // A slash joins two names into one heading for a piece that is worked in
  // one go ("Body/Head", "Body / Head"), so a slash-joined run of Title Case
  // words is one title word. Without this "Body/Head" reads as prose.
  // ...and a hyphen can join two capitals: "V-Neck", "Set-In" (wave E,
  // crochet-patons-mesh-cardigan "Shape V-neck only").
  var TITLE_WORD = "[A-Z][a-z']*(?:-[A-Za-z]?[a-z']*)*(?:\\s*\\/\\s*[A-Z][a-z'-]*)*";
  var TITLE_RE = new RegExp(
    '^(' + TITLE_WORD + ')(\\s+(' + TITLE_WORD + '|&|of|the|and|in|a|for|to|with))*$');

  // -> { name, makeCount } | 'note' | null
  function headerInfo(t) {
    if (!t || t.length > 40) return null;
    if (isPhotoLabel(t)) return 'note';
    var s = t.replace(/\s*:\s*$/, '').trim();
    // a capitals heading with a stray footnote digit: "FIRST SQUARE 1" (AllFree)
    s = s.replace(/^([A-Z][A-Z '&\/-]*[A-Z])\s+\d$/, '$1');
    // trailing column/photo label letters: "Legs G" -> "Legs"
    s = s.replace(/(?:\s+[A-Z]){1,3}$/, function (m2, off) { return off > 0 ? '' : m2; }).trim();
    if (!s) return null;
    var makeCount = 1;
    for (var i = 0; i < MAKE_RES.length; i++) {
      var m = MAKE_RES[i].exec(s);
      if (m && m[1].trim()) {
        s = m[1].trim();
        makeCount = num(m[2]) || WORD_NUM[String(m[2]).toLowerCase()] || 1;
        break;
      }
    }
    // The colon can sit BEFORE the make-count ("Arms: (Make 2)", "Ears:
    // (make 2)"), so the name is left holding it once the count is off.
    s = s.replace(/\s*:\s*$/, '').trim();
    if (!s) return null;
    s = stripColourSuffix(s);
    if (NON_PART_PHRASE_RE.test(s)) return 'note';
    if (!/^[A-Za-z][A-Za-z '&\/-]*$/.test(s)) return null;
    if (!ALLCAPS_RE.test(s) && !TITLE_RE.test(s)) return null;
    if (/\s/.test(s) && IMPERATIVE_RE.test(s)) return null;

    // strip trailing non-part words
    var words = s.split(/\s+/);
    while (words.length && NON_PART.indexOf(words[words.length - 1].toLowerCase()) >= 0) {
      words.pop();
    }
    if (!words.length) {
      // Nothing but non-part words. A single one of the few that can also be
      // a real piece ("Eye") is offered as a weak header for classify() to
      // confirm; everything else is just a caption.
      var only = s.split(/\s+/);
      if (only.length === 1 && STANDALONE_OK[only[0].toLowerCase()]) {
        return { name: titleCase(s), makeCount: makeCount, weak: true };
      }
      return 'note';
    }
    var name = words.join(' ');
    if (name.replace(/[^A-Za-z]/g, '').length < 3) return 'note';
    return { name: titleCase(name), makeCount: makeCount };
  }

  // "Stem: With MC, ch 40. Sl st in 2nd ch from hook..." -> header + row 1
  var NAME_ROW_RE = /^([A-Za-z][A-Za-z '&\/-]{1,38}):\s*(\S.*)$/;
  // "WRAP: Beg at long bottom edge, ch 406." (Premier), "Edging: Ch 2. 1 hdc
  // in each st across" (Bernat), "Ribbing: With smaller hook, ch 11." (Patons):
  // the commercial one-pagers open a part with "Beg"/"Beginning at"/"Starting"
  // as often as with a stitch.
  // "Body of Sleeve: Turn work sidewise. Change to larger hook..." (wave E,
  // crochet-patons-mesh-cardigan) opens a block with "Turn" / "Change to".
  var INSTR_START_RE = new RegExp('^(?:with|using|work|join|rejoin|fsc|magic|turn\\s+work\\b|change\\s+to\\b|pick\\s+up\\b|beg(?:in|inning)?\\b|start(?:ing)?\\b|mr\\b|ch(?:ain)?\\s*\\d|ch(?:ain)?\\b|\\d+\\s*(?:' + STITCH_ALT + ')\\b|' + STITCH_ALT + '\\b)', 'i');

  function nameRowInfo(t) {
    var m = NAME_ROW_RE.exec(t);
    if (!m) return null;
    // Abbreviation glossary rows ("Slst: Slip Stitch", "Inc: Sc Increase")
    // look exactly like a one-line part, so rule them out: a short name, a
    // short expansion and not a number in sight.
    if (m[1].trim().length <= 5 && m[2].length < 40 && !/\d/.test(m[2])) return null;
    var h = headerInfo(m[1] + ':');
    if (!h || h === 'note' || h.weak) return null;
    if (!INSTR_START_RE.test(m[2])) return null;
    // "WRAP: Beg at long bottom edge, ch 406." is the foundation chain, not
    // row 1 - Row 1 is printed on the next line. A rest that is nothing but a
    // starting chain is a setup; "Stem: With MC, ch 40. Sl st in 2nd ch from
    // hook..." carries real stitches after the chain and stays row 1.
    var foundation = FOUNDATION_ONLY_RE.test(m[2]);
    return { name: h.name, makeCount: h.makeCount, rest: m[2],
             foundation: foundation, prefixLen: t.length - m[2].length };
  }

  var FOUNDATION_ONLY_RE = /^[^.!?]*\b(?:ch|chain)\s*\d+\s*(?:\([^)]*\))?\s*[.,;]?\s*$/i;
  // A bare foundation chain with nothing else on the line: "Ch 100." /
  // "Ch 107 (119-131-143-167-191)."
  var PLAIN_ARITH_RE = /^\s*(?:ch\s*1\s*,\s*)?[\s\d(),x×*.:;\-]*(?:(?:sc|hdc|dc|inc|dec|sc2tog|invdec|hdcinc|scinc|around|each|st|sts|in|into|blo|flo|rep|times|repeat|first|next|last|working|front|back|loops?|only|the)\b[\s\d(),x×*.:;\-]*)+$/i;
  var PIECE_CAPS_RE =/^[A-Z][A-Z '&\/-]{2,30}$/;
  var MR_ONLY_RE = PROFILE.mrOnlyRe;
  var CHAIN_ONLY_RE = /^(?:(?:with|using)\s+[a-z0-9 ]{1,16},\s*)?(?:make\s+)?(?:ch|chain)\s*(\d+)\s*(?:\(\s*(\d+(?:\s*[,-]\s*\d+)+)\s*\))?\s*\.?\s*$/i;

  // A running head ("WHEAT STITCH CROCHET CARDIGAN" on every page) reads like
  // a section header, so collect the repeats up front and refuse to name a
  // section after one. Short repeated names (BODY, WINGS) are real parts.
  function findRunningHeads(raws, pageTopOnly) {
    var counts = {}, firsts = {}, pageStart = true, i, t, key;
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (/^===\s*page\b/i.test(t)) { pageStart = true; continue; }
      if (!t) continue;
      // A label with a colon that opens the rows under it ("Shape V-neck
      // only:" over the 1st row of BOTH fronts) is repeated because the two
      // pieces are shaped alike, not because it is page furniture (wave E,
      // crochet-patons-mesh-cardigan). Running titles carry no colon.
      if (/:\s*$/.test(t) && detectMarker(nextLine(raws, i))) { pageStart = false; continue; }
      // ...and neither is a part header printed twice: "Leg (make 2)" with
      // round 1 under it, once per leg or once per size (wave G - three words
      // made it "wordy", so both legs were swallowed as running heads).
      if (startsPart(t, raws, i)) { pageStart = false; continue; }
      // ...nor, a profile may say, a heading it knows is a piece ("BACK AND
      // FRONT" once per size group - knitting)
      if (PROFILE.notRunningHead && PROFILE.notRunningHead(t, E)) { pageStart = false; continue; }
      key = t.toLowerCase().replace(/\s+/g, ' ');
      counts[key] = (counts[key] || 0) + 1;
      if (pageStart) { firsts[key] = (firsts[key] || 0) + 1; pageStart = false; }
    }
    var heads = {};
    Object.keys(counts).forEach(function (k) {
      var wordy = k.split(' ').length >= 3 || k.length >= 18;
      if ((firsts[k] || 0) >= 2 || (counts[k] >= 2 && wordy && !pageTopOnly)) heads[k] = true;
    });
    return heads;
  }

  function headKey(t) { return t.toLowerCase().replace(/\s+/g, ' '); }

  // Wave G: the pieces a part header names. A short line naming one of these,
  // or carrying a make-count, with round 1 straight under it, starts a part.
  var PART_NOUN_RE = PROFILE.partNounRe;

  /**
   * "Leg (make 2)", "Arms x2", "Tail": at most four words, a part header by
   * its shape, naming a piece or saying how many - and round 1 on the next line.
   */
  function startsPart(t, raws, i) {
    if (!t || t.split(/\s+/).length > 4) return false;
    var h = headerInfo(t);
    if (!h || h === 'note') return false;
    if (!(h.makeCount > 1 || PART_NOUN_RE.test(h.name))) return false;
    var mk = detectMarker(nextLine(raws, i));
    return !!(mk && mk.row === 1);
  }

  // --- size groups (wave G) ----------------------------------------------
  // One booklet, several sizes of the same toy, each a full pattern: the bee
  // prints "Amigurumi Bee - Keyring" / "- Medium" / "- Big" over its pages and
  // BODY / WINGS under every one of them. Others put a "SMALL BEE" / "Size 2" /
  // "10 cm bee" heading over a run of part headers. Each run of parts belongs
  // to the group heading above it, and the import keeps every group (the owner
  // got only the Big bee: the three Bodies were matched by name and the last
  // one won).
  //
  // Two signals, both general:
  //  (a) a line "<Title> - <Suffix>" whose Title is printed with two or more
  //      different suffixes, at the top of a page (a running head) or right
  //      above a part header;
  //  (b) a size word or phrase on a line of its own ("Keyring", "Mini",
  //      "Large bee", "Size 1", "Version A", "10 cm bee") with a part header
  //      straight under it - so "Small Wing" over its own rounds is a part.
  // And one condition that keeps every other pattern exactly as it was: the
  // same part header has to be printed under two different groups. A doll
  // with "Leg (make 2)" twice and no group headings is not grouped, and a
  // "Bunny - Head" / "Bunny - Body" running head names parts, not sizes.
  var GROUP_SUFFIX_RE = /^([A-Za-z0-9][^.!?:;]{2,48}?)\s+[-|:]\s+([A-Za-z0-9][A-Za-z0-9 '\/.()]{0,28}?)\s*:?\s*$/;
  var GROUP_SIZE_WORD = '(?:key\\s*-?\\s*rings?|key\\s*chains?|mini|miniature|tiny|small|medium|large|big|jumbo|giant|huge|baby|toddler|child|children|kids?|adult|regular|standard|petite)';
  var GROUP_SIZE_HEAD_RE = new RegExp('^(?:the\\s+)?(?:' + GROUP_SIZE_WORD +
    '|(?:size|version|option|variant)\\s+[a-z0-9]{1,3}' +
    '|\\d+(?:[.,]\\d+)?\\s*(?:cm|mm|in(?:ch(?:es)?)?|")' +
    ')(?:\\s+(?:sized?|version))?(?:\\s+[a-z]+){0,2}\\s*:?$', 'i');

  /** A part header (or a "Name: rows" line) within the next few lines. */
  function partHeadAhead(raws, i, heads) {
    var seen = 0;
    for (var j = i + 1; j < raws.length && seen < 3; j++) {
      var t = trimLine(raws[j]);
      if (!t || PAGE_LINE_RE.test(t)) continue;
      if (heads && heads[headKey(t)]) continue;
      seen++;
      if (detectMarker(t) || detectSetup(t) || detectNextRow(t)) return false;
      var h = headerInfo(t);
      if (h && h !== 'note') return true;
      if (nameRowInfo(t)) return true;
    }
    return false;
  }

  function groupLabel(s) {
    var t = String(s).replace(/\s*:\s*$/, '').replace(/\s+/g, ' ').trim();
    return /[a-z]/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : titleCase(t.toLowerCase());
  }

  /**
   * @returns {{at:Object, names:string[]}} `at[lineIndex]` = the group name a
   *   group heading on that line opens; `names` in document order. Empty when
   *   the document has no groups.
   */
  function findGroups(raws, heads) {
    var none = { at: {}, names: [] };
    var cands = [], byPrefix = {}, pageTop = false, i, t, m;
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (PAGE_LINE_RE.test(t)) { pageTop = true; continue; }
      if (!t) continue;
      var top = pageTop;
      pageTop = false;
      if (t.length > 70 || /[.!?,;]$/.test(t)) continue;
      if (detectMarker(t) || detectSetup(t) || detectNextRow(t)) continue;
      m = GROUP_SUFFIX_RE.exec(t);
      if (m && (top || partHeadAhead(raws, i, heads))) {
        var pk = headKey(m[1]);
        (byPrefix[pk] || (byPrefix[pk] = [])).push({ line: i, name: m[2] });
        continue;
      }
      if (t.length <= 32 && GROUP_SIZE_HEAD_RE.test(t) && partHeadAhead(raws, i, heads)) {
        cands.push({ line: i, name: t });
      }
    }
    Object.keys(byPrefix).forEach(function (pk) {
      var list = byPrefix[pk], seen = {};
      list.forEach(function (c) { seen[headKey(c.name)] = true; });
      if (Object.keys(seen).length >= 2) cands = cands.concat(list);
    });
    if (cands.length < 2) return none;
    cands.sort(function (a, b) { return a.line - b.line; });
    var at = {}, names = [], keys = {};
    cands.forEach(function (c) {
      var nm = groupLabel(c.name), k = headKey(nm);
      if (!keys[k]) { keys[k] = nm; names.push(nm); }
      at[c.line] = keys[k];
    });
    if (names.length < 2) return none;
    // the same part header under two different groups, or it is not grouping
    var curG = null, under = {};
    for (i = 0; i < raws.length; i++) {
      if (at[i] !== undefined) { curG = at[i]; continue; }
      if (curG === null) continue;
      t = trimLine(raws[i]);
      if (!t || PAGE_LINE_RE.test(t) || (heads && heads[headKey(t)])) continue;
      var h = headerInfo(t);
      if (!h || h === 'note') h = nameRowInfo(t);
      if (!h) continue;
      var hk = String(h.name).toLowerCase();
      (under[hk] || (under[hk] = {}))[curG] = true;
    }
    var repeated = Object.keys(under).some(function (k) { return Object.keys(under[k]).length >= 2; });
    if (!repeated) return none;
    // a group whose heading is never followed by a part is not a group
    var used = {};
    curG = null;
    for (i = 0; i < raws.length; i++) {
      if (at[i] !== undefined) { curG = at[i]; continue; }
      if (curG === null) continue;
      t = trimLine(raws[i]);
      if (t && (detectMarker(t) || nameRowInfo(t))) used[curG] = true;
    }
    names = names.filter(function (n) { return used[n]; });
    if (names.length < 2) return none;
    Object.keys(at).forEach(function (ln) { if (!used[at[ln]]) delete at[ln]; });
    return { at: at, names: names };
  }

  var NOTE_KEY_RE = /^(?:colou?r\s+change|invisible\s+colou?r\s+change|change\b|cc\s+to\b|star(?:t|)ing\s+(?:in|with)\b|in\s+(?:main|secondary|contrast(?:ing)?|accent)\s+colou?r\b|switch\b|add\b|stuff\b|start\b|begin\b|tie\s+off|fasten\b|fo\b|sl\s*st|slst|join\b|place\b|insert\b|attach\b|sew\b|embroider\b|do\s*not\b|don'?t\b|put\b|with\b|cut\b|leave\b|leaving\b|finish\b|close\b|before\b|after\b|now\b|next\b|make\s+sure|mark\b|pinch\b|fold\b|work\b|continue\b|optional\b|using\b|in\s+colou?r\b|with\s+colou?r\b|in\s+(?:yellow|black|white|grey|gray|brown|pink|red|blue|green|mc|cc)\s*[.,]?\s*$|in\s+(?:colou?r\s+)?[a-z][a-z]*\s*[:.]?\s*$)/i;

  // Front-matter headings. A part name never sits above the materials list or
  // the abbreviation table, so one of these ends the cover page: a name the
  // first section picked up from a title further up ("SNOWMAN" three pages
  // before the rows) is dropped and the pending header group is cleared.
  var FRONT_MATTER_RE = /^(?:materials?(?:\s+required)?|supplies|tools?|you\s+will\s+need|what\s+you\s+(?:will\s+)?need|abbreviations?|terminolog(?:y|ies)|terms(?:\s+used)?|glossary|gauges?|tension|difficulty|yarn\s+requirements?|(?:finished\s+)?measurements?|special\s+stitches|pattern\s+notes?|notions?|skill\s+level)\s*[:.]?\s*$/i;

  // --- a NEW DESIGN inside one file (06 #15) ---------------------------
  // A multi-pattern ebook, a "2 easy crochet designs" leaflet and a "Small,
  // Medium & Large" toy sheet all put several complete patterns in one PDF.
  // A heading that is followed by its OWN front matter - a materials list, a
  // gauge box or a designer byline - before any row is not another part of the
  // piece above it: it is the start of a different design, and the row counter
  // has to start again there or the ebook hands back one 138-row "Shawl".
  var DESIGN_FRONT_RE = /^(?:materials?|supplies|you\s+will\s+need|what\s+you\s+(?:will\s+)?need|gauge|tension|finished\s+measurements?|measurements?|yarn\s+requirements?|skill\s+level|abbreviations?)\s*[:.]?/i;
  var BYLINE_DESIGN_RE = /^(?:by|design(?:ed)?(?:\s+by)?)\s*:?\s+[A-Z]/;
  var DESIGN_LOOKAHEAD = 8;

  function isDesignStart(raws, i) {
    var seen = 0;
    for (var j = i + 1; j < raws.length && seen < DESIGN_LOOKAHEAD; j++) {
      var t = trimLine(raws[j]);
      if (!t || isFurniture(t)) continue;
      seen++;
      if (DESIGN_FRONT_RE.test(t) || BYLINE_DESIGN_RE.test(t)) return true;
      if (detectMarker(t) || detectSetup(t)) return false;   // just another part
    }
    return false;
  }

  // An abbreviation table ("MR- Magic ring", "SC - Single crochet", "HDCInc-
  // Half-double crochet increase") is front matter whatever its heading says,
  // so a heading that sits straight on top of one ("Stitch Terms") must never
  // name a section. Deliberately strict: the definitions have to start on the
  // very next line and a row marker anywhere in the run means it is a part
  // whose first lines happen to name colours ("MC - main colour" then "R1:").
  var GLOSSARY_DEF_RE = /^[A-Za-z][A-Za-z0-9]{0,9}\s*[-:]\s*[A-Za-z]/;
  var GLOSSARY_LOOKAHEAD = 4;

  function looksLikeGlossary(raws, i) {
    var defs = 0, seen = 0;
    for (var j = i + 1; j < raws.length && seen < GLOSSARY_LOOKAHEAD; j++) {
      var t = trimLine(raws[j]);
      if (!t || PAGE_MARK_RE.test(t)) continue;
      seen++;
      if (detectMarker(t) || detectSetup(t)) return false;
      if (GLOSSARY_DEF_RE.test(t)) defs++;
      else if (seen === 1) return false;   // must start immediately
    }
    return defs >= 2;
  }

  // "...in last stitch of R12" / "...last st of Rnd 5" (wave F).
  var NOTE_ROW_REF_RE = /\b(?:of|in|on)\s+(?:r|rnd|round|row)\s*\.?\s*(\d+)\b/i;

  // Lines that may sit between two headers without breaking the header group.
  var COLOUR_NOTE_RE = /^(?:in\s+(?:colou?r\s+)?[a-z][a-z0-9]*\s*[:.,]?|\(\s*[a-z]\s*=\s*[a-z]+\s*\))$/i;

  // Words that make a line continue into the next one (note paragraphs).
  var CONNECTOR_RE = /(?:,|-|\b(?:the|of|and|a|an|for|to|between|in|is|you|your|be|with|or|on|at|from|as|are|if|this|that|will|it|into|until|each|up|do))\s*$/i;

  // "slst = slip stitch" is a line of the abbreviation list, whatever word it
  // starts with (wave E: the snowman's "Terms used:" hung it on round 1).
  var ABBR_DEF_NOTE_RE = /^[a-z][a-z .()\/&-]{0,16}\s*=\s*\S/i;

  function isAttachableNote(t) {
    return !!t && t.length <= 220 && NOTE_KEY_RE.test(t) && !ABBR_DEF_NOTE_RE.test(t);
  }

  // --- gauge: sts and rows per 10 cm / 4 in -----------------------------
  //
  // A pattern that says "work until it measures 59"" has told you the row count
  // too - in the gauge box, two pages earlier. Every house writes it
  // differently and some leave the rows out:
  //
  //   GAUGE                                  (the label on its own line)
  //   9 hdc and 6 rows = 4"                  Premier
  //   GAUGE: 12 sts and 8 rows = 4" in hdc   Red Heart / Yarnspirations
  //   Tension: 16 sts x 20 rows to 10 cm over pattern     UK
  //   14 sc and 16 rows = 4 inches
  //   12 dc = 4"                             ...no rows at all
  //
  // The last form is finished off from the stitch's own height. The folk
  // flat-circle rates (N_flat = 2*pi*h/w, "+6 sc lies flat") put one sc row at
  // 0.95 stitch widths, an hdc at 1.27, a dc at 1.91 and a tr at 2.55 - the
  // same table section 10 lays the 3D stitches out with, scaled so that sc is
  // 0.95 rather than 1 - so n stitches to the inch is n / ratio ROWS to the
  // inch.
  //
  // 4" and 10 cm are converted properly (4" = 10.16 cm) rather than treated as
  // the same swatch: a pattern measured in cm and a gauge printed over 4" are
  // both common, and 1.6% of a 60 cm blanket is most of a row.
  var SC_ROW_RATIO = 0.95;     // one sc row, in stitch widths (2*pi*0.95 = 6)
  var IN_PER_CM = 0.393700787;
  var CM_PER_IN = 2.54;
  // With no gauge anywhere, one sc row is about 5 mm in the worsted/aran weight
  // most of the corpus is written for. Everything estimated from this is
  // flagged `estimated`, because it is an assumption and not a measurement.
  var SC_ROW_MM = 5;

  /** The row height of a stitch in stitch widths ("dc" -> 1.91), or null. */
  function rowRatio(name, uk) {
    var bare = String(name == null ? '' : name).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!bare || /^(?:sts?|stitches?)$/.test(bare)) return null;
    var fam = stitchFamily(bare);
    var h = uk ? fam.hUk : fam.h;
    if (h === H_PENDING || !(h > 0)) return null;
    return Math.round(h * SC_ROW_RATIO * 100) / 100;
  }

  var GAUGE_LABEL_RE = /\b(?:gauge|tension)\b/i;
  // ...or followed by the piece it is for: "TENSION Scarf/cowl" (wave E)
  var GAUGE_LABEL_ONLY_RE = /^(?:gauges?|tension)\b[^\d]{0,30}$/i;
  // "5 rows = 10x10cm (4x4in)": Stylecraft gives the swatch as a square
  var G_SQ = '(?:\\d+(?:[.,]\\d+)?\\s*[x\\u00d7]\\s*)?';
  var G_NUM = '(\\d+(?:[.,]\\d+)?)';
  var G_UNIT = '("|\'\'|in(?:ch(?:es)?|s)?\\b|cms?\\b|centimet(?:re|er)s?\\b|mm\\b)';
  var G_STW = '(?:sts?|stitches?|' + STITCH_ALT + ')';
  var G_ROWW = '(?:rows?|rnds?|rounds?)';
  var G_EQ = '(?:=|:|\\bto\\b|\\bper\\b|\\bin\\b|\\bover\\b|\\bequals?\\b)';
  // "9 hdc and 6 rows = 4"" / "16 sts x 20 rows to 10 cm"
  var GAUGE_BOTH_RE = new RegExp(
    G_NUM + '\\s*(' + G_STW + ')?\\s*(?:and|&|x|×|by|,)\\s*' + G_NUM +
    '\\s*' + G_ROWW + '\\s*' + G_EQ + '?\\s*' + G_SQ + G_NUM + '\\s*' + G_UNIT, 'i');
  // "20 rows to 10 cm" on its own ("6 rnds to 16cm" - Stylecraft's motif;
  // "1 patt rep and 5 rows = 10x10cm" - Stylecraft's scarf and cowl)
  var GAUGE_ROWS_RE = new RegExp(
    G_NUM + '\\s*' + G_ROWW + '\\s*' + G_EQ + '\\s*' + G_SQ + G_NUM + '\\s*' + G_UNIT, 'i');
  // "12 dc = 4"" / "16 sts to 10 cm"
  var GAUGE_STS_RE = new RegExp(
    G_NUM + '\\s*(' + G_STW + ')\\s*' + G_EQ + '\\s*' + G_NUM + '\\s*' + G_UNIT, 'i');
  // the stitch the swatch is worked in, written after the measurement
  var GAUGE_OVER_RE = new RegExp('\\b(?:in|over|of|using)\\s+(?:the\\s+)?(' + STITCH_ALT + ')' + TAIL, 'i');

  function gaugeUnit(word) {
    var w = String(word).toLowerCase();
    if (w === '"' || w === "''" || /^in/.test(w)) return 'in';
    if (/^mm/.test(w)) return 'mm';
    return 'cm';
  }

  /** The span of the swatch in inches, whatever it was written in. */
  function gaugeInches(value, unit) {
    if (!(value > 0)) return 0;
    if (unit === 'in') return value;
    if (unit === 'mm') return value / 10 * IN_PER_CM;
    return value * IN_PER_CM;
  }

  function gaugeNum(s) {
    var n = parseFloat(String(s).replace(',', '.'));
    return isFinite(n) && n > 0 ? n : 0;
  }

  /** "hdc" names a stitch; "sts" and "stitches" name none. */
  function namedStitch(word) {
    if (!word) return null;
    return /^(?:sts?|stitches?)$/i.test(String(word).trim()) ? null : word;
  }

  /**
   * The gauge a pattern prints, in both of the units the world uses.
   *
   * @param {string|Array} text  the pattern text (or parsed lines)
   * @returns {{stsPer10cm:number|null, rowsPer10cm:number|null,
   *            stsPer4in:number|null, rowsPer4in:number|null,
   *            stitch:string|null, source:string|null, estimated:boolean}}
   *          Every field is null when the pattern prints no gauge at all;
   *          `estimated` is true when the ROWS were worked out from the
   *          stitch's height rather than read off the page.
   */
  function gauge(text, forName) {
    var empty = { stsPer10cm: null, rowsPer10cm: null, stsPer4in: null,
      rowsPer4in: null, stitch: null, source: null, estimated: false };
    var s;
    try { s = normUnicode(fixTypos(textOf(text))); } catch (e) { return empty; }
    if (!s) return empty;
    var uk = false;
    try { uk = dialectHints(s).dialect === 'uk'; } catch (e) { uk = false; }
    var raws = s.split(/\r\n|\r|\n/);
    var best = null, i, labelled = 0, m = null;
    // A tension box that gives each piece its own ("TENSION Scarf/cowl ... 5
    // rows = 10x10cm" / "Mitts ... 3.5 rows = 5x5cm"): `sub` is the piece the
    // lines below belong to, and asking for a piece by name prefers its own
    // (wave E: the Stylecraft mitts ran to 14 rows on the scarf's tension).
    var sub = '', mine = null;
    var want = forName ? nameKeys(forName) : [];
    function subMatches(label) {
      if (!want.length || !label) return false;
      var parts = String(label).toLowerCase().split(/\s*(?:\/|,|&|\band\b)\s*/);
      return parts.some(function (p) { return want.indexOf(p.trim()) >= 0; });
    }
    for (i = 0; i < raws.length; i++) {
      var t = trimLine(raws[i]);
      if (!t) continue;
      if (GAUGE_LABEL_ONLY_RE.test(t)) {
        labelled = 3;
        sub = t.replace(/^(?:gauges?|tension)\b[\s:.-]*/i, '').trim();
        continue;
      }
      // a piece's name on a line of its own inside the tension box
      if (labelled > 0 && best && /^[A-Z][A-Za-z\/ &'-]{1,24}$/.test(t) && !/\d/.test(t) &&
          t.split(/\s+/).length <= 3) {
        sub = t;
        labelled = 3;
        continue;
      }
      var near = GAUGE_LABEL_RE.test(t) || labelled > 0;
      if (labelled > 0) labelled--;
      // A measurement that names neither a gauge nor a tension could be the
      // finished size ("Afghan measures approximately 46" x 51""), so only a
      // line carrying the label - or sitting just under a label of its own -
      // is read. One exception: the sts-AND-rows form says what it is.
      var hit = null;
      m = GAUGE_BOTH_RE.exec(t);
      if (m) {
        hit = { sts: gaugeNum(m[1]), stitch: namedStitch(m[2]), rows: gaugeNum(m[3]),
          span: gaugeNum(m[4]), unit: gaugeUnit(m[5]), rank: 3 };
      } else if (near) {
        m = GAUGE_STS_RE.exec(t);
        if (m) {
          hit = { sts: gaugeNum(m[1]), stitch: namedStitch(m[2]), rows: 0,
            span: gaugeNum(m[3]), unit: gaugeUnit(m[4]), rank: 2 };
        } else {
          m = GAUGE_ROWS_RE.exec(t);
          if (m) {
            hit = { sts: 0, stitch: null, rows: gaugeNum(m[1]),
              span: gaugeNum(m[2]), unit: gaugeUnit(m[3]), rank: 1 };
          }
        }
      }
      if (!hit || !(hit.span > 0)) continue;
      if (!hit.stitch) {
        var ov = GAUGE_OVER_RE.exec(t.slice(m.index + m[0].length)) || GAUGE_OVER_RE.exec(t);
        if (ov) hit.stitch = ov[1];
      }
      hit.source = t;
      if (near) hit.rank += 3;
      if (subMatches(sub) && (!mine || hit.rank > mine.rank)) mine = hit;
      if (!best || hit.rank > best.rank) best = hit;
      if (best.rank >= 6 && best.rows > 0 && !want.length) break;
    }
    if (mine) best = mine;
    if (!best) return empty;

    var inches = gaugeInches(best.span, best.unit);
    if (!(inches > 0)) return empty;
    var stitch = null, ratio = null;
    if (best.stitch) {
      ratio = rowRatio(best.stitch, uk);
      if (ratio !== null) stitch = String(best.stitch).toLowerCase().replace(/\s+/g, '');
    }
    var stsPerIn = best.sts > 0 ? best.sts / inches : null;
    var rowsPerIn = best.rows > 0 ? best.rows / inches : null;
    var estimated = false;
    // "12 dc = 4"": no rows printed, so they come out of the stitch's height.
    if (rowsPerIn === null && stsPerIn !== null && ratio) {
      rowsPerIn = stsPerIn / ratio;
      estimated = true;
    }
    function per(v, span) { return v === null ? null : Math.round(v * span * 1e4) / 1e4; }
    return {
      stsPer10cm: per(stsPerIn, 10 * IN_PER_CM),
      rowsPer10cm: per(rowsPerIn, 10 * IN_PER_CM),
      stsPer4in: per(stsPerIn, 4),
      rowsPer4in: per(rowsPerIn, 4),
      stitch: stitch,
      source: best.source,
      estimated: estimated
    };
  }

  /** Rows per inch / cm / mm from a gauge record, or null when it has none. */
  function rowsPerUnit(g, unit) {
    if (!g) return null;
    if (unit === 'cm') return g.rowsPer10cm > 0 ? g.rowsPer10cm / 10 : null;
    if (unit === 'mm') return g.rowsPer10cm > 0 ? g.rowsPer10cm / 100 : null;
    return g.rowsPer4in > 0 ? g.rowsPer4in / 4 : null;
  }

  // A length target resolves to at most this many rows. 59" of sc at 5 mm a row
  // is 300; a 144 cm scarf is 288. Anything past this is a misread measurement
  // (a yardage, a hook size), and inventing 40,000 rows from one is worse than
  // leaving the repeat open-ended.
  var ROW_TARGET_MAX = 2000;

  var DOM_ST_G = new RegExp('(?:^|[^a-z])(' + STITCH_ALT + ')(?![a-z])', 'ig');

  /**
   * The row height of the stitch the repeated rows are mostly made of, in
   * stitch widths. Read off the words of the rows the repeat points at, because
   * that is the fabric the tape is measuring - not the foundation chain and not
   * the edging.
   * @returns {number|null}
   */
  function dominantRatio(lines, repeatLine, uk) {
    var refs = repeatLine.repeatOf || [];
    var counts = {}, i, j, hit, best = null, bestN = 0;
    for (i = 0; i < refs.length; i++) {
      var src = refLineAt(lines, repeatLine.section, refs[i]);
      if (!src) continue;
      var t = String(src.text == null ? '' : src.text);
      DOM_ST_G.lastIndex = 0;
      while ((hit = DOM_ST_G.exec(t)) !== null) {
        var r = rowRatio(hit[1], uk);
        if (r === null) continue;
        counts[r] = (counts[r] || 0) + 1;
      }
    }
    var keys = Object.keys(counts);
    for (j = 0; j < keys.length; j++) {
      // a tie goes to the taller stitch: the row is as tall as what carries it
      if (counts[keys[j]] > bestN ||
          (counts[keys[j]] === bestN && +keys[j] > best)) {
        bestN = counts[keys[j]]; best = +keys[j];
      }
    }
    return best;
  }

  /**
   * Rows per unit with no gauge to go by: one sc row is about 5 mm, and a
   * taller stitch is taller in the same proportion. `ratio` is the row height
   * of the dominant stitch in stitch widths (1.27 for hdc).
   */
  function estRowsPerUnit(ratio, unit) {
    var r = (ratio > 0) ? ratio : SC_ROW_RATIO;
    var mm = SC_ROW_MM * r / SC_ROW_RATIO;
    if (!(mm > 0)) return null;
    if (unit === 'mm') return 1 / mm;
    if (unit === 'cm') return 10 / mm;
    return CM_PER_IN * 10 / mm;
  }

  // --- repeat lines -----------------------------------------------------

  var REPEAT_RE = /\b(?:rep|repeat)\s+(?:rows?|rnds?|rounds?)\s*(\d+)\s*(?:-|to|&|and)\s*(\d+)/i;
  // "Rep 2nd to 5th rows for Basketweave Pat until piece measures approx 56""
  // and "Rep rows 8-11, 29 times more" - the ordinal spelling of the same
  // thing, which the whole Yarnspirations / Stylecraft corpus uses.
  var REPEAT_ORD_RE = /\b(?:rep|repeat)\s+(\d+)\s*(?:st|nd|rd|th)\s*(?:-|to|&|and)\s*(\d+)\s*(?:st|nd|rd|th)\s*(?:rows?|rnds?|rounds?)/i;
  // "Rep last row until work measures 36"", "Rep last 2 rows 11 times more",
  // "Repeat Row 2 until blanket measures approximately 59"". The block being
  // repeated is "the N rows just worked", so the row numbers are resolved by
  // the parse loop from the section's own last row - see resolveRepeat.
  var REPEAT_LAST_RE = /\b(?:rep|repeat)\s+(?:the\s+)?last\s+(\d+|two|three|four)?\s*(?:rows?|rnds?|rounds?)\b/i;
  var REPEAT_ONE_RE = /\b(?:rep|repeat)\s+(?:rows?|rnds?|rounds?)\s*(\d+)\b(?!\s*(?:-|to|&|and)\s*\d)/i;
  var REPEAT_ONE_ORD_RE = /\b(?:rep|repeat)\s+(\d+)\s*(?:st|nd|rd|th)\s*(?:rows?|rnds?|rounds?)\b/i;
  // "Continue until work measures 25 in from beginning", "Work even until the
  // piece measures 18"": no row number anywhere, so the block being repeated is
  // the row just worked - the same reading "Rep last row" gets. The match stops
  // just before "until" so the clause after it is read exactly as it is for
  // every other form. Only taken when that clause really does carry a length or
  // a row count: "continue until you run out of yarn" sets no target, and is
  // better left as the note it is.
  var REPEAT_CONT_RE = /^(?:then\s+)?(?:cont(?:inue|inuing|inued)?|work(?:ing)?|keep\s+(?:working|going))\b[^.;]*?(?=\buntil\b)/i;
  var CONT_ROWS_RE = /(\d+)\s*(?:total\s+)?rows?\b/i;
  var WORK_FURTHER_RE = /^(?:then\s+)?work\s+(?:a\s+further\s+|another\s+)?(\d+)\s*(?:\(\s*(\d+(?:\s*[,-]\s*\d+)+)\s*\))?\s*(?:more\s+)?rows?\s+(?:even|in\s+pat)/i;
  var REPEAT_THROUGH_RE =/\b(?:work(?:\s+even)?|cont(?:inue)?(?:\s+even)?)\b[^.;]{0,60}?\b(?:through|thru|until)\s+(?:and\s+including\s+)?(?:rnd|round|row)\s+(\d+)\b/i;
  var WORD_NUM = { two: 2, twice: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

  // profile hook: a craft may read this its own way, falling back on ours
  function detectRepeat(t, size) {
    return PROFILE.detectRepeat ? PROFILE.detectRepeat(t, size, baseDetectRepeat, E) : baseDetectRepeat(t, size);
  }

  function baseDetectRepeat(t, size) {
    var m = REPEAT_RE.exec(t) || REPEAT_ORD_RE.exec(t);
    var lastCount = null;
    if (!m) {
      var ml = REPEAT_LAST_RE.exec(t);
      if (ml) {
        m = ml;
        lastCount = ml[1] ? (WORD_NUM[String(ml[1]).toLowerCase()] || num(ml[1]) || 1) : 1;
      }
    }
    if (!m) m = REPEAT_ONE_RE.exec(t) || REPEAT_ONE_ORD_RE.exec(t);
    // "Work a further 14 (16-16-20-24-28) rows even in pat." / "Work 1 row
    // even in pat.": that many more rows of the row just worked (wave E,
    // Caron cardigan - three such blocks were never counted).
    if (!m) {
      var wf = WORK_FURTHER_RE.exec(t);
      if (wf) {
        var wn = wf[2] ? pickSize(flattenMulti(MULTI_ANY.exec(wf[1] + ' (' + wf[2] + ')')), size) : num(wf[1]);
        if (wn >= 1) {
          return { startRow: null, endRow: null, times: wn + 1, untilRows: null,
                   untilLength: null, lastCount: 1, more: true };
        }
      }
    }
    // "Work in the established round pattern through Rnd 3." / "...then work
    // even until Rnd 49": the round the piece runs to, in so many words
    // (wave E, the Wheat Stitch cardigan's Sleeves, which print only "Rnd 1:").
    if (!m) {
      var th = REPEAT_THROUGH_RE.exec(t);
      if (th) {
        return { startRow: null, endRow: null, times: null, untilRows: num(th[1]),
                 untilLength: null, lastCount: 1, more: false, through: true };
      }
    }
    if (!m) {
      var mc = REPEAT_CONT_RE.exec(t);
      if (mc) {
        var seg0 = t.slice(mc.index + mc[0].length)
          .replace(/^\s*until\b/i, '').split(/\.(?!\d)/)[0];
        if (detectUntilLength(seg0, size) || CONT_ROWS_RE.test(seg0)) {
          m = mc;
          lastCount = 1;
        }
      }
    }
    if (!m) return null;
    var startRow = lastCount === null ? num(m[1]) : null;
    var endRow = lastCount === null ? (m[2] === undefined ? startRow : num(m[2])) : null;
    var after = t.slice(m.index + m[0].length);
    var untilRows = null, times = null, untilLength = null;

    var u = /until\b([\s\S]*)$/i.exec(after);
    if (u) {
      // "until cowl measures approx. 28cm": the abbreviation's full stop is
      // not the end of the sentence (wave E, Stylecraft cowl and scarf)
      var segAll = u[1].replace(/\b(approx|approximately|abt|min|max)\./gi, '$1');
      var seg = segAll.split(/\.(?!\d)/)[0];
      untilLength = detectUntilLength(seg, size);
      // A number that SAYS it counts rows wins wherever it is in the sentence:
      // "until work measures 10 inches long, approx. 44 rows." is 44 rows, not
      // 10 (King Cole's pumpkins), and "until there are a total of 25 (29, 33)
      // Rows" is 25 (the cardigan).
      var mlRow = new RegExp(MULTI_SRC + '\\s*(?:total\\s+)?rows?\\b', 'i').exec(segAll);
      var plainRow = /(\d+)\s*(?:total\s+)?rows?\b/i.exec(segAll);
      var ml = MULTI_ANY.exec(seg);
      // A sentence that measures ("until piece measures about 19 (21, 23, 25,
      // 27, 29) in.", "...21 1/2 (22, 22 1/2, 24) in.") gives a LENGTH; only a
      // number that says "rows" is a row target in it (wave E: the Lion Brand
      // bands offered 19 and 21 rows as targets).
      var measuring = !!untilLength || /\bmeasures?\b|\blong\b|\blength\b/i.test(seg);
      if (mlRow) untilRows = pickSize(flattenMulti(mlRow), size);
      else if (plainRow) untilRows = num(plainRow[1]);
      else if (measuring) untilRows = null;
      else if (ml) untilRows = pickSize(flattenMulti(ml), size);
      else {
        // ...otherwise the first number that is not a MEASUREMENT: "until
        // piece measures approx 56" [142 cm]" sets no row target at all.
        var scan = /(\d+)([^\d]*)/g, hit;
        while ((hit = scan.exec(seg)) !== null) {
          if (MEASURE_AFTER_RE.test(hit[2])) continue;
          untilRows = num(hit[1]);
          break;
        }
      }
    }
    var tm = /\bx\s*(\d+)\b/i.exec(after);
    if (tm) times = num(tm[1]);
    var more = false;
    // wave L (crochet-engine): "Rep last row 1 (1-3-3-5-5) time(s) more." -
    // this size's number of times (Patons: the times were lost, so the rows
    // after the repeat could not be numbered)
    if (times === null && IS_CROCHET && !(RUN && RUN.docKnit)) {
      var tms = new RegExp(MULTI_SRC + '\\s*(more\\s+)?time(?:s|\\(s\\))?(\\s+more)?\\b', 'i').exec(after);
      if (tms) {
        var tv = pickSize(flattenMulti(tms), size);
        if (tv !== null) {
          more = !!(tms[4] || tms[5]);
          times = tv + (more ? 1 : 0);
        } else times = -1;   // not one number per size: unknown (below)
      }
    }
    if (times === -1) times = null;
    else if (times === null) {
      // "11 times more" and "11 more times" are the same instruction; both
      // mean the block is worked one more time than the number says.
      var tw = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|twice)\s*(more\s+)?times?(\s+more)?\b/i.exec(after);
      if (tw) {
        var v = /^\d+$/.test(tw[1]) ? num(tw[1]) : WORD_NUM[tw[1].toLowerCase()];
        more = !!(tw[2] || tw[3]);
        if (v) times = v + (more ? 1 : 0);
      } else {
        // "Rep last rnd twice more", "Rep rows 8-10 once more" (wave E:
        // crochet-stylecraft-hex-socks, crochet-stylecraft-cabaret)
        var to = /\b(once|twice|thrice)\s+more\b/i.exec(after);
        if (to) {
          more = true;
          times = { once: 1, twice: 2, thrice: 3 }[to[1].toLowerCase()] + 1;
        }
      }
    }
    // `times` counts the block the pattern has already written as well, so
    // "2 more times" is 3; `more` says so, and the rows the repeat adds past
    // the written ones are times - 1 blocks, not times.
    return { startRow: startRow, endRow: endRow, times: times, untilRows: untilRows,
             untilLength: untilLength, lastCount: lastCount, more: more };
  }

  // "until blanket measures approximately 59"", "until piece measures 60 cm",
  // "continue until work measures 25 in from beginning", "until sleeve measures
  // 18" or desired length", "Rep 2nd to 5th rows until piece measures approx
  // 56 (58, 60)"". Only the LENGTH is taken: "from beginning" and "from
  // underarm" say where the tape starts, which changes nothing about how many
  // rows the tape covers, and "or desired length" is the designer being polite.
  var UNTIL_LEN_UNIT = '("|\'\'|in(?:ch(?:es)?|s)?\\b|cms?\\b|centimet(?:re|er)s?\\b|mm\\b)';
  var UNTIL_LEN_MULTI = new RegExp(MULTI_SRC + '\\s*' + UNTIL_LEN_UNIT, 'i');
  var UNTIL_LEN_RE = new RegExp('(\\d+(?:[.,]\\d+)?)\\s*' + UNTIL_LEN_UNIT, 'i');
  // "[142 cm]" / "(152 cm)" - the same length again in the other unit, which
  // must not be read as a second, longer piece.
  var UNTIL_LEN_ALT_RE = /[([]\s*\d+(?:[.,]\d+)?\s*(?:cm|mm|in|")/i;

  function detectUntilLength(seg, size) {
    var s = String(seg == null ? '' : seg);
    // a row count beats a measurement, and "measures 10 inches, approx 44 rows"
    // is handled by the caller - this only reads the tape.
    var ml = UNTIL_LEN_MULTI.exec(s);
    var value = null, unit = null;
    if (ml) {
      value = pickSize(flattenMulti(ml), size);
      unit = gaugeUnit(ml[4]);
    } else {
      var one = UNTIL_LEN_RE.exec(s);
      if (!one) return null;
      // the bracketed metric echo of an imperial length is the same length
      if (UNTIL_LEN_ALT_RE.test(s) && UNTIL_LEN_ALT_RE.exec(s).index < one.index) return null;
      value = gaugeNum(one[1]);
      unit = gaugeUnit(one[2]);
    }
    if (!(value > 0) || !unit) return null;
    if (unit === 'mm') { value = value / 10; unit = 'cm'; }
    return { value: value, unit: unit };
  }

  /**
   * Turn "repeat the last 2 rows" into real row numbers once we know where the
   * section had got to. `lastRow` is the section's last row number (null when
   * it has none yet, in which case the repeat has nothing to point at).
   */
  function resolveRepeat(rep, lastRow) {
    var out = { startRow: rep.startRow, endRow: rep.endRow,
                times: rep.times, untilRows: rep.untilRows,
                untilLength: rep.untilLength || null, more: !!rep.more };
    if (rep.lastCount && typeof lastRow === 'number' && lastRow >= rep.lastCount) {
      out.endRow = lastRow;
      out.startRow = lastRow - rep.lastCount + 1;
    }
    return out;
  }

  // --- back-references: a row that only says "work an earlier row again" ---
  //
  // These are the bulk of every garment pattern, and until now the rows the
  // expander read as NOTHING at all (03 #6): a 46-row Premier wrap came out as
  // two real rows and 44 slivers, and all fifteen rounds of the Stylecraft hex
  // socks were empty. `backRefRows` turns the sentence into the row numbers it
  // points at; parse() stores them on the line as `repeatOf` and expand()
  // re-runs THAT row's words against the CURRENT stitch count, so a shaping
  // repeat keeps growing or shrinking instead of freezing.
  //
  // Every form is anchored at the START of the instruction, so a row that does
  // its own work and only then says "rep rows 1-2" keeps its own words:
  //
  //   rep rows 4 and 5 / rows 4 & 5 / rows 4-5 / rows 4 to 5    -> [4, 5]
  //   rep row 2 / rep rnd 3 / repeat round 3                    -> [2] / [3]
  //   rep 2nd row / rep 2nd to 5th rows                         -> [2] / [2..5]
  //   as row 2 / work as row 2 / same as rows 3 and 4           -> [2] / [3, 4]
  //   rep last 2 rows / rep the last two rows / rep last row     -> the N before
  //   continue in pattern as set / work even as established      -> the row before
  //
  // "work as for First Leg" names another PART, which nothing here can line up
  // row for row, so it matches none of these and is left to the generic
  // reading on purpose - a wrong row is worse than an honest generic one.
  var REF_VERB = '(?:rep(?:eat)?(?:ing)?|work(?:ing|ed)?|cont(?:inue|inuing)?)';
  var REF_AS = '(?:(?:same\\s+)?as(?:\\s+for)?)';
  var REF_KW = '(?:rows?|rnds?|rounds?)';
  var REF_ORD = '(?:st|nd|rd|th)';
  // an optional "(RS)"/"(WS)" the marker left behind, then the verb and/or "as"
  var REF_HEAD = '^(?:\\(\\s*(?:ws|rs|wrong\\s+side|right\\s+side)\\s*\\)\\s*[:.,]?\\s*)?' +
    '(?:' + REF_VERB + '\\s+(?:' + REF_AS + '\\s+)?|' + REF_AS + '\\s+)' +
    '(?:the\\s+)?(?:in\\s+)?';

  var REF_RANGE_RE = new RegExp(REF_HEAD + REF_KW + '\\s*(\\d+)\\s*(?:-|to|&|and)\\s*(\\d+)\\b', 'i');
  var REF_ORD_RANGE_RE = new RegExp(REF_HEAD + '(\\d+)' + REF_ORD + '\\s*(?:-|to|&|and)\\s*(\\d+)' +
    REF_ORD + '\\s*' + REF_KW + '\\b', 'i');
  var REF_ONE_RE = new RegExp(REF_HEAD + REF_KW + '\\s*(\\d+)\\b', 'i');
  var REF_ORD_ONE_RE = new RegExp(REF_HEAD + '(\\d+)' + REF_ORD + '\\s+' + REF_KW + '\\b', 'i');
  var REF_LAST_RE = new RegExp('^' + REF_VERB + '\\s+(?:the\\s+)?last\\s+(\\d+|one|two|three|four)?\\s*' +
    REF_KW + '\\b', 'i');
  // "Continue in pattern as set", "work even as established", "as before" - the
  // designer means "whatever you have been doing", which is the row before.
  var REF_SET_RE = new RegExp('^(?:' + REF_VERB + '\\s+)?(?:even\\s+)?(?:in\\s+)?' +
    '(?:(?:the\\s+)?patt(?:ern)?\\s+)?' + REF_AS + '\\s+(?:set|established|before)\\b', 'i');

  // No repeat can point at more rows than this; a bigger range is a misreading.
  var REF_SPAN_MAX = 64;

  function refRange(a, b) {
    var out = [], i;
    if (!(a >= 1) || !(b >= a) || b - a >= REF_SPAN_MAX) return null;
    for (i = a; i <= b; i++) out.push(i);
    return out;
  }

  /**
   * The rows a back-reference points at, as absolute row numbers, or null.
   * @param {string} instr  the row's instruction, row marker already off
   * @param {number} row    the FIRST row the reference is worked on - what
   *   "the last 2 rows" and "as set" are measured back from.
   * @returns {number[]|null}
   */
  function backRefRows(instr, row) {
    var t = String(instr == null ? '' : instr).replace(/^[\s,;:.-]+/, '');
    if (!t) return null;
    var m, rows = null;
    if ((m = REF_RANGE_RE.exec(t)) || (m = REF_ORD_RANGE_RE.exec(t))) {
      rows = refRange(num(m[1]), num(m[2]));
    } else if ((m = REF_ONE_RE.exec(t)) || (m = REF_ORD_ONE_RE.exec(t))) {
      rows = refRange(num(m[1]), num(m[1]));
    } else if ((m = REF_LAST_RE.exec(t))) {
      var n = m[1] ? (WORD_NUM[String(m[1]).toLowerCase()] || num(m[1]) || 1) : 1;
      if (!(row >= 1) || n < 1 || n > REF_SPAN_MAX) return null;
      rows = refRange(row - n, row - 1);
    } else if (REF_SET_RE.test(t)) {
      if (!(row >= 2)) return null;
      rows = [row - 1];
    }
    if (!rows) return null;
    // A reference must point BACKWARDS at a row that really exists; "Row 5:
    // rep row 5" and "rep rows 4-9" written on row 4 are both nonsense.
    for (var i = 0; i < rows.length; i++) {
      if (!(rows[i] >= 1) || (row >= 1 && rows[i] >= row)) return null;
    }
    return rows;
  }

  /**
   * The line that carries `row`, preferring the section the reference was
   * written in. lineFor() prefers section 0 instead, which is right for the
   * app (it asks about one part at a time) and wrong here.
   */
  function refLineAt(lines, section, row) {
    var i, l, end, best = null;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || l.row === null || l.row === undefined || l.row < 1) continue;
      end = (l.rowEnd === null || l.rowEnd === undefined) ? l.row : l.rowEnd;
      if (row < l.row || row > end) continue;
      if (l.rowList && l.rowList.indexOf(row) < 0) continue;
      if (l.section === section) return l;
      if (!best) best = l;
    }
    return best;
  }

  /**
   * How many stitches ONE working of `row` added. A repeat of a row changes the
   * count by the same amount the row itself did - that is what makes a hexagon
   * a hexagon and a shawl a triangle - so this is what the repeated rows are
   * counted with. Reading it off a range line needs the per-row `counts`, or
   * "rep Rnd 3" written on a "Rnds 3-4" line would add the whole range's
   * growth every round. null when the row has no count to go by.
   */
  // profile hook: how much one working of a row changes the count (knitting
  // reads it off the row's own words, so a row printed with a total that
  // also sets stitches aside replays as what it does, not as the drop)
  function refDelta(lines, section, row) {
    return PROFILE.refDelta ? PROFILE.refDelta(lines, section, row, baseRefDelta, E) : baseRefDelta(lines, section, row);
  }

  function baseRefDelta(lines, section, row) {
    var l = refLineAt(lines, section, row);
    if (!l) return null;
    var before = l.prevCount, after = l.count, i;
    if (l.counts && l.row >= 1) {
      i = row - l.row;
      if (i >= 1) before = l.counts[i - 1];
      if (l.counts[i] !== undefined) after = l.counts[i];
    }
    if (after === null || after === undefined || before === null || before === undefined) return null;
    return after - before;
  }

  /**
   * One count per row of a back-referencing range, or null when none of them
   * can be worked out. `printed` is the total the line printed, if any: it
   * belongs to the LAST row of the range ("Row 6-55: Repeat rows 4 & 5 <57
   * sts>" is 57 at row 55, not at row 6), so it overrides that entry only.
   */
  function repeatCounts(lines, section, refs, prevIn, startRow, endRow, printed) {
    var end = (endRow === null || endRow === undefined || endRow < startRow) ? startRow : endRow;
    if (end - startRow >= 1000) end = startRow + 999;
    // One delta per referenced row, looked up once: a 1,000-row range over a
    // 2,000-line document would otherwise rescan the lines a million times.
    var deltas = [], j;
    for (j = 0; j < refs.length; j++) deltas.push(refDelta(lines, section, refs[j]));
    var out = [], prev = prevIn, any = false, i, d, c;
    for (i = startRow; i <= end; i++) {
      d = deltas[(i - startRow) % refs.length];
      c = (d === null || prev === null || prev === undefined) ? null : prev + d;
      if (c !== null) { any = true; prev = c; }
      out.push(c);
    }
    // ...but only when the range really ended here: a range long enough to be
    // capped above has no last row to hang the printed total on.
    if (printed !== null && printed !== undefined && (endRow === null || endRow === undefined || end === endRow || end === startRow)) {
      out[out.length - 1] = printed;
      any = true;
    }
    return any ? out : null;
  }

  /** The count a line publishes for one row of its range. */
  function countAt(line, row) {
    if (!line) return null;
    if (line.counts && line.row >= 1) {
      var c = line.counts[row - line.row];
      if (typeof c === 'number' && isFinite(c)) return c;
    }
    return (line.count === null || line.count === undefined) ? null : line.count;
  }

  // =====================================================================
  // 7b. Placing notes - "where things go"
  //
  // Two sources feed a section's `placement` string:
  //   a. an ASSEMBLY BLOCK - a heading such as "Assembly:" / "Finishing" /
  //      "Eyes deepen:" followed by prose with no row markers. It is not a
  //      part, it must not attach as notes to the part above it, and it never
  //      reaches a section's text. Its paragraphs are handed out to the parts
  //      they talk about (sub-label first, then a part name in the sentence,
  //      else the body/head/main part).
  //   b. IN-SECTION SENTENCES - "Attach safety eyes between R21&R22..." stays
  //      a row note (it is useful while counting) and is copied into its own
  //      part's placement as well.
  // =====================================================================

  // Page scaffolding and end-of-document furniture: never a line, a note or a
  // placing note.
  var PAGE_LINE_RE = /^===\s*page\b/i;
  var END_FURNITURE_RE = /^additional\s+photos?\s*:?\s*$/i;

  // The Yarnspirations / Spinrite page stamp, with or without the running
  // title in front of it: "CAC0129-026985M | July 5, 2019", "BASKETWEAVE
  // CROCHET BLANKET BRC0502-035313M | September 14, 2023", and the "| CROCHET"
  // tail it is sometimes split from. Its "July 5" was read as the stitch total
  // of the row above it (wave E, crochet-caron-cuff-cardigan Shape sleeve
  // 2nd row "= 5").
  // Red Heart / Coats print "PERSIAN TILES AFGHAN | CROCHET" over each page
  // and "For more ideas & inspiration -" / a line of web addresses under it;
  // all three landed in the middle of the Border's first round (wave E).
  var PUBLISHER_STAMP_RE = /(?:^|\s)[A-Z]{2,4}\d{3,5}-\d{5,7}[A-Z]?\s*\|\s*[A-Z][a-z]+\.?\s+\d{1,2},\s*\d{4}\s*$|(?:^|\s)\|\s*(?:crochet|knit)\s*(?:\d+\s+of\s+\d+)?\s*$|^for\s+more\s+ideas\b.{0,30}$|^(?:www\.[a-z0-9-]+(?:\.[a-z]{2,})+\/?\s*)+$/i;

  function isFurniture(t) {
    return !!t && (PAGE_LINE_RE.test(t) || END_FURNITURE_RE.test(t) || PUBLISHER_STAMP_RE.test(t));
  }

  // --- running heads and back matter (03 #10) --------------------------
  // (a) A designer's title block ("WHEAT STITCH CROCHET CARDIGAN" / "by
  // Briana K Designs") is printed on every page at whatever y-position they
  // chose, so the geometric margin pass in PdfText does not always catch it
  // and the pattern sheet ends up showing it as a heading in the middle of
  // somebody's rounds. A line is page furniture when it is the document's
  // own title (it appears on the cover, before the first row) or a byline,
  // AND it turns up on two or more pages. Both halves are needed: a real
  // part name reprinted over its second column must survive.
  var BYLINE_RE = /^by\s+[A-Z]/;

  function titleFurniture(raws) {
    var pages = {}, cover = {}, out = {};
    var page = 0, seenRow = false, prevKey = null, i, t, key;
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (PAGE_LINE_RE.test(t)) { page++; continue; }
      if (!t) continue;
      if (!seenRow && detectMarker(t)) seenRow = true;
      // (a heading a profile knows is a piece is never a title - see
      // findRunningHeads)
      if (PROFILE.notRunningHead && PROFILE.notRunningHead(t, E)) { prevKey = null; continue; }
      var byline = t.length <= 60 && BYLINE_RE.test(t);
      // "<Pattern name>" / "by <Designer>" is a title block wherever it is
      // printed - no part is ever called "by someone" - so the pair goes
      // whether or not the geometry pass saw it repeat.
      if (byline) {
        out[headKey(t)] = true;
        if (prevKey) out[prevKey] = true;
      }
      var shaped = t.length <= 60 && !/[.!?,;:]/.test(t) &&
        (t.split(/\s+/).length >= 3 || t.length >= 18) &&
        !detectMarker(t) && !detectSetup(t) && !detectNextRow(t);
      prevKey = shaped ? headKey(t) : null;
      if (!shaped && !byline) continue;
      key = headKey(t);
      if (!seenRow || byline) cover[key] = true;
      if (!pages[key]) pages[key] = {};
      pages[key][page] = true;
    }
    Object.keys(pages).forEach(function (k) {
      if (cover[k] && Object.keys(pages[k]).length >= 2) out[k] = true;
    });
    return out;
  }

  // (b) Back matter: the designer's other patterns, the shop links and the
  // legal boilerplate. Cut from the first advert-shaped line to the end of
  // the document - but only once no row marker follows it, so a "click here"
  // in the middle of a pattern never truncates the pattern.
  var ADVERT_RE = /click\s+here|for\s+more\s+information|\bGPSR\b|^https?:|@[\w.-]+\.(?:com|co\.uk|net|org)\b/i;

  // A heading that opens a block of assembly prose. The line has to be nothing
  // but one of these words (a trailing colon is fine), so the "Finishing" that
  // bleeds off the next column into "Ear Finishing" still names the Ear, and
  // the prose line "sewing." is not mistaken for a heading.
  var ASSEMBLY_HEAD_RE = new RegExp('^(?:final\\s+)?(?:' + [
    'assembly', 'assembling', 'assemble',
    'finishing(?:\\s+(?:up|touches))?', 'finish',
    'making\\s+up', 'putting\\s+(?:it\\s+)?(?:all\\s+)?together',
    'sewing\\s+up', 'construction',
    'face(?:\\s+details?)?', 'embroidery', 'embroidering',
    'details?', 'eyes?\\s+deepen(?:ing)?'
  ].join('|') + ')$', 'i');

  function isAssemblyHead(t) {
    if (!t || t.length > 40) return false;
    if (/[.!?]$/.test(t)) return false;
    return ASSEMBLY_HEAD_RE.test(t.replace(/\s*:\s*$/, '').trim());
  }

  // "Muzzle -", "Horns -", "Muzzle:" - the label of one paragraph of assembly.
  var SUB_LABEL_RE = /^([A-Za-z][A-Za-z'&\/ -]{0,28}?)\s*[-:]\s*$/;

  // Verbs that put one piece on another. Gerunds are deliberately absent:
  // "leave a long tail for sewing" is not a placing note.
  var PLACE_VERBS = {
    sew: 1, sews: 1, attach: 1, attaches: 1, insert: 1, inserts: 1,
    place: 1, places: 1, position: 1, positions: 1, pin: 1, pins: 1,
    glue: 1, glues: 1, embroider: 1, embroiders: 1, mount: 1, mounts: 1
  };
  // The verb has to be one of the first few words, so the sentence reads as an
  // instruction ("Sew the nose in the center") and not as an aside that
  // happens to mention it ("FO and leave a long tail to sew to head").
  var PLACE_LEAD = 4;
  var STITCH_VERB_NEXT_RE = /^(?:the|it|them|on|onto|in|into|around|to)$/i;

  // Where it goes: a preposition, a landmark or a round/row/stitch reference.
  var PLACE_CUE_RE = /\b(?:between|onto|on|to|at|around|below|above|under|over|apart|centered|centred|center|centre|middle|underside|top|bottom|front|back|side|sides|next|rnds?|rounds?|rows?|sts?|stitches?)\b|\bR\s?\d/i;
  // ...or the thing being placed.
  var PLACE_NOUN_RE = PROFILE.placeNounRe;

  // "Note: ... placement ..." is a placing note however it is phrased.
  var NOTE_PLACE_RE = /^note\b[\s\S]*\bplacement\b/i;
  // A promise about a later step, not an instruction about this one.
  var FUTURE_RE = /^(?:(?:now|then|next|finally|first|also|and|so)\b[\s,]*)*(?:we|you|i|they)\s*(?:'ll|will|are\s+going\s+to|shall)\b/i;

  var SENTENCE_STOP_RE = /[.!?]["')\]]?$/;
  // Tokens whose full stop does not end a sentence. A bare number is the big
  // one: "2. 12sc, attach tail..." is one row, not a row marker plus a
  // sentence that reads like a placing note.
  var ABBREV_TOKEN_RE = /^(?:\d+(?:-\d+)?|[A-Za-z]|no|fig|approx|etc|vs|ca|rnd|rnds|st|sts)\.$/i;

  function placeWords(s) {
    return String(s).replace(/[^A-Za-z0-9'&()\[\]\/,.;:+-]+/g, ' ').trim().split(/\s+/);
  }

  function bareWord(w) { return String(w == null ? '' : w).toLowerCase().replace(/[^a-z]/g, ''); }

  /** A placing verb inside the first PLACE_LEAD words. */
  function placeVerbEarly(sentence) {
    var w = placeWords(sentence), n = Math.min(w.length, PLACE_LEAD), i, b;
    for (i = 0; i < n; i++) {
      b = bareWord(w[i]);
      if (PLACE_VERBS[b] === 1) return true;
      // "stitch" is a noun nine times out of ten; only "stitch it onto..."
      // style forms count.
      if (b === 'stitch' && STITCH_VERB_NEXT_RE.test(bareWord(w[i + 1]))) return true;
    }
    return false;
  }

  /** A placing verb anywhere - the looser test used inside assembly blocks. */
  function hasPlaceVerb(text) {
    var w = placeWords(text), i;
    for (i = 0; i < w.length; i++) if (PLACE_VERBS[bareWord(w[i])] === 1) return true;
    return false;
  }

  function splitSentences(s) {
    var toks = String(s).trim().split(/\s+/);
    var out = [], buf = [], i;
    for (i = 0; i < toks.length; i++) {
      if (!toks[i]) continue;
      buf.push(toks[i]);
      if (SENTENCE_STOP_RE.test(toks[i]) && !ABBREV_TOKEN_RE.test(toks[i])) {
        out.push(buf.join(' '));
        buf = [];
      }
    }
    if (buf.length) out.push(buf.join(' '));
    return out;
  }

  /** Does this sentence say where something goes? */
  function isPlacementSentence(s) {
    var t = String(s).replace(/\s+/g, ' ').trim();
    if (t.length < 12) return false;
    if (isFurniture(t)) return false;
    if (detectMarker(t) || detectSetup(t) || detectNextRow(t)) return false;
    if (NOTE_PLACE_RE.test(t)) return true;
    if (FUTURE_RE.test(t)) return false;
    if (!placeVerbEarly(t)) return false;
    return PLACE_CUE_RE.test(t) || PLACE_NOUN_RE.test(t);
  }

  /** A line that has come to a stop, so the next one starts a new thought. */
  function terminated(t) {
    return /[.!?:][)"'\]]?$/.test(String(t).replace(/\s+$/, ''));
  }

  /**
   * Blocks of assembly prose, and the page furniture, found up front so the
   * main loop can skip both.
   * @returns {{furniture:boolean[], assembly:boolean[], blocks:Array}}
   */
  function findSpecial(raws, size, heads, groups) {
    var furniture = [], assembly = [], blocks = [];
    var i, j, k, t, u, cls, prose;
    var titles = titleFurniture(raws);
    var gAt = (groups && groups.at) || {};
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      // wave G: a group heading is page scaffolding to every part - it never
      // becomes a line, a header or a note - and the loop reads it off `gAt`
      furniture[i] = isFurniture(t) || (!!t && !!titles[headKey(t)]) || gAt[i] !== undefined;
    }

    // Back matter (03 #10b): from the first advert line that has no row
    // marker after it, to the end of the document.
    var lastRowAt = -1;
    for (i = raws.length - 1; i >= 0; i--) {
      t = trimLine(raws[i]);
      if (t && (detectMarker(t) || detectSetup(t) || detectNextRow(t))) { lastRowAt = i; break; }
    }
    for (i = lastRowAt + 1; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (!t || !ADVERT_RE.test(t)) continue;
      // A designer's tutorial link ("I've uploaded a video on my YouTube
      // channel https://youtu.be/...") sits in the MIDDLE of the finishing
      // pages, so an advert line alone cannot mean "the pattern is over". Real
      // back matter never has a Finishing / Assembly heading after it.
      var headAfter = false;
      for (k = i + 1; k < raws.length; k++) {
        if (isAssemblyHead(trimLine(raws[k]))) { headAfter = true; break; }
      }
      if (headAfter) continue;
      for (j = i; j < raws.length; j++) furniture[j] = true;
      break;
    }

    for (i = 0; i < raws.length; i++) {
      if (furniture[i]) continue;
      t = trimLine(raws[i]);
      var feature = !isAssemblyHead(t) && FEATURE_HEAD_RE.test(t);
      if (!feature && !isAssemblyHead(t)) continue;
      prose = 0;
      for (j = i + 1; j < raws.length; j++) {
        u = trimLine(raws[j]);
        if (furniture[j]) {
          if (gAt[j] !== undefined) break;       // the next size starts (wave G)
          if (END_FURNITURE_RE.test(u)) break;   // the photo appendix ends it
          continue;                              // a page break does not
        }
        if (!u) continue;
        // "Muzzle -" / "Ears:" inside a block is a sub-label, and reads as a
        // header on its own. It is only a real part when its rounds start
        // right below it.
        if (SUB_LABEL_RE.test(u)) {
          var below = nextLine(raws, j);
          if (detectMarker(below) || detectSetup(below) || detectNextRow(below)) break;
          continue;
        }
        cls = classify(u, size, heads, nextLine(raws, j));
        // (the rest of a size list the line above left open is prose, not a row)
        if (cls.marker && cls.marker.bare && /^\d+(?:\s*[-,]\s*\d+)*\s*\)/.test(u) &&
            /\(\s*\d[\d\s,-]*[-,]\s*$/.test(trimLine(raws[j - 1] || ''))) cls = { note: true };
        if (cls.marker || cls.repeat || cls.nextRow || cls.setup || cls.nameRow || cls.header) break;
        if (FRONT_MATTER_RE.test(u)) break;
        prose++;
      }
      // A heading with rows straight under it is a part called "Finish", not
      // an assembly block.
      if (!prose) continue;
      // An "EYES" heading over prose is the eye placement for the piece above
      // it ("I try to place the eyes in the 2nd round, 4 stitches apart"), not
      // a part and not more of that piece's rounds - but only when it really
      // says where: a placing sentence that names a round, a row or a number
      // of stitches (wave G, the bee).
      if (feature) {
        var said = [];
        for (k = i + 1; k < j; k++) if (!furniture[k] && trimLine(raws[k])) said.push(trimLine(raws[k]));
        var where = splitSentences(said.join(' ')).some(function (s) {
          return isPlacementSentence(s) && FEATURE_WHERE_RE.test(s);
        });
        if (!where) continue;
      }
      assembly[i] = true;
      for (k = i + 1; k < j; k++) if (!furniture[k]) assembly[k] = true;
      var blk = { head: i, from: i + 1, to: j };
      if (feature) {
        blk.feature = true;
        blk.label = titleCase(t.replace(/\s*:\s*$/, '').toLowerCase());
      }
      blocks.push(blk);
      i = j - 1;
    }
    return { furniture: furniture, assembly: assembly, blocks: blocks };
  }

  var ROWS_SWITCH_RE = /\binstead\s+of\s+(?:crocheting|working)\s+in\s+(?:the\s+)?(?:round|rounds|rnds?)\b|\b(?:crochet(?:ing)?|work(?:ing)?)\s+in\s+['"]?rows\b/i;

  // wave G: a placed feature's own heading ("EYES", "Safety eyes:", "Nose")
  var FEATURE_HEAD_RE = /^(?:safety\s+)?(?:eyes?|eye\s+placement|nose|mouth|cheeks?)\s*:?$/i;
  var FEATURE_WHERE_RE = /\b(?:rnds?|rounds?|rows?|sts?|stitches?)\b|\bR\s?\d/i;

  // Inside a finishing block, a NUMBERED step is needlework ("2. Then you
  // insert the needle again below the eye...") and a link is an advert. Neither
  // says where a piece goes, so neither belongs in a part's placing notes.
  var STEP_LEAD_RE = /^\d+\s*[.)]\s/;
  var LINK_RE = /https?:\/\/|\bwww\.[\w-]+\.[a-z]{2,}/i;

  /** Paragraphs of one assembly block, each with the sub-label above it. */
  function assemblyItems(lines, blk, heads) {
    var out = [], cur = null, label = '', i, l, t, m;
    for (i = blk.from; i < blk.to && i < lines.length; i++) {
      l = lines[i];
      if (!l || l.furniture) continue;
      t = trimLine(l.text);
      if (!t) { cur = null; continue; }
      if (isPhotoLabel(t)) { cur = null; continue; }
      if (STEP_LEAD_RE.test(t) || LINK_RE.test(t)) { cur = null; continue; }
      if (heads && heads[headKey(t)]) { cur = null; continue; }
      m = SUB_LABEL_RE.exec(t);
      if (m) { label = m[1].trim(); cur = null; continue; }
      if (cur && !terminated(cur.text)) { cur.text += ' ' + t; continue; }
      cur = { label: label, text: t };
      out.push(cur);
    }
    return out;
  }

  /** One item per thought inside a part: wrapped note lines are rejoined. */
  function sectionItems(ls) {
    var out = [], cur = null, i, l, t, isNote;
    for (i = 0; i < ls.length; i++) {
      l = ls[i];
      t = trimLine(l.text);
      if (!t) { cur = null; continue; }
      isNote = l.kind === 'note';
      if (cur && cur.note && isNote && l.index === cur.last + 1 && !terminated(cur.text)) {
        cur.text += ' ' + t;
        cur.last = l.index;
        continue;
      }
      cur = { text: t, note: isNote, last: l.index };
      out.push(cur);
    }
    return out;
  }

  // "Body/Head" answers to "body" and to "head"; "Ears" answers to "ear".
  function nameKeys(name) {
    var out = [];
    String(name || '').split(/\s*[\/&,]\s*|\s+and\s+/i).forEach(function (piece) {
      var p = piece.trim().toLowerCase().replace(/[^a-z' ]/g, '').trim();
      if (p.length < 3) return;
      out.push(p);
      if (/(?:ch|sh|s|x|z)$/.test(p)) out.push(p + 'es'); else out.push(p + 's');
      if (/ies$/.test(p)) out.push(p.replace(/ies$/, 'y'));
      if (/es$/.test(p)) out.push(p.replace(/es$/, ''));
      if (/s$/.test(p)) out.push(p.replace(/s$/, ''));
    });
    return out;
  }

  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /** The body/head/main piece an unaddressed assembly line belongs to. */
  function mainSectionIndex(secs) {
    for (var i = 0; i < secs.length; i++) {
      if (/\b(?:body|head|main)\b/i.test(secs[i].name || '')) return i;
    }
    return 0;
  }

  /**
   * The section a line of assembly talks about: the part name that comes
   * first in the text wins, and when a pattern has that part more than once
   * (three sizes of the same bee) the nearest one above the block does.
   */
  function matchPart(text, keyMap, keys, atLine, secs) {
    var bestAt = -1, bestKey = null, i, m;
    for (i = 0; i < keys.length; i++) {
      m = new RegExp('\\b' + escapeRe(keys[i]) + '\\b', 'i').exec(text);
      if (!m) continue;
      if (bestAt < 0 || m.index < bestAt || (m.index === bestAt && keys[i].length > bestKey.length)) {
        bestAt = m.index;
        bestKey = keys[i];
      }
    }
    if (bestKey === null) return -1;
    var cands = keyMap[bestKey], pick = -1;
    for (i = 0; i < cands.length; i++) {
      if (secs[cands[i]].startLine <= atLine) pick = cands[i];
    }
    return pick >= 0 ? pick : cands[0];
  }

  /**
   * Fill in each section's `placement`. `secs` are the real sections, each
   * carrying `startLine` and the `lines` that belong to it.
   */
  var FACE_DETAIL_RE = /\b(?:mouth|nose|eyes?|eyebrows?|eyelids?|cheeks?|face|smile|whiskers?|freckles?)\b/i;

  function distributePlacement(secs, lines, meta) {
    var buckets = secs.map(function () { return []; });
    var seen = secs.map(function () { return {}; });
    var keyMap = {}, keys = [];
    secs.forEach(function (s, ix) {
      nameKeys(s.name).forEach(function (k) {
        if (!keyMap[k]) { keyMap[k] = []; keys.push(k); }
        if (keyMap[k].indexOf(ix) < 0) keyMap[k].push(ix);
      });
    });
    var mainIx = mainSectionIndex(secs);

    function add(ix, text) {
      if (ix < 0 || ix >= buckets.length) return;
      var t = String(text).replace(/\s+/g, ' ').trim();
      if (!t) return;
      var key = t.toLowerCase();
      if (seen[ix][key]) return;
      seen[ix][key] = true;
      buckets[ix].push(t);
    }

    // A placing sentence that names the part it goes ON - "Sew ears on rnds
    // 5-10 of head", "Sew arms to body on rnd 19" - is also that part's note:
    // the host is where the maker counts the rounds, and its sheet is where
    // "Where things go" is read. The same for a face detail when there is a
    // Head to put it on ("With black yarn, embroider mouth."; "Sew eyes 6 sts
    // apart on rnds 10-14"). Wave E, reported from the app-shell walk-through
    // of the panda: all three sat on Ear / Eye / Body and the Head had none.
    var headIx = -1;
    secs.forEach(function (s, ix) { if (headIx < 0 && /\bhead\b/i.test(s.name || '')) headIx = ix; });

    function hostOf(text, mover) {
      var t = String(text), best = -1, bestAt = -1;
      for (var k = 0; k < keys.length; k++) {
        var re = new RegExp('\\b(?:of|on|onto|to|into)\\s+(?:the\\s+|his\\s+|her\\s+|its\\s+|your\\s+)?' +
          '(?:(?:top|side|sides|front|back|bottom|middle|underside|centre|center)\\s+of\\s+(?:the\\s+)?)?' +
          escapeRe(keys[k]) + '\\b', 'i');
        var m = re.exec(t);
        if (!m) continue;
        var cands = keyMap[keys[k]];
        var pick = cands.length === 1 ? cands[0] : (cands.indexOf(mainIx) >= 0 ? mainIx : cands[0]);
        if (pick !== mover && (bestAt < 0 || m.index < bestAt)) { best = pick; bestAt = m.index; }
      }
      // ("embroider a cross on black eye" is worked on the Eye itself)
      var onMover = mover >= 0 && nameKeys(secs[mover].name).length &&
        new RegExp('\\b(?:on|onto|of|to|into)\\s+(?:[a-z]+\\s+){0,2}(?:' +
          nameKeys(secs[mover].name).map(escapeRe).join('|') + ')\\b', 'i').test(t);
      if (best < 0 && !onMover && headIx >= 0 && headIx !== mover && FACE_DETAIL_RE.test(t) &&
          !new RegExp('\\b(?:of|on|onto|to)\\s+(?:the\\s+)?(?:' + keys.map(escapeRe).join('|') + ')\\b', 'i').test(t)) {
        best = headIx;
      }
      return best;
    }

    function addWithHost(ix, text, sent) {
      add(ix, text);
      var host = hostOf(sent || text, ix);
      if (host >= 0) add(host, text);
    }

    // (a) sentences inside a part
    secs.forEach(function (s, ix) {
      sectionItems(s.lines).forEach(function (item) {
        splitSentences(item.text).forEach(function (sent) {
          if (isPlacementSentence(sent)) addWithHost(ix, sent);
        });
      });
    });

    // (b) assembly blocks, handed out by name
    var blocks = (meta && meta.assemblyBlocks) || [];
    var heads = (meta && meta.heads) || null;
    blocks.forEach(function (blk) {
      // wave G: an "EYES" paragraph is about the piece it is printed under -
      // every line of it, the placing sentence and the advice around it
      if (blk.feature) {
        var above = -1;
        secs.forEach(function (s, ix) { if (s.startLine < blk.head) above = ix; });
        if (above < 0) above = mainIx;
        assemblyItems(lines, blk, heads).forEach(function (item) {
          add(above, (blk.label ? blk.label + ': ' : '') + item.text);
        });
        return;
      }
      assemblyItems(lines, blk, heads).forEach(function (item) {
        if (!hasPlaceVerb(item.text)) return;    // "Your fish is ready!" is not
        var ix = item.label ? matchPart(item.label, keyMap, keys, blk.head, secs) : -1;
        if (ix < 0) ix = matchPart(item.text, keyMap, keys, blk.head, secs);
        var txt = item.label ? item.label + ': ' + item.text : item.text;
        if (ix < 0) {
          // unaddressed: the host it names (or the Head a face detail goes
          // on) rather than whichever piece happens to be the main one
          var host0 = hostOf(item.text, -1);
          add(host0 >= 0 ? host0 : mainIx, txt);
          return;
        }
        addWithHost(ix, txt, item.text);
      });
    });

    secs.forEach(function (s, ix) { s.placement = buckets[ix].join('\n'); });
  }

  // =====================================================================
  // 8. parse() and friends
  // =====================================================================

  // Does a row line actually carry crochet instructions?
  // UK publishers glue the count to the stitch ("3ch, 2tr in ring"), and a
  // \b in front of "ch" never matches there - a digit and a letter are both
  // word characters. A whole Stylecraft round used to count as carrying no
  // instructions at all, which cost its part its name.
  var INSTR_ROW_RE = new RegExp(
    '(?:^|[^a-z])(?:' + STITCH_ALT + '|ch(?:ain)?|mr|magic|turn|join|work)(?![a-z])', 'i');

  function makeLine(i, raw) {
    return {
      index: i, text: raw, kind: 'note',
      row: null, rowEnd: null, section: 0,
      stitches: null, sizes: null, computed: null,
      count: null, countSource: null, notes: [],
      // --- back-references (03 #6) ---------------------------------------
      // prevCount: the count this row started from, so a later "rep row N" can
      //   see what row N added.
      // repeatOf: the rows this one re-works, in order; row R of the range
      //   re-works repeatOf[(R - repeatFrom) % repeatOf.length].
      // repeatFrom/repeatTo: which rows the reference covers. On a numbered row
      //   they are row/rowEnd; on a bare "Rep Row 2 until it measures 59\""
      //   sentence they are filled in after the parse loop, from the section's
      //   last written row and the repeat's own row target (null = open-ended).
      // counts: one count per row of the range, where they can be worked out.
      // repeatTimes/repeatUntil: what such a sentence said about how long to
      //   keep going ("20 times more", "until there are 25 Rows"), kept only
      //   until repeatTo can be worked out from them.
      prevCount: null, repeatOf: null, repeatFrom: null, repeatTo: null,
      repeatTimes: null, repeatUntil: null, counts: null
    };
  }

  // A two-column PDF can wrap a row onto the next line, leaving its stitch
  // count stranded there ("...turn." / "| 18 sts ..."). If the line right
  // after a row is plain continuation text carrying a count, use it.
  function continuationCount(raws, i) {
    if (i + 1 >= raws.length) return null;
    var t = trimLine(raws[i + 1]);
    if (!t) return null;
    if (isFurniture(t)) return null;
    if (detectMarker(t) || detectRepeat(t, 0) || detectNextRow(t) || detectSetup(t) || nameRowInfo(t)) return null;
    var h = headerInfo(t);
    if (h && h !== 'note') return null;
    var ex = findExplicit(t);
    // A line that is nothing but the total belongs to the row and goes into
    // it; a count at the end of a line of prose leaves the prose where it is.
    if (ex && (COUNT_ONLY_RE.test(t) || TOTAL_LINE_RE.test(t))) ex.line = i + 1;
    return ex;
  }

  /**
   * The row number of the first row marker within the next few printed lines,
   * or null. Used to tell "Name: <foundation chain>" from "Name: <row 1>": the
   * foundation is followed by Row/Rnd 1, and the sentence that carries it often
   * wraps, so nextLine() alone looks at the wrong line.
   */
  var MARKER_LOOKAHEAD = 4;

  function firstMarkerRowAhead(raws, i) {
    for (var j = i + 1, seen = 0; j < raws.length && seen < MARKER_LOOKAHEAD; j++) {
      var t = trimLine(raws[j]);
      if (!t || isFurniture(t)) continue;
      seen++;
      var mk = detectMarker(t);
      if (mk) return mk.row;
      if (headerInfo(t) && headerInfo(t) !== 'note') return null;
    }
    return null;
  }

  /** The next line with anything on it, for the lookaheads below. */
  function nextLine(raws, i) {
    for (var j = i + 1; j < raws.length; j++) {
      var t = trimLine(raws[j]);
      if (t) return t;
    }
    return '';
  }

  // A very long instruction can wrap over a dozen printed lines, with the
  // stitch count stranded on the last of them ("...continue normally: 9 sc
  // (40)"). The three-line merge above only follows lines that clearly read as
  // instructions, which a wrapped paragraph of prose does not, so as a last
  // resort look ahead for the stranded count. Deliberately narrow: the row
  // must be left hanging (no sentence-ending full stop), nothing in between
  // may be a row, header, repeat or page break, and the line that carries the
  // count must end with it and read like crochet rather than like a remark.
  var STRANDED_LIMIT = 16;
  var SENTENCE_END_RE = /[.!?]["')\]]?\s*$/;
  var PAGE_MARK_RE = /^===\s*page\b/i;
  // A whole line that is only a stitch total.
  var COUNT_ONLY_RE = /^[-=]?\s*(?:[(\[<]\s*\d+[^)\]>]{0,20}[)\]>]|\d+\s*(?:sts?|stitches?))\s*[.,;!]*$/i;

  // A line that is nothing but a (multi-size) total with its unit, the way
  // Yarnspirations prints a foundation row's result under a paragraph that
  // has already ended with "Turn.": "17 (19-21-23-27-31) shells."
  var TOTAL_LINE_RE = /^[-=]?\s*\d+\s*(?:\([\d\s,.\/½-]+\)|\[[\d\s:]+\])?\s*(?:[a-z]+-)?(?:sts?|stitches?|shells?|groups?|clusters?|sc|hdc|dc|htr|tr|dtr|ch-?\s*sps?|sps?|spaces?|meshes|blocks?)\s*[.,;!]*$/i;
  // After a finished sentence only such a total-only line is taken, and not
  // from further away than this.
  var STRANDED_ENDED_LIMIT = 12;
  // ...or the same total at the end of the paragraph's last line, straight
  // after the sentence that closes the row.
  var TURN_TOTAL_RE = /(?:\bturn|\bfirst\s+(?:sc|hdc|dc|st|tr))\.\s+(\d+\s*(?:\([\d\s,.\/½-]+\))?\s*(?:[a-z]+-)?(?:sts?|stitches?|shells?|groups?|clusters?|sc|hdc|dc|htr|tr|dtr|ch-?\s*sps?|sps?|spaces?)\s*[.,;!]*)$/i;

  // five pick-up segments can stand between a Row 1 and its total (the Lion
  // Brand Ninth Block runs to seven printed lines)
  var TOTAL_OF_LOOKAHEAD = 8;
  var TOTAL_OF_RE = /\b(?:(?:for\s+)?a\s+total\s+of|you\s+(?:will|should)\s+(?:now\s+)?have)\s+(\d+)\s*(?:\(\s*(\d+(?:\s*[,-]\s*\d+)+)\s*\))?(?!\s*[,-]\s*\d)/i;

  /**
   * A "(for a total of N (...) sc)" / "- you will have 28 (30, 32) sts in last
   * row" in the row's own words or within the next few lines of it.
   */
  function totalOfAhead(raws, i, size, heads, rowText) {
    var joined = String(rowText || ''), last = i;
    var own = TOTAL_OF_RE.exec(joined);
    if (own && own[2]) return totalOf(own, i);
    for (var j = i + 1, seen = 0; j < raws.length && seen < TOTAL_OF_LOOKAHEAD; j++) {
      var t = trimLine(raws[j]);
      if (!t) continue;
      if (PAGE_MARK_RE.test(t) || isFurniture(t)) break;
      var cls = classify(t, size, heads, nextLine(raws, j));
      // "42) sc along top edge..." is the tail of a wrapped size list
      if (cls.marker && cls.marker.bare && bareIsStray(raws, j, cls.marker, null)) cls = { note: true };
      if (cls.marker || cls.repeat || cls.nextRow || cls.setup || cls.nameRow || cls.header) break;
      seen++;
      joined += ' ' + t;
      last = j;
      var m = TOTAL_OF_RE.exec(joined);
      if (m && (m[2] || !/[(,-]\s*$/.test(joined))) {
        // take the rest of the sentence along with it
        if (!SENTENCE_END_RE.test(t) && j + 1 < raws.length && /^[a-z)]/.test(trimLine(raws[j + 1])) &&
            trimLine(raws[j + 1]).length < 12) last = j + 1;
        return totalOf(m, last);
      }
      if (SENTENCE_END_RE.test(t)) break;
    }
    if (own) return totalOf(own, i);
    return null;
  }

  function totalOf(m, line) {
    var sz = [num(m[1])];
    if (m[2]) m[2].split(/\s*[,-]\s*/).forEach(function (x) { if (num(x) !== null) sz.push(num(x)); });
    return { sizes: sz, line: line };
  }

  function strandedCount(raws, i, rowText, size, heads) {
    var ended = SENTENCE_END_RE.test(rowText);
    var found = null;
    var limit = ended ? STRANDED_ENDED_LIMIT : STRANDED_LIMIT;
    for (var j = i + 1, seen = 0; j < raws.length && seen < limit; j++) {
      var t = trimLine(raws[j]);
      if (!t) continue;
      if (PAGE_MARK_RE.test(t)) break;
      if (isFurniture(t)) continue;
      seen++;
      var cls = classify(t, size, heads, nextLine(raws, j));
      if (cls.marker || cls.repeat || cls.nextRow || cls.setup ||
          cls.nameRow || cls.header) break;
      // A line that is NOTHING but the total ("[145 sts]", "(40)", "<57 sts>")
      // is the stranded count itself. It does not read like crochet - there is
      // no stitch word on it at all - so INSTR_ROW_RE below would skip it, and
      // the same King Cole blanket typeset one column narrower loses every
      // count it has (the UK file prints "turn. [145 sts]" on one line, the US
      // file wraps the bracket onto its own).
      if (COUNT_ONLY_RE.test(t) || TOTAL_LINE_RE.test(t)) {
        var only = findExplicit(t);
        if (only) { found = only; found.line = j; }
        if (ended) break;
        continue;
      }
      if (ended) {
        // "...1 dc in last ch. Turn. 5 (5-5-6-" / "6-7) shells." - the total
        // follows the closing "Turn." (or "Join ... to first sc.") and its
        // size list wraps onto the next line.
        var tail = t, upto = j;
        var nx = j + 1 < raws.length ? trimLine(raws[j + 1]) : '';
        if (unclosedBracket(t) && /\d\s*-\s*$/.test(t) && /^\d[\d.\/½\s-]*\)/.test(nx)) {
          tail = t + nx; upto = j + 1;
        }
        var tm = TURN_TOTAL_RE.exec(tail);
        if (tm) {
          var tt = findExplicit(tm[1]);
          if (tt) { found = tt; found.line = upto; break; }
        }
        continue;
      }
      if (!INSTR_ROW_RE.test(t)) continue;
      var ex = findExplicit(t);
      // Only a DECLARED total counts when it is picked up off a later line:
      // one in brackets, angle brackets or after a dash or an equals sign. A
      // bare "...in next 3 sts (the first 3 sts" is the middle of the
      // instruction, and reading 3 off it is how the same blanket typeset two
      // columns wide and three columns wide disagreed on 30 of its 127 rows.
      if (ex && ex.end >= t.length &&
          (/^[-=(\[<]/.test(t.slice(ex.start).replace(/^\s+/, '')) ||
           /[.;:|]\s*$/.test(t.slice(0, ex.start)))) {
        found = ex;
        found.line = j;
      }
    }
    return found;
  }

  // A physical line can carry two columns of rows:
  // "2. (Hdc 1, Hdc Inc) x 3 (9) 1. 5 Sc in Magic Ring (5)"
  var COLUMN_SPLIT_RE = /\)\s+(?=\d+(?:\s*-\s*\d+)?\s*[.:]\s)/;

  // The rest of 03 #4, the half that needs context detectMarker does not
  // have. A bare number is not a row when the printed line above it left a
  // multi-size bracket hanging open ("...the remaining 96 (108," then
  // "116) sts unworked"), and it is not a row when it lands absurdly far
  // past the rounds this section has counted so far.
  // Yarnspirations separates the sizes with HYPHENS - "until armhole measures
  // 3 (3-5-5-" / "6-6)" [7.5 ..." - and breaks the line right after one, so a
  // bracket left open on a trailing "5-" is the same hanging list as "(108,"
  // (wave E: crochet-bernat-lace-cardigan grew phantom rows 6, 16, 28, 38 and
  // 44 out of its wrapped size lists, and lost its SLEEVES part to "6-7)").
  var OPEN_LIST_END_RE = /(?:[(,]|\d\s*-)\s*$/;

  // The LAST bracket on the line is left open: "11-11-11)" [25.5 (25.5-28-28-"
  // closes one size list and opens the next, which a plain count of brackets
  // calls balanced.
  function unclosedBracket(s) {
    return s.lastIndexOf('(') > s.lastIndexOf(')');
  }

  var ROW_JUMP_LIMIT = 40;

  // A printed line that stops on a preposition is a sentence still going.
  var WRAPPED_REF_RE = /\b(?:of|at|on|in|into|to|from|after|before|until|through|than|as)\s*$/i;

  /** The nearest printed line above `i` with anything on it ('' if none). */
  function prevText(raws, i) {
    for (var j = i - 1; j >= 0; j--) {
      var p = trimLine(raws[j]);
      if (p) return p;
    }
    return '';
  }

  function bareIsStray(raws, i, mk, cur) {
    if (!mk || !mk.bare) return false;
    if (cur && cur.hasRow && cur.lastRow !== null && mk.row > cur.lastRow + ROW_JUMP_LIMIT) return true;
    for (var j = i - 1; j >= 0; j--) {
      var p = trimLine(raws[j]);
      if (!p) continue;
      if (unclosedBracket(p) && OPEN_LIST_END_RE.test(p)) return true;
      // "...(Ch" / "1. Miss next ch. 1 dc in next ch) 4 times." - the line
      // broke between a chain and its length (wave E, AllFree Soft Bobble
      // Afghan: a phantom "row 1" split the blanket in two)
      return /\b(?:ch|chain|sk|skip|miss)\s*$/i.test(p) && !SENTENCE_END_RE.test(p);
    }
    return false;
  }

  // --- line repairs before anything is classified ----------------------

  // "Right Front: Shape V-neck and armhole: 1st row: (RS). Ch 4." - the whole
  // Yarnspirations house style prints the part name, the shaping label and the
  // first row on ONE printed line, so without splitting it the part has no
  // header and the row is buried behind 40 characters of label.
  var LABEL_ROW_RE = new RegExp(
    '^((?:[A-Za-z][A-Za-z0-9 \'&/-]{1,34}:\\s*){1,2})' +
    '(?=(?:\\d+\\s*(?:st|nd|rd|th)\\s*(?:rows?|rnds?|rounds?)|' +
    'next\\s+(?:\\d+\\s*)?(?:rows?|rnds?|rounds?)|' +
    'rows?\\s*\\d|rnds?\\s*\\d|rounds?\\s*\\d|foundation\\s+(?:row|rnd))\\b)', 'i');

  var ROW_AHEAD_SRC = '(?=(?:\\d+\\s*(?:st|nd|rd|th)\\s*(?:rows?|rnds?|rounds?)|' +
    'next\\s+(?:\\d+\\s*)?(?:rows?|rnds?|rounds?)|rows?\\s*\\d|rnds?\\s*\\d|rounds?\\s*\\d)\\b)';
  var THROUGH_NEXT_RE = /^[^.;]{0,24}?\b(?:through|thru|until)\s+(?:and\s+including\s+)?(?:rnd|round|row)\s+\d+\b/i;
  var SIZE_QUAL_ROW_RE = new RegExp(
    '^((?:all\\s+sizes?|(?:for\\s+)?sizes?\\s[^:]{1,60}?\\bonly)\\s*:\\s*)' + ROW_AHEAD_SRC, 'i');
  var PIECE_SUB_INSTR_RE = /^([A-Z][a-z]+(?:\s+[a-z]+){0,2}):\s*([A-Z][A-Za-z0-9 '&\/-]{2,40}):\s*(\S.*)$/;

  // "SECOND SQUARE-Rnds 1-5: Work same as First Square." / "BORDER-Rnd 1: ..."
  // Red Heart and Coats hyphenate the part name straight onto its first round.
  var NAME_DASH_ROW_RE = /^([A-Za-z][A-Za-z '&/]{2,34}?)\s*-\s*(?=(?:rnds?|rounds?|rows?)\s*\d)/i;

  // A superscript ordinal that pdf.js hands back as its own line: "Row 1: Hdc
  // in 3 ch from hook" is printed "3rd" with the "rd" raised, and the raised
  // glyph arrives on a line of its own above or below the row.
  var ORPHAN_ORDINAL_RE = /^(?:st|nd|rd|th)$/i;

  // A count split by the line wrap: "... Turn. <3" / "sts>" (Hobbii).
  var OPEN_ANGLE_RE = /<\s*\d+\s*$/;
  var CLOSE_ANGLE_RE = /^\s*(?:sts?|stitches?)\s*>/i;

  // A row marker that a neighbouring column has been printed in front of:
  // "WS wrong side Row 7 (RS): 4ch (counts as 1tr and" is the tail of the
  // abbreviation table glued to the head of round 7. The marker must carry a
  // colon (so "Repeat Row 2 until..." is untouched) and the debris in front of
  // it must be short and must not be the words that make the line a repeat or
  // a cross-reference.
  // "FINISHING" / "TO FINISH" / "MAKING UP" printed as a heading on its own
  var FINISH_HEAD_RE = /^(?:FINISHING|FINISH|TO FINISH|MAKING UP|MAKE UP|ASSEMBLY|EDGING|EDGINGS)\s*:?$/;
  var BLEED_ROW_RE = /^(.{1,28}?[a-z)½¼¾])\s+((?:rows?|rnds?|rounds?)\s*\d+\s*(?:\((?:ws|rs)\))?\s*:)/i;
  var BLEED_STOP_RE = /\b(?:rep|repeat|until|as|see|from|through|work|and|end|of|in|to)\s*$/i;

  function prepareLines(text) {
    // Unicode hygiene runs here, once, so every downstream rule (and the
    // `text` a section hands back) sees plain ASCII punctuation (06 #7).
    var raws = normUnicode(text).split(/\r\n|\r|\n/);
    // a craft profile may first take instructions printed inside a paragraph
    // out onto lines of their own (knitting: Interweave's running prose)
    if (PROFILE.reflow) raws = PROFILE.reflow(raws, E);
    var repaired = [];
    for (var r0 = 0; r0 < raws.length; r0++) {
      var line = raws[r0];
      var tl = trimLine(line);
      if (ORPHAN_ORDINAL_RE.test(tl)) continue;
      // close a wrapped <count> onto the line that opened it
      if (CLOSE_ANGLE_RE.test(tl) && repaired.length &&
          OPEN_ANGLE_RE.test(trimLine(repaired[repaired.length - 1]))) {
        repaired[repaired.length - 1] = repaired[repaired.length - 1].replace(/\s+$/, '') + ' ' + tl;
        continue;
      }
      // "Work in the established round pattern" / "through Rnd 3." and "...
      // work even in pattern" / "(no decreases) until Rnd 49": the round a
      // sleeve runs to, broken over two printed lines (wave E, cardigan).
      var nx0 = r0 + 1 < raws.length ? trimLine(raws[r0 + 1]) : '';
      // ...and "Work a further 14 (16-16-20-24-28)" / "rows even in pat." (Caron)
      if ((/\b(?:work|continue|cont)\b/i.test(tl) && !SENTENCE_END_RE.test(tl) &&
           THROUGH_NEXT_RE.test(nx0)) ||
          (/^(?:then\s+)?work\s+(?:a\s+further\s+|another\s+)?\d+\s*(?:\([^)]*\))?\s*$/i.test(tl) &&
           /^(?:more\s+)?rows?\b/i.test(nx0))) {
        repaired.push(tl + ' ' + nx0);
        r0++;
        continue;
      }
      // wave L (crochet-engine): "Cont even in pat until work" / "measures same
      // length as Right" / "Sleeve between 1st and 2nd set of" / "markers, ending
      // on a WS row." and "Rep last row until Cuff" / "measures 8½ (...)"": a
      // work-to-length sentence is one line, however far the PDF wrapped it
      // (crochet only; joined up to its full stop, at most five lines)
      // wave L: "Beg at Right Sleeve edge, ch 42" / "(42-46-46-50-50)." - the
      // other sizes of a number wrapped onto the next line (so the size
      // highlight finds the whole list)
      if (IS_CROCHET && ((/\b\d+\s*$/.test(tl) && !SENTENCE_END_RE.test(tl) &&
          /^\(\s*\d+(?:\s*[-,]\s*\d+)+\s*\)/.test(nx0)) ||
          // "...times more. 22 (23-24-" / "25-29-31) X-sts." - a size list cut in two
          (/^(?:rep|repeat)\b/i.test(tl) && /\(\s*\d+(?:\s*-\s*\d+)*\s*-\s*$/.test(tl) && /^\d+(?:\s*-\s*\d+)*\s*\)/.test(nx0))) &&
          !detectMarker(tl)) {
        repaired.push(tl + ' ' + nx0);
        r0++;
        continue;
      }
      if (IS_CROCHET && (/^(?:then\s+)?(?:cont(?:inue)?|work|rep(?:eat)?)\b[^.;]*\buntil\b[^.;]*$/i.test(tl) ||
           // "Rep last 2 rows for Right Front" / "until armhole measures 3 (3-5-5-"
           (/^(?:then\s+)?(?:cont(?:inue)?|work|rep(?:eat)?)\b[^.;]*$/i.test(tl) && /^until\b/i.test(nx0))) &&
          /^(?:[a-z]|measures?\b|work\b|\d)/i.test(nx0) && !detectMarker(nx0) && !detectNextRow(nx0)) {
        var uj = tl, uk = r0;
        while (uk + 1 < raws.length && uk - r0 < 5 && !SENTENCE_END_RE.test(uj)) {
          var un = trimLine(raws[uk + 1]);
          if (!un || detectMarker(un) || detectNextRow(un) || detectSetup(un) || PAGE_MARK_RE.test(un)) break;
          if (uk > r0 && !/^[a-z\d\[(]|^(?:measures?|sleeve|cuff|edging|work|piece|markers?)\b/i.test(un)) break;
          uj = uj + ' ' + un;
          uk++;
        }
        if (uk > r0 && /\buntil\b[^.;]*\b(?:measures?|same\s+length|long)\b/i.test(uj)) {
          repaired.push(uj);
          r0 = uk;
          continue;
        }
      }
      // "Cont even in pat until work from" / "beg measures 13" [33 cm], ending
      // on a WS row." - the length the piece runs to, broken over two printed
      // lines, so neither half read as a repeat (wave F, Caron Shape Sleeve).
      if (/^(?:then\s+)?(?:cont(?:inue)?|work)\b[^.;]*\buntil\b[^.;]*$/i.test(tl) && !UNTIL_LEN_RE.test(tl) &&
          /^[a-z][^.;]{0,30}?\d+(?:[.,]\d+)?\s*(?:"|''|in\b|inch|cm\b)/.test(nx0)) {
        repaired.push(tl + ' ' + nx0);
        r0++;
        continue;
      }
      var nd = NAME_DASH_ROW_RE.exec(tl);
      if (nd && !(PROFILE.detectMarker && detectMarker(tl)) && headerInfo(nd[1]) && headerInfo(nd[1]) !== 'note') {
        repaired.push(nd[1]);
        repaired.push(tl.slice(nd[0].length));
        continue;
      }
      if (!detectMarker(tl) && !detectSetup(tl)) {
        var bl = BLEED_ROW_RE.exec(tl);
        if (bl && !BLEED_STOP_RE.test(bl[1])) {
          repaired.push(bl[1]);
          repaired.push(tl.slice(bl[1].length).replace(/^\s+/, ''));
          continue;
        }
      }
      // "Sizes M, L, 2/3XL and 4/5XL only: 2nd row: Ch 4. ..." / "All sizes:
      // 3rd row: ...": the qualifier goes on a line of its own (a note) and
      // the row stays a row - the commas kept LABEL_ROW_RE off it, and the
      // row vanished (wave E, crochet-patons-mesh-cardigan Shape Top).
      var sq = SIZE_QUAL_ROW_RE.exec(tl);
      if (sq) {
        repaired.push(sq[1].replace(/\s+$/, ''));
        repaired.push(tl.slice(sq[0].length));
        continue;
      }
      // "Left front: Shape V-neck and armhole: Skip next 4 (4-4-6-" - a piece
      // name in sentence case, a shaping label, then the instruction. The
      // piece name is the header the rows after it belong to.
      var ps = PIECE_SUB_INSTR_RE.exec(tl);
      if (ps && !LABEL_ROW_RE.test(tl) && INSTR_START_RE.test(ps[3])) {
        var psHi = headerInfo(titleCase(ps[1]) + ':');
        if (psHi && psHi !== 'note' && !headerInfo(ps[1] + ':')) {
          repaired.push(titleCase(ps[1]) + ':');
          repaired.push(ps[2] + ': ' + ps[3]);
          continue;
        }
      }
      var lr = LABEL_ROW_RE.exec(tl);
      if (lr) {
        var labels = lr[1].split(':');
        var pushed = false;
        for (var li = 0; li < labels.length; li++) {
          var lab = trimLine(labels[li]);
          if (!lab) continue;
          var hi = headerInfo(lab + ':');
          if (hi && hi !== 'note') { repaired.push(lab + ':'); pushed = true; }
        }
        if (pushed) {
          repaired.push(tl.slice(lr[0].length));
          continue;
        }
        // A shaping label in sentence case - "Divide for armholes: Next row:",
        // "Neck shaping: Next row: Ch 6" - names no part, but the row after it
        // is still a row. Left glued together the whole line was a note and
        // the row vanished from the count (wave E, crochet-bernat-lace-cardigan
        // lost four of its "Next row"s this way).
        // When the label is a block's name in sentence case ("Shape sleeve:
        // 1st row: (RS)." restarts the numbering) it names the block the
        // same way its Title Case spelling would.
        var labRest = tl.slice(lr[0].length);
        if (detectNextRow(labRest) || detectMarker(labRest)) {
          var labOnly = trimLine(lr[1]).replace(/\s*:\s*$/, '');
          var labHi = labOnly.indexOf(':') < 0 ? headerInfo(titleCase(labOnly) + ':') : null;
          repaired.push(labHi && labHi !== 'note' ? titleCase(labOnly) + ':' : lr[1].replace(/\s+$/, ''));
          repaired.push(labRest);
          continue;
        }
      }
      repaired.push(line);
    }
    raws = repaired;
    var out = [];
    for (var i = 0; i < raws.length; i++) {
      var s = stripFragments(raws[i]);
      var guard = 0;
      while (guard++ < 4 && detectMarker(trimLine(s))) {
        var m = COLUMN_SPLIT_RE.exec(s);
        if (!m) break;
        out.push(s.slice(0, m.index + 1));
        s = s.slice(m.index + 1).replace(/^\s+/, '');
      }
      out.push(s);
    }
    return out;
  }

  /**
   * @param {string} t     the line
   * @param {number} size
   * @param {Object} heads running heads to refuse as names
   * @param {string} [next] the next non-blank line, used to confirm a weak
   *   header (see STANDALONE_OK): "Eye" is a part when its rounds start on
   *   the very next line, and a caption when prose follows instead.
   */
  function classify(t, size, heads, next) {
    if (!t) return { blank: true };
    if (PROFILE.classify) {
      var pre = PROFILE.classify(t, size, E);
      if (pre) return pre;
    }
    if (isPhotoLabel(t)) return { photo: true };
    var mk = detectMarker(t);
    if (mk) return { marker: mk };
    var rep = detectRepeat(t, size);
    if (rep) return { repeat: rep };
    var nx = detectNextRow(t);
    if (nx) return { nextRow: nx };
    var sp = detectSetup(t);
    if (sp) return { setup: sp };
    var nr = nameRowInfo(t);
    if (nr) return { nameRow: nr };
    if (COLOUR_NOTE_RE.test(t)) return { note: true };   // "In Twilight :"
    if (heads && heads[headKey(t)]) return { note: true };  // running head
    var h = headerInfo(t);
    if (h && h !== 'note') {
      if (h.weak && !(next && detectMarker(next))) return { note: true };
      return { header: { name: h.name, makeCount: h.makeCount } };
    }
    return { note: true };
  }

  // --- wave L (crochet-engine): one-piece garments --------------------------
  // "Note: Cardigan is worked side to side in 1 piece." (Caron); the sentence
  // travels with the piece's text so a part read on its own still knows it
  // (the WHOLE garment: "Body is worked in one piece to armholes" is not it)
  var ONE_PIECE_RE = /\b(?:is|are)\s+worked\b[^.]{0,80}?\bin\s+(?:1|one)\s+piece\b(?!\s*(?:to|until|up\s+to|as\s+far\s+as)\b)/i;
  var ONE_PIECE_SENT_RE = /[A-Z][^.:]{0,80}?\b(?:is|are)\s+worked\b[^.]{0,80}?\bin\s+(?:1|one)\s+piece\b(?!\s*(?:to|until|up\s+to|as\s+far\s+as)\b)[^.]{0,40}\./;
  var SHAPE_HEAD_RE = /^shape\b/i;

  // --- wave L (crochet-engine): garment rows wrapped mid-instruction ---------
  var GW_TERM_RE = /\bturn\b|\bfasten\s+off\b/i;
  var GW_DANGLE_RE = /\b(?:in|into|of|at|on|to|from|between|over|and|last|first|next|each|the|sp|with|skip|sk|been|remaining|leaving|until|that|which|your|a|an|rep|repeat|ending)\s*$/i;
  var GW_START_RE = /^(?:\*|rep(?:eat)?\s+from\b|(?:\d+\s+)?(?:hdc2tog|sc2tog|dc2tog|hdc|sc|dc|tr|sl\s*st|ch|skip|sk)\b)/i;
  var GW_LEAVE_RE = /^leave\s+(?:rem(?:aining)?|the\s+rem(?:aining)?)\s+(?:\d+\s+)?(?:sts?|stitches|hdc|sc|dc)\s+unworked\.?$/i;
  var GW_TOTAL_RE = /^\d+\s*(?:\(\s*\d+(?:\s*[-,]\s*\d+)*\s*-?\s*\)?)?\s*(?:sts?|stitches?|sc|hdc|dc|tr|shells?)?\s*(?:rem(?:ain(?:ing)?)?|in\s+total|at\s+end\s+of(?:\s+\d+(?:st|nd|rd|th)\s+row)?)?\s*[.]?$/i;
  var GW_ROWREF_RE = /^\d+(?:st|nd|rd|th)\s+row\.?$/i;

  /** Is the last `*` of `s` an opening one whose repeat the text has not closed yet? */
  function openStar(s) {
    var k = s.lastIndexOf('*');
    if (k < 0) return false;
    if (/\b(?:rep(?:eat)?\s+)?from\s*\**\s*$/i.test(s.slice(0, k))) return false;
    return !/\brep(?:eat)?\b|\btimes\b|\baround\b|\bacross\b|\*/i.test(s.slice(k + 1));
  }

  /**
   * Does `ct` carry on a garment row `body` (the row's words after its label)
   * that the PDF cut mid-instruction? Before the row turns: when the words
   * stop on a preposition, a starred repeat starts or is still open. After
   * "Turn.": only "Leave rem sts unworked." and the row's own total line.
   */
  function garmentWrap(body, ct) {
    var b = String(body || '').replace(/\s+$/, '');
    if (!b || !ct || !INSTR_ROW_RE.test(b)) return false;
    if (GW_TERM_RE.test(b)) {
      if (!/\bturn\b/i.test(b)) return false;
      // (after the turn the row has its count already when one follows it)
      // (a size list left open is the older "hanging" rule's to join)
      if (unclosedBracket(b)) return false;
      if (/\bat\s+end\s+of\s*$/i.test(b)) return GW_ROWREF_RE.test(ct);
      var afterTurn = b.slice(b.toLowerCase().lastIndexOf('turn') + 4);
      if (/\d/.test(afterTurn)) return false;
      return GW_LEAVE_RE.test(ct) || (GW_TOTAL_RE.test(ct) && /[a-z]/i.test(ct));
    }
    if (GW_DANGLE_RE.test(b) && !SENTENCE_END_RE.test(b)) return true;
    // wave M: "...; (ch" / "3, 2 dc, ch 3, 3 dc) all in same space" - the line
    // broke inside a group that the next line closes (AllFree granny Rnd 4)
    if (unclosedBracket(b) && /\(\s*(?:[a-z]{1,4}\s*)?$/i.test(b) && /^[\da-z]/i.test(ct) && /\)/.test(ct)) return true;
    if (/\bfasten\s*$/i.test(b) && /^off\b/i.test(ct)) return true;
    // Wheat front trim setup: "...bottom front left corner of the cardigan, sl" / "st
    // around the front opening (including the" / "hook), placing approx 2 sts per
    // row, keeping" / "sts as even as possible, turn." - one setup row to its turn
    if (/\bsl\s*$/i.test(b) && /^st\b/i.test(ct)) return true;
    if (unclosedBracket(b) && !SENTENCE_END_RE.test(b) && /^[a-z][^()]*\)/.test(ct)) return true;
    if (!SENTENCE_END_RE.test(b) && /\b(?:keeping|placing|working)\s*$/i.test(b) && /^[a-z]/.test(ct)) return true;
    // Blush Rose afghan: "...skip next 3 ch," / "SCL in next ch, * work petal, ..." and
    // "...in top of last" / "SCL, work petal, ...": the next line opens on the
    // pattern's own capital abbreviation, mid-row
    if (!SENTENCE_END_RE.test(b) && (/,\s*$/.test(b) || /\b(?:last|next|first|of|in|into|each)\s*$/i.test(b)) &&
        /^[A-Z]{2,4}\b[,\s]/.test(ct) && !/^(?:RS|WS|MC|CC|RND|ROW|NOTE)\b/.test(ct)) return true;
    // "...; repeat from * across" / "working last leg of last DCL in top of last"
    if (!SENTENCE_END_RE.test(b) && /\b(?:across|around)\s*$/i.test(b) && /^working\b/.test(ct)) return true;
    // Caron collar: "...work 1 row of sc up Right Front, across back" / "neck edge
    // and down Left Front -" / "161 (161-171-...) sc in" / "total."
    if (/\b(?:up|across|down|along|around)\s+(?:the\s+)?(?:back|front|side)\s*$/i.test(b) && /^[a-z]+\s+(?:edge|edges)\b/.test(ct)) return true;
    if (/\s[-–]\s*$/.test(b) && /^\d+\s*\(\s*\d+(?:\s*[-,]\s*\d+)+\s*\)\s*(?:sc|sts?|hdc|dc)\b/i.test(ct)) return true;
    // "...3 sc in corner ch-3 space; repeat from *" / "around, end at **; join."
    if (/\brep(?:eat)?\s+from\s*\*+\s*$/i.test(b) && /^(?:around|across|to\b|\d+\s+more|once|twice|end\b)/i.test(ct)) return true;
    // "...blo sc in each st across, sl st 2 sts" / "on the sleeve edge, turn.": the
    // next line opens on a preposition and turns the row (Wheat Sleeve Cuff row 3)
    if (!SENTENCE_END_RE.test(b) && /^(?:on|in|into|of|to|at|from|around|across|along)\s+(?:the\s+)?[a-z]/i.test(ct) && /\bturn\b/i.test(ct)) return true;
    // "...slip st in next ch-" / "1 space of completed square": a word broken at its hyphen
    if (/\b(?:ch|sl|st|tr|dc|sc)-\s*$/i.test(b) && /^\d/.test(ct) && !SENTENCE_END_RE.test(b)) return true;
    // "...blo sc in each st across," / "turn." and "...until the last 10 sts,
    // blo sc" / "10, turn. | 184 (...)" (the Wheat Stitch cardigan)
    if (/,\s*$/.test(b) && /^[a-z]/.test(ct)) return true;
    if (/\b(?:sc|hdc|dc|tr|htr|blo\s+sc|flo\s+sc)\s*$/i.test(b) && /^\d+\s*,\s*turn\b/i.test(ct)) return true;
    // a row that already ends on its count is finished
    var fe = findExplicit(b);
    if (fe && fe.end >= b.length - 1) return false;
    if (/^\*/.test(ct) || /^rep(?:eat)?\s+from\s*\*/i.test(ct)) return true;
    if (openStar(b)) return GW_START_RE.test(ct) || /^[a-z\d]/.test(ct);
    // "...Rep from * to last 2 hdc." / "Hdc2tog over sp between last": the row
    // still has its last stitches to work
    if (/\brep(?:eat)?\s+from\s*\*+\s*to\s+last\b[^.]*\.\s*$/i.test(b) && GW_START_RE.test(ct) && !/^\*/.test(ct)) return true;
    return false;
  }

  // a group of stitches (or stitches and chains) worked into ONE place, a
  // chain space, a named shell / cluster, or a mesh of chains over skips
  var SHELL_ROUND_RE = new RegExp(
    '\\((?=[^()]*,)[^()]*\\b(?:dc|tr|htr|hdc|dtr|ch\\s*\\d)[^()]*\\)\\s*(?:all\\s+)?(?:in|into)\\s+(?:the\\s+)?(?:same|next|each|corner|first|last|ring|\\d+(?:st|nd|rd|th)|ch-?\\s*\\d)' +
    '|\\b(?:in|into)\\s+(?:the\\s+)?(?:next\\s+|same\\s+|each\\s+)?ch-?\\s*\\d+\\s*-?\\s*sp\\b' +
    '|\\b(?:shells?|clusters?|cl|granny|v-?st(?:itch)?)\\b' +
    '|\\bch\\s*\\d+\\s*,\\s*(?:sk|skip|miss)\\s+(?:next\\s+)?\\d+', 'i');
  // wave M: the same, written the UK way with the number glued on ("(3tr, 2ch,
  // 3tr) in next 2ch sp", "3tr in sp between next two 3tr groups"); used only
  // to say WHY a round has no count, never to change one
  var SHELL_UK_RE = /\b\d*(?:tr|dc|htr|dtr)\b[^.;]{0,40}\bin\s+(?:the\s+)?(?:any|next|same|each)?\s*\d+\s*-?\s*ch\s*-?\s*sp\b|\b\d+(?:tr|dc|htr)\s+in\s+(?:each\s+)?(?:sp|space)\s+between\b/i;
  var CROCHET_SHAPES_ROW_RE =/\b(?:sl\s*st\s+across|leave\s+(?:the\s+)?rem|skip\s+first|miss\s+first|to\s+last\s+(?:[2-9]|\d{2,})|\w+2tog|\w+3tog|inc|dec|ch\s+\d+\s*\.\s*\d+\s*\w+\s+in\s+\d+(?:st|nd|rd|th)\s+ch\s+from\s+hook)\b/i;
  var REPEAT_TOTAL_RE =/^\d+\s*(?:\(\s*\d+(?:\s*[-,]\s*\d+)*\s*\))?\s*(?:sts?|stitches|sc|hdc|dc|htr|tr|shells?)\b/i;
  var STRETCH_TEXT_RE = /\b(?:cont(?:inue)?|work|rep(?:eat)?)\b[^.]*?\buntil\b[^.]*?\b(?:measures?|same\s+length\s+as|long\s+enough)\b/i;
  var STRETCH_LEN_RE = /\bmeasures?\s+(?:about\s+|approx(?:imately)?\.?\s+)?(\d+(?:[.,]\d+)?\s*[½¼¾]?|[½¼¾])\s*(?:\(\s*([\d.,½¼¾\s-]+)\s*\))?\s*("|''|in\b|inch(?:es)?\b|cm\b)/i;
  var STRETCH_SAME_RE = /\bsame\s+length\s+as\s+(?:the\s+)?([A-Za-z][A-Za-z ]{1,30}?)(?=\s+(?:between|to|from|at|before|after)\b|\s*[,.;]|\s*$)/i;
  var STRETCH_SHAPES_RE = /\b(?:inc(?:rease)?s?|dec(?:rease)?s?|\w+2tog|\w+3tog)\b/i;

  function fracNum(s) {
    var t = String(s || '').replace(/\s+/g, '').replace(',', '.');
    var f = /[½¼¾]/.exec(t);
    var add = f ? ({ '½': 0.5, '¼': 0.25, '¾': 0.75 })[f[0]] : 0;
    var w = t.replace(/[½¼¾]/g, '');
    var v = w ? parseFloat(w) : 0;
    return isFinite(v) ? v + add : null;
  }

  /** The stitch change one written row makes (null when not known). */
  function crochetRowDelta(lines, section, r) {
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (l.section !== section || l.kind !== 'row' || !(l.row >= 1) || !inRange(l, r)) continue;
      var c = countAt(l, r);
      var p = r === l.row ? l.prevCount : countAt(l, r - 1);
      if (typeof c === 'number' && typeof p === 'number') return c - p;
      // a "sp between" row's change is known from its words alone
      if (typeof l.rowDelta === 'number' && l.row === r && (l.rowEnd === null || l.rowEnd === l.row)) return l.rowDelta;
      return null;
    }
    return null;
  }

  /**
   * The count after a repeat sentence: the written rows' own change times the
   * workings ("Rep last row for pat 6 times more" on 40 stays 40), the count
   * before it when it works even until a length, else null.
   */
  function crochetRepeatEnd(lines, cur, L, rp, t) {
    var prev = typeof cur.prevCount === 'number' ? cur.prevCount : null;
    if (prev === null) return null;
    var refs = L.repeatOf;
    // "Cont even in pat until ..." / "Work a further 14 rows even in pat." keep
    // the stitches (the row they name is the pattern, not its shaping)
    if (/\beven\b/i.test(t) && !STRETCH_SHAPES_RE.test(t)) return prev;
    if (!refs || !refs.length) return null;
    var sum = 0;
    for (var k = 0; k < refs.length; k++) {
      var d = crochetRowDelta(lines, cur.index, refs[k]);
      if (d === null) return null;
      sum += d;
    }
    if (sum === 0) return prev;
    if (rp && rp.times >= 1 && !rp.untilLength && !(rp.untilRows > 0)) {
      var w = rp.times - (rp.more ? 1 : 0);
      return w >= 0 ? prev + w * sum : null;
    }
    return null;
  }

  /** See crochetPostParse: the one unknown row change of a repeated block, from its printed end. */
  function crochetSolveFromEnd(lines, l) {
    var refs = l.repeatOf, n = refs.length, k;
    for (k = 0; k < n; k++) if (refs[k] !== l.repeatFrom - n + k) return;   // the rows just above
    var rowLines = [], unknown = -1, known = 0;
    for (k = 0; k < n; k++) {
      var rl = null;
      for (var j = 0; j < lines.length; j++) {
        var q = lines[j];
        if (q.section === l.section && q.kind === 'row' && q.row === refs[k] && (q.rowEnd === q.row || q.rowEnd === null)) { rl = q; break; }
      }
      if (!rl) return;
      rowLines.push(rl);
      var d = crochetRowDelta(lines, l.section, refs[k]);
      if (d === null) { if (unknown >= 0) return; unknown = k; } else known += d;
    }
    if (unknown < 0) return;
    var start = rowLines[0].prevCount;
    if (unknown === 0 && typeof start !== 'number') {
      // the row before the block: its count
      start = null;
      for (var b = lines.indexOf(rowLines[0]) - 1; b >= 0; b--) {
        var pl = lines[b];
        if (pl.section !== l.section) break;
        if (pl.kind === 'row' && typeof countAt(pl, pl.rowEnd || pl.row) === 'number') { start = countAt(pl, pl.rowEnd || pl.row); break; }
        if (pl.kind === 'repeat' && pl.counts && typeof pl.counts[pl.counts.length - 1] === 'number') { start = pl.counts[pl.counts.length - 1]; break; }
        if (pl.kind === 'row' || pl.kind === 'repeat') break;
      }
    }
    if (typeof start !== 'number' || start <= 0) return;
    var W = l.repeatTimes;   // the written rows are the first working
    var num0 = l.printedEnd - start - W * known;
    if (num0 % W !== 0) return;
    var dx = num0 / W, run = start;
    if (start + dx <= 0) return;
    for (k = 0; k < n; k++) {
      var dk = k === unknown ? dx : crochetRowDelta(lines, l.section, refs[k]);
      var prevRun = run;
      run += dk;
      var line = rowLines[k];
      if (line.count === null) {
        line.computed = run; line.count = run; line.countSource = 'computed';
        line.countWhy = 'worked out from the printed ' + l.printedEnd + ' at the end of the repeat';
      }
      if (typeof line.prevCount !== 'number') line.prevCount = prevRun;
    }
    if (typeof l.prevCount !== 'number') l.prevCount = run;
  }

  /**
   * After the parse (crochet): work-to-length sentences become stretches
   * (`stretch`, `until`), a repeat's rows get their own counts from the
   * written rows' changes, and a "Next N rows" run gets one count per row
   * (or none until its last row).
   */
  /**
   * wave M: a piece whose pattern says its slip stitches are not counted ("sl
   * st 2 sts on the sleeve edge (these do not count as sts) | 7 sts", "| 7 sc,
   * 2 sl sts"): its worked-out rows count without them - "blo sc 7, flo sl st
   * in next 2 sts" is 7, "blo sc in each st across" keeps the count before it
   * (the Wheat Stitch cuff read ≈ 6, the front trim ≈ 9, for 7).
   */
  function crochetSlStUncounted(lines) {
    var secs = {};
    lines.forEach(function (l) {
      if (!l || l.consumed || l.kind !== 'row') return;
      var t = String(l.text || '');
      if (/\bsl\s*sts?\b[^.|]{0,80}\(\s*these\s+do\s+not\s+count/i.test(t) || /\|\s*\d+\s*(?:sc|sts?)\s*,\s*\d+\s*sl\s*sts?\b/i.test(t)) secs[l.section] = true;
    });
    var run = {};
    lines.forEach(function (l) {
      if (!l || l.consumed || l.kind !== 'row' || !secs[l.section] || !(l.row >= 1)) return;
      if (l.countSource === 'explicit' && typeof l.count === 'number') { run[l.section] = l.count; return; }
      if (l.countSource !== 'computed' || typeof run[l.section] !== 'number') return;
      var t = String(l.text || ''), n = null;
      var m = /\b(?:blo\s+|flo\s+)?sc\s+(\d+)\b(?!\s*(?:sts?\s+)?(?:from|in\s+\d))/i.exec(t);
      if (m && !/\bsc\s+\d+\s*(?:st|nd|rd|th)\b/i.test(t)) n = +m[1];
      else if (/\bsc\s+in\s+each\s+st\s+across\b/i.test(t)) n = run[l.section];
      if (n === null) return;
      l.count = n; l.computed = n;
      l.countWhy = 'slip stitches do not count (the pattern says so)';
      run[l.section] = n;
    });
  }

  // wave M: a starred repeat of a stitch the pattern names for itself ("work petal",
  // "work DCL"): its count is the pattern's to give
  var PATTERN_STITCH_RE = /\*[^*]{0,80}?\bwork\s+(?:petal|cluster|shell|puff|bobble|popcorn|picot|[A-Z]{3,4}\b)[^*]{0,80}?\brep(?:eat)?\s+from\s*\*/;

  function crochetPostParse(lines) {
    var i, l;
    crochetSizeBlocks(lines);
    // (the counter's count only - opts.counter; expand() still draws every loop)
    if (RUN && RUN.opts && RUN.opts.counter === true) { try { crochetSlStUncounted(lines); } catch (eS) { /* as read */ } }
    // "Rows 2-24 (26, 28, 30, 34, 36): Ch 1, turn, sc in each st across." -
    // the last row is this size's (Lion Brand Front at M runs to row 26, not
    // 24); only for a section's last numbered line, so nothing after it moves
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || l.kind !== 'row' || !(l.row >= 1) || l.rowList || l.consumed) continue;
      var rm = /^\s*(?:rows?|rnds?|rounds?)\s+(\d+)\s*-\s*(\d+)\s*\(\s*(\d+(?:\s*,\s*\d+)+)\s*\)\s*(?:\((?:rs|ws)\))?\s*:/i.exec(String(l.text || ''));
      if (!rm || +rm[1] !== l.row || +rm[2] !== l.rowEnd) continue;
      var ends = [+rm[2]];
      rm[3].split(/\s*,\s*/).forEach(function (x) { ends.push(+x); });
      var e = pickSize(ends, CUR_SIZE);
      if (e === null || e < l.row || e === l.rowEnd) continue;
      var later = false;
      for (var j = i + 1; j < lines.length; j++) if (lines[j] && lines[j].section === l.section && (lines[j].row >= 1 || lines[j].kind === 'repeat')) { later = true; break; }
      if (later) continue;
      l.rowEnd = e;
      l.rowEndSized = true;
    }
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || l.consumed || l.omit || l.photo) continue;
      var tx = trimLine(l.text);
      // wave M: "Repeat Rows 2-3 around the sleeve edge." / "Rep Rows 2-3 for
      // ribbing around" + "the front opening.": no number of rows, the maker
      // works until they are all the way round - a stretch, never "done" after
      // the written rows (the Wheat Stitch cuff and front trim)
      if (l.kind === 'repeat' && Array.isArray(l.repeatOf) && l.repeatOf.length && !l.stretch &&
          !(l.repeatTimes >= 1) && !(l.repeatUntil >= 1) && !(typeof l.repeatTo === 'number' && l.repeatTo >= 1)) {
        var atx = tx;
        if (!SENTENCE_END_RE.test(atx) && lines[i + 1] && lines[i + 1].kind === 'note' && !lines[i + 1].consumed && lines[i + 1].section === l.section &&
            /^(?:the\s+)?[a-z][a-z ]{0,30}?(?:edge|edges|opening|neckline|border)\b/i.test(trimLine(lines[i + 1].text))) {
          atx = atx + ' ' + trimLine(lines[i + 1].text);
          lines[i + 1].consumed = true;
          l.text = atx;
          tx = atx;
        }
        var am = /\b(?:around|along)\s+((?:the\s+)?[a-z][a-z ]{0,30}?(?:edge|edges|opening|neckline|border))\b/i.exec(atx);
        if (am) l.stretch = { open: true, ends: { kind: 'around', what: am[1].trim() }, text: atx };
      }
      // --- work until it measures: a stretch the maker ends -----------------
      if ((l.kind === 'repeat' || l.kind === 'note') && STRETCH_TEXT_RE.test(tx) &&
          // (a length the pattern's own gauge already turned into rows keeps its
          // ≈ row target, as before - Collar Edging "≈ 15 rows" from 6")
          !(l.repeatTimes >= 1) && !(l.repeatUntil >= 1) && !(l.repeatTo >= 1 && l.repeatFromLength)) {
        var ends = null, lm = STRETCH_LEN_RE.exec(tx), sm = STRETCH_SAME_RE.exec(tx);
        if (lm) {
          var list = [fracNum(lm[1])];
          if (lm[2]) lm[2].split(/\s*[-,]\s*/).forEach(function (x) { if (x) list.push(fracNum(x)); });
          var v = list.length > 1 ? pickSize(list, CUR_SIZE) : list[0];
          var unit = /^cm/i.test(lm[3]) ? 'cm' : 'in';
          if (v > 0) {
            ends = { kind: 'length', value: v, unit: unit };
            l.until = { kind: 'length', value: v, unit: unit };
            if (/\bfrom\s+(?:the\s+)?beg(?:inning)?\b/i.test(tx)) l.until.fromStart = true;
          }
        } else if (sm) {
          ends = { kind: 'sameAs', of: titleCase(sm[1].trim()) };
        }
        if (ends) l.stretch = { open: true, ends: ends, text: tx };
      }
      // "Rep 3rd to 5th rows 3 (...) times more. 22 (23-24-25-29-31) X-sts.":
      // the total printed after the sentence is what the repeat ends on
      if (l.kind === 'repeat' && typeof l.stitches === 'number' && l.printedEnd === undefined && !l.sizeUnresolved &&
          /\b(?:times?|time\(s\)|once|twice)\s*(?:more)?\s*[.,;]\s*\d/i.test(tx)) l.printedEnd = l.stitches;
      // "Work a further 14 (16-16-20-24-28) rows even in pat." - so many rows,
      // this size's number read surely: the rows it takes (`span`), so the
      // counter can say "row 3 of 16" under the pattern's own sentence
      if (l.kind === 'repeat' && l.repeatFrom >= 1 && l.repeatTo >= l.repeatFrom &&
          /^(?:then\s+)?work\s+(?:a\s+further|another|\d)/i.test(tx) && /\brows?\b|\brnds?\b|\brounds?\b/i.test(tx)) {
        var wm = /\bwork\s+(?:a\s+further\s+|another\s+)?(\d+)\s*(?:\(\s*(\d+(?:\s*[-,]\s*\d+)+)\s*\))?/i.exec(tx);
        var wv = null;
        if (wm) {
          var wl = [+wm[1]];
          if (wm[2]) wm[2].split(/\s*[-,]\s*/).forEach(function (x) { wl.push(+x); });
          wv = wl.length > 1 ? pickSize(wl, CUR_SIZE) : wl[0];
        }
        if (wv !== null && wv === l.repeatTo - l.repeatFrom + 1) l.span = { from: l.repeatFrom, to: l.repeatTo, of: wv };
      }
      // (rows that keep the count: only then may a repeated row take the count
      // of the row it repeats - targetFor)
      if (l.kind === 'repeat' && l.repeatOf && l.repeatOf.length) {
        var evenT = /\beven\b/i.test(tx) && !STRETCH_SHAPES_RE.test(tx);
        if (evenT || l.repeatOf.every(function (r0) { return crochetRowDelta(lines, l.section, r0) === 0; })) l.refEven = true;
      }
      // "Next row: Sl st across first 4 sts ... Leave rem 4 sts unworked." /
      // "Next row: ... (even)" / "Rep last 2 rows twice more." / "64 (...) hdc.":
      // three workings take 88 to 64, so the one row whose change the app
      // cannot read takes 8 each time - worked out from the printed end (≈),
      // only when it comes out whole and every other row's change is known
      if (l.kind === 'repeat' && l.repeatOf && l.repeatOf.length && l.repeatMore && l.repeatTimes >= 2 &&
          typeof l.printedEnd === 'number' && l.repeatFrom >= 1) {
        crochetSolveFromEnd(lines, l);
      }
      // --- a repeat's rows, counted ------------------------------------------
      if (l.kind === 'repeat' && l.repeatOf && l.repeatOf.length && l.repeatFrom >= 1 && l.repeatTo >= l.repeatFrom &&
          !l.counts && l.repeatTo - l.repeatFrom < 400) {
        var start = l.prevCount, n = l.repeatTo - l.repeatFrom + 1, deltas = [], ok = typeof start === 'number';
        var evenRep = /\beven\b/i.test(tx) && !STRETCH_SHAPES_RE.test(tx);
        for (var k = 0; ok && k < l.repeatOf.length; k++) {
          var d = evenRep ? 0 : crochetRowDelta(lines, l.section, l.repeatOf[k]);
          if (d === null) ok = false; else deltas.push(d);
        }
        var counts = [];
        if (ok) {
          var run = start;
          for (var q = 0; q < n; q++) { run += deltas[q % deltas.length]; counts.push(run); }
          if (typeof l.printedEnd === 'number' && counts[n - 1] !== l.printedEnd) ok = false;
        }
        if (!ok) {
          counts = [];
          for (var q2 = 0; q2 < n; q2++) counts.push(null);
          if (typeof l.printedEnd === 'number') {
            counts[n - 1] = l.printedEnd;
            // "Rep 3rd to 5th rows 3 times more. 22 (23-...) X-sts." after a 5th
            // row of 17: each working ends 2 more (19, 21, 23), so the last row of
            // every working has its count; the rows inside it stay unknown
            var bl = l.repeatOf.length, wk = n / bl, lastRef = l.repeatOf[bl - 1], lc = null;
            for (var lr = 0; lr < lines.length; lr++) {
              var lq = lines[lr];
              if (lq.section === l.section && lq.kind === 'row' && inRange(lq, lastRef)) { lc = countAt(lq, lastRef); break; }
            }
            if (wk >= 2 && wk === Math.floor(wk) && typeof lc === 'number' && lastRef === l.repeatFrom - 1 &&
                (l.printedEnd - lc) % wk === 0) {
              var per0 = (l.printedEnd - lc) / wk;
              for (var w2 = 1; w2 <= wk; w2++) counts[w2 * bl - 1] = lc + w2 * per0;
              l.countsWhy = 'per-working';
              l.countSource = 'computed';
            }
          }
          else counts = null;
        }
        if (counts) {
          // (wave M: 'per-working' - each working's last row counted - is kept, so the counter can say why the others are blank)
          l.counts = counts; l.countsFrom = l.repeatFrom; l.countsWhy = ok ? 'repeat' : (l.countsWhy === 'per-working' ? 'per-working' : 'printed-end');
          if (ok) l.countSource = 'computed';
        }
      }
      // --- "Next 6 rows: ... 88 (...) hdc at end of 6th row." ----------------
      if (l.kind === 'row' && l.row >= 1 && l.rowEnd > l.row && !l.rowList && !l.counts && !l.repeatOf &&
          typeof l.stitches === 'number' && l.countSource === 'explicit' && /^next\s+\d+\s+rows?\b/i.test(tx)) {
        var N = l.rowEnd - l.row + 1, P = l.prevCount, c = l.stitches, per = null;
        if (typeof P === 'number' && P > 0) {
          if (typeof l.rowDelta === 'number' && P + N * l.rowDelta === c) per = l.rowDelta;
          else if (l.rowDelta === undefined && (c - P) % N === 0 && /^next\s+\d+\s+rows?\b/i.test(tx)) per = (c - P) / N;
        }
        var cs = [];
        for (var r2 = 1; r2 <= N; r2++) cs.push(per === null ? (r2 === N ? c : null) : P + r2 * per);
        if (per === 0) continue;   // an even run: one count for every row, as before
        l.counts = cs;
        l.countsComputed = per !== null;
        if (per === null) { l.printedEnd = c; l.count = null; }
      }
    }
  }

  /**
   * "Size XS:" / "Continue ... until you have 34 sts remaining." / "Once you
   * reach 34 sts, work even ... until Rnd 49" then "Size Small:" ...: each
   * size's own block (the Wheat Stitch sleeves). A repeat in another size's
   * block owns no rows; the maker's own block is one line with its words, on
   * the rows the first block had claimed. Needs the size names (opts.sizes).
   */
  function crochetSizeBlocks(lines) {
    if (!DOC_SIZES || !DOC_SIZES.length) return;
    var scope = null, sec = null, freed = null, mine = null, i, l;
    function close() {
      if (mine && mine.rep && freed && mine.rep.repeatFrom > freed.from) {
        var r = mine.rep;
        // wave M: "On Rnd 4, begin decreases as follows: Ch" / "1, blo sc2tog, ..." /
        // "around, join, and turn." before the size blocks is round 4 itself: it
        // is a round of its own, and the size's block starts after it (the
        // Wheat Stitch sleeve's first decrease round was hidden under the block)
        if (freed.onRow === undefined) {
          freed.onRow = null;
          for (var q = lines.indexOf(mine.notes[0]) - 1; q >= 0 && q >= lines.indexOf(mine.notes[0]) - 30; q--) {
            var ql = lines[q];
            if (!ql || ql.section !== sec || ql.consumed) continue;
            if (ql.kind === 'row' || ql.kind === 'header' || ql.kind === 'setup') break;
            var om = ql.kind === 'note' ? /^on\s+(?:rnd|row|round)\s+(\d+)\s*,/i.exec(trimLine(ql.text)) : null;
            if (!om) continue;
            if (+om[1] !== freed.from) break;
            var words = [trimLine(ql.text)];
            for (var q2 = q + 1; q2 < lines.length && words.length < 6; q2++) {
              var nl = lines[q2];
              if (!nl || nl.consumed || nl.section !== sec || nl.kind !== 'note' || sizeScope(trimLine(nl.text), DOC_SIZES)) break;
              words.push(trimLine(nl.text));
              nl.consumed = true;
              if (/\bturn\.?\s*$|\bjoin\.?\s*$/i.test(trimLine(nl.text))) break;
            }
            ql.text = words.join(' ').replace(/\s+/g, ' ');
            ql.kind = 'row'; ql.row = freed.from; ql.rowEnd = freed.from;
            ql.count = null; ql.computed = null;
            freed.onRow = freed.from;
            break;
          }
        }
        if (freed.onRow) freed = { from: freed.onRow + 1, to: freed.to, onRow: freed.onRow };
        r.text = mine.words.concat([trimLine(r.text)]).join(' ').replace(/\s+/g, ' ');
        r.repeatFrom = freed.from;
        r.repeatTo = r.repeatUntil >= freed.from ? r.repeatUntil : null;
        r.repeatRows = r.repeatTo;
        r.sizeBlock = true;
        mine.notes.forEach(function (n) { n.consumed = true; });
      }
      mine = null;
    }
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || l.consumed || l.omit) continue;
      if (l.section !== sec) { close(); scope = null; freed = null; sec = l.section; }
      var tx = trimLine(l.text);
      if (!tx) continue;
      if (l.kind === 'row' || l.kind === 'header' || l.kind === 'setup') { close(); scope = null; continue; }
      var sc = l.kind === 'note' ? sizeScope(tx, DOC_SIZES) : null;
      if (sc && sc.label) {
        close();
        scope = sc.indices;
        if (scope && scope.indexOf(CUR_SIZE) >= 0) mine = { words: [tx], notes: [l], rep: null };
        continue;
      }
      if (!scope) continue;
      var ours = scope.indexOf(CUR_SIZE) >= 0;
      if (l.kind === 'repeat') {
        if (!ours) {
          if (l.repeatFrom >= 1 && (!freed || l.repeatFrom < freed.from)) freed = { from: l.repeatFrom, to: l.repeatTo };
          l.otherSize = true;
          l.repeatFrom = null; l.repeatTo = null; l.repeatRows = null;
        } else if (mine && !mine.rep) {
          mine.rep = l;
        }
      } else if (ours && mine && !mine.rep) {
        mine.words.push(tx);
        mine.notes.push(l);
      } else if (ours && mine && mine.rep && l.kind === 'note' && !SENTENCE_END_RE.test(trimLine(mine.rep.text))) {
        // "... until Rnd 49, or until the" / "sleeve measures your desired length."
        mine.rep.text = trimLine(mine.rep.text) + ' ' + tx;
        l.consumed = true;
      }
    }
    close();
  }

  // --- wave M (crochet-engine): a garment's lengths, a second list ----------
  // "For 23 (26, 28)", chain 185 (209, 225)" / "Length of Cardigan ...: 23 (26, 28)""
  // (the "For ..." form only when a chain follows it: the length is what the
  // starting chain sets; "work even for 2 (3, 4)"" is a per-size length)
  var LENGTH_FOR_RE = /(?:\bfor\s+|\blength\b[^:\n]{0,40}:\s*)(\d+(?:[.,]\d+)?)\s*\(\s*(\d+(?:[.,]\d+)?(?:\s*,\s*\d+(?:[.,]\d+)?){1,4})\s*\)\s*("|''|”|in\b|inch(?:es)?\b|cm\b)(\s*[,;:]?\s*(?:chain|ch)\b)?/ig;

  /**
   * The garment lengths a document lists beside its body sizes, or null:
   * { count, names: ['23"', '26"', '28"'] }. Only when the list is not one
   * number per size (`sizeCount` sizes): then every list of `count` numbers is
   * a length list (parse opts.lengthCount / opts.lengthPick read it).
   */
  function patternLengths(text, sizeCount) {
    var s = normUnicode(String(text || '')), m = null, mm;
    LENGTH_FOR_RE.lastIndex = 0;
    while ((mm = LENGTH_FOR_RE.exec(s))) {
      if (/^for\b/i.test(mm[0]) && !mm[4]) continue;
      m = mm; break;
    }
    LENGTH_FOR_RE.lastIndex = 0;
    if (!m) return null;
    var vals = [m[1]].concat(m[2].split(/\s*,\s*/));
    var n = vals.length;
    if (n < 2 || (typeof sizeCount === 'number' && sizeCount === n)) return null;
    var unit = /^cm/i.test(m[3]) ? ' cm' : '"';
    return { count: n, names: vals.map(function (v) { return v.replace(',', '.') + unit; }) };
  }

  /**
   * wave M (crochet-engine): a corner-to-corner graph whose text is only its
   * axes (the Magic Yarn C2C mountain: the colours live in the picture). The
   * bottom edge numbers W..1, the side numbers the rows 1..H, and the diagonal
   * labels run to W + H - 1: then each diagonal row's tile count is known from
   * the grid alone (grow by one, hold, shrink by one). Colours are not read.
   * -> { width, height, rows, tiles: [n per diagonal row], colours: [names] } | null
   */
  function c2cGraph(text) {
    var rows = String(text || '').split(/\r?\n/), W = 0, H = 0, D = 0, colours = [];
    rows.forEach(function (r) {
      var t = r.trim();
      if (/^\d+(?:\s+\d+){9,}$/.test(t)) {
        var ns = t.split(/\s+/).map(Number), desc = true;
        for (var k = 1; k < ns.length; k++) if (ns[k] !== ns[k - 1] - 1) desc = false;
        if (desc && ns[ns.length - 1] === 1) W = Math.max(W, ns.length);
        if (desc) D = Math.max(D, ns[0]);
        return;
      }
      var pm = /^(\d+)\s+(\d+)$/.exec(t);
      if (pm) { D = Math.max(D, +pm[1]); H = Math.max(H, +pm[2]); return; }
      if (/^[A-Z][a-z]+(?:\s[A-Z][a-z]+)?$/.test(t) && colours.length < 30 && /^(?:light\s|dark\s|pale\s)?(?:orange|yellow|white|green|olive|blue|red|pink|purple|black|grey|gray|brown|cream|beige|teal|navy|tan)$/i.test(t)) colours.push(t);
    });
    if (!(W >= 10 && H >= 10) || D !== W + H - 1) return null;
    var tiles = [];
    for (var d = 1; d <= D; d++) tiles.push(Math.min(d, W, H, D + 1 - d));
    return { width: W, height: H, rows: D, tiles: tiles, colours: colours };
  }

  // --- wave L (crochet-engine): the pattern's own title -------------------
  var TITLE_SKIP_RE = /^(?:shop\s+kit|free\s+pattern|free|online|free\s+online(?:\s+pattern)?|pattern(?:\s+only)?|only|designer|designed\s+by\b.*|by\s+\S.*|crochet\s+(?:garment|pattern|patterns|design)|(?:super\s+)?(?:bulky|chunky|light|medium|fine|super\s+fine|lace|worsted|dk|aran)|(?:crochet\s+i\s+)?skill\s+level\b.*|level\b.*|easy|beginner|intermediate|experienced)$/i;
  var TITLE_NOUN_RE = /\b(?:crochet|cardigan|pullover|sweater|jumper|top|tee|hat|beanie|cowl|scarf|shawl|wrap|blanket|throw|afghan|socks?|mittens?|mitts|gloves?|bag|tote|basket|pillow|cushion|amigurumi|toy|doll|vest|poncho|dress|skirt|jacket|coat|hood|hoodie|bee|bear|bunny|cat|dog)\b/i;
  var TITLE_STOP_RE =/^(?:abbreviations?|materials?|supplies|you\s+will\s+need|sizes?|gauge|tension|notes?|instructions|size|finished)\b/i;

  /**
   * The title the pattern prints at the top of its first page ("Amigurumi Bee",
   * "Wheat Stitch Crochet Cardigan", "Log Cabin Pullover"), or null when the
   * first page opens on anything else (the shell then tidies the file name).
   */
  function patternTitle(text) {
    var s0 = normUnicode(String(text || ''));
    var first = titleFrom(s0, '=== PAGE 1 ===');
    if (first) return first;
    // wave M: a cover page that only says "FREE" / "online" / "pattern" / "2 easy
    // crochet designs" (Stylecraft's hood leaflet, named "Free"): the name is
    // the first line of page 2 ("Crochet Hoods in Special Chunky")
    var p1 = s0.indexOf('=== PAGE 1 ==='), p2 = s0.indexOf('=== PAGE 2 ===');
    if (p1 >= 0 && p2 > p1 && /^\s*free\s*$/im.test(s0.slice(p1 + 14, p2))) return titleFrom(s0, '=== PAGE 2 ===', true);
    return null;
  }

  function titleFrom(s, mark, strict) {
    var at = s.indexOf(mark);
    if (at >= 0) s = s.slice(at + mark.length);
    else if (strict) return null;
    var raws = s.split(/\r\n|\r|\n/), parts = [], seen = 0;
    for (var i = 0; i < raws.length && seen < 8; i++) {
      var t = trimLine(raws[i]).replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();
      if (!t) { if (parts.length) break; continue; }
      if (/^===\s*page\b/i.test(t)) break;
      seen++;
      if (TITLE_STOP_RE.test(t)) break;
      // "Crochet Mesh Cardigan PAC0129-034206M | April 12, 2026": the name before the code
      t = t.replace(/\s+[A-Z]{2,}\d[\w-]*\b.*$/, '').replace(/\s*\|.*$/, '').trim();
      if (!t || TITLE_SKIP_RE.test(t) || /^\d+$/.test(t)) { if (parts.length) break; continue; }
      if (/\d/.test(t) || /[.:;!?]$/.test(t) || /[,:;]/.test(t) || t.split(' ').length > 6) { if (parts.length) break; return null; }
      // a second line joins only when it carries on the name ("Wheat Stitch" /
      // "Crochet Cardigan"), never a designer's name under it
      if (parts.length && !TITLE_NOUN_RE.test(t)) break;
      parts.push(t);
      if (parts.length >= 3) break;
    }
    if (!parts.length) return null;
    var title = parts.join(' ').replace(/\s+pattern$/i, '').trim();
    if (title.length < 3 || title.length > 60) return null;
    // LOG CABIN PULLOVER -> Log Cabin Pullover
    if (title === title.toUpperCase()) title = title.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    return title;
  }

  /** The words stop mid-instruction (a preposition, an open starred repeat). */
  function instructionOpen(instr) {
    var s = String(instr || '').replace(/\s+$/, '');
    if (!s || GW_TERM_RE.test(s)) return false;
    return (GW_DANGLE_RE.test(s) && !SENTENCE_END_RE.test(s)) || openStar(s);
  }

  // "1 hdc in sp between next 2 hdc. Rep from * to last hdc." (Yarnspirations'
  // hdc-between-stitches fabric): one stitch per space, so a row of P stitches
  // has P - 1 spaces and the row's change is fixed by its two ends
  var BETWEEN_RE = /\bsp\s+between\s+next\s+2\s+(?:hdc|sc|dc|tr|sts?)\b[^*]*\brep(?:eat)?\s+from\s*\*/i;
  var BW_ST = '(?:hdc|sc|dc|tr)';
  var BW_ANY = '(?:hdc|sc|dc|tr|sts?)';

  /**
   * What one row of the "sp between" fabric adds to the row below it, or null
   * when its ends are anything but the forms read here (then no count at all).
   * Row of P stitches: chain-made stitches + head + (P - head spaces - L) +
   * tail, where the repeat runs "to last L" stitches.
   */
  function betweenDelta(instr) {
    var s = String(instr || '').replace(/\s+/g, ' ').toLowerCase();
    // "ch 28 (28-30-30-32-32)" / "next 25 (25-27-...) ch": this size's number
    var bad = false;
    s = s.replace(/(\d+)\s*\(\s*(\d+(?:\s*[-,]\s*\d+)+)\s*\)/g, function (all, a, rest) {
      var list = [num(a)];
      rest.split(/\s*[-,]\s*/).forEach(function (x) { if (num(x) !== null) list.push(num(x)); });
      var v = pickSize(list, CUR_SIZE);
      if (v === null) { bad = true; return all; }
      return String(v);
    });
    if (bad) return null;
    var star = s.indexOf('*');
    if (star < 0) return null;
    var head = s.slice(0, star), rest = s.slice(star + 1);
    var chainN = 0, headN = 0, headSp = 0, m;
    var cre = new RegExp('(\\d+)\\s*' + BW_ST + '\\s+in\\s+(?:the\\s+)?(?:(\\d+)(?:st|nd|rd|th)\\s+ch\\s+from\\s+hook|each\\s+of\\s+(?:the\\s+)?next\\s+(\\d+)\\s+ch|next\\s+ch\\b)', 'g');
    var hc = head;
    while ((m = cre.exec(head)) !== null) {
      chainN += m[3] ? +m[1] * +m[3] : +m[1];
      hc = hc.replace(m[0], ' ');
    }
    var h1 = new RegExp('(\\d+)\\s*' + BW_ST + '\\s+in\\s+(?:the\\s+)?sp\\s+between\\s+first\\s+2\\s+' + BW_ANY + '\\b').exec(hc);
    var h2 = new RegExp(BW_ST + '2tog\\s+over\\s+sp\\s+between\\s+first\\s+2\\s+' + BW_ANY + '\\s+and\\s+next\\s+2\\s+' + BW_ANY + '\\b').exec(hc);
    if (h1) { headN = +h1[1]; headSp = 1; hc = hc.replace(h1[0], ' '); }
    else if (h2) { headN = 1; headSp = 2; hc = hc.replace(h2[0], ' '); }
    // what is left of the head may only be the side tag and the turning chain
    if (/[a-z0-9]/.test(hc.replace(/\((?:rs|ws)\)|\bch\s+\d+\b|\bturn\b|[.,;:]/g, ' ').replace(/\b(?:ch|from|hook)\b/g, ' '))) return null;
    var rr = new RegExp('^\\s*1\\s*' + BW_ST + '\\s+in\\s+(?:the\\s+)?sp\\s+between\\s+next\\s+2\\s+' + BW_ANY + '\\s*[.,;]?\\s*rep(?:eat)?\\s+from\\s*\\*\\s*to\\s+last\\s+(?:(\\d+)\\s+)?' + BW_ANY + '\\s*[.,;]?').exec(rest);
    if (!rr) return null;
    var L = rr[1] ? +rr[1] : 1;
    var tail = rest.slice(rr[0].length);
    var t1 = new RegExp('^\\s*(\\d+)\\s*' + BW_ST + '\\s+in\\s+(?:the\\s+)?last\\s+' + BW_ANY + '\\s*[.,;]?').exec(tail);
    var t2 = new RegExp('^\\s*' + BW_ST + '2tog\\s+over\\s+sp\\s+between\\s+last\\s+2\\s+' + BW_ANY + '\\s+and\\s+last\\s+' + BW_ANY + '\\s*[.,;]?').exec(tail);
    var tailN;
    if (t1 && L === 1) { tailN = +t1[1]; tail = tail.slice(t1[0].length); }
    else if (t2 && L === 2) { tailN = 1; tail = tail.slice(t2[0].length); }
    else return null;
    if (/[a-z0-9]/.test(tail.replace(/\bturn\b|[.,;]/g, ''))) return null;
    return chainN + headN - headSp - L + tailN;
  }

  // A wrapped row: the line below carries the rest of the instruction.
  function looksLikeContinuation(t, cls) {
    if (!t || !cls.note) return false;
    var startsOk = /^[(\[]/.test(t) || /^[a-z]/.test(t) || /^[A-Z]\s*\(/.test(t) ||
      /^(?:inc|sc|hdc|dc|htr|dtr|trtr|ttr|tr|dec|fsc|bbl|puff|sl\s*st|slst)\b/i.test(t) ||
      // "...(sc in next 4 sts," / "2 sc in next st) 5 times...": a wrap can
      // land on the count of a stitch, which reads as a number then a stitch.
      // A line like that with no row marker of its own is always a leftover.
      /^\d+\s*(?:inc|sc|hdc|dc|htr|dtr|trtr|ttr|tr|dec|ch|sl\s*st|slst)\b/i.test(t) ||
      // Red Heart and Coats print the total on the next line, dashed off:
      // "Rnd 1: Ch 3, 15 dc in ring; join..." / "- 16 sts. Fasten off."
      /^[-=]\s*\d+\s*(?:sts?|stitches?|sc|hdc|dc|htr|tr)\b/i.test(t);
    if (!startsOk) return false;
    // must read like instructions, not like prose commentary
    var hasCount = /[(\[]\s*\d+\s*(?:sts?|stitches?|sc|hdc|dc)?\s*[)\]]/i.test(t) || /\|\s*\d+/.test(t) ||
      CLAUSE_TAIL_RE.test(t) || ANGLE_TAIL_RE.test(t) ||
      /^[-=]\s*\d+\s*(?:sts?|stitches?|sc|hdc|dc|htr|tr)\b/i.test(t);
    // The count is often glued to the stitch ("21sc", "3scinc"), which a
    // plain \b would miss - a digit and a letter are both word characters,
    // so there is no boundary in front of the "sc" to anchor to.
    var hasStitch = /\b\d*(?:sc|hdc|dc|htr|dtr|trtr|ttr|tr|inc|dec|ch|sl\s*st|slst|bbl|puff|fsc)\b/i.test(t) ||
      // "Rows 2-24 (...): Ch 1, turn, sc" / "in each st across." - the wrap
      // left the stitch on the line above and only its target below (wave E,
      // crochet-lionbrand-logcabin-pullover: every block row read "~1").
      /\b(?:each|every|next|last|first|remaining|rem)\s+(?:\d+\s+)?sts?\b/i.test(t) ||
      // "...into the skipped st]" / "work across the remaining sts, turn." (wave
      // E, Wheat Stitch Center Back rows 5-6 lost their fill and read 12)
      /^work\s+(?:across|to\s+end|even)\b/i.test(t) ||
      // "...1dc in next st)" / "to end, join with Yarn B at end of" / "final
      // st, turn." and "...join with Yarn D at" / "end of final st, turn." -
      // King Cole's 30-character column cuts every row (wave F: the colour
      // each row ends with was left behind as a loose note).
      /^(?:to\s+end|(?:at\s+(?:the\s+)?)?end\s+of\s+(?:the\s+)?(?:final|last|row|rnd|round))\b/i.test(t) ||
      /^(?:final|last)\s+(?:st|stitch|sts|stitches)\b/i.test(t);
    return hasCount || hasStitch;
  }

  /**
   * opts.size      0-based size index (default 0)
   * opts.sizeCount how many sizes the document names (Project.sizes.length);
   *                a size list of any other length resolves to no count, and
   *                the line says so with `sizeUnresolved: true` (wave F).
   */
  function parse(text, opts) {
    // a craft profile may fill in what the caller left out (knitting reads the
    // document's own size line, because every line of it is multi-size)
    if (PROFILE.parseOpts) opts = PROFILE.parseOpts(text, opts, E);
    var saved = SIZE_COUNT, savedSize = CUR_SIZE, savedNames = DOC_SIZES, savedRun = RUN;
    var savedLc = LENGTH_COUNT, savedLp = LENGTH_PICK;
    // (the options this parse was asked for, for a profile's hooks to read)
    RUN = { opts: opts || null };
    var n = opts && typeof opts.sizeCount === 'number' && opts.sizeCount >= 2 ? Math.floor(opts.sizeCount) : 0;
    SIZE_COUNT = n;
    CUR_SIZE = (opts && typeof opts.size === 'number') ? opts.size : 0;
    DOC_SIZES = (opts && opts.sizes) || null;
    // wave M: the garment length the maker picked (see LENGTH_COUNT)
    LENGTH_COUNT = opts && typeof opts.lengthCount === 'number' && opts.lengthCount >= 2 ? Math.floor(opts.lengthCount) : 0;
    LENGTH_PICK = LENGTH_COUNT && typeof opts.lengthPick === 'number' && opts.lengthPick >= 0 && opts.lengthPick < LENGTH_COUNT ? Math.floor(opts.lengthPick) : -1;
    try {
      return parseBody(text, opts);
    } finally {
      SIZE_COUNT = saved; CUR_SIZE = savedSize; DOC_SIZES = savedNames; RUN = savedRun;
      LENGTH_COUNT = savedLc; LENGTH_PICK = savedLp;
    }
  }

  function parseBody(text, opts) {
    if (text === null || text === undefined) return [];
    var size = (opts && typeof opts.size === 'number') ? opts.size : 0;
    var raws = prepareLines(text);
    var heads = findRunningHeads(raws);
    var groups = PROFILE.findGroups ? PROFILE.findGroups(raws, heads, findGroups, E) : findGroups(raws, heads);
    // wave G: in a booklet of sizes the same advice is printed once per size
    // ("Sometimes it takes a bit of guess work..."), which is not a running
    // head - only a line that tops two pages is.
    if (groups.names.length) heads = findRunningHeads(raws, true);
    var special = findSpecial(raws, size, heads, groups);
    // A bare-number run printed BEFORE the first front-matter heading is a
    // table of contents or a numbered supply list, never rounds (06 #2).
    // Only front matter that really is at the front counts, so a glossary
    // printed at the back of the pattern never disqualifies real rows.
    var frontMatterAt = -1;
    for (var fmi = 0; fmi < raws.length; fmi++) {
      if (FRONT_MATTER_RE.test(trimLine(raws[fmi]))) { frontMatterAt = fmi; break; }
    }
    if (frontMatterAt > raws.length * 0.5) frontMatterAt = -1;
    var lines = [];
    var sections = [];
    var consumed = [];
    var multiSize = false;
    var suggestion = null;
    var suggestionSection = null;
    var group = { entries: [], sawContent: false };

    function openSection(name, makeCount, startLine) {
      var sec = {
        index: sections.length, name: name || '', makeCount: makeCount || 1,
        startLine: startLine, endLine: startLine, rows: 0, maxRow: null,
        lastRow: null, lastRowLine: null, prevCount: null, hasRow: false,
        hasSetup: false, instrRows: 0, parent: pieceParent
      };
      sections.push(sec);
      return sec;
    }

    // "SLEEVES" / "Ribbing: With smaller hook, ch 11." / "Body of Sleeve: Turn
    // work sidewise..." / "Shape Top: 1st row:": a piece heading in capitals
    // whose first block names itself on its own line. The blocks are the
    // piece's - "Sleeves: Ribbing", "Sleeves: Body Of Sleeve" - until the next
    // capitals heading (wave E, Patons: the SLEEVES heading was lost, and with
    // it that the sleeves are made twice).
    var pieceParent = null;
    function adoptParent(i) {
      for (var g = group.entries.length - 1; g >= 0; g--) {
        var en = group.entries[g];
        if (en.used || i - en.line > 3) continue;
        var rawH = trimLine(raws[en.line] || '');
        if (!PIECE_CAPS_RE.test(rawH)) continue;
        en.used = true;
        pieceParent = en.name;
        return;
      }
    }

    function pushHeader(h, line, used) {
      if (group.sawContent) group = { entries: [], sawContent: false };
      // A two-column PDF can print the same heading twice - once as the big
      // display heading over the artwork, once as the label of the column
      // that carries its rounds ("Tail:" / "Tail:"). Two identical headers on
      // neighbouring lines are one part, not two, and left as two the spare
      // entry gets handed to the next unnamed section further down the page.
      var last = group.entries[group.entries.length - 1];
      if (last && !used && line - last.line <= 2 &&
          last.name.toLowerCase() === h.name.toLowerCase()) {
        // whichever copy carries the make-count speaks for both
        if (h.makeCount > last.makeCount) last.makeCount = h.makeCount;
        return;
      }
      group.entries.push({ name: h.name, makeCount: h.makeCount, line: line, used: !!used });
    }

    // an unused part heading printed after the current part's last row
    function pendingHeader() {
      var after = cur.lastRowLine !== null ? cur.lastRowLine : (cur.setupLine !== undefined ? cur.setupLine : -1);
      for (var g = 0; g < group.entries.length; g++) {
        if (!group.entries[g].used && group.entries[g].line > after) return true;
      }
      return false;
    }

    function takeName() {
      for (var g = 0; g < group.entries.length; g++) {
        if (!group.entries[g].used) { group.entries[g].used = true; return group.entries[g]; }
      }
      return null;
    }

    // Open a section for a row at lineIdx, taking the next unused header name
    // and back-dating the section start to that header where possible.
    function openSectionAtRow(lineIdx) {
      var entry = takeName();
      var prev = cur;
      var start = lineIdx;
      if (entry && entry.line < lineIdx) {
        var floor = (prev.lastRowLine === null) ? prev.startLine : prev.lastRowLine + 1;
        start = Math.min(lineIdx, Math.max(entry.line, floor));
      }
      var sec = openSection(entry ? entry.name : '', entry ? entry.makeCount : 1, start);
      // (a profile may say rows never go back into a part opened before this
      // one - knitting: the Front's "3rd row" after a printed pattern skipped
      // its 2nd row is not the Back rib's row 3, nor a panel's row 17 another's)
      if (PROFILE.headerFloor) sectionFloor = sec.index;
      // An unnamed restart is the same piece continuing, so carry the count.
      // (a craft profile may say a named restart is still the same stitches -
      // knitting: a heel turn after its flap, rounds after the flat neck)
      if (!entry) {
        sec.prevCount = prev.prevCount;
        if (PROFILE.carryCount) sec.carried = { count: prev.prevCount, sizes: prev.prevSizes || null };
      }
      else if (PROFILE.carryCount && PROFILE.carryCount(prev, E)) {
        sec.prevCount = prev.prevCount;
        sec.carried = { count: prev.prevCount, sizes: prev.prevSizes || null };
      }
      for (var k = start; k < lineIdx; k++) {
        if (lines[k] && lines[k].section === prev.index) lines[k].section = sec.index;
      }
      return sec;
    }

    // Expected-next-row matching: a row goes to the most recently opened
    // section that expects it; a restart (row 1, or a number already seen)
    // opens a new one; anything else continues the current section.
    function sectionForRow(rowStart, lineIdx, mk) {
      if (!cur.hasRow && cur.lastRow === null) return cur;
      // (a profile may say a part's own foundation takes the rows after it -
      // knitting: the shawl's border, picked up "as Row 1", writes its Row 15
      // while the body above it stopped at Row 14)
      if (PROFILE.setupOwnsRows && cur.hasSetup && !cur.hasRow) return cur;
      // "Rows 1, 3, 5 and 7 (RS)" then "Rows 2, 4, 6 and 8 (WS)": an
      // enumeration interleaves with the one before it (knitting profile)
      if (mk && cur.enumFrom !== undefined && rowStart >= cur.enumFrom - 1 &&
          rowStart <= cur.lastRow + 1 && !(cur.seenRows && cur.seenRows[rowStart])) return cur;
      for (var k = sections.length - 1; k >= sectionFloor; k--) {
        if (sections[k].lastRow !== null && sections[k].lastRow + 1 === rowStart) return sections[k];
      }
      if (rowStart === 1 || (cur.lastRow !== null && rowStart <= cur.lastRow)) return openSectionAtRow(lineIdx);
      return cur;
    }

    // after a FINISHING heading: a new part from the heading on - the prose
    // under it is the finishing's, not the closed part's
    function openAfterFinish(lineIdx) {
      var prev = cur, from = prev.finishLine;
      var sec = openSection(prev.closedByFinish, 1, from);
      for (var k = from; k < lineIdx; k++) {
        if (lines[k] && lines[k].section === prev.index) lines[k].section = sec.index;
      }
      return sec;
    }

    // wave L (crochet-engine): the document says the garment is one piece
    var onePiece = IS_CROCHET && ONE_PIECE_RE.test(String(text || '').replace(/\s+/g, ' '));
    // (a knitting pattern read by the crochet counter gets none of wave L's garment rules that add rows)
    if (RUN && IS_CROCHET) { try { var dh0 = dialectHints(String(text || '')); RUN.docKnit = !!(dh0 && dh0.craft === 'knit'); } catch (eDh) { RUN.docKnit = false; } }
    var cur = openSection('', 1, 0);
    // (rows never go back into a part before this one - see groupStartsSection)
    var sectionFloor = 0;

    for (var i = 0; i < raws.length; i++) {
      var t = trimLine(raws[i]);
      var L = makeLine(i, raws[i]);
      lines.push(L);
      cur.endLine = i;
      L.section = cur.index;

      if (consumed[i]) { L.consumed = true; continue; }
      if (!t) continue;

      // Page scaffolding and assembly prose: they belong to no part, so they
      // never become a line, a header or a note on somebody's last row. The
      // placement pass reads their text straight off `lines`.
      // a new capitals heading (SLEEVES, FINISHING) ends the piece before it
      if (pieceParent && PIECE_CAPS_RE.test(t) && !special.furniture[i] &&
          !(heads && heads[headKey(t)])) pieceParent = null;
      // a FINISHING heading in capitals closes the part above it: rounds
      // worked after it (an outer edging, a sleeve edging) are not that part's
      // (the Bernat lace cardigan's "Outer edging ... Next rnd" ran on as the
      // sleeve top's round 6 once its page was read in column order)
      if (cur.hasRow && FINISH_HEAD_RE.test(t) && !special.furniture[i]) {
        cur.closedByFinish = /^EDGINGS?/.test(t) ? 'Edging' : '';
        cur.finishLine = i;
        // a heading queued above it never names what comes after it
        // (one printed above the closed part's last row - "Shape Top:" over the
        // sleeve top - is that part's; one after it still heads what follows)
        for (var fq = 0; fq < group.entries.length; fq++) {
          if (group.entries[fq].line < (cur.lastRowLine === null ? 0 : cur.lastRowLine)) group.entries[fq].used = true;
        }
      }
      if (special.furniture[i]) {
        L.furniture = true; L.omit = true;
        // wave G: the next size starts - a header queued under the last one
        // never names a part of this one
        if (groups.at[i] !== undefined) {
          L.groupHead = groups.at[i];
          group = { entries: [], sawContent: false };
          pieceParent = null;
          // a profile may say a group is a pattern of its own (knitting's
          // ebooks): nothing after its heading continues the part before it
          if (PROFILE.groupStartsSection && (cur.hasRow || cur.hasSetup)) {
            cur = openSection('', 1, i);
            L.section = cur.index;
          } else if (PROFILE.groupStartsSection && !cur.name && cur.index === 0) {
            // (the document's first group: its part starts at its heading, so
            // the part is that group's - a book's front matter is no pattern's)
            cur.startLine = i;
          }
          if (PROFILE.groupStartsSection) sectionFloor = cur.index;
        }
        continue;
      }
      if (special.assembly[i]) { L.assembly = true; L.omit = true; continue; }

      // Front matter closes the cover page: whatever title the not-yet-started
      // first section is carrying is a document title, not a part name.
      if (!cur.hasRow && FRONT_MATTER_RE.test(t)) {
        cur.name = ''; cur.makeCount = 1; cur.startLine = i;
        cur.titleGroup = null; cur.titleEntry = null;
        group = { entries: [], sawContent: false };
        continue;
      }

      var cls = classify(t, size, heads, nextLine(raws, i));
      // "...across back neck edge, 17 (17-17-27-" / "38-38) sc across ...": the
      // rest of a size list the line above left open is never a bare row "38-38)"
      if (cls.marker && cls.marker.bare && i > 0 && /^\d+(?:\s*[-,]\s*\d+)*\s*\)/.test(t) &&
          /\(\s*\d[\d\s,-]*[-,]\s*$/.test(trimLine(raws[i - 1] || ''))) cls = { note: true };
      // Phantom rows from bare numbers (06 #2) and from wrapped size lists
      // (03 #4): both need the context this loop has and detectMarker does
      // not, so they are demoted to notes here.
      if (cls.marker && cls.marker.bare &&
          (i < frontMatterAt || bareIsStray(raws, i, cls.marker, cur))) {
        cls = { note: true };
      }
      // "88 (88-92-92-96-96) hdc at end of" / "6th row." - a sentence that
      // wrapped onto a row name is a reference to that row, not the row
      // (wave E: crochet-caron-cuff-cardigan split its body in two at a
      // phantom "6th row").
      // ...and so is "missed 5 sts in" / "Row 120, 1dc in..." (King Cole
      // Festival: two phantom one-row parts at rows 120 and 154).
      if (cls.marker && WRAPPED_REF_RE.test(prevText(raws, i))) {
        cls = { note: true };
      }
      var prefixLen = 0;
      var isRow = false, isSetup = false;

      if (cls.photo) { L.photo = true; continue; }

      if (cls.header) {
        // A heading over an abbreviation table is front matter: it closes the
        // cover page exactly like FRONT_MATTER_RE above and names nothing.
        if (looksLikeGlossary(raws, i)) {
          if (!cur.hasRow) {
            cur.name = ''; cur.makeCount = 1; cur.startLine = i;
            cur.titleGroup = null; cur.titleEntry = null;
          }
          group = { entries: [], sawContent: false };
          continue;
        }
        L.kind = 'header';
        // A different design in the same file: start the row counter again so
        // the ebook's ten patterns are ten parts, not one long one (06 #15).
        if ((cur.hasRow || cur.hasSetup) && isDesignStart(raws, i)) {
          group = { entries: [], sawContent: false };
          cur = openSection(cls.header.name, cls.header.makeCount, i);
          pushHeader(cls.header, i, true);
          cur.titleGroup = group;
          cur.titleEntry = group.entries[0] || null;
          L.section = cur.index;
          continue;
        }
        pushHeader(cls.header, i, false);
        // A section that has not started yet takes its name from the newest
        // header group, so the header closest before the first row wins over
        // a cover title or a chapter heading further up. Inside the group the
        // FIRST entry wins, because a group of headers is a queue on a
        // two-column page ("Arms (Make 2)" / "Ears (Make 2)" with a column of
        // rows each). The pattern-title case ("Little Panda" directly above
        // "Body") is corrected after the loop, once we know whether the entry
        // below was ever claimed - see "pattern title" below.
        // ...and a section that has already started keeps the name it was
        // given: a heading printed in the middle of its rounds is the
        // pattern's own title set over the artwork, not a rename. A
        // foundation row counts as started even though it is not numbered.
        if (!cur.hasRow && !cur.hasSetup) {
          var first = group.entries[0];
          cur.name = first.name;
          cur.makeCount = first.makeCount;
          cur.startLine = first.line;
          first.used = true;
          cur.titleGroup = group;
          cur.titleEntry = first;
        }
        continue;
      }

      if (cls.marker) {
        // knitting: a part heading over rows that carry on the numbering (BODY
        // after the yoke's "Next rnd") starts the part
        if (PROFILE.headerStartsPart && (cur.hasRow || cur.hasSetup) && pendingHeader()) cur = openSectionAtRow(i);
        // "Heel turn Row 1 (RS): ..." - a profile's marker may carry the name
        // of the part it starts (knitting)
        if (cls.marker.label && cls.marker.row === 1) {
          pushHeader({ name: cls.marker.label, makeCount: 1 }, i, false);
        }
        // a profile may say the numbering goes on from the rows before it
        // (knitting: "Sizes XL, 2/3XL and 4/5XL only:" / "1st rnd: ..." in the
        // middle of the yoke is round 33, not a new round 1)
        if (PROFILE.rowOffset) {
          var rOff = PROFILE.rowOffset(cur, cls.marker, i, E);
          if (rOff > 0) {
            var mk0 = cls.marker, mk1 = {};
            for (var mkk in mk0) if (Object.prototype.hasOwnProperty.call(mk0, mkk)) mk1[mkk] = mk0[mkk];
            mk1.row = mk0.row + rOff; mk1.rowEnd = mk0.rowEnd + rOff; mk1.rowOffset = rOff;
            if (mk0.rowList) mk1.rowList = mk0.rowList.map(function (r) { return r + rOff; });
            cls.marker = mk1;
          }
        }
        if (cur.closedByFinish !== undefined && cur.closedByFinish !== false) cur = pendingHeader() ? openSectionAtRow(i) : openAfterFinish(i);
        // wave L (crochet-engine): a garment worked in one piece ("Cardigan is
        // worked side to side in 1 piece") restarts its "1st row" under a
        // shaping heading ("Shape sleeve: 1st row: (RS)."): the same piece goes
        // on, so the numbering goes on and the heading is a section inside it
        if (IS_CROCHET && onePiece && cur.onePieceOff && cls.marker.row > 1 && !cls.marker.rowOffset &&
            cls.marker.row + cur.onePieceOff === Math.max(cur.lastRow || 0, cur.repeatEnd || 0) + 1) {
          // ("2nd row:" after the restarted "1st row" goes on the same way)
          var qm0 = cls.marker, qm1 = {}, qOff = cur.onePieceOff;
          for (var qmk in qm0) if (Object.prototype.hasOwnProperty.call(qm0, qmk)) qm1[qmk] = qm0[qmk];
          qm1.row = qm0.row + qOff; qm1.rowEnd = qm0.rowEnd + qOff; qm1.rowOffset = qOff;
          if (qm0.rowList) qm1.rowList = qm0.rowList.map(function (r) { return r + qOff; });
          cls.marker = qm1;
        }
        if (IS_CROCHET && onePiece && cur.hasRow && cls.marker.row === 1 && !cls.marker.rowOffset) {
          var shapeEntries = [];
          var shAfter = cur.lastRowLine !== null ? cur.lastRowLine : -1;
          var shOk = true;
          for (var sg = 0; sg < group.entries.length; sg++) {
            var se = group.entries[sg];
            if (se.used) continue;
            if (SHAPE_HEAD_RE.test(se.name)) shapeEntries.push(se);
            else if (se.line > shAfter) shOk = false;
          }
          // (only when the rows before it are all known: a repeat whose
          // times could not be read leaves the numbering unknowable)
          for (var sk2 = (cur.lastRowLine === null ? 0 : cur.lastRowLine); shOk && sk2 < lines.length; sk2++) {
            var sl2 = lines[sk2];
            if (!sl2 || sl2.section !== cur.index || sl2.kind !== 'repeat' || sl2.consumed) continue;
            if (!(sl2.repeatTimes >= 1) && !(sl2.repeatUntil >= 1) && !STRETCH_TEXT_RE.test(trimLine(sl2.text)) &&
                !(cur.repeatEnd > (cur.lastRow || 0))) shOk = false;
          }
          if (shOk && (shapeEntries.length || cur.onePiece)) {
            var pOff = Math.max(cur.lastRow || 0, cur.repeatEnd || 0);
            var pm0 = cls.marker, pm1 = {};
            for (var pmk in pm0) if (Object.prototype.hasOwnProperty.call(pm0, pmk)) pm1[pmk] = pm0[pmk];
            pm1.row = pm0.row + pOff; pm1.rowEnd = pm0.rowEnd + pOff; pm1.rowOffset = pOff;
            if (pm0.rowList) pm1.rowList = pm0.rowList.map(function (r) { return r + pOff; });
            cls.marker = pm1;
            shapeEntries.forEach(function (se2) { se2.used = true; });
            cur.onePiece = true;
            cur.onePieceOff = pOff;
          }
        }
        cur = sectionForRow(cls.marker.row, i, cls.marker);
        L.row = cls.marker.row; L.rowEnd = cls.marker.rowEnd; L.kind = 'row';
        if (cls.marker.rowList) {
          L.rowList = cls.marker.rowList.slice();
          if (cur.enumFrom === undefined) cur.enumFrom = L.row;
        }
        prefixLen = t.length - cls.marker.rest.length;
        isRow = true;
      } else if (cls.repeat) {
        L.kind = 'repeat';
        // "Repeat Row 2 until work measures / 10 inches long, approx. 44
        // rows." - the clause that carries the target wraps in a narrow
        // column, so read the repeat off the joined sentence. The following
        // lines are NOT consumed: they stay notes, exactly as before.
        var rt = t;
        var joined4 = [];
        for (var j4 = i + 1, g4 = 0; g4 < (PROFILE.joinRepeatWraps && PROFILE.repeatWrapLimit || 2) && j4 < raws.length &&
             (!SENTENCE_END_RE.test(rt) || /\bapprox(?:imately)?\.\s*$/i.test(rt) ||
              (PROFILE.joinRepeatWraps && TOTAL_LINE_RE.test(trimLine(raws[j4] || '')))); j4++) {
          var ct4 = trimLine(raws[j4]);
          if (!ct4 || isFurniture(ct4)) continue;
          var c4 = classify(ct4, size, heads);
          if (c4.marker || c4.header || c4.setup || c4.nameRow) break;
          if (PROFILE.joinRepeatWraps && (c4.nextRow || c4.repeat)) break;
          // (knitting, wave L: "...9 times more. (64 sts)" is a finished sentence)
          if (PROFILE.joinRepeatWraps && /[.!?]\s*\(\s*\d+(?:\s*\([^)]*\)|\s*[,\-]\s*\d+)*\s*(?:sts?|stitches)\s*\)\s*$/i.test(rt)) break;
          rt = rt + ' ' + ct4;
          joined4.push(j4);
          g4++;
        }
        // (knitting: up to PROFILE.repeatWrapLimit lines - a narrow column)
        // knitting: the total and the rest of the sentence wrap onto the next
        // printed line(s); they are this repeat's, so they join it
        if (PROFILE.joinRepeatWraps && joined4.length) {
          for (var q4 = 0; q4 < joined4.length; q4++) consumed[joined4[q4]] = true;
          t = rt; L.text = rt;
        }
        // (a profile may count the rows a repeat added as written: "Knit 5
        // rnds even" then "Rep last 6 rnds" reaches back over them)
        var lastR = cur.lastRow;
        if (PROFILE.repeatsAddRows && cur.repeatEnd > (lastR || 0)) lastR = cur.repeatEnd;
        var rp = resolveRepeat(detectRepeat(rt, size) || cls.repeat, lastR);
        // "Rep 3rd Rnd 3 times" AFTER the 3rd round is written: three more
        // rounds, so round 3 is worked four times in all - the Stylecraft
        // hood's tension box ("6 rnds to 16cm") says so. `times` counts every
        // working of the block, the way "3 times more" -> 4 already does, so
        // the repeat the app offers (rows 3-3 x 4) and the rows the piece runs
        // to (6) finally agree (wave E, coordinator's app-shell walk-through).
        if (rp.times >= 1 && !rp.more && rp.endRow !== null && lastR !== null &&
            rp.endRow <= lastR) {
          rp.times += 1;
          rp.more = true;
        }
        if (!suggestion && rp.startRow !== null) { suggestion = rp; suggestionSection = cur.index; }
        // "Rep Row 2 until the blanket measures 59"" / "Repeat Rows 5-8 until
        // there are a total of 25 Rows": a repeat with no row number of its own
        // stands for every row after the part's last written one. Where that is
        // cannot be known here - in a de-interleaved two-column PDF the
        // sentence is printed ABOVE the rows it repeats (the cardigan) - so the
        // rows it covers are filled in after the loop.
        if (rp.startRow !== null && rp.endRow !== null) {
          L.repeatOf = refRange(rp.startRow, rp.endRow);
          if (L.repeatOf) {
            L.repeatTimes = rp.times;
            L.repeatMore = !!rp.more;
            L.repeatUntil = rp.untilRows;
            // "until it measures 59"" - turned into rows after the loop, where
            // the gauge and the rows being repeated are both known. `repeatRec`
            // is the same record summary() offers as a suggestion, so resolving
            // the length fills that in too.
            L.repeatLength = rp.untilLength;
            L.repeatRec = rp;
            // A repeat in the MIDDLE of a piece: "Rep last 2 rows 11 times
            // more." / "Repeat Rows 5-8 until there are a total of 24 Rows."
            // then "Next 6 rows:" / "Next Row:". The rows it adds are known
            // now when it counts them, and an unnumbered row after it comes
            // after them (wave E: the Caron cardigan's "Next 6 rows" were
            // numbered 3-8 on top of the repeat's own rows 3-24, and the
            // Wheat Stitch cardigan's closing "Next Row" was row 9, not 25).
            if (lastR !== null && rp.endRow <= lastR) {
              var blk = rp.endRow - rp.startRow + 1, rEnd = null;
              if (rp.untilRows !== null && rp.untilRows > lastR && !rp.untilLength) {
                rEnd = rp.untilRows;
              } else if (rp.times >= 1 && !rp.untilLength) {
                rEnd = lastR + (rp.times - (rp.more ? 1 : 0)) * blk;
                // wave L (crochet-engine): "Rep last 2 rows 2 times more, then 1st
                // row once." - one more row, the block's first (Patons V-neck:
                // the "Next 2 rows" were one row early)
                var thn = IS_CROCHET ? /\bthen\s+(?:work\s+)?(?:the\s+)?(\d+)(?:st|nd|rd|th)\s+(?:row|rnd|round)\s+once\b/i.exec(rt) : null;
                if (thn && blk >= 2 && L.repeatOf && +thn[1] === 1 && rp.startRow === L.repeatOf[0]) {
                  rEnd += 1;
                  L.repeatThenOnce = true;
                }
              }
              L.repeatAfter = lastR;
              // Wave F (03 #5): "Cont even in pat until work from beg measures
              // 13"" in the middle of a piece, after a repeat, with no tension
              // line for the piece. The document's gauge (Caron: 10 rows = 4")
              // puts 13" at ~32 rows FROM THE BEGINNING - and the beginning is
              // the foundation of the Cardigan block, eight rows before this
              // section's own "1st row", which a section cannot see. So the
              // rows are not renumbered off a guess; the rows after the tape
              // sentence keep their count from the last counted row and carry
              // `approxRow` (the app shows "≈"), and the sentence carries the
              // gauge's reading (`lengthEstimate`) for the "why" sheet.
              if (rEnd === null && rp.untilLength && rp.lastCount !== null) {
                var lenG = null;
                try {
                  var lenHints = dialectHints(String(text));
                  if (PROFILE.rowHeights !== false && !(lenHints && lenHints.craft === 'knit')) lenG = gauge(text, cur.name || undefined) || gauge(text);
                } catch (eLen) { lenG = null; }
                var lenRpu = lenG ? rowsPerUnit(lenG, rp.untilLength.unit) : null;
                L.lengthEstimate = {
                  value: rp.untilLength.value, unit: rp.untilLength.unit,
                  rows: lenRpu > 0 ? Math.round(rp.untilLength.value * lenRpu) : null,
                  gauge: lenG && lenG.source ? lenG.source : null,
                  fromStart: /\bfrom\s+(?:the\s+)?beg(?:inning)?\b/i.test(rt)
                };
                cur.approxAfter = true;
                // (when rows are written after it, it owns no rows of its own:
                // see the repeat pass after the loop)
              }
              if (rEnd !== null && rEnd > lastR && rEnd - lastR <= ROW_TARGET_MAX) {
                cur.repeatEnd = rEnd;
              }
            }
          }
        }
        // wave L (crochet-engine): the count the piece stands on after the
        // repeat is the rows' own change times the workings, else unknown -
        // never the last written row's (a shaping repeat moved it on)
        if (IS_CROCHET) {
          L.prevCount = cur.prevCount === undefined ? null : cur.prevCount;
          cur.prevCount = crochetRepeatEnd(lines, cur, L, rp, t);
        }
      } else if (cls.nextRow) {
        if (PROFILE.headerStartsPart && (cur.hasRow || cur.hasSetup) && pendingHeader()) { cur = openSectionAtRow(i); L.section = cur.index; }
        else if (cur.closedByFinish !== undefined && cur.closedByFinish !== false) { cur = pendingHeader() ? openSectionAtRow(i) : openAfterFinish(i); L.section = cur.index; }
        L.row = Math.max(cur.lastRow === null ? 0 : cur.lastRow, cur.repeatEnd || 0) + 1;
        L.rowEnd = L.row + (cls.nextRow.span || 1) - 1;
        // after an unresolved "until it measures ..." the count is ours (≈)
        if (cur.approxAfter) L.approxRow = true;
        L.kind = 'row';
        prefixLen = t.length - cls.nextRow.rest.length;
        isRow = true;
      } else if (cls.setup) {
        // (a profile may say a new heading over a second start is a new part
        // even before any row - knitting prose: "BACK AND FRONT" / "= 92 sts."
        // then "SLEEVES" / "Transfer sleeve sts ... = 34 sts.")
        if (cur.hasRow || (PROFILE.headerFloor && cur.hasSetup && pendingHeader())) cur = openSectionAtRow(i);
        L.row = 0; L.rowEnd = 0; L.kind = 'setup';
        // A line that says "Setup row:" in so many words starts the section;
        // a counted line guessed into a setup further down does not (a
        // materials list - "Hook size: 2-3" - reads as one).
        cur.hasSetup = true; cur.setupLine = i;
        if (cur.lastRow === null) cur.lastRow = 0;
        prefixLen = t.length - cls.setup.rest.length;
        isSetup = true;
      } else if (cls.nameRow) {
        adoptParent(i);
        var nrPrev = null;
        if (cur.hasRow || cur.name) { nrPrev = cur; cur = openSection(cls.nameRow.name, cls.nameRow.makeCount, i); }
        else { cur.name = cls.nameRow.name; cur.makeCount = cls.nameRow.makeCount; cur.parent = pieceParent; }
        // "FIRST SQUARE: With CA, ch 4; join with a sl st to form a ring." is
        // followed by "Rnd 1:", so it is the setup for round 1, not round 1
        // itself - otherwise the part is cut in two, a 1-row stub and a 6-row
        // remainder (crochet-redheart-persian-tiles). The opening sentence
        // usually wraps, so look past its continuation lines.
        if (firstMarkerRowAhead(raws, i) === 1) cls.nameRow.foundation = true;
        if (cls.nameRow.foundation) {
          L.row = 0; L.rowEnd = 0; L.kind = 'setup';
          cur.hasSetup = true; cur.setupLine = i;
          if (cur.lastRow === null) cur.lastRow = 0;
          isSetup = true;
        } else {
          L.row = 1; L.rowEnd = 1; L.kind = 'row';
          isRow = true;
          // a craft profile may say the named part goes on with the same
          // stitches (knitting: "Foot: Work even in patt until ...")
          if (nrPrev && PROFILE.carryCount && PROFILE.carryCount(nrPrev, E)) {
            cur.prevCount = nrPrev.prevCount;
            cur.carried = { count: nrPrev.prevCount, sizes: nrPrev.prevSizes || null };
          }
        }
        prefixLen = cls.nameRow.prefixLen;
      } else {
        L.kind = 'note';
      }

      L.section = cur.index;
      if (!COLOUR_NOTE_RE.test(t)) group.sawContent = true;

      // wave G: a piece begun in the round that goes on in rows - the bee's
      // wings: "Now instead of crocheting in the round, we are going to be
      // crocheting in 'rows'." then "3. Ch1, turn (flip project), ...". From
      // the first turned row after that sentence every row is a row.
      if (L.kind === 'note' && ROWS_SWITCH_RE.test(t)) cur.switchRows = true;
      if (isRow && !cur.inRows && cur.switchRows && /\bturn\b/i.test(t) && !MODE_JOIN_RE.test(t)) {
        cur.inRows = true;
      }
      if (isRow && cur.inRows) L.workedIn = 'rows';

      // --- wrapped rows: merge the continuation lines into this one -------
      var lastIdx = i;
      if (isRow || isSetup) {
        var guard = 0, j2 = i + 1, gwLimit = 0;
        while (guard < Math.max(PROFILE.wrapLimit || 3, gwLimit) && j2 < raws.length) {
          var ct = trimLine(raws[j2]);
          // wave L (crochet-engine): a garment row the PDF wrapped mid-instruction
          // ("1st row: (RS). Ch 2. 2 hdc in sp between first 2 hdc." / "*1 hdc in sp
          // between next 2 hdc." / "Rep from * to last hdc. 2 hdc in last" / "hdc.
          // Turn.") is one row: joined until it turns, then its own count line
          // ("88 (...) hdc rem."). Crochet only (a profile with its own `continues`
          // keeps its rules). Caron Shape Sleeve row 1 read "≈ 2" off its first line.
          if (IS_CROCHET && ct && garmentWrap(t.slice(prefixLen), ct) &&
              (classify(ct, size, heads).note || (GW_ROWREF_RE.test(ct) && /\bat\s+end\s+of\s*$/i.test(t)) ||
               // wave M: "working over the ch-3 of" / "Rnd 3, 3 dc into ch-3 space of Rnd 2": a
               // round named mid-sentence, not a new round (it is one already worked)
               (/\b(?:of|in|into|from|over)\s*$/i.test(t) && /^(?:rnd|row|round)\s+(\d+)\s*,/i.test(ct) &&
                L.row >= 2 && +/^(?:rnd|row|round)\s+(\d+)/i.exec(ct)[1] < L.row))) {
            gwLimit = guard + 12;
            t = t.replace(/\s+$/, '') + (/[a-z]-$/i.test(t.replace(/\s+$/, '')) && /^\d/.test(ct) ? '' : ' ') + ct;
            consumed[j2] = true;
            lastIdx = j2;
            j2++; guard++;
            continue;
          }
          // "...Turn. 5 (5-5-6-" / "6-7) shells.": the line broke inside a
          // size list, so the next line is the rest of it whatever it looks
          // like (wave E, crochet-bernat-lace-cardigan SLEEVES).
          // ...and Lion Brand's comma lists do the same: "work 20 (22," /
          // "24, 26, 28, 30) sc evenly spaced ...".
          var hanging = unclosedBracket(t) && /\d\s*[-,]\s*$/.test(t) &&
            /^\d[\d.,\/½\s-]*\)/.test(ct);
          // "Rows 43 - 44 Repeat Rows 35 -" / "36 joining with Yarn G..." and
          // "Rows 127 - 128 Repeat Rows" / "123 - 124, at end of...": the
          // row numbers a back-reference names wrapped (wave E, King Cole
          // Festival re-worked row 35 twice and lost rows 127-128).
          if (!hanging && /\b(?:rows?|rnds?|rounds?)(?:\s*\d+\s*-)?\s*$/i.test(t) && /^\d/.test(ct)) {
            hanging = true;
          }
          // "Row 8 Repeat Row 6 joining with" / "Yarn C at end of row." - the
          // yarn the row changes to wrapped away from its verb (wave F).
          if (!hanging && /\b(?:with|join(?:ing)?|using|change\s+to|changing\s+to)\s*$/i.test(t) &&
              /^(?:yarn|colou?r)\s+[A-Z]\b/i.test(ct)) {
            hanging = true;
          }
          // "... join and turn. | 58 (58, 62, 64, 66)" / "(68, 72, 72, 74) sts":
          // a size list's second bracket group wrapped onto the next line, so
          // the row read five sizes of nine (wave F, Wheat Stitch Sleeves).
          if (!hanging && /\d+\s*\(\s*\d+(?:\s*[,-]\s*\d+)+\s*\)\s*$/.test(t) &&
              /^\(\s*\d+(?:\s*[,-]\s*\d+)+\s*\)/.test(ct)) {
            hanging = true;
          }
          // "...ch 1, sc in same dc, ch" / "2, skip next 2 dc, ** (sc, ch 2,
          // sc) ...": the line broke between a chain and its length (wave E,
          // Persian Tiles Border Rnd 2 read "= 1" off its first line alone).
          if (!hanging && /(?:^|[\s,;])(?:ch|chain|sk|skip|miss)\s*$/i.test(t) && /^\d+\b/.test(ct) &&
              classify(ct, size, heads).note) {
            hanging = true;
          }
          // "Divide for armholes: Next row:" with the instruction on the line
          // below - a marker with nothing after it takes the next plain line.
          if (!hanging && guard === 0 && ct &&
              !t.slice(prefixLen).replace(/^\s*\(?\s*(?:rs|ws)\s*\)?\s*[.:]?/i, '').trim()) {
            hanging = !!classify(ct, size, heads).note;
          }
          // a profile may say the line stops mid-sentence ("Place marker (pm) and")
          if (!hanging && PROFILE.hangs && ct && PROFILE.hangs(t, ct, E) && classify(ct, size, heads).note) hanging = true;
          if (!hanging && !/,\s*$/.test(t) && findExplicit(t.slice(prefixLen))) break;
          if (!hanging && !(PROFILE.continues ? PROFILE.continues(ct, classify(ct, size, heads), t, E)
                                                 : looksLikeContinuation(ct, classify(ct, size, heads)))) break;
          t = t.replace(/\s+$/, '') + ' ' + ct;
          consumed[j2] = true;
          lastIdx = j2;
          j2++; guard++;
        }
        if (lastIdx !== i) L.text = t;
      }

      // --- explicit count -----------------------------------------------
      var expl = findExplicit(t.slice(prefixLen));
      // wave M: "SQUARES 1 (2, 3, ... 10)" names the colour sequences of a set
      // of squares: no count and no sizes (the AllFree granny offered "Size 1 ... 10")
      if (expl && IS_CROCHET && /^\s*(?:squares?|motifs?|blocks?|hexagons?|colou?r\s*ways?|colou?r\s+sequences?)\s+\d+\s*\(\s*\d+(?:\s*,\s*\d+)+\s*\)\s*:?\s*$/i.test(t)) expl = null;
      var body = t;
      if (expl) {
        expl.start += prefixLen; expl.end += prefixLen;
        L.sizes = expl.sizes.length > 1 ? expl.sizes : null;
        L.stitches = pickSize(expl.sizes, size);
        if (expl.sizes.length > 1) multiSize = true;
        if (!sizeListFits(expl.sizes)) L.sizeUnresolved = true;
        else if (isLengthList(expl.sizes)) L.forLength = LENGTH_PICK;   // wave M: the picked length's number
        if (expl.start > prefixLen) body = t.slice(0, expl.start);
        // text right after the count that is really a note on this row
        var after = TRAILING_NOTE_RE.exec(t.slice(expl.end));
        if (after) {
          var nt = after[1].replace(/\s+/g, ' ').replace(/\s+\./g, '.').trim();
          if (nt) L.notes.push(nt);
        }
      }

      // wave L (crochet-engine): "Rep last 2 rows 11 times more." / "64
      // (64-68-68-72-72) hdc. Place first set of markers ...": the total under
      // a repeat is what the repeat ends on
      if (IS_CROCHET && L.kind === 'note' && L.stitches !== null && !L.sizeUnresolved && REPEAT_TOTAL_RE.test(t)) {
        for (var rq0 = lines.length - 2; rq0 >= 0; rq0--) {
          var pq = lines[rq0];
          if (pq.consumed || !trimLine(pq.text) || pq.omit || pq.photo) continue;
          if (pq.kind === 'repeat' && pq.section === cur.index) {
            pq.printedEnd = L.stitches;
            cur.prevCount = L.stitches;
            L.repeatTotal = true;
          }
          break;
        }
      }

      // "Row 1 (RS): ... work 20 (22, 24, 26, 28, 30) sc evenly spaced along
      // bottom edge of First Block, and 10 (...) sc along right side edge of
      // Second Block (for a total of 30 (32, 34, 38, 40, 42) sc)." - the pick-up
      // counts come first and the row's own total last, a few lines down
      // (wave E, crochet-lionbrand-logcabin-pullover: every block read 20).
      // (a profile may say its lines are whole sentences already: knitting prose)
      if ((isRow || isSetup) && !L.sizeUnresolved && !(PROFILE.wholeLines && PROFILE.wholeLines(E)) && (!SENTENCE_END_RE.test(t) || TOTAL_OF_RE.test(t))) {
        var tot = totalOfAhead(raws, lastIdx, size, heads, t);
        if (tot) {
          for (var jt = lastIdx + 1; jt <= tot.line; jt++) {
            var ctt = trimLine(raws[jt]);
            if (ctt) t = t.replace(/\s+$/, '') + ' ' + ctt;
            consumed[jt] = true;
          }
          lastIdx = tot.line;
          L.text = t;
          L.sizes = tot.sizes.length > 1 ? tot.sizes : null;
          L.stitches = pickSize(tot.sizes, size);
          if (tot.sizes.length > 1) multiSize = true;
          if (!sizeListFits(tot.sizes)) L.sizeUnresolved = true;
          else if (isLengthList(tot.sizes)) L.forLength = LENGTH_PICK;
        }
      }

      if ((isRow || isSetup) && L.stitches === null && !L.sizeUnresolved && !(PROFILE.wholeLines && PROFILE.wholeLines(E))) {
        var cont = continuationCount(raws, lastIdx) ||
          strandedCount(raws, lastIdx, t, size, heads);
        if (cont) {
          L.sizes = cont.sizes.length > 1 ? cont.sizes : null;
          L.stitches = pickSize(cont.sizes, size);
          if (cont.sizes.length > 1) multiSize = true;
          if (!sizeListFits(cont.sizes)) L.sizeUnresolved = true;
          else if (isLengthList(cont.sizes)) L.forLength = LENGTH_PICK;
          // The lines between the row and its stranded total are the rest of
          // the row's instruction, so they join it rather than being left
          // behind as notes that the attachment pass then hangs on the NEXT
          // row (wave E: crochet-fish round 7 - the tail fin and both side
          // fins - used to turn up as notes under round 8).
          if (cont.line > lastIdx) {
            for (var jm = lastIdx + 1; jm <= cont.line; jm++) {
              var cm = trimLine(raws[jm]);
              if (cm) t = t.replace(/\s+$/, '') + ' ' + cm;
              consumed[jm] = true;
            }
            lastIdx = cont.line;
            L.text = t;
          }
        }
      }

      // A foundation that is not numbered: "Ch 100." / "Ch 107 (119-131-143-
      // 167-191)." (every Yarnspirations one-piece opens this way, and without
      // it row 1 had nothing to count its "1 dc in each ch to end" from), and
      // "MR with 6 sc." / "MR with 6 sc in Green." (the turtle's magic ring is
      // a real round of 6 before its Rnd 1 of 12). Before row 1 of a section
      // it is the setup; after a finished section it is the setup of the next
      // one when Row/Rnd 1 follows within a few lines (wave E).
      var fnd = null;
      if (!isRow && !isSetup && L.kind === 'note' && L.stitches === null) {
        var fmr = MR_ONLY_RE.exec(t);
        var fch = fmr ? null : CHAIN_ONLY_RE.exec(t);
        if (fmr) fnd = [num(fmr[1])];
        else if (fch) {
          fnd = [num(fch[1])];
          if (fch[2]) fch[2].split(/\s*[,-]\s*/).forEach(function (x) { if (num(x) !== null) fnd.push(num(x)); });
        }
        if (fnd && cur.hasRow && firstMarkerRowAhead(raws, i) !== 1) fnd = null;
      }
      if (fnd) {
        if (cur.hasRow) { cur = openSectionAtRow(i); L.section = cur.index; }
        L.sizes = fnd.length > 1 ? fnd : null;
        L.stitches = pickSize(fnd, size);
        if (fnd.length > 1) multiSize = true;
        if (!sizeListFits(fnd)) L.sizeUnresolved = true;
        else if (isLengthList(fnd)) L.forLength = LENGTH_PICK;
      }

      // A counted line before row 1 of the section is a setup/foundation row.
      if (!isRow && !isSetup && L.kind === 'note' && (L.stitches !== null || L.sizeUnresolved) && !cur.hasRow &&
          (!PROFILE.setupFromNote || PROFILE.setupFromNote(t, E))) {
        L.kind = 'setup'; L.row = 0; L.rowEnd = 0; isSetup = true;
        if (cur.lastRow === null) cur.lastRow = 0;
      }

      // --- computed count -----------------------------------------------
      if (isRow || isSetup) {
        var instr = body.slice(Math.min(prefixLen, body.length));
        L.prevCount = (cur.prevCount === undefined) ? null : cur.prevCount;
        // "Rnds 4-15: rep Rnd 3" / "Rows 6-46: rep rows 4 and 5" / "as Row 2":
        // the row has no words of its own, so it is counted from the row it
        // points at rather than from evaluate(), which reads it as prose.
        var refs = isRow ? backRefRows(instr, L.row) : null;
        // (a row renumbered on from the rows before it - "Sizes XS/S, M, L and XL
        // only:" / "1st row: ..." / "3rd row: As 1st row." as rows 7 and 9 - points
        // at the rows as printed: row 7, not row 1)
        if (refs && isRow && cls.marker && cls.marker.rowOffset > 0) {
          var rShift = cls.marker.rowOffset;
          if (refs.every(function (r) { return r + rShift < L.row; })) refs = refs.map(function (r) { return r + rShift; });
        }
        if (refs) {
          L.repeatOf = refs;
          L.repeatFrom = L.row;
          L.repeatTo = L.rowEnd;
          L.counts = repeatCounts(lines, cur.index, refs, cur.prevCount,
            L.row, L.rowEnd, L.stitches);
          L.computed = L.counts ? L.counts[L.counts.length - 1] : null;
        } else if (L.sizeUnresolved) {
          // The printed list is not one number per size (see SIZE_COUNT), so
          // there is nothing honest to work the row out from either.
          L.computed = null;
        } else if (IS_CROCHET && BETWEEN_RE.test(instr)) {
          // wave L (crochet-engine): "1 hdc in sp between next 2 hdc" rows are
          // worked out by their own rule, or not at all (never a half reading)
          var bwd = betweenDelta(instr);
          L.rowDelta = bwd;
          L.computed = bwd !== null && cur.prevCount >= 4 ? cur.prevCount + bwd : null;
        } else if (IS_CROCHET && instructionOpen(instr)) {
          // the words stop mid-instruction: no count from half a row
          L.computed = null;
        } else if (IS_CROCHET && (cur.prevCount === null || cur.prevCount === undefined) && isRow &&
                   /\brep(?:eat)?\s+from\s*\*[^.;]*\b(?:around|across|to\s+end)\b|\b(?:in\s+each\s+st|sts?)\s+around\b|\b(?:in|between)\s+(?:each|spaces?\s+between\s+each)\b[^.;]*\bto\s+(?:the\s+)?(?:last|end)\b/i.test(instr) &&
                   !/\b(?:mr|magic|ring|circle)\b/i.test(instr)) {
          // "...rep from * around" with no count to go round: the words alone
          // say how a round is worked, not how many stitches it has (the hex
          // socks' leg round read ≈ 7)
          L.computed = null;
        } else {
          L.computed = evaluate(instr, cur.prevCount);
        }
        // A row never ends with fewer than no stitches: a back-reference
        // replayed against a count it was not written for can go negative
        // (wave E, Lion Brand Left Shoulder "Rows 8 and 9" read -5).
        if (L.computed !== null && L.computed < 0) { L.computed = null; L.counts = null; }
        // wave L (crochet-engine, coordinator's round 3): a shell / granny /
        // cluster / mesh round with no printed count is ≈ only when every
        // instruction in it is read; the reader cannot vouch for groups worked
        // into one place, chain spaces and skips ("(tr, dc, hdc, sc) in same ch-3
        // sp", "(3 dc, ch 3, 3 dc) all in next sc"), so it gives no count and
        // the counter shows the sentence (Premier wrap rows 3-44 read ≈ 405, the
        // pattern makes 101 shells; Persian Tiles rnd 3 read ≈ 24, it makes 36)
        if (IS_CROCHET && L.computed !== null && L.stitches === null && !refs && typeof L.rowDelta !== 'number' &&
            !(RUN && RUN.docKnit) && (SHELL_ROUND_RE.test(instr) || PATTERN_STITCH_RE.test(instr))) {
          // (wave M: "* work petal, work DCL; repeat from * across" - stitches the
          // pattern defines for itself, never counted here: the Blush Rose row 1 read ≈ 127)
          L.computed = null; L.counts = null; L.countUnsure = 'shell';
        } else if (IS_CROCHET && L.computed === null && L.stitches === null && !refs && isRow && !L.countUnsure &&
                   !(RUN && RUN.docKnit) && (SHELL_ROUND_RE.test(instr) || SHELL_UK_RE.test(instr))) {
          // wave M: the same kind of round with nothing to count from says so too
          // (the reason only: no count moves)
          L.countUnsure = 'shell';
        }
        // a craft profile reads what else the row says (knitting: side, markers,
        // "8 sts inc", short rows...) and may settle the computed count
        if (PROFILE.lineCount) {
          PROFILE.lineCount(L, { instr: instr, prev: cur.prevCount, isRow: isRow, isSetup: isSetup,
            refs: refs, text: t, prefixLen: prefixLen, section: cur, size: size }, E);
        }
        // ...and a starred repeat that evaluate() could only half read (named
        // special stitches: "work petal, work DCL; repeat from * across") comes
        // out as the one or two stitches it did know - a quarter of the row
        // below or less is not a count, it is a misreading (wave E, AllFree
        // "Blush Rose Afghan" rows read "1").
        // (the same holds for any row that does not say it decreases, leaves
        // stitches unworked or works only some of them)
        // (a profile may name words that do shrink a row that far - knitting:
        // "cast off 8 sts at beg of next 8 rows" leaves 15 of 79)
        if (L.computed !== null && L.stitches === null && L.prevCount >= 8 &&
            L.computed * 4 < L.prevCount && !(PROFILE.shrinkRe && PROFILE.shrinkRe.test(instr)) &&
            (/\brep(?:eat)?\s+from\b/i.test(instr) ||
             !/\b(?:dec\w*|\w*tog|decrease|leave|leaving|unworked|rem(?:aining)?|sl\s*st\s+across|fasten|close)\b/i.test(instr))) {
          L.computed = null; L.counts = null;
        }
        // A printed total the round's own words do not add up to is kept - the
        // designer's word wins - but said: `deviation` (wave E: Baphomet R29
        // "(2sc, dec)x8 [36]" makes 24 as written; Cato Feet R3 "(Sc, Inc) -
        // (18)" lost its "x6"; the broomstick shawl's last row "1 st").
        // Only for rounds written in the plain arithmetic evaluate() reads
        // exactly (sc / inc / dec, counts and "x N"): chains, turning, "from
        // hook" and named special stitches are where IT is the one guessing.
        if (L.stitches !== null && L.computed !== null && L.computed > 0 &&
            L.computed !== L.stitches && !L.sizes && isRow && !refs &&
            L.prevCount > 0 && PLAIN_ARITH_RE.test(instr.replace(/[\[(<]\s*\d+\s*(?:sts?|stitches?|sc)?\s*[\])>]\s*[.!]?\s*$/, ''))) {
          L.deviation = { printed: L.stitches, computed: L.computed };
        }
        L.count = (L.stitches !== null) ? L.stitches : L.computed;
        L.countSource = (L.stitches !== null) ? 'explicit' : (L.computed !== null ? 'computed' : null);
        if (L.count !== null) cur.prevCount = L.count;
        // ...and the rows after it cannot be counted from a stale number.
        else if (L.sizeUnresolved) cur.prevCount = null;
        // wave L (crochet-engine): nor after a shaping row the app could not
        // count ("Sl st across first 4 sts ... Leave rem 4 sts unworked.")
        // (any turned row the app could not count: the next row is not counted from a stale number)
        else if (IS_CROCHET && isRow && /\bturn\b/i.test(instr) && !(RUN && RUN.docKnit)) cur.prevCount = null;
        if (isRow) {
          cur.hasRow = true;
          // a section needs real instructions, not just numbered lines
          if (INSTR_ROW_RE.test(instr)) cur.instrRows += 1;
          // (an enumeration can end before the one it interleaves with: "Rows 2,
          // 4, 6 and 8" then "Rows 3, 5 and 7" - the part has still reached 8)
          cur.lastRow = ((L.rowList || cur.enumFrom !== undefined) && cur.lastRow !== null) ? Math.max(cur.lastRow, L.rowEnd) : L.rowEnd;
          cur.lastRowLine = i;
          cur.rows += L.rowList ? L.rowList.length : (L.rowEnd - L.row + 1);
          if (cur.enumFrom !== undefined || L.rowList) {
            cur.seenRows = cur.seenRows || {};
            (L.rowList || [L.row]).forEach(function (sr) { cur.seenRows[sr] = true; });
            for (var srr = L.row; !L.rowList && srr <= L.rowEnd; srr++) cur.seenRows[srr] = true;
          }
          if (cur.maxRow === null || L.rowEnd > cur.maxRow) cur.maxRow = L.rowEnd;
        }
      } else if (L.stitches !== null) {
        L.count = L.stitches;
        L.countSource = 'explicit';
      }
      if (PROFILE.afterLine) PROFILE.afterLine(L, { section: cur, isRow: isRow, isSetup: isSetup, text: t, size: size, lines: lines }, E);
    }

    // --- pattern title above the first part header -----------------------
    // A pattern's own title often sits directly on top of the first part's
    // header ("Little Panda" over "Body"). Both read as headers and the first
    // section took the upper one, so if the header just below it was never
    // claimed by any section, that one was the part name and the line above it
    // was the title. When the pair is a queue instead (two columns, one header
    // each) the lower entry IS claimed and nothing moves.
    var s0 = sections[0];
    if (s0 && s0.hasRow && s0.titleEntry && s0.titleGroup) {
      var es = s0.titleGroup.entries;
      var at = es.indexOf(s0.titleEntry);
      var below = at >= 0 ? es[at + 1] : null;
      if (below && !below.used && below.line - s0.titleEntry.line <= 3) {
        below.used = true;
        s0.name = below.name;
        s0.makeCount = below.makeCount;
        s0.startLine = below.line;   // the title line drops out of the text
      }
    }

    // --- blocks of a capitals piece heading carry the piece's name ------
    sections.forEach(function (sx) {
      if (sx.parent && sx.name && sx.name.toLowerCase() !== String(sx.parent).toLowerCase() &&
          sx.name.indexOf(':') < 0) {
        sx.name = sx.parent + ': ' + sx.name;
      } else if (sx.parent && !sx.name) {
        sx.name = sx.parent;
      }
    });

    // --- which rows a bare repeat sentence covers ------------------------
    // Now that every section's last row is known: "Rep Row 2 until the blanket
    // measures approximately 59"" covers row 3 onwards, and "Repeat Rows 5-8
    // until there are a total of 25 Rows" covers rows 9 to 25. `repeatTo` stays
    // null when only a measurement is given - expand() then answers for
    // whatever row the caller asks about, which is what the store wants.
    // The row-height table a length target is resolved with (sc 0.95, hdc 1.27,
    // dc 1.91, tr 2.55 widths a row) is a CROCHET table, and a knitting pattern
    // handed to a crochet counter must not grow rows nobody can work: the
    // negative half of the corpus asks for exactly that, and "no phantom rows"
    // outranks a length target here.
    var docHints = null;
    try { docHints = dialectHints(String(text)); } catch (eUk) { docHints = null; }
    var docUk = !!(docHints && docHints.dialect === 'uk');
    var docCrochet = PROFILE.rowHeights !== false && !(docHints && docHints.craft === 'knit');
    var docGauge = docCrochet ? gauge(text) : null;
    for (var rq = 0; rq < lines.length; rq++) {
      var rl = lines[rq];
      if (rl.kind !== 'repeat' || !rl.repeatOf) continue;
      var rsec = sections[rl.section];
      // Wave F: a tape-measure sentence in the MIDDLE of a piece (rows are
      // written after it) is not resolved into rows - see `lengthEstimate`.
      if (rl.lengthEstimate && rsec && rsec.lastRowLine !== null && rq < rsec.lastRowLine) {
        rl.repeatOf = null;
        continue;
      }
      var from = (rsec && rsec.maxRow !== null && rsec.maxRow >= 1) ? rsec.maxRow + 1 : null;
      // ...unless rows were written AFTER it, in which case it covers the rows
      // between the one it follows and them (see repeatEnd above).
      if (from !== null && rl.repeatAfter !== undefined && rl.repeatAfter !== null &&
          rl.repeatAfter >= 1 && rl.repeatAfter + 1 < from && rsec.repeatEnd > rl.repeatAfter) {
        from = rl.repeatAfter + 1;
      }
      // ...and a second repeat after the last written row follows the first:
      // "Rep rows 8-11, 29 times more." (12-127) then "Rep rows 8-10 once
      // more." (128-130) - wave E, Stylecraft Cabaret stopped at 127.
      if (from !== null && rsec && rsec.tailEnd && rq > (rsec.lastRowLine || 0)) {
        from = rsec.tailEnd + 1;
      }
      // every row it points at has to have been written, and before `from`
      if (from === null || rl.repeatOf[rl.repeatOf.length - 1] >= from ||
          !refLineAt(lines, rl.section, rl.repeatOf[0])) {
        rl.repeatOf = null;
        continue;
      }
      rl.repeatFrom = from;
      // "Rep Row 2 until blanket measures 59"": the gauge says how many rows
      // that is (9 hdc and 6 rows = 4" -> 1.5 rows to the inch -> 89). With no
      // gauge anywhere the rows are estimated from the height of the stitch the
      // repeated rows are worked in, at 5 mm per sc row, and SAY they are.
      var fromLength = false;
      if (!(rl.repeatUntil >= 1) && rl.repeatLength && docCrochet) {
        // a piece the tension box gives its own line to uses that one
        var secG = (rsec && rsec.name) ? gauge(text, rsec.name) : null;
        if (!(secG && secG.rowsPer4in > 0) || !docGauge || secG.source === docGauge.source) secG = null;
        var useG = secG || docGauge;
        var rpu = rowsPerUnit(useG, rl.repeatLength.unit);
        var est = false;
        if (rpu === null) {
          rpu = estRowsPerUnit(dominantRatio(lines, rl, docUk), rl.repeatLength.unit);
          est = true;
        }
        if (rpu > 0) {
          var n = Math.round(rl.repeatLength.value * rpu);
          if (n >= from && n <= ROW_TARGET_MAX) {
            rl.repeatUntil = n;
            fromLength = true;
            // wave F: a row count read off a tape measure is an estimate (≈)
            rl.repeatFromLength = true;
            rl.repeatEstimated = est || !!(useG && useG.estimated);
            rl.repeatGauge = est ? null : (useG ? useG.source : null);
            if (rl.repeatRec) {
              rl.repeatRec.untilRows = n;
              rl.repeatRec.estimated = rl.repeatEstimated;
            }
          }
        }
      }
      // "Repeat 2nd Row 2 more times": times is 3 with the written one in it,
      // so two blocks follow (wave E: every King Cole stalk ran to row 5, the
      // Stylecraft shawl to 131 and the Caron cardigan past its 7th row).
      if (rl.repeatUntil >= from) {
        rl.repeatTo = rl.repeatUntil;
      } else if (rl.repeatTimes >= 1) {
        rl.repeatTo = from + (rl.repeatTimes - (rl.repeatMore ? 1 : 0)) * rl.repeatOf.length - 1 + (rl.repeatThenOnce ? 1 : 0);
      } else {
        rl.repeatTo = null;
      }
      if (rsec && rq > (rsec.lastRowLine || 0) && rl.repeatTo >= from) rsec.tailEnd = rl.repeatTo;
      // How far the PIECE goes, which is what summary().maxRow reports - as
      // against `rows`, which stays the number of rows WRITTEN.
      //
      // Two forms earn it, and both are the pattern telling you the length
      // outright: a measurement resolved against the gauge ("Rep Row 2 until
      // blanket measures 59"" -> 89), and a flat count of repeats ("Rep 3rd Rnd
      // 3 times" -> the Stylecraft motif's six rounds, which its own tension box
      // confirms at "6 rnds to 16cm").
      //
      // A row count written inside the prose of an "until" clause ("until
      // work measures 10 inches long, approx. 44 rows", "until there are a
      // total of 25 Rows") used to be held back as a suggestion only. Wave E
      // takes it too - the coordinator's call, after the 3D review found the
      // King Cole pumpkins drawn two rows tall: it is the designer's own
      // number for how far the piece goes, and every other length form
      // already counts. It stays offered as `suggestions.targetRows` as well.
      //
      // Knitting gets none of it: the negative half of the corpus asks that a knit
      // pattern handed to a crochet counter grow no row past the markers it
      // prints, and the row-height table behind the first form is a crochet one.
      if ((docCrochet || PROFILE.rowHeights === false) && rl.repeatTo >= rl.repeatFrom &&
          (fromLength || rl.repeatTimes >= 1 || rl.repeatUntil >= rl.repeatFrom)) {
        rl.repeatRows = rl.repeatTo;
      }
    }

    // --- note paragraphs, then attachment -------------------------------
    var paras = [];
    var para = null;
    for (var j = 0; j < lines.length; j++) {
      var n = lines[j];
      var tx = trimLine(n.text);
      if (n.kind !== 'note' || n.consumed || n.photo || n.omit || !tx) { para = null; continue; }
      // a connector continues the paragraph - unless the next line is itself
      // a fresh instruction ("Colour change to yellow")
      if (para && para.section === n.section && para.lastIdx === j - 1 &&
          // (wave L, crochet: "Add safety eyes (see photo) and" / "start stuffing" -
          // a lowercase line after a connector is the same sentence going on)
          CONNECTOR_RE.test(para.text) && (!NOTE_KEY_RE.test(tx) || (IS_CROCHET && /^[a-z]/.test(tx)))) {
        para.text += ' ' + tx;
        para.lastIdx = j;
      } else {
        para = { text: tx, section: n.section, firstIdx: j, lastIdx: j };
        paras.push(para);
      }
    }
    function attachAfter(line, text) {
      line.notes.push(text);
      (line.notesAfter || (line.notesAfter = [])).push(text);
    }
    paras.forEach(function (p) {
      var target = null, k;
      // Wave F (02 #3): a colour change that names its round - "CC to main
      // color in last stitch of R12" - belongs to THAT round, not the next row
      // printed after it (the baphomet's notes sit under the last round).
      var refM = NOTE_ROW_REF_RE.exec(p.text);
      if (refM && p.text.length <= 220 && colorPhrases(p.text, null, true).length) {
        var want = num(refM[1]);
        for (k = 0; k < lines.length; k++) {
          var lk = lines[k];
          if (lk.section === p.section && lk.kind === 'row' && lk.row >= 1 &&
              want >= lk.row && want <= lk.rowEnd) { target = lk; break; }
        }
        if (target) { attachAfter(target, p.text); return; }
      }
      // Wave F: a change made at the END of a row ("to end, join with Yarn B
      // at end of" / "final st, turn." wrapped off King Cole's narrow column,
      // "join with Yarn C at end of final st, turn.") is the tail of the row
      // ABOVE it, not a note for the next one - which put every King Cole
      // colour one row late, and lost the ones that start "to end, ...".
      if (p.text.length <= 220 && colorPhrases(p.text, null, true).some(function (h) { return h.end; })) {
        for (k = p.firstIdx - 1; k >= 0; k--) {
          if (lines[k].section !== p.section) break;
          if (lines[k].kind === 'row' || lines[k].kind === 'setup') { target = lines[k]; break; }
        }
        if (target) { attachAfter(target, p.text); return; }
      }
      if (!isAttachableNote(p.text)) return;
      for (k = p.lastIdx + 1; k < lines.length; k++) {
        if (lines[k].section !== p.section) break;
        if (lines[k].kind === 'row' || lines[k].kind === 'setup') { target = lines[k]; break; }
      }
      // wave M (round 4): a bare "Fasten off." between two rounds ends the round
      // above it - never "Fasten off. Fasten off." on a round that already says
      // so (the AllFree granny's Rnd 3)
      if (IS_CROCHET && target && /^fasten\s+off\.?$/i.test(p.text) && /\bfasten\s+off\b/i.test(String(target.text || ''))) {
        var above = null;
        for (k = p.firstIdx - 1; k >= 0; k--) {
          if (lines[k].section !== p.section) break;
          if (lines[k].kind === 'row' || lines[k].kind === 'setup') { above = lines[k]; break; }
        }
        if (above) { attachAfter(above, p.text); return; }
      }
      if (!target) {
        for (k = p.firstIdx - 1; k >= 0; k--) {
          if (lines[k].section !== p.section) break;
          // wave M (crochet): a note under a "MAKING UP" / "FINISHING" heading,
          // or after a repeat of rows, is not the last written round's (the
          // Stylecraft hood's round 3 carried both designs' making up)
          if (IS_CROCHET && !lines[k].consumed && (lines[k].kind === 'header' || lines[k].kind === 'repeat' ||
              (lines[k].kind === 'note' && /^(?:making\s+up|finishing|assembly|to\s+finish|make\s+up)\b/i.test(trimLine(lines[k].text))))) break;
          if (lines[k].kind === 'row' || lines[k].kind === 'setup') { target = lines[k]; break; }
        }
      }
      if (target) target.notes.push(p.text);
    });
    // wave L (crochet-engine): the note lines a row now carries as one note
    // (a paragraph the PDF printed over two lines) say so, so the pattern
    // sheet shows the note once, under its row (`Line.noteAttached`)
    if (IS_CROCHET) {
      var onRows = Object.create(null);
      lines.forEach(function (l2) { if (l2.kind === 'row' || l2.kind === 'setup') (l2.notes || []).forEach(function (n) { onRows[n] = 1; }); });
      paras.forEach(function (p) {
        if (!onRows[p.text]) return;
        for (var q = p.firstIdx; q <= p.lastIdx; q++) if (lines[q] && lines[q].kind === 'note') lines[q].noteAttached = true;
      });
    }

    // wave G: the group a line falls under - the last group heading above it
    var gLines = Object.keys(groups.at).map(Number).sort(function (a, b) { return a - b; });
    function groupAtLine(ln) {
      var g = null;
      for (var q = 0; q < gLines.length && gLines[q] <= ln; q++) g = groups.at[gLines[q]];
      return g;
    }
    if (IS_CROCHET) crochetPostParse(lines, text, size);
    if (PROFILE.postParse) PROFILE.postParse(lines, { sections: sections, text: text, opts: opts, size: size }, E);
    lines.meta = {
      sections: sections.map(function (s) {
        var ms = {
          index: s.index, name: s.name, makeCount: s.makeCount,
          startLine: s.startLine, endLine: s.endLine, rows: s.rows,
          maxRow: s.maxRow, instrRows: s.instrRows,
          group: gLines.length ? groupAtLine(s.startLine) : null
        };
        // (a part a profile offers without numbered rows - see isRealSection)
        if (s.offer) ms.offer = true;
        if (s.onePiece) ms.onePiece = true;   // wave L (crochet-engine)
        return ms;
      }),
      groups: groups.names.slice(),
      groupAtLine: groupAtLine,
      sizes: detectSizes(text),
      multiSize: multiSize,
      suggestion: (suggestionSection === 0 || suggestionSection === null) ? suggestion : null,
      anySuggestion: suggestion,
      assemblyBlocks: special.blocks,
      heads: heads
    };
    return lines;
  }

  // A section worth offering as a part: it has rows, and at least one of them
  // is a real instruction rather than a bare number or a glossary line.
  function isRealSection(s) {
    // (a profile may offer a part that numbers no rows - knitting prose)
    if (s.offer) return true;
    return s.rows > 0 && (s.instrRows === undefined || s.instrRows > 0);
  }

  function inRange(line, row) {
    if (!line || line.row === null || line.row === undefined) return false;
    // "Rows 2, 4, 6 and 8 (WS)" answers for those rows only (knitting profile)
    if (line.rowList) return line.rowList.indexOf(row) >= 0;
    var end = (line.rowEnd === null || line.rowEnd === undefined) ? line.row : line.rowEnd;
    return row >= line.row && row <= end;
  }

  // A back-referencing range grows or shrinks row by row ("Row 6-55: Repeat
  // rows 4 & 5" adds two stitches every second row), so its target is read out
  // of the line's own per-row `counts` where it has them - `count` alone is the
  // count at the END of the range and would freeze the shape.
  function targetFor(lines, row) {
    if (!lines || !lines.length) return null;
    var i, l, c;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (l.section === 0 && l.row >= 1 && inRange(l, row)) {
        c = countAt(l, row);
        if (c !== null) return c;
      }
    }
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (l.row >= 1 && inRange(l, row)) {
        c = countAt(l, row);
        if (c !== null) return c;
      }
    }
    // ...and past the last written row, the count of the row the open-ended
    // repeat sends this one to (row 40 of the throw is row 2's 94 stitches).
    var rl = repeatLineFor(lines, row);
    if (rl) {
      // a profile that worked out the repeated rows' own counts (knitting:
      // "Rep Rows 3-4 60 more times" keeps the shaping going)
      if (rl.countsFrom >= 1 && rl.counts) {
        c = rl.counts[row - rl.countsFrom];
        if (typeof c === 'number' && isFinite(c)) return c;
        // wave L (crochet-engine): a repeat whose rows' counts were worked out
        // and this one could not be says "not known", never the count of the
        // row it repeats (that row was another working of the shaping)
        if (IS_CROCHET && rl.countsWhy && row - rl.countsFrom < rl.counts.length) return null;
      }
      // ...and a size's own block that shapes ("decreasing ... until you have
      // 36 sts") has no count from the row it names
      if (IS_CROCHET && rl.sizeBlock && STRETCH_SHAPES_RE.test(String(rl.text || '')) && !rl.counts) return null;
      // ...and the count of the row a repeat names is this row's only when
      // that row keeps the count ("Rep 3rd to 5th rows 3 times more" grows by
      // 2 every working: row 8 is not row 5's 17)
      if (IS_CROCHET && !rl.refEven) return null;
      var ref = refRowOf(rl, row);
      var src = (ref === null) ? null : refLineAt(lines, rl.section, ref);
      if (src) {
        c = countAt(src, ref);
        if (c !== null) return c;
      }
    }
    return null;
  }

  function lineFor(lines, row) {
    if (!lines || !lines.length) return null;
    var i, l;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (l.section === 0 && l.row >= 1 && inRange(l, row)) return l;
    }
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (l.row >= 1 && inRange(l, row)) return l;
    }
    // A written row always wins; failing that, the bare "Rep Row 2 until the
    // blanket measures 59"" sentence covers rows 3 to 89 and is the line that
    // answers for them.
    return repeatLineFor(lines, row);
  }

  function summary(lines) {
    var rows = 0, maxRow = null, hasTargets = false, anyExplicit = false, anyComputed = false;
    var lengthRows = false;
    var meta = (lines && lines.meta) ? lines.meta : null;
    if (lines) {
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (l.row !== null && l.row !== undefined && l.row >= 1) {
          var end = (l.rowEnd === null || l.rowEnd === undefined) ? l.row : l.rowEnd;
          rows += l.rowList ? l.rowList.length : (end - l.row + 1);
          if (maxRow === null || end > maxRow) maxRow = end;
        }
        // "Rep Row 2 until the blanket measures 59"" owns rows 3-89 without
        // being a numbered row itself, so it lifts `maxRow` (how far the piece
        // goes) without lifting `rows` (how many rows are WRITTEN).
        if (l.kind === 'repeat' && l.repeatRows >= 1 &&
            (maxRow === null || l.repeatRows > maxRow)) {
          maxRow = l.repeatRows;
        }
        if (l.kind === 'repeat' && l.repeatFromLength && l.repeatTo >= 1) lengthRows = true;
        if (l.count !== null && l.count !== undefined) hasTargets = true;
        if (l.stitches !== null && l.stitches !== undefined) anyExplicit = true;
        if (l.computed !== null && l.computed !== undefined) anyComputed = true;
      }
    }
    var secs = meta ? meta.sections.filter(isRealSection) : [];
    if (meta && !secs.length && meta.sections.length) secs = [meta.sections[0]];
    var sug = meta && meta.suggestion ? meta.suggestion : null;
    return {
      rows: rows,
      maxRow: maxRow,
      hasTargets: hasTargets,
      computedOnly: !anyExplicit && anyComputed,
      sizes: meta ? meta.sizes : null,
      multiSize: meta ? meta.multiSize : false,
      // wave F: some of the rows the piece runs to were read off a length
      // through a gauge ("until it measures 13"") - the app shows them as ≈
      lengthRows: lengthRows,
      sections: secs,
      suggestions: {
        targetRows: sug ? sug.untilRows : null,
        repeat: sug ? { startRow: sug.startRow, endRow: sug.endRow, times: sug.times, untilRows: sug.untilRows } : null,
        // "until it measures 59"" - the tape as written, and whether the rows it
        // came to were read off a gauge or assumed at 5 mm per sc row.
        untilLength: sug && sug.untilLength ? sug.untilLength : null,
        estimated: !!(sug && sug.estimated)
      }
    };
  }

  /**
   * How sure the count readout can be, per part (wave F, 06 #1 / 06 #8): the
   * WRITTEN rows of a parse, counted per row (a "Rnd 7-13" line is 7 rows),
   * split by where each row's count came from.
   *   rows       written rows (as summary().rows)
   *   printed    rows whose count is printed in the pattern
   *   computed   rows whose count the parser worked out from the words ("≈")
   *   missing    rows with no count at all
   *   unresolved rows whose printed list is not one number per size
   *   disagree   [{ row, rowEnd, printed, computed, text }] - a printed total
   *              its own plain arithmetic contradicts (`deviation`)
   * @returns {{rows:number, printed:number, computed:number, missing:number,
   *            unresolved:number, disagree:Array}}
   */
  function countReport(lines) {
    var out = { rows: 0, printed: 0, computed: 0, missing: 0, unresolved: 0, disagree: [] };
    if (!lines || !lines.length) return out;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (!l || l.kind !== 'row' || !(l.row >= 1)) continue;
      var end = (l.rowEnd === null || l.rowEnd === undefined) ? l.row : l.rowEnd;
      var n = l.rowList ? l.rowList.length : end - l.row + 1;
      if (!(n >= 1)) continue;
      out.rows += n;
      if (l.sizeUnresolved) out.unresolved += n;
      else if (l.countSource === 'explicit') out.printed += n;
      else if (l.countSource === 'computed') out.computed += n;
      else out.missing += n;
      if (l.deviation) {
        out.disagree.push({ row: l.row, rowEnd: end, printed: l.deviation.printed,
          computed: l.deviation.computed, text: String(l.text || '') });
      }
    }
    return out;
  }

  /**
   * wave M (crochet-engine): a book of several designs (the AllFree ebook) names
   * them in its table of contents ("Beginner Granny Afghan ...... 32"). Each
   * section gets `design = { name, index }` from the entry whose page it starts
   * on or after (the contents' page numbers checked against the document's own
   * page marks: the offset that puts most titles on their page). A contents
   * entry whose page holds another, later entry ("Crochet Afghan Patterns ..
   * 32" / "Beginner Granny Afghan .. 32") is a chapter heading, not a design;
   * entries whose title is a tutorial ("How to ...", "Crocheting ...", "...
   * Stitch") are kept as designs too (their sections are the tutorial's).
   * Nothing is set unless the contents has 3+ entries found on their pages and
   * the sections fall in 2+ of them.
   */
  /**
   * wave M (crochet-engine): a set of motifs made in several colour sequences
   * (the AllFree Beginner Granny Afghan). A section whose own rounds start
   * past 1 and that says "Work Rnds 1-4 same as First Square ..." gets those
   * rounds of the named section in front of its own (they are the rounds of
   * every square it makes), and "Square 1 (Make 7 More)" ... "Square 10 (Make
   * 4)" (2+ such lines, the printed numbers) give its make count: 55.
   */
  var SQUARE_MAKE_RE = /^\s*(?:squares?|motifs?|blocks?|hexagons?|grann(?:y|ies))\s+\d+\s*\(\s*make\s+(\d+)(\s+more)?\s*\)/i;
  var SAME_ROUNDS_RE = /\bwork\s+(rnds?|rows?|rounds?)\s+1\s*-\s*(\d+)\s+(?:the\s+)?same\s+as\s+(?:for\s+)?(?:the\s+)?([a-z][a-z ]{2,30}?)(?:\s+\d+)?(?=\s+and\b|\s*[.,;]|\s*$)/i;
  function crochetSquareSets(out) {
    out.forEach(function (s) {
      var rows = String(s.text || '').split('\n');
      var makes = [];
      rows.forEach(function (r) { var m = SQUARE_MAKE_RE.exec(r); if (m) makes.push(+m[1]); });
      var flat = rows.join(' ').replace(/\s+/g, ' ');
      var sm = SAME_ROUNDS_RE.exec(flat);
      if (sm) {
        var upto = +sm[2], name = sm[3].trim().toLowerCase();
        var first = null;
        for (var i = 0; i < rows.length && first === null; i++) {
          var mk = /^\s*(?:rnds?|rows?|rounds?)\s+(\d+)\b/i.exec(rows[i]);
          if (mk) first = { at: i, n: +mk[1] };
        }
        var src = null;
        out.forEach(function (o) { if (o !== s && !src && String(o.name || '').toLowerCase() === name) src = o; });
        if (first && first.n === upto + 1 && src) {
          var take = [], on = false;
          String(src.text || '').split('\n').forEach(function (r) {
            var mm = /^\s*(?:rnds?|rows?|rounds?)\s+(\d+)\b/i.exec(r);
            if (mm) on = +mm[1] >= 1 && +mm[1] <= upto;
            if (on) take.push(r);
          });
          while (take.length && /\bonly\s*$/i.test(take[take.length - 1])) take.pop();
          if (take.length) {
            rows.splice.apply(rows, [first.at, 0].concat(take));
            s.text = rows.join('\n');
            s.roundsFrom = src.name;
            // "All Remaining Squares-Joining" is the remaining squares (joined as they are made)
            if (/\s*-\s*joining$/i.test(String(s.name || ''))) s.name = String(s.name).replace(/\s*-\s*joining$/i, '');
          }
        }
      }
      if (makes.length >= 2) {
        var total = makes.reduce(function (a, b) { return a + b; }, 0);
        if (total >= 2 && total <= 999) { s.makeCount = total; s.makeCountPrinted = true; }
        // wave M: the squares are worked in several colour orders ("Square 2 (Make 5):
        // C, D, E, A, A."): no round names one square's colour for all of them - the
        // letters go, and the pattern's own list leads the part as a note
        var orders = rows.filter(function (r) { return SQUARE_MAKE_RE.test(r); }).map(function (r) { return r.trim(); });
        var firstRnd = -1;
        rows = rows.map(function (r, k) {
          if (!/^\s*(?:rnds?|rounds?)\s+\d+\b/i.test(r)) return r;
          if (firstRnd < 0) firstRnd = k;
          return r.replace(/\b([Ww]ith|[Jj]oin|[Uu]sing)\s+[A-H]\b(?!\s*=)/g, '$1 this round\'s colour');
        });
        if (firstRnd >= 0 && orders.length >= 2) {
          // (round 4: the sentence that pointed at that list and the list itself now
          // lead the part; left at the end they read as the tail of the last round)
          var lead = rows.slice(0, firstRnd), rest = rows.slice(firstRnd).filter(function (r) {
            var t = r.trim();
            return !(SQUARE_MAKE_RE.test(t) || /^(?:squares?|motifs?|blocks?)\s+\d+\s*\(\s*\d+(?:\s*,\s*\d+)+\s*\)\s*:?$/i.test(t) ||
              /^work\s+rnds?\s+\d+\s*-\s*\d+\s+same\s+as\b/i.test(t) || /^joining\s+rnd\.?$/i.test(t) ||
              /^\d+\s+as\s+above\s+in\s+the\s+following\s+colou?r\s+sequences?\b/i.test(t) || /^following\s+the\s+diagram:?$/i.test(t));
          });
          rows = lead.concat(rest);
          rows.splice(firstRnd, 0, 'Colours - each square\'s order, round by round: ' + orders.join(' '));
          s.text = rows.join('\n');
          s.colourOrders = orders.length;
        }
      }
    });
  }

  var TOC_ENTRY_RE =/^\s*(.{3,80}?)\s*\.{3,}\s*(\d{1,3})\s*$/;
  function bookDesigns(out, lines, text) {
    var rows = String(text).split(/\r?\n/), entries = [], pageText = {}, curPage = 0, i;
    for (i = 0; i < rows.length; i++) {
      var pm = /^===\s*page\s+(\d+)\s*===/i.exec(rows[i]);
      if (pm) { curPage = +pm[1]; continue; }
      pageText[curPage] = (pageText[curPage] || '') + '\n' + rows[i];
      var em = TOC_ENTRY_RE.exec(rows[i]);
      // ("Reverse Single Crochet Stitch-Crab Stitch" / "......... 27": the title on the line before)
      if (!em && /^\s*\.{6,}\s*\d{1,3}\s*$/.test(rows[i]) && i > 0 && !TOC_ENTRY_RE.test(rows[i - 1])) {
        em = [null, rows[i - 1].trim(), /(\d{1,3})\s*$/.exec(rows[i])[1]];
      }
      // ("How to Crochet a Checkerboard Stitch 17": no dots, inside a run of entries)
      if (!em && entries.length && entries[entries.length - 1].tocPage === curPage && /^\s*([A-Z][^.]{3,60}?)\s+(\d{1,3})\s*$/.test(rows[i])) {
        var nd = /^\s*([A-Z][^.]{3,60}?)\s+(\d{1,3})\s*$/.exec(rows[i]);
        em = [null, nd[1], nd[2]];
      }
      if (em) entries.push({ name: trimLine(em[1]).replace(/\.+$/, '').trim(), page: +em[2], tocPage: curPage });
    }
    if (entries.length < 3 || !curPage) return;
    function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
    var best = 0, bestHits = -1;
    for (var off = -4; off <= 6; off++) {
      var hits = 0;
      entries.forEach(function (e) { var pt = pageText[e.page + off]; if (pt && norm(pt).indexOf(norm(e.name)) >= 0) hits++; });
      if (hits > bestHits) { bestHits = hits; best = off; }
    }
    if (bestHits < 3) return;
    // chapter headings: an entry followed by another on the same page
    var designs = entries.filter(function (e, k) {
      var nx = entries[k + 1];
      return !(nx && nx.page === e.page) && e.page + best > e.tocPage;
    }).map(function (e) { return { name: titleCase(e.name.replace(/\s+crochet\s+pattern$/i, '')), page: e.page + best }; });
    designs.sort(function (a, b) { return a.page - b.page; });
    // each section's first page
    var pageAt = [], p = 0;
    for (i = 0; i < lines.length; i++) {
      var tm = /^===\s*page\s+(\d+)\s*===/i.exec(String(lines[i] && lines[i].text || ''));
      if (tm) p = +tm[1];
      pageAt[i] = p;
    }
    var used = {};
    out.forEach(function (s) {
      var first = s.lines && s.lines.length ? s.lines[0].index : s.startLine;
      var pg = pageAt[first] || pageAt[s.startLine] || 0;
      var d = null;
      for (var k = 0; k < designs.length; k++) if (designs[k].page <= pg) d = designs[k];
      if (d) { s.design = d.name; used[d.name] = true; }
    });
    if (Object.keys(used).length < 2) { out.forEach(function (s) { delete s.design; }); return; }
    var order = designs.map(function (d) { return d.name; }).filter(function (n) { return used[n]; });
    out.forEach(function (s) { if (s.design) s.designIndex = order.indexOf(s.design); });
    // a part that runs on into the next design's opening page ("Border" of the
    // Broomstick shawl carried "Daisy Bag and Poncho / By: Bernat / ... MATERIALS
    // ... ABBREVIATIONS") stops at that design's title line
    out.forEach(function (s) {
      if (!s.design || typeof s.text !== 'string') return;
      var di = -1;
      for (var k = 0; k < designs.length; k++) if (designs[k].name === s.design) di = k;
      var later = designs.slice(di + 1).map(function (d) { return norm(d.name); });
      if (!later.length) return;
      var tl = s.text.split('\n');
      for (var q = 1; q < tl.length; q++) {
        if (later.indexOf(norm(tl[q])) >= 0) { s.text = tl.slice(0, q).join('\n'); break; }
      }
    });
    // a section the book left unnamed takes its design's name (once per design)
    out.forEach(function (s) {
      if (s.name || !s.design) return;
      var taken = out.some(function (o) { return o !== s && o.name && norm(o.name) === norm(s.design); });
      if (!taken) s.name = s.design;
    });
  }

  function splitSections(text) {
    if (text === null || text === undefined) return [];
    var lines = parse(text);
    var meta = lines.meta || {};
    var secs = meta.sections || [];
    // Build each section's text from the lines that belong to it: with
    // two-column bleed the sections interleave, so a raw slice would not do.
    // `omit` drops the page scaffolding and the assembly prose - the latter is
    // handed to the parts it names by distributePlacement() instead.
    var out = secs.filter(isRealSection).map(function (s) {
      var body = [], own = [];
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (l.section !== s.index || l.consumed || l.photo || l.omit) continue;
        if (l.index < s.startLine) continue;
        if (!trimLine(l.text)) continue;
        body.push(trimLine(l.text));
        own.push(l);
      }
      // wave L (crochet-engine): a one-piece garment's piece carries the
      // pattern's own "worked ... in 1 piece" sentence, so reading the part on
      // its own keeps its shaping headings as sections and its numbering whole
      if (IS_CROCHET && s.onePiece && !ONE_PIECE_RE.test(body.join(' '))) {
        var ops = ONE_PIECE_SENT_RE.exec(String(text).replace(/\s+/g, ' '));
        if (ops) body.unshift(ops[0].replace(/^note\s*:\s*/i, ''));
      }
      return {
        name: s.name, makeCount: s.makeCount, text: body.join('\n'),
        placement: '', startLine: s.startLine, lines: own, group: s.group || null
      };
    });
    if (!out.length) {
      var all = [], raw = [];
      for (var j = 0; j < lines.length; j++) {
        if (lines[j].furniture) continue;
        raw.push(String(lines[j].text));
        if (!lines[j].consumed && !lines[j].photo && !lines[j].omit && trimLine(lines[j].text)) all.push(lines[j]);
      }
      out = [{
        name: '', makeCount: 1, text: raw.join('\n'),
        placement: '', startLine: 0, lines: all
      }];
    }
    var gNames = (meta.groups || []).filter(function (g) {
      return out.some(function (s) { return s.group === g; });
    });
    if (gNames.length >= 2) {
      // wave G: assembly text is handed out inside its own size - the Big
      // bee's "sew the wings onto the middle" is the Big Wings' note, never
      // the Keyring's - and the EYES paragraph goes to that size's Body.
      var groupOf = meta.groupAtLine;
      [null].concat(gNames).forEach(function (g) {
        var sub = out.filter(function (s) { return s.group === g; });
        if (!sub.length) return;
        var subMeta = {
          heads: meta.heads,
          assemblyBlocks: (meta.assemblyBlocks || []).filter(function (b) { return groupOf(b.head) === g; })
        };
        distributePlacement(sub, lines, subMeta);
      });
    } else {
      out.forEach(function (s) { s.group = null; });
      distributePlacement(out, lines, meta);
    }
    carryGauge(out, lines, text);
    carryColourKey(out, text);
    // wave M (crochet-engine): a book of designs names each one (its contents)
    if (IS_CROCHET) { try { bookDesigns(out, lines, text); } catch (eD) { /* no designs */ } }
    // wave M: ...and hands out placing notes inside each design, as the size
    // groups above do (Hello Kitty's Head took a later design's "Sew Rnds 1-3
    // to center top of head", her Body another's "Attach Tail")
    if (IS_CROCHET && gNames.length < 2 && out.some(function (s) { return s.design; })) {
      try {
        var dStart = [];   // [startLine, design] of each design's first section
        out.forEach(function (s) {
          if (!s.design) return;
          var have = dStart.filter(function (d) { return d[1] === s.design; })[0];
          if (!have) dStart.push([s.startLine, s.design]);
          else if (s.startLine < have[0]) have[0] = s.startLine;
        });
        dStart.sort(function (a, b) { return a[0] - b[0]; });
        var designAt = function (ln) { var d = null; dStart.forEach(function (x) { if (x[0] <= ln) d = x[1]; }); return d; };
        var dNames = dStart.map(function (x) { return x[1]; });
        // (a book of several designs only: a single pattern is handed out as before)
        if (dNames.length >= 3 && out.every(function (s) { return !!s.design; }) && out.some(function (s) { return out.some(function (o) { return o !== s && o.design !== s.design && String(o.name || "").toLowerCase() === String(s.name || "").toLowerCase(); }); })) [null].concat(dNames).forEach(function (dn) {
          var sub = out.filter(function (s) { return (s.design || null) === dn; });
          if (!sub.length) return;
          var dm = {};
          for (var mk in meta) if (Object.prototype.hasOwnProperty.call(meta, mk)) dm[mk] = meta[mk];
          dm.assemblyBlocks = (meta.assemblyBlocks || []).filter(function (b) { return designAt(b.head) === dn; });
          distributePlacement(sub, lines, dm);
        });
      } catch (eP) { /* as handed out */ }
    }
    // a craft may carry more of the front matter into each part (knitting: the
    // size line, so a part read on its own still knows its sizes)
    if (PROFILE.carryIntoParts) PROFILE.carryIntoParts(out, lines, text, E);
    inferPairs(out, text);
    inlineSameAs(out);
    // wave M (crochet-engine): "Work Rnds 1-4 same as First Square 1 and Joining
    // Rnd 5 as above ... Square 1 (Make 7 More) ... Square 10 (Make 4)"
    if (IS_CROCHET) { try { crochetSquareSets(out); } catch (eQ) { /* as read */ } }
    // (...and may settle what the parts are once they are all known)
    if (PROFILE.finishParts) PROFILE.finishParts(out, lines, text, E);
    return out.map(function (s) {
      var o = { name: s.name, makeCount: s.makeCount, text: s.text, placement: s.placement };
      if (s.makeCountInferred) o.makeCountInferred = true;
      // (knitting: the pattern's own gauge / needle lines, kept out of the text)
      if (s.gaugeLines && s.gaugeLines.length) o.gaugeLines = s.gaugeLines.slice();
      // wave G: {name, index} of the size this part belongs to; null when the
      // document has no groups
      o.group = s.group ? { name: s.group, index: gNames.indexOf(s.group) } : null;
      // wave M (crochet-engine): the design of a book this part belongs to
      if (s.design) o.design = { name: s.design, index: s.designIndex };
      // wave K (knitting only; crochet has no such hook): the craft adds its
      // own fields to the part it hands out (round word, pages, pair reason)
      if (PROFILE.partOut) PROFILE.partOut(s, o, lines, meta);
      return o;
    });
  }

  /**
   * "SECOND SQUARE - Rnds 1-5: Work same as First Square." / "Work the rest of
   * the second leg the same as the first (Rounds 1-5 above)." A part that is
   * written as another part's rounds only has them if they travel with it -
   * a part's `text` is all the app keeps - so the rounds it points at are
   * copied in: in place of a numbered "Rnds 1-5: work same as..." line, or
   * after an unnumbered sentence, renumbered to follow the part's own rounds
   * (wave E, reported by the 3D geometry agent: the bear's Second Leg had one
   * round and Persian Tiles' Second Square five empty ones).
   */
  var SAME_AS_RE = /\b(?:the\s+)?same\s+as\s+(?:for\s+)?(?:the\s+)?([a-z][a-z ]{1,30}?)(?=\s*(?:\(|[.,;:]|$|\s+(?:rnds?|rounds?|rows?|except|but|until)\b))(?:[^.(]*?\(?\s*(?:rnds?|rounds?|rows?)\s*(\d+)\s*-\s*(\d+))?/i;
  var MARKER_PREFIX_RE = /^\s*(?:(?:rnds?|rounds?|rows?|r)\.?\s*\d+(?:\s*-\s*\d+)?|\d+(?:\s*-\s*\d+)?\s*(?:st|nd|rd|th)?\s*(?:rnds?|rounds?|rows?)?)\s*(?:\((?:ws|rs)\))?\s*[:.)-]?\s*/i;

  function inlineSameAs(out) {
    out.forEach(function (s, k) {
      if (!s || !s.text) return;
      var ls = s.text.split('\n'), changed = false, res = [];
      var own = parse(s.text), lastRow = 0;
      own.forEach(function (l) { if (l.kind === 'row' && l.rowEnd > lastRow) lastRow = l.rowEnd; });
      for (var i = 0; i < ls.length; i++) {
        var cand = ls[i] + (i + 1 < ls.length ? ' ' + ls[i + 1] : '');
        var m = SAME_AS_RE.exec(cand);
        // the phrase has to START on this line; the next one only finishes it
        if (m && m.index >= ls[i].length) m = null;
        // (knitting only, wave L: "when armhole measures same as back" is a
        // length, never the Back's rows copied in; crochet has no such hook)
        if (m && PROFILE.sameAsSkip && PROFILE.sameAsSkip(cand.slice(Math.max(0, m.index - 60), m.index + m[0].length))) m = null;
        var j = m ? sameAsTarget(out, k, m[1]) : -1;
        if (j < 0) { res.push(ls[i]); continue; }
        var spill = m.index + m[0].length > ls[i].length && i + 1 < ls.length;
        var mk = detectMarker(trimLine(ls[i]));
        var from = m[2] ? num(m[2]) : (mk ? mk.row : null);
        var to = m[3] ? num(m[3]) : (mk ? mk.rowEnd : null);
        var src = parse(out[j].text).filter(function (l) {
          return l.kind === 'row' && (from === null || (l.row >= from && l.rowEnd <= to));
        });
        // every round it names has to be there to copy, or it is left alone
        var have = 0;
        src.forEach(function (l) { have += l.rowEnd - l.row + 1; });
        if (!src.length || (from !== null && have !== to - from + 1)) { res.push(ls[i]); continue; }
        if (mk && from === mk.row && to === mk.rowEnd) {
          // "Rnds 1-5: Work same as First Square." -> First Square's rounds 1-5
          var note = ls[i].replace(MARKER_PREFIX_RE, '');
          // the sentence wrapped ("...same as First" / "Square. When joining")
          if (spill) note += ' ' + ls[++i];
          res.push(note + ' (copied from ' + out[j].name + ':)');
          // from round 1: the foundation (and the colour it starts in) too
          if (from === 1) {
            parse(out[j].text).forEach(function (l) {
              if (l.kind !== 'setup') return;
              var st0 = trimLine(l.text);
              var nr = NAME_ROW_RE.exec(st0);
              res.push(nr && nr[1].toLowerCase() === String(out[j].name).toLowerCase() ? nr[2] : st0);
            });
          }
          src.forEach(function (l) { res.push(trimLine(l.text)); });
        } else if (!mk) {
          res.push(spill ? ls[i] + ' ' + ls[++i] : ls[i]);
          var start = lastRow + 1;
          res.push('(Copied from ' + out[j].name + ', renumbered from ' + start + ':)');
          src.forEach(function (l) {
            var n0 = lastRow + 1, n1 = lastRow + (l.rowEnd - l.row) + 1;
            lastRow = n1;
            res.push('Rnd ' + (n0 === n1 ? n0 : n0 + '-' + n1) + ': ' +
              trimLine(l.text).replace(MARKER_PREFIX_RE, ''));
          });
        } else {
          res.push(ls[i]);
          continue;
        }
        changed = true;
      }
      if (changed) s.text = res.join('\n');
    });
  }

  /** The earlier part a "same as the first" / "same as First Square" names. */
  function sameAsTarget(out, k, words) {
    var w = String(words || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!w) return -1;
    var mine = String(out[k].name || '').toLowerCase();
    var lastWord = mine.split(/\s+/).pop();
    for (var j = k - 1; j >= 0; j--) {
      // wave G: "same as the first" never reaches into another size
      if ((out[j].group || null) !== (out[k].group || null)) continue;
      var nm = String(out[j].name || '').toLowerCase();
      if (!nm) continue;
      if (nm === w || nm === w.replace(/s$/, '')) return j;
      if (w === 'first' && /^first\b/.test(nm) && nm.split(/\s+/).pop() === lastWord) return j;
    }
    return -1;
  }

  /**
   * "Arm" with no "(Make 2)" on it, and "Sew arms to body on rnd 19." further
   * down: the pattern has said how many arms there are, just not in the
   * header (wave E: the panda's Arm, Leg, Ear and Eye all came out as one
   * each). A part named for something that comes in pairs, printed in the
   * singular with no make-count, whose PLURAL the pattern attaches somewhere,
   * is made twice. Only the plain one-word-ish name counts - "First Leg" /
   * "Left Arm" are one of a pair by their own name.
   */
  var PAIRED = {
    arm: 'arms', leg: 'legs', ear: 'ears', eye: 'eyes', foot: 'feet', hand: 'hands',
    wing: 'wings', horn: 'horns', antler: 'antlers', paw: 'paws', cheek: 'cheeks',
    antenna: 'antenna[es]', fin: 'fins', shoe: 'shoes', boot: 'boots', tusk: 'tusks',
    eyelid: 'eyelids', eyebrow: 'eyebrows', mitten: 'mittens', cuff: 'cuffs',
    sleeve: 'sleeves'
  };
  var PAIRED_PLURALS = {};
  Object.keys(PAIRED).forEach(function (k) {
    PAIRED_PLURALS[PAIRED[k].replace(/\[es\]$/, 'e')] = true;
  });
  var PAIR_SIDE_RE = /\b(?:first|second|left|right|front|back|top|bottom|upper|lower|inner|outer|big|small|large)\b/i;

  function inferPairs(out, text) {
    var doc = String(text || '');
    out.forEach(function (s) {
      if (!s || s.makeCount !== 1 || !s.name || PAIR_SIDE_RE.test(s.name.split(':')[0])) return;
      // "Sleeves: Ribbing" - a block of the piece is made as often as the piece
      var words = s.name.toLowerCase().split(':')[0].trim().split(/\s+/);
      if (words.length > 2) return;
      var last = words[words.length - 1];
      // "Wings" / "Sleeves" with no make-count is the same case written in
      // the plural (the bee's three WINGS headers, "sew the wings onto...").
      var plural = PAIRED[last] || (PAIRED_PLURALS[last] ? last : null);
      if (!plural) return;
      var re = new RegExp('\\b(?:sew|attach|pin|position|place|join|stitch|insert)\\b[^.]{0,60}?\\b' +
        plural + '\\b', 'i');
      if (re.test(doc)) { s.makeCount = 2; s.makeCountInferred = true; }
    });
  }

  /**
   * A part whose last instruction is "work until it measures 59"" cannot be
   * read on its own: the gauge that turns 59" into 89 rows is printed in the
   * front matter, two pages above the part, and `text` is the only thing that
   * travels with a part into the app. So the gauge line is copied onto the end
   * of exactly those parts that need it - the ones holding a length target that
   * resolved to nothing - and nowhere else. It reads as a note; parse() finds it
   * the next time the part is read.
   */
  function carryGauge(out, lines, text) {
    var g;
    try {
      if (PROFILE.rowHeights === false || dialectHints(String(text)).craft === 'knit') return;
      g = gauge(text);
    } catch (e) { return; }
    if (!g || !g.source || !(g.rowsPer4in > 0)) return;
    var line = GAUGE_LABEL_RE.test(g.source) ? g.source : 'GAUGE: ' + g.source;
    for (var s = 0; s < out.length; s++) {
      var sec = out[s], want = false;
      if (!sec || !sec.lines || !sec.text) continue;
      if (GAUGE_LABEL_RE.test(sec.text) && gauge(sec.text).source) continue;
      for (var i = 0; i < sec.lines.length; i++) {
        var l = sec.lines[i];
        // `repeatUntil` is already resolved here, because THIS parse saw the
        // whole document. The part on its own will not, which is the point.
        if (l.kind === 'repeat' && l.repeatOf && l.repeatLength) want = true;
      }
      if (want) {
        // the part's own tension where the box gives one ("Mitts ... 3.5 rows
        // = 5x5cm"), else the document's (wave E)
        var gs = sec.name ? gauge(text, sec.name) : null;
        var ln = line;
        if (gs && gs.source && gs.rowsPer4in > 0 && gs.source !== g.source) {
          ln = GAUGE_LABEL_RE.test(gs.source) ? gs.source : 'GAUGE: ' + gs.source;
        }
        sec.text = sec.text + '\n' + ln;
      }
    }
  }

  /**
   * The yarn key a motif's rounds refer to ("With CA", "Attach CB", "Using B")
   * is printed in the materials list, pages away from the part - and a part's
   * `text` is all that travels. So, like the gauge, the key is copied onto
   * the end of every part that uses one of its codes and does not define it
   * itself, as a line colors() reads: "Colours: (CA = Aran, CB = Burgundy)"
   * (wave E, from the renderer: Persian Tiles and the Stylecraft hood came out
   * all cream).
   */
  function carryColourKey(out, text) {
    var key;
    try { key = colors(text).legend; } catch (e) { return; }
    var codes = Object.keys(key || {});
    if (!codes.length) return;
    out.forEach(function (s) {
      if (!s || !s.text) return;
      var own = {};
      try { own = colors(s.text).legend || {}; } catch (e) { own = {}; }
      var used = codes.filter(function (k) {
        if (own[k]) return false;
        // the verb in any case, the code exactly as the key writes it ("with
        // a sl st" is not colour A)
        var re = new RegExp('\\b(?:[Ww]ith|[Uu]sing|[Ii]n|[Aa]ttach|[Jj]oin|[Rr]e-?join|[Cc]hange\\s+to|[Cc]hanging\\s+to)\\s+' +
          '(?:[Yy]arn\\s+|[Cc]olou?r\\s+)?' + escapeRe(k) + '\\b');
        return re.test(s.text);
      });
      if (!used.length) return;
      s.text += '\nColours: (' + codes.map(function (k) { return k + ' = ' + key[k]; }).join(', ') + ')';
    });
  }

  /** The placing notes splitSections() would hand each section, on their own. */
  function placement(text) {
    return splitSections(text).map(function (s) { return s.placement; });
  }

  // =====================================================================
  // 9. Colours - colorHex(), colors()
  // =====================================================================

  // ~130 yarn colour words. Values are deliberately a little muted: they are
  // drawn as yarn, not as screen primaries.
  var COLOR_TABLE = {
    // neutrals / naturals
    black: '#1c1c1c', white: '#fdfdfb', cream: '#f5ebd8', ivory: '#fffff0',
    ecru: '#d6cbb3', natural: '#e8dcc4', linen: '#faf0e6', bone: '#e3dac9',
    almond: '#efdecd', sand: '#e3cda4', beige: '#f0e2c8', oatmeal: '#e5dbc7',
    biscuit: '#e0c9a6', wheat: '#f5deb3', vanilla: '#f3e5ab', champagne: '#f7e7ce',
    pearl: '#eae0c8', blonde: '#e6be8a', nude: '#e3bc9a', tan: '#d2a86a',
    camel: '#c19a6b', khaki: '#c3b091', taupe: '#b3a394', latte: '#c8a882',
    caramel: '#c68e3f', honey: '#eab64b', toffee: '#a9743c', mocha: '#8b6f4e',
    coffee: '#6f4e37', chocolate: '#5c3a21', brown: '#7b4b28', chestnut: '#954535',
    walnut: '#5c4033', hazelnut: '#9c7248', cocoa: '#6b4423', fawn: '#d5b596',
    // greys
    grey: '#9e9e9e', gray: '#9e9e9e', silver: '#c0c0c0', pewter: '#96a8a1',
    slate: '#708090', ash: '#b2beb5', charcoal: '#36454f', graphite: '#45474b',
    smoke: '#848884', stone: '#a8a196', dove: '#c9c5c1', heather: '#a8a2b0',
    // reds / pinks
    red: '#d32f2f', crimson: '#dc143c', scarlet: '#e22c18', cherry: '#b3121e',
    brick: '#9c3a26', burgundy: '#6d071a', maroon: '#6e1414', wine: '#722f37',
    ruby: '#9b111e', pink: '#ffc0cb', blush: '#e39aa7', rose: '#d9607a',
    salmon: '#fa8072', coral: '#ff7f50', watermelon: '#fc6c85', strawberry: '#e33d4a',
    raspberry: '#b3446c', cerise: '#de3163', fuchsia: '#e83e8c', magenta: '#d6249f',
    // oranges / yellows
    peach: '#ffcba4', apricot: '#fbceb1', orange: '#f28c28', tangerine: '#f28500',
    pumpkin: '#ff7518', carrot: '#ed9121', ginger: '#b06500', rust: '#b7410e',
    terracotta: '#c76a4a', copper: '#b87333', bronze: '#cd7f32', amber: '#ffbf00',
    marigold: '#f4a300', gold: '#d4af37', mustard: '#d4a017', yellow: '#f5d547',
    lemon: '#f6ea5c', butter: '#f7e6a3', banana: '#ffe135', sunflower: '#ffc512',
    corn: '#fbec5d', cornsilk: '#fff8dc',
    // greens
    green: '#3f9142', emerald: '#2e8b57', jade: '#00a86b', forest: '#1f4d2e',
    pine: '#2a5c45', hunter: '#355e3b', olive: '#708238', moss: '#8a9a5b',
    fern: '#4f7942', sage: '#9caf88', mint: '#a8e6cf', seafoam: '#93e9be',
    pistachio: '#b5d99c', lime: '#9fd356', chartreuse: '#b5d000', avocado: '#78866b',
    // blues
    blue: '#2f6fb5', navy: '#1f2a5a', cobalt: '#0047ab', royal: '#2b4fbf',
    denim: '#4a6fa5', sky: '#87ceeb', azure: '#3d8bd4', cornflower: '#6495ed',
    periwinkle: '#a3aee0', powder: '#b0e0e6', ice: '#d6f0f5', teal: '#1d8a8a',
    turquoise: '#40e0d0', aqua: '#7fdbda', cyan: '#00ced1', peacock: '#1f7a8c',
    ocean: '#1f6f8b', lagoon: '#4aa3a2', blueberry: '#4f86c6', midnight: '#191970',
    twilight: '#2b3556', storm: '#4f5b66', dusk: '#4a4e69', steel: '#5b7c99',
    'baby blue': '#bcd4e6', 'baby pink': '#f4c2c2',
    // purples
    purple: '#7b3fa0', violet: '#8f5fd6', lavender: '#c3aee0', lilac: '#c8a2c8',
    mauve: '#b784a7', orchid: '#da70d6', plum: '#8e4585', grape: '#6f2da8',
    indigo: '#4b0082', amethyst: '#9966cc', iris: '#8a6fd1',
    // soft neutrals used as "whites"
    snow: '#fffafa', cloud: '#e8eaed', mist: '#dfe6e9', chalk: '#f2f0e6'
  };

  var LIGHTEN_RE = /^(light|lite|lt|pale|baby|soft|powder)$/;
  var DARKEN_RE = /^(dark|dk|deep|dusky|rich)$/;

  function hexBytes(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function byte2(n) {
    var v = Math.max(0, Math.min(255, Math.round(n))).toString(16);
    return v.length < 2 ? '0' + v : v;
  }
  function mixHex(hex, towards, amount) {
    var a = hexBytes(hex), b = hexBytes(towards);
    return '#' + byte2(a[0] + (b[0] - a[0]) * amount) +
      byte2(a[1] + (b[1] - a[1]) * amount) +
      byte2(a[2] + (b[2] - a[2]) * amount);
  }

  // Words that follow "in/with/using" but are never a yarn colour.
  var COLOR_STOP = {};
  ('each every all both the a an this that these those next same other half front back ' +
   'mr magic ring circle loop round rounds row rows rnd rnds st sts stitch stitches ' +
   'turn work working pattern total hook hand yarn wool color colour colors colours ' +
   'place between order addition general fact case way end ends side sides top bottom ' +
   'main contrast contrasting it its you your my our their one two three four five six ' +
   'seven eight nine ten first second third last long short same time times set sets ' +
   'photo photos left right back loops loop ' +
   // abbreviation-table words, so "with RS facing" / "in patt" never read as
   // a colour (04 H, 03 #19)
   'rs ws mm cm beg rem patt tog lp lps sp sps blo flo sk skip miss ' +
   'facing marker markers'
  ).split(' ').forEach(function (w) { COLOR_STOP[w] = true; });

  // The abbreviation table at the top of nearly every commercial PDF is
  // written in exactly the "X = word" shape a colour legend uses, so
  // `ch = chain` / `sc = single crochet` were being offered to the user as
  // yarn colours (03 #19, 04 H). A legend VALUE has to look like a colour.
  var TERM_STOP = {};
  ('chain,chains,stitch,stitches,crochet,double,treble,half,slip,space,spaces,' +
   'round,rounds,row,rows,repeat,together,skip,miss,increase,increasing,decrease,decreasing,' +
   'loop,loops,back,front,post,over,beginning,begin,remain,remaining,remainder,' +
   'continue,continuing,following,follow,pattern,patterns,tension,gauge,approximately,' +
   'millimeter,millimeters,millimetre,millimetres,centimeter,centimetres,inch,inches,' +
   'gram,grams,gramme,grammes,previous,alternate,as required,' +
   'single crochet,double crochet,half double crochet,treble crochet,slip stitch,' +
   'half treble,double treble,triple treble,back loop,front loop,back loop only,' +
   'front loop only,yarn over,chain space,stitch marker,right side,wrong side')
    .split(',').forEach(function (w) { if (w) TERM_STOP[w.trim()] = true; });

  // Does a legend value name a yarn colour, or an abbreviation-table term?
  function legendColour(raw) {
    var t = cleanName(raw);
    // "Azure / Turquiose": one shade per yarn range (wave F, King Cole)
    if (t.indexOf('/') > 0) {
      var sides = t.split(/\s*\/\s*/);
      return sides.length === 2 && legendColour(sides[0]) && legendColour(sides[1]);
    }
    if (!t || t.length < 2 || t.length > 24) return false;
    var low = t.toLowerCase();
    if (TERM_STOP[low]) return false;
    if (COLOR_STOP[low]) return false;
    if (stitchInfo(t)) return false;
    if (/^(?:main|contrast(?:ing)?|accent|background|border)\s+colou?r$/.test(low)) return true;
    if (/^colou?r\s+[a-z]$/.test(low)) return true;
    if (/^(?:mc|cc)$/.test(low)) return true;
    if (colorHex(t)) return true;
    // an unknown but capitalised shade name: "Twilight", "Chronicle", "Sea Mist"
    return /^[A-Z][A-Za-z'-]{2,15}(?:\s+[A-Za-z'-]{1,15})?$/.test(t);
  }

  function colorHex(name) {
    if (name === null || name === undefined) return null;
    // "Hot Pink / Fuchsia" (a shade per yarn range): the first that is known
    if (String(name).indexOf('/') > 0) {
      var parts = String(name).split('/');
      for (var pi = 0; pi < parts.length; pi++) {
        var ph = colorHex(parts[pi]);
        if (ph) return ph;
      }
      return null;
    }
    var s = String(name).toLowerCase().replace(/[^a-z\s-]+/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/\s+(?:yarn|wool|colou?r|thread)$/, '').trim();
    if (!s) return null;
    if (/^colou?r\s+[a-z]$/.test(s)) return null;      // "Color A"
    if (/^(?:mc|cc|pc|a|b|c|d|e|f)$/.test(s)) return null;  // scheme letters
    if (/^[a-z]$/.test(s)) return null;
    if (COLOR_TABLE[s]) return COLOR_TABLE[s];

    var m = /^([a-z]+)[\s-]+(.+)$/.exec(s);
    if (m) {
      var mod = m[1], rest = m[2];
      var base = COLOR_TABLE[rest] || COLOR_TABLE[rest.split(' ').pop()] || null;
      if (base) {
        if (LIGHTEN_RE.test(mod)) return mixHex(base, '#ffffff', 0.35);
        if (DARKEN_RE.test(mod)) return mixHex(base, '#000000', 0.30);
        if (/^(bright|hot|neon|vivid)$/.test(mod)) return base;
        return base;                                   // "heather grey", "sea green"
      }
    }
    var last = s.split(' ').pop();
    if (last !== s && COLOR_TABLE[last]) return COLOR_TABLE[last];
    return null;
  }

  // --- colour names ------------------------------------------------------

  function cleanName(s) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    t = t.replace(/[.,;:!]+$/, '').trim();
    t = t.replace(/\s+(?:yarn|wool|thread)$/i, '').trim();
    if (/^colou?r\s+[a-z]$/i.test(t)) return titleCase(t);
    if (/^(?:mc|cc)$/i.test(t)) return t.toUpperCase();
    return t;
  }

  // Is this captured word plausibly a yarn colour?
  function looksLikeColor(raw, legendVals) {
    var t = cleanName(raw);
    if (!t) return false;
    if (/^colou?r\s+[a-z]$/i.test(t)) return true;
    if (/^(?:mc|cc)$/i.test(t)) return true;
    if (/^(?:main|secondary|contrast(?:ing)?|accent)\s+colou?r$/i.test(t)) return true;
    var low = t.toLowerCase();
    // a yarn code the key defines ("Using B", "Attach CB in ...") - written in
    // capitals, so "with a sl st" never reads as colour A
    if (legendVals && legendVals[low] && (t.length > 2 || t === t.toUpperCase())) return true;
    if (/^[a-z]$/i.test(t)) return false;
    if (t.length > 24) return false;
    if (COLOR_STOP[low]) return false;
    if (stitchInfo(t)) return false;
    if (legendVals && legendVals[low]) return true;
    if (colorHex(t)) return true;
    // a capitalised word we do not know ("Twilight", "Seaglass")
    return /^[A-Z][a-z]{2,15}$/.test(t);
  }

  var LEGEND_RE = /(?:^|[(\[,;])\s*([A-Za-z]{1,3})\s*=\s*([A-Za-z][A-Za-z '\-\/]{1,23}?)\s*(?=[)\]]|,|;|$)/g;
  // "In Twilight :", "With MC", and - the amigurumi idiom expand() never read -
  // the same phrase sitting straight after the row marker: "Rnd 1: With black,
  // ch 2, 6 sc" (04 H).
  // Wave F: "main color" / "secondary color" are the colour (the baphomet's
  // "Starting in secondary color." / "CC to main color in last stitch of
  // R12"), not the word "main" - generic roles are named as written.
  var C_ROLE = '(?:main|secondary|contrast(?:ing)?|accent)\\s+colou?r\\b';
  var C_IN = new RegExp('^\\s*(?:(?:rnds?|rounds?|rows?|r)?\\.?\\s*\\d+(?:\\s*[-&+]\\s*\\d+)?\\s*(?:\\([^)]{0,14}\\))?\\s*[:.)]\\s*)?(?:star(?:t|)ing\\s+)?(?:in|with|using|w\\/)\\b\\s*(?:the\\s+)?(' + C_ROLE + '|colou?r\\s+[a-z]\\b|[A-Za-z][A-Za-z\'-]*)', 'i');
  var C_CHANGE = new RegExp('\\b(?:colou?r\\s*change|change|changing|switch|switching|cc)\\s+to\\s+(?:the\\s+)?(' + C_ROLE + '|colou?r\\s+[a-z]\\b|[A-Za-z][A-Za-z\'-]*)', 'ig');
  // King Cole: "Using Yarn A make 147 ch", "join with Yarn B at end of final
  // st", "Row 8 Repeat Row 6 joining with Yarn C at end of row", "re-join Yarn
  // I", "pick up Yarn A", "continue with Yarn D". The letter is the key's code.
  var C_YARN = /\b(?:[Uu]sing|[Ww]ith|[Jj]oin(?:ing)?(?:\s+with)?|[Rr]e-?join(?:ing)?(?:\s+with)?|[Pp]ick(?:ing)?\s+up|[Cc]ontinu(?:e|ing)\s+with|[Cc]hang(?:e|ing)\s+to)\s+(?:the\s+)?[Yy]arn\s+([A-Z])\b/g;
  // A change made at the END of the row it is written in: "changing to black
  // in last 2 loops", "join with Yarn B at end of final st", "CC to main color
  // in last stitch of R12". The new colour is the NEXT row's (wave F).
  var C_END_RE = /^(?:\s*(?:the\s+)?(?:last|final)\s+(?:st|stitch|loop)|[^.;]{0,48}?\b(?:in\s+(?:the\s+)?(?:last|final)\s+(?:\d+\s+|two\s+|2\s+)?(?:st|sts|stitch(?:es)?|loops?|lps?|yo|yarn\s+over)\b|at\s+(?:the\s+)?end\s+of\s+(?:the\s+)?(?:row|rnd|round|final|last)\b))/i;
  var C_ATTACH = /\b(?:[Aa]ttach|[Jj]oin|[Rr]e-?join)\s+(?:yarn\s+|colou?r\s+)?([A-Z]{1,2}|[A-Z][a-z]+)\b(?=\s+(?:in|into|to|at|with)\b)/g;
  var C_OFF = /\bfasten\s+off\s+(?:the\s+)?(colou?r\s+[a-z]\b|[A-Za-z][A-Za-z'-]*)/ig;
  var C_INCOLOR = /\bin\s+(colou?r\s+[a-z])\b/ig;
  var C_ADDYARN = /\badd\s+([A-Za-z][A-Za-z'-]*)\s+yarn\b/ig;

  // Colour instructions carried by one line / note, in reading order.
  // kind: 'base' (sets the working colour) | 'off' (ends a colour)
  function colorPhrases(text, legendVals, baseOnly) {
    var s = trimLine(text);
    var hits = [];
    var m;
    if (!s) return hits;

    // Wave F: `end` marks a change made at the end of this row (C_END_RE).
    function endsRow(m) {
      return C_END_RE.test(s.slice(m.index + m[0].length));
    }

    m = C_IN.exec(s);
    if (m && looksLikeColor(m[1], legendVals)) hits.push({ at: m.index, kind: 'base', name: cleanName(m[1]) });

    C_CHANGE.lastIndex = 0;
    while ((m = C_CHANGE.exec(s)) !== null) {
      if (looksLikeColor(m[1], legendVals)) {
        hits.push({ at: m.index, kind: 'base', name: cleanName(m[1]), end: endsRow(m) });
      }
    }
    C_YARN.lastIndex = 0;
    while ((m = C_YARN.exec(s)) !== null) {
      hits.push({ at: m.index, kind: 'base', name: 'Yarn ' + m[1], code: m[1], end: endsRow(m) });
    }
    // "Attach CB in the back lp of any dc", "Join C in any ch-3 sp" - how a
    // motif round changes colour (wave E)
    C_ATTACH.lastIndex = 0;
    while ((m = C_ATTACH.exec(s)) !== null) {
      // a code the key defines, or a real colour word - never "Attach Arms"
      var an = cleanName(m[1]);
      if ((legendVals && legendVals[an.toLowerCase()]) || (an.length > 2 && colorHex(an))) {
        hits.push({ at: m.index, kind: 'base', name: an, end: endsRow(m) });
      }
    }
    C_OFF.lastIndex = 0;
    while ((m = C_OFF.exec(s)) !== null) {
      if (looksLikeColor(m[1], legendVals)) hits.push({ at: m.index, kind: 'off', name: cleanName(m[1]) });
    }
    if (!baseOnly) {
      C_INCOLOR.lastIndex = 0;
      while ((m = C_INCOLOR.exec(s)) !== null) {
        hits.push({ at: m.index, kind: 'mention', name: cleanName(m[1]) });
      }
      C_ADDYARN.lastIndex = 0;
      while ((m = C_ADDYARN.exec(s)) !== null) {
        if (looksLikeColor(m[1], legendVals)) hits.push({ at: m.index, kind: 'mention', name: cleanName(m[1]) });
      }
    }
    hits.sort(function (a, b) { return a.at - b.at; });
    return hits;
  }

  function textLines(text) {
    if (text === null || text === undefined) return [];
    if (typeof text === 'string') return text.split(/\r\n|\r|\n/);
    if (Object.prototype.toString.call(text) === '[object Array]') {
      return text.map(function (x) {
        return (x && typeof x === 'object' && x.text !== undefined) ? String(x.text) : String(x == null ? '' : x);
      });
    }
    return String(text).split(/\r\n|\r|\n/);
  }

  var YARN_CODE_AFTER_RE = /\b\d{2,5}\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(C[A-Z]|MC)\b/g;
  var YARN_CODE_BEFORE_RE = /(?:^|[\s,;:])([A-J])\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+\d{3,5}\b/g;
  var YARN_TABLE_RE = /^([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+)?)\s*\(\d{3,5}\)\s*(?:x\s*\d+\s+)?([A-J])(?:\s+([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+)?)\s*\(\d{3,5}\)\s*(?:x\s*\d+)?)?\s*$/;

  function colors(text) {
    var raws = textLines(text);
    var legend = {};
    var legendVals = {};
    var names = [];
    var seen = {};
    var i, m, t;

    function add(name) {
      var n = cleanName(name);
      if (!n) return;
      var k = n.toLowerCase();
      if (seen[k]) return;
      seen[k] = true;
      names.push(n);
    }

    // pass 0: the yarn list itself names the codes - "3 skeins each 313 Aran
    // CA and 376 Burgundy CB" (Red Heart), "Colour used A Black 1002, B Cream
    // 1005" (Stylecraft). First one wins, so a second design's key further
    // down the leaflet never renames the first's (wave E: both motifs came
    // out all cream).
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (!t) continue;
      var lk = [], lm;
      // ("...313 Aran" / "CA and 376 Burgundy CB." - the code wraps)
      var t2 = t + ' ' + trimLine(raws[i + 1] || '');
      YARN_CODE_AFTER_RE.lastIndex = 0;
      while ((lm = YARN_CODE_AFTER_RE.exec(t2)) !== null) lk.push([lm[2], lm[1]]);
      if (/\bcolou?rs?\b/i.test(t) || /\bcolou?rs?\b/i.test(trimLine(raws[i - 1] || ''))) {
        YARN_CODE_BEFORE_RE.lastIndex = 0;
        while ((lm = YARN_CODE_BEFORE_RE.exec(t)) !== null) lk.push([lm[1], lm[2]]);
      }
      // King Cole's two-range table: "Azure (3366) x 2 A Turquiose (4044) x 3"
      // - one shade per yarn range either side of the code (wave F).
      var yt = YARN_TABLE_RE.exec(t);
      if (yt) {
        var y1 = yt[1].trim(), y2 = yt[3] ? yt[3].trim() : '';
        // "Violet (717) x 1 E Violet (4038) x 2" is one shade, said once
        lk.push([yt[2], y2 && y2.toLowerCase() !== y1.toLowerCase() ? y1 + ' / ' + y2 : y1]);
      }
      lk.forEach(function (p) {
        var k0 = p[0].toUpperCase(), v0 = cleanName(p[1]);
        if (!v0 || stitchInfo(v0) || legend[k0]) return;
        legend[k0] = v0;
        legendVals[v0.toLowerCase()] = true;
      });
    }

    // pass 1: the legend, so later lines can lean on its colour words
    for (i = 0; i < raws.length; i++) {
      t = trimLine(raws[i]);
      if (!t || t.indexOf('=') < 0) continue;
      LEGEND_RE.lastIndex = 0;
      while ((m = LEGEND_RE.exec(t)) !== null) {
        var key = m[1].toUpperCase();
        var val = cleanName(m[2]);
        if (!val || val.length < 2) continue;
        if (/^\d/.test(val)) continue;
        if (stitchInfo(val)) continue;
        if (stitchInfo(key)) continue;            // "SC = single crochet"
        if (!legendColour(val)) continue;         // "CH = chain"
        if (!legend[key]) legend[key] = val;
        legendVals[val.toLowerCase()] = true;
      }
    }
    Object.keys(legend).forEach(function (k) { add(legend[k]); });

    // pass 2: colour phrases in reading order
    for (i = 0; i < raws.length; i++) {
      colorPhrases(raws[i], legendVals, false).forEach(function (hit) {
        // "with Yarn B" names the key's shade when the key gives one
        add(hit.code && legend[hit.code] ? legend[hit.code] : hit.name);
      });
    }

    return { legend: legend, names: names };
  }

  // =====================================================================
  // 10. expand() - one entry per produced stitch
  // =====================================================================

  var FILL_MARK = { fillMark: true };

  // --- stitch geometry (3D wave A) --------------------------------------
  // Heights are in sc units and come from the folk "flat circle" rates:
  // N_flat = 2*pi*h/w, so 6 sc per round flat => h/w = 6/2pi = 0.955, 8 hdc
  // => 1.27, 12 dc => 1.91, 16 tr => 2.55. Rounded to the reference table in
  // docs/brainstorm/3d/01-geometry-truth.md Part 1.2, which is what the
  // renderer is measured against.
  //
  //   [prefix, type, US height, UK height]
  // UK terms are one rung shorter than they read: UK dc = US sc, UK htr = US
  // hdc, UK tr = US dc, UK dtr = US tr, UK ttr/trtr = US dtr (03 #9).
  var STITCH_H = PROFILE.stitchH;
  // A bobble / puff / cluster stands as tall as whatever it is made of, which
  // the words rarely say - so it is left PENDING and resolved to the row's
  // dominant height at the end of expand().
  var H_PENDING = null;
  var W_SL = PROFILE.slWidth;                   // a slip stitch is narrower than a stitch

  // Affixes that decorate a stitch name without changing how tall it is.
  var TOK_LEAD_RE = /^(?:inv(?:isible)?|spike|crossed|cross|foundation|standing|extended|ext|linked|back|front|reverse|rev)+/;
  var TOK_TAIL_RE = /(?:inc(?:rease)?|incr|dec(?:rease)?|\d*tog(?:ether)?)$/;

  // -> { t, h, hUk } - the geometric family of a normalised token.
  function stitchFamily(bare) {
    var b = bare;
    var i;
    if (/(?:puff)/.test(b)) return { t: 'puff', h: H_PENDING, hUk: H_PENDING };
    if (/(?:bbl|bobble|popcorn|cluster|shell)/.test(b)) {
      return { t: 'bbl', h: H_PENDING, hUk: H_PENDING };
    }
    for (i = 0; i < STITCH_H.length; i++) {
      if (STITCH_H[i][0].test(b)) return { t: STITCH_H[i][1], h: STITCH_H[i][2], hUk: STITCH_H[i][3] };
    }
    b = b.replace(TOK_LEAD_RE, '').replace(TOK_TAIL_RE, '');
    for (i = 0; i < STITCH_H.length; i++) {
      if (STITCH_H[i][0].test(b)) return { t: STITCH_H[i][1], h: STITCH_H[i][2], hUk: STITCH_H[i][3] };
    }
    return { t: 'sc', h: 1, hUk: 1 };
  }

  /**
   * One stitch token, with the geometry the 3D model needs.
   * @param {string} word    the abbreviation as written
   * @param {boolean} [uk]   resolve heights in UK terms
   * @returns {{p:number,c:number,t:string,h:number|null,w:number,
   *            post:('front'|'back'|null),base:string}|null}
   */
  function stitchTok(word, uk) {
    var info = stitchInfo(word);
    if (!info) return null;
    var bare = String(word).toLowerCase().replace(/[^a-z0-9]/g, '');
    var post = null;
    var pm = /^(fp|bp)(trtr|dtr|htr|hdc|sc|dc|tr)$/.exec(bare);
    if (pm) { post = pm[1] === 'fp' ? 'front' : 'back'; bare = pm[2]; }
    var fam = stitchFamily(bare);
    var t = fam.t;
    var h = uk ? fam.hUk : fam.h;
    if (info.p === 2 && info.c === 1) t = 'inc';
    else if (info.p === 1 && info.c >= 2) t = 'dec';
    return { p: info.p, c: info.c, t: t, h: h, w: t === 'sl' ? W_SL : 1, post: post, base: fam.t };
  }

  // A ceiling on one row's stitch list. A lace/granny round that is expanded
  // from the round below grows its own `prevCount` every round, so a pattern
  // that repeats such a round doubles the list each time - 40 rounds of it
  // would exhaust memory. No real row is this long; anything that reaches the
  // cap is a misreading, and a misreading must fail, not hang.
  var MAX_STITCHES = 20000;

  function cell(t, h, w) {
    return { t: t, c: null, h: h === undefined ? 1 : h, w: w === undefined ? 1 : w };
  }

  // A front/back-post stitch keeps saying so on its record (wave E, for the
  // renderer's relief: "Dcfp"/"FPdc" used to come out as a plain dc).
  function postOf(c, tok) {
    if (tok && tok.post) c.post = tok.post;
    return c;
  }

  // Which loop a whole row is worked into: "Rnd 2 (Work all in Back Lps)",
  // "blo sc 10", "Dc BLO along row", "working into back loops only", "tbl".
  var LP_BLO_RE = /\b(?:blo|bl|tbl|back\s+(?:lps?|loops?)(?:\s+only)?|through\s+(?:the\s+)?back\s+loops?|back\s+loop\s+only)\b/i;
  var LP_FLO_RE = /\b(?:flo|fl|tfl|front\s+(?:lps?|loops?)(?:\s+only)?|through\s+(?:the\s+)?front\s+loops?|front\s+loop\s+only)\b/i;

  function rowLoop(instr) {
    var s = String(instr || '');
    // "join in both lps of first sc" is how the round closes, not how it is worked
    s = s.replace(/\bjoin\b[^,;.]*\blps?\b[^,;.]*/gi, '');
    var b = LP_BLO_RE.test(s), f = LP_FLO_RE.test(s);
    if (b && !f) return 'blo';
    if (f && !b) return 'flo';
    return null;
  }

  // n produced stitches of `tok`, repeated `times`. The second and later
  // stitches of ONE increase carry 'inc+' so a consumer can tell "one increase
  // of two" from "two separate increases" (01 §1.4 detection rule 1).
  function emit(tok, times) {
    var out = [], i, j;
    if (!(times > 0)) return out;
    if (times * Math.max(1, tok.p) > MAX_STITCHES) times = Math.floor(MAX_STITCHES / Math.max(1, tok.p));
    for (i = 0; i < times; i++) {
      for (j = 0; j < tok.p; j++) {
        out.push(postOf(cell(j > 0 && tok.t === 'inc' ? 'inc+' : tok.t, tok.h, tok.w), tok));
      }
    }
    return out;
  }

  // n stitches worked into ONE position of the round below: an increase of n.
  // Only a plain 1-for-1 stitch becomes an increase; an `inc`/`dec` token that
  // already says what it is keeps its own meaning.
  function incRun(tok, n) {
    if (!(n >= 2) || tok.p !== 1 || tok.c !== 1) return emit(tok, n > 0 ? n : 0);
    var out = [], i;
    for (i = 0; i < n; i++) out.push(postOf(cell(i === 0 ? 'inc' : 'inc+', tok.h, tok.w), tok));
    return out;
  }

  // One stitch that eats `n` positions of the round below: a decrease.
  function decCell(tok) { return postOf(cell('dec', tok.h, tok.w), tok); }

  function runOf(type, height, n) {
    var out = [], i;
    if (n > MAX_STITCHES) n = MAX_STITCHES;
    for (i = 0; i < n; i++) out.push(cell(type, height, type === 'sl' ? W_SL : 1));
    return out;
  }

  function cloneList(list) {
    var out = [], i;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e === FILL_MARK) continue;
      // `free` and `loop` travel with the clone: a starred corner is expanded
      // ONCE and cloned once per corner, and every clone's chains stand beside
      // the anchor the same way the original's do (markCornerChains) - and
      // every clone of `[ch 3, sc in next sp]` is the same slack loop.
      var o = { t: e.t, c: e.c, h: e.h, w: e.w, g: e.g, free: e.free, loop: e.loop, post: e.post };
      // wave I: a repeat tag travels too (present only under repeatGroups)
      if (e.rp) o.rp = e.rp;
      out.push(o);
    }
    return out;
  }

  function paint(list, colr) {
    var out = [], i;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e === FILL_MARK) { out.push(e); continue; }
      var pc = { t: e.t, c: colr, h: e.h, w: e.w, g: e.g, free: e.free, loop: e.loop, post: e.post };
      if (e.rp) pc.rp = e.rp;
      out.push(pc);
    }
    return out;
  }

  // =====================================================================
  // 8c. Per-stitch WIDTH: who shares the width of what they are worked into
  //
  // 01 §1.2 states the rule twice: a chain space is `k` wide and 0 tall, and
  // "groups worked into one place share the width of what they are worked
  // into". A stitch worked into a stitch is one wide, and an increase is two
  // stitches side by side in the new round - that is why `Sigma w` = count for
  // every amigurumi round and why a +6 round is 6 wider than the one below.
  // But a shell, a cluster or a corner group worked into ONE chain space does
  // not widen the fabric by its stitch count: the Premier wrap's shell row
  // puts eight positions (sc, ch 3, tr, dc, hdc, sc) into one ch-3 space plus
  // the stitch it skips over, and the finished wrap is 405 stitches wide at
  // every one of its 46 rows, not 808. So those eight positions divide the
  // four positions they consume between them.
  //
  // The division cannot be done where the words are read: a repeat unit is
  // expanded ONCE and then cloned once per anchor, long after. So each cell
  // that shares carries a share id, and one {w, n} record says how wide the
  // anchor is and how many cells were in the unit. Every clone of that unit
  // then divides the same anchor between the same n cells - which is exactly
  // what the fabric does, one anchor per repeat.
  // ---------------------------------------------------------------------

  /** Open a share over an anchor `w` positions wide. Under 2 there is nothing
   *  to share: one stitch into one stitch is one stitch wide. */
  function openShare(ctx, w) {
    if (!ctx) return;
    ctx.share = null;
    if (!(w >= 2)) return;
    ctx.shareId = (ctx.shareId || 0) + 1;
    var id = 's' + ctx.shareId;
    ctx.shares[id] = { w: w, n: 0 };
    ctx.share = id;
  }

  /** These cells go into the anchor the open share names. */
  function joinShare(ctx, cells) {
    if (!ctx || !ctx.share || !cells) return;
    var rec = ctx.shares[ctx.share], i;
    for (i = 0; i < cells.length; i++) {
      if (!cells[i] || cells[i] === FILL_MARK) continue;
      cells[i].g = ctx.share;
      rec.n++;
    }
  }

  // The stitch the group sits over: "(sc, ch 3, tr, dc, hdc, sc) in this ch-3
  // sp, sk next st" consumes the space AND the skipped stitch, so the group is
  // four positions wide, not three.
  function widenShare(ctx, extra) {
    if (ctx && ctx.share && extra > 0) ctx.shares[ctx.share].w += extra;
  }

  function closeShare(ctx) { if (ctx) ctx.share = null; }

  /**
   * A granny corner - "(3tr, 2ch, 3tr) in next 2ch sp" - is a group with a
   * chain run in the MIDDLE of it, and the chain run is the corner space the
   * NEXT round will work into. That new space is not part of the old one: it is
   * fabric this round added, one position per chain (01 §1.2), and it is the
   * whole reason a granny square lies flat while its stitch count grows by only
   * twelve a round. So the trebles divide the 2-wide space between them and the
   * new 2 chains stand beside it: the corner is 4 wide, not 2.
   *
   * Marked here, honoured in applyShares - and only for a MOTIF, which is what
   * `cornerGroups` between three and eight means. The Premier wrap's shell row
   * puts the same shape (sc, ch 3, tr, dc, hdc, sc) into every one of 101 ch-3
   * spaces across a flat row, and 101 of them is not a corner: there the whole
   * unit divides the space it sits in, which is what keeps the wrap 405 wide.
   */
  function markCornerChains(ctx, cells) {
    if (!ctx || !ctx.share || !cells) return;
    var rec = ctx.shares[ctx.share], i, seen = 0, freed = 0;
    // stitches before the chain run, chains, then stitches after it
    var chFrom = -1, chTo = -1;
    for (i = 0; i < cells.length; i++) {
      if (!cells[i] || cells[i] === FILL_MARK) continue;
      if (cells[i].t === 'ch') { if (chFrom < 0) chFrom = i; chTo = i; }
      else if (chFrom < 0) seen++;
      else if (chTo === i - 1 || freed) freed++;
    }
    if (chFrom < 0 || !seen || !freed) return;
    for (i = chFrom; i <= chTo; i++) {
      if (!cells[i] || cells[i].t !== 'ch' || !cells[i].g) continue;
      cells[i].free = true;
      rec.free = (rec.free || 0) + 1;
    }
  }

  /**
   * How wide one chain of a LOOP is.
   *
   * 01 §1.2 gives a made chain two readings and only two: a chain that bridges
   * `k` skipped stitches is `k` wide (one per skipped stitch, because it has to
   * reach across them), and a chain that sits INSIDE the anchor the fragment
   * before it worked into divides that anchor (joinShare). It says nothing
   * about the third thing a chain run does, which is most of open lace: a run
   * made BETWEEN two consecutive anchors and closed by one stitch in the next
   * one - `ch 3, sc in next ch-3 sp`. That is a LOOP, and a loop is slack. Its
   * two ends are a stitch apart in the round below and the chains arch over the
   * gap, so the width it adds to the fabric is its CHORD, not its length: pull
   * it taut and it spans about three quarters of the chains it is made of.
   *
   * Measured against Red Heart's Persian Tiles First Square, whose rounds 4-6
   * are nothing but these loops (round 5 is twenty ch-3 loops and twenty sc).
   * Reading every loop chain as a full stitch made round 5 grow by 29 in one
   * round - twice the rate a dc-height square can lie flat at (01 §1.4 puts a
   * k=4 motif in dc at 2pi*1.91*1.273 = 15.3 a round) - so the square came out
   * ruffled at the round that should have been its flattest.
   *
   * 0.75 is a calibration, not a theorem: it is the one number that brings the
   * Persian rounds' growth back inside the flat band without moving any round
   * whose width is already pinned by what it consumed (see applyLoopWidths).
   * Exported on `Patterns` so the geometry owner reads the same constant.
   */
  var LOOP_CHAIN_W = 0.75;

  /**
   * The loop calibration, applied to a whole row at once - and only if it can
   * be applied without lying about the fabric.
   *
   * A row worked right across the row below spends every anchor it is given,
   * and the width of what it spent is a floor its own width cannot go under: a
   * slack loop may add less than a stitch, but a row of them cannot end up
   * narrower than the fabric they are worked into. The Premier wrap's mesh rows
   * are exactly that case - `Ch 6, sc in 3rd ch of next ch-3 sp, * ch 3, sc in
   * next ch-3 sp; rep from * across` is 101 loops across a 404-wide row below,
   * and scaling them would report a 74"-long wrap as 328 stitches wide at every
   * other row. So consumption wins: a row whose Sigma w is pinned that way
   * keeps its loop chains a full stitch wide, and the calibration is a no-op.
   *
   * Red Heart's Persian Tiles round 4 is the same guard seen from the other
   * side: its two ch-3 runs per repeat are not closed by a single stitch (one
   * runs into the `(sc, ch 2, sc)` corner group, the other into `dc in next 3
   * sc`), so they are never marked as loops at all - and even if they were, the
   * floor would refuse to make round 4 narrower than round 3.
   *
   * @param {Array} list    cells, after applyShares
   * @param {number} belowW Sigma w of the round below, 0 when unknown
   * @returns {void}
   */
  function applyLoopWidths(list, belowW) {
    var i, e, loops = [], total = 0;
    if (!list || !list.length) return;
    for (i = 0; i < list.length; i++) {
      e = list[i];
      if (!e || e === FILL_MARK) continue;
      total += (typeof e.w === 'number' && isFinite(e.w)) ? e.w : 1;
      if (e.loop) { if (e.t === 'ch') loops.push(e); else delete e.loop; }
    }
    if (!loops.length) return;
    var shrunk = total;
    for (i = 0; i < loops.length; i++) {
      if (loops[i].w > LOOP_CHAIN_W) shrunk -= loops[i].w - LOOP_CHAIN_W;
    }
    var pinned = belowW > 0 && shrunk < belowW - 1e-9;
    for (i = 0; i < loops.length; i++) {
      if (!pinned && loops[i].w > LOOP_CHAIN_W) loops[i].w = LOOP_CHAIN_W;
      delete loops[i].loop;
    }
  }

  // A motif has three to eight corners; see roundStruct's CORNERS_MIN/MAX.
  function cornerGroupCount(list) {
    var n = 0, i, inGroup = false, hasCh = false, after = false;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || e === FILL_MARK) continue;
      // a fresh 'inc' both closes the group before it and opens the next one:
      // in a granny round the corners sit shoulder to shoulder
      if (e.t === 'inc') {
        if (inGroup && hasCh && after) n++;
        inGroup = true; hasCh = false; after = false;
        continue;
      }
      if (!inGroup) continue;
      if (e.t === 'ch') { hasCh = true; continue; }
      if (e.t === 'inc+') { if (hasCh) after = true; continue; }
      if (hasCh && after) n++;
      inGroup = false;
    }
    if (inGroup && hasCh && after) n++;
    return n;
  }

  /** Divide each anchor between the cells worked into it. A stitch is never
   *  made WIDER this way - a lone sc in a ch-3 space gathers the space, it
   *  does not become three stitches wide. */
  function applyShares(list, shares) {
    var i, e, rec, w;
    if (!list || !shares) return;
    var k = cornerGroupCount(list);
    var motif = k >= CORNERS_MIN && k <= CORNERS_MAX;
    for (i = 0; i < list.length; i++) {
      e = list[i];
      if (!e || e === FILL_MARK || !e.g) continue;
      rec = shares[e.g];
      if (motif && e.free) { delete e.g; delete e.free; continue; }
      if (rec) {
        var denom = rec.n - (motif ? (rec.free || 0) : 0);
        if (denom > 0) {
          w = rec.w / denom;
          if (w < e.w) e.w = w;
        }
      }
      delete e.g;
      if (e.free) delete e.free;
    }
  }

  // How many positions of the round below the anchor a phrase names covers.
  // "in next ch-3 sp" says three; "in next sc" says one; a bare "in next sp"
  // says nothing at all, and guessing it from the round below's widest space
  // reads a granny round's own new corner loop as part of the space it grew
  // out of - so an unnumbered space shares nothing and every stitch in it
  // stays one wide.
  function anchorWidth(text) {
    return chSpWidth(text);
  }

  function sumWidth(list) {
    var t = 0, i;
    for (i = 0; i < list.length; i++) {
      if (!list[i] || list[i] === FILL_MARK) continue;
      t += (typeof list[i].w === 'number' && isFinite(list[i].w)) ? list[i].w : 1;
    }
    return Math.round(t * 1e6) / 1e6;
  }

  // Is everything this fragment made a chain? A made chain either bridges to
  // the next anchor (one wide per chain, 01 §1.2) or sits inside the anchor
  // the fragment before it worked into, and only the words that come next say
  // which.
  function allChain(list) {
    var i, any = false;
    for (i = 0; i < list.length; i++) {
      if (!list[i] || list[i] === FILL_MARK) continue;
      if (list[i].t !== 'ch') return false;
      any = true;
    }
    return any;
  }

  // Did this fragment make exactly ONE stitch? That is what closes a chain run
  // into a loop: `ch 3, sc in next ch-3 sp` lands one stitch in the next anchor,
  // while `dc in next 3 sc` or a bracket group starts a new block of fabric and
  // the chains that reached it were pulled taut getting there.
  function oneStitch(list) {
    var i, n = 0;
    if (!list) return false;
    for (i = 0; i < list.length; i++) {
      if (!list[i] || list[i] === FILL_MARK) continue;
      if (list[i].t === 'ch') return false;
      if (++n > 1) return false;
    }
    return n === 1;
  }

  var SKIP_LEAD_RE = /^[\s,;*]*(?:skip|miss|sk)\b/i;

  /**
   * Where a list's TRAILING run of made chains begins, or -1 when it does not
   * end in one.
   *
   * A repeat unit that ends in a chain run is closed across a SEAM the reader
   * crosses once and the fabric crosses every repeat: `[sc in next sp, ch 3]
   * twice` closes each copy's run with the next copy's own single stitch, and
   * `* ... ch 3 ** sc in next dc` closes the head's run with the tail's. Only
   * the copies that really are followed by that stitch count - the last one runs
   * into whatever comes after the repeat, which the reader has already judged -
   * which is why a round of loops can come out a fraction short of a whole
   * number of stitch widths.
   */
  function trailingChainAt(list) {
    var i = list ? list.length - 1 : -1, at = -1;
    while (i >= 0 && list[i] && list[i] !== FILL_MARK && list[i].t === 'ch') { at = i; i--; }
    return at;
  }

  /** Mark the chain run from `from` to the end of `cells` as a slack loop. */
  function markSeamLoop(cells, from) {
    var i;
    if (from < 0 || !cells) return;
    for (i = from; i < cells.length; i++) {
      if (cells[i] && cells[i] !== FILL_MARK && cells[i].t === 'ch') cells[i].loop = true;
    }
  }

  // The stitches of one bracket group all worked into a single stitch or space
  // (a granny corner, a shell, a cluster): the first becomes the increase, the
  // rest 'inc+'. Chain spaces inside the group keep their own type, so a
  // `(3tr, 2ch, 3tr)` corner still reports its 2-chain gap.
  function asIncGroup(list) {
    var out = [], i, first = true;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e === FILL_MARK) { out.push(e); continue; }
      var ig = e.t === 'ch' ? { t: e.t, c: e.c, h: e.h, w: e.w, g: e.g } :
        { t: first ? 'inc' : 'inc+', c: e.c, h: e.h, w: e.w, g: e.g, post: e.post };
      if (e.rp) ig.rp = e.rp;
      out.push(ig);
      if (e.t === 'ch') continue;
      first = false;
    }
    return out;
  }

  function countable(list) {
    var n = 0, i;
    for (i = 0; i < list.length; i++) if (list[i] !== FILL_MARK && list[i].t !== 'ch') n++;
    return n;
  }

  // A motif has between three and eight corners. Anything outside that is a
  // mesh, a ring of chain spaces or a misreading, and naming it "the corners"
  // would be worse than admitting the round said nothing.
  var CORNERS_MIN = 3, CORNERS_MAX = 8;

  /**
   * The anchors one expanded round leaves for the next: its chain spaces, the
   * clusters it worked into a single place, and the gaps between those
   * clusters. All of it read back off the stitch list, which is the only
   * record of what the round actually made.
   *
   * A `(3tr, 2ch, 3tr)` corner is one cluster with its chain space INSIDE it,
   * which is what tells a corner from a side: a cluster carrying a chain run
   * is a corner group, and the gaps between neighbouring clusters (walked
   * circularly, because a round has no ends) are the side spaces the next
   * round works into.
   *
   * `width` is the round's own Sigma w, kept here because it is the floor the
   * next round's loop calibration is measured against (applyLoopWidths).
   *
   * @param {Array} list  cells as expand() hands them out
   * @returns {{spaces:number, sizes:Object, spaceW:number, groups:number,
   *            corners:number, cornerW:number, between:number, perSide:number,
   *            width:number}}
   */
  function roundStruct(list) {
    var res = { spaces: 0, sizes: {}, spaceW: 0, groups: 0, corners: 0,
      cornerW: 0, between: 0, perSide: 0, width: 0 };
    if (!list || !list.length) return res;
    res.width = sumWidth(list);
    var n = list.length, i, j, runs = [], groups = [];
    for (i = 0; i < n; ) {
      if (list[i] && list[i].t === 'ch') {
        j = i;
        while (j < n && list[j] && list[j].t === 'ch') j++;
        runs.push({ s: i, e: j - 1, w: j - i });
        i = j;
      } else i++;
    }
    for (i = 0; i < n; ) {
      if (list[i] && list[i].t === 'inc') {
        j = i + 1;
        var last = i;
        while (j < n && list[j] && (list[j].t === 'inc+' || list[j].t === 'ch')) {
          if (list[j].t === 'inc+') last = j;
          j++;
        }
        groups.push({ s: i, e: last });
        i = last + 1;
      } else i++;
    }
    res.spaces = runs.length;
    var wCount = {}, k, maxW = 0, bestW = 0;
    for (i = 0; i < runs.length; i++) {
      wCount[runs[i].w] = (wCount[runs[i].w] || 0) + 1;
      if (runs[i].w > maxW) maxW = runs[i].w;
    }
    res.sizes = wCount;
    for (k in wCount) if (wCount[k] > bestW) { bestW = wCount[k]; res.spaceW = +k; }
    res.groups = groups.length;

    // corners: the clusters that carry a chain space of their own, else the
    // widest chain spaces of the round
    var cornerGroups = 0, cw = 0;
    for (i = 0; i < groups.length; i++) {
      for (j = 0; j < runs.length; j++) {
        if (runs[j].s > groups[i].s && runs[j].e < groups[i].e) {
          cornerGroups++; if (!cw) cw = runs[j].w;
          break;
        }
      }
    }
    if (cornerGroups >= CORNERS_MIN && cornerGroups <= CORNERS_MAX) {
      res.corners = cornerGroups;
      res.cornerW = cw;
    } else if (maxW > 0 && wCount[maxW] >= CORNERS_MIN && wCount[maxW] <= CORNERS_MAX) {
      res.corners = wCount[maxW];
      res.cornerW = maxW;
    }

    // side spaces: the gaps between neighbouring clusters, walked circularly,
    // that hold no chain run of their own
    if (groups.length >= 2) {
      for (i = 0; i < groups.length; i++) {
        var a = groups[i], b = groups[(i + 1) % groups.length];
        var from = a.e + 1, to = (i + 1 === groups.length) ? b.s + n : b.s;
        var clear = true;
        for (j = from; j < to; j++) {
          var cellAt = list[j % n];
          if (cellAt && cellAt.t === 'ch') { clear = false; break; }
        }
        if (clear) res.between++;
      }
    }
    if (res.corners > 0 && res.between > 0) {
      res.perSide = Math.round(res.between / res.corners);
    }
    return res;
  }

  function stripMarks(list) {
    var out = [], i;
    for (i = 0; i < list.length; i++) if (list[i] !== FILL_MARK) out.push(list[i]);
    return out;
  }

  function spliceMark(list, replacement) {
    var out = [], i, done = false;
    for (i = 0; i < list.length; i++) {
      if (list[i] === FILL_MARK) {
        if (!done) { out = out.concat(replacement); done = true; }
        continue;
      }
      out.push(list[i]);
    }
    if (!done) out = out.concat(replacement);
    return out;
  }

  // "8 Sc into Magic Ring" / "Mr6" - n stitches of whatever kind is named.
  function mrList(s, n, uk) {
    var mm = /(\d+)\s*(hdc|dc|tr|sc)\b/i.exec(s);
    var tok = mm ? stitchTok(mm[2], uk) : null;
    return runOf(tok ? tok.t : 'sc', tok ? tok.h : 1, n > 0 ? n : 0);
  }

  // --- longhand / lace vocabulary (3D wave A) ---------------------------
  // These only ever run on the expand() side. evaluate() keeps its own
  // narrower reading, so nothing here can move a count that parse() already
  // computes - the richer shapes below simply stop expand() from giving up.

  // "Make a chain": "ch 3", "ch3", "3ch", "ch-3". NOT "ch-3 sp", which names a
  // space in the round below rather than making one.
  var R_CHAIN_MAKE = /^ch(?:ain)?s?\s*-?\s*(\d+)(?!\s*-?\s*(?:sp|space))|^(\d+)\s*-?\s*ch(?:ain)?s?\b(?!\s*-?\s*(?:sp|space))/i;
  // "sc next 2 sts tog", "sc in next 3 sts together", "dc in next 2 tog"
  var R_TOG_LONG = new RegExp('^(' + STITCH_ALT + ')\\s+(?:in\\s+)?(?:the\\s+)?next\\s+(\\d+)\\s*(?:sts?|stitches?|' +
    STITCH_ALT + ')?\\s*tog(?:ether)?\\b', 'i');
  // "Dcfp around each of next 4 sts", "sc in each of next 6 sts"
  var R_NEXT_N2 = new RegExp('^(?:(\\d+)\\s*)?(' + STITCH_ALT +
    ')\\s*(?:sts?|stitches?)?\\s*(?:in|into|around|over|behind)\\s+(?:each\\s+(?:of\\s+)?)?(?:the\\s+)?next\\s+(\\d+)', 'i');
  // (the "of" is optional: Bernat's basketweave 3rd row prints "Dcbp around
  // each next 4 sts", and with the whole row now read it went generic - wave E)
  // "sc twice in next st", "hdc 3 times in the same st"
  var R_TIMES_IN = new RegExp('^(' + STITCH_ALT +
    ')\\s*(?:sts?|stitches?)?\\s+(twice|thrice|two|three|four|five|\\d+)\\s*(?:times?)?\\s+(?:in|into)\\s+(?:the\\s+)?(?:next|same|first|last)\\b', 'i');
  // "hdc to last st", "Hdc until you have 2 sts remaining", "sc across to last st"
  var R_TO_LAST = new RegExp('^(' + STITCH_ALT +
    ')\\s*(?:sts?|stitches?)?\\s*(?:across\\s+|evenly\\s+)?(?:to|until|till)\\s+(?:the\\s+)?(?:last|end\\b|you\\s+have|within|\\d+\\s*(?:sts?|stitches?)\\s+rem)', 'i');
  // "3tr cl", "4dc cluster" - n posts closed into one stitch, over one place
  var R_CLUSTER = new RegExp('^(?:(\\d+)\\s*)?(' + STITCH_ALT + ')\\s*(?:cl|clu|cluster)\\b', 'i');
  // "miss 3tr", "skip 2dc" - R_ST_N's `(\d+)\b` cannot match when the count is
  // glued to a stitch name (a digit and a letter are both word characters), so
  // "miss 3tr" was reading as ONE missed stitch instead of three, and every
  // granny round built on it repeated three times too often.
  var R_ST_N_UNIT = new RegExp('^(' + STITCH_ALT + ')\\s+(\\d+)\\s*(?:' + STITCH_ALT +
    '|sts?|stitches?)?(?![a-z0-9])', 'i');
  // "3 dc in next sc", "7 dc in ch-5 sp", "5dc in next", "3 hdc in last st"
  var R_N_IN_ONE = new RegExp('^(\\d+)\\s*(' + STITCH_ALT + ')\\s*(?:sts?|stitches?)?\\s+(?:in|into)\\s+', 'i');
  // "3 sc in each corner", "2 dc in each ch-1 sp around", "3tr in space
  // between each 3tr group to next 2ch-sp", "sc in each sp around": the
  // stitch is plain enough, but how MANY times the phrase repeats is only in
  // the round below - anchorHits() asks it.
  var R_ANCHORED = new RegExp('^(?:(\\d+)\\s*)?(' + STITCH_ALT +
    ')\\s*(?:sts?|stitch(?:es)?)?\\s*(?:in|into|around)\\s+(.+)$', 'i');
  var IN_ONE_TARGET_RE = new RegExp('^(?:the\\s+|a\\s+|any\\s+|one\\s+)?' +
    '(?:next|same|this|that|last|first|corner|centre|center|middle|' +
    'ch(?:ain)?\\s*-?\\s*\\d|\\d+\\s*-?\\s*ch(?:ain)?\\s*-?\\s*(?:sp|space)|' +
    'sp\\b|space|ring|circle|loop|lp\\b|st\\b|stitch|arch|gap)', 'i');
  // The group / stitch goes into ONE place: "(3tr, 2ch, 3tr) in next 2ch-sp"
  var GROUP_IN_ONE_RE = /^[\s,;]*(?:all\s+)?(?:in|into)\s+(?:the\s+|a\s+|any\s+)?(?:next|same|this|that|last|first|corner|centre|center|each\s+corner|ch(?:ain)?\s*-?\s*\d+\s*-?\s*(?:sp|space)|\d+\s*-?\s*ch(?:ain)?\s*-?\s*(?:sp|space)|ch\s*-?\s*sp|sp\b|space\b)/i;
  var GROUP_IN_EACH_RE = /^[\s,;]*(?:all\s+)?(?:in|into)\s+(?:each|every)\b/i;
  // How many positions of the round below a named chain space covers.
  var CH_SP_WIDTH_RE = /(?:ch(?:ain)?\s*-?\s*(\d+)|(\d+)\s*-?\s*ch(?:ain)?)\s*-?\s*(?:sp|space)/i;
  // Connectives that only join one instruction fragment to the next.
  var SEG_LEAD_RE = /^(?:ending\s+with|ending|end\s+with|finishing\s+with|then|also|finally|now|next|followed\s+by|working|work\s+in|and\s+then)\s+/i;
  // A fragment with no stitch abbreviation in it at all is commentary, not an
  // instruction the expander has failed to read ("in next 2ch-sp", "3 per
  // side", "end at **", "above the dc of Rnd 4").
  var SEG_STITCHY_RE = new RegExp('(?:^|[^a-z])(?:' + STITCH_ALT + ')(?![a-z])', 'i');
  // Positioning moves and printed asides that DO name a stitch, so the plain
  // branches would otherwise read them as work: "Sl st across sts to next
  // 2ch-sp" travels to the start of the round, "12 x 3tr groups" is the total
  // the leaflet prints, "(counts as 1 tr)" describes the chain before it.
  var SEG_MOVE_RE = [
    /^(?:sl\s*st|slst|ss)\s*(?:es)?\s+(?:across|round|around|along)\b/i,
    /^(?:sl\s*st|slst|ss)\s*(?:es)?\s+(?:in|into|to)\s+(?:the\s+)?(?:join|top|first|beg|corner|centre|center|marker|form)/i,
    /^(?:sl\s*st|slst|ss)\s*(?:es)?\s+to\s+/i,
    /^counts?\s+as\b/i,
    /^(?:does|do|don'?t)\s+not\s+count\b/i,
    /^\d+\s*[x×]\s*\d*\s*[a-z]*\s*groups?\b/i,
    /^\d+\s*per\s/i
  ];
  var SEG_COMMENT_RE = new RegExp('^(?:' + [
    '(?:all\\s+)?in(?:to)?\\s+', 'at\\s+', 'to\\s+', 'above\\b', 'below\\b', 'behind\\b',
    'between\\b', 'through\\b', 'around\\b', 'across\\b', 'over\\b', 'from\\b',
    'rep(?:eat)?\\b', 'end(?:ing)?\\b', 'join\\w*\\b', 'counts?\\s+as\\b',
    '(?:does\\s+not|dont|don\'t)\\s+count\\b', 'sl\\s*st\\s+across\\b', 'ss\\s+across\\b',
    'slst\\s+across\\b', '(?:sl\\s*st|ss|slst)\\s+(?:to|in(?:to)?)\\s+(?:join|top|first|beg|the\\s+top)',
    'one\\s+side\\b', 'ch(?:ain)?\\s*-?\\s*\\d+\\s*-?\\s*(?:sp|space)', '\\*+\\s*$',
    '\\d+\\s*(?:per|x)\\b', 'same\\b', 'corner\\b', 'sp\\b', 'space\\b', 'side\\b'
  ].join('|') + ')', 'i');

  function chSpWidth(s) {
    var m = CH_SP_WIDTH_RE.exec(s);
    if (!m) return 0;
    var n = num(m[1] || m[2]);
    return (n && n > 0 && n < 30) ? n : 0;
  }

  // =====================================================================
  // 9b. Motif anchors: how many times a round repeats is in the ROUND BELOW
  //
  // A granny/motif round almost never says how often it repeats. "3tr in
  // space between each 3tr group to next 2ch-sp", "(3tr, 2ch, 3tr) in each
  // corner sp", "2 dc in each ch-1 sp around", "*3tr in next sp; rep from *
  // around" all mean "once per anchor of this kind", and the only place the
  // number of anchors is written down is the fabric the round below made.
  //
  // So every expanded round is boiled down to a small structure record
  // (roundStruct) and parked in `state`; the next round reads it back as
  // ctx.struct. Before this, such a round was sized by dividing the round
  // below's POSITION count by whatever the words seemed to consume, which
  // over-read every granny round it met: the Stylecraft hexagon came out at
  // 109 trebles where the leaflet prints 54, and "Rep Rnd 3" then re-read
  // that same misreading twelve times.
  // ---------------------------------------------------------------------

  // A target that names a SPACE (or a corner) of the round below rather than
  // a stitch: "in next 2ch-sp", "all in ch-3 sp", "in same ch-sp",
  // "skip next sp", "in each corner". "all in next sc" is NOT one of these.
  var SPACE_TARGET_RE = new RegExp('\\b(?:in|into|skip|miss|sk)\\s+' +
    '(?:(?:the|a|an|any|all|each|every|next|same|this|that|last|first|corner|centre|center|' +
    'of|ch|chain|\\d+(?:st|nd|rd|th))\\s+)*' +
    '(?:ch(?:ain)?\\s*-?\\s*\\d*\\s*-?\\s*|\\d+\\s*-?\\s*ch(?:ain)?s?\\s*-?\\s*)?' +
    '(?:sp|space|corner)s?\\b', 'i');
  // "(tr, dc, hdc, sc) in SAME ch-3 sp" goes back into the space the fragment
  // before it already worked into, so it is not another anchor - unless nothing
  // has been worked yet, in which case "in same ch-sp" IS this piece's own
  // space ("sl st across to next 2ch-sp, 3ch, (2tr, 2ch, 3tr) in same ch-sp").
  var SAME_TARGET_RE = /\b(?:in|into)\s+(?:the\s+)?same\b/i;

  function eatsSpace(text, ctx) {
    if (!SPACE_TARGET_RE.test(text)) return false;
    if (SAME_TARGET_RE.test(text) && ctx.spUsed > 0) return false;
    return true;
  }

  // "in the space between each 3tr group to the next corner" - a gap between
  // two clusters of the round below, not a chain space.
  var A_BETWEEN_RE = /\bbetween\b[^,;]*?\bgroups?\b/i;
  // "between the next two 3tr groups" names ONE gap; "in the space between the
  // 3tr groups" names every gap of that side, which is one in the round that
  // sets the pattern and one more in each round that re-works it.
  var A_ONE_GAP_RE = /\bbetween\s+(?:the\s+)?next\s+(?:two|2)\b/i;
  var A_EACH_RE = /\b(?:each|every|all)\b/i;
  var A_TO_CORNER_RE = /\bto\s+(?:the\s+)?(?:next|last|first)?\s*(?:corner|ch(?:ain)?\s*-?\s*\d|\d+\s*-?\s*ch)/i;
  var A_CORNER_RE = /\b(?:each|every|all)\s+(?:of\s+the\s+)?(?:\d+\s+)?corner/i;
  var A_CHSP_RE = /\b(?:each|every|all)\s+(?:of\s+the\s+)?(?:ch(?:ain)?\s*-?\s*(\d+)|(\d+)\s*-?\s*ch(?:ain)?s?)\s*-?\s*(?:sp|space)/i;
  var A_SP_RE = /\b(?:each|every|all)\s+(?:of\s+the\s+)?(?:ch(?:ain)?\s*-?\s*)?(?:sp|space)/i;
  var A_GROUP_RE = /\b(?:each|every|all)\s+(?:of\s+the\s+)?(?:\S+\s+)?groups?\b/i;

  /**
   * Which anchor of the round below a phrase names, and how many there are.
   * @param {string} text    the words after the stitch ("in each corner sp")
   * @param {Object} struct  roundStruct() of the round below
   * @returns {{n:number,w:number,kind:string}|null} null when the words name
   *          no anchor, or the round below never said how many it left.
   */
  function anchorHits(text, struct) {
    if (!struct) return null;
    var t = String(text == null ? '' : text);
    var m;
    if (A_BETWEEN_RE.test(t)) {
      if (!(struct.perSide >= 1)) return null;
      var many = A_EACH_RE.test(t) || A_TO_CORNER_RE.test(t) || !A_ONE_GAP_RE.test(t);
      return { n: many ? struct.perSide : 1, w: 1, kind: 'gap' };
    }
    if (A_CORNER_RE.test(t)) {
      if (!(struct.corners >= 1)) return null;
      return { n: struct.corners, w: struct.cornerW || 1, kind: 'corner' };
    }
    m = A_CHSP_RE.exec(t);
    if (m) {
      var w = num(m[1] || m[2]);
      var nw = (w && struct.sizes) ? (struct.sizes[w] || 0) : 0;
      if (!(nw >= 1)) return null;
      return { n: nw, w: w, kind: 'space' };
    }
    if (A_SP_RE.test(t)) {
      if (!(struct.spaces >= 1)) return null;
      return { n: struct.spaces, w: struct.spaceW || 1, kind: 'space' };
    }
    if (A_GROUP_RE.test(t)) {
      if (!(struct.groups >= 1)) return null;
      return { n: struct.groups, w: 1, kind: 'group' };
    }
    return null;
  }

  /**
   * How many unit repeats a "* ... ; rep from * around" needs so that the
   * anchors it eats come to exactly the number the round below left.
   *   total = pre + reps*head + (endAt ? reps-1 : reps)*post + rest
   * @returns {number|null} null when the unit eats no anchor of this kind.
   */
  function anchorReps(total, endAt, pre, head, post, rest) {
    var per = head + post;
    if (!(total >= 1) || per <= 0) return null;
    var room = total - pre - rest + (endAt ? post : 0);
    var n = Math.round(room / per);
    if (!(n >= 1) || n > 500) return null;
    return n;
  }

  var WORD_N = { twice: 2, thrice: 3, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  function wordNum(s) {
    if (s === null || s === undefined) return null;
    var t = String(s).toLowerCase().trim();
    if (WORD_N[t] !== undefined) return WORD_N[t];
    return num(t);
  }

  // The stitch-emitting twin of parseSegment(). Same branches, same order,
  // plus the longhand/lace branches above when `ctx` is supplied.
  // -> { list, c } | { fill:{list,c} } | { abs:list } | null
  // "with RS facing", "with wrong side facing", "RS facing", "with RS of work
  // facing" - and nothing else: a bare "RS" or "(RS)" is left alone, because the
  // marker reader has its own business with those.
  var SIDE_FACING_RE = /^(?:with\s+)?(?:the\s+)?(?:rs|ws|right\s+side|wrong\s+side)(?:\s+of\s+(?:the\s+)?\w+)?\s+facing\s*[,:]?\s*/i;

  function expandSegment(seg, ctx, next) {
    var s = seg.trim().replace(/\s+/g, ' ');
    if (!s) return { list: [], c: 0 };
    var rich = !!ctx;
    var uk = rich && ctx.uk;
    var nx = String(next == null ? '' : next).trim();
    // A repeat marker the scanner could not pair up (the closing `*` is on a
    // printed line the column extractor never joined): "*Dcfp around each".
    if (rich) { s = s.replace(/^\*+\s*/, '').replace(/\s*\*+$/, ''); if (!s) return { list: [], c: 0 }; }
    // "with RS facing 1 standing tr in any 2ch sp" - which way up you are
    // holding the work says nothing about the stitch, and every Stylecraft and
    // King Cole motif round opens with it. Left in, the whole segment read as
    // prose and the stitch after it was lost (the hood's motif came out one
    // treble short in every round).
    s = s.replace(SIDE_FACING_RE, '');
    if (!s) return { list: [], c: 0 };

    var i, m, st, lead, n, rest;

    // A chain: a turning/foundation chain before the row's first stitch (and
    // one parked in front of a "turn") makes no ring position; a chain worked
    // BETWEEN stitches is a space, as wide as the stitches it bridges and no
    // taller than the fabric it spans (01 §1.2).
    if (rich) {
      m = R_CHAIN_MAKE.exec(s);
      if (m) {
        n = num(m[1] || m[2]);
        ctx.hadChain = true;
        if (!(n > 0)) return { list: [], c: 0 };
        var bridges = ctx.produced || /^(?:skip|miss|sk)\b/i.test(nx);
        if (!bridges || /^turn\b/i.test(nx)) {
          // "Ch 6, sc in 3rd ch of next ch-3 sp": an opening chain longer than
          // the turning chain carries the row's FIRST space in its tail. Drop
          // the turn and keep the space, or a mesh row makes one space fewer
          // than it ate and the whole wrap narrows a space every row.
          var opw = /^turn\b/i.test(nx) ? 0 : chSpWidth(nx);
          if (opw > 0 && opw < n) return { list: runOf('ch', 0, opw), c: 0 };
          return { list: [], c: 0 };
        }
        return { list: runOf('ch', 0, n), c: 0 };
      }
      for (i = 0; i < SEG_MOVE_RE.length; i++) {
        if (SEG_MOVE_RE[i].test(s)) return { list: [], c: 0 };
      }
    }

    for (i = 0; i < ZERO_RES.length; i++) if (ZERO_RES[i].test(s)) return { list: [], c: 0 };
    if (WORK_EVEN_RE.test(s)) return { fill: { list: runOf('sc', 1, 1), c: 1 } };

    // "8 sc into the ring": the whole row when it opens the piece, but only
    // `n` more stitches when the row has already made some ("3ch, 2tr in
    // ring, 2ch, (3tr, 2ch) five times in ring" is 18 tr, not 2).
    var midRing = rich && ctx.produced;
    m = MR_RE1.exec(s);
    if (m) return midRing ? { list: mrList(s, num(m[1]), uk), c: 0 } : { abs: mrList(s, num(m[1]), uk) };
    m = MR_RE2.exec(s);
    if (m) return midRing ? { list: mrList(s, num(m[1]), uk), c: 0 } : { abs: mrList(s, num(m[1]), uk) };

    s = s.replace(PREFIX_RE, '');
    if (rich) s = s.replace(SEG_LEAD_RE, '');
    for (i = 0; i < ZERO_RES.length; i++) if (ZERO_RES[i].test(s)) return { list: [], c: 0 };
    m = MR_RE1.exec(s);
    if (m) return midRing ? { list: mrList(s, num(m[1]), uk), c: 0 } : { abs: mrList(s, num(m[1]), uk) };

    if (rich) {
      // "sc next 2 sts tog" / "sc in next 3 sts together" -> one decrease
      m = R_TOG_LONG.exec(s);
      if (m) {
        st = stitchTok(m[1], uk); if (!st) return null;
        n = num(m[2]);
        if (n >= 2) return { list: [decCell(st)], c: n };
      }
      // "Dcfp around each of next 4 sts"
      m = R_NEXT_N2.exec(s);
      if (m) {
        st = stitchTok(m[2], uk); if (!st) return null;
        lead = m[1] ? num(m[1]) : 1;
        n = num(m[3]);
        if (lead >= 2 && st.p === 1 && st.c === 1) {
          var many = [];
          for (i = 0; i < n; i++) many = many.concat(incRun(st, lead));
          return { list: many, c: n * st.c };
        }
        return { list: emit(st, n * lead), c: n * st.c };
      }
      // "sc twice in next st" / "hdc 3 times in the same st"
      m = R_TIMES_IN.exec(s);
      if (m) {
        st = stitchTok(m[1], uk); if (!st) return null;
        n = wordNum(m[2]);
        if (n >= 2) return { list: incRun(st, n), c: st.c };
      }
    }

    m = R_NEXT_N.exec(s);
    if (m) {
      st = stitchTok(m[2], uk); if (!st) return null;
      lead = m[1] ? num(m[1]) : 1;
      n = num(m[3]);
      if (rich && lead >= 2 && st.p === 1 && st.c === 1) {
        var runs = [];
        for (i = 0; i < n; i++) runs = runs.concat(incRun(st, lead));
        return { list: runs, c: n * st.c };
      }
      return { list: emit(st, n * lead), c: n * st.c };
    }
    m = R_FROM_HOOK.exec(s);
    if (m) { st = stitchTok(m[1], uk); return st ? { list: emit(st, 1), c: 0 } : null; }

    // An anchored phrase repeats once per corner / space / group-gap of the
    // round below, which is a definite number rather than an open fill.
    if (rich && ctx.struct) {
      m = R_ANCHORED.exec(s);
      if (m) {
        var ah = anchorHits(m[3], ctx.struct);
        if (ah) {
          st = stitchTok(m[2], uk);
          if (st) {
            var anLead = m[1] ? num(m[1]) : 1;
            var anUnit = (anLead >= 2 && st.p === 1 && st.c === 1) ?
              incRun(st, anLead) : emit(st, anLead);
            // one anchor per repeat: the unit divides ONE anchor, and every
            // clone of it divides its own
            openShare(ctx, ah.w); joinShare(ctx, anUnit); closeShare(ctx);
            var anAll = [];
            for (i = 0; i < ah.n; i++) anAll = anAll.concat(cloneList(anUnit));
            ctx.anchored = true;
            ctx.spUsed += (ah.kind === 'space' || ah.kind === 'corner') ? ah.n : 0;
            ctx.cnUsed += (ah.kind === 'corner') ? ah.n : 0;
            return { list: anAll, c: ah.n * (ah.w || 1), anchored: true, shared: true };
          }
        }
      }
    }

    m = R_EACH.exec(s);
    if (m) {
      st = stitchTok(m[2], uk); if (!st) return null;
      var lead2 = m[1] ? num(m[1]) : 1;
      // "3 dc in each ch-2 sp around": each repetition eats the whole 2-chain
      // space, not one position.
      var eachW = rich ? chSpWidth(s) : 0;
      var eachC = eachW || st.c;
      var eachL = (rich && lead2 >= 2 && st.p === 1 && st.c === 1) ?
        incRun(st, lead2) : emit(st, lead2);
      // "3 dc in each ch-2 sp": every repeat of the fill shares one 2-wide space
      openShare(ctx, eachW); joinShare(ctx, eachL); closeShare(ctx);
      return { fill: { list: eachL, c: eachC }, shared: true };
    }
    if (rich) {
      m = R_EACH_AROUND.exec(s);
      if (m) {
        st = stitchTok(m[2], uk);
        if (st) {
          var la = m[1] ? num(m[1]) : 1;
          var laW = chSpWidth(s);
          var laL = la >= 2 && st.p === 1 && st.c === 1 ? incRun(st, la) : emit(st, la);
          openShare(ctx, laW); joinShare(ctx, laL); closeShare(ctx);
          return { fill: { list: laL, c: laW || st.c }, shared: true };
        }
      }
    }
    m = R_AROUND.exec(s);
    if (m) { st = stitchTok(m[1], uk); return st ? { fill: { list: emit(st, 1), c: st.c } } : null; }

    if (rich) {
      // "hdc to last st" / "Hdc until you have 2 sts remaining" - work on to
      // the tail the rest of the row spells out.
      m = R_TO_LAST.exec(s);
      if (m) {
        st = stitchTok(m[1], uk);
        if (st) return { fill: { list: emit(st, 1), c: st.c } };
      }
      // "3tr cl in next sp" - n posts closed into one stitch
      m = R_CLUSTER.exec(s);
      if (m) {
        st = stitchTok(m[2], uk);
        if (st) return { list: [cell('bbl', st.h, 1)], c: 1 };
      }
      // "3 dc in next sc", "7 dc in ch-5 sp", "2 hdc in first st" - n stitches
      // into ONE position of the round below: an increase of n.
      m = R_N_IN_ONE.exec(s);
      if (m) {
        rest = s.slice(m[0].length);
        if (IN_ONE_TARGET_RE.test(rest)) {
          st = stitchTok(m[2], uk);
          if (st) {
            n = num(m[1]);
            return { list: incRun(st, n), c: (chSpWidth(rest) || st.c) };
          }
        }
      }
    }

    m = R_N_IN_NEXT.exec(s);
    if (m) {
      st = stitchTok(m[2], uk); if (!st) return null;
      n = num(m[1]);
      return { list: rich ? incRun(st, n) : emit(st, n), c: st.c };
    }

    m = R_N_ST.exec(s);
    if (m) { st = stitchTok(m[2], uk); return st ? { list: emit(st, num(m[1])), c: num(m[1]) * st.c } : null; }

    m = R_ST_X.exec(s);
    if (m) { st = stitchTok(m[1], uk); return st ? { list: emit(st, num(m[2])), c: num(m[2]) * st.c } : null; }

    m = R_ST_N.exec(s);
    if (m) { st = stitchTok(m[1], uk); return st ? { list: emit(st, num(m[2])), c: num(m[2]) * st.c } : null; }

    if (rich) {
      m = R_ST_N_UNIT.exec(s);
      if (m) {
        st = stitchTok(m[1], uk);
        if (st) return { list: emit(st, num(m[2])), c: num(m[2]) * st.c };
      }
    }

    m = R_ST.exec(s);
    if (m) { st = stitchTok(m[1], uk); return st ? { list: emit(st, 1), c: st.c } : null; }

    // Commentary: a fragment that names no stitch at all, or one of the
    // fixed connective openings, costs nothing rather than failing the row.
    if (rich && (!SEG_STITCHY_RE.test(s) || SEG_COMMENT_RE.test(s))) return { list: [], c: 0 };

    return null;
  }

  // The stitch-emitting twin of sumSegments().
  // A `skip`/`miss` of k positions immediately followed by ONE stitch that
  // takes one more is a decrease in disguise ("skip next st, sc in next" eats
  // two and makes one) - unless a chain space has just bridged the gap, in
  // which case it is a mesh and nothing has decreased.
  function expandSegments(list, ctx, tail) {
    var out = [], c = 0, fill = null;
    var pendSkip = 0, lastWasCh = false;
    // §8c: the chain run of the fragment just read, waiting to find out whether
    // the fragment after it CLOSES it into a loop (see LOOP_CHAIN_W).
    var pendLoop = null;
    for (var i = 0; i < list.length; i++) {
      var r = expandSegment(list[i], ctx, list[i + 1]);
      if (!r) return null;
      // Which anchor of the round below did this fragment work into, and is
      // the fragment after it going back into the SAME one? `tail` is what the
      // words say past the bracket group that follows this text run, which is
      // where "(tr, dc, hdc, sc) in same ch-3 sp" spells out that the chain
      // just made sits inside the space rather than bridging to the next.
      if (ctx && !r.shared && r.abs === undefined) {
        var segT = list[i];
        var nextT = tail || '';
        for (var q = i + 1; q < list.length; q++) {
          if (String(list[q] || '').trim()) { nextT = list[q]; break; }
        }
        var cells = r.fill ? r.fill.list : r.list;
        if (!cells.length && r.c > 0) {
          widenShare(ctx, r.c);            // a skipped stitch the group sits over
        } else if (!cells.length) {
          /* commentary: leave the open share alone */
        } else if (allChain(cells)) {
          if (SAME_TARGET_RE.test(nextT)) joinShare(ctx, cells);
          else closeShare(ctx);
        } else if (SAME_TARGET_RE.test(segT)) {
          joinShare(ctx, cells);
        } else {
          openShare(ctx, anchorWidth(segT));
          joinShare(ctx, cells);
        }
      }
      // §8c LOOP CHAINS. A run of made chains is a LOOP when the fragment
      // right after it closes it with exactly ONE stitch in the next anchor -
      // `ch 3, sc in next ch-3 sp`, the whole of an open lace round. Which
      // fragment comes next is the only thing that tells a loop from the other
      // two readings, so the run is parked here and judged one fragment later:
      //   * a `skip`/`miss` next ⇒ the run BRIDGES those positions and keeps a
      //     full stitch per chain (it has to reach across them); a skip makes
      //     no cells, so `oneStitch` already refuses it,
      //   * a group or a run of several stitches next ⇒ not a loop between two
      //     consecutive anchors but a chain from the end of one block to the
      //     start of the next, which is taut,
      //   * chains that went INTO the anchor before them (joinShare, `.g`) or
      //     that sit inside a corner group (markCornerChains) never get here,
      //   * a run that ends a bracket has no next fragment of its own, so it is
      //     left alone: `(3tr, 2ch) five times` is a corner space, not a loop.
      if (ctx && r.abs === undefined) {
        var lcells = r.fill ? r.fill.list : r.list;
        if (pendLoop) {
          if (!r.fill && oneStitch(lcells)) {
            for (var lp = 0; lp < pendLoop.length; lp++) pendLoop[lp].loop = true;
          }
          pendLoop = null;
        }
        if (!r.fill && ctx.produced && !pendSkip && allChain(lcells) && !lcells[0].g) {
          pendLoop = lcells;
        }
      }
      // A fragment that works into (or skips) a SPACE of the round below eats
      // one of its anchors. Only a fragment that actually did something: the
      // bare " in next 2ch-sp" left over beside a bracket group is commentary
      // on the group, and the group has already been counted.
      if (ctx && !r.fill && r.abs === undefined && !r.anchored &&
          (r.c > 0 || (r.list && r.list.length)) && eatsSpace(list[i], ctx)) {
        ctx.spUsed++;
      }
      if (r.abs !== undefined) {
        if (ctx && r.abs.length) ctx.produced = true;
        return { abs: r.abs };
      }
      if (r.fill) {
        if (fill) return null;
        fill = r.fill; out.push(FILL_MARK);
        if (ctx) ctx.produced = true;
        pendSkip = 0; lastWasCh = false;
        continue;
      }
      if (ctx) {
        if (r.list.length === 0 && r.c > 0) { pendSkip += r.c; c += r.c; continue; }
        if (pendSkip > 0 && !lastWasCh && !ctx.hadChain && r.list.length === 1 && r.c === 1 &&
            r.list[0].t !== 'ch' && r.list[0].t !== 'inc') {
          var dc1 = cell('dec', r.list[0].h, r.list[0].w);
          dc1.g = r.list[0].g;
          out.push(dc1);
          c += r.c; pendSkip = 0; ctx.produced = true;
          continue;
        }
        pendSkip = 0;
        if (r.list.length) {
          var hasReal = false;
          for (var k = 0; k < r.list.length; k++) if (r.list[k].t !== 'ch') hasReal = true;
          lastWasCh = r.list[r.list.length - 1].t === 'ch';
          if (hasReal) ctx.produced = true;
        }
      }
      out = out.concat(r.list); c += r.c;
    }
    return { list: out, c: c, fill: fill };
  }

  // A colour prefix sitting at the end of the text run before a group:
  // "Sc 10 , A (Sc 3)", "Hdc 1 , Almond (Hdc 13)", "(in B) sc 3".
  var PREFIX_TAIL_RE = /(?:^|[,;.:)\]]|\s)\s*(?:in\s+)?(colou?r\s+[a-z]|[a-z][a-z'-]{0,15})\s*:?\s*$/i;

  function resolveColor(word, ctx) {
    var t = String(word == null ? '' : word).trim().replace(/[:.,]+$/, '').replace(/\s+/g, ' ');
    if (!t) return null;
    if (/^[a-z]$/i.test(t)) {
      var k = t.toUpperCase();
      return ctx.legend[k] || k;
    }
    if (/^colou?r\s+[a-z]$/i.test(t)) return titleCase(t);
    if (/^(?:mc|cc)$/i.test(t)) return t.toUpperCase();
    if (stitchInfo(t)) return null;
    var low = t.toLowerCase();
    if (COLOR_STOP[low]) return null;
    if (ctx.names[low]) return ctx.names[low];
    if (colorHex(t)) return ctx.names[low] || t;
    return null;
  }

  function prefixColorFor(items, i, ctx) {
    if (i <= 0 || !ctx || !ctx.legend) return null;
    var before = items[i - 1];
    if (!before || before.kind !== 'text') return null;
    var m = PREFIX_TAIL_RE.exec(before.text);
    if (!m) return null;
    return resolveColor(m[1], ctx);
  }

  // The cell to pad a short row with: the row's own dominant stitch, never a
  // hard-coded sc (03 #7 - a 98-stitch dc row was reported at sc height).
  function padCell(list) {
    var counts = {}, i, e, key, best = null, bestN = -1;
    for (i = 0; i < list.length; i++) {
      e = list[i];
      if (e === FILL_MARK || e.t === 'ch' || e.h === H_PENDING) continue;
      key = e.t + '|' + e.h;
      counts[key] = counts[key] || { n: 0, t: e.t, h: e.h, w: e.w };
      counts[key].n += 1;
    }
    Object.keys(counts).forEach(function (k) {
      var v = counts[k];
      if (v.n > bestN || (v.n === bestN && v.h > best.h)) { bestN = v.n; best = v; }
    });
    if (!best) return cell('sc', 1, 1);
    var t = best.t;
    if (t === 'inc' || t === 'inc+' || t === 'dec') {
      t = 'sc';
      for (var j = 0; j < STITCH_H.length; j++) {
        if (STITCH_H[j][2] === best.h) { t = STITCH_H[j][1]; break; }
      }
    }
    return cell(t, best.h, t === 'sl' ? W_SL : 1);
  }

  function padRun(list, n) {
    var pc = padCell(list), out = [], i;
    for (i = 0; i < n; i++) out.push({ t: pc.t, c: null, h: pc.h, w: pc.w });
    return out;
  }

  // "3. Rnd: ..." / "12. Round - ..." - a bare-numeral marker leaves the
  // keyword standing in front of the instruction, and every UK/translated
  // pattern that numbers its rounds this way then failed to evaluate at all
  // (03 #12). Strip it wherever a marker has just come off the front.
  var ROW_KEYWORD_RE = /^\s*(?:rnds?|rounds?|rows?)\s*\d*\s*(?:\(\s*(?:ws|rs|wrong\s+side|right\s+side)\s*\))?\s*[:.)–-]\s*/i;
  function stripRowKeyword(s) {
    return String(s == null ? '' : s).replace(ROW_KEYWORD_RE, '');
  }

  // Pattern-wide text repairs that only the expander applies.
  //   Dcfp/Dcbp   Yarnspirations writes the post stitches back to front
  //   3ch (counts as 1 tr)   a turning chain that IS a stitch
  //   ...(counts as 1 tr here and throughout)   and so is the same chain at
  //   the head of every later round, though only the first round says so.
  //   Without that carry the Stylecraft hexagon loses one treble a round and
  //   its "18 x 3tr groups" round 3 comes out at 53 rather than 54.
  function richNormalise(s, ctx) {
    s = s
      .replace(/\bdc(fp|bp)\b/gi, function (all, w) { return w.toLowerCase() + 'dc'; })
      .replace(/\b(?:sc|hdc|tr)(fp|bp)\b/gi, function (all, w) {
        return w.toLowerCase() + all.slice(0, all.length - 2);
      })
      .replace(/\binvisible\s+dec(?:rease)?\b/gi, 'invdec')
      .replace(/\binv(?:isible)?\s+dec(?:rease)?\b/gi, 'invdec')
      .replace(/(\d+)\s*ch(?:ain)?s?\s*\(\s*counts?\s+as\s+(\d+)?\s*(sc|hdc|dc|htr|dtr|tr)\b([^)]*)\)/gi,
        function (all, ch, n, stw, tail) {
          if (ctx && /\bthroughout\b/i.test(tail)) {
            ctx.chThrough = { n: num(ch), st: stw };
          }
          return (n || '1') + ' ' + stw;
        });
    var th = ctx && ctx.chThrough;
    if (th && th.n > 0 && th.st) {
      // only the turning chain at the head of the round or of a clause, never
      // a "2ch-sp" (that names a space below) or a "top of beg 3ch"
      s = s.replace(new RegExp('(^|[,;:]\\s*)' + th.n +
        '\\s*ch(?:ain)?s?\\b(?!\\s*-?\\s*(?:sp|space))', 'i'),
        function (all, lead) { return lead + '1 ' + th.st; });
    }
    return s;
  }

  // One bracket group / comma run, expanded. Recursive, so a granny corner
  // inside a starred repeat inside a row all come out in the right order.
  // -> { list, c, fill } | null   (list may hold one FILL_MARK)
  function expandBody(s, ctx, items) {
    items = items || scanItems(s, !!ctx);
    if (!items.length) return null;
    var list = [], consumed = 0, fill = null;
    var i, k;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.kind === 'text') {
        // the words past the bracket group that follows this run - where a
        // group's own target ("... in same ch-3 sp") is written down
        var lookAhead = '';
        if (items[i + 1] && items[i + 1].kind === 'group' &&
            items[i + 2] && items[i + 2].kind === 'text') {
          lookAhead = items[i + 2].text;
        }
        var r = expandSegments(splitSegments(it.text), ctx, lookAhead);
        if (!r) return null;
        if (r.abs !== undefined) return { list: r.abs, c: 0, fill: null, abs: true };
        if (r.fill) { if (fill) return null; fill = r.fill; }
        list = list.concat(r.list); consumed += r.c;
        continue;
      }
      var spBefore = ctx ? ctx.spUsed : 0, cnBefore = ctx ? ctx.cnUsed : 0;
      // The words INSIDE a bracket name no anchor of their own - the anchor is
      // written after the bracket ("... in same ch-3 sp"). So the share the run
      // before the bracket opened has to survive reading the bracket, or the
      // group can no longer join the space the sc before it went into.
      var shBefore = ctx ? ctx.share : null;
      var g = ctx ? expandBody(it.text, ctx) : expandSegments(splitSegments(it.text), ctx);
      if (ctx) ctx.share = shBefore;
      if (!g || g.abs || g.fill) {
        if (it.mult === 1 && !it.filled && (!g || !g.fill)) continue;
        return null;
      }
      var colr = prefixColorFor(items, i, ctx);
      var glist = colr ? paint(g.list, colr) : g.list;
      var gc = g.c;
      // "(3tr, 2ch, 3tr) in next 2ch-sp" / "(sc, ch 2, sc) all in ch-3 sp":
      // the whole group lands in ONE place, so it is one increase of n and it
      // eats only the space it is worked into.
      var after = (items[i + 1] && items[i + 1].kind === 'text') ? items[i + 1].text : '';
      // Only the clause that names the group's OWN target, never everything the
      // round says next: in "(2tr, 2ch, 3tr) in same ch-sp, 3tr in space
      // between 3tr groups" the second clause is its own instruction, and
      // reading it as part of the group's target repeated the corner.
      var aft = after.replace(/^[\s,;]+/, '').split(/[,;]/)[0];
      if (ctx && aft && countable(glist) >= 2 &&
          (GROUP_IN_ONE_RE.test(aft) || GROUP_IN_EACH_RE.test(aft))) {
        glist = asIncGroup(glist);
        gc = chSpWidth(aft) || 1;
        if (eatsSpace(aft, ctx)) { ctx.cnUsed++; ctx.spUsed++; }
        // "(3tr, 2ch, 3tr) in each corner sp" - one such corner per corner of
        // the round below, a number only the round below knows.
        var ga = ctx.struct ? anchorHits(aft, ctx.struct) : null;
        // 01 §1.2: the group shares the width of the ONE place it is worked
        // into. "in same ch-3 sp" goes back into the space the fragment before
        // it already opened, so it joins that share instead of starting one.
        if (SAME_TARGET_RE.test(aft) && ctx.share) joinShare(ctx, glist);
        else {
          openShare(ctx, (ga && ga.w > 1) ? ga.w : anchorWidth(aft));
          joinShare(ctx, glist);
        }
        // "(3tr, 2ch, 3tr) in next 2ch sp": the 2 chains in the middle are the
        // NEXT round's corner space, fabric this round added - they stand beside
        // the space rather than dividing it (honoured only for a motif; see
        // markCornerChains).
        markCornerChains(ctx, glist);
        if (ga && ga.n > 1) {
          var gone = glist, grep = [];
          for (k = 0; k < ga.n; k++) grep = grep.concat(cloneList(gone));
          glist = grep;
          gc = ga.n * (ga.w || gc);
          ctx.spUsed += ga.n - 1;
          if (ga.kind === 'corner') ctx.cnUsed += ga.n - 1;
          ctx.anchored = true;
        }
      }
      if (it.filled) {
        if (fill) return null;
        fill = { list: glist, c: gc };
        list.push(FILL_MARK);
      } else {
        // §8c: a bracket worked more than once closes its own seam - see
        // trailingChainAt. The run has to hang off exactly ONE stitch for the
        // copies to read as a loop each: `(3tr, 2ch) five times` is a corner
        // space behind three trebles, not a loop.
        var seamAt = -1;
        if (ctx && it.mult > 1) {
          var sa = trailingChainAt(glist);
          if (sa > 0 && oneStitch(glist.slice(0, sa))) seamAt = sa;
        }
        var bset = it.mult > 1 ? repSet() : 0;
        for (k = 0; k < it.mult; k++) {
          var cl = tagRep(cloneList(glist), bset, k);
          if (seamAt >= 0 && k < it.mult - 1 && cl.length === glist.length) {
            markSeamLoop(cl, seamAt);
          }
          list = list.concat(cl);
        }
        consumed += gc * it.mult;
        // a bracket worked `mult` times eats its anchors `mult` times over,
        // but the words inside it were only read once
        if (ctx && it.mult > 1) {
          ctx.spUsed += (ctx.spUsed - spBefore) * (it.mult - 1);
          ctx.cnUsed += (ctx.cnUsed - cnBefore) * (it.mult - 1);
        }
      }
    }
    return { list: list, c: consumed, fill: fill };
  }

  // "* UNIT ; rep from * around" / "* HEAD ** TAIL ; rep from * around, end at
  // **" / "* UNIT ; rep from * 3 times more". Returns the pieces, or null when
  // the line does not use the form.
  var REP_FROM_RE = /\brep(?:eat)?\s+from\s*\*+/i;
  // The FIRST lone `*` before `pos` - `**` is a second marker ("end at **"),
  // never the start of the repeat.
  function firstLoneStar(s, pos) {
    var i = 0;
    while (i < pos) {
      var at = s.indexOf('*', i);
      if (at < 0 || at >= pos) return -1;
      if (s.charAt(at + 1) === '*') { i = at + 2; while (s.charAt(i) === '*') i++; continue; }
      if (s.charAt(at - 1) === '*') { i = at + 1; continue; }
      return at;
    }
    return -1;
  }

  function starRepeat(s) {
    var rf = REP_FROM_RE.exec(s);
    if (!rf) return null;
    var star = firstLoneStar(s, rf.index);
    if (star < 0) return null;
    var unit = s.slice(star + 1, rf.index).replace(/[\s,;.]+$/, '');
    if (!unit.trim()) return null;
    var tail = s.slice(rf.index + rf[0].length);
    var endAt = /\bend(?:ing)?\s*(?:at|with)?\s*\*\*/i.test(tail) && unit.indexOf('**') >= 0;
    var head = unit, post = '';
    if (unit.indexOf('**') >= 0) {
      var cut = unit.indexOf('**');
      head = unit.slice(0, cut).replace(/[\s,;.]+$/, '');
      post = unit.slice(cut + 2).replace(/^[\s,;.]+/, '');
    }
    var times = null;
    var tm = /^[\s,]*(?:to\s+(?:the\s+)?end|around|across|to\s+next\s+corner)\b/i.exec(tail);
    if (!tm) {
      var nm = /^[\s,]*(\d+)\s*(more\s+)?times?(\s+more)?\b/i.exec(tail) ||
        /^[\s,]*(twice|three|four|five|six|seven|eight|nine|ten)\s*(more\s+)?times?(\s+more)?\b/i.exec(tail);
      if (nm) {
        times = wordNum(nm[1]);
        // "2 more times" and "2 times more" both mean three in all
        if (times !== null && (nm[2] || nm[3])) times += 1;
      }
    }
    // everything the tail still says after the repeat clause ("ending with
    // miss 3tr, sl st in top of beg 3ch")
    var rest = tail.replace(/^[\s,]*(?:to\s+(?:the\s+)?end|around|across|to\s+next\s+corner|(?:\d+|twice|three|four|five|six|seven|eight|nine|ten)\s*(?:more\s+)?times?)\b/i, '');
    rest = rest.replace(/^[\s,;.]*(?:end(?:ing)?\s*(?:at|with)?\s*\*+\s*[,;.]?)/i, '');
    return { before: s.slice(0, star), head: head, post: post, endAt: endAt,
      times: times, rest: rest };
  }

  var CORNER_SP_RE = /\b(?:\d\s*-?\s*ch(?:ain)?\s*-?\s*sp(?:ace)?|ch\s*-?\s*\d\s*-?\s*sp(?:ace)?|corner)\b/i;
  var SIDE_GAP_RE = /\b(?:sp(?:ace)?\s+between|between\s+(?:next\s+)?(?:two|2)\b)/i;

  /** The side group a "corner, * side, corner; rep" round forgot to close with. */
  function closingSide(sr, ctx, reps, restB) {
    if (!ctx || !ctx.struct || !(ctx.struct.corners >= 3) || reps !== ctx.struct.corners - 1) return null;
    if (restB && restB.list && stripMarks(restB.list).length) return null;
    if (!CORNER_SP_RE.test(sr.before) || sr.post) return null;
    // the head's first top-level clause is the side, its last the corner
    var depth = 0, cut = -1, h = sr.head;
    for (var i = 0; i < h.length; i++) {
      var c = h.charAt(i);
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      else if (c === ',' && depth === 0) { cut = i; break; }
    }
    if (cut < 0) return null;
    var side = h.slice(0, cut), corner = h.slice(cut + 1);
    if (!SIDE_GAP_RE.test(side) || CORNER_SP_RE.test(side) || !CORNER_SP_RE.test(corner)) return null;
    var keep = { spUsed: ctx.spUsed, cnUsed: ctx.cnUsed, share: ctx.share };
    var sb = null;
    try { sb = expandBody(side, ctx); } catch (e) { sb = null; }
    ctx.spUsed = keep.spUsed; ctx.cnUsed = keep.cnUsed; ctx.share = keep.share;
    if (!sb || sb.fill || sb.abs || !sb.list.length) return null;
    return cloneList(sb.list);
  }

  // The stitch-emitting twin of evaluate(). Returns a list or null.
  function expandInstruction(instruction, prevCount, ctx) {
    if (instruction == null) return null;
    var prev = (typeof prevCount === 'number' && isFinite(prevCount)) ? prevCount : null;
    var rich = !!ctx;
    var s = normDashes(normUnicode(instruction));
    s = fixTypos(s);

    var mk = detectMarker(s.trim());
    if (mk) s = stripRowKeyword(mk.rest);
    s = s.toLowerCase().trim();
    if (!s) return null;

    // "Rnd 5 (yellow): ..." - the whole row is worked in that colour
    var rc = /^\(\s*([a-z][a-z ]{1,20}?)\s*\)\s*:?\s*/.exec(s);
    if (rc) {
      var rcName = resolveColor(rc[1], ctx);
      if (rcName) { ctx.rowColor = rcName; s = s.slice(rc[0].length); }
    }

    if (prev !== null && (rich ? OPEN_FILL_VAGUE_RE : OPEN_FILL_RE).test(s)) {
      return runOf('sc', 1, prev);
    }
    if (rich) {
      s = richNormalise(s, ctx);
      ctx.produced = false; ctx.hadChain = false; ctx.share = null;
      ctx.spUsed = 0; ctx.cnUsed = 0;
    }

    var out = rich ? expandRich(s, prev, ctx) : expandPlainBody(s, prev, ctx);
    if (out === null && rich && prev !== null && OPEN_FILL_RE.test(s)) {
      return runOf('sc', 1, prev);
    }
    return out;
  }

  // The starred-repeat / fill resolution, shared by both readings.
  function resolveFill(list, fill, consumed, prev) {
    if (prev == null || !fill || fill.c <= 0) return null;
    var remaining = prev - consumed;
    if (remaining < 0) return null;
    var whole = Math.floor(remaining / fill.c);
    var left = remaining - whole * fill.c;
    if (whole * Math.max(1, fill.list.length) + left > MAX_STITCHES) return null;
    var rep = [], k;
    var fset = repSet();
    for (k = 0; k < whole; k++) rep = rep.concat(tagRep(cloneList(fill.list), fset, k));
    rep = rep.concat(padRun(fill.list.length ? fill.list : list, left));
    return spliceMark(list, rep);
  }

  function expandPlainBody(s, prev, ctx) {
    var repAround = /\b(?:rep(?:eat)?)\s+(?:around|across|to\s+end)\b/i.exec(s);
    var tailFill = false;
    if (repAround) { s = s.slice(0, repAround.index); tailFill = true; }

    var body = expandBody(s, ctx);
    if (!body) return null;
    if (body.abs) return body.list;

    var k;
    if (tailFill) {
      var plain = stripMarks(body.list);
      if (!plain.length && body.c === 0) return null;
      if (prev == null || body.c <= 0) return null;
      var groups = Math.floor(prev / body.c);
      var left = prev - groups * body.c;
      if (groups * Math.max(1, plain.length) + left > MAX_STITCHES) return null;
      var out = [];
      var tset = repSet();
      for (k = 0; k < groups; k++) out = out.concat(tagRep(cloneList(plain), tset, k));
      return out.concat(padRun(plain, left));
    }
    if (body.fill) return resolveFill(body.list, body.fill, body.c, prev);
    var plain2 = stripMarks(body.list);
    if (!plain2.length && body.c === 0) return null;
    return plain2;
  }

  function expandRich(s, prev, ctx) {
    var k;
    // "* ... ; rep from * around, end at **"
    var sr = starRepeat(s);
    if (sr) {
      // Each piece is expanded once and the anchors it eats are tallied, so
      // that "rep from * around" can be sized by the round below (once per
      // corner, once per space) rather than by dividing position counts.
      ctx.spUsed = 0; ctx.cnUsed = 0;
      var pre = sr.before.trim() ? expandBody(sr.before, ctx) : { list: [], c: 0, fill: null };
      var preCn = ctx.cnUsed, preSp = ctx.spUsed;
      if (!pre || pre.fill || pre.abs) { pre = { list: [], c: 0, fill: null }; preCn = 0; preSp = 0; }
      ctx.spUsed = 0; ctx.cnUsed = 0;
      var headB = expandBody(sr.head, ctx);
      var headCn = ctx.cnUsed, headSp = ctx.spUsed;
      if (!headB || headB.fill || headB.abs) return null;
      ctx.spUsed = 0; ctx.cnUsed = 0;
      var postB = sr.post.trim() ? expandBody(sr.post, ctx) : { list: [], c: 0, fill: null };
      var postCn = ctx.cnUsed, postSp = ctx.spUsed;
      if (!postB || postB.fill || postB.abs) { postB = { list: [], c: 0, fill: null }; postCn = 0; postSp = 0; }
      ctx.spUsed = 0; ctx.cnUsed = 0;
      var restB = sr.rest.trim() ? expandBody(sr.rest, ctx) : { list: [], c: 0, fill: null };
      var restCn = ctx.cnUsed, restSp = ctx.spUsed;
      if (!restB || restB.fill || restB.abs) { restB = { list: [], c: 0, fill: null }; restCn = 0; restSp = 0; }

      var unitC = headB.c + postB.c;
      var reps = sr.times, spare = 0;
      if (reps === null && ctx.struct) {
        // a corner body runs once per corner; a side body once per space
        var an = anchorReps(ctx.struct.corners, sr.endAt, preCn, headCn, postCn, restCn);
        if (an === null) {
          an = anchorReps(ctx.struct.spaces, sr.endAt, preSp, headSp, postSp, restSp);
        }
        if (an !== null) { reps = an; spare = 0; ctx.anchored = true; }
      }
      if (reps === null) {
        if (prev == null) return null;
        var room = prev - pre.c - restB.c;
        if (room < 0 || unitC <= 0) return null;
        // "end at **": the last repeat stops before the post-** piece, so the
        // head runs once more than the tail does.
        reps = sr.endAt ? Math.round((room + postB.c) / unitC) : Math.floor(room / unitC);
        if (reps < 1) reps = 1;
        spare = room - (reps * unitC - (sr.endAt ? postB.c : 0));
        if (spare < 0) spare = 0;
      }
      if (reps * Math.max(1, headB.list.length + postB.list.length) + spare > MAX_STITCHES) return null;
      // §8c: `* ... ch 3 ** sc in next dc` - the head's last chain run is a loop
      // closed by the tail's single stitch, on every repeat that HAS a tail.
      var headSeam = (oneStitch(postB.list) && !SKIP_LEAD_RE.test(sr.post)) ?
        trailingChainAt(headB.list) : -1;
      var out = pre.list.slice();
      var sset = repSet();
      for (k = 0; k < reps; k++) {
        var hc = tagRep(cloneList(headB.list), sset, k);
        var withPost = !(sr.endAt && k === reps - 1);
        if (headSeam >= 0 && withPost && hc.length === headB.list.length) {
          markSeamLoop(hc, headSeam);
        }
        out = out.concat(hc);
        if (withPost) out = out.concat(tagRep(cloneList(postB.list), sset, k));
      }
      if (spare > 0) out = out.concat(padRun(headB.list, spare));
      // A granny round that opens with its corner and then writes "* side,
      // corner; rep from * 2 times more" has written four corners and only
      // THREE sides, and closes with nothing but the slip stitch: the fourth
      // side, between the last corner and the first, is left to the maker.
      // The Stylecraft hood's 2nd Rnd is printed exactly so, and came out 33
      // trebles instead of the 36 the motif has (wave E, the app-shell walk).
      var sideGap = closingSide(sr, ctx, reps, restB);
      if (sideGap) out = out.concat(sideGap);
      out = out.concat(restB.list);
      if (!out.length) return null;
      return out;
    }

    // "X, Y, repeat around" - and "X, Y, rep from * around" when the opening
    // `*` never made it through the column extractor, which is the same shape:
    // the comma list in front is the unit.
    var repAround = /\b(?:rep(?:eat)?)\s+(?:from\s*\*+\s*)?(?:around|across|to\s+(?:the\s+)?end)\b/i.exec(s);
    if (repAround) {
      var headTxt = s.slice(0, repAround.index);
      var tailTxt = s.slice(repAround.index + repAround[0].length);
      var hb = expandBody(headTxt, ctx);
      if (!hb || hb.abs) return null;
      if (hb.fill) return resolveFill(hb.list, hb.fill, hb.c, prev);
      var tb = tailTxt.trim() ? expandBody(tailTxt, ctx) : { list: [], c: 0, fill: null };
      if (!tb || tb.fill || tb.abs) tb = { list: [], c: 0, fill: null };
      var plain = stripMarks(hb.list);
      if (!plain.length && hb.c === 0) return null;
      if (prev == null || hb.c <= 0) return null;
      var room2 = prev - tb.c;
      if (room2 < 0) return null;
      var groups = Math.floor(room2 / hb.c);
      var left2 = room2 - groups * hb.c;
      if (groups * Math.max(1, plain.length) + left2 > MAX_STITCHES) return null;
      var out2 = [];
      var aset = repSet();
      for (k = 0; k < groups; k++) out2 = out2.concat(tagRep(cloneList(plain), aset, k));
      out2 = out2.concat(padRun(plain, left2));
      return out2.concat(tb.list);
    }

    var body = expandBody(s, ctx);
    if (!body) return null;
    if (body.abs) return body.list;
    if (body.fill) return resolveFill(body.list, body.fill, body.c, prev);
    var plain3 = stripMarks(body.list);
    if (!plain3.length && body.c === 0) return null;
    return plain3;
  }

  // --- row plumbing ------------------------------------------------------

  function asParsed(lines) {
    if (!lines) return [];
    if (typeof lines === 'string') return parse(lines);
    if (Object.prototype.toString.call(lines) !== '[object Array]') return [];
    if (!lines.length) return lines;
    if (typeof lines[0] === 'string') return parse(lines.join('\n'));
    return lines;
  }

  // A starred repeat whose closing "rep from * around" was wrapped onto the
  // next printed line. The column extractor hands the tail over as a note of
  // its own, and without it the round stops in the middle of its repeat unit -
  // Red Heart's Persian Tiles round 6 breaks off at "(3 dc, ch 5, 3 dc)" and
  // came out at a quarter of its size.
  var REP_TAIL_RE = /\brep(?:eat)?\s+from\s*\*/i;
  var END_AT_RE = /\bend(?:ing)?\s*(?:at|with)?\s*\*\*/i;

  /** Does this instruction open a starred repeat it never closes? */
  function repeatIncomplete(instr) {
    if (firstLoneStar(instr, instr.length) < 0) return false;
    var rf = REP_TAIL_RE.exec(instr);
    if (!rf) return true;
    // "... ** sk next st; rep from * across to last st ending" - the "at **"
    // that closes the two-marker form is on the next printed line
    return instr.slice(0, rf.index).indexOf('**') >= 0 &&
      !END_AT_RE.test(instr.slice(rf.index));
  }

  function joinRepeatTail(lines, line, instr) {
    if (!instr || !repeatIncomplete(instr)) return instr;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i] !== line) continue;
      var nx = lines[i + 1];
      if (!nx || nx.kind !== 'note' || (nx.row !== null && nx.row !== undefined)) return instr;
      var txt = String(nx.text || '');
      if (txt.indexOf('*') < 0 && !REP_TAIL_RE.test(txt)) return instr;
      var joined = instr.replace(/[\s,;.]+$/, '') + ' ' + trimLine(txt);
      return repeatIncomplete(joined) ? instr : joined;
    }
    return instr;
  }

  // The instruction part of a row line: marker off the front, count off the
  // back - exactly what parse() feeds to evaluate().
  function instrOf(line) {
    var t = trimLine(line.text);
    var prefixLen = 0, m, nr;
    m = detectMarker(t);
    if (m) prefixLen = t.length - m.rest.length;
    else {
      m = detectNextRow(t);
      if (m) prefixLen = t.length - m.rest.length;
      else {
        m = detectSetup(t);
        if (m) prefixLen = t.length - m.rest.length;
        else { nr = nameRowInfo(t); if (nr) prefixLen = nr.prefixLen; }
      }
    }
    var rest = t.slice(prefixLen);
    var e = findExplicit(rest);
    if (e && e.start > 0) rest = rest.slice(0, e.start);
    return stripRowKeyword(rest);
  }

  function newState() {
    return { color: null, legend: {}, names: {}, ready: false, init: false, structs: {} };
  }

  /**
   * The structure of the last round expanded BEFORE `row` - the anchors the
   * next round works into. Keyed by row so that expanding the same row twice
   * (a re-render) reads the same round below rather than its own output.
   */
  function structBefore(st, row) {
    if (!st.structs || !(row >= 1)) return null;
    var best = null, bestRow = -1, k, r;
    for (k in st.structs) {
      r = +k;
      if (r < row && r > bestRow) { bestRow = r; best = st.structs[k]; }
    }
    return best;
  }

  function rememberStruct(st, row, list) {
    if (!(row >= 1)) return;
    if (!st.structs) st.structs = {};
    st.structs[row] = roundStruct(list);
  }

  function normState(state, parsed) {
    var st = (state && typeof state === 'object') ? state : newState();
    if (!st.legend) st.legend = {};
    if (!st.names) st.names = {};
    if (st.color === undefined) st.color = null;
    if (!st.ready) {
      var c = colors(parsed);
      st.legend = c.legend;
      st.names = {};
      c.names.forEach(function (n) { st.names[n.toLowerCase()] = n; });
      st.ready = true;
    }
    return st;
  }

  var ALT_COLOUR_RE = /\b(?:from\s+)?(?:colou?rs?\s+)?([A-Z]{1,2}|[A-Z][a-z]+)\s+(?:to|and)\s+([A-Z]{1,2}|[A-Z][a-z]+)\s+alternately\b/;

  function applyPhrases(text, st) {
    // the key's codes ("A", "CB") count as colours on a row, not only in the key
    var codes = null;
    if (st.legend) {
      Object.keys(st.legend).forEach(function (k) {
        codes = codes || {};
        codes[k.toLowerCase()] = true;
      });
    }
    colorPhrases(text, codes, true).forEach(function (hit) {
      if (hit.kind === 'base') {
        var resolved = resolveHitName(hit, st);
        // Wave F: "changing to black in last 2 loops" / "join with Yarn B at
        // end of final st" - this row is still worked in the old colour; the
        // new one is the next row's (expand() applies it there).
        if (hit.end) { st.pendingColor = resolved; st.pendingFrom = st.curRow; }
        else { st.color = resolved; st.pendingColor = null; }
      }
      // 'off' ends a secondary colour; the base colour is left alone.
    });
  }

  /** A colour phrase's name as the key spells it ("Yarn A" -> its shade, "CB" -> "Burgundy"). */
  function resolveHitName(hit, st) {
    if (hit.code && st.legend && st.legend[hit.code]) return st.legend[hit.code];
    var resolved = (st.names && st.names[hit.name.toLowerCase()]) || hit.name;
    if (/^[a-z]{1,2}$/i.test(resolved) && st.legend && st.legend[resolved.toUpperCase()]) {
      resolved = st.legend[resolved.toUpperCase()];
    }
    return resolved;
  }

  // The dominant height of the row, ignoring chain spaces (height 0 by
  // definition) and the bobbles whose height is still pending. A tie goes to
  // the taller stitch.
  function dominantHeight(list) {
    var counts = {}, i, any = false;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e === FILL_MARK || e.t === 'ch' || e.h === H_PENDING || e.h === undefined) continue;
      counts[e.h] = (counts[e.h] || 0) + 1;
      any = true;
    }
    if (!any) return 1;
    var best = 1, bestN = -1;
    Object.keys(counts).forEach(function (k) {
      var v = counts[k], hv = parseFloat(k);
      if (v > bestN || (v === bestN && hv > best)) { bestN = v; best = hv; }
    });
    return best;
  }

  // Reconcile the expansion with the count the pattern printed. Chain spaces
  // are ring positions but not stitches, so they are not what the printed
  // total counts - `target` is matched against the countable entries only, and
  // any padding is the row's own dominant stitch rather than an sc.
  function fitTo(list, target) {
    if (target === null || target === undefined || !isFinite(target)) return list;
    if (target <= 0) return [];
    var have = countable(list);
    if (have === target) return list;
    if (have < target) return list.concat(padRun(list, target - have));
    var out = [], n = 0, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].t === 'ch') { if (n < target) out.push(list[i]); continue; }
      if (n >= target) break;
      out.push(list[i]); n++;
    }
    return out;
  }

  // A bobble / puff / cluster is as tall as whatever it is made of, which the
  // words almost never say - so it takes the row's dominant height.
  function settleHeights(list, dom) {
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].h === H_PENDING || list[i].h === undefined) list[i].h = dom;
    }
  }

  function marksOf(list) {
    var inc = [], dec = [], i;
    for (i = 0; i < list.length; i++) {
      if (list[i].t === 'inc') inc.push(i);
      else if (list[i].t === 'dec') dec.push(i);
    }
    return { inc: inc, dec: dec };
  }

  function textOf(parsed) {
    if (typeof parsed === 'string') return parsed;
    return textLines(parsed).join('\n');
  }

  // --- resolving a back-reference at expand() time ----------------------

  // "Rows 20-40: rep rows 10-19" where rows 10-19 were themselves a repeat is
  // real (Yarnspirations stacks them), but a cycle is not, so the chain is
  // followed only this far and every hop must point at a LOWER row number.
  var REF_DEPTH_MAX = 4;

  /**
   * The row `row` points straight at: "Rows 6-46: rep rows 4 and 5" sends row 6
   * to row 4 and row 7 to row 5, so the parity of a two-row repeat survives.
   * @returns {number|null}
   */
  function refRowOf(line, row) {
    var refs = line.repeatOf;
    if (!refs || !refs.length) return null;
    var from = (typeof line.repeatFrom === 'number' && line.repeatFrom >= 1) ? line.repeatFrom : line.row;
    if (!(from >= 1) || row < from) return null;
    var ref = refs[(row - from) % refs.length];
    return (ref >= 1 && ref < row) ? ref : null;
  }

  /**
   * The line whose words row `row` actually works, following a chain of
   * back-references down to a row that says something.
   * @returns {Object|null} null when the chain is broken or circular.
   */
  function refSource(lines, line, row, depth) {
    if (!line) return null;
    var refs = line.repeatOf;
    if (!refs || !refs.length) return line;
    if (depth >= REF_DEPTH_MAX) return null;
    var ref = refRowOf(line, row);
    if (ref === null) return null;
    var src = refLineAt(lines, line.section, ref);
    if (!src || src === line) return null;
    return refSource(lines, src, ref, depth + 1);
  }

  /**
   * A bare "Rep Row 2 until it measures 59"" sentence carries no row number, so
   * lineFor() finds nothing for row 7 of the blanket. This does - it is how the
   * store gets an answer for every row it asks about past the last written one.
   */
  function repeatLineFor(lines, row) {
    var i, l, best = null;
    if (!lines || !lines.length || !(row >= 1)) return null;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (!l || l.kind !== 'repeat' || !l.repeatOf || !(l.repeatFrom >= 1)) continue;
      if (row < l.repeatFrom) continue;
      // ("Rep last 2 rnds 0 (1-3) time(s) more": no rows at all for this size -
      // repeatTo is repeatFrom - 1, which is not the open end of a null)
      if (typeof l.repeatTo === 'number' && row > l.repeatTo) continue;
      if (l.section === 0) return l;
      if (!best) best = l;
    }
    return best;
  }

  // A repeat of one row cannot plausibly do this to the piece. The open-ended
  // fills inside a granny round are read off the round below, so re-reading the
  // same round every round compounds the misreading: unguarded, the hex socks
  // went 133, 365, 1003, 2761, 7592 and the wrap hit the 20,000 cap by row 15.
  var REF_GROWTH_MAX = 3;

  /**
   * How many stitches a back-referencing row should end up with. In order:
   *   1. the count the LINE publishes for this row - the printed total at the
   *      end of a numbered range, else the delta chain parse() worked out;
   *   2. the referenced row's own shaping delta added to the count so far,
   *      which is what keeps a shawl growing one edge when the repeat is a bare
   *      sentence ("Repeat rows 2 & 3 until it measures 60 cm") that parse()
   *      could not attach a range of counts to;
   *   3. the referenced words read against the current count, which is "the
   *      same as the round below" for the open-ended fills of a granny round;
   *   4. the sanity ceiling, so a misread fill cannot compound.
   *
   * `target` is a number of STITCHES (fitTo ignores chain spaces); `cap` is a
   * ceiling on the total number of ring POSITIONS, set only in cases 2 and 3,
   * where no count is known anywhere and "as many stitches as the row below had
   * positions" would otherwise inflate the row by its own chain spaces every
   * time it is repeated. Both are null when the expansion speaks for itself.
   */
  function refTarget(lines, line, row, srcInstr, prev, raw) {
    var out = { target: null, cap: null, from: null };
    var c = (line.row >= 1) ? countAt(line, row) : null;
    if (c !== null && isFinite(c)) {
      out.target = c;
      // a total the pattern PRINTS is the designer's word; one parse() only
      // computed is its own arithmetic, and no better than the expansion
      out.from = (line.countSource === 'explicit') ? 'printed' : 'computed';
      return out;
    }
    var ref = refRowOf(line, row);
    var d = (ref === null) ? null : refDelta(lines, line.section, ref);
    if (d !== null && prev !== null && prev + d >= 0) {
      out.target = prev + d; out.from = 'delta'; return out;
    }
    // A row that only says "work an earlier row again", with no count anywhere
    // to go by, cannot hold more ring positions than the row below did. Without
    // this the chain spaces compound: the hex socks grew 22 % a round on
    // nothing but their own ch-2 corners, and geometrically at that.
    if (prev !== null && prev > 0) out.cap = prev;
    var ev = null;
    try { ev = evaluate(srcInstr, prev); } catch (e) { ev = null; }
    if (typeof ev === 'number' && isFinite(ev) && ev >= 0) {
      out.target = ev; out.from = 'evaluate'; return out;
    }
    if (prev !== null && prev > 0 && raw && countable(raw) > prev * REF_GROWTH_MAX) {
      out.target = prev; out.from = 'growth';
    }
    return out;
  }

  function ukOf(st, parsed) {
    if (st.uk === undefined) {
      var d = null;
      try { d = dialectHints(textOf(parsed)); } catch (e) { d = null; }
      st.uk = !!(d && d.dialect === 'uk');
    }
    return st.uk;
  }

  // --- wave I (group-readout): the repeat groups a row is worked in -------

  // On only while repeatGroups() runs, so every other expand() returns
  // exactly what it always did. Each repeat loop takes a set id, and every
  // copy of its unit is tagged `rp: {s, k}` (k = which copy). A repeat inside
  // a repeat is re-tagged by the outer one, so the outermost repeat - the one
  // "rep from * around" names - is the group.
  var TAG_REPS = null;

  function repSet() { return TAG_REPS ? ++TAG_REPS.next : 0; }

  function tagRep(list, set, k) {
    if (!TAG_REPS || !set) return list;
    var tag = { s: set, k: k + 1 }, i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i] !== FILL_MARK) list[i].rp = tag;
    return list;
  }

  /**
   * The groups a row is worked in, as the maker counts them: "Inc, 2sc,
   * repeat around" over 18 is six groups of 4 made stitches, "(2sc, inc) x6"
   * the same, "sc, (2sc, inc) x5, 2sc" one stitch before group 1 and two
   * after group 5. Read off the row's own expand() (the knitting reader's
   * when this is Knits), so the groups are the stitches the 3D view draws.
   * Stitches are what the row MAKES: chains and bound-off stitches are not
   * counted, the second stitch of an increase is.
   * -> { groups, total, runs: [{ group (1-based; 0 = outside any group), size }] }
   *    or null when the row is not worked in at least two groups, one of 2+.
   */
  function repeatGroups(lines, rowNumber, prevCount) {
    var saved = TAG_REPS, res = null;
    TAG_REPS = { next: 0 };
    try { res = api.expand(lines, rowNumber, prevCount, null); } catch (e) { res = null; }
    finally { TAG_REPS = saved; }
    if (!res || !res.stitches || !res.stitches.length) return null;
    // a round whose printed total disagrees with its own words is drawn to
    // the printed total, padded or cut - its groups are not what it says
    if (res.deviation || res.fitted) return null;
    var runs = [], cur = null, lastKey = null, n = 0, total = 0, big = 0, i;
    for (i = 0; i < res.stitches.length; i++) {
      var c = res.stitches[i];
      if (!c || c.t === 'ch' || c.t === 'bo') continue;
      var key = c.rp ? c.rp.s + ':' + c.rp.k : '';
      if (cur === null || key !== lastKey) {
        cur = { group: c.rp ? ++n : 0, size: 0, worked: 0 };
        runs.push(cur);
        lastKey = key;
      }
      cur.size++;
      if (c.t !== 'inc+') cur.worked++;
      total++;
      // a lone increase ("inc in each st", 2 made from 1 worked) is one
      // instruction, not a group - the same as "dec all around"
      if (cur.group && (cur.size >= 3 || cur.worked >= 2)) big = 1;
    }
    if (n < 2 || !big) return null;
    for (i = 0; i < runs.length; i++) delete runs[i].worked;
    return { groups: n, total: total, runs: runs };
  }

  function expand(lines, rowNumber, prevCount, state) {
    var parsed, st;
    try {
      parsed = asParsed(lines);
      st = normState(state, parsed);
    } catch (e) {
      st = normState(state, []);
      return { stitches: [], color: st.color || null, height: 1, width: 0, state: st, inc: [], dec: [] };
    }

    // A change made at the end of an earlier row is this row's colour (wave F).
    if (st.pendingColor && typeof rowNumber === 'number' &&
        (typeof st.pendingFrom !== 'number' || rowNumber > st.pendingFrom)) {
      st.color = st.pendingColor;
      st.pendingColor = null;
    }
    st.curRow = rowNumber;
    var res = { stitches: [], color: st.color || null, height: 1, width: 0, state: st, inc: [], dec: [] };

    try {
      // A numbered line wins; failing that, a bare "Rep Row 2 until it measures
      // 59"" sentence answers for every row after the last written one.
      var line = lineFor(parsed, rowNumber) || repeatLineFor(parsed, rowNumber);
      if (!line) return res;

      // header-adjacent colour lines, once, before the first row we see
      if (!st.init) {
        st.init = true;
        for (var i = 0; i < parsed.length; i++) {
          var l = parsed[i];
          if (l.index >= line.index) break;
          // + the foundation line, "FIRST SQUARE: With CA, ch 4" (wave E)
          if (l.kind !== 'note' && l.kind !== 'header' && l.kind !== 'setup') continue;
          applyPhrases(l.kind === 'setup' ? String(l.text).replace(/^[A-Za-z][A-Za-z '&\/-]{1,38}:\s*/, '') : l.text, st);
        }
      }
      // Notes printed BEFORE the row set its colour now; notes that are the
      // row's own tail (`notesAfter`, wave F) are read after its words.
      var after = line.notesAfter || null;
      if (line.notes && line.notes.length) {
        for (var n = 0; n < line.notes.length; n++) {
          if (after && after.indexOf(line.notes[n]) >= 0) continue;
          applyPhrases(line.notes[n], st);
        }
      }

      var instr = joinRepeatTail(parsed, line, instrOf(line));
      var prev = (typeof prevCount === 'number' && isFinite(prevCount)) ? prevCount : null;
      // Row 1 over a counted foundation ("Ch 100." / "Foundation row: ...
      // 17 shells."): the caller has no row 0 to hand in, but parse() knows
      // what row 1 starts from, and "1 dc in each ch across" needs it.
      if (prev === null && rowNumber === line.row && typeof line.prevCount === 'number' &&
          isFinite(line.prevCount) && line.prevCount > 0) {
        prev = line.prevCount;
      }
      var ctx = { legend: st.legend, names: st.names, rowColor: null,
        uk: ukOf(st, parsed), produced: false,
        // the anchors the round below left, and the turning chain an earlier
        // round declared to be a stitch "here and throughout"
        struct: structBefore(st, rowNumber), chThrough: st.chThrough || null,
        spUsed: 0, cnUsed: 0, anchored: false,
        // the anchor each group of stitches divides between them (§8c)
        shares: {}, shareId: 0, share: null };

      // "With black, ch 2, 6 sc" / "Colour change to black, sc in each st" /
      // "... changing to black in last 2 loops": a colour written on the row
      // itself sets the row's colour, which is the common amigurumi idiom and
      // was the one form expand() never read (04 H).
      applyPhrases(instr, st);
      // "Rep 3rd Rnd 3 times changing from colours A to B alternately ending
      // with A": the repeated rounds take the two colours in turn, starting
      // with the first (wave E: the Stylecraft hood's rounds 4-6).
      if (line.kind === 'repeat' && line.repeatFrom >= 1) {
        var alt = ALT_COLOUR_RE.exec(String(line.text));
        if (alt) {
          var pick = ((rowNumber - line.repeatFrom) % 2 === 0) ? alt[1] : alt[2];
          var pk = st.legend && st.legend[pick.toUpperCase()] ? st.legend[pick.toUpperCase()] : pick;
          st.color = st.names[String(pk).toLowerCase()] || pk;
        }
      }
      if (after) {
        for (var na = 0; na < after.length; na++) applyPhrases(after[na], st);
      }

      // "Rnds 4-15: rep Rnd 3": the row's own words say nothing, so the row it
      // points at is read again HERE, against the count this row starts from,
      // and every stitch, increase position and per-stitch height comes out of
      // that reading rather than out of a generic run (03 #6, proposal 9).
      var src = line.repeatOf ? refSource(parsed, line, rowNumber, 0) : null;
      var srcInstr = (src && src !== line) ?
        joinRepeatTail(parsed, src, instrOf(src)) : instr;

      var list = null;
      try { list = expandInstruction(srcInstr, prev, ctx); } catch (e3) { list = null; }
      if (ctx.rowColor) st.color = ctx.rowColor;
      if (ctx.chThrough) st.chThrough = ctx.chThrough;

      // The total the pattern PRINTS is the designer's word and wins. A
      // computed total is only evaluate()'s own reading of the same words, and
      // a coarser one - it falls back to "same as the round before" on any
      // open-ended fill, which would crop a granny round back to a plain ring.
      // So when nothing is printed, the expansion speaks for itself, and
      // evaluate() is used only to size the generic run if nothing expanded.
      // A back-reference is the exception: nothing on the line describes what
      // it makes, so the count it is reconciled against is worked out from the
      // row it points at - see refTarget().
      var target = (line.countSource === 'explicit' && line.count !== null &&
        line.count !== undefined) ? line.count : null;
      var refCap = null;
      if (src && src !== line) {
        var rt = refTarget(parsed, line, rowNumber, srcInstr, prev, list);
        target = rt.target;
        // The "no more positions than the round below" ceiling, and evaluate()'s
        // own coarse reading of the referenced words, both exist because an
        // open-ended granny fill used to compound. A round whose repeats were
        // counted off the round below's own anchors is not a guess, and a
        // growing motif MUST outgrow the round below - the hexagon gains 18
        // trebles a round, exactly as the leaflet prints. Only a total the
        // pattern actually PRINTS still outranks such an expansion.
        refCap = ctx.anchored ? null : rt.cap;
        if (ctx.anchored && rt.from !== 'printed') target = null;
      }
      if (list === null) {
        var ev = null;
        try { ev = evaluate(srcInstr, prev); } catch (e2) { ev = null; }
        if (target === null) {
          target = (line.count === null || line.count === undefined) ? ev : line.count;
        }
        list = (target === null || target === undefined) ? [] : runOf('x', 1, target);
      }
      if (list.length > MAX_STITCHES) list = list.slice(0, MAX_STITCHES);
      // the row's height comes from what was READ, never from the padding
      var dom = dominantHeight(list);
      settleHeights(list, dom);
      var preFit = TAG_REPS ? countable(list) : 0;
      list = fitTo(list, target);
      if (refCap !== null && list.length > refCap) list = list.slice(0, refCap);
      // wave I: padded or cut to a total, the row is not the groups its words make
      if (TAG_REPS && countable(list) !== preFit) res.fitted = true;
      // every group that was worked into one place now divides that place's
      // width between its stitches (§8c) - the row's WIDTH, which is what the
      // geometry sums for a perimeter, rather than its stitch count
      applyShares(list, ctx.shares);
      // ...and every chain run that hangs as a slack LOOP between two anchors
      // spans its chord rather than its length (§8c LOOP_CHAIN_W) - unless the
      // row's width is pinned by what it consumed, which wins.
      applyLoopWidths(list, ctx.struct ? ctx.struct.width : 0);
      // what this round leaves for the next one to work into
      rememberStruct(st, rowNumber, list);

      var marks = marksOf(list);
      res.color = st.color || null;
      res.height = dom;
      res.width = sumWidth(list);
      res.inc = marks.inc;
      // the printed total vs what the round's words make, when they disagree
      // (the round is still drawn to the printed total)
      if (line.deviation) {
        res.deviation = { printed: line.deviation.printed, computed: line.deviation.computed,
          delta: line.deviation.printed - line.deviation.computed };
      }
      res.dec = marks.dec;
      // row-level loop phrasing applies to every stitch of the row (not to
      // its chains, which are made in the air)
      var lp = rowLoop(srcInstr);
      res.stitches = list.map(function (e) {
        var o = { t: e.t, c: e.c === undefined ? null : e.c,
          h: e.h === undefined || e.h === H_PENDING ? dom : e.h,
          w: e.w === undefined ? 1 : e.w };
        if (e.post) o.post = e.post;
        if (lp && e.t !== 'ch') o.lp = lp;
        if (TAG_REPS && e.rp) o.rp = e.rp;
        return o;
      });
    } catch (e4) {
      res.stitches = res.stitches || [];
      res.inc = res.inc || [];
      res.dec = res.dec || [];
    }
    return res;
  }

  // =====================================================================
  // 11. Shape hints: how a piece starts, how it is worked, is it stuffed
  // =====================================================================

  // How the FIRST round/row casts on. The renderer cannot guess this from the
  // counts: a 24-stitch ring is a closed magic-ring cap, an open chain ring or
  // a flat row depending on words alone (01 §1.5-1.6, 03 #13).
  var MR_WORD_RE = /\b(?:magic\s*(?:ring|circle|loop)|\bmr\b|adjustable\s+ring|magic\s+knot)/i;
  var MR_N_RE = /(\d+)\s*(?:sc|dc|hdc|tr|sts?|stitches?)?\s*(?:in|into)\s+(?:a\s+|the\s+)?(?:mr\b|magic\s*(?:ring|circle|loop)|ring|circle)/i;
  var MR_TIGHT_RE = /\b(?:mr|magic\s*ring|magic\s*circle)\s*(?:with\s+)?(\d+)/i;
  // "ch 2, 6 sc in 2nd ch from hook" - the amigurumi magic ring written out
  var MR_CH2_RE = /\bch(?:ain)?\s*\d*\s*,?\s*(?:then\s+)?(\d+)\s*(?:sc|dc|hdc|tr)\s*(?:in|into)\s+(?:the\s+)?(?:2nd|second|1st|first)\s+ch/i;
  // ...and the translated word order: "2 ch, into the first ch: 9 sc"
  var MR_CH2_ALT_RE = /\b(?:\d+\s*ch(?:ain)?|ch(?:ain)?\s*\d+)\s*[,:;]?\s*(?:in|into)\s+(?:the\s+)?(?:2nd|second|1st|first)\s+ch(?:ain)?\s*(?:from\s+(?:the\s+)?hook)?\s*[,:;]?\s*(\d+)\s*(?:sc|dc|hdc|tr)/i;
  var RING_JOIN_RE = /\b(?:ch(?:ain)?\s*(\d+)|(\d+)\s*ch(?:ain)?s?)[\s\S]{0,70}?\b(?:join|sl\s*st|slst|ss)\b/i;
  var RING_WORD_RE = /\b(?:form\s+a\s+(?:ring|circle|loop)|into\s+a\s+(?:ring|circle)|to\s+form\s+a\s+ring|in\s+(?:a\s+)?ring\b|into\s+ring\b|join\s+chain\s+into)/i;
  var OVAL_RE = /\b(?:down|along|back\s+down|back\s+along|across)\s+(?:the\s+)?(?:opposite|other)\s+side|\b(?:opposite|other)\s+side\s+of\s+(?:the\s+)?(?:ch|chain|foundation)|\bin\s+(?:each|the)\s+ch(?:ain)?\s+(?:across|down|back)\s+(?:the\s+)?(?:other|opposite)/i;
  var OVAL_TURN_RE = /\b\d+\s*(?:sc|dc|hdc|tr)\s*(?:inc)?\s*(?:\([^)]*\)\s*)?(?:in|into)\s+(?:the\s+)?(?:last|same|final)\s+(?:ch|chain|st)/i;
  var FROM_HOOK2_RE = /\b(?:2nd|second)\s+ch(?:ain)?\s+from\s+(?:the\s+)?hook/i;
  var CH_N_LOOSE_RE = /\b(?:ch(?:ain)?\s*(\d+)|(\d+)\s*ch(?:ain)?s?)\b/i;
  var CH_N_ALL_RE = /\b(?:ch(?:ain)?\s*(\d+)|(\d+)\s*ch(?:ain)?s?)\b/ig;

  // The FOUNDATION chain, not the turning chain: "Rnd 3: ch 1, sc in same st,
  // ... join with a sl st" opens with a 1-chain that is nobody's foundation, so
  // take the first chain long enough to be one and only fall back to the first
  // of any length.
  function foundationChain(s, min) {
    var first = 0, m;
    CH_N_ALL_RE.lastIndex = 0;
    while ((m = CH_N_ALL_RE.exec(s)) !== null) {
      var n = num(m[1] || m[2]) || 0;
      if (!first) first = n;
      if (n >= min) return n;
      if (CH_N_ALL_RE.lastIndex > 4000) break;
    }
    return first;
  }

  /**
   * @param {Array|string} lines  parsed lines or raw pattern text
   * @returns {{start:('magic-ring'|'chain-ring'|'chain-oval'|'chain-row'|'unknown'),
   *            chainLen:number, ringCount:number}}
   */
  function startHint(lines) {
    var res = { start: 'unknown', chainLen: 0, ringCount: 0 };
    var parsed, i, l, txt = [];
    try { parsed = asParsed(lines); } catch (e) { return res; }
    // the setup + the first two rows, plus any note/header before them
    var firstRow = null;
    for (i = 0; i < parsed.length; i++) {
      l = parsed[i];
      if (l.row !== null && l.row >= 1) { firstRow = l; break; }
    }
    for (i = 0; i < parsed.length; i++) {
      l = parsed[i];
      if (l.row !== null && l.row >= 3) continue;
      if (firstRow && l.index > firstRow.index + 6) break;
      txt.push(String(l.text || ''));
      if (l.notes && l.notes.length) txt.push(l.notes.join(' '));
    }
    var s = normDashes(normUnicode(txt.join('\n')));
    if (!s.trim()) return res;
    var m;

    // 1. an oval: a chain worked down one side and back up the other
    if ((OVAL_RE.test(s) || (OVAL_TURN_RE.test(s) && FROM_HOOK2_RE.test(s))) &&
        CH_N_LOOSE_RE.test(s)) {
      var ov = foundationChain(s, 4);
      res.start = 'chain-oval';
      res.chainLen = Math.max(0, ov - (FROM_HOOK2_RE.test(s) ? 2 : 1));
      return res;
    }

    // 2. a magic ring (or the "ch 2, n sc in the 2nd ch" that stands in for it)
    if (MR_WORD_RE.test(s) || MR_TIGHT_RE.test(s) || MR_CH2_RE.test(s) || MR_CH2_ALT_RE.test(s)) {
      res.start = 'magic-ring';
      m = MR_TIGHT_RE.exec(s) || MR_N_RE.exec(s) || MR_CH2_RE.exec(s) || MR_CH2_ALT_RE.exec(s);
      if (m) res.ringCount = num(m[1]) || 0;
      return res;
    }

    // 3. a chain joined into a ring
    var ringish = RING_JOIN_RE.test(s) || RING_WORD_RE.test(s);
    if (ringish && CH_N_LOOSE_RE.test(s)) {
      var cl = foundationChain(s, 3);
      if (cl >= 3) {
        res.start = 'chain-ring';
        res.chainLen = cl;
        m = MR_N_RE.exec(s);
        if (m) res.ringCount = num(m[1]) || 0;
        return res;
      }
    }

    // 4. a flat foundation chain
    if (CH_N_LOOSE_RE.test(s)) {
      var cn = foundationChain(s, 3);
      if (cn >= 3) {
        res.start = 'chain-row';
        res.chainLen = Math.max(0, FROM_HOOK2_RE.test(s) ? cn - 1 : cn);
        return res;
      }
    }
    return res;
  }

  var MODE_RND_RE = '(?:^|[^a-z])(?:rnds?|rounds?)\\.?\\s*\\d';
  var MODE_ROW_RE = '(?:^|[^a-z])rows?\\.?\\s*\\d';
  var MODE_R_RE = '(?:^|[^a-z])r\\s?\\d+\\s*[:.)\\-]';
  var MODE_RND_WORDS = '\\b(?:magic\\s*ring|in\\s+the\\s+round|do\\s+not\\s+turn|join\\s+with|around\\b|spiral)';
  var MODE_JOIN_RE = /\bjoin(?:ed|ing)?\b|\bsl(?:ip)?\s*st(?:itch)?\s+(?:to|in(?:to)?)\s+(?:the\s+)?(?:first|1st|top|beg(?:inning)?)\b|\bslst\s+(?:to|in(?:to)?)\s+(?:the\s+)?(?:first|1st|top|beg)/i;
  var MODE_ROW_WORDS ='\\b(?:turn\\b|across\\b|turning\\s+ch)';

  /** @returns {'rounds'|'rows'|null} */
  function workMode(text) {
    var s;
    try { s = normUnicode(textOf(text)).toLowerCase(); } catch (e) { return null; }
    if (!s) return null;
    var rMarks = countMatches(s, MODE_R_RE);
    var rnd = countMatches(s, MODE_RND_RE) + rMarks;
    var row = countMatches(s, MODE_ROW_RE);
    // "R1: Ch71, turn." / "R2: sc in 2nd ch from hook: 70sc, ch1, turn": a
    // bare "R" label says nothing about rounds or rows, and a line that ends by
    // turning the work is a row. When half or more of the R-labelled lines
    // turn, they are rows (wave E: the snowman's Scarf was drawn as a tube;
    // the 3D agent's store-side workaround can go once this is in).
    if (rMarks) {
      var rTurn = 0;
      s.split(/\n/).forEach(function (ln) {
        // ...but a round that is JOINED and then turned is still a round
        // (hats and baskets turn every round) - only an unjoined turn is a row
        if (/^\s*r\s?\d+(?:\s*-\s*r?\s?\d+)?\s*[:.)]/.test(ln) &&
            /\bturn\b[\s.,;]*$|,\s*turn\b/.test(ln) && !MODE_JOIN_RE.test(ln)) rTurn++;
      });
      if (rTurn >= 1 && rTurn * 2 >= rMarks) { rnd -= rMarks; row += rMarks; }
    }
    if (rnd > row) return 'rounds';
    if (row > rnd) return 'rows';
    var rw = countMatches(s, MODE_RND_WORDS);
    var ow = countMatches(s, MODE_ROW_WORDS);
    if (rw > ow) return 'rounds';
    if (ow > rw) return 'rows';
    return null;
  }

  var NO_STUFF_RE = /\b(?:do\s*(?:es)?\s*not\s+stuff|don'?t\s+stuff|no\s+stuffing|without\s+stuffing|leave\s+(?:it\s+)?unstuffed|unstuffed|not\s+stuffed)\b/i;
  var STUFF_RE = /\b(?:stuff(?:ing|ed|s)?)\b/i;

  /** @returns {true|false|null} - null = the pattern never says. */
  function stuffingHint(text) {
    var s;
    try { s = normUnicode(textOf(text)); } catch (e) { return null; }
    if (!s) return null;
    if (NO_STUFF_RE.test(s)) return false;
    if (STUFF_RE.test(s)) return true;
    return null;
  }

  // =====================================================================
  // 12. Glossary: the abbreviations a pattern uses, in plain words
  // =====================================================================

  // "K2tog = Knit 2 together", "ssk: slip, slip, knit", "PM - Place marker".
  // A two-column abbreviation table prints two of them on one line ("Alt =
  // Alternate P = Purl"), so a line is cut before every "<Abbr> =".
  var GLOSS_HEAD_RE = /^(?:abbreviations?|terminolog(?:y|ies)|terms(?:\s+used)?|glossary|stitch\s+(?:guide|key|terms)|special\s+(?:abbreviations?|stitches))\b[^.]{0,30}$/i;
  var GLOSS_DEF_RE = /^([A-Za-z][A-Za-z0-9&\/'+.-]{0,11}(?:\s?\(s\)|\s?\([a-z]{1,4}\))?)\s*(?:=|:|\s-\s|–|—)\s*([A-Za-z(].{1,140}?)\s*\.?$/;
  var GLOSS_SPLIT_RE = /\s(?=[A-Za-z][A-Za-z0-9&\/'+.-]{0,11}(?:\s?\(s\))?\s=\s)/g;
  var GLOSS_LOOK = 60;

  function glossKey(a) { return String(a).toLowerCase().replace(/\s+/g, '').replace(/\(s\)$/, ''); }

  /**
   * The abbreviations a pattern uses: its own abbreviation block first (as
   * printed, `fromPattern: true`), then every entry of the craft's table whose
   * abbreviation appears in the text and the block did not define.
   * @returns {Array<{abbr:string, meaning:string, fromPattern:boolean}>}
   */
  function glossary(text) {
    var out = [], seen = {};
    var s;
    try { s = normUnicode(textOf(text)); } catch (e) { return out; }
    if (!s) return out;
    var raws = s.split(/\r\n|\r|\n/), i, j;
    for (i = 0; i < raws.length; i++) {
      if (!GLOSS_HEAD_RE.test(trimLine(raws[i]))) continue;
      var miss = 0;
      for (j = i + 1; j < raws.length && j <= i + GLOSS_LOOK; j++) {
        var t = trimLine(raws[j]);
        if (!t || PAGE_MARK_RE.test(t)) continue;
        if (detectMarker(t)) break;
        var parts = t.split(GLOSS_SPLIT_RE), hit = false;
        for (var k = 0; k < parts.length; k++) {
          var m = GLOSS_DEF_RE.exec(parts[k].trim());
          if (!m) continue;
          var key = glossKey(m[1]);
          hit = true;
          if (seen[key]) continue;
          seen[key] = true;
          out.push({ abbr: m[1].trim(), meaning: m[2].trim(), fromPattern: true });
        }
        if (hit) miss = 0;
        else if (++miss > 3) break;
      }
    }
    var table = PROFILE.glossary || [];
    for (i = 0; i < table.length; i++) {
      var g = table[i], k2 = glossKey(g[0]);
      if (seen[k2]) continue;
      var re = new RegExp('(?:^|[^a-z0-9])(?:' + (g[2] || escapeRe(g[0])) + ')(?![a-z])', 'i');
      if (!re.test(s)) continue;
      seen[k2] = true;
      out.push({ abbr: g[0], meaning: g[1], fromPattern: false });
    }
    return out;
  }

  var api = {
    parse: parse,
    targetFor: targetFor,
    lineFor: lineFor,
    summary: summary,
    splitSections: splitSections,
    placement: placement,
    detectSizes: detectSizes,
    sizeMarks: sizeMarks,
    sizeScope: sizeScope,
    countReport: countReport,
    dialectHints: dialectHints,
    gauge: gauge,
    evaluate: evaluate,
    colors: colors,
    colorHex: colorHex,
    expand: expand,
    // wave I: the repeat groups of one row, for the counter's group readout
    repeatGroups: repeatGroups,
    // §8c: how wide one chain of a slack loop is, for the geometry owner
    LOOP_CHAIN_W: LOOP_CHAIN_W,
    startHint: startHint,
    workMode: workMode,
    stuffingHint: stuffingHint,
    // wave H: the abbreviations this pattern uses, and which craft reads it
    glossary: glossary,
    // wave L (crochet-engine): the pattern's own printed title, or null
    title: patternTitle,
    // wave M (crochet-engine): a garment's lengths beside its sizes, or null
    lengths: patternLengths,
    // wave M (crochet-engine): a C2C graph's size and tiles per diagonal row, or null
    c2cGraph: c2cGraph,
    craft: PROFILE.id,
    version: ENGINE_VERSION + '/' + PROFILE.id + (PROFILE.version ? '-' + PROFILE.version : '')
  };

  // What a profile's hooks may call: the engine's own helpers, so a craft
  // reads counts, sizes and colours exactly the way this file does.
  var E = {
    api: api, profile: PROFILE,
    normUnicode: normUnicode, normDashes: normDashes, trimLine: trimLine, num: num,
    fixTypos: fixTypos, titleCase: titleCase, escapeRe: escapeRe, textOf: textOf,
    countMatches: countMatches, stitchInfo: stitchInfo, STITCH_ALT: STITCH_ALT,
    MULTI_SRC: MULTI_SRC, MULTI_ANY: MULTI_ANY, MEASURE_AFTER_RE: MEASURE_AFTER_RE,
    flattenMulti: flattenMulti, pickSize: pickSize, sizeListFits: sizeListFits,
    sizeCount: function () { return SIZE_COUNT; },
    sizeIndex: function () { return CUR_SIZE; },
    sizeNames: function () { return DOC_SIZES; },
    run: function () { return RUN || (RUN = {}); },
    baseDetectMarker: baseDetectMarker, baseFindExplicit: baseFindExplicit,
    baseDetectRepeat: baseDetectRepeat, baseEvaluate: baseEvaluate,
    baseDetectSizes: baseDetectSizes, baseSizeScope: baseSizeScope,
    baseDetectNextRow: baseDetectNextRow, baseDetectSetup: baseDetectSetup,
    detectNextRow: detectNextRow, detectSetup: detectSetup,
    detectMarker: detectMarker, detectRepeat: detectRepeat, findExplicit: findExplicit,
    detectUntilLength: detectUntilLength, stripRowKeyword: stripRowKeyword,
    headerInfo: headerInfo, gauge: gauge, rowsPerUnit: rowsPerUnit,
    gaugeUnit: gaugeUnit, gaugeNum: gaugeNum,
    GAUGE_LABEL_RE: GAUGE_LABEL_RE, GAUGE_BOTH_RE: GAUGE_BOTH_RE,
    dialectHints: dialectHints, colorHex: colorHex, colors: colors,
    asParsed: asParsed, normState: normState, applyPhrases: applyPhrases,
    lineFor: lineFor, repeatLineFor: repeatLineFor, refSource: refSource,
    refLineAt: refLineAt, instrOf: instrOf, joinRepeatTail: joinRepeatTail,
    inRange: inRange, isFurniture: isFurniture, MODE_JOIN_RE: MODE_JOIN_RE,
    // wave I: is a repeatGroups() reading under way? (a craft's own expand
    // tags its repeat copies only then)
    tagReps: function () { return !!TAG_REPS; }
  };
  if (typeof PROFILE.init === 'function') PROFILE.init(E, api);
  return api;
  }   // createParser

  // The engine's own version: bump when a change moves what any parse returns
  // (the store keys its line cache on `version` + the craft).
  var ENGINE_VERSION = '2.8';

  // =====================================================================
  // 12. Tunisian crochet - a vocabulary pack on the crochet profile (wave H)
  // =====================================================================
  //
  // Not a craft of its own (docs/brainstorm/11-knitting-next-crafts.md Part 3,
  // proposal 6): a Tunisian pattern is a crochet pattern whose rows are each a
  // FORWARD pass (loops picked up onto the hook: tss, tks, tps, tfs, tes, tdc
  // ...) and a RETURN pass (worked off again: "yo, draw through 2 loops").
  // The two passes are ONE row. `Patterns.parse` reads such a text with this
  // profile and says so (`lines.meta.tunisian`, `dialectHints().craft ===
  // 'tunisian'`); every other text is read exactly as before.
  //
  //   - a row's count is the loops on the hook at the end of its forward pass
  //     ("—20 loops on hook" is a printed total; the loop already on the hook
  //     is the first stitch, so "Pull up a loop in 2nd ch from hook and in each
  //     ch across" over 20 ch is 20, and "Sk first vertical bar, tss across"
  //     keeps the count);
  //   - a return pass never makes a row: "RetP: ...", "Row 2 (RetP): ...",
  //     "Return pass: Standard return." / a "...RetP: ..." tail go on a line of
  //     their own right after the forward pass (a note, `Line.returnPass`);
  //   - "Row 2:" over a "FwP: ..." line is one row; a "FwP: ..." / "Forward
  //     pass: ..." line under no row label is the next row;
  //   - "Foundation row (FwP): ..." is the foundation; "Bind off: ..." /
  //     "Bind-off row: ..." is a row of slip stitches;
  //   - expand() records carry t:'tss' / 'tks' / 'tps' / 'tfs' / 'tes' / 'ttw',
  //     h 0.9 (a Tunisian row is a little shorter than an sc row), w 1;
  //     tdc is a double-height stitch (h 1.8), thdc 1.3.

  var TUN_SIMPLE = '(?:ss|ks|ps|fs|es|tw|ds|xs|rs|ls|hs)';
  var RET_HEAD_RE = /^\s*(?:(?:rows?|r)\s*(\d+)\s*)?[\s:.,-]*\(?\s*(?:retp|rtn|ret|rp|return(?:\s+pass)?)\b\s*\)?\s*[:.-]?\s*/i;
  var RET_TAIL_RE = /(?:[.;]\s*|\s+|^)(\(?\s*(?:retp|rtn|ret|return\s+pass)\b\s*\)?\s*[:.-][\s\S]*|(?:work\s+(?:a\s+|the\s+)?)?(?:standard\s+)?return\s+(?:pass\s+)?(?:as\s+(?:usual|established|before)|normally)[\s\S]*|(?:work\s+(?:a\s+|the\s+)?)?standard\s+return(?:\s+pass)?\b[\s\S]*)$/i;
  var FWD_HEAD_RE = /^\s*\(?\s*(?:fwp|fwd|forward\s+pass)\b\s*\)?\s*[:.-]?\s*/i;
  var BARE_ROW_RE = /^\s*(?:rows?|r)\s*\d+(?:\s*[-–—]\s*\d+)?(?:\s*\((?:fwp|fwd|forward\s+pass)\))?\s*[:.]?\s*$/i;
  var ROWISH_RE = /^\s*(?:(?:rows?|r)\s*\d|(?:fwp|fwd|forward\s+pass)\b|foundation\b|next\s+row\b|bind[-\s]?off\b|bo\s+row\b)/i;
  var TUN_ST_G = new RegExp('\\bt' + TUN_SIMPLE + '(?:2tog|3tog)?\\b|\\bt(?:dc|hdc)(?:2tog)?\\b', 'gi');
  var TUN_PASS_G = /\b(?:fwp|retp|forward\s+pass(?:es)?|return\s+pass(?:es)?|standard\s+return)\b/gi;
  var TUN_WORD_G = /\btunisian\b/gi;

  function countG(re, s) { var m = s.match(re); return m ? m.length : 0; }

  /** Is this a Tunisian crochet text? Its stitches, its passes, or its own name. */
  function isTunisian(text) {
    if (text === null || text === undefined) return false;
    var s;
    try { s = String(text).replace(/\s+/g, ' '); } catch (e) { return false; }
    var st = countG(TUN_ST_G, s), pass = countG(TUN_PASS_G, s), word = countG(TUN_WORD_G, s);
    if (st + pass === 0) return false;
    return (st >= 2 && (pass >= 1 || word >= 1)) || (pass >= 2 && (st >= 1 || word >= 1)) || st >= 4;
  }

  /** The forward pass of an instruction: the return pass and the pass labels off. */
  function tunForward(instr) {
    var t = String(instr == null ? '' : instr).replace(FWD_HEAD_RE, '');
    var r = RET_TAIL_RE.exec(t);
    if (r) t = t.slice(0, r.index);
    // "(FwP)" / "FwP:" anywhere in front
    t = t.replace(/\(\s*(?:fwp|fwd|forward\s+pass)\s*\)\s*:?/ig, ' ').replace(/\b(?:fwp|fwd|forward\s+pass)\s*:/ig, ' ');
    // "pull up a loop" is a Tunisian simple stitch's forward half
    t = t.replace(/\b(?:pull|pick|draw)\s+up\s+(?:a\s+)?(?:loop|lp)s?\b/ig, 'tss');
    // the loop on the hook is the first stitch: "Sk first vertical bar"
    t = t.replace(/\b(?:sk(?:ip)?|miss)\s+(?:the\s+)?(?:first|1st)\s+(?:vertical\s+)?(?:bar|vb|st(?:itch)?)\b/ig, '1 tss');
    return t;
  }

  // A forward pass the crochet reader cannot count: "Pull up a loop in 2nd ch
  // from hook and in each ch across" (the chain's every ch is a loop - the one
  // on the hook is the first), "1 tss, *tks in next st, tps in next st; rep
  // from * to last st, tks in last st", "tss2tog, tks in each st to last st,
  // tks in last st". Anything it does not know gives null (no count).
  var TUN_NAME = '(?:t' + TUN_SIMPLE + '|tdc|thdc|tsl(?:\\s*st)?|sl\\s*st|sc)';
  function tunEval(f, prevCount) {
    var prev = (typeof prevCount === 'number' && isFinite(prevCount)) ? prevCount : null;
    var s = String(f || '').toLowerCase().replace(/\([^()]*\)/g, ' ').replace(/[.\s]+$/, '').trim();
    if (!s) return null;
    // a whole chain picked up: every ch is a loop
    if (/\b(?:2nd|second)\s+(?:ch|chain)\s+from\s+(?:the\s+)?hook\b/.test(s) &&
        /\b(?:in\s+)?each\s+(?:rem(?:aining)?\s+)?(?:ch|chain)\s+across\b/.test(s)) return prev;
    var stIt = new RegExp('^(\\d+\\s+)?(' + TUN_NAME + ')(2tog|3tog)?(?:\\s+(?:in|into)\\s+(?:the\\s+)?(next(?:\\s+(\\d+))?|each\\s+of\\s+(?:the\\s+)?next\\s+(\\d+)|last|each|every)(?:\\s+(?:vertical\\s+)?(?:sts?|bars?|vbs?|stitches))?' +
      '(?:\\s+(across|to\\s+end|to\\s+(?:the\\s+)?last(?:\\s+(\\d+))?\\s*(?:sts?|bars?|vbs?)))?)?$');
    var items = [];
    var parts = s.replace(/\*/g, ' * ').split(/[,;]/);
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i].trim().replace(/^(?:then|and)\s+/, '');
      if (!seg) continue;
      if (seg === '*') { items.push({ mark: true }); continue; }
      var star = /^\*\s*(.*)$/.exec(seg);
      if (star) { items.push({ mark: true }); seg = star[1].trim(); if (!seg) continue; }
      var rp = /^rep(?:eat)?\s+from\s+\*\s*(across|to\s+end|(?:to\s+(?:the\s+)?last(?:\s+(\d+))?\s*(?:sts?|bars?|vbs?))|(\d+)\s+more\s+times?|(\d+)\s+times?)$/.exec(seg);
      if (rp) { items.push({ rep: { to: /^to\s+(?:the\s+)?last/.test(rp[1]) ? (rp[2] ? +rp[2] : 1) : (/^(?:across|to\s+end)$/.test(rp[1]) ? 0 : null), more: rp[3] ? +rp[3] : null, times: rp[4] ? +rp[4] : null } }); continue; }
      if (/^yo$/.test(seg)) { items.push({ p: 1, c: 0 }); continue; }
      var m = stIt.exec(seg);
      if (!m) return null;
      var each = m[2] ? (m[2] === undefined ? 1 : 1) : 1;
      var c1 = m[3] === '2tog' ? 2 : (m[3] === '3tog' ? 3 : 1);
      var lead = m[1] ? +m[1] : 1;
      if (m[7] || /^(?:each|every)$/.test(m[4] || '')) {
        // a fill: "in each st across" / "to last 2 sts"
        var last = m[7] ? (/last/.test(m[7]) ? (m[8] ? +m[8] : 1) : 0) : 0;
        items.push({ fill: true, last: last, c: c1 });
        continue;
      }
      var n = m[5] ? +m[5] : (m[6] ? +m[6] : 1);
      items.push({ p: lead * n, c: lead * n * c1, each: each });
    }
    if (prev === null) return null;
    var P = 0, C = 0, markAt = -1;
    function run(list) {
      for (var k = 0; k < list.length; k++) {
        var it = list[k];
        if (it.mark) continue;
        if (it.fill) {
          var w = prev - C - it.last;
          if (w < 0 || w % it.c) return false;
          P += w / it.c; C += w;
          continue;
        }
        if (it.rep) return false;
        P += it.p; C += it.c;
      }
      return true;
    }
    for (var q = 0; q < items.length; q++) {
      var it = items[q];
      if (it.mark) { markAt = q; continue; }
      if (it.rep) {
        if (markAt < 0) return null;
        var block = items.slice(markAt + 1, q);
        var bp = 0, bc = 0, ok = true;
        block.forEach(function (b) { if (b.fill || b.rep || b.mark) ok = false; bp += b.p || 0; bc += b.c || 0; });
        if (!ok || bc <= 0) return null;
        var more = 0;
        if (it.rep.more !== null) more = it.rep.more;
        else if (it.rep.times !== null) more = it.rep.times - 1;
        else if (it.rep.to !== null) {
          var span = prev - C - it.rep.to;
          if (span < 0 || span % bc) return null;
          more = span / bc;
        } else return null;
        P += bp * more; C += bc * more;
        continue;
      }
      if (!run([it])) return null;
    }
    if (C !== prev) return null;
    return P;
  }

  function tunReflow(raws) {
    var out = [];
    function lastIdx() { for (var k = out.length - 1; k >= 0; k--) if (String(out[k]).trim()) return k; return -1; }
    for (var i = 0; i < raws.length; i++) {
      var line = raws[i], t = String(line).trim();
      // "Row 2:" over "FwP: ..." - one row
      if (BARE_ROW_RE.test(t) && i + 1 < raws.length && FWD_HEAD_RE.test(String(raws[i + 1]).trim())) {
        out.push(t.replace(/[:.]?\s*$/, ':') + ' ' + String(raws[i + 1]).trim());
        i++;
        continue;
      }
      // a return pass on a line of its own stays a line of its own (a note)
      if (RET_HEAD_RE.test(t) && !/^\s*(?:rows?|r)\s*\d/i.test(t.replace(RET_HEAD_RE, 'X'))) {
        var rh = RET_HEAD_RE.exec(t);
        if (rh[1]) {
          // "Row 2 (RetP): ..." - the return of the row above, never row 2 again
          out.push('RetP: ' + t.slice(rh[0].length));
          continue;
        }
        out.push(line);
        continue;
      }
      // "Row 2: FwP: tks across. RetP: Standard return." - the return pass on
      // the line after the forward pass
      if (ROWISH_RE.test(t)) {
        var rt = RET_TAIL_RE.exec(t);
        if (rt && rt.index > 0 && /[a-z0-9)]/i.test(t.slice(0, rt.index))) {
          out.push(t.slice(0, rt.index).replace(/\s+$/, ''));
          out.push(rt[1].replace(/^\(?\s*(?:retp|rtn|ret|return\s+pass)\b\s*\)?\s*[:.-]\s*/i, 'RetP: ').trim());
          continue;
        }
      }
      out.push(line);
    }
    return out;
  }

  var TUNISIAN = {
    id: 'tunisian',
    version: '1',
    vocab: [
      ['t' + TUN_SIMPLE + '3tog', 1, 3],
      ['t(?:ss|ks|ps|fs|dc)2tog', 1, 2],
      ['thdc', 1, 1],
      ['tdc', 1, 1],
      ['t' + TUN_SIMPLE, 1, 1],
      ['tsl(?:\\s*st)?', 1, 1],
      ['(?:pull|pick|draw)\\s+up\\s+(?:a\\s+)?(?:loop|lp)', 1, 1]
    ].concat(CROCHET.vocab),
    stitchH: [
      [/^tss/, 'tss', 0.9, 0.9], [/^tks/, 'tks', 0.9, 0.9], [/^tps/, 'tps', 0.9, 0.9],
      [/^tfs/, 'tfs', 0.9, 0.9], [/^tes/, 'tes', 0.9, 0.9], [/^ttw/, 'ttw', 0.9, 0.9],
      [/^t(?:ds|xs|rs|ls|hs)/, 'tss', 0.9, 0.9], [/^thdc/, 'thdc', 1.3, 1.3], [/^tdc/, 'tdc', 1.8, 1.8],
      [/^tsl/, 'tsl', 0.9, 0.9], [/^(?:pullup|pickup|drawup)/, 'tss', 0.9, 0.9]
    ].concat(CROCHET.stitchH),
    glossary: [
      ['tss', 'Tunisian simple stitch', 'tss'], ['tks', 'Tunisian knit stitch', 'tks'],
      ['tps', 'Tunisian purl stitch', 'tps'], ['tfs', 'Tunisian full stitch', 'tfs'],
      ['tes', 'Tunisian extended stitch', 'tes'], ['tdc', 'Tunisian double crochet', 'tdc'],
      ['FwP', 'forward pass: loops picked up onto the hook', 'fwp|forward\\s+pass'],
      ['RetP', 'return pass: loops worked off the hook (one row with its forward pass)', 'retp|return\\s+pass'],
      ['vb', 'vertical bar', 'vb|vertical\\s+bars?']
    ].concat(CROCHET.glossary),

    reflow: function (raws) { return tunReflow(raws); },

    // "FwP: tss across." / "Forward pass: ..." under no row label is the next
    // row; "Bind off: ..." / "Bind-off row: ..." is a row
    detectNextRow: function (line, base) {
      var b = base(line);
      if (b) return b;
      var t = String(line == null ? '' : line);
      var m = FWD_HEAD_RE.exec(t);
      if (m && m[0].length && /\S/.test(t.slice(m[0].length))) return { rest: t.slice(m[0].length), span: 1 };
      m = /^\s*(?:bind[-\s]?off(?:\s+row)?|bo\s+row|final\s+row)\s*(?:\((?:fwp|fwd|forward\s+pass)\))?\s*[:.-]\s*/i.exec(t);
      if (m && /\S/.test(t.slice(m[0].length))) return { rest: t.slice(m[0].length), span: 1 };
      return null;
    },

    // "Foundation Row (FwP): Pull up a loop in 2nd ch from hook and in each ch across."
    detectSetup: function (line, base) {
      var t = String(line == null ? '' : line);
      var m = /^\s*foundation(?:\s+(?:row|pass))?\s*(?:\(\s*(?:fwp|fwd|forward\s+pass)\s*\))?\s*[:.-]\s*/i.exec(t);
      if (m) return { rest: t.slice(m[0].length) };
      return base(line);
    },

    // "...—20 loops on hook." / "(20 loops)": the loops on the hook are the count
    findExplicit: function (line, base) {
      var t = tunForward(line);
      var r = base(t);
      if (r) return r;
      var re = /(?:[-–—=(]\s*|\b(?:you\s+(?:will\s+)?have|there\s+(?:are|will\s+be)|(?:for\s+)?a\s+total\s+of)\s+)(\d+)(\s*\(\s*\d+(?:\s*[,-]\s*\d+)*\s*\))?\s*(?:loops?|lps?)\b(?:\s+on\s+(?:the\s+)?hook)?/ig;
      var m, last = null;
      while ((m = re.exec(t)) !== null) last = m;
      if (!last) return null;
      var sizes = [parseInt(last[1], 10)];
      if (last[2]) last[2].replace(/[()]/g, '').split(/\s*[,-]\s*/).forEach(function (x) { if (x.trim()) sizes.push(parseInt(x, 10)); });
      var at = t.indexOf(last[1], last.index);
      return { sizes: sizes, start: at, end: t.length };
    },

    // the forward pass is the row's stitches; the loop on the hook is the first
    evaluate: function (instruction, prevCount, base) {
      var f = tunForward(instruction);
      var v = base(f, prevCount);
      if (v === null || v === undefined) v = tunEval(f, prevCount);
      if (v !== null && v !== undefined && /\b(?:2nd|second)\s+(?:ch|chain)\s+from\s+(?:the\s+)?hook\b/i.test(f) &&
          /\b(?:pull|pick|draw)\s+up\b|\b(?:loops?|lps?)\b/i.test(f)) v += 1;
      return v;
    },

    afterLine: function (L) {
      if (L.kind === 'note' && RET_HEAD_RE.test(String(L.text)) && /^\s*(?:retp|rtn|ret|rp|return)\b|^\s*\(\s*(?:retp|rtn|ret)/i.test(String(L.text))) L.returnPass = true;
    }
  };

  var CRO = createParser(CROCHET);
  var TUN = createParser(TUNISIAN);

  function tunLines(x) { return !!(x && x.meta && x.meta.tunisian); }
  function pickApi(x) {
    if (Array.isArray(x)) return tunLines(x) ? TUN : CRO;
    if (typeof x === 'string') return isTunisian(x) ? TUN : CRO;
    if (x && typeof x === 'object' && typeof x.text === 'string') return isTunisian(x.text) ? TUN : CRO;
    return CRO;
  }

  var Patterns = {};
  Object.keys(CRO).forEach(function (k) { Patterns[k] = CRO[k]; });
  // text in: read it as Tunisian when it is
  Patterns.parse = function (text, opts) {
    if (!isTunisian(text)) return CRO.parse(text, opts);
    var L = TUN.parse(text, opts);
    if (L && L.meta) L.meta.tunisian = true;
    return L;
  };
  Patterns.splitSections = function (text) {
    if (!isTunisian(text)) return CRO.splitSections(text);
    var out = TUN.splitSections(text);
    out.forEach(function (s) { s.tunisian = true; });
    return out;
  };
  // (each wrapper keeps the arity of the function it stands for: the store and
  // Knits' parity test read `.length`)
  function arity(n, fn) {
    switch (n) {
      case 0: return function () { return fn.apply(null, arguments); };
      case 1: return function (a) { return fn.apply(null, arguments); };
      case 2: return function (a, b) { return fn.apply(null, arguments); };
      case 3: return function (a, b, c) { return fn.apply(null, arguments); };
      default: return function (a, b, c, d) { return fn.apply(null, arguments); };
    }
  }
  ['placement', 'detectSizes', 'sizeMarks', 'gauge', 'colors', 'glossary', 'stuffingHint'].forEach(function (k) {
    if (typeof CRO[k] !== 'function') return;
    Patterns[k] = arity(CRO[k].length, function (text) { return (isTunisian(text) ? TUN : CRO)[k].apply(null, arguments); });
  });
  Patterns.dialectHints = function (text) {
    var r = CRO.dialectHints(text);
    if (isTunisian(text)) { r.craft = 'tunisian'; r.tunisian = true; }
    return r;
  };
  // lines in: whichever reader made them
  ['targetFor', 'lineFor', 'summary', 'countReport', 'expand', 'startHint', 'workMode'].forEach(function (k) {
    if (typeof CRO[k] !== 'function') return;
    Patterns[k] = arity(CRO[k].length, function (x) { return pickApi(x)[k].apply(null, arguments); });
  });
  // "Sk first vertical bar, ...": the loop already on the hook is the row's
  // first stitch - the 3D sheet gets a record for it (an edge tss)
  Patterns.expand = function (lines, rowNumber, prevCount, state) {
    var api = pickApi(lines);
    var r = api.expand(lines, rowNumber, prevCount, state);
    if (api !== TUN || !r || !r.stitches) return r;
    var l = TUN.lineFor(lines, rowNumber);
    if (l && /\b(?:sk(?:ip)?|miss)\s+(?:the\s+)?(?:first|1st)\s+(?:vertical\s+)?(?:bar|vb|st(?:itch)?)\b/i.test(String(l.text)) &&
        (typeof prevCount !== 'number' || r.stitches.length < prevCount + 1)) {
      r.stitches.unshift({ t: 'tss', c: r.stitches.length ? r.stitches[0].c : null, h: 0.9, w: 1, edge: true });
      if (typeof r.width === 'number') r.width += 1;
    }
    return r;
  };
  // one instruction: any Tunisian stitch in it
  Patterns.evaluate = function (instruction, prevCount) {
    var s = String(instruction == null ? '' : instruction);
    return (new RegExp(TUN_ST_G.source, "i").test(s) || new RegExp(TUN_PASS_G.source, "i").test(s) ? TUN : CRO).evaluate(instruction, prevCount);
  };
  Patterns.isTunisian = isTunisian;
  Patterns.tunisian = TUN;
  Patterns.version = CRO.version + '+tunisian-' + TUNISIAN.version;

  window.Patterns = Patterns;
  // wave H: other crafts build their own reader over the same engine
  window.Patterns.createParser = createParser;
  window.Patterns.profile = CROCHET;

})();
