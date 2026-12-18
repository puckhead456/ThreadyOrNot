/* ==========================================================================
   Thready or Not — Live 3D diagram renderer
   --------------------------------------------------------------------------
   Renders a crochet piece in real time as a slowly rotating 3D solid.
   Raw WebGL 1 (no dependency): one vertex + one fragment shader, a wrapped
   warm key light, a cool bounce fill, a two-lobe yarn sheen, a Fresnel rim,
   a darkened wrong side and per-vertex colours with baked crevice AO plus
   per-stitch colour/amplitude noise. Canvas 2D silhouette fallback when WebGL
   is unavailable.

   Public API (see SPEC.md "Live 3D diagram" § 2 Renderer):
     Diagram.mount(canvas, { palette, reducedMotion, interactive }) -> handle
     handle.setModel(model, { animate: 'stitch'|'round'|'none' })
     handle.setPalette(palette)
     handle.setInteractive(bool)
     handle.setReducedMotion(bool)
     handle.resize()
     handle.resetView()
     handle.dragStart() / handle.dragMove(dx, dy) / handle.dragEnd()
         Host-driven rotation, in CSS pixels, for a canvas that cannot take
         its own pointer events (the one under the stitch button is
         `pointer-events: none`). Same code path as the viewer's own pointer
         handlers, so both agree on direction and inertia.
     handle.setFollow(bool) / handle.getFollow()          // wave F
         Follow mode (mount option `follow`, default off here; the app turns
         it on): every change of the stitch being worked turns the piece so
         that stitch faces the viewer — yaw = 2π·done/count − π/2 on the turn
         nearest the current yaw, eased over ~150 ms, snapped under reduced
         motion — and the clock-driven auto-rotate is off while the piece is
         being worked. A swipe leaves an offset that the next tap blends back
         from; a finished piece turns slowly as a trophy (the old rate, no
         glow, no wedge); a working round Store marks `countless` does not
         turn (`follow.key` 'no-count'); rows mode slides a sheet wider than
         the frame so the working stitch stays in view. Camera only: nothing
         is rebuilt. Pure maths on `Diagram.follow`; `getStats().follow`
         reports it.
     Knitting (wave H, 1.6.0): a Model with `craft: 'knitting'` (or knitting
         records) is prepared by `prepKnitRound` — knit V's, purl bumps, the
         face of a WS row, rib, eyelets, leaning decreases, cables twisted
         over five rows, cast-on / bind-off edges, a heel flap's held
         stitches — and the finished mesh is moved through DiagramGeo's
         `warp` (a heel's bend, a short-row field, a shawl's chevron, a
         yoke's sleeve tops). Crochet takes none of these paths.
         1.7.0 (knit-3d-2): every crossing has its own two groups (a T3F's
         two knits over a purl, Cr7B's 3 over 3 past a purl, C4F's 2 and 2),
         a twist window that tiles the rows between crossings in the same
         columns (DiagramGeo.knitCables), and its columns drawn at cable
         gauge (0.85 a stitch) between the crossings.
     handle.setSafeInsets({ top, right, bottom, left })   // CSS px
         Margins the piece must stay out of. The stitch button's number and
         pills own the middle of the canvas, and a round-worked solid is also a
         column down the middle, so the piece used to hide behind the caption
         (05 #1 / 02 #16). The fit box shrinks to what is left and the
         projection is shifted so the piece is centred in the free area.
     handle.isLive()     -> is there a working GL context on this canvas
     handle.getStats()   -> { fps, frameMs, submitMs, buildMs, triangles,
                              drawCalls, ghostAlpha, status, contexts,
                              yaw, pitch, zoom, ... }
         frameMs is the real rAF-to-rAF gap while animating; submitMs is the
         old `frameMs` — JS submit time only, which never waits on the GPU.
     handle.destroy({ release: true })
         `release` hands the GL context back to the browser. Pass it only when
         the <canvas> is being thrown away: a canvas whose context was lost can
         never be given another one. A page gets a handful of contexts, so the
         host closes the button's while the full-screen viewer is open.

   mount options: { palette: { ghost, ink, glow, alert, bg }, reducedMotion,
                    interactive, safeInsets, onStatus, fitPurpose, finished,
                    follow }
     onStatus({ webgl, status, message }) fires once per transition
     ('ok' | 'unavailable' | 'lost' | 'blank' | 'restored') so the host can put
     a one-line fallback message up instead of showing an empty rectangle.
     GHOST ALPHA IS THE RENDERER'S: pass an OPAQUE ghost colour. Any alpha on
     it is dropped, because the renderer multiplies by GHOST_ALPHA /
     PENDING_ALPHA and the two multiplications composed to 0.070 (02 #1).

   Rotation direction: the model follows the finger like a physical ball.
   Drag right -> the surface nearest the camera travels right (yaw += dx);
   drag down -> the near surface travels down, so more of the top comes into
   view (pitch += dy). Verified on screen, not on paper.

   No modules, no build step. Attaches window.Diagram.

   Deliberate departures from SPEC.md:
   - rows mode turns a full circle like rounds mode, but with non-uniform
     angular speed: 6 deg/s while the sheet faces the camera (or its back),
     60 deg/s through the edge-on zone, eased between. The fabric is extruded
     so it has a real edge and never vanishes at 90 deg.
   - the solid part's minimum share of the frame ramps with progress (0 below
     15% of the planned height, 45% from 40% up) instead of being a flat 45%,
     and ghost rounds pushed past the canvas edge fade out. Nothing is ever
     drawn clipped.
   - crevice AO darkens slice edges by 17%, not 12%; 12% did not read at
     button size.
   - ghost rounds are drawn as bare rings (one line per stitch along the
     bottom of the band), not as a full grid: the grid read as a cage at
     button size. The current round's unworked slices keep the full grid and
     a much higher alpha, so "what I am working now" is the brightest wire.
   - a soft elliptical contact shadow sits under the piece so it is not
     floating in the middle of the button. It fades out as the camera comes
     level with the piece, and never reaches past the fitted radius.
   - the surface is tone-mapped (a Reinhard variant, white point 0.8) before a
     real sRGB encode, so a cream keeps its hue instead of clipping to white
     and a near-black keeps its detail (02 #3).
   - STITCH RELIEF IS GEOMETRY again (wave E, HANDOFF "stitch texture is
     bumps, not V's", 07 D9). Each stitch is a height field over its own
     (u, s) cell — u across the stitch, s from its BASE (the round it is
     worked into) to its TOP loops — built from what the record says: the two
     lobes of the V, a post below it for hdc/dc/tr with one yarn-over wrap per
     extra turn, the braid of top loops, a raised column for a front-post
     stitch and a sunk one for a back-post, a ridge left by the unworked loop
     of a BLO round, a welt for a puff / bobble / popcorn, and an OPEN HOLE
     under the chain of a chain space in a tall round. Every term is zero on
     all four edges of the cell, so stitches of any kind, count and phase
     still meet watertight. Four levels of detail (`LOD_TIERS`), picked from
     the projected stitch size and a per-purpose vertex budget, with
     hysteresis: 8x7+ vertices per stitch in the viewer, down to the old 2x2
     bump when a stitch is a few pixels. The fragment-shader V survives only
     on the lowest tier, where the geometry cannot carry one.
   - rounds are separated by a crease and a colour-change round cuts it
     deeper, in the FRAGMENT shader off the band-local uv (02 #3), fading out
     below ~2 device px per stitch so the button never speckles.
   - the working round wears a highlight ring in `palette.glow` (05 #3), and
     stitches past the pattern's own count for that round render in
     `palette.alert` rather than confidently closing the ring (05 #6).
   ========================================================================== */

(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- tuning */

  var SW = 1.0;            // stitch width, world units
  /* Stitch HEIGHTS, ring radii, shape classes, caps and the fit clamps all
     live in js/diagram-geo.js now (window.DiagramGeo). The old SH = 1.5 was
     wrong by 57% (01 §1.2) and the asin(R/Rmax) slope heuristic that went
     with it is gone; see `geoLayout` below. */
  var BUMP = 0.20;         // outward bump at stitch centre, fraction of SW
  /* ...but never more than this fraction of the RING'S OWN radius (06 #6).
     BUMP alone is absolute, so the same 0.20 that reads as a stitch on a
     48-round (r 7.64, a 2.6% wave) was a 21% radial wave on a 6-stitch ring
     (r 0.95) and 31% on a 4-stitch one: the panda Tail came out as a stack of
     lampshades, the Ear as an 18-point cog, the turtle Feet as a star-lidded
     cake tin and the snowman Nose as a four-lobed paper bag. The per-stitch
     amplitude is now min(BUMP*SW, BUMP_R*R), so the wave can never exceed
     BUMP_R of the round it belongs to; the two meet at r = 3.33 (≈21 stitches),
     above which nothing changes and large rounds keep every bit of texture. */
  var BUMP_R = 0.06;
  var BUMP_R_RELIEF = 0.10;   // the same ceiling for the relief tiers (see bumpAmpOf)
  var RELIEF_FLOOR = 0.12;    // ...which never goes below this (SW units)
  var GROOVE = 0.03;       // inter-round crease, inward only (02 #2)
  var DIP = 0.17;          // vertical scallop ("v" shape) as a fraction of row height
  /* The scallop is a fraction of the STITCH height, which on a round the
     geometry compressed (a ruffle rises 0.12*h, a gathered close less) put the
     band's mid-row BELOW its own bottom ring — and wider than it, because the
     bump peaks on the same row. That is the "flared base overhanging the band
     below" of 06 #6: every round boundary grew a lip and the piece read as a
     stack of shells. Cap the scallop at this fraction of the band's own
     height so it can never reach past the shared ring. */
  var DIP_SPAN = 0.45;
  var R_MIN = 0.42;        // smallest ring radius
  var MAX_SLICES = 160;    // per-ring slice cap (subsample beyond)
  var _sliceCap = MAX_SLICES;  // wave K: lowered while a whole garment is prepared (normalizePieces)
  var SEGS = 4;            // angular segments per stitch
  var ROWS = 2;            // vertical segments per band (3 vertex rows)
  var COLS = SEGS + 1;     // 5 vertex columns
  var VROWS = ROWS + 1;    // 3 vertex rows
  var VPS = COLS * VROWS;  // 15 vertices per slice
  var TPS = SEGS * ROWS * 2;       // 16 triangles per slice
  var TIDX = TPS * 3;              // 48 indices per slice
  var LPS = SEGS * 2 + 2;          // 10 wire lines per slice
  var LIDX = LPS * 2;              // 20 indices per slice
  var GPS = SEGS;                  // ghost ring: just the band's bottom edge
  var GIDX = GPS * 2;              // 8 indices per slice
  // extruded (rows) slice: front grid + back grid + 2 side walls + 2 end walls
  var TPS_THICK = TPS * 2 + ROWS * 2 * 2 + SEGS * 2 * 2;   // 56 triangles
  var TIDX_THICK = TPS_THICK * 3;                          // 168 indices
  var THICK = 0.55;                // fabric thickness, fraction of SW
  var BACK_BUMP = 0.45;            // how much of the face texture the back keeps
  var FLOATS = 15;         // anchor3 + offset3 + normal3 + colour3 + slice1 + uv2

  /* ---- stitch relief (wave E) ----
     Levels of detail. `rows` is indexed by the band's height class: 0 for an
     sc-tall round (h < 1.6), 1 for dc (< 2.4), 2 for anything taller, so a
     treble has room for its post and its two wraps. `px` is the projected
     stitch width (device px) at which the tier is entered; `LOD_HYST` keeps a
     slow zoom or the 200 ms fit ease from rebuilding back and forth. */
  var LOD_TIERS = [
    { name: 'low', segs: 2, rows: [2, 2, 2], px: 0 },
    { name: 'mid', segs: 4, rows: [3, 4, 5], px: 3.5 },
    { name: 'high', segs: 6, rows: [5, 7, 8], px: 9 },
    { name: 'full', segs: 8, rows: [7, 10, 12], px: 16 }
  ];
  var LOD_HYST = 0.15;
  /* Vertex budget per purpose. The button is on screen for hours and spins at
     60 fps, the gallery has a dozen canvases, the viewer is one piece looked
     at on purpose. A piece that would blow the budget drops a tier. */
  var LOD_BUDGET = { viewer: 160000, button: 70000, gallery: 60000 };
  /* ...and the highest tier each purpose may use at all: the full 8-column V
     is for the viewer, where a stitch is 20-40 device px; the button and the
     gallery cards keep the 6-column one (the V, the post and the bar still
     read, at about 60% of the triangles). */
  var LOD_MAX = { viewer: 3, button: 2, gallery: 2 };
  var AO_CAV = 0.42;       // darkening where the relief is low (crevices, gaps)
  var HOLE_TOP = 0.77;     // a chain space is open from its base up to here
  var HOLE_MIN_H = 1.3;    // ... but only in a round at least this tall (sc units)
  var RELIEF_PEAK = { st: 1.0, ch: 0.85, sl: 0.4, bbl: 1.9, puff: 1.65, fp: 1.8 };

  var AO_EDGE = 0.17;      // darkening at slice edges
  var AO_BAND = 0.07;      // darkening at band edges
  var AO_DESAT = 0.22;     // desaturation mixed in at the crevices

  /* Procedural stitch / round texture (02 #3 + a light #22). The per-round
     BULGE is gone, so AO_BAND alone had to separate rounds and it did not: a
     tube read as one smooth sausage. These are FRAGMENT-shader amounts, keyed
     off the band-local uv the builder now emits, and they fade out with the
     projected stitch size so nothing aliases at button size. */
  var TEX_GROOVE = 0.30;   // inter-round crease darkening at the band edges
  var TEX_V = 0.20;        // the stitch's V legs + top bar
  var TEX_LIFT = 0.13;     // highlight just inside the crease, so it reads as relief
  var TEX_SEAM = 0.85;     // extra crease where the yarn colour changes
  var TEX_PX_OFF = 1.8;    // device px per stitch below which the texture is gone
  var TEX_PX_ON = 6.5;     // ... and above which it is at full strength

  /* Hand-made irregularity. Dyed yarn is never one flat colour and no two
     stitches are pulled to the same tension; a few percent of seeded noise per
     stitch is the difference between "extruded plastic" and "crocheted". */
  var JIT_LIGHT = 0.075;   // +/- lightness per stitch
  var JIT_HUE = 0.045;     // +/- warm/cool per stitch
  var JIT_AMP = 0.10;      // +/- bump amplitude per stitch

  var FOV = 30 * Math.PI / 180;
  var PITCH = 20 * Math.PI / 180;
  var CAM_DIST = 34;
  var ROT_SPEED = 12 * Math.PI / 180;   // rad/s, rounds mode
  // rows mode turns a full circle too, but dwells on the face and flicks
  // through the edge-on zone so the sheet is readable almost all the time
  var ROWS_SLOW = 6 * Math.PI / 180;    // rad/s while facing the camera
  var ROWS_FAST = 60 * Math.PI / 180;   // rad/s through edge-on
  var ROWS_FACE = 50 * Math.PI / 180;   // "facing" half-window
  var ROWS_EDGE = 85 * Math.PI / 180;   // fully edge-on by here
  var ROT_PAUSE = 1500;                 // ms after setModel or after a drag
  var PITCH_RETURN = 1.7;               // s for a user pitch to ease back home
  var PITCH_LIMIT = 1.1;                // rad of user pitch either way
  var FLICK_MAX = 3.5;                  // rad/s cap on throw inertia
  var FIT_EASE = 200;                   // ms
  var STITCH_ANIM = 140;                // ms
  var ROUND_ANIM = 620;                 // ms
  var FIT_MARGIN = 0.92;                // 8% margin
  var GHOST_FLOOR = 0.45;               // most the solid part is ever guaranteed
  var FLOOR_FROM = 0.15;                // no floor at all below this much progress
  var FLOOR_TO = 0.40;                  // full floor from this much progress up

  var GHOST_ALPHA = 0.20;    // future rounds: a calm ring each
  var PENDING_ALPHA = 0.72;  // the current round's unworked slices: full grid
  var MARKER_ALPHA = 0.60;   // the working round's highlight ring (05 #3)

  /* The surplus wedge (05 #6). The reviewer found it near-invisible: three
     stitches of twenty-four, on a black band, at 375 px. It was a 0.8 mix into
     the yarn's own colour and then went through the same lighting as the rest
     of the piece, so on a dark round its lit value stayed dark. Now the slice's
     colour is REPLACED by the alert tint and a flat, fully-lit lift of the same
     colour is blended over the shading, so the wedge keeps one predictable
     brightness whichever way it faces and whatever the yarn under it. */
  var ALERT_MIX = 1.0;       // alert tint replaces the surplus slice's yarn
  var ALERT_GLOW = 0.55;     // ... plus this much flat, unlit alert over the shading

  var SHADOW_SEGS = 30;
  var SHADOW_ALPHA = 0.38;   // centre of the contact shadow
  var SHADOW_GAP = 0.50;     // drop below the piece, fraction of SW
  var SHADOW_SPREAD = 1.35;  // disc radius vs the bottom ring radius
  var SHADOW_PITCH_IN = 0.07;  // rad of camera pitch where the shadow starts
  var SHADOW_PITCH_FULL = 0.34;

  var DEFAULT_PALETTE = {
    ghost: '#ffffff',
    ink: '#ffffff',
    glow: '#fff4c4',
    alert: '#d9603f',
    bg: null
  };
  var DEFAULT_YARN = '#f1e3c8';

  /* ------------------------------------------------------------- utilities */

  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function r3(v) { return typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) / 1000 : v; }
  // the nearest power of two (4…1024): wave K mipmaps its bake textures, and WebGL1 needs them square-ish powers of two
  function pow2(v) { return Math.min(1024, Math.max(4, Math.pow(2, Math.round(Math.log(Math.max(v, 1)) / Math.LN2)))); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { var u = 1 - t; return 1 - u * u * u; }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  }

  var now = (global.performance && global.performance.now)
    ? function () { return global.performance.now(); }
    : function () { return Date.now(); };

  /* Colour parsing -> { r, g, b, a } in sRGB 0..1 */
  var COLOR_CACHE = {};
  function parseColor(str, fallback) {
    if (str == null) return fallback;
    if (typeof str !== 'string') return fallback;
    var key = str;
    var hit = COLOR_CACHE[key];
    if (hit) return hit;
    var s = str.trim();
    var out = null;
    var m;
    if (s.charAt(0) === '#') {
      var h = s.slice(1);
      if (h.length === 3 || h.length === 4) {
        out = {
          r: parseInt(h.charAt(0) + h.charAt(0), 16) / 255,
          g: parseInt(h.charAt(1) + h.charAt(1), 16) / 255,
          b: parseInt(h.charAt(2) + h.charAt(2), 16) / 255,
          a: h.length === 4 ? parseInt(h.charAt(3) + h.charAt(3), 16) / 255 : 1
        };
      } else if (h.length === 6 || h.length === 8) {
        out = {
          r: parseInt(h.slice(0, 2), 16) / 255,
          g: parseInt(h.slice(2, 4), 16) / 255,
          b: parseInt(h.slice(4, 6), 16) / 255,
          a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
        };
      }
    } else if ((m = /^rgba?\(([^)]+)\)$/i.exec(s))) {
      var parts = m[1].split(/[,\s/]+/).filter(function (x) { return x.length; });
      if (parts.length >= 3) {
        out = {
          r: clamp(parseFloat(parts[0]) / 255, 0, 1),
          g: clamp(parseFloat(parts[1]) / 255, 0, 1),
          b: clamp(parseFloat(parts[2]) / 255, 0, 1),
          a: parts.length > 3 ? clamp(parseFloat(parts[3]), 0, 1) : 1
        };
      }
    }
    if (!out || isNaN(out.r) || isNaN(out.g) || isNaN(out.b)) return fallback;
    COLOR_CACHE[key] = out;
    return out;
  }

  function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  var LIN_CACHE = {};
  function linearOf(str, fallbackHex) {
    var key = str || fallbackHex;
    var hit = LIN_CACHE[key];
    if (hit) return hit;
    var c = parseColor(str, parseColor(fallbackHex, { r: 1, g: 1, b: 1, a: 1 }));
    var lin = [srgbToLinear(c.r), srgbToLinear(c.g), srgbToLinear(c.b), c.a];
    LIN_CACHE[key] = lin;
    return lin;
  }

  /* ------------------------------------------------------------- mat4 math */

  function mat4() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function perspective(out, fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    var nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  /* --------------------------------------------------------------- shaders */

  var VERT_SRC = [
    'attribute vec3 aAnchor;',
    'attribute vec3 aOffset;',
    'attribute vec3 aNormal;',
    'attribute vec3 aColor;',
    'attribute float aSlice;',
    'attribute vec2 aUV;',
    'uniform mat4 uProj;',
    'uniform mat4 uView;',
    'uniform mat3 uNormalMat;',
    'uniform float uAnimSlice;',
    'uniform float uAnimScale;',
    'varying vec3 vNormal;',
    'varying vec3 vColor;',
    'varying vec3 vView;',
    'varying vec2 vUV;',
    'varying float vSlice;',
    'void main() {',
    '  float s = abs(aSlice - uAnimSlice) < 0.5 ? uAnimScale : 1.0;',
    '  vec3 p = aAnchor + aOffset * s;',
    '  vec4 vp = uView * vec4(p, 1.0);',
    '  vView = vp.xyz;',
    '  vNormal = uNormalMat * aNormal;',
    '  vColor = aColor;',
    '  vUV = aUV;',
    '  vSlice = aSlice;',
    '  gl_Position = uProj * vp;',
    '  gl_PointSize = 2.0;',
    '}'
  ].join('\n');

  function glsl(v) {
    var s = String(v);
    return s.indexOf('.') < 0 && s.indexOf('e') < 0 ? s + '.0' : s;
  }

  var FRAG_SRC = [
    'precision mediump float;',
    'varying vec3 vNormal;',
    'varying vec3 vColor;',
    'varying vec3 vView;',
    'varying vec2 vUV;',
    'uniform float uWire;',
    'uniform float uAlpha;',
    'uniform float uGlow;',
    'uniform float uShadow;',
    'uniform vec3 uFlat;',
    'uniform vec3 uGlowColor;',
    'uniform vec3 uRimColor;',
    /* Surplus stitches (05 #6 / 05-ux #12): the slices past the pattern's own
       count for this round are drawn in the alert tint instead of confidently
       closing the ring. uTintMix is 0 for every other draw. */
    'uniform vec3 uTint;',
    'uniform float uTintMix;',
    /* 0 when a stitch is too small on screen to texture (button size), 1 when
       it is big enough to read. Computed once per frame from the fit. */
    'uniform float uTex;',
    /* 1 on a round whose yarn colour differs from the round above it: the
       crease at its top edge is cut deeper so the change reads at button
       size instead of washing out (02 #7). */
    'uniform float uSeam;',
    /* The painted V is the fallback for the lowest LOD tier only: from 'mid'
       up the V, the post and the bar are real geometry and painting a second
       V over them made two V's that disagreed. */
    'uniform float uTexV;',
    /* Ply: a faint twist of fibre running along the legs of the V, only when
       a stitch is big enough on screen (>= ~14 device px) to carry it. */
    'uniform float uPly;',
    /* Wave K (K2): a flat piece of a whole garment drawn coarse, its relief
       baked face-on into an albedo + normal texture. uBakeU = (s at the row's
       start, signed row width, sheet radius Rc, slices); uBakeV = the row's
       y bottom / top; uBakeR = the texture's x0, x span, y0, y span (sheet
       units); uBakeB = the piece's own "up" in view space. */
    'varying float vSlice;',
    'uniform float uBaked;',
    'uniform sampler2D uAtlasA;',
    'uniform sampler2D uAtlasN;',
    'uniform vec4 uBakeU;',
    'uniform vec2 uBakeV;',
    'uniform vec4 uBakeR;',
    'uniform vec3 uBakeB;',
    'void main() {',
    // contact shadow: vColor.r carries the falloff weight, ink is plain black
    '  if (uShadow > 0.5) {',
    '    gl_FragColor = vec4(0.0, 0.0, 0.0, vColor.r * uAlpha);',
    '    return;',
    '  }',
    '  vec3 c;',
    '  if (uWire > 0.5) {',
    '    c = uFlat;',
    '  } else {',
    '    vec3 alb = vColor;',
    '    vec3 N = normalize(vNormal);',
    '    if (uBaked > 0.5) {',
    '      float sp = uBakeU.x + uBakeU.y * (vSlice + vUV.x) / uBakeU.w;',
    '      float sx = uBakeU.z * sin(sp / uBakeU.z);',
    '      float sy = mix(uBakeV.x, uBakeV.y, vUV.y);',
    '      vec2 at = vec2((sx - uBakeR.x) / uBakeR.y, (sy - uBakeR.z) / uBakeR.w);',
    '      vec3 ta = texture2D(uAtlasA, at).rgb;',
    '      alb = ta * ta;',                       // stored as sqrt(linear)
    '      vec3 tn = texture2D(uAtlasN, at).rgb * 2.0 - 1.0;',
    '      vec3 B = normalize(uBakeB - N * dot(uBakeB, N));',
    '      vec3 T = cross(B, N);',
    '      N = normalize(T * tn.x + B * tn.y + N * max(tn.z, 0.05));',
    '    }',
    '    vec3 base = mix(alb, uTint, uTintMix);',
    '    vec3 V = normalize(-vView);',
    '    float facing = dot(N, V);',
    // 1.0 where we are looking at the wrong side of the fabric: the inside of
    // an open tube. Real crochet is dark in there and it reads as depth.
    // A hard step here speckles the silhouette, where interpolated normals
    // cross zero; ramp it instead so only a properly turned-away surface goes
    // dark.
    '    float inside = 1.0 - smoothstep(-0.28, -0.02, facing);',
    '    N = facing < 0.0 ? -N : N;',
    '    vec3 K = normalize(vec3(-0.52, 0.74, 0.62));',  // key: upper-left, front
    '    vec3 F = normalize(vec3(0.30, -0.86, 0.22));',  // fill: from below
    '    float nk = dot(N, K);',
    '    float wrap = max((nk + 0.38) / 1.38, 0.0);',    // soft wrapped lambert
    '    float fill = max(dot(N, F), 0.0);',
    '    float nv = max(dot(N, V), 0.0);',
    '    float rim = pow(1.0 - nv, 3.0);',
    '    vec3 H = normalize(K + V);',
    '    float nh = max(dot(N, H), 0.0);',
    // Wool scatters, so the sheen is broad and carries the yarn colour; the
    // tight lobe is only a hint, otherwise the piece turns to plastic. With
    // real relief every lobe of every V now catches the key on its own, so
    // both lobes came down again (the fixture photos are matte yarn: a soft
    // glow on the tops of the loops, never a white glint).
    '    float sheen = pow(nh, 6.0) * 0.10 + pow(nh, 36.0) * 0.008;',
    '    vec3 specTint = mix(vec3(1.0), base * 1.6, 0.65);',
    /* Fabric texture, in the fragment shader so it costs no geometry and
       filters itself out when a stitch is smaller than a couple of pixels.
       vUV.y = s: 0 at the stitch's BASE (the round it is worked into), 1 at
       its top loops, in rounds and rows mode alike; vUV.x runs across one
       stitch. The crease at both band edges stays at every tier; the painted
       V only where the geometry has none (uTexV). */
    '    float u = vUV.x, vv = vUV.y;',
    '    float crease = smoothstep(0.30, 0.0, vv) + smoothstep(0.70, 1.0, vv);',
    '    crease += smoothstep(0.42, 0.0, vv) * uSeam * ' + glsl(TEX_SEAM) + ';',
    '    float legs = abs(abs(u - 0.5) * 2.0 - vv);',
    '    float bar = smoothstep(0.17, 0.0, abs(vv - 0.86));',
    '    float vtex = (smoothstep(0.26, 0.0, legs) * 0.62 + bar * 0.38) * uTexV;',
    '    float ridge = smoothstep(0.30, 0.52, vv) * (1.0 - smoothstep(0.52, 0.74, vv)) * uTexV;',
    '    float ply = sin(6.2831853 * (abs(u - 0.5) * 7.0 - vv * 3.0));',
    '    float shade = 1.0 - uTex * (' + glsl(TEX_GROOVE) + ' * (0.45 + 0.55 * uTexV) * min(crease, 1.4) +' +
    ' ' + glsl(TEX_V) + ' * vtex);',
    '    shade += uTex * ' + glsl(TEX_LIFT) + ' * ridge;',
    '    shade *= 1.0 + uPly * 0.045 * ply;',
    '    c = base * vec3(1.06, 0.99, 0.88) * (0.22 + 0.86 * wrap) * shade;',   // warm key
    '    c += base * vec3(0.44, 0.54, 0.76) * 0.30 * fill * shade;',           // cool bounce
    '    c += specTint * sheen * wrap * shade;',
    // a broad Fresnel in the yarn's OWN colour: the halo of stray fibres that
    // says "wool" rather than "plastic egg" (02 #18a). The white rim drops to
    // compensate, so a light yarn no longer reads as a shiny bead.
    '    c += base * pow(1.0 - nv, 1.6) * 0.20 * (1.0 - 0.6 * inside);',
    '    c += uRimColor * rim * 0.18 * (1.0 - 0.75 * inside);',
    '    c *= mix(1.0, 0.42, inside);',
    '    c = mix(c, uGlowColor, uGlow);',
    '  }',
    '  c = max(c, vec3(0.0));',
    /* Tone map BEFORE the encode (02 #3). Without it the default cream's key
       term alone reached 1.03 linear and clipped to a hue-less white, while a
       dark red crushed to black over half the piece. A Reinhard variant with a
       0.8 white point leaves mid-tones essentially where they were and rolls
       the top off, so light yarns keep their hue and dark ones keep detail. */
    '  c = c * (1.0 + c / 0.64) / (1.0 + c);',
    /* the real sRGB curve, not pow(1/2.2): the CPU-side decode uses the exact
       piecewise formula, so with the approximation a mid grey did not
       round-trip through the renderer. */
    '  vec3 hi = 1.055 * pow(c, vec3(0.41666667)) - 0.055;',
    '  c = mix(hi, c * 12.92, step(c, vec3(0.0031308)));',
    /* mediump (fp16) linear lighting + a gamma stretch of the darks bands
       badly on the three dark themes; one ordered-ish dither kills it. */
    '  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;',
    '  c = clamp(c, 0.0, 1.0);',
    '  gl_FragColor = vec4(c * uAlpha, uAlpha);', // premultiplied
    '}'
  ].join('\n');

  /* ------------------------------------------------------ model normalising */

  function hashStr(h, s) {
    if (!s) return (h * 16777619) >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function hashNum(h, n) {
    h ^= (n * 1000 | 0);
    return (h * 16777619) >>> 0;
  }

  var imul = Math.imul || function (a, b) {
    return ((a >>> 16) * b << 16) + (a & 0xffff) * b | 0;
  };

  /* Deterministic per-stitch noise in [-1, 1]. Same seed + index always gives
     the same value, so the piece does not shimmer when a band is rebuilt. */
  function noise11(seed, i) {
    var h = (seed ^ imul(i + 1, 2654435761)) >>> 0;
    h = imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = imul(h ^ (h >>> 13), 3266489909) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 2147483648 - 1;
  }

  var STITCH_AMP = {
    sl: 0.22, ch: 0.20, x: 1.0, sc: 1.0, inc: 1.02, dec: 0.92,
    hdc: 1.06, dc: 1.12, tr: 1.16, bbl: 1.85, puff: 1.7
  };
  var STITCH_W = {
    sl: 0.72, ch: 0.85, x: 1.0, sc: 1.0, inc: 1.18, dec: 0.82,
    hdc: 1.0, dc: 1.0, tr: 1.0, bbl: 1.2, puff: 1.2
  };

  /* ------------------------------------------------------ stitch relief */

  /* What one stitch record looks like as relief. Everything the Model v2
     record carries is used: `t` (the family), `h` (its own height, so a dc
     has a post under its V and a treble two wraps on it), inc / inc+ (the two
     V's of an increase lean into their shared base). Post and loop flags are
     read forward-compatibly — `post: 'front'|'back'` (or a `t` spelled
     fpdc/bpdc…) and `lp: 'blo'|'flo'` (or `loop: 'back'|'front'`; the parser's
     own boolean `loop` on a slack chain is not a loop flag and is ignored) —
     because today `stitchTok` collapses them before the store sees them; see
     "For the owner of js/patterns.js / js/store.js" in docs/wave-e/3d-renderer.md. */
  var K_ST = 0, K_CH = 1, K_SL = 2, K_BBL = 3, K_PUFF = 4;
  function descOf(st, roundH, holeOK) {
    var t = String((st && st.t) || 'x').toLowerCase();
    var D = { k: K_ST, vf: 1, wraps: 0, post: 0, lp: 0, inc: 0, hole: false, h: 1, peak: RELIEF_PEAK.st };
    var post = st && typeof st.post === 'string' ? st.post.toLowerCase() : '';
    var pm = /^(fp|bp)(.*)$/.exec(t);
    if (pm) { post = pm[1]; t = pm[2] || 'dc'; }
    if (post === 'front' || post === 'fp') D.post = 1;
    else if (post === 'back' || post === 'bp') D.post = -1;
    var lp = st && typeof st.lp === 'string' ? st.lp.toLowerCase()
      : (st && typeof st.loop === 'string' ? st.loop.toLowerCase() : '');
    if (lp === 'blo' || lp === 'back') D.lp = 1;
    else if (lp === 'flo' || lp === 'front') D.lp = -1;
    if (t === 'ch') {
      D.k = K_CH; D.hole = !!holeOK; D.peak = RELIEF_PEAK.ch;
    } else if (t === 'sl') {
      D.k = K_SL; D.peak = RELIEF_PEAK.sl;
    } else if (t === 'bbl' || t === 'bobble' || t === 'popcorn' || t === 'cluster') {
      D.k = K_BBL; D.peak = RELIEF_PEAK.bbl;
    } else if (t === 'puff') {
      D.k = K_PUFF; D.peak = RELIEF_PEAK.puff;
    } else {
      var h = st && typeof st.h === 'number' && isFinite(st.h) && st.h > 0 ? st.h
        : (roundH > 0 ? roundH : 1);
      /* hdc/dc/tr/dtr: the V is one sc tall and sits on top of a post */
      // never below a slip stitch: nothing downstream may divide by a 0-tall
      // record (chains reach the model with h = 0 since DiagramGeo 1.4.0)
      D.h = Math.max(0.3, Math.round(h * 20) / 20);
      D.vf = D.h > 1.15 ? clamp(1 / D.h, 0.3, 1) : 1;
      D.wraps = D.h < 1.7 ? 0 : D.h < 2.4 ? 1 : D.h < 3.1 ? 2 : 3;
      if (t === 'inc') D.inc = 1; else if (t === 'inc+') D.inc = -1;
      if (D.post > 0) D.peak = RELIEF_PEAK.fp;
    }
    D.key = D.k + ':' + D.vf + ':' + D.wraps + ':' + D.post + ':' + D.lp + ':' + D.inc + ':' + (D.hole ? 1 : 0);
    return D;
  }

  /* The round cross-section of a strand of yarn, d = distance from its centre
     line in units of its half-width. Not a semicircle — that has an infinite
     slope at its edge and the normals go black — but close to one. */
  function yarnP(d) {
    d = d < 0 ? -d : d;
    return d >= 1 ? 0 : Math.pow(1 - d * d, 0.45);
  }

  /* Relief of one stitch at (u, s), in units of the band's bump ceiling.
     u: 0..1 across the stitch; s: 0 at its BASE (the round/row it is worked
     into), 1 at its top loops. Zero on all four edges, always. */
  function relief(u, s, D) {
    if (D.knit) return reliefKnit(u, s, D);
    if (!(u > 0 && u < 1 && s > 0 && s < 1)) return 0;
    var win = smoothstep(0, 0.1, u) * smoothstep(0, 0.1, 1 - u) *
      smoothstep(0, 0.05, s) * smoothstep(0, 0.05, 1 - s);
    var d = 0, cu = Math.abs(u - 0.5);
    switch (D.k) {
      case K_CH:
        // a chain: a strand of little beads. Over a hole it hangs near the top
        // of the space; otherwise (an sc round's ch 1) it lies in the middle.
        var bead = 0.82 + 0.18 * Math.cos(TAU * 2 * (u - 0.25));
        d = D.hole ? 0.85 * yarnP((s - 0.87) / 0.1) * bead
          : 0.5 * yarnP((s - 0.5) / 0.24) * bead;
        break;
      case K_SL:
        d = 0.4 * yarnP((s - 0.6) / 0.28) * yarnP(cu / 0.46);
        break;
      case K_BBL: case K_PUFF:
        var ex = (u - 0.5) / 0.47, ey = (s - 0.52) / 0.47;
        var dome = yarnP(Math.sqrt(ex * ex + ey * ey));
        d = D.k === K_BBL ? RELIEF_PEAK.bbl * Math.pow(dome, 0.8) * (0.93 + 0.07 * Math.cos(TAU * 2 * cu))
          : RELIEF_PEAK.puff * dome * (0.86 + 0.14 * Math.cos(TAU * 3 * cu));
        break;
      default:
        var sV = 1 - D.vf;
        // the V: two plump legs, meeting at its point (the base of the V) and
        // opening toward the top loops
        if (s > sV) {
          var q = (s - sV) / D.vf;
          var shift = D.inc * 0.16 * (1 - q);
          /* Each leg is a slanted oval, about 45 degrees off vertical: an sc is
             about as wide as it is tall, and a V with near-parallel legs read
             as a column of teeth rather than a V (checked on screen). */
          var env = smoothstep(0, 0.14, q) * (1 - 0.35 * smoothstep(0.75, 1, q));
          var lobe = 0.75 + 0.25 * Math.sin(Math.PI * q);
          var off = 0.04 + 0.24 * q, hw = 0.15 + 0.05 * q;
          var c0 = 0.5 + shift;
          d = Math.max(yarnP((u - (c0 - off)) / hw), yarnP((u - (c0 + off)) / hw)) * env * lobe;
          // the body of the stitch shows between the legs: a shallow valley,
          // not a cut through the fabric
          d = Math.max(d, 0.32 * yarnP(cu / 0.42) * env);
        }
        // the braid of top loops: the horizontal bar between rounds
        d = Math.max(d, 0.45 * yarnP((s - 0.92) / 0.07) * (0.8 + 0.2 * Math.cos(TAU * (u - 0.5))));
        // the post of a tall stitch, and a yarn-over wrap per extra turn
        if (sV > 0 && s < sV + 0.14) {
          var r = s / sV;
          var fade = 1 - smoothstep(sV - 0.05, sV + 0.12, s);
          var postD = 0.78 * yarnP(cu / 0.21) * smoothstep(0, 0.18, r) * fade;
          var th = 0.16 / D.h, slope = 0.34 / D.h;
          for (var w = 1; w <= D.wraps; w++) {
            var sw = sV * w / (D.wraps + 1);
            var wd = 0.95 * yarnP((s - sw - (u - 0.5) * slope) / th) * yarnP(cu / 0.3);
            if (wd > postD) postD = wd;
          }
          if (postD > d) d = postD;
        }
        // BLO: the front loop of the round below is left standing at the
        // base as a ridge. FLO: the back loop pulls the base in.
        if (D.lp > 0) d = Math.max(d, 0.9 * yarnP((s - 0.09) / 0.075));
        else if (D.lp < 0) d -= 0.4 * yarnP((s - 0.12) / 0.12);
        // front post: the whole column stands proud; back post: sunk. At the
        // full ceiling (0.20 SW) that is about +0.3 / -0.2 SW, 01 §4.3's
        // "+/-0.30 SW in z" basketweave checkerboard.
        if (D.post > 0) d = d * 1.2 + 0.6 * yarnP(cu / 0.4) * Math.sin(Math.PI * s);
        else if (D.post < 0) d = d * 0.6 - 0.9 * yarnP(cu / 0.4) * Math.sin(Math.PI * s);
    }
    return d * win;
  }

  /* The lowest tier keeps the old single bump — a raised centre, zero at the
     slice edges (the old one dipped the edges by a per-slice amount, which
     opened hairline cracks between neighbours with different jitter). */
  function reliefLow(u, s) {
    if (!(u > 0 && u < 1 && s > 0 && s < 1)) return 0;
    return 1.6 * Math.sin(Math.PI * s) * (1 - Math.cos(TAU * u)) / 2;
  }

  /* ------------------------------------------------ knitted relief (wave H)

     A knit record never reaches the crochet branches above: `descOf` hands
     it to `knitDescOf` (a round of a knitting Model, `prepKnitRound`), and
     `relief` to `reliefKnit`. What each looks like, on the face you see (the
     RS of a flat piece, the outside of a tube):
       knit      a V: two legs leaning in, meeting at the base, no top bar —
                 flatter than a crochet V (KNIT_FLAT) and as tall as its row
       purl      a bump: a curved horizontal loop across the cell
       a WS row  is seen from the back, so its knits are bumps and its purls
                 V's (`side: 'ws'`) — which is what makes garter's ridges
       rib       a round that mixes faced knits and purls stands its knit
                 columns proud and sinks its purls
       yo        a hole ringed by its strand
       k2tog / ssk   a V leaning right / left, its leading leg on top;
                 cdd   a V with the centre stitch standing up its middle
       m1 / kfb  a narrower V; kfb also leaves its purl bar at the base
       sl        a narrower, taller-looking V
       cable     one record `w` wide, drawn as one slice per stitch it
                 crosses (`sub` of `subN`): two strands crossing over the
                 cable's width, the front one on top — `cross: 'f'` travels
                 left, `'b'` right, as seen on the face (`mir` says which way
                 the slice index runs on screen)
       co / bo   a twisted cord / a sideways chain along the edge
     Zero on all four edges of the cell (a cable: of the whole cable), so it
     meets crochet's watertight rule. */
  var K_KV = 5, K_KP = 6, K_YO = 7, K_CAB = 8, K_CO = 9, K_BO = 10;
  var KNIT_FLAT = 0.72;    // a knit V lies flatter than a crochet one
  var KNIT_PEAK = { v: 0.8, p: 0.7, yo: 0.55, cab: 1.35, rib: 1.05, edge: 0.65 };
  var KNIT_PURL_T = { p: 1, p2tog: 1, ssp: 1, p3tog: 1, pfb: 1, m1p: 1, ptbl: 1, sssp: 1 };
  var KNIT_LEAN = { k2tog: 1, p2tog: 1, k3tog: 1, p3tog: 1, ssk: -1, ssp: -1, sssk: -1, sssp: -1, skp: -1, sk2p: -1 };
  var KNIT_INC = { m1: 1, m1l: 1, m1r: 1, m1p: 1, kyok: 1, kfb: 2, pfb: 2 };
  var KNIT_HOLE = { lo: 0.15, hi: 0.85, u: 0.17 };
  // cable gauge (1.7.0): the stitches DiagramGeo.knitCables pulls in, and how far
  var KNIT_PULL_T = { k: 1, p: 1, x: 1, ktbl: 1, ptbl: 1, sl: 1, slip: 1 };
  var KNIT_CABLE_W = 0.85;
  var KNIT_LOW_GAIN = 1.8;   // tier-0 gain on a cable / rib relief (its peak ~1.3 vs the low bump 1.6)

  /** Stitches a knit record stands for: a cable crosses several. */
  function knitSpan(st) {
    // Knits.expand writes a cable as one record per stitch (`span`, `at`)
    if (!st || st.t !== 'cable' || typeof st.at === 'number') return 1;
    if (typeof st.n === 'number' && st.n >= 1) return Math.min(24, Math.floor(st.n));
    var w = typeof st.w === 'number' && st.w > 0 ? st.w : 4 * 0.85;
    return clamp(Math.round(w / 0.85), 2, 24);
  }

  /** Is this record a purl as seen on the face? */
  function knitFacedPurl(st) {
    var t = String((st && st.t) || 'k').toLowerCase();
    var purl = KNIT_PURL_T[t] === 1;
    return st && st.side === 'ws' ? !purl : purl;
  }

  /* `tw` is this slot's cable twist from `knitTwists` (or null); `mir` is -1
     when the slice index runs right-to-left on screen; `mode` 'rows'|'rounds'
     (a round's physical columns also run right-to-left on screen). */
  function knitDescOf(st, tw, tex, mir, roundH, mode) {
    var t = String((st && st.t) || 'k').toLowerCase();
    var D = { k: K_KV, knit: 1, vf: 1, wraps: 0, post: 0, lp: 0, inc: 0, hole: false, h: 1,
      lean: 0, rib: 0, cross: 0, sub: 0, subN: 1, phase: 0, uflip: 0, ctr: 0, slip: 0, peak: KNIT_PEAK.v };
    var h = st && typeof st.h === 'number' && isFinite(st.h) && st.h > 0 ? st.h : (roundH > 0 ? roundH : 0.75);
    D.h = Math.max(0.3, Math.round(h * 20) / 20);
    var m = mir < 0 ? -1 : 1;
    var purl = knitFacedPurl(st);
    if (t === 'yo') {
      D.k = K_YO; D.hole = true; D.holeLo = KNIT_HOLE.lo; D.holeHi = KNIT_HOLE.hi; D.holeU = KNIT_HOLE.u;
      D.peak = KNIT_PEAK.yo;
    } else if (tw && t !== 'co' && t !== 'bo') {
      /* a cable crossing, or a stitch in its columns within its window: the
         knits lean into the cross and the purls between them are the
         cable's own background (1.7.0), so the cable is one surface */
      D.k = K_CAB; D.sub = tw.sub | 0; D.subN = Math.max(1, tw.n | 0); D.phase = tw.phase | 0;
      D.uflip = tw.uflip ? 1 : 0;
      D.cross = (tw.cross < 0 ? -1 : 1) * (mode === 'rounds' ? -1 : 1);
      cableGroups(D, tw.f, tw.kb);
      D.lo = typeof tw.lo === 'number' ? tw.lo | 0 : CABLE_TW;
      D.len = typeof tw.len === 'number' && tw.len >= 1 ? tw.len | 0 : 2 * CABLE_TW + 1;
      D.peak = KNIT_PEAK.cab;
    } else if (t === 'cable') {
      // no twist table (a lone round handed to the test hook): its own row only
      D.k = K_CAB; D.subN = Math.max(1, knitSpan(st)); D.cross = (st && st.cross === 'b' ? -1 : 1) * m;
      cableGroups(D, st && st.cf, st && st.cb);
      D.peak = KNIT_PEAK.cab;
    } else if (t === 'co') {
      D.k = K_CO; D.peak = KNIT_PEAK.edge;
    } else if (t === 'bo') {
      D.k = K_BO; D.peak = KNIT_PEAK.edge;
    } else {
      D.k = purl ? K_KP : K_KV;
      D.peak = purl ? KNIT_PEAK.p : KNIT_PEAK.v;
      if (!purl) {
        D.lean = (KNIT_LEAN[t] || 0) * m;
        if (t === 'cdd' || t === 's2kp') D.ctr = 1;
        D.inc = KNIT_INC[t] || 0;
        if (t === 'sl' || t === 'slip') D.slip = 1;
      }
      if (tex) { D.rib = purl ? -1 : 1; D.peak = purl ? KNIT_PEAK.p : KNIT_PEAK.rib; }
    }
    D.key = 'K' + D.k + ':' + D.lean + ':' + D.rib + ':' + D.cross + ':' + D.sub + '/' + D.subN + ':' +
      D.phase + ':' + D.uflip + ':' + D.ctr + ':' + D.inc + ':' + D.slip;
    if (D.k === K_CAB) D.key += ':' + D.f + '/' + D.kb + ':' + D.lo + '/' + D.len;
    return D;
  }

  /* A crossing's two groups (1.7.0): `f` stitches in front (knit, on top),
     `kb` knit stitches left in the back group — the rest of it is purl, the
     background the front strand travels over. Missing or impossible values
     fall back to two equal halves of knit (C4F, C6B). */
  function cableGroups(D, f, kb) {
    var n = Math.max(1, D.subN | 0);
    f = typeof f === 'number' && isFinite(f) ? Math.floor(f) : NaN;
    kb = typeof kb === 'number' && isFinite(kb) ? Math.floor(kb) : NaN;
    if (!(n >= 2 && f >= 1 && f <= n - 1 && kb >= 0 && kb <= n - f)) {
      f = n >= 2 ? Math.ceil(n / 2) : 1;
      kb = Math.max(0, n - f);
    }
    D.f = f; D.kb = kb;
    if (D.lo == null) { D.lo = CABLE_TW; D.len = 2 * CABLE_TW + 1; }
    return D;
  }

  function reliefKnit(u, s, D) {
    if (D.k === K_CAB) return reliefCable(u, s, D);
    if (!(u > 0 && u < 1 && s > 0 && s < 1)) return 0;
    var win = smoothstep(0, 0.1, u) * smoothstep(0, 0.1, 1 - u) *
      smoothstep(0, 0.06, s) * smoothstep(0, 0.06, 1 - s);
    var cu = Math.abs(u - 0.5), d = 0;
    switch (D.k) {
      case K_YO:
        // the strand that rings the eyelet; inside it is open (KNIT_HOLE)
        var ex = (u - 0.5) / 0.36, ey = (s - 0.5) / 0.4;
        d = 0.75 * yarnP((Math.sqrt(ex * ex + ey * ey) - 1) / 0.35);
        break;
      case K_CO:
        // a twisted cord along the edge
        d = 0.85 * yarnP((s - 0.42) / 0.3) * (0.78 + 0.22 * Math.cos(TAU * 2 * (u - 0.25 - 0.5 * s)));
        break;
      case K_BO:
        // a chain lying on its side: each stitch's loop over the next
        d = 0.9 * Math.max(yarnP((s - 0.64 + 0.12 * (u - 0.5)) / 0.15),
          yarnP((s - 0.36 - 0.12 * (u - 0.5)) / 0.15));
        break;
      case K_KP:
        // the purl bump: a loop across the cell, lowest in its middle
        var sc = 0.46 + 0.18 * (2 * cu) * (2 * cu);
        d = 0.95 * yarnP((s - sc) / 0.22) * (0.85 + 0.15 * Math.cos(TAU * (u - 0.5)));
        break;
      default:
        // the knit V: two legs from its base at the bottom to the top corners
        var shift = D.lean * 0.15 * s;
        var off = D.slip ? 0.05 + 0.17 * s : (D.inc ? 0.06 + 0.21 * s : 0.07 + 0.26 * s);
        var hw = D.slip ? 0.15 : 0.17;
        var env = smoothstep(0, 0.16, s) * (1 - 0.3 * smoothstep(0.82, 1, s));
        var lobe = 0.82 + 0.18 * Math.sin(Math.PI * s);
        var c0 = 0.5 + shift;
        var aL = D.lean < 0 ? 1.15 : (D.lean > 0 ? 0.8 : 1);
        var aR = D.lean > 0 ? 1.15 : (D.lean < 0 ? 0.8 : 1);
        d = Math.max(aL * yarnP((u - (c0 - off)) / hw), aR * yarnP((u - (c0 + off)) / hw)) * env * lobe;
        d = Math.max(d, 0.22 * yarnP(cu / 0.4) * env);
        if (D.slip) d *= 1.1;
        if (D.ctr) d = Math.max(d, 1.15 * yarnP(cu / 0.15) * env);
        if (D.inc === 2) d = Math.max(d, 0.55 * yarnP((s - 0.12) / 0.09) * yarnP(cu / 0.42));
    }
    if (D.rib > 0) d = d * 1.1 + 0.4 * yarnP(cu / 0.45) * Math.sin(Math.PI * s);
    else if (D.rib < 0) d = d * 0.55 - 0.75 * yarnP(cu / 0.45) * Math.sin(Math.PI * s);
    return d * KNIT_FLAT * win;
  }

  /* A cable's twist (wave H; generalised in 1.7.0, knit-3d-2). One crossing
     row is 0.75 of a stitch tall and a 6-stitch cable crosses 3 stitches
     sideways, so a crossing drawn inside its own row is a near-horizontal
     smear. On the fabric the stitches lean into the cross for the rows
     around it, so the twist is drawn over a WINDOW of rows from
     DiagramGeo.knitCables: `lo` rows before the crossing and `len` in all
     (2 + 1 + 2 for a lone crossing; a T3 every RS row tiles its 2 rows, so a
     travelling stitch is one continuous diagonal). Every stitch in the
     cable's columns inside the window carries `phase` (rows from the
     crossing), `sub` (its physical column within the cable), `subN`,
     `cross`, `uflip` (its slice runs right-to-left on screen) and the two
     groups: `f` stitches in FRONT (knit, on top) and `kb` knit stitches in
     the back group, whose other stitches are purl background. In a frame V
     where the front group travels toward V = 0 (`cross` > 0 is screen-left:
     an F / left cross), the front group's centre runs from 1 − f/2n to f/2n
     and the back group's knits from kb/2n to 1 − kb/2n — so a C6F is two
     3-stitch strands crossing, a T3F two knit stitches travelling over one
     purl, the boyfriend's T3F one twisted stitch over a knit and a purl. The
     front strand stands proud and the back one dips where they pass. Each
     row stays zero on its own top and bottom edges (watertight like every
     band); across the cable's slices the surface is continuous, and only
     the cable's outer edges are windowed. */
  var CABLE_TW = 2;
  var CABLE_SEAM = 0.16;
  function strandV(U, centre, n, s) {
    var fu = (U - centre) * n + 0.5;
    fu -= Math.floor(fu);
    var off = 0.07 + 0.26 * s;
    return Math.max(yarnP((fu - 0.5 + off) / 0.2), yarnP((fu - 0.5 - off) / 0.2));
  }
  function reliefCable(u, s, D) {
    var uu = D.uflip ? 1 - u : u;
    var U = (D.sub + uu) / D.subN;
    if (!(U > 0 && U < 1 && s > 0 && s < 1)) return 0;
    var win = smoothstep(0, 0.07, U) * smoothstep(0, 0.07, 1 - U) *
      // 1.7.0: a gentler seam between the rows a twist spans (0.06 cut a dark
      // groove across every strand at each row edge, notching the silhouette)
      smoothstep(0, CABLE_SEAM, s) * smoothstep(0, CABLE_SEAM, 1 - s);
    var len = D.len >= 1 ? D.len : 2 * CABLE_TW + 1, lo = D.len >= 1 ? D.lo : CABLE_TW;
    var S = (D.phase + lo + s) / len;
    var e = smoothstep(0, 1, S);
    var nS = Math.max(1, D.subN);
    var a = clamp((D.f > 0 ? D.f : nS / 2) / nS, 0.05, 1), kb = clamp((D.kb >= 0 ? D.kb : nS / 2) / nS, 0, 1 - a);
    // V: the front group travels toward V = 0
    var V = D.cross > 0 ? U : 1 - U;
    var front = (1 - a / 2) + (a - 1) * e;
    var back = kb / 2 + (1 - kb) * e;
    var pass = Math.exp(-Math.pow((S - 0.5) / 0.13, 2));
    var lobe = 0.86 + 0.14 * Math.sin(Math.PI * s);
    // each strand is a column of knit stitches: its V's lean with it
    var dF = 1.85 * yarnP((V - front) / (0.34 * a)) * lobe * (0.72 + 0.28 * strandV(V, front, nS, s));
    var dB = kb > 0 ? (1.25 - 0.85 * pass) * yarnP((V - back) / (0.34 * kb)) * lobe *
      (0.72 + 0.28 * strandV(V, back, nS, s)) : 0;
    var d = Math.max(dF, dB, 0.18);
    return d * KNIT_FLAT * win;
  }

  /**
   * Per round, per slot (work order; a cable expanded to its stitches): the
   * twist a slot belongs to, or undefined. Null when the piece has no cable.
   * DiagramGeo.knitCables decides (1.7.0: the window, the column a crossing
   * runs in from row to row, its two groups); `base` offsets the row index
   * (its parity) for a caller holding a single round.
   */
  function knitTwists(raw, mode, base) {
    var c = knitCablesOf(raw, mode, base);
    return c ? c.tw : null;
  }
  function knitCablesOf(raw, mode, base) {
    var Geo = geoOf();
    if (Geo && Geo.knitCables) {
      try { return Geo.knitCables(raw, mode, base | 0); } catch (e) { /* none */ }
    }
    return null;
  }

  /* One stamp per (descriptor, tier, rows, direction): the relief sampled on
     the vertex grid with slopes taken at the GRID spacing, so the shading
     belongs to the mesh that is actually drawn, plus per-vertex cavity and
     per-quad hole flags. Shared by every stitch with the same descriptor. */
  var STAMPS = {};
  var STAMP_N = 0;
  function stampOf(D, tier, rows, sdir) {
    var segs = LOD_TIERS[tier].segs;
    /* 1.7.0: at the lowest tier a knitted cable or rib keeps its own relief
       (sampled on the coarse grid, gained up), so a cable panel still reads
       as raised columns twisting when a stitch is 2 px across */
    var lowK = tier === 0 && D && D.knit && (D.k === K_CAB || D.rib !== 0);
    var key = (tier === 0 && !lowK ? 'L' : D.key) + '|' + tier + '|' + rows + '|' + sdir;
    var hit = STAMPS[key];
    if (hit) return hit;
    if (STAMP_N > 400) { STAMPS = {}; STAMP_N = 0; }
    var cols = segs + 1, vrows = rows + 1;
    var nv = cols * vrows;
    var d = new Float32Array(nv), du = new Float32Array(nv), dt = new Float32Array(nv);
    var sv = new Float32Array(nv);
    var hu = 1 / segs, ht = 1 / rows;
    function f(u, tt) {
      var s = sdir > 0 ? tt : 1 - tt;
      if (lowK) return KNIT_LOW_GAIN * relief(u, s, D);
      return tier === 0 ? reliefLow(u, s) : relief(u, s, D);
    }
    for (var t = 0; t < vrows; t++) {
      for (var k = 0; k < cols; k++) {
        var u = k * hu, tt = t * ht, i = t * cols + k;
        d[i] = f(u, tt);
        du[i] = (f(u + hu, tt) - f(u - hu, tt)) / (2 * hu);
        dt[i] = (f(u, tt + ht) - f(u, tt - ht)) / (2 * ht);
        sv[i] = sdir > 0 ? tt : 1 - tt;
      }
    }
    var holes = null, nh = 0;
    if (tier > 0 && D.hole) {
      holes = new Uint8Array(segs * rows);
      /* A crochet chain space is open from its base up to HOLE_TOP across the
         whole slice; a knitted eyelet (wave H) names its own window. */
      var hLo = D.holeLo != null ? D.holeLo : 0, hHi = D.holeHi != null ? D.holeHi : HOLE_TOP;
      var hU = D.holeU != null ? D.holeU : 0;
      for (t = 0; t < rows; t++) {
        var s0 = sdir > 0 ? t * ht : 1 - (t + 1) * ht;
        var s1 = s0 + ht;
        if (s1 <= hHi + 1e-6 && s0 >= hLo - 1e-6) {
          for (k = 0; k < segs; k++) {
            if (hU > 0 && (k * hu < hU - 1e-6 || (k + 1) * hu > 1 - hU + 1e-6)) continue;
            holes[t * segs + k] = 1; nh++;
          }
        }
      }
    }
    hit = { d: d, du: du, dt: dt, s: sv, holes: nh ? holes : null, nholes: nh };
    STAMPS[key] = hit; STAMP_N++;
    return hit;
  }

  /* Rows class of a band: sc-tall, dc-tall, taller. */
  function hClass(h) { return h < 1.6 ? 0 : h < 2.4 ? 1 : 2; }

  /* Vertices one round costs at a tier. */
  function roundVerts(round, tier, thick) {
    var T = LOD_TIERS[tier];
    return round.n * (T.segs + 1) * (T.rows[hClass(round.height)] + 1) * (thick ? 2 : 1);
  }

  /* The slice the over-count wedge starts at, or -1 for none (05 #6).
     The wedge belongs to the round being WORKED. A finished piece has none
     (like the marker, 06 #5), and a deviation that names another row than the
     one `current` draws is about a different round: the gallery's finished
     panda Body carried the part's round-1 deviation (expected 6) onto its
     18-stitch last round and painted a 2/3 alert wedge into the gathered
     close. `m` is a normalized model. */
  function wedgeFrom(m, cur, done) {
    var dev = m && m.deviation;
    var r = m && m.rounds ? m.rounds[cur] : null;
    if (done || !r || !dev || typeof dev.expected !== 'number' || !(dev.expected > 0)) return -1;
    var raw = m.geoRaw ? m.geoRaw[cur] : null;
    if (typeof dev.row === 'number' && raw && typeof raw.row === 'number' && dev.row !== raw.row) return -1;
    if (!(r.count > dev.expected) || !(r.n > 0)) return -1;
    // wave K: a heel-flap row's held slices come first; the count is the worked ones
    if (r.knit && r.heldSlices > 0) {
      return clamp(r.heldSlices + Math.round(dev.expected / r.count * r.workSlices), 0, r.n);
    }
    return clamp(Math.round(dev.expected / r.count * r.n), 0, r.n);
  }

  /* ---- Follow mode (wave F, the owner's request): the piece turns with the
     taps, so the stitch just made stays at the front.

     Angular convention, checked against the builder and the camera rather
     than assumed: `buildRoundBand` lays stitch j of a round from angle a0[j]
     (a0[0] = 0, increasing from +x toward +z), the working-round marker and
     the over-count wedge are those same slices, and `buildView`'s
     R = Rx(pitch)·Ry(yaw) puts a ring point at angle A at view depth
     r·cos(pitch)·sin(A − yaw). The point nearest the camera is therefore at
     A = yaw + FOLLOW_FRONT (π/2), and stitch k faces the viewer when
     yaw = angle(k) − π/2. With that yaw, the done slices are to the RIGHT of
     the front and the unworked ones to the LEFT, so every tap moves the near
     surface right: the work travels right to left across the front, as it
     does under a right-handed hook.

     The angle is ABSOLUTE — 2π·index/count — never an accumulated delta, so a
     jump, an undo or a recount can never leave it drifting. Only the choice
     of which turn (+2πk) to land on uses the previous yaw: the nearest one, so
     36 taps on a 36-stitch round add up to exactly one turn and the next round
     carries on from the seam instead of spinning back. These are pure so the
     test page can check them without a GL context (`Diagram.follow`). */
  var FOLLOW_FRONT = Math.PI / 2;
  var FOLLOW_MS = 150;        // one stitch: a short ease
  var FOLLOW_MAX_MS = 420;    // a re-sync after a swipe or a jump: up to this
  var FOLLOW_PAN_MS = 180;    // rows mode: sliding the sheet to the working stitch

  /* Angle of the working point — the boundary between the `index` stitches
     done and the rest — on a round of `count`. With the round's real slice
     layout (`a0`/`aw` from the builder: widths, arc length, the 160-slice cap)
     the point is walked through the slices, so a wide stitch turns the piece
     further than a narrow one and the front is where the fabric really ends;
     for a round of equal stitches it is exactly 2π·index/count. */
  function followAngle(index, count, a0, aw, held) {
    count = +count;
    if (!(count > 0) || !isFinite(count)) return 0;
    var i = clamp(+index || 0, 0, count);
    if (!a0 || !aw || !a0.length || aw.length !== a0.length) return TAU * i / count;
    var n = a0.length;
    /* wave K: a heel-flap row draws its HELD stitches first (prepKnitRound),
       so the stitches worked start after them */
    var hs = clamp(held | 0, 0, n);
    var f = hs + i / count * (n - hs);
    var k = Math.floor(f);
    if (k >= n) return a0[n - 1] + aw[n - 1];
    return a0[k] + (f - k) * aw[k];
  }

  /* The camera yaw that puts angle `a` at the front. */
  function followYawFor(a) { return a - FOLLOW_FRONT; }

  /* `target` moved by whole turns to the equivalent nearest `ref`. */
  function nearestTurn(target, ref) {
    if (!isFinite(target)) return ref;
    if (!isFinite(ref)) return target;
    return target + TAU * Math.round((ref - target) / TAU);
  }

  /* ---- Follow on the bend (wave K, K4). On a sock bent at the heel the
     yaw alone turns the piece about the LEG, so a stitch on the foot never
     came round to the front. Follow mode now also tilts the piece so the
     working segment's axis stands upright — the smallest turn that takes the
     local axis (DiagramGeo.followFrame) to the vertical the piece was drawn
     upright in — and the yaw turns about that. A tilt is a rotation vector
     `v` (axis × angle) and a centre `c`, the point the working axis passes
     through, so that axis goes through the frame's own; p → R(v)·(p − c).
     Within one bend the axis never changes, so easing v and c linearly is
     exactly easing the angle. */
  function rotVec(v, out) {
    var o = out || new Array(9);
    var a = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (!(a > 1e-12)) { o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 1; o[5] = 0; o[6] = 0; o[7] = 0; o[8] = 1; return o; }
    var x = v[0] / a, y = v[1] / a, z = v[2] / a, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
    o[0] = c + x * x * t; o[1] = x * y * t - z * s; o[2] = x * z * t + y * s;
    o[3] = y * x * t + z * s; o[4] = c + y * y * t; o[5] = y * z * t - x * s;
    o[6] = z * x * t - y * s; o[7] = z * y * t + x * s; o[8] = c + z * z * t;
    return o;
  }
  var _tiltM = new Array(9);
  var PIECES_BUDGET = 140000;  // vertices for a whole garment at the lowest relief tier (wave K)
  /* wave L: the share of PIECES_BUDGET this device's quality tier allows; set by
     the handle just before it normalises a whole-garment model (single-threaded) */
  var piecesK = 1;

  /* ---- wave L: quality per device (docs/wave-l/api/data.md §7) ----
     Nobody has measured a phone GPU, so the app measures this one: about a
     second of the real model on the first open of a 3D view, then a tier
     remembered on this device (never in a backup: it is the phone's). */
  var QUALITY = {
    high: { budgetK: 1, maxTier: null, pieces: 1, bake: true },
    mid: { budgetK: 0.6, maxTier: 2, pieces: 0.7, bake: true },
    low: { budgetK: 0.35, maxTier: 1, pieces: 0.45, bake: false },
    simple: { budgetK: 0.35, maxTier: 0, pieces: 0.45, bake: false, flat: true }
  };
  var QUALITY_KEY = 'thready.3dQuality';
  var qualitySubs = [];

  function qualityRead() {
    try {
      var o = JSON.parse(global.localStorage.getItem(QUALITY_KEY) || 'null');
      if (o && QUALITY[o.tier]) return o;
    } catch (e) { /* none */ }
    return null;
  }

  function qualityWrite(o) {
    try {
      if (o) global.localStorage.setItem(QUALITY_KEY, JSON.stringify(o));
      else global.localStorage.removeItem(QUALITY_KEY);
    } catch (e) { /* private mode: this session only */ }
    for (var i = 0; i < qualitySubs.length; i++) { try { qualitySubs[i](o); } catch (e2) { /* host */ } }
  }

  /** The tier a second of frame times calls for (pure). Uses the slower of the
   *  median frame gap and the median submit time, so a GPU-bound phone and a
   *  CPU-bound one both show. */
  function qualityPick(frames, submits) {
    function med(a) {
      if (!a || !a.length) return 0;
      var s = a.slice().sort(function (x, y) { return x - y; });
      return s[Math.floor(s.length / 2)];
    }
    var ms = Math.max(med(frames), med(submits));
    if (!(ms > 0)) return 'high';
    if (ms <= 22) return 'high';
    if (ms <= 34) return 'mid';
    if (ms <= 60) return 'low';
    return 'simple';
  }
  var TILT_SHADOW_OFF = 0.3;   // rad of tilt by which the contact shadow is gone
  function mat3v(m, x, y, z, out) {
    out[0] = m[0] * x + m[1] * y + m[2] * z;
    out[1] = m[3] * x + m[4] * y + m[5] * z;
    out[2] = m[6] * x + m[7] * y + m[8] * z;
    return out;
  }
  /* Which way is "up" for a bent piece: the vertical of its most upright
     segment (a top-down sock's leg is the first band, a toe-up's the last). */
  function tiltUp(geo) {
    if (geo._tiltUp) return geo._tiltUp;
    var Geo = geoOf(), bs = geo.bands || [], best = 0, up = 1;
    for (var i = 0; i < bs.length; i++) {
      if (!bs[i]) continue;
      var m = Geo.frameAt(geo.warp, (bs[i].yTop + bs[i].yBot) / 2);
      if (Math.abs(m[4]) > best + 1e-9) { best = Math.abs(m[4]); up = m[4] < 0 ? -1 : 1; }
      if (best > 0.9999) break;
    }
    geo._tiltUp = up;
    return up;
  }
  /* The tilt for band i of a laid-out piece: { v, c, m (the tilt), frame
     (the warp's own turn there), deg }; null when nothing is bent. Pure. */
  function followTilt(geo, i) {
    var Geo = geoOf();
    if (!geo || !Geo || !Geo.followFrame || geo.mode === 'rows') return null;
    var F = null;
    try { F = Geo.followFrame(geo, i); } catch (e) { F = null; }
    if (!F) return null;
    var up = tiltUp(geo);
    var dx = F.m[1], dy = F.m[4], dz = F.m[7];
    // the smallest turn taking d to (0, up, 0): about d × up·ŷ
    var ax = -dz * up, az = dx * up;
    var s = Math.sqrt(ax * ax + az * az), cs = dy * up;
    var ang = Math.atan2(s, cs), v;
    if (s > 1e-9) v = [ax / s * ang, 0, az / s * ang];
    else v = cs < 0 ? [Math.PI, 0, 0] : [0, 0, 0];
    // the axis line through the working round, minus its run along the axis
    var c = F.c, cd = c[0] * dx + c[1] * dy + c[2] * dz;
    var cp = [c[0] - cd * dx, c[1] - cd * dy, c[2] - cd * dz];
    return { v: v, c: cp, m: rotVec(v), frame: F.m, deg: ang * 180 / Math.PI };
  }
  /* The yaw that brings walked angle `a` of band i to the front once the
     band's tilt is applied: from the stitch's own direction on the finished
     piece, so it is right whichever way the warp turned the tube. */
  var _aim = [0, 0, 0], _aim2 = [0, 0, 0];
  function followAim(tl, a) {
    if (!tl) return followYawFor(a);
    mat3v(tl.frame, Math.cos(a), 0, Math.sin(a), _aim);
    mat3v(tl.m, _aim[0], _aim[1], _aim[2], _aim2);
    return Math.atan2(-_aim2[0], _aim2[2]);
  }

  /* The yaw follow mode lands on after a change: stitch `index` of `count` at
     the front, on the turn nearest `prevYaw`. */
  function followStep(prevYaw, index, count, a0, aw) {
    return nearestTurn(followYawFor(followAngle(index, count, a0, aw)), prevYaw);
  }

  /* How long a follow move takes: one stitch is FOLLOW_MS; a bigger swing (a
     re-sync after the user spun the piece, a jump) is given up to
     FOLLOW_MAX_MS so half a turn is not thrown at the eye in 150 ms. */
  function followDuration(delta) {
    var d = Math.abs(delta || 0);
    if (!(d > 0.5)) return FOLLOW_MS;
    return Math.min(FOLLOW_MAX_MS, FOLLOW_MS + (d - 0.5) * 102);
  }

  /* The camera rotation R = Rx(pitch)·Ry(yaw), row-major, exactly as
     `buildView` uses it (it calls this), so the test page can check "stitch k
     faces the viewer" against the real matrix rather than a copy of it. */
  var _rot = new Float64Array(9);
  function cameraRot(yaw, pitch, out) {
    var o = out || new Float64Array(9);
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    o[0] = cy; o[1] = 0; o[2] = sy;
    o[3] = sp * sy; o[4] = cp; o[5] = -sp * cy;
    o[6] = -cp * sy; o[7] = sp; o[8] = cp * cy;
    return o;
  }

  /* The eased value `elapsed` ms into a move; reduced motion snaps. */
  function followEase(from, to, elapsed, dur, reduced) {
    if (reduced || !(dur > 0) || elapsed >= dur) return to;
    if (!(elapsed > 0)) return from;
    return lerp(from, to, easeOutCubic(elapsed / dur));
  }

  /* Rows mode: the horizontal centre that keeps world x `xWork` (the working
     stitch) in view, for a sheet spanning [xMin, xMax] seen through a frame
     `halfVis` wide either side of its centre. A sheet that fits gets 0 — no
     motion at all; a wider one is slid so the working stitch is centred, but
     never so far that empty space shows past the sheet's own edge. */
  function followPan(xWork, xMin, xMax, halfVis) {
    if (!isFinite(xWork) || !isFinite(xMin) || !isFinite(xMax) || !(halfVis > 0)) return 0;
    if (xMax - xMin <= 2 * halfVis) return 0;
    return clamp(xWork, xMin + halfVis, xMax - halfVis);
  }

  /* Which relief tier a piece gets: the highest whose entry size the stitch
     has reached (with hysteresis around the tier it is already at), then
     stepped down until the whole piece fits the purpose's vertex budget.
     Pure, so the test page can check it without a GL context. */
  function lodFor(px, cur, purpose, rounds, thick, bands, q) {
    cur = cur | 0;
    var tier = 0, i;
    for (i = LOD_TIERS.length - 1; i > 0; i--) {
      var th = LOD_TIERS[i].px * (i > cur ? 1 + LOD_HYST : 1 - LOD_HYST);
      if (px >= th) { tier = i; break; }
    }
    var cap = LOD_MAX[purpose] != null ? LOD_MAX[purpose] : LOD_MAX.button;
    // wave L: this device's quality tier lowers the ceiling and the budget
    if (q && q.maxTier != null && cap > q.maxTier) cap = q.maxTier;
    if (tier > cap) tier = cap;
    var budget = (LOD_BUDGET[purpose] || LOD_BUDGET.button) * (q && q.budgetK ? q.budgetK : 1);
    while (tier > 0 && piecesVerts(rounds, tier, thick, bands) > budget) tier--;
    return tier;
  }
  function piecesVerts(rounds, tier, thick, bands) {
    var v = 0;
    for (var i = 0; i < (rounds ? rounds.length : 0); i++) {
      var r = rounds[i];
      if (!r || !(r.n > 0) || (bands && !bands[i])) continue;
      v += roundVerts(r, tier, thick);
    }
    return v;
  }

  /* Build the render-side description of one round: slices (after the 160 cap),
     per-slice amplitude / width weight / colour, and the done slice count. */
  function prepRound(round, defColor, prev, index) {
    var count = Math.max(0, round.count | 0);
    var done = clamp(round.done | 0, 0, count);
    var stitches = round.stitches || null;
    var base = round.color || defColor || DEFAULT_YARN;
    var height = round.height > 0 ? round.height : 1;
    var ghost = !!round.ghost;
    /* One slice per ring POSITION, not per counted stitch (wave E). A lace or
       granny round carries more records than its count — every chain of a
       ch-3 space is a position (Persian Tiles round 5: 20 counted stitches,
       80 positions) — and slicing it by the count sampled one record in four,
       so a round of `sc, ch 3` drew as 20 smeared quarter-stitches with the
       spaces lost. `done` still maps onto slices by proportion. */
    var nRec = stitches && stitches.length > count ? stitches.length : count;
    var n = count > 0 ? Math.min(nRec, _sliceCap) : 0;

    /* Fast path for the tap loop: the caller normally hands back the very same
       stitches array and only moves `done`, so nothing but the draw range
       changes. Reuse the prepared round instead of re-parsing every colour. */
    if (prev && prev.ref === stitches && prev.count === count && prev.base === base &&
        prev.height === height && prev.ghost === ghost && (prev.cap || MAX_SLICES) === _sliceCap) {
      prev.done = done;
      prev.doneSlices = count > 0 ? Math.round(done / count * n) : 0;
      return prev;
    }

    var hashSeed = 2166136261;
    /* A sampled mesh row (Store sets `truncated`) hands over more position
       records than it has countable stitches; spread the slices over the
       whole record list, not just its first `count` entries. */
    var recs = stitches && stitches.length > count ? stitches.length : count;
    var step = count > 0 ? recs / n : 1;
    var amp = new Float32Array(n);
    var wt = new Float32Array(n);
    var col = new Float32Array(n * 3);
    // one noise seed per round, so neighbouring rounds do not line up
    var seed = hashNum(hashStr(hashSeed, base), (index | 0) * 7 + 3);
    var h = hashSeed;
    h = hashNum(h, count);
    h = hashStr(h, base); h = hashNum(h, height);
    h = hashNum(h, ghost ? 1 : 0);
    h = hashNum(h, stitches ? stitches.length : 0);

    /* Relief descriptors (wave E). A chain space only opens into a hole in a
       round tall enough to have one — a granny / lace / mesh round of hdc and
       up — and only when the round also has real stitches to hang it
       between; a foundation chain or an `sc, ch 1` amigurumi turn is a strand,
       not a hole. */
    var holeOK = false;
    if (height >= HOLE_MIN_H && stitches && stitches.length) {
      for (var hi = 0; hi < stitches.length; hi++) {
        var ht = stitches[hi] && stitches[hi].t;
        if (ht && ht !== 'ch' && ht !== 'sl') { holeOK = true; break; }
      }
    }
    var keys = new Array(n);
    var descs = {};
    var jit = new Float32Array(n);
    var peak = 0;

    for (var i = 0; i < n; i++) {
      var si = count > 0 ? Math.min(recs - 1, Math.floor(i * step)) : 0;
      var st = null;
      if (stitches && stitches.length) {
        st = stitches[si < stitches.length ? si : stitches.length - 1];
      }
      var t = (st && st.t) || 'sc';
      var c = (st && st.c) || base;
      jit[i] = 1 + noise11(seed, i * 3) * JIT_AMP;
      amp[i] = (STITCH_AMP[t] != null ? STITCH_AMP[t] : 1.0) * jit[i];
      var D = descOf(st, height, holeOK);
      keys[i] = D.key;
      if (!descs[D.key]) descs[D.key] = D;
      if (D.peak > peak) peak = D.peak;
      if (st && (st.post || st.lp || st.loop)) {
        h = hashStr(h, String(st.post || '') + String(st.lp || '') + String(st.loop || ''));
      }
      /* Model v2 carries the stitch's real width; fall back to the type table
         (which also widens an `inc` slice a little for emphasis). */
      wt[i] = (st && typeof st.w === 'number' && isFinite(st.w) && st.w > 0)
        ? st.w
        : (STITCH_W[t] != null ? STITCH_W[t] : 1.0);
      var lin = linearOf(c, DEFAULT_YARN);
      // hand-dyed wobble: a little lightness, a little warm/cool
      var kl = 1 + noise11(seed, i * 3 + 1) * JIT_LIGHT;
      var kh = noise11(seed, i * 3 + 2) * JIT_HUE;
      col[i * 3] = Math.max(0, lin[0] * kl * (1 + kh));
      col[i * 3 + 1] = Math.max(0, lin[1] * kl);
      col[i * 3 + 2] = Math.max(0, lin[2] * kl * (1 - kh));
      h = hashStr(h, t); h = hashStr(h, c);
    }
    return {
      count: count, done: done, n: n,
      doneSlices: count > 0 ? Math.round(done / count * n) : 0,
      amp: amp, wt: wt, col: col,
      jit: jit, keys: keys, descs: descs, reliefPeak: peak || 1,
      height: height, ghost: ghost,
      ref: stitches, base: base,
      hash: ((h ^ seed) + (_sliceCap !== MAX_SLICES ? _sliceCap * 7919 : 0)) >>> 0,
      cap: _sliceCap
    };
  }

  /* The knitted twin of prepRound (wave H): the same render-side record, but
     slices come from knitting records — a cable is one slice per stitch it
     crosses — and a row worked flat on part of a round (a heel flap; `pad`
     from DiagramGeo.knitPartials) is closed to its ring by the HELD stitches,
     drawn first and always solid, the worked stitches after them: that is
     the side DiagramGeo bends the tube away from. `mir` is -1 when the slice
     index runs right-to-left on screen (every round seen from outside, and
     the odd rows of a flat piece), so a k2tog leans right and a C6F crosses
     left whichever way the row was worked. */
  function prepKnitRound(round, defColor, prev, index, pad, mode, tws, pull) {
    var count = Math.max(0, round.count | 0);
    var done = clamp(round.done | 0, 0, count);
    var stitches = round.stitches || null;
    var base = round.color || defColor || DEFAULT_YARN;
    var height = round.height > 0 ? round.height : 0.75;
    var ghost = !!round.ghost;
    var padKey = pad ? pad.ring + ':' + Math.round(pad.ringP * 100) + ':' + Math.round(pad.P * 100) : '';
    var mir = mode === 'rows' ? ((index & 1) === 1 ? -1 : 1) : -1;
    if (tws === undefined) {
      var own = knitCablesOf([round], mode, index);
      tws = own ? own.tw[0] || null : null;
      if (pull === undefined) pull = own ? own.pull[0] || null : null;
    }
    var twKey = 0;
    if (tws) {
      for (var tk = 0; tk < tws.length; tk++) {
        var tq = tws[tk];
        if (!tq) continue;
        twKey = (twKey * 31 + tk * 7 + (tq.phase + 3) * 3 + tq.sub) | 0;
        // 1.7.0: the window and the two groups shape the strands too
        twKey = (twKey * 31 + (tq.lo | 0) * 5 + (tq.len | 0) * 11 + (tq.f | 0) * 13 + (tq.kb | 0) * 17) | 0;
      }
    }
    // ...and the cable columns pulled in to cable gauge
    if (pull) for (var pk = 0; pk < pull.length; pk++) if (pull[pk]) twKey = (twKey * 31 + pk * 3 + 1) | 0;

    if (prev && prev.knit && (prev.ref === stitches || sameRecs(prev.ref, stitches)) && prev.count === count && prev.base === base &&
        prev.height === height && prev.ghost === ghost && prev.padKey === padKey && prev.mir === mir && prev.twKey === twKey &&
        (prev.cap || MAX_SLICES) === _sliceCap) {
      prev.ref = stitches;
      prev.done = done;
      prev.doneSlices = count > 0 ? prev.heldSlices + Math.round(done / count * prev.workSlices) : 0;
      return prev;
    }

    // slots: one per stitch drawn (a cable expands to its width)
    var sRec = [], sSub = [], sN = [], sW = [];
    var list = stitches && stitches.length ? stitches : null;
    var i, j;
    if (list) {
      for (i = 0; i < list.length; i++) {
        var st = list[i] || {};
        var span = knitSpan(st);
        // a bound-off stitch is fabric in its own row (Knits gives it w 0)
        var w = st.t === 'bo' ? 1 : (typeof st.w === 'number' && isFinite(st.w) && st.w > 0 ? st.w : (span > 1 ? span * 0.85 : 1));
        for (j = 0; j < span; j++) {
          var ws = w / span;
          // a stitch in a cable column is at cable gauge, as DiagramGeo walked it (1.7.0)
          if (pull && pull[sRec.length] === 1 && KNIT_PULL_T[st.t || 'k'] === 1 && ws > KNIT_CABLE_W) ws = KNIT_CABLE_W;
          sRec.push(st); sSub.push(j); sN.push(span); sW.push(ws);
        }
      }
    }
    while (sRec.length < count) {
      sRec.push(sRec.length ? sRec[sRec.length - 1] : { t: 'k' }); sSub.push(0); sN.push(1);
      sW.push(sW.length ? sW[sW.length - 1] : 1);
    }
    var nWork = sRec.length;
    var sWsum = 0;
    for (var swi = 0; swi < sW.length; swi++) sWsum += sW[swi];
    var nHeld = 0, wHeld = 1;
    if (pad && pad.ring > pad.count && count > 0) {
      nHeld = pad.ring - pad.count;
      wHeld = Math.max(0.05, (pad.ringP - pad.P) / nHeld);
    }
    var total = nWork + nHeld;
    var n = count > 0 ? Math.min(total, _sliceCap) : 0;
    var heldSlices = total > 0 ? Math.round(n * nHeld / total) : 0;
    var workSlices = n - heldSlices;

    /* Texture: a round that mixes faced knits and purls (rib, seed, a cable
       on reverse stockinette) stands its knit columns proud. */
    var nK = 0, nP = 0;
    if (list) {
      for (i = 0; i < list.length; i++) {
        var tt = list[i] && list[i].t;
        if (tt === 'yo' || tt === 'cable' || tt === 'co' || tt === 'bo') continue;
        if (knitFacedPurl(list[i])) nP++; else nK++;
      }
    }
    var tex = nK + nP > 0 && nK >= 0.15 * (nK + nP) && nP >= 0.15 * (nK + nP);

    var hashSeed = 2166136261;
    var amp = new Float32Array(n), wt = new Float32Array(n), col = new Float32Array(n * 3);
    var jit = new Float32Array(n), keys = new Array(n), descs = {};
    var seed = hashNum(hashStr(hashSeed, base), (index | 0) * 7 + 3);
    var h = hashSeed;
    h = hashNum(h, count); h = hashStr(h, base); h = hashNum(h, height);
    h = hashNum(h, ghost ? 1 : 0); h = hashNum(h, stitches ? stitches.length : 0);
    h = hashStr(h, 'knit' + padKey + ':' + mir); h = hashNum(h, twKey);
    var held = { t: 'k' };
    var peak = 0;
    for (i = 0; i < n; i++) {
      var rec, sub = 0, subN = 1, ww;
      if (i < heldSlices) {
        rec = held; ww = wHeld * nHeld / Math.max(1, heldSlices);
      } else {
        var wi = i - heldSlices;
        var si = workSlices > 0 ? Math.min(nWork - 1, Math.floor(wi * nWork / workSlices)) : 0;
        rec = sRec[si]; sub = sSub[si]; subN = sN[si];
        ww = sW[si] * nWork / Math.max(1, workSlices);
        /* wave K: a row drawn coarse (a whole garment) has even slices — one
           slice is several stitches, and its baked fabric carries their real
           widths — so slice j starts exactly j/n of the way along the row */
        if (_sliceCap !== MAX_SLICES && workSlices < nWork) ww = sWsum / Math.max(1, workSlices);
      }
      var c = (rec && rec.c) || base;
      jit[i] = 1 + noise11(seed, i * 3) * JIT_AMP;
      amp[i] = jit[i];
      var D = knitDescOf(rec, i < heldSlices ? null : (tws ? tws[si] || null : null), tex, mir, height, mode);
      keys[i] = D.key;
      if (!descs[D.key]) descs[D.key] = D;
      if (D.peak > peak) peak = D.peak;
      wt[i] = ww;
      var lin = linearOf(c, DEFAULT_YARN);
      var kl = 1 + noise11(seed, i * 3 + 1) * JIT_LIGHT;
      var kh = noise11(seed, i * 3 + 2) * JIT_HUE;
      col[i * 3] = Math.max(0, lin[0] * kl * (1 + kh));
      col[i * 3 + 1] = Math.max(0, lin[1] * kl);
      col[i * 3 + 2] = Math.max(0, lin[2] * kl * (1 - kh));
      h = hashStr(h, D.key); h = hashStr(h, c);
    }
    return {
      count: count, done: done, n: n,
      doneSlices: count > 0 ? heldSlices + Math.round(done / count * workSlices) : 0,
      amp: amp, wt: wt, col: col,
      jit: jit, keys: keys, descs: descs, reliefPeak: peak || 1,
      height: height, ghost: ghost,
      ref: stitches, base: base,
      hash: ((h ^ seed) + (_sliceCap !== MAX_SLICES ? _sliceCap * 7919 : 0)) >>> 0, cap: _sliceCap,
      knit: true, padKey: padKey, mir: mir, twKey: twKey, heldSlices: heldSlices, workSlices: workSlices
    };
  }

  /* Wave K (K1): the whole piece — `DiagramGeo.assemble(...).model`, a list
     of pieces each with its own model and its own placed layout (`layout`,
     whose warp already holds the wrap / roll / place). Every piece is
     normalized on its own, then the rounds and bands are put end to end;
     a band remembers its piece's mode, its index inside the piece (a row's
     direction) and its piece's warp, which is all the band builder needs. */
  function normalizePieces(m, prev) {
    var list = m.pieces || [], rounds = [], raw = [], bands = [], off = 0, i, k;
    var prevP = prev && prev.pieceList ? prev.pieceList : [];
    var pieceList = [], pieceOf = [];
    /* The budget (measured: a plain pullover is ~40k stitches, 720k vertices
       at the lowest relief tier, 840 ms to build). The whole garment is
       seen at about a pixel or two a stitch, where the relief and the
       stitch texture have already faded out, so each row is drawn with at
       most `cap` slices — the silhouette, the seams and the colours stay,
       and the viewer's vertex budget holds. */
    var lowVps = (LOD_TIERS[0].segs + 1) * (LOD_TIERS[0].rows[0] + 1), want = 0;
    for (k = 0; k < list.length; k++) {
      var pk = list[k];
      if (!pk || !pk.model || !pk.model.rounds) continue;
      want += pk.model.rounds.length * lowVps * (pk.model.mode === 'rows' ? 2 : 1);
    }
    var cap = want > 0 ? clamp(Math.floor(PIECES_BUDGET * piecesK / want), 6, MAX_SLICES) : MAX_SLICES;
    // a host (or a test) may ask for a coarser drawing outright
    if (m.sliceCap > 0) cap = clamp(Math.floor(m.sliceCap), 2, cap);
    for (k = 0; k < list.length; k++) {
      var pc = list[k];
      if (!pc || !pc.model || !pc.layout) continue;
      var pp = prevP[pieceList.length];
      _sliceCap = cap;
      var sub;
      try { sub = normalizeModel(pc.model, pp && pp.id === pc.id && pp.layout === pc.layout ? pp.norm : null, pc.layout); }
      finally { _sliceCap = MAX_SLICES; }
      var capped = false;
      for (i = 0; i < sub.rounds.length; i++) if (sub.rounds[i].n < sub.rounds[i].count) { capped = true; break; }
      pieceList.push({ id: pc.id, layout: pc.layout, norm: sub, from: off, model: pc.model, state: pc.state || 'todo',
        capped: capped, n: sub.rounds.length });
      for (i = 0; i < sub.rounds.length; i++) {
        pieceOf.push(pieceList.length - 1);
        var b = pc.layout.bands[i] || null;
        if (b) { b.pmode = sub.mode; b.pindex = i; b.pwarp = pc.layout.warp; }
        rounds.push(sub.rounds[i]);
        raw.push(sub.geoRaw[i]);
        bands.push(b);
      }
      if (sub.rounds.length) sub.rounds[0].seam = 0;
      off += sub.rounds.length;
    }
    var mode = m.kind === 'board' ? 'rows' : 'rounds';
    var current = clamp(m.current == null || m.current < 0 ? rounds.length - 1 : m.current | 0, 0, Math.max(0, rounds.length - 1));
    return {
      mode: mode, rounds: rounds, current: current, defaultColor: m.defaultColor || DEFAULT_YARN,
      shape: null, geo: { mode: mode, bands: bands, warp: null, pieces: true }, geoRaw: raw, geoShape: null,
      geoCounts: countsOf(raw), pieces: true, pieceKind: m.kind || 'board', pieceList: pieceList, pieceOf: pieceOf, sliceCap: cap,
      finished: m.finished != null ? !!m.finished : finishedOf(rounds, current),
      deviation: null
    };
  }

  function normalizeModel(model, prev, layoutGiven) {
    var m = model || {};
    if (m.pieces && !layoutGiven) return normalizePieces(m, prev);
    var mode = m.mode === 'rows' ? 'rows' : 'rounds';
    var src = m.rounds || [];
    var def = m.defaultColor || DEFAULT_YARN;
    var prevRounds = (prev && prev.mode === mode) ? prev.rounds : null;
    var rounds = [];
    var raw = [];      // the same rounds, unprepared, for DiagramGeo
    var GeoK = geoOf();
    var knit = !!(GeoK && GeoK.isKnit && GeoK.isKnit(m));
    if (knit) {
      // wave H: knitting records, and the held stitches of a heel flap
      for (var ki = 0; ki < src.length; ki++) if (src[ki]) raw.push(src[ki]);
      /* wave M (counter-3d, knitting 6): a row tap hands back rows whose stitch
         lists are equal but new (plain rows get fresh records); point those at
         the list drawn last time, so the layout's per-list memos, the layout
         reuse and the per-round reuse below all see the row as unchanged (an
         open stretch's tap only adds the new row on top) */
      var pRaw = prev && prev.mode === mode && Array.isArray(prev.geoRaw) ? prev.geoRaw : null;
      for (ki = 0; pRaw && ki < raw.length && ki < pRaw.length; ki++) {
        var ra = pRaw[ki], rb = raw[ki];
        if (!ra || ra === rb || ra.stitches === rb.stitches || !rb.stitches) continue;
        var known = CANON ? CANON.get(rb.stitches) : null;
        if (known !== ra.stitches) {
          if (!sameRecs(ra.stitches, rb.stitches)) continue;
          if (CANON) CANON.set(rb.stitches, ra.stitches);
        }
        var cp = {}, kk;
        for (kk in rb) if (Object.prototype.hasOwnProperty.call(rb, kk)) cp[kk] = rb[kk];
        cp.stitches = ra.stitches;
        if (ra.inc !== rb.inc && sameRecs(ra.inc, rb.inc)) cp.inc = ra.inc;
        if (ra.dec !== rb.dec && sameRecs(ra.dec, rb.dec)) cp.dec = ra.dec;
        raw[ki] = cp;
      }
      var pads = mode === 'rounds' && GeoK.knitPartials ? GeoK.knitPartials(raw) : null;
      var cabs = knitCablesOf(raw, mode, 0), twists = cabs ? cabs.tw : null;
      for (ki = 0; ki < raw.length; ki++) {
        var pv = prevRounds ? prevRounds[ki] : null;
        rounds.push(prepKnitRound(raw[ki], def, pv && pv.knit ? pv : null, ki, pads ? pads[ki] : null, mode,
          twists ? twists[ki] || null : null, cabs ? cabs.pull[ki] || null : null));
      }
    }
    for (var i = 0; !knit && i < src.length; i++) {
      if (!src[i]) continue;
      rounds.push(prepRound(src[i], def, prevRounds ? prevRounds[rounds.length] : null, rounds.length));
      raw.push(src[i]);
    }
    var current = clamp(m.current == null ? rounds.length - 1 : m.current | 0, 0,
      Math.max(0, rounds.length - 1));
    /* `raw` is index-aligned with `rounds` (both skip falsy entries), so the
       geometry and the render attributes can never disagree about band i.
       The layout does not depend on `done`, and the tap path hands back the
       very same round objects with only `done` moved, so reuse it — a 60x60
       piece costs ~0.9 ms to classify and a tap must not pay that. */
    var shape = m.shape || null;
    var geo = layoutGiven || ((prev && sameGeoInput(prev, mode, raw, shape, knit))
      ? prev.geo
      : geoLayout({
        mode: mode, rounds: raw, current: current, defaultColor: def,
        shape: shape, window: m.window || null, deviation: m.deviation || null
      }));
    /* A round whose yarn differs from the round above it gets a hard seam in
       the shader (02 #7 / 05 #6): at button size a colour change used to wash
       out into a soft gradient, which is exactly the moment an amigurumi
       pattern most wants you to see. */
    for (i = 1; i < rounds.length; i++) {
      rounds[i].seam = rounds[i].base !== rounds[i - 1].base ? 1 : 0;
    }
    if (rounds.length) rounds[0].seam = 0;
    return {
      mode: mode, rounds: rounds, current: current, defaultColor: def,
      shape: shape, geo: geo, geoRaw: raw, geoShape: shape,
      geoCounts: countsOf(raw),
      /* A round Store marks `countless` (wave F: no parsed count, no counter
         target) is only as long as what has been tapped, so it is always
         "full"; it is the round being worked, never a finish. */
      finished: m.finished != null ? !!m.finished : (anyCountless(raw) ? false : finishedOf(rounds, current)),
      deviation: m.deviation && typeof m.deviation === 'object' ? m.deviation : null,
      // wave K: a chained sock's sections, so setDone can find a section's rounds
      sections: Array.isArray(m.sections) ? m.sections : null
    };
  }

  /* Is every round of this model worked? (06 #5.) The host normally says so —
     `setModel(m, { finished: true })`, or `model.finished` — but the gallery and
     any other caller that just sets `current = rounds.length - 1` does not, and
     a finished piece must not wear the working-round glow: on the snowman Hat
     that painted the whole flared brim coral and on a 2-round bee wing it
     recoloured half the object. Derive it the same way DiagramGeo.isFinished
     does — a countable round that is not fully done, or any ghost round, means
     there is still work to do — and additionally require that `current` has
     reached the last countable round, so a host that rewinds the marker to an
     earlier round still sees its marker. */
  function finishedOf(rounds, current) {
    var any = false, lastCountable = -1;
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (!r || r.count <= 0) continue;    // count-less rounds do not hold it open
      if (r.ghost) return false;
      if (r.done < r.count) return false;
      any = true;
      lastCountable = i;
    }
    return any && current >= lastCountable;
  }

  function anyCountless(raw) {
    for (var i = 0; i < raw.length; i++) if (raw[i] && raw[i].countless) return true;
    return false;
  }

  function countsOf(raw) {
    var c = new Int32Array(raw.length);
    for (var i = 0; i < raw.length; i++) c[i] = raw[i].count | 0;
    return c;
  }

  /* Does this model describe the same GEOMETRY as the last one? `done` is
     deliberately not part of it: it is the only thing a tap moves, and it
     never changes the shape. Stitch arrays are compared by identity (Store
     hands the same array back), so this is O(rounds), never O(stitches) — a
     60 x 60 piece costs ~0.9 ms to classify and a tap must not pay that. */
  function shapeKey(s) {
    if (!s) return '';
    try { return JSON.stringify(s); } catch (e) { return String(Math.random()); }
  }

  function sameGeoInput(prev, mode, raw, shape, knitM) {
    if (!prev.geo || prev.mode !== mode || !prev.geoRaw) return false;
    // wave L: Store builds a new (equal) shape record on every row change
    if (prev.geoShape !== shape && shapeKey(prev.geoShape) !== shapeKey(shape)) return false;
    if (prev.geoRaw.length !== raw.length) return false;
    var counts = prev.geoCounts;
    if (!counts || counts.length !== raw.length) return false;
    // wave M (counter-3d): knitting hands back equal, not identical, arrays on a
    // row tap (plain rows get fresh generic records); compare those by content
    for (var i = 0; i < raw.length; i++) {
      var a = prev.geoRaw[i], b = raw[i];
      if (counts[i] !== (b.count | 0)) return false;
      if (a === b) continue;
      if (a.height !== b.height) return false;
      if (a.stitches === b.stitches && a.inc === b.inc && a.dec === b.dec) continue;
      if (!knitM || !sameRecs(a.stitches, b.stitches) || !sameRecs(a.inc, b.inc) || !sameRecs(a.dec, b.dec)) return false;
    }
    return true;
  }

  /* wave M: a stitch list the store handed back → the equal list drawn before
     it, so the next push of the same list costs a lookup, not a compare */
  var CANON = typeof WeakMap === 'function' ? new WeakMap() : null;

  /* wave M: two arrays of numbers or flat stitch records with the same content */
  function sameRecs(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      var x = a[i], y = b[i];
      if (x === y) continue;
      if (!x || !y || typeof x !== 'object' || typeof y !== 'object') return false;
      var nx = 0, k;
      for (k in x) { if (x[k] !== y[k]) return false; nx++; }
      for (k in y) nx--;
      if (nx !== 0) return false;
    }
    return true;
  }

  /* ----------------------------------------------------------- band layout */

  /* All of it lives in js/diagram-geo.js: ring radius from the SUM of the
     per-stitch widths, the arc-length walk with an explicit stuffing slack
     (dy = h·sqrt(1 − ((1−s)|dr|/h)²), so "+6 lies flat" and "0 change is a
     cylinder" are exact), polygon / stadium / ripple cross-sections, the
     magic-ring test for the cap, and the rows anchor.

     DiagramGeo is a separate file, so index.html and sw.js have to load and
     precache it. Until they do, `fallbackGeo` keeps the app rendering with the
     same physics minus the shape classification — never with the old SH. */
  function geoOf() { return global.DiagramGeo || null; }

  function geoLayout(model) {
    var Geo = geoOf();
    if (Geo) {
      try { return Geo.layout(model); } catch (e) { /* fall through */ }
    }
    return fallbackGeo(model);
  }

  var FB_SH_SC = 0.95;
  var FB_SLACK = 0.2;
  function fallbackGeo(model) {
    var mode = model && model.mode === 'rows' ? 'rows' : 'rounds';
    var src = (model && model.rounds) || [];
    var bands = [], i, h, y = 0, w, maxW = 0;
    if (mode === 'rows') {
      for (i = 0; i < src.length; i++) maxW = Math.max(maxW, (src[i].count | 0) * SW);
      var Rc = Math.max(maxW * 3, 8);
      for (i = 0; i < src.length; i++) {
        h = (src[i].height > 0 ? src[i].height : 1) * FB_SH_SC;
        w = (src[i].count | 0) * SW;
        bands.push({ rTop: Rc, rBot: Rc, yTop: y + h, yBot: y, reach: h, Rc: Rc,
          x0: -w / 2, width: w, anchor: 'center', prof: null, sig: 0, radMax: maxW / 2 });
        y += h;
      }
      return { mode: mode, bands: bands, rounds: [], closedTop: false, closedBottom: false,
        height: y, width: maxW, maxRadius: maxW / 2, aspect: maxW > 0 ? y / maxW : 0,
        equatorFrac: 0, corners: 0, ruffles: 0, slack: 0 };
    }
    var r0 = src.length ? Math.max(R_MIN, (src[0].count | 0) * SW / TAU) : 0;
    var prevR = Math.min(0.30 * SW, r0 * 0.34), maxR = 0;
    for (i = 0; i < src.length; i++) {
      h = (src[i].height > 0 ? src[i].height : 1) * FB_SH_SC;
      var R = Math.max(R_MIN, (src[i].count | 0) * SW / TAU);
      var q = h > 0 ? Math.min(1, (1 - FB_SLACK) * Math.abs(R - prevR) / h) : 1;
      var dy = Math.max(0.02 * h, h * Math.sqrt(Math.max(0, 1 - q * q)));
      bands.push({ rTop: prevR, rBot: R, yTop: y, yBot: y - dy, reach: h,
        prof: null, sig: 0, radMax: Math.max(prevR, R), kind: 'ring', corners: 0, ruffle: false });
      prevR = R; y -= dy;
      if (R > maxR) maxR = R;
    }
    return { mode: mode, bands: bands, rounds: [], closedTop: true, closedBottom: false,
      height: -y, width: 2 * maxR, maxRadius: maxR, aspect: maxR > 0 ? -y / (2 * maxR) : 0,
      equatorFrac: 0, corners: 0, ruffles: 0, slack: FB_SLACK };
  }

  /* ---------------------------------------------------------- band builder */

  /* Shared profile stamps: index k = angular column, t = vertical row. */
  var CU = new Float32Array(COLS);     // -cos(2*pi*u)  : -1 at the edges, +1 at the centre
  var DCU = new Float32Array(COLS);    // d/du of CU
  var EDGE = new Float32Array(COLS);   // 1 at the slice edges, 0 at the centre
  var FT = new Float32Array(VROWS);    // vertical taper of the bump
  var DFT = new Float32Array(VROWS);
  var DIPU = new Float32Array(COLS);   // vertical scallop
  var DDIPU = new Float32Array(COLS);
  var BLG = new Float32Array(VROWS);
  var DBLG = new Float32Array(VROWS);
  var DIPT = new Float32Array(VROWS);   // scallop tapers to 0 at the band edges
  var DDIPT = new Float32Array(VROWS);  // so consecutive rounds stay watertight
  (function initProfiles() {
    var k, t, u;
    for (k = 0; k < COLS; k++) {
      u = k / SEGS;
      CU[k] = -Math.cos(TAU * u);
      DCU[k] = TAU * Math.sin(TAU * u);
      EDGE[k] = (1 - CU[k]) / 2;
      DIPU[k] = -DIP * (1 + CU[k]) / 2;
      DDIPU[k] = -DIP * DCU[k] / 2;
    }
    for (t = 0; t < VROWS; t++) {
      var tt = t / ROWS;
      /* The stitch bump must vanish at the top and bottom edge of its band.
         Consecutive rounds have different stitch counts (so different slice
         phases) and now different per-stitch amplitudes, and any bump left at
         the shared ring makes the two bands disagree about its radius — which
         shows up as hairline cracks of background between every round. With
         the taper the shared ring is exactly rBase + BLG for both, so the
         piece is watertight whatever the stitches do, and each round reads as
         its own row of V's with a groove between, like real fabric. */
      FT[t] = Math.sin(Math.PI * tt);
      DFT[t] = Math.PI * Math.cos(Math.PI * tt);
      /* The per-round BULGE is gone (02 #2). It put the band's mid-height at
         +0.084 SW and both its edges at −0.038 SW — a 0.12 SW radial swing at
         every round boundary, which is what made a horn read as a pinecone.
         What is left is a crease: zero through the middle of the band, dipping
         GROOVE inward at both edges. Both edges dip by the SAME amount, which
         is what keeps consecutive rounds watertight (see the note above), and
         the profile never swings outward at all. */
      BLG[t] = -GROOVE * SW * (1 - Math.sin(Math.PI * tt));
      DBLG[t] = GROOVE * SW * Math.PI * Math.cos(Math.PI * tt);
      DIPT[t] = Math.sin(Math.PI * tt);
      DDIPT[t] = Math.PI * Math.cos(Math.PI * tt);
    }
  }());

  /* Row / column profiles for one grid size (the scallop and the crease),
     computed once per (segs, rows). Same formulas as the old 5 x 3 stamps. */
  var PROFILES = {};
  function profilesOf(segs, rows) {
    var key = segs + 'x' + rows;
    var hit = PROFILES[key];
    if (hit) return hit;
    var cols = segs + 1, vrows = rows + 1, k, t;
    var P = {
      dipU: new Float64Array(cols), ddipU: new Float64Array(cols), edge: new Float64Array(cols),
      blg: new Float64Array(vrows), dblg: new Float64Array(vrows),
      dipT: new Float64Array(vrows), ddipT: new Float64Array(vrows)
    };
    for (k = 0; k < cols; k++) {
      var u = k / segs, cu = -Math.cos(TAU * u);
      P.dipU[k] = -DIP * (1 + cu) / 2;
      P.ddipU[k] = -DIP * TAU * Math.sin(TAU * u) / 2;
      P.edge[k] = (1 - cu) / 2;
    }
    for (t = 0; t < vrows; t++) {
      var tt = t / rows;
      P.blg[t] = -GROOVE * SW * (1 - Math.sin(Math.PI * tt));
      P.dblg[t] = GROOVE * SW * Math.PI * Math.cos(Math.PI * tt);
      P.dipT[t] = Math.sin(Math.PI * tt);
      P.ddipT[t] = Math.PI * Math.cos(Math.PI * tt);
    }
    PROFILES[key] = P;
    return P;
  }

  /* Builds one band (one round / one row) into typed arrays.
     opts: n, a0[], aw[], amp[], jit[], keys[], descs{}, col[], rBase[3], drdt,
           yBase[3], dydt, zOff, dipScale, anchorCol, thick, prof, bumpAmp,
           tier, hc, sdir
     `tier` picks the grid from LOD_TIERS and `hc` its row count (the band's
     height class). `sdir` says which way the stitch runs: +1 when row t = 0
     of the band is the stitch's BASE (rounds: the band starts at the ring
     above it), -1 when it is the stitch's TOP (rows are worked upward).
     `prof(theta, t)` is an optional radius MULTIPLIER from DiagramGeo — the
     cross-section of a polygon motif, an oval/stadium or a ripple. Absent (the
     usual case) the ring is a circle and this costs nothing.
     `thick` > 0 extrudes the surface inward by that much and closes the four
     sides, so flat fabric has a real edge and never vanishes when it turns
     side-on. Rounds mode is a closed solid already and passes 0.
     `bumpAmp` is this band's relief ceiling in world units (06 #6).
     The relief is displaced along the smooth surface's own normal, and the
     shading normal is the true normal of the displaced grid (the stamp's
     slopes are taken at the grid spacing), so what is lit is what is drawn.
     A chain space in a tall round leaves its lower quads DEGENERATE rather
     than absent: every slice keeps the same index count, so the draw ranges
     (`done` slices, the over-count wedge, the stitch animation) are unchanged. */
  function buildBand(o) {
    var n = o.n;
    var tier = o.tier > 0 ? Math.min(o.tier, LOD_TIERS.length - 1) : 0;
    var TT = LOD_TIERS[tier];
    var SEG = TT.segs, RW = TT.rows[o.hc > 0 ? Math.min(o.hc, 2) : 0];
    var cols = SEG + 1, vrows = RW + 1, vpsF = cols * vrows;
    var sdir = o.sdir < 0 ? -1 : 1;
    var thick = o.thick || 0;
    var vps = thick ? vpsF * 2 : vpsF;
    var tpsF = SEG * RW * 2;
    var tps = thick ? tpsF * 2 + RW * 2 * 2 + SEG * 2 * 2 : tpsF;
    var tidx = tps * 3;
    var lps = (SEG * 2 + RW) * 2;
    var gps = SEG * 2;
    var verts = new Float32Array(n * vps * FLOATS);
    var tri = new Uint16Array(n * tidx);
    var lin = new Uint16Array(n * lps);
    var ring = new Uint16Array(n * gps);
    var a0 = o.a0, aw = o.aw, amp = o.amp, col = o.col;
    var jit = o.jit || null, keys = o.keys || null, descs = o.descs || null;
    var rB0 = o.rBase[0], yB0 = o.yBase[0], drdt = o.drdt, dydt = o.dydt;
    var zOff = o.zOff, dipScale = o.dipScale;
    var anchorCol = o.anchorCol || 0;
    var prof = o.prof || null;
    var PROF_EPS = 1e-3;
    var P = profilesOf(SEG, RW);
    var cosA = new Float64Array(cols), sinA = new Float64Array(cols), angA = new Float64Array(cols);
    var px = new Float64Array(vpsF), py = new Float64Array(vpsF), pz = new Float64Array(vpsF);
    var nx = new Float64Array(vpsF), ny = new Float64Array(vpsF), nz = new Float64Array(vpsF);
    var bx = thick ? new Float64Array(vpsF) : null;
    var by = thick ? new Float64Array(vpsF) : null;
    var bz = thick ? new Float64Array(vpsF) : null;
    var blend = !!(prof && prof.blend);
    var bumpAmp = o.bumpAmp != null ? o.bumpAmp : BUMP * SW;
    var plain = descOf(null, 1, false);
    var holeSlices = 0;
    var j, k, t, vi, p, idx, z;

    for (j = 0; j < n; j++) {
      var D = (keys && descs && descs[keys[j]]) || plain;
      var S = stampOf(D, tier, RW, sdir);
      var A = bumpAmp * (tier === 0 ? amp[j] : (jit ? jit[j] : 1));
      var aStart = a0[j], aWidth = aw[j];
      for (k = 0; k < cols; k++) {
        var ang0 = aStart + aWidth * (k / SEG);
        angA[k] = ang0;
        cosA[k] = Math.cos(ang0); sinA[k] = Math.sin(ang0);
      }
      for (t = 0; t < vrows; t++) {
        var ttv = t / RW;
        var rowBase = rB0 + drdt * ttv;
        var rowY = yB0 + dydt * ttv;
        var blg = P.blg[t], dblg = P.dblg[t];
        var dipT = P.dipT[t], ddipT = P.ddipT[t];
        for (k = 0; k < cols; k++) {
          vi = t * cols + k;
          var ca = cosA[k], sa = sinA[k];
          var pm = 1, dpm_dth = 0, dpm_dt = 0;
          if (prof) {
            var ang = angA[k];
            pm = prof(ang, ttv);
            dpm_dth = (prof(ang + PROF_EPS, ttv) - prof(ang - PROF_EPS, ttv)) / (2 * PROF_EPS);
            if (blend) {
              var t1 = ttv < 1 ? ttv + 0.05 : 1, t0 = ttv > 0 ? ttv - 0.05 : 0;
              dpm_dt = t1 > t0 ? (prof(ang, t1) - prof(ang, t0)) / (t1 - t0) : 0;
            }
          }
          var r = prof ? rowBase * pm + blg : rowBase + blg;
          var y = rowY + dipScale * P.dipU[k] * dipT;
          var Bx = r * ca, By = y, Bz = r * sa + zOff;
          // tangents of the smooth surface
          var dr_du = prof ? rowBase * dpm_dth * aWidth : 0;
          var tux = dr_du * ca - r * aWidth * sa;
          var tuy = dipScale * P.ddipU[k] * dipT;
          var tuz = dr_du * sa + r * aWidth * ca;
          var dr_dt = (prof ? drdt * pm + rowBase * dpm_dt : drdt) + dblg;
          var tvx = dr_dt * ca;
          var tvy = dydt + dipScale * P.dipU[k] * ddipT;
          var tvz = dr_dt * sa;
          var Nx = tuy * tvz - tuz * tvy;
          var Ny = tuz * tvx - tux * tvz;
          var Nz = tux * tvy - tuy * tvx;
          var len = Math.sqrt(Nx * Nx + Ny * Ny + Nz * Nz) || 1;
          var sg = (Nx * ca + Nz * sa < 0) ? -1 : 1;
          Nx = Nx * sg / len; Ny = Ny * sg / len; Nz = Nz * sg / len;
          // relief along that normal
          var dv = S.d[vi] * A;
          px[vi] = Bx + Nx * dv; py[vi] = By + Ny * dv; pz[vi] = Bz + Nz * dv;
          var ddu = S.du[vi] * A, ddt = S.dt[vi] * A;
          var pux = tux + Nx * ddu, puy = tuy + Ny * ddu, puz = tuz + Nz * ddu;
          var pvx = tvx + Nx * ddt, pvy = tvy + Ny * ddt, pvz = tvz + Nz * ddt;
          var Mx = puy * pvz - puz * pvy;
          var My = puz * pvx - pux * pvz;
          var Mz = pux * pvy - puy * pvx;
          var ml = Math.sqrt(Mx * Mx + My * My + Mz * Mz) || 1;
          Mx = Mx * sg / ml; My = My * sg / ml; Mz = Mz * sg / ml;
          if (Mx * Nx + My * Ny + Mz * Nz < 0.05) { Mx = Nx; My = Ny; Mz = Nz; }
          nx[vi] = Mx; ny[vi] = My; nz[vi] = Mz;
          if (thick) {
            // the wrong side: the same surface pushed back, flatter
            var db = -thick + dv * BACK_BUMP;
            bx[vi] = Bx + Nx * db; by[vi] = By + Ny * db; bz[vi] = Bz + Nz * db;
          }
        }
      }

      // anchor: mid-height of the leading edge, so the stitch unfurls from its
      // neighbour rather than from thin air.
      var ai = (RW >> 1) * cols + anchorCol;
      var ax = px[ai], ay = py[ai], az = pz[ai];
      var cr = col[j * 3], cg = col[j * 3 + 1], cb = col[j * 3 + 2];
      var lum = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
      var base = j * vps;
      var pk = D.peak > 0 ? D.peak : 1;
      // 1.7.0: a knitted cable / rib keeps its relief (and so its cavities) at tier 0
      var lowKnit = tier === 0 && D.knit && (D.k === K_CAB || D.rib !== 0);

      for (t = 0; t < vrows; t++) {
        var edgeT = (t === 0 || t === vrows - 1) ? 1 : 0;
        for (k = 0; k < cols; k++) {
          vi = t * cols + k;
          var ao;
          if (tier === 0 && !lowKnit) {
            ao = P.edge[k] * AO_EDGE + edgeT * AO_BAND;
          } else {
            // crevice AO from the relief itself: the low ground between the
            // legs, beside a post and under a welt is where light does not reach
            var cav = clamp(1 - S.d[vi] / (0.95 * pk * (lowKnit ? KNIT_LOW_GAIN : 1)), 0, 1.3);
            ao = cav * AO_CAV + edgeT * AO_BAND * 0.6;
          }
          var mixv = Math.min(1, ao * (AO_DESAT / (AO_EDGE + AO_BAND)));
          var dark = 1 - ao;
          var fr = lerp(cr, lum * 0.62, mixv) * dark;
          var fg = lerp(cg, lum * 0.62, mixv) * dark;
          var fb = lerp(cb, lum * 0.62, mixv) * dark;
          var uvU = k / SEG, uvV = S.s[vi];
          p = (base + vi) * FLOATS;
          verts[p] = ax; verts[p + 1] = ay; verts[p + 2] = az;
          verts[p + 3] = px[vi] - ax; verts[p + 4] = py[vi] - ay; verts[p + 5] = pz[vi] - az;
          verts[p + 6] = nx[vi]; verts[p + 7] = ny[vi]; verts[p + 8] = nz[vi];
          verts[p + 9] = fr; verts[p + 10] = fg; verts[p + 11] = fb;
          verts[p + 12] = j;
          verts[p + 13] = uvU; verts[p + 14] = uvV;
          if (thick) {
            p = (base + vpsF + vi) * FLOATS;
            verts[p] = ax; verts[p + 1] = ay; verts[p + 2] = az;
            verts[p + 3] = bx[vi] - ax; verts[p + 4] = by[vi] - ay; verts[p + 5] = bz[vi] - az;
            verts[p + 6] = -nx[vi]; verts[p + 7] = -ny[vi]; verts[p + 8] = -nz[vi];
            verts[p + 9] = lerp(fr, lum * 0.45, 0.38) * 0.52;
            verts[p + 10] = lerp(fg, lum * 0.45, 0.38) * 0.52;
            verts[p + 11] = lerp(fb, lum * 0.45, 0.38) * 0.52;
            verts[p + 12] = j;
            // the wrong side keeps the crease but not the V: you are looking at
            // the back of the stitch, where the bar does not show
            verts[p + 13] = 0.5; verts[p + 14] = uvV;
          }
        }
      }

      var holes = S.holes;
      if (holes) holeSlices++;
      idx = j * tidx;
      for (t = 0; t < RW; t++) {
        for (k = 0; k < SEG; k++) {
          var v00 = base + t * cols + k;
          if (holes && holes[t * SEG + k]) {
            for (z = 0; z < 6; z++) tri[idx++] = v00;
            continue;
          }
          var v10 = v00 + 1, v01 = v00 + cols, v11 = v01 + 1;
          tri[idx++] = v00; tri[idx++] = v01; tri[idx++] = v10;
          tri[idx++] = v10; tri[idx++] = v01; tri[idx++] = v11;
        }
      }
      if (thick) {
        var B = base + vpsF;
        for (t = 0; t < RW; t++) {           // back face
          for (k = 0; k < SEG; k++) {
            var w00 = B + t * cols + k;
            if (holes && holes[t * SEG + k]) {
              for (z = 0; z < 6; z++) tri[idx++] = w00;
              continue;
            }
            var w10 = w00 + 1, w01 = w00 + cols, w11 = w01 + 1;
            tri[idx++] = w00; tri[idx++] = w10; tri[idx++] = w01;
            tri[idx++] = w10; tri[idx++] = w11; tri[idx++] = w01;
          }
        }
        for (var e = 0; e < 2; e++) {          // the two side walls (u edges)
          var ke = e === 0 ? 0 : SEG;
          var kq = e === 0 ? 0 : SEG - 1;
          for (t = 0; t < RW; t++) {
            var f0 = base + t * cols + ke, f1 = f0 + cols;
            if (holes && holes[t * SEG + kq]) {
              for (z = 0; z < 6; z++) tri[idx++] = f0;
              continue;
            }
            var b0 = B + t * cols + ke, b1 = b0 + cols;
            tri[idx++] = f0; tri[idx++] = b0; tri[idx++] = f1;
            tri[idx++] = f1; tri[idx++] = b0; tri[idx++] = b1;
          }
        }
        for (e = 0; e < 2; e++) {              // the two end walls (t edges)
          var te = e === 0 ? 0 : RW;
          var tq = e === 0 ? 0 : RW - 1;
          for (k = 0; k < SEG; k++) {
            var g0 = base + te * cols + k, g1 = g0 + 1;
            if (holes && holes[tq * SEG + k]) {
              for (z = 0; z < 6; z++) tri[idx++] = g0;
              continue;
            }
            var h0 = B + te * cols + k, h1 = h0 + 1;
            tri[idx++] = g0; tri[idx++] = g1; tri[idx++] = h0;
            tri[idx++] = g1; tri[idx++] = h1; tri[idx++] = h0;
          }
        }
      }
      idx = j * lps;
      for (k = 0; k < SEG; k++) {
        lin[idx++] = base + k; lin[idx++] = base + k + 1;
        lin[idx++] = base + RW * cols + k; lin[idx++] = base + RW * cols + k + 1;
      }
      for (t = 0; t < RW; t++) {
        lin[idx++] = base + t * cols; lin[idx++] = base + (t + 1) * cols;
      }
      // ghost pass: only the bottom edge of the band, so a stack of future
      // rounds reads as a stack of rings instead of a wire cage
      idx = j * gps;
      for (k = 0; k < SEG; k++) {
        ring[idx++] = base + RW * cols + k; ring[idx++] = base + RW * cols + k + 1;
      }
    }
    return {
      verts: verts, tri: tri, lin: lin, ring: ring, n: n, tps: tidx, lps: lps, gps: gps,
      tier: tier, segs: SEG, rows: RW, holes: holeSlices
    };
  }

  /* Small domed cap: the magic ring at the top of a round-worked piece
     (`dir` = 1), or the gathered close at the bottom (`dir` = −1). */
  function buildCap(radius, y, color, dir) {
    var n = 18;
    var d = dir < 0 ? -1 : 1;
    var verts = new Float32Array((n + 1) * FLOATS);
    var tri = new Uint16Array(n * 3);
    var lin = new Uint16Array(n * 2);
    var dome = radius * 0.55 * d;
    var lum = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2];
    function put(i, x, yy, z, nxv, nyv, nzv, shade) {
      var p = i * FLOATS;
      verts[p] = x; verts[p + 1] = yy; verts[p + 2] = z;
      verts[p + 3] = 0; verts[p + 4] = 0; verts[p + 5] = 0;
      verts[p + 6] = nxv; verts[p + 7] = nyv; verts[p + 8] = nzv;
      verts[p + 9] = lerp(color[0], lum * 0.62, (1 - shade) * 0.5) * shade;
      verts[p + 10] = lerp(color[1], lum * 0.62, (1 - shade) * 0.5) * shade;
      verts[p + 11] = lerp(color[2], lum * 0.62, (1 - shade) * 0.5) * shade;
      verts[p + 12] = -7;
      // mid-stitch, mid-band: no crease and no V on a gathered cap
      verts[p + 13] = 0.5; verts[p + 14] = 0.5;
    }
    put(0, 0, y + dome, 0, 0, d, 0, 1);
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU;
      var ca = Math.cos(a), sa = Math.sin(a);
      put(i + 1, radius * ca, y, radius * sa, ca * 0.55, 0.83 * d, sa * 0.55, 0.86);
      tri[i * 3] = 0; tri[i * 3 + 1] = 1 + i; tri[i * 3 + 2] = 1 + ((i + 1) % n);
      lin[i * 2] = 1 + i; lin[i * 2 + 1] = 1 + ((i + 1) % n);
    }
    return {
      verts: verts, tri: tri, lin: lin, ring: lin, n: 1, isCap: true,
      triCount: n * 3, linCount: n * 2, ringCount: n * 2,
      tps: n * 3, lps: n * 2, gps: n * 2
    };
  }

  /* Soft elliptical contact shadow: a fan whose centre carries full weight and
     whose rim carries none. The shader reads that weight out of the colour
     attribute, so it needs no extra vertex format. */
  function buildShadow(radius, y) {
    var n = SHADOW_SEGS;
    var verts = new Float32Array((n + 1) * FLOATS);
    var tri = new Uint16Array(n * 3);
    function put(i, x, z, w) {
      var p = i * FLOATS;
      verts[p] = x; verts[p + 1] = y; verts[p + 2] = z;
      verts[p + 3] = 0; verts[p + 4] = 0; verts[p + 5] = 0;
      verts[p + 6] = 0; verts[p + 7] = 1; verts[p + 8] = 0;
      verts[p + 9] = w; verts[p + 10] = w; verts[p + 11] = w;
      verts[p + 12] = -9;
      verts[p + 13] = 0.5; verts[p + 14] = 0.5;
    }
    put(0, 0, 0, 1);
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU;
      put(i + 1, radius * Math.cos(a), radius * Math.sin(a), 0);
      tri[i * 3] = 0; tri[i * 3 + 1] = 1 + i; tri[i * 3 + 2] = 1 + ((i + 1) % n);
    }
    return {
      verts: verts, tri: tri, lin: tri, ring: tri, n: 1, isShadow: true,
      triCount: n * 3, linCount: 0, ringCount: 0,
      tps: n * 3, lps: 0, gps: 0
    };
  }

  /* This band's per-stitch bump ceiling (06 #6): the smaller of the absolute
     BUMP and BUMP_R of the round's own ring radius. `rBot` IS that round's
     radius (the band spans from the round above's ring down to its own), so a
     6-stitch round gets 0.06 * 0.95 = 0.057 where it used to get 0.20, and a
     48-stitch round keeps the full 0.20. Rows-mode bands carry the cylinder
     radius, which is far past the crossover, so a sheet is untouched. */
  function bumpAmpOf(band, tier) {
    if (!band) return BUMP * SW;
    var r = band.rBot > 0 ? band.rBot : Math.max(band.rTop, 0);
    /* The relief tiers put TWO lobes on every stitch, so the silhouette wave
       on a small ring is twice as fine as the old single bump and reads as
       texture, not as a cog, at a higher ceiling. At 0.06 a 6-stitch tail
       (r 0.95) got 0.057 SW of relief and rendered as a smooth blob. */
    if (tier > 0) {
      /* ...and a floor: yarn is as thick on a 6-stitch tail as on a
         48-stitch body. 0.12 SW on r 0.95 is a 12-lobe, 13 % wave. */
      return Math.min(BUMP * SW, Math.max(RELIEF_FLOOR * SW, BUMP_R_RELIEF * Math.max(R_MIN, r)));
    }
    return Math.min(BUMP * SW, BUMP_R * Math.max(R_MIN, r));
  }

  /* The slice layout rides along on the built band (and so on its GPU chunk),
     so follow mode reads the angle where the done fabric really ends from
     the very arrays the mesh was built with — a polygon's arc-length slices,
     per-stitch widths, the 160-slice cap — instead of re-deriving it. */
  function withSlices(geo, a0, aw) {
    if (geo) { geo.a0 = a0; geo.aw = aw; }
    return geo;
  }

  /* Wave H: a knitted piece's warp (DiagramGeo.layout(...).warp — a heel's
     bend, a short-row height field, a centre-out shawl's chevron) moves the
     finished mesh, never the band builder. Anchor and point move through the
     same map, so the stitch animation still unfurls from its neighbour, and
     the normal is carried by the map's own derivative (a small step along
     it, mapped and renormalised). A crochet layout has no warp. */
  var _wa = [0, 0, 0], _wp = [0, 0, 0], _wq = [0, 0, 0];
  var WARP_EPS = 0.05;
  var WARP_FIT_PAD = 1.08;
  function warpGeo(g, warp, band) {
    var Geo = geoOf();
    if (!g || !warp || !Geo || !Geo.warpPoint) return g;
    var v = g.verts, nv = v.length / FLOATS;
    for (var q = 0; q < nv; q++) {
      var p = q * FLOATS;
      var ax = v[p], ay = v[p + 1], az = v[p + 2];
      var x = ax + v[p + 3], y = ay + v[p + 4], z = az + v[p + 5];
      var nx = v[p + 6], ny = v[p + 7], nz = v[p + 8];
      Geo.warpPoint(warp, band, ax, ay, az, _wa);
      Geo.warpPoint(warp, band, x, y, z, _wp);
      Geo.warpPoint(warp, band, x + nx * WARP_EPS, y + ny * WARP_EPS, z + nz * WARP_EPS, _wq);
      v[p] = _wa[0]; v[p + 1] = _wa[1]; v[p + 2] = _wa[2];
      v[p + 3] = _wp[0] - _wa[0]; v[p + 4] = _wp[1] - _wa[1]; v[p + 5] = _wp[2] - _wa[2];
      var mx = _wq[0] - _wp[0], my = _wq[1] - _wp[1], mz = _wq[2] - _wp[2];
      var ml = Math.sqrt(mx * mx + my * my + mz * mz);
      if (ml > 1e-9) { v[p + 6] = mx / ml; v[p + 7] = my / ml; v[p + 8] = mz / ml; }
    }
    g.warped = true;
    return g;
  }

  /* Turns one prepared round + its layout band into geometry. */
  function buildRoundBand(mode, round, band, index, tier) {
    var n = round.n;
    if (n <= 0) return null;
    var a0 = new Float64Array(n), aw = new Float64Array(n);
    var total = 0, j;
    for (j = 0; j < n; j++) total += round.wt[j];
    if (total <= 0) total = n;

    if (mode === 'rounds') {
      /* A stitch is a fixed amount of fabric, so on a non-circular ring its
         angular width has to follow ARC LENGTH — otherwise a granny square's
         corner stitches stretch and its side stitches bunch. */
      var Geo = geoOf();
      if (band.prof && Geo && Geo.arcSlices) {
        Geo.arcSlices(band.prof, round.wt, n, a0, aw);
      } else {
        var acc = 0;
        for (j = 0; j < n; j++) {
          var w = round.wt[j] / total * TAU;
          a0[j] = acc; aw[j] = w; acc += w;
        }
      }
      /* wave M (crochet 4): a row turned after rounds (DiagramGeo `openSlices`)
         covers only `sweep` of the circle, the open slice left empty, and is
         worked from the far end on every other row (the slices run backwards,
         as a rows sheet's do, so the done range and follow mode go with it). */
      if (band.turn) {
        var sw0 = band.sweep > 0 && band.sweep < 1 ? band.sweep : 1, span = sw0 * TAU;
        for (j = 0; j < n; j++) {
          a0[j] *= sw0; aw[j] *= sw0;
          if (band.turn < 0) { a0[j] = span - a0[j]; aw[j] = -aw[j]; }
        }
      }
      /* The scallop may not reach past the band's own edges (06 #6): on a
         round the geometry compressed the mid-row would otherwise sit below
         the bottom ring AND wider than it, which is the overhanging lip. */
      var dyAbs = Math.abs(band.yBot - band.yTop);
      var dipReach = Math.min(band.reach, DIP_SPAN * dyAbs / DIP);
      return withSlices(buildBand({
        n: n, a0: a0, aw: aw, amp: round.amp, col: round.col,
        jit: round.jit, keys: round.keys, descs: round.descs,
        tier: tier, hc: hClass(round.height), sdir: 1,
        rBase: [band.rTop, (band.rTop + band.rBot) / 2, band.rBot],
        drdt: band.rBot - band.rTop,
        yBase: [band.yTop, (band.yTop + band.yBot) / 2, band.yBot],
        dydt: band.yBot - band.yTop,
        zOff: 0,
        dipScale: dipReach * (band.yBot < band.yTop ? 1 : -1),
        anchorCol: 0,
        prof: band.prof || null,
        bumpAmp: bumpAmpOf(band, tier)
      }), a0, aw);
    }
    /* rows: a cylinder segment about a vertical axis behind the sheet, so
       world = ( r*sin(a), y, r*cos(a) - Rc ). The shared builder emits
       ( r*cos(A), y, r*sin(A) + zOff ), so A = PI/2 - a and zOff = -Rc.
       Slice 0 starts at the left on even rows and at the right on odd rows,
       which is the direction that row is worked — the in-progress row then
       fills from alternating ends with nothing but a draw-range change. */
    /* The row's extent comes from DiagramGeo: width = SUM of the stitch
       widths, and x0 from the part's anchor, so a shawl that increases at one
       edge only gets one straight edge instead of a symmetric wedge. */
    var Rc = band.Rc;
    var totalW = band.width > 0 ? band.width : n * SW;
    var left = band.x0 != null ? band.x0 : -totalW / 2;
    var rtl = (index & 1) === 1;
    // crochet rows stagger by a quarter stitch; knitted columns stack straight (wave H)
    var shift = round.knit ? 0 : (rtl ? 0.25 * SW : -0.25 * SW);
    var x = (rtl ? left + totalW : left) + shift;
    var HALF_PI = Math.PI / 2;
    for (j = 0; j < n; j++) {
      var sw = round.wt[j] / total * totalW;
      var dx = rtl ? -sw : sw;
      a0[j] = HALF_PI - x / Rc;
      aw[j] = -dx / Rc;
      x += dx;
    }
    return withSlices(buildBand({
      n: n, a0: a0, aw: aw, amp: round.amp, col: round.col,
      jit: round.jit, keys: round.keys, descs: round.descs,
      // a row is worked UPWARD: its base is the band's bottom edge (yBot)
      tier: tier, hc: hClass(round.height), sdir: -1,
      rBase: [Rc, Rc, Rc], drdt: 0,
      yBase: [band.yTop, (band.yTop + band.yBot) / 2, band.yBot],
      dydt: band.yBot - band.yTop,
      zOff: -Rc,
      dipScale: band.reach,
      anchorCol: 0,
      thick: THICK * SW
    }), a0, aw);
  }

  /* ============================================================ WebGL core */

  /* ---- live GL contexts, module-wide (05 #7) ----
     A page gets a small number of WebGL contexts (8–16 in Chrome) and past
     that the browser silently drops the OLDEST one. That is exactly how the ⤢
     viewer came up blank after a handful of opens: every open mounted a second
     context beside the stitch button's, viewer canvases were detached without
     their context ever being released, and a canvas whose context has been
     taken away can never be given another one. So every mount registers here;
     a new mount first reaps the records whose canvas has left the document, and
     past MAX_LIVE the oldest is released explicitly — with the host told about
     it through `onStatus` — instead of dying at random. */
  var LIVE = [];
  var MAX_LIVE = 3;

  function attached(c) {
    if (!c) return false;
    if (typeof c.isConnected === 'boolean') return c.isConnected;
    var doc = c.ownerDocument;
    return !!(doc && doc.body && doc.body.contains(c));
  }

  function reapContexts(keep) {
    var i, rec;
    for (i = LIVE.length - 1; i >= 0; i--) {
      rec = LIVE[i];
      if (rec === keep) continue;
      if (rec.dead || !attached(rec.canvas)) {
        LIVE.splice(i, 1);
        try { rec.release('detached'); } catch (e) { /* ignore */ }
      }
    }
    while (LIVE.length > MAX_LIVE) {
      rec = LIVE.shift();
      if (rec === keep) { LIVE.push(rec); break; }
      try { rec.release('evicted'); } catch (e) { /* ignore */ }
    }
  }

  function unregisterLive(rec) {
    var i = LIVE.indexOf(rec);
    if (i >= 0) LIVE.splice(i, 1);
  }

  var STATUS_MSG = {
    ok: '',
    unavailable: "Showing a simple outline — 3D isn't available on this device.",
    lost: "Showing a simple outline — 3D stopped and had to be released.",
    blank: "Showing a simple outline — 3D isn't available right now.",
    restored: '',
    // wave L: the maker chose it (or this phone measured too slow for 3D)
    simple: 'Showing the simple view. You can switch 3D back on in Settings.'
  };

  function createGL(canvas) {
    var attrs = {
      alpha: true, premultipliedAlpha: true, antialias: true,
      depth: true, stencil: false, preserveDrawingBuffer: false,
      powerPreference: 'default', failIfMajorPerformanceCaveat: false
    };
    var gl = null;
    try { gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); }
    catch (e) { gl = null; }
    return gl;
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('Diagram shader: ' + log);
    }
    return s;
  }

  function makeProgram(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aAnchor');
    gl.bindAttribLocation(p, 1, 'aOffset');
    gl.bindAttribLocation(p, 2, 'aNormal');
    gl.bindAttribLocation(p, 3, 'aColor');
    gl.bindAttribLocation(p, 4, 'aSlice');
    gl.bindAttribLocation(p, 5, 'aUV');
    gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      var log = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw new Error('Diagram program: ' + log);
    }
    return {
      program: p,
      u: {
        proj: gl.getUniformLocation(p, 'uProj'),
        view: gl.getUniformLocation(p, 'uView'),
        nrm: gl.getUniformLocation(p, 'uNormalMat'),
        animSlice: gl.getUniformLocation(p, 'uAnimSlice'),
        animScale: gl.getUniformLocation(p, 'uAnimScale'),
        wire: gl.getUniformLocation(p, 'uWire'),
        alpha: gl.getUniformLocation(p, 'uAlpha'),
        glow: gl.getUniformLocation(p, 'uGlow'),
        shadow: gl.getUniformLocation(p, 'uShadow'),
        flat: gl.getUniformLocation(p, 'uFlat'),
        glowColor: gl.getUniformLocation(p, 'uGlowColor'),
        rimColor: gl.getUniformLocation(p, 'uRimColor'),
        tint: gl.getUniformLocation(p, 'uTint'),
        tintMix: gl.getUniformLocation(p, 'uTintMix'),
        tex: gl.getUniformLocation(p, 'uTex'),
        seam: gl.getUniformLocation(p, 'uSeam'),
        texV: gl.getUniformLocation(p, 'uTexV'),
        ply: gl.getUniformLocation(p, 'uPly'),
        // wave K (K2)
        baked: gl.getUniformLocation(p, 'uBaked'),
        atlasA: gl.getUniformLocation(p, 'uAtlasA'),
        atlasN: gl.getUniformLocation(p, 'uAtlasN'),
        bakeU: gl.getUniformLocation(p, 'uBakeU'),
        bakeV: gl.getUniformLocation(p, 'uBakeV'),
        bakeR: gl.getUniformLocation(p, 'uBakeR'),
        bakeB: gl.getUniformLocation(p, 'uBakeB')
      }
    };
  }

  /* Wave K (K2): the bake. A flat piece's full-detail rows drawn face-on,
     orthographically, into a texture: pass 0 writes the albedo (the vertex
     colour, AO included, as sqrt of linear), pass 1 the sheet-space normal.
     uRect maps sheet x / y to the texture; uDy moves a row built once to
     every row that repeats it. */
  var BAKE_VERT = [
    'attribute vec3 aAnchor;',
    'attribute vec3 aOffset;',
    'attribute vec3 aNormal;',
    'attribute vec3 aColor;',
    'uniform vec4 uRect;',
    'uniform float uDy;',
    'uniform float uZs;',
    'varying vec3 vN;',
    'varying vec3 vC;',
    'void main() {',
    '  vec3 p = aAnchor + aOffset;',
    '  vN = aNormal; vC = aColor;',
    '  gl_Position = vec4((p.x - uRect.x) / uRect.y * 2.0 - 1.0, (p.y + uDy - uRect.z) / uRect.w * 2.0 - 1.0, -p.z * uZs, 1.0);',
    '}'
  ].join('\n');
  var BAKE_FRAG = [
    'precision mediump float;',
    'varying vec3 vN;',
    'varying vec3 vC;',
    'uniform float uMode;',
    'void main() {',
    '  if (uMode < 0.5) gl_FragColor = vec4(sqrt(clamp(vC, 0.0, 1.0)), 1.0);',
    '  else { vec3 n = normalize(vN); if (n.z < 0.0) n = -n; gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }',
    '}'
  ].join('\n');
  function makeBakeProgram(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, BAKE_VERT);
    var fs = compile(gl, gl.FRAGMENT_SHADER, BAKE_FRAG);
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aAnchor');
    gl.bindAttribLocation(p, 1, 'aOffset');
    gl.bindAttribLocation(p, 2, 'aNormal');
    gl.bindAttribLocation(p, 3, 'aColor');
    gl.linkProgram(p);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
    return {
      program: p,
      u: { rect: gl.getUniformLocation(p, 'uRect'), dy: gl.getUniformLocation(p, 'uDy'),
        zs: gl.getUniformLocation(p, 'uZs'), mode: gl.getUniformLocation(p, 'uMode') }
    };
  }
  var BAKE_PX = 4;           // texels per sheet unit at least: 4 a stitch (the proposal's figure)
  var BAKE_MAX = 1024;       // texture side cap
  var BAKE_TIER = 1;         // 'mid' relief: the V, rib, cable strands, eyelets
  var BAKE_STEP_MS = 8;      // bake work per frame, off the tap path

  /* ================================================================= mount */

  function mount(canvas, options) {
    if (!canvas) throw new Error('Diagram.mount: canvas required');
    var opts = options || {};
    // wave L: this device's quality tier (the host's choice, else the measured one)
    var qTier = QUALITY[opts.quality] ? opts.quality : ((qualityRead() || {}).tier || 'high');

    var state = {
      quality: qTier,
      q: QUALITY[qTier],
      bench: null,
      canvas: canvas,
      palette: {},
      reducedMotion: !!opts.reducedMotion,
      interactive: !!opts.interactive,
      model: normalizeModel(null),
      /* Which frame this canvas is: 'button' (the bounded clamp inside the
         stitch button), 'viewer' (the ⤢ sheet) or 'gallery' (a review card).
         `DiagramGeo.fit` owns what each one means; the renderer only says
         which one it is, and whether the piece is finished — a finished piece
         is letterboxed honestly instead of being over-scaled to fill the
         height with the worked row centred (07 finding 2). 'button' is the
         default, as it is in `DiagramGeo.fit`, so a host that says nothing
         keeps the counting behaviour it has always had. */
      fitPurpose: opts.fitPurpose === 'viewer' || opts.fitPurpose === 'gallery' ? opts.fitPurpose : 'button',
      fitFinished: !!opts.finished,
      chunks: [],          // per band GPU chunk
      capChunk: null,
      botChunk: null,      // the gathered close at the bottom, when there is one
      botHash: 0,
      botBand: -1,
      shadowChunk: null,
      shadowHash: 0,
      shadowFade: 0,
      hashes: [],
      bands: [],
      geo: null,
      fitClamp: '',
      destroyed: false,
      gl: null,
      prog: null,
      fallback2d: null,
      dpr: 1,
      w: 0, h: 0,
      /* CSS-pixel margins the piece must keep clear: the stitch button's
         number and pills live there (02 #16 / 05 #1). The fit box shrinks to
         what is left and the projection shifts so the piece is centred in it,
         rather than behind the caption. */
      insets: {
        top: Math.max(0, (opts.safeInsets && opts.safeInsets.top) || 0),
        right: Math.max(0, (opts.safeInsets && opts.safeInsets.right) || 0),
        bottom: Math.max(0, (opts.safeInsets && opts.safeInsets.bottom) || 0),
        left: Math.max(0, (opts.safeInsets && opts.safeInsets.left) || 0)
      },
      lost: false,          // the GL context went away and has not come back
      /* 'init' until the first frame proves one way or the other, so a host
         that put a fallback message up is always told when the piece is
         actually on screen again. */
      status: 'init',
      onStatus: typeof opts.onStatus === 'function' ? opts.onStatus : null,
      tex: 1,               // stitch-texture strength for this frame (LOD)
      lod: 0,               // relief tier the chunks were built at (LOD_TIERS)
      lodPx: 0,             // the stitch size that tier was picked for
      lodSwitches: 0,       // how many times a frame rebuilt for a new tier
      // camera
      yaw: -0.35, pitch: PITCH,
      spinVel: 0,
      /* Follow on the bend (wave K): the tilt on screen (rotation vector and
         centre, see followTilt), the one it is easing to, and the band
         extents seen through that target tilt (the fit reads those). */
      tiltV: [0, 0, 0], tiltC: [0, 0, 0], tiltAnim: null,
      tiltTo: null, tiltExt: null, tiltBand: -1,
      bakes: [], bakeProg: null, bakeMs: 0, noBake: opts.bake === false || !QUALITY[qTier].bake,
      /* Follow mode (wave F): the piece turns with the taps instead of on a
         clock. `followAnim` eases the yaw to the stitch being worked;
         `followKey` is what the last sync followed (round, row, done, count),
         so a push that did not move the count (a palette change, a resize)
         never pulls back a piece the user has just spun (`userTurned`).
         Rows mode slides the sheet instead (`panX`, a world-x offset applied
         before the rotation). */
      follow: !!opts.follow,
      followAnim: null,
      followKey: null,
      followYaw: null,
      userTurned: false,
      panX: 0,
      panAnim: null,
      zoom: 1,
      userPitch: 0,
      pauseUntil: 0,
      fit: { scale: 1, cx: 0, cy: 0, cz: 0 },
      fitFrom: { scale: 1, cx: 0, cy: 0, cz: 0 },
      fitTo: { scale: 1, cx: 0, cy: 0, cz: 0 },
      fitT0: 0,
      anim: null,
      glowAnim: null,
      rafId: 0,
      running: false,
      lastT: 0,
      dirty: true,
      // stats
      stats: { fps: 0, frameMs: 0, submitMs: 0, buildMs: 0, triangles: 0,
        drawCalls: 0, chunks: 0, verts: 0 },
      frameAcc: 0, frameN: 0, fpsT0: 0, fpsFrames: 0,
      // real frame time: the rAF delta while something is actually animating
      deltaAcc: 0, deltaN: 0, lastDrawT: 0
    };

    var proj = mat4(), view = mat4();
    var nrm = new Float32Array(9);

    setPalette(opts.palette);

    /* --------------------------------------------------------- palette */
    function setPalette(p) {
      var pal = {};
      var src = p || {};
      pal.ghost = src.ghost || DEFAULT_PALETTE.ghost;
      pal.ink = src.ink || DEFAULT_PALETTE.ink;
      pal.glow = src.glow || DEFAULT_PALETTE.glow;
      pal.alert = src.alert || DEFAULT_PALETTE.alert;
      pal.bg = src.bg || DEFAULT_PALETTE.bg;
      state.palette = pal;
      state.ghostLin = linearOf(pal.ghost, '#ffffff');
      /* THE RENDERER OWNS GHOST ALPHA (02 #1). The host used to pass
         rgba(--text, 0.35) and pass 2 multiplied it by GHOST_ALPHA again, so
         future rounds composed to 0.070 and were invisible in the app while
         the test page — which passes an opaque white — looked right. Any alpha
         on the supplied colour is dropped here; GHOST_ALPHA / PENDING_ALPHA are
         the only multiplication. */
      state.ghostLin = [state.ghostLin[0], state.ghostLin[1], state.ghostLin[2], 1];
      state.glowLin = linearOf(pal.glow, '#fff4c4');
      state.alertLin = linearOf(pal.alert, DEFAULT_PALETTE.alert);
      var g = state.glowLin;
      // rim: mostly white, warmed by the glow colour
      state.rimLin = [lerp(1, g[0], 0.35), lerp(1, g[1], 0.35), lerp(1, g[2], 0.35)];
      state.dirty = true;
      kick();
    }

    /* ------------------------------------------------------- GL lifecycle */

    function initGL() {
      // wave L: "Use the simple view": no WebGL at all, the flat outline
      if (state.q && state.q.flat) { state.gl = null; state.fallback2d = canvas.getContext('2d'); return false; }
      var gl = createGL(canvas);
      if (!gl) { state.gl = null; state.fallback2d = canvas.getContext('2d'); return false; }
      state.gl = gl;
      try { state.prog = makeProgram(gl); }
      catch (e) {
        if (global.console) global.console.warn(e.message);
        state.gl = null;
        state.fallback2d = canvas.getContext('2d');
        return false;
      }
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      return true;
    }

    function disposeChunks() {
      var gl = state.gl;
      if (gl) {
        for (var i = 0; i < state.chunks.length; i++) freeChunk(state.chunks[i]);
        freeChunk(state.capChunk);
        freeChunk(state.botChunk);
        freeChunk(state.shadowChunk);
      }
      state.chunks = [];
      state.capChunk = null;
      state.botChunk = null;
      state.botHash = 0;
      state.botBand = -1;
      state.shadowChunk = null;
      state.shadowHash = 0;
      state.hashes = [];
    }

    function freeChunk(c) {
      if (!c || !state.gl) return;
      var gl = state.gl;
      if (c.vbo) gl.deleteBuffer(c.vbo);
      if (c.tbo) gl.deleteBuffer(c.tbo);
      if (c.lbo) gl.deleteBuffer(c.lbo);
      if (c.rbo) gl.deleteBuffer(c.rbo);
    }

    function uploadChunk(geo, prev) {
      var gl = state.gl;
      var c = prev || {};
      if (!c.vbo) {
        c.vbo = gl.createBuffer(); c.tbo = gl.createBuffer();
        c.lbo = gl.createBuffer(); c.rbo = gl.createBuffer();
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, geo.verts, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.tbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.tri, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.lbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.lin, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.rbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.ring || geo.lin, gl.STATIC_DRAW);
      c.n = geo.n;
      c.isCap = !!geo.isCap;
      c.tps = geo.tps != null ? geo.tps : TIDX;     // triangle indices per slice
      c.lps = geo.lps != null ? geo.lps : LIDX;     // line indices per slice
      c.gps = geo.gps != null ? geo.gps : GIDX;     // ghost-ring indices per slice
      c.triCount = geo.triCount != null ? geo.triCount : geo.n * c.tps;
      c.linCount = geo.linCount != null ? geo.linCount : geo.n * c.lps;
      c.ringCount = geo.ringCount != null ? geo.ringCount : geo.n * c.gps;
      c.verts = geo.verts.length / FLOATS;
      c.holes = geo.holes || 0;
      c.tier = geo.tier || 0;
      c.a0 = geo.a0 || null;     // slice layout, for follow mode
      c.aw = geo.aw || null;
      return c;
    }

    /* ---------------------------------------------------------- geometry */

    function rebuild(model, forceTier) {
      state.stats.rebuilds = (state.stats.rebuilds || 0) + 1;   // wave K: setDone must never add to this
      var t0 = now();
      var mode = model.mode;
      var rounds = model.rounds;
      var geo = model.geo || geoLayout({ mode: mode, rounds: [] });
      var bands = geo.bands || [];
      state.bands = bands;
      state.geo = geo;
      /* what the per-band bump ceiling actually came out as, so getStats can
         report the numbers 06 #6 is about instead of the constant */
      var bLo = Infinity, bHi = -Infinity;
      for (var bi = 0; bi < bands.length; bi++) {
        if (!bands[bi] || !rounds[bi] || rounds[bi].count <= 0) continue;
        var ba = mode === 'rounds' ? bumpAmpOf(bands[bi], state.lod) : BUMP * SW;
        if (ba < bLo) bLo = ba;
        if (ba > bHi) bHi = ba;
      }
      state.bumpLo = bLo === Infinity ? 0 : bLo;
      state.bumpHi = bHi === -Infinity ? 0 : bHi;

      var gl = state.gl;
      var i;
      if (!gl) { state.stats.buildMs = now() - t0; return; }

      /* The relief tier. A frame that finds the stitch size has moved into
         another tier passes it in; otherwise it is picked here from the fit
         this model is about to get, so the first frame is already right. */
      var tier = forceTier;
      if (tier == null) {
        var fitNow = computeFit();
        state.lodPx = stitchPxAt(fitNow.scale);
        tier = lodFor(state.lodPx, state.lod, state.fitPurpose, rounds, mode === 'rows', bands, state.q);
      }
      if (tier !== state.lod) state.hashes = [];
      state.lod = tier;
      // the bump range getStats reports, at the tier actually built
      bLo = Infinity; bHi = -Infinity;
      for (bi = 0; bi < bands.length; bi++) {
        if (!bands[bi] || !rounds[bi] || rounds[bi].count <= 0) continue;
        ba = mode === 'rounds' ? bumpAmpOf(bands[bi], tier) : BUMP * SW;
        if (ba < bLo) bLo = ba;
        if (ba > bHi) bHi = ba;
      }
      state.bumpLo = bLo === Infinity ? 0 : bLo;
      state.bumpHi = bHi === -Infinity ? 0 : bHi;

      // drop chunks beyond the current round count
      for (i = rounds.length; i < state.chunks.length; i++) freeChunk(state.chunks[i]);
      state.chunks.length = rounds.length;
      state.hashes.length = rounds.length;

      var built = 0;
      for (i = 0; i < rounds.length; i++) {
        var r = rounds[i];
        var b = bands[i];
        if (!b) { freeChunk(state.chunks[i]); state.chunks[i] = null; state.hashes[i] = 0; continue; }
        // wave K (K1): a band of the whole piece carries its piece's mode, index and warp
        var bmode = b.pmode || mode, bidx = b.pindex != null ? b.pindex : i, bwarp = b.pwarp || geo.warp;
        var h = r.hash;
        h = hashNum(h, b.rTop * 97); h = hashNum(h, b.rBot * 97);
        h = hashNum(h, b.yTop * 97); h = hashNum(h, b.yBot * 97);
        h = hashNum(h, bmode === 'rows' ? 2 : 1);
        h = hashNum(h, bidx & 1);
        // the cross-section class, so a ring that becomes a polygon rebuilds
        h = hashNum(h, b.sig || 0);
        h = hashNum(h, (b.x0 || 0) * 97);
        h = hashNum(h, tier + 11);
        // wave H: a knitted piece bent at the heel, or a row field / chevron
        if (b.warpSig) h = hashNum(h, b.warpSig);
        // wave M: a turned row's open slice and its direction
        if (b.turn) h = hashNum(h, (b.sweep || 1) * 9973 + b.turn * 7);
        if (state.hashes[i] === h && state.chunks[i]) continue;
        /* NOT `geo`: `var` is function-scoped, so the old name overwrote the
           layout `geo` above with this band's mesh — and a last round that
           builds nothing (the count-less working round the model appends past
           the end of a finished piece) left it null, so `geo.closedTop` below
           threw and setModel died before it ever applied the fit. The viewer
           then drew every finished amigurumi at scale 1, spilling off frame. */
        var bandGeo = buildRoundBand(bmode, r, b, bidx, tier);
        if (bandGeo && bwarp) warpGeo(bandGeo, bwarp, b);
        if (!bandGeo) { freeChunk(state.chunks[i]); state.chunks[i] = null; state.hashes[i] = h; continue; }
        state.chunks[i] = uploadChunk(bandGeo, state.chunks[i]);
        state.hashes[i] = h;
        built++;
      }

      /* The cap. 04 defect D: the old condition was `rounds[0].count > 0` —
         the comment said "magic ring", the code said "has any stitches", so
         every sock, cuff, sleeve and muzzle grew a spike. DiagramGeo decides
         now, from Model.shape.start. A piece that decreases to a handful of
         stitches and stops is gathered shut at the bottom as well. */
      /* Orientation: `geo.closedTop` / `closedBottom` always describe the
         ROUND-1 end and the LAST-round end of the fabric (the geometry leaves
         them unswapped on purpose). A piece worked bottom-up is laid out
         with round 1 at the bottom, so the round-1 cap then points DOWN and
         the last-round cap points UP; the band each cap sits on never moves. */
      var flip = !!geo.upsideDown;
      state.flipped = flip;
      if (mode === 'rounds' && rounds.length && geo.closedTop && bands[0] && rounds[0].count > 0) {
        var c0 = rounds[0];
        var capCol = [c0.col[0], c0.col[1], c0.col[2]];
        var capHash = hashNum(hashNum(hashNum(c0.hash, bands[0].rTop * 997), capCol[0] * 255), flip ? 3 : 5);
        if (bands[0].warpSig) capHash = hashNum(capHash, bands[0].warpSig);
        if (state.capHash !== capHash || !state.capChunk) {
          var capGeo = buildCap(bands[0].rTop, bands[0].yTop, capCol, flip ? -1 : 1);
          if (geo.warp) warpGeo(capGeo, geo.warp, null);
          state.capChunk = uploadChunk(capGeo, state.capChunk);
          state.capHash = capHash;
          built++;
        }
      } else if (state.capChunk) {
        freeChunk(state.capChunk); state.capChunk = null; state.capHash = 0;
      }

      var lastSolid = -1;
      for (i = rounds.length - 1; i >= 0; i--) {
        if (rounds[i].count > 0) { lastSolid = i; break; }
      }
      if (mode === 'rounds' && geo.closedBottom && lastSolid >= 0 && bands[lastSolid]) {
        var cN = rounds[lastSolid];
        var bN = bands[lastSolid];
        var botCol = [cN.col[0], cN.col[1], cN.col[2]];
        var botHash = hashNum(hashNum(hashNum(cN.hash, bN.rBot * 991), lastSolid * 7 + 1), flip ? 3 : 5);
        if (bN.warpSig) botHash = hashNum(botHash, bN.warpSig);
        if (state.botHash !== botHash || !state.botChunk) {
          var botGeo = buildCap(bN.rBot, bN.yBot, botCol, flip ? 1 : -1);
          if (geo.warp) warpGeo(botGeo, geo.warp, null);
          state.botChunk = uploadChunk(botGeo, state.botChunk);
          state.botHash = botHash;
          built++;
        }
        state.botBand = lastSolid;
      } else if (state.botChunk) {
        freeChunk(state.botChunk); state.botChunk = null; state.botHash = 0; state.botBand = -1;
      }

      /* contact shadow: a disc just under the lowest band, no wider than the
         fitted radius so it can never be clipped by the canvas edge */
      /* Contact shadow. The plane it lies on is the bottom of the piece as
         planned — the ghost cage reaches down to it — and its radius is the
         widest fabric that actually exists. A piece two rounds in is nowhere
         near that plane, so the shadow fades in as the work grows down to it
         rather than hanging under a speck. */
      var aY0 = Infinity, aY1 = -Infinity, aR = 0;
      var sY0 = Infinity, sR = 0, sAny = false;
      for (i = 0; i < rounds.length; i++) {
        if (!bandExtent(i, _ext, true)) continue;
        if (_ext.rad > aR) aR = _ext.rad;
        if (_ext.ymin < aY0) aY0 = _ext.ymin;
        if (_ext.ymax > aY1) aY1 = _ext.ymax;
        if (!rounds[i].ghost && rounds[i].doneSlices > 0) {
          sAny = true;
          if (_ext.rad > sR) sR = _ext.rad;
          if (_ext.ymin < sY0) sY0 = _ext.ymin;
        }
      }
      if (sAny && aR > 0 && aY1 > aY0) {
        var grown = (aY1 - sY0) / (aY1 - aY0);
        state.shadowFade = smoothstep(0.45, 0.92, grown);
        var shR = clamp(sR * SHADOW_SPREAD, aR * 0.35, aR);
        var shY = aY0 - SHADOW_GAP * SW;
        var sh = hashNum(hashNum(2166136261, shR * 97), shY * 97);
        if (state.shadowHash !== sh || !state.shadowChunk) {
          state.shadowChunk = uploadChunk(buildShadow(shR, shY), state.shadowChunk);
          state.shadowHash = sh;
          built++;
        }
      } else {
        state.shadowFade = 0;
      }

      var stat = state.stats;
      stat.chunks = rounds.length;
      stat.buildMs = now() - t0;
      stat.rebuilt = built;
      var vtot = 0;
      var holes = 0;
      for (i = 0; i < state.chunks.length; i++) {
        if (!state.chunks[i]) continue;
        vtot += state.chunks[i].verts;
        holes += state.chunks[i].holes || 0;
      }
      stat.holes = holes;
      stat.verts = vtot;
    }

    /* -------------------------------------------------------------- fit */

    /* Worst-case extent of one band under rotation: a radius about the
       vertical axis plus a y range. Shared by the fit and the ghost fade. */
    function bandExtent(i, out, upright) {
      var r = state.model.rounds[i], b = state.bands[i];
      if (!b || !r || r.count <= 0) return null;
      /* wave H: a warped knitted band carries its own extent (DiagramGeo
         measured it through the warp, caps included in the margin) */
      if (b.ext) {
        var marg = state.model.mode === 'rows' ? THICK * SW
          : bumpAmpOf(b, 1) * Math.max(1, r.reliefPeak || 1);
        var capR = (i === 0 && state.capChunk) || (i === state.botBand && state.botChunk)
          ? Math.max(Math.abs(b.rTop), Math.abs(b.rBot)) * 0.55 : 0;
        // wave K: seen through follow mode's tilt when one is set
        var ex = (!upright && state.tiltExt && state.tiltExt[i]) || b.ext;
        // a bent piece reaches out sideways (a foot), where perspective swells
        // the near side of the tube at the frame's edge: keep 8% more room
        out.rad = ex.rad * WARP_FIT_PAD + marg + capR;
        out.ymin = ex.ymin - marg - capR;
        out.ymax = ex.ymax + marg + capR;
        return out;
      }
      if (state.model.mode === 'rows') {
        var w = b.width > 0 ? b.width : r.n * SW;
        var x0 = b.x0 != null ? b.x0 : -w / 2;
        out.rad = Math.max(Math.abs(x0), Math.abs(x0 + w)) + THICK * SW;
      } else {
        // the same per-band bump the builder used, so the fit neither clips the
        // fabric nor reserves 0.20 of margin a tiny round no longer needs
        // (a bobble / puff / front-post round stands further out than a V)
        out.rad = (b.radMax > 0 ? b.radMax : Math.max(b.rTop, b.rBot)) +
          bumpAmpOf(b, 1) * Math.max(1, r.reliefPeak || 1);
      }
      out.ymin = Math.min(b.yTop, b.yBot);
      out.ymax = Math.max(b.yTop, b.yBot);
      // the caps are geometry too, and the fit must not clip them
      // (a bottom-up piece has its round-1 cap pointing down and its last cap up)
      if (i === 0 && state.capChunk) {
        if (state.flipped) out.ymin -= Math.abs(b.rTop) * 0.55; else out.ymax += Math.abs(b.rTop) * 0.55;
      }
      if (i === state.botBand && state.botChunk) {
        if (state.flipped) out.ymax += Math.abs(b.rBot) * 0.55; else out.ymin -= Math.abs(b.rBot) * 0.55;
      }
      return out;
    }

    var _ext = { rad: 0, ymin: 0, ymax: 0 };
    var _half = { w: 1, h: 1, cp: 1, sp: 0, scale: 1, cy: 0 };
    var _box = { fw: 1, fh: 1, ndcX: 0, ndcY: 0 };

    /* The fraction of the canvas the piece may use, and where the centre of
       that free area sits in NDC. Everything else about the camera is
       unchanged, so a host that passes no insets renders exactly as before. */
    function insetBox() {
      var cssW = state.dpr > 0 ? state.w / state.dpr : state.w;
      var cssH = state.dpr > 0 ? state.h / state.dpr : state.h;
      _box.fw = 1; _box.fh = 1; _box.ndcX = 0; _box.ndcY = 0;
      if (!(cssW > 0) || !(cssH > 0)) return _box;
      var ins = state.insets;
      // never let the insets squeeze the piece below a third of the canvas
      var l = clamp(ins.left || 0, 0, cssW * 0.5);
      var r = clamp(ins.right || 0, 0, cssW * 0.5);
      var tp = clamp(ins.top || 0, 0, cssH * 0.5);
      var b = clamp(ins.bottom || 0, 0, cssH * 0.5);
      if (l + r > cssW * 0.66) { var kx = cssW * 0.66 / (l + r); l *= kx; r *= kx; }
      if (tp + b > cssH * 0.66) { var ky = cssH * 0.66 / (tp + b); tp *= ky; b *= ky; }
      _box.fw = (cssW - l - r) / cssW;
      _box.fh = (cssH - tp - b) / cssH;
      _box.ndcX = (l - r) / cssW;
      _box.ndcY = (b - tp) / cssH;
      return _box;
    }

    function setSafeInsets(ins) {
      var s = ins || {};
      var cur = state.insets;
      var t = Math.max(0, s.top || 0), r = Math.max(0, s.right || 0);
      var b = Math.max(0, s.bottom || 0), l = Math.max(0, s.left || 0);
      if (cur.top === t && cur.right === r && cur.bottom === b && cur.left === l) return;
      state.insets = { top: t, right: r, bottom: b, left: l };
      applyFit(computeFit(), false);
      kick();
    }

    /* Refreshed once per frame; frameFade then costs a handful of multiplies. */
    function updateFrameMetrics() {
      var box = insetBox();
      _half.h = CAM_DIST * Math.tan(FOV / 2) * box.fh;
      _half.w = CAM_DIST * Math.tan(FOV / 2) * (state.h > 0 ? state.w / state.h : 1) * box.fw;
      var pitch = state.pitch + state.userPitch;
      _half.cp = Math.cos(pitch);
      _half.sp = Math.abs(Math.sin(pitch));
      _half.scale = state.fit.scale * state.zoom;
      _half.cy = state.fit.cy;
    }

    /* 1 - how far past the canvas edge this band reaches; ghosts fade out over
       the last 8% so nothing is ever drawn clipped. */
    function frameFade(i) {
      if (!bandExtent(i, _ext)) return 0;
      var s = _half.scale;
      var hx = _ext.rad * s;
      var hy = Math.max(Math.abs(_ext.ymax - _half.cy), Math.abs(_ext.ymin - _half.cy)) * s * _half.cp +
        _ext.rad * s * _half.sp;
      var f = Math.max(hx / _half.w, hy / _half.h);
      return 1 - smoothstep(FIT_MARGIN, 1.0, f);
    }

    function computeFit() {
      var rounds = state.model.rounds;
      var sR = 0, sYmin = Infinity, sYmax = -Infinity, sAny = false;
      var aR = 0, aYmin = Infinity, aYmax = -Infinity, aAny = false;
      for (var i = 0; i < rounds.length; i++) {
        if (!bandExtent(i, _ext)) continue;
        aAny = true;
        aR = Math.max(aR, _ext.rad);
        aYmin = Math.min(aYmin, _ext.ymin); aYmax = Math.max(aYmax, _ext.ymax);
        if (!rounds[i].ghost && rounds[i].doneSlices > 0) {
          sAny = true;
          sR = Math.max(sR, _ext.rad);
          sYmin = Math.min(sYmin, _ext.ymin); sYmax = Math.max(sYmax, _ext.ymax);
        }
      }
      if (!aAny) return { scale: 1, cx: 0, cy: 0, cz: 0 };
      if (!sAny) { sR = aR; sYmin = aYmin; sYmax = aYmax; }

      var aspect = state.h > 0 ? state.w / state.h : 1;
      var box = insetBox();
      var halfH = CAM_DIST * Math.tan(FOV / 2) * FIT_MARGIN * box.fh;
      var halfW = CAM_DIST * Math.tan(FOV / 2) * FIT_MARGIN * aspect * box.fw;
      var cp = Math.cos(state.pitch), sp = Math.abs(Math.sin(state.pitch));

      /* y of the round being worked, so a clamped wide sheet stays centred on
         the row the user is actually counting.
         There is no row being counted on a FINISHED piece — the model's
         `current` is then the working round the builder appends past the end,
         which sits above the fabric and dragged the whole sheet down the frame
         (07 finding 2 / #7) — and in the button the sheet is centred in the
         free area rather than following the count at all. In both cases the
         geometry is asked for a fit with no current row. */
      var curY = null;
      var cb = state.bands[clamp(state.model.current, 0, Math.max(0, state.bands.length - 1))];
      // (wave K: seen through follow mode's tilt when one is set)
      var cbx = cb ? ((state.tiltExt && state.tiltExt[clamp(state.model.current, 0, Math.max(0, state.bands.length - 1))]) || cb.ext) : null;
      if (cb) curY = cbx ? (cbx.ymin + cbx.ymax) / 2 : (cb.yTop + cb.yBot) / 2;
      if (state.fitFinished || state.fitPurpose === 'button') curY = null;

      /* DiagramGeo.fit owns the two clamps: (a) a 42-round tail fits by height
         but must keep a visible silhouette, (b) a 405-stitch row must not be
         fitted to a hairline — it overflows sideways with the worked row
         centred. The renderer's job is to consume the answer honestly,
         including `clamp` and `cy`, instead of re-deriving either. */
      function geoFit(rad, ymin, ymax) {
        var Geo = geoOf();
        var spec = { rad: rad, ymin: ymin, ymax: ymax, halfW: halfW, halfH: halfH,
          cp: cp, sp: sp, curY: curY, mode: state.model.mode,
          purpose: state.fitPurpose, finished: !!state.fitFinished };
        var f = null;
        if (Geo && Geo.fit) {
          try { f = Geo.fit(spec); } catch (e) { f = null; }
        }
        if (!f || !(f.scale > 0)) {
          var hy = (ymax - ymin) / 2;
          f = { scale: Math.min(halfW / Math.max(rad, 1e-4),
            halfH / Math.max(hy * cp + rad * sp, 1e-4)), base: 0, clamp: '',
            cy: (ymin + ymax) / 2 };
        }
        return f;
      }
      /* Baseline: the WHOLE model (solids + ghosts) fits with the 8% margin.
         The minimum size guaranteed to the solid part then ramps with
         progress, so a piece two stitches in is framed as the plan it will
         become rather than as a speck inside an oversized cage. Once the
         floor does start to bite, ghost rounds pushed past the canvas edge
         fade out (see frameFade) instead of being drawn clipped. */
      var allH = aYmax - aYmin;
      var progress = allH > 1e-6 ? clamp((sYmax - sYmin) / allH, 0, 1) : 1;
      var floor = GHOST_FLOOR * smoothstep(FLOOR_FROM, FLOOR_TO, progress);

      var allFit = geoFit(aR, aYmin, aYmax);
      var solidFit = geoFit(sR, sYmin, sYmax);
      var floorScale = solidFit.scale * floor;
      var scale = Math.max(allFit.scale, floorScale);
      var k = allFit.scale > 0 ? clamp((scale / allFit.scale - 1) * 2, 0, 1) : 0;
      var cy = lerp(allFit.cy, (sYmin + sYmax) / 2, k);
      /* A sheet the geometry clamped by height overflows sideways on purpose,
         and the one thing that must stay on screen is the row being counted —
         so the ghost floor is not allowed to drag the centre off it. `curY` is
         already null when there is no row to follow (finished, or the button). */
      if (allFit.clamp === 'height' && curY != null) cy = curY;
      state.fitClamp = floorScale > allFit.scale
        ? (allFit.clamp ? allFit.clamp + '+solid' : 'solid')
        : (allFit.clamp || '');
      return { scale: scale, cx: 0, cy: cy, cz: 0 };
    }

    /* Device px one stitch (SW) spans at a given fit scale and the current
       zoom. 0 until the canvas has a size. */
    function stitchPxAt(scale) {
      if (!(state.h > 0) || !(scale > 0)) return 0;
      return SW * scale * state.zoom * state.h / (2 * CAM_DIST * Math.tan(FOV / 2));
    }

    function applyFit(target, immediate) {
      var f = state.fit;
      if (immediate || (Math.abs(target.scale - f.scale) < 1e-4 && Math.abs(target.cy - f.cy) < 1e-3)) {
        state.fit = { scale: target.scale, cx: target.cx, cy: target.cy, cz: target.cz };
        state.fitTo = state.fit;
        state.fitT0 = 0;
        return;
      }
      state.fitFrom = { scale: f.scale, cx: f.cx, cy: f.cy, cz: f.cz };
      state.fitTo = target;
      state.fitT0 = now();
    }

    function tickFit(t) {
      if (!state.fitT0) return false;
      var u = clamp((t - state.fitT0) / FIT_EASE, 0, 1);
      var e = easeOutCubic(u);
      var a = state.fitFrom, b = state.fitTo;
      state.fit = {
        scale: lerp(a.scale, b.scale, e),
        cx: lerp(a.cx, b.cx, e),
        cy: lerp(a.cy, b.cy, e),
        cz: lerp(a.cz, b.cz, e)
      };
      if (u >= 1) { state.fitT0 = 0; return false; }
      return true;
    }

    /* ------------------------------------------------------------ render */

    function buildView() {
      var s = state.fit.scale * state.zoom;
      var R = cameraRot(state.yaw, state.pitch + state.userPitch, _rot);
      var r00 = R[0], r01 = R[1], r02 = R[2];
      var r10 = R[3], r11 = R[4], r12 = R[5];
      var r20 = R[6], r21 = R[7], r22 = R[8];

      // panX: rows-mode follow slides the sheet along world x (see followPan)
      var cx = state.fit.cx + state.panX, ccy = state.fit.cy, ccz = state.fit.cz;
      /* wave K: follow mode's tilt. view = cam · T with T(p) = Rt·(p − c),
         and the fit's centre (in the tilted frame) taken back to the model's:
         c + Rtᵀ·centre. */
      var tv = state.tiltV;
      if (tv[0] || tv[1] || tv[2] || state.tiltC[0] || state.tiltC[1] || state.tiltC[2]) {
        var Rt = rotVec(tv, _tiltM);
        var q00 = r00 * Rt[0] + r01 * Rt[3] + r02 * Rt[6], q01 = r00 * Rt[1] + r01 * Rt[4] + r02 * Rt[7], q02 = r00 * Rt[2] + r01 * Rt[5] + r02 * Rt[8];
        var q10 = r10 * Rt[0] + r11 * Rt[3] + r12 * Rt[6], q11 = r10 * Rt[1] + r11 * Rt[4] + r12 * Rt[7], q12 = r10 * Rt[2] + r11 * Rt[5] + r12 * Rt[8];
        var q20 = r20 * Rt[0] + r21 * Rt[3] + r22 * Rt[6], q21 = r20 * Rt[1] + r21 * Rt[4] + r22 * Rt[7], q22 = r20 * Rt[2] + r21 * Rt[5] + r22 * Rt[8];
        var mx = state.tiltC[0] + Rt[0] * cx + Rt[3] * ccy + Rt[6] * ccz;
        var my = state.tiltC[1] + Rt[1] * cx + Rt[4] * ccy + Rt[7] * ccz;
        var mz = state.tiltC[2] + Rt[2] * cx + Rt[5] * ccy + Rt[8] * ccz;
        r00 = q00; r01 = q01; r02 = q02; r10 = q10; r11 = q11; r12 = q12; r20 = q20; r21 = q21; r22 = q22;
        cx = mx; ccy = my; ccz = mz;
      }
      // view = T(0,0,-d) * R * S(s) * T(-c)
      var m = view;
      m[0] = r00 * s; m[1] = r10 * s; m[2] = r20 * s; m[3] = 0;
      m[4] = r01 * s; m[5] = r11 * s; m[6] = r21 * s; m[7] = 0;
      m[8] = r02 * s; m[9] = r12 * s; m[10] = r22 * s; m[11] = 0;
      var tx = -(r00 * cx + r01 * ccy + r02 * ccz) * s;
      var ty = -(r10 * cx + r11 * ccy + r12 * ccz) * s;
      var tz = -(r20 * cx + r21 * ccy + r22 * ccz) * s;
      m[12] = tx; m[13] = ty; m[14] = tz - CAM_DIST; m[15] = 1;

      nrm[0] = r00; nrm[1] = r10; nrm[2] = r20;
      nrm[3] = r01; nrm[4] = r11; nrm[5] = r21;
      nrm[6] = r02; nrm[7] = r12; nrm[8] = r22;
    }

    var ATTRS = [
      { loc: 0, size: 3, off: 0 },
      { loc: 1, size: 3, off: 12 },
      { loc: 2, size: 3, off: 24 },
      { loc: 3, size: 3, off: 36 },
      { loc: 4, size: 1, off: 48 },
      { loc: 5, size: 2, off: 52 }
    ];

    function bindChunk(gl, c) {
      gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo);
      for (var i = 0; i < ATTRS.length; i++) {
        var a = ATTRS[i];
        gl.vertexAttribPointer(a.loc, a.size, gl.FLOAT, false, FLOATS * 4, a.off);
      }
    }

    function render(t) {
      var gl = state.gl;
      if (!gl) { render2d(); return; }
      if (state.w <= 0 || state.h <= 0) return;
      var t0 = now();
      var prog = state.prog, u = prog.u;

      gl.viewport(0, 0, state.w, state.h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog.program);

      perspective(proj, FOV, state.h > 0 ? state.w / state.h : 1, 0.5, CAM_DIST * 6);
      buildView();
      updateFrameMetrics();
      /* Shift the whole projection so the piece sits in the middle of the free
         area rather than in the middle of the canvas. clip.w = -z here, so
         proj[8] / proj[9] add a constant NDC offset at any depth. */
      var box = insetBox();
      proj[8] = -box.ndcX;
      proj[9] = -box.ndcY;
      /* Stitch texture LOD: below ~2 device px per stitch the V and the crease
         are sampled under Nyquist and read as dirt, so they fade out and the
         piece keeps only its per-stitch colour. */
      var pxPerUnit = state.h / (2 * CAM_DIST * Math.tan(FOV / 2));
      var stitchPx = SW * state.fit.scale * state.zoom * pxPerUnit;
      state.tex = smoothstep(TEX_PX_OFF, TEX_PX_ON, stitchPx);
      state.stitchPx = stitchPx;
      /* Relief LOD: the tier follows the TARGET fit (not the 200 ms ease) and
         the zoom, with hysteresis, so it is rebuilt when a pinch or a resize
         really crosses a tier and never back and forth. */
      if (state.model.rounds.length) {
        var lodPx = stitchPxAt(state.fitTo.scale);
        var want = lodFor(lodPx, state.lod, state.fitPurpose, state.model.rounds,
          state.model.mode === 'rows', state.bands, state.q);
        // a snapshot (wave K) renders bigger for a moment: never re-tier for it
        if (want !== state.lod && !state.snapping) {
          state.lodPx = lodPx;
          state.lodSwitches++;
          rebuild(state.model, want);
        }
      }
      gl.uniform1f(u.tex, state.tex);
      gl.uniform1f(u.texV, state.lod === 0 ? 1 : 0);
      gl.uniform1f(u.ply, state.lod >= 2 ? smoothstep(12, 26, stitchPx) : 0);
      gl.uniform1f(u.seam, 0);
      gl.uniform1f(u.tintMix, 0);
      gl.uniform3f(u.tint, state.alertLin[0], state.alertLin[1], state.alertLin[2]);
      gl.uniformMatrix4fv(u.proj, false, proj);
      gl.uniformMatrix4fv(u.view, false, view);
      gl.uniformMatrix3fv(u.nrm, false, nrm);
      gl.uniform3f(u.glowColor, state.glowLin[0], state.glowLin[1], state.glowLin[2]);
      gl.uniform3f(u.rimColor, state.rimLin[0], state.rimLin[1], state.rimLin[2]);
      gl.uniform3f(u.flat, state.ghostLin[0], state.ghostLin[1], state.ghostLin[2]);

      for (var i = 0; i < ATTRS.length; i++) gl.enableVertexAttribArray(ATTRS[i].loc);

      var rounds = state.model.rounds;
      var draws = 0, tris = 0;

      /* The working round, and how much of it the pattern actually asked for.
         Slices past that are the stitches the counter is over by: they render
         in the alert tint instead of confidently closing the ring (05 #6). */
      var cur = clamp(state.model.current, 0, Math.max(0, rounds.length - 1));
      /* A FINISHED piece has no working round (06 #5): no marker bracelet and
         no pending grid. The host says so where it knows (`setModel`'s
         `finished`), and the model derives it otherwise. */
      var done = !!state.fitFinished || !!state.model.finished;
      state.markerOn = !done;
      var expSlices = wedgeFrom(state.model, cur, done);
      state.wedgeFrom = expSlices;

      // animation uniforms
      var animBand = -1, animSlice = -1, animScale = 1;
      if (state.anim) {
        var au = clamp((t - state.anim.t0) / STITCH_ANIM, 0, 1);
        animScale = overshoot(au);
        animBand = state.anim.band;
        animSlice = state.anim.slice;
        if (au >= 1) { state.anim = null; animBand = -1; animSlice = -1; animScale = 1; }
      }
      var glowBand = -1, glowAmt = 0;
      if (state.glowAnim) {
        var gu = clamp((t - state.glowAnim.t0) / ROUND_ANIM, 0, 1);
        glowBand = state.glowAnim.band;
        glowAmt = Math.sin(gu * Math.PI) * 0.72;
        if (gu >= 1) { state.glowAnim = null; glowBand = -1; glowAmt = 0; }
      }

      /* pass 1: opaque solids */
      gl.depthMask(true);
      gl.uniform1f(u.wire, 0);
      gl.uniform1f(u.shadow, 0);
      gl.uniform1f(u.alpha, 1);

      if (state.capChunk && rounds.length && !rounds[0].ghost && rounds[0].doneSlices > 0) {
        var cc = state.capChunk;
        bindChunk(gl, cc);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cc.tbo);
        gl.uniform1f(u.animSlice, -1);
        gl.uniform1f(u.animScale, 1);
        gl.uniform1f(u.glow, glowBand === 0 ? glowAmt : 0);
        gl.drawElements(gl.TRIANGLES, cc.triCount, gl.UNSIGNED_SHORT, 0);
        draws++; tris += cc.triCount / 3;
      }
      /* the gathered close at the bottom, once that round is actually worked */
      if (state.botChunk && state.botBand >= 0 && rounds[state.botBand] &&
          !rounds[state.botBand].ghost && rounds[state.botBand].doneSlices >= rounds[state.botBand].n) {
        var bc = state.botChunk;
        bindChunk(gl, bc);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bc.tbo);
        gl.uniform1f(u.animSlice, -1);
        gl.uniform1f(u.animScale, 1);
        gl.uniform1f(u.glow, glowBand === state.botBand ? glowAmt : 0);
        gl.drawElements(gl.TRIANGLES, bc.triCount, gl.UNSIGNED_SHORT, 0);
        draws++; tris += bc.triCount / 3;
      }

      /* wave K: a whole garment's pieces. A coarse piece never paints the
         per-slice V (a slice there is several stitches); a baked one samples
         its fabric (K2). */
      var pieceOf = state.model.pieces ? state.model.pieceOf : null, lastPk = -1, texV0 = state.lod === 0 ? 1 : 0;
      var ply0 = state.lod >= 2 ? smoothstep(12, 26, stitchPx) : 0;
      gl.uniform1f(u.baked, 0);
      gl.uniform1i(u.atlasA, 0);
      gl.uniform1i(u.atlasN, 1);
      for (i = 0; i < state.chunks.length; i++) {
        var c = state.chunks[i];
        if (!c) continue;
        var r = rounds[i];
        if (r.ghost) continue;
        var solid = Math.min(r.doneSlices, c.n);
        if (solid <= 0) continue;
        if (pieceOf) {
          var pk = pieceOf[i], plc = state.model.pieceList[pk], bk = null;
          for (var bq = 0; bq < state.bakes.length; bq++) if (state.bakes[bq].piece === pk && state.bakes[bq].ready) { bk = state.bakes[bq]; break; }
          if (pk !== lastPk) {
            lastPk = pk;
            gl.uniform1f(u.texV, plc.capped ? 0 : texV0);
            gl.uniform1f(u.ply, plc.capped ? 0 : ply0);
            gl.uniform1f(u.baked, bk ? 1 : 0);
            if (bk) {
              gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bk.texA);
              gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bk.texN);
              gl.activeTexture(gl.TEXTURE0);
              gl.uniform4f(u.bakeR, bk.rect[0], bk.rect[1], bk.rect[2], bk.rect[3]);
              var pw = plc.layout.warp, pm = pw && pw.place ? pw.place.m : null;
              var ux = pm ? pm[1] : 0, uy = pm ? pm[4] : 1, uz = pm ? pm[7] : 0;
              gl.uniform3f(u.bakeB, nrm[0] * ux + nrm[3] * uy + nrm[6] * uz, nrm[1] * ux + nrm[4] * uy + nrm[7] * uz,
                nrm[2] * ux + nrm[5] * uy + nrm[8] * uz);
            }
          }
          if (bk) {
            var bb = state.bands[i];
            var bW = bb.width > 0 ? bb.width : r.n * SW, bL = bb.x0 != null ? bb.x0 : -bW / 2;
            var bRtl = ((bb.pindex != null ? bb.pindex : i) & 1) === 1;
            var bSh = r.knit ? 0 : (bRtl ? 0.25 * SW : -0.25 * SW);
            gl.uniform4f(u.bakeU, (bRtl ? bL + bW : bL) + bSh, bRtl ? -bW : bW, bb.Rc > 0 ? bb.Rc : 1e6, r.n);
            gl.uniform2f(u.bakeV, bb.yBot, bb.yTop);
          }
        }
        bindChunk(gl, c);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.tbo);
        gl.uniform1f(u.animSlice, animBand === i ? animSlice : -1);
        gl.uniform1f(u.animScale, animBand === i ? animScale : 1);
        gl.uniform1f(u.glow, glowBand === i ? glowAmt : 0);
        gl.uniform1f(u.seam, r.seam ? 1 : 0);
        if (i === cur && expSlices >= 0 && solid > expSlices) {
          if (expSlices > 0) {
            gl.drawElements(gl.TRIANGLES, expSlices * c.tps, gl.UNSIGNED_SHORT, 0);
            draws++; tris += expSlices * c.tps / 3;
          }
          /* the surplus wedge, loud enough to read at button size (06 #12):
             the alert tint REPLACES the yarn and a flat, unlit lift of the same
             colour goes over the shading, so three stitches of twenty-four on a
             black band are still orange */
          gl.uniform1f(u.tintMix, ALERT_MIX);
          gl.uniform3f(u.glowColor, state.alertLin[0], state.alertLin[1], state.alertLin[2]);
          gl.uniform1f(u.glow, Math.max(glowBand === i ? glowAmt : 0, ALERT_GLOW));
          gl.drawElements(gl.TRIANGLES, (solid - expSlices) * c.tps, gl.UNSIGNED_SHORT,
            expSlices * c.tps * 2);
          gl.uniform1f(u.tintMix, 0);
          gl.uniform1f(u.glow, glowBand === i ? glowAmt : 0);
          gl.uniform3f(u.glowColor, state.glowLin[0], state.glowLin[1], state.glowLin[2]);
          draws++; tris += (solid - expSlices) * c.tps / 3;
        } else {
          gl.drawElements(gl.TRIANGLES, solid * c.tps, gl.UNSIGNED_SHORT, 0);
          draws++; tris += solid * c.tps / 3;
        }
      }
      gl.uniform1f(u.seam, 0);
      if (pieceOf) {
        gl.uniform1f(u.baked, 0);
        gl.uniform1f(u.texV, texV0);
        gl.uniform1f(u.ply, ply0);
      }

      /* pass 1b: contact shadow. It lies on a horizontal plane, so it only
         makes sense while the camera is above the piece; it fades out as the
         view comes level and never appears when looking from below. */
      gl.depthMask(false);
      if (state.shadowChunk && state.shadowFade > 0) {
        var tva = state.tiltV, tAng = Math.sqrt(tva[0] * tva[0] + tva[1] * tva[1] + tva[2] * tva[2]);
        var shA = SHADOW_ALPHA * state.shadowFade *
          smoothstep(SHADOW_PITCH_IN, SHADOW_PITCH_FULL, state.pitch + state.userPitch) *
          // wave K: a piece tilted by follow mode no longer stands on that plane
          (1 - smoothstep(0, TILT_SHADOW_OFF, tAng));
        if (shA > 0.004) {
          var sc = state.shadowChunk;
          bindChunk(gl, sc);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sc.tbo);
          gl.uniform1f(u.shadow, 1);
          gl.uniform1f(u.alpha, shA);
          gl.uniform1f(u.animSlice, -1);
          gl.uniform1f(u.animScale, 1);
          gl.uniform1f(u.glow, 0);
          gl.drawElements(gl.TRIANGLES, sc.triCount, gl.UNSIGNED_SHORT, 0);
          draws++; tris += sc.triCount / 3;
        }
        gl.uniform1f(u.shadow, 0);
      }

      /* pass 2: translucent wireframe (ghost rounds + the pending part of the
         ring in progress) */
      gl.uniform1f(u.wire, 1);
      gl.uniform1f(u.glow, 0);
      gl.uniform1f(u.animSlice, -1);
      gl.uniform1f(u.animScale, 1);
      var ghostA = state.ghostLin[3] != null ? state.ghostLin[3] : 1;
      for (i = 0; i < state.chunks.length; i++) {
        var cw = state.chunks[i];
        if (!cw) continue;
        var rw = rounds[i];
        // a finished piece has no round in progress, so no pending grid (06 #5)
        if (done && !rw.ghost) continue;
        var start = rw.ghost ? 0 : Math.min(rw.doneSlices, cw.n);
        if (start >= cw.n) continue;
        var a = (rw.ghost ? GHOST_ALPHA : PENDING_ALPHA) * ghostA;
        // a ghost round that no longer fits the frame fades out instead of
        // being drawn clipped at the canvas edge
        if (rw.ghost) {
          a *= frameFade(i);
          if (a < 0.004) continue;
        }
        gl.uniform1f(u.alpha, a);
        bindChunk(gl, cw);
        // future rounds: bare rings. The round in progress: the full grid, so
        // the stitches still to work read as cells waiting to be filled.
        var per = rw.ghost ? cw.gps : cw.lps;
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rw.ghost ? cw.rbo : cw.lbo);
        gl.drawElements(gl.LINES, (cw.n - start) * per, gl.UNSIGNED_SHORT, start * per * 2);
        draws++;
      }

      /* pass 2b: the working round's bracelet (05 #3). A crocheter's first
         question at any zoom is "which round am I on", and the solid/ghost
         step is a 4 px feature halfway down a featureless tube. Both edges of
         the current band get a glow line — consecutive bands share a ring, so
         the band above's ring IS this round's top edge — and the line is drawn
         with the depth test on, so it wraps the piece instead of floating over
         it. No geometry: the ring index buffers already exist.
         On a FINISHED piece there is no working round, so there is no bracelet
         either (06 #5): the marker used to paint the snowman Hat's whole flared
         brim coral and half of a 2-round bee wing. */
      if (!done && rounds.length && state.chunks[cur]) {
        gl.uniform3f(u.flat, state.glowLin[0], state.glowLin[1], state.glowLin[2]);
        gl.uniform1f(u.alpha, MARKER_ALPHA);
        var cb2 = state.chunks[cur];
        var doneN = Math.min(rounds[cur].doneSlices, cb2.n);
        if (doneN > 0) {
          bindChunk(gl, cb2);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cb2.rbo);
          gl.drawElements(gl.LINES, doneN * cb2.gps, gl.UNSIGNED_SHORT, 0);
          draws++;
        }
        var above = cur > 0 ? state.chunks[cur - 1] : null;
        if (above && rounds[cur - 1] && !rounds[cur - 1].ghost) {
          bindChunk(gl, above);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, above.rbo);
          gl.drawElements(gl.LINES, above.n * above.gps, gl.UNSIGNED_SHORT, 0);
          draws++;
        }
        gl.uniform3f(u.flat, state.ghostLin[0], state.ghostLin[1], state.ghostLin[2]);
      }
      gl.depthMask(true);

      for (i = 0; i < ATTRS.length; i++) gl.disableVertexAttribArray(ATTRS[i].loc);

      var dt = now() - t0;
      var st = state.stats;
      st.drawCalls = draws;
      st.triangles = tris | 0;
      state.frameAcc += dt; state.frameN++;
      if (state.frameN >= 12) {
        // JS submit time only: it never waits on the GPU, so it is NOT frame time
        st.submitMs = state.frameAcc / state.frameN;
        state.frameAcc = 0; state.frameN = 0;
      }
      /* A real frame-time estimate: the wall-clock gap between two rendered
         frames while something is animating. `submitMs` read 0.12 ms at 57k
         triangles and every claim about this renderer's cost was made from it
         (02 #20); this is the number that can be compared with a 16.7 ms
         budget. Gaps over 100 ms are a throttled or backgrounded tab, not a
         slow frame, so they are dropped. */
      var wall = now();
      if (state.lastDrawT) {
        var gap = wall - state.lastDrawT;
        if (gap > 0 && gap < 100) {
          state.deltaAcc += gap; state.deltaN++;
          if (state.deltaN >= 10) {
            st.frameMs = state.deltaAcc / state.deltaN;
            state.deltaAcc = 0; state.deltaN = 0;
          }
        }
      }
      state.lastDrawT = wall;
    }

    function modelHasFabric() {
      var r = state.model.rounds;
      for (var i = 0; i < r.length; i++) if (r[i].count > 0) return true;
      return false;
    }

    function overshoot(u) {
      // ease-out-back: 0 -> 1 with a small overshoot
      var c1 = 1.9, c3 = c1 + 1;
      var x = u - 1;
      return 1 + c3 * x * x * x + c1 * x * x;
    }

    /* --------------------------------------------------- 2D fallback draw */

    function render2d() {
      var ctx = state.fallback2d;
      if (!ctx || state.w <= 0) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, state.w, state.h);
      var rounds = state.model.rounds, bands = state.bands;
      if (!rounds.length) return;
      var mode = state.model.mode;
      var f = computeFit();
      var s = f.scale * state.zoom * (state.h / (2 * CAM_DIST * Math.tan(FOV / 2)));
      var cxp = state.w / 2, cyp = state.h / 2;
      var sp = Math.sin(state.pitch);
      var i;
      function px(x) { return cxp + x * s; }
      function py(y, z) { return cyp - (y - f.cy) * s * Math.cos(state.pitch) + (z || 0) * s * sp; }

      ctx.lineWidth = Math.max(1, state.dpr);
      for (i = 0; i < rounds.length; i++) {
        var r = rounds[i], b = bands[i];
        if (!b || r.count <= 0) continue;
        var frac = r.count > 0 ? r.done / r.count : 0;
        if (mode === 'rows') {
          var w = b.width > 0 ? b.width : r.n * SW;
          var x0 = b.x0 != null ? b.x0 : -w / 2, x1 = x0 + w;
          if (!r.ghost && frac > 0) {
            var fw = w * frac;
            var lx = (i & 1) ? x1 - fw : x0;
            ctx.fillStyle = colStr(r, 0.92);
            ctx.fillRect(px(lx), py(Math.max(b.yTop, b.yBot)), fw * s, Math.abs(b.yTop - b.yBot) * s * Math.cos(state.pitch));
          }
          if (r.ghost || frac < 1) {
            ctx.strokeStyle = strokeStr(r.ghost ? GHOST_ALPHA : PENDING_ALPHA);
            ctx.strokeRect(px(x0), py(Math.max(b.yTop, b.yBot)), w * s, Math.abs(b.yTop - b.yBot) * s * Math.cos(state.pitch));
          }
          continue;
        }
        var rt = b.rTop, rb = b.rBot;
        var yt = py(b.yTop), yb = py(b.yBot);
        var ellT = rt * s * sp, ellB = rb * s * sp;
        if (!r.ghost && frac > 0) {
          ctx.fillStyle = colStr(r, 1);
          ctx.beginPath();
          ctx.ellipse(cxp, yt, rt * s, Math.max(0.5, ellT), 0, Math.PI, 0, true);
          ctx.lineTo(cxp + rb * s, yb);
          ctx.ellipse(cxp, yb, rb * s, Math.max(0.5, ellB), 0, 0, Math.PI, false);
          ctx.closePath();
          ctx.globalAlpha = frac >= 1 ? 1 : 0.35 + 0.65 * frac;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (r.ghost || frac < 1) {
          ctx.strokeStyle = strokeStr(r.ghost ? GHOST_ALPHA : PENDING_ALPHA);
          ctx.beginPath();
          ctx.ellipse(cxp, yb, rb * s, Math.max(0.5, ellB), 0, 0, TAU);
          ctx.stroke();
        }
      }
      function colStr(r, k) {
        var cr = Math.round(Math.pow(clamp(r.col[0], 0, 1), 0.4545) * 255 * k);
        var cg = Math.round(Math.pow(clamp(r.col[1], 0, 1), 0.4545) * 255 * k);
        var cb = Math.round(Math.pow(clamp(r.col[2], 0, 1), 0.4545) * 255 * k);
        return 'rgb(' + cr + ',' + cg + ',' + cb + ')';
      }
      function strokeStr(a) {
        var g = parseColor(state.palette.ghost, { r: 1, g: 1, b: 1, a: 1 });
        return 'rgba(' + Math.round(g.r * 255) + ',' + Math.round(g.g * 255) + ',' +
          Math.round(g.b * 255) + ',' + (a * (g.a == null ? 1 : g.a)) + ')';
      }
    }

    /* ------------------------------------------------------ follow mode */

    /* What follow mode is aiming at for the model on screen: the yaw that puts
       the working point of the round being worked at the front (rounds), or
       face-on plus the slide that keeps the working stitch in the frame
       (rows). A finished piece has nothing to follow: `yaw` is null, so it
       stays exactly where it is, and a rows sheet slides home. `key` names
       what was followed, so a push that moved nothing never re-syncs. */
    function followTarget() {
      var m = state.model;
      var rounds = m.rounds;
      if (!rounds.length) return null;
      var ci = clamp(m.current, 0, rounds.length - 1);
      var r = rounds[ci];
      if (!r) return null;
      var raw = m.geoRaw ? m.geoRaw[ci] : null;
      var finished = !!state.fitFinished || !!m.finished;
      var c = state.chunks[ci];
      var a0 = c && c.a0 && c.a0.length === r.n ? c.a0 : null;
      var out = {
        key: m.mode + ':' + ci + ':' + (raw && raw.row != null ? raw.row : '') + ':' +
          r.done + '/' + r.count + (finished ? ':finished' : ''),
        finished: finished, yaw: null, angle: null, pan: 0
      };
      if (finished) return out;
      // wave K (K1): the whole piece does not turn with the taps; the part does
      if (m.pieces) { out.key = 'pieces'; out.reason = 'pieces'; return out; }
      /* A working round nothing sized (no parsed count, no counter target:
         Store marks it `countless`) is only as long as what has been tapped,
         so every tap would "close" it and 360/count means nothing. Do not
         turn, and say why. */
      if (raw && raw.countless) {
        out.key = 'no-count';
        out.reason = 'no-count';
        return out;
      }
      if (m.mode === 'rows') {
        out.yaw = 0;
        out.pan = rowsPan(ci, r, a0 ? c : null);
        return out;
      }
      out.angle = followAngle(r.done, r.count, a0, a0 ? c.aw : null, r.knit ? r.heldSlices : 0);
      // wave K: on a bent piece, the band's tilt and the stitch's real direction
      out.tilt = followTilt(state.geo, ci);
      out.yaw = out.tilt ? followAim(out.tilt, out.angle) : followYawFor(out.angle);
      return out;
    }

    /* Rows mode: world x of the working stitch, the sheet's extent, and the
       frame's half width at the fit the piece is easing to. */
    function rowsPan(ci, r, chunk) {
      var b = state.bands[ci];
      if (!b || !(r.count > 0)) return 0;
      var Rc = b.Rc > 0 ? b.Rc : 1e6;
      var xWork;
      if (chunk) {
        // the builder's slice angles: world x = Rc·cos(A) (see buildRoundBand)
        xWork = Rc * Math.cos(followAngle(r.done, r.count, chunk.a0, chunk.aw));
      } else {
        var w = b.width > 0 ? b.width : r.n * SW;
        var x0 = b.x0 != null ? b.x0 : -w / 2;
        var xs = (ci & 1) ? x0 + w - w * r.done / r.count : x0 + w * r.done / r.count;
        xWork = Rc * Math.sin(xs / Rc);
      }
      var xMin = Infinity, xMax = -Infinity;
      for (var i = 0; i < state.bands.length; i++) {
        var bi = state.bands[i], ri = state.model.rounds[i];
        if (!bi || !ri || ri.count <= 0) continue;
        var wi = bi.width > 0 ? bi.width : ri.n * SW;
        var xl = bi.x0 != null ? bi.x0 : -wi / 2;
        var R2 = bi.Rc > 0 ? bi.Rc : Rc;
        xMin = Math.min(xMin, R2 * Math.sin(xl / R2));
        xMax = Math.max(xMax, R2 * Math.sin((xl + wi) / R2));
      }
      var scale = (state.fitTo && state.fitTo.scale > 0 ? state.fitTo.scale : state.fit.scale) * state.zoom;
      if (!(scale > 0) || !(state.h > 0) || !(state.w > 0)) return 0;
      var box = insetBox();
      var halfVis = CAM_DIST * Math.tan(FOV / 2) * (state.w / state.h) * box.fw * FIT_MARGIN / scale;
      return followPan(xWork, xMin, xMax, halfVis);
    }

    /* Move to the follow target. `kind`: 'stitch' / 'round' / 'none' from
       setModel, 'snap' for the first model a canvas sees, 'reset' when follow
       is switched on or the view is reset. Only a camera change: nothing is
       rebuilt, so a tap costs a few multiplies per frame for ~150 ms. */
    function syncFollow(kind) {
      if (!state.follow) return;
      var tg = followTarget();
      if (!tg) return;
      var changed = tg.key !== state.followKey;
      /* A push that did not move the count (a yarn colour, a resize, the
         viewer opening) leaves alone a piece the user has just spun, and an
         ease already on its way. The next tap blends back. */
      if (!changed && kind !== 'reset' && kind !== 'snap' &&
          (state.userTurned || state.followAnim || state.panAnim)) return;
      // never fight the finger: the next push after the drag syncs instead
      if (state.dragging) return;
      state.followKey = tg.key;
      var snap = kind === 'snap' || state.reducedMotion;
      var t = now();
      if (tg.yaw != null) {
        /* Which turn to land on is measured from where follow mode was
           already going — not from the yaw on screen, which lags behind fast
           taps (or a throttled tab) and would pick the backward turn once the
           lag passed half a turn. After a swipe it is the user's yaw. */
        var ref = !state.userTurned && state.followYaw != null ? state.followYaw : state.yaw;
        var to = nearestTurn(tg.yaw, ref);
        state.followYaw = to;
        state.userTurned = false;
        state.spinVel = 0;
        var d = to - state.yaw;
        if (snap || Math.abs(d) < 1e-6) { state.yaw = to; state.followAnim = null; }
        else state.followAnim = { from: state.yaw, to: to, t0: t, dur: followDuration(d) };
      }
      var p = tg.pan || 0;
      if (snap || Math.abs(p - state.panX) < 1e-6) { state.panX = p; state.panAnim = null; }
      else state.panAnim = { from: state.panX, to: p, t0: t, dur: FOLLOW_PAN_MS };
      kick();
    }

    /* ---- Wave K (K2): baked fabric for a whole garment ----------------------
       A whole garment draws every row with a few coarse slices (the vertex
       budget), which loses the cables, the rib and the lace. So each flat
       piece that is drawn coarse and is not a ghost gets its relief baked
       once, face-on, at BAKE_PX texels a unit into an albedo and a normal
       texture, and its coarse rows sample them (the fragment shader's
       uBaked path). Only DISTINCT rows are built — a row with the same
       stitches, width and direction as one already built is drawn again
       moved up — so a stockinette back costs a handful of rows, a cable
       panel one repeat. The work runs BAKE_STEP_MS a frame, never on a tap;
       until a piece is ready it is drawn as it was. */
    function disposeBakes() {
      var gl = state.gl, bs = state.bakes || [];
      for (var i = 0; i < bs.length; i++) freeBake(bs[i]);
      state.bakes = [];
      if (gl && state.bakeProg) { try { gl.deleteProgram(state.bakeProg.program); } catch (e) { /* ignore */ } }
      state.bakeProg = null;
    }
    function freeBake(b) {
      var gl = state.gl;
      if (!b || !gl) return;
      [b.texA, b.texN].forEach(function (t) { if (t) gl.deleteTexture(t); });
      [b.fbA, b.fbN].forEach(function (f) { if (f) gl.deleteFramebuffer(f); });
      if (b.depth) gl.deleteRenderbuffer(b.depth);
      freeBakeRows(b);
    }
    function freeBakeRows(b) {
      if (!b.built) return;
      for (var k in b.built) if (Object.prototype.hasOwnProperty.call(b.built, k)) freeChunk(b.built[k].chunk);
      b.built = null;
    }
    /* What a row looks like, without its progress, its ghost flag or its
       per-row yarn wobble: the stitch descriptors and the yarn of each record. */
    function rowSig(r) {
      if (r.bakeSig != null) return r.bakeSig;
      var h = hashNum(hashStr(2166136261, r.base), r.n);
      for (var i = 0; i < r.keys.length; i++) h = hashStr(h, r.keys[i]);
      var ref = r.ref || [];
      for (i = 0; i < ref.length; i++) if (ref[i] && ref[i].c) h = hashStr(hashNum(h, i), ref[i].c);
      r.bakeSig = h;
      return h;
    }
    function bakeKeyOf(pl) {
      var h = 2166136261, rs = pl.norm.rounds;
      for (var i = 0; i < rs.length; i++) h = hashNum(h, rowSig(rs[i]) % 1e6);
      return pl.id + ':' + h + ':' + pl.layout.bands.length;
    }
    function bakeTarget(gl, w, h) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }
    /* Which pieces want a bake now: drawn coarse, flat, not a ghost. A bake
       whose piece is unchanged is kept; the rest are dropped. */
    function planBakes() {
      var m = state.model, gl = state.gl, keep = [], old = state.bakes || [];
      if (!gl || !m.pieces || state.noBake) { for (var o = 0; o < old.length; o++) freeBake(old[o]); state.bakes = []; return; }
      var Geo = geoOf();
      m.pieceList.forEach(function (pl, k) {
        if (!pl.capped || pl.state === 'todo' || pl.norm.mode !== 'rows' || !Geo) return;
        var key = bakeKeyOf(pl), had = null;
        for (var q = 0; q < old.length; q++) if (old[q] && old[q].key === key) { had = old[q]; old[q] = null; break; }
        if (had) { had.piece = k; keep.push(had); return; }
        keep.push(newBake(pl, k, key));
      });
      for (var j = 0; j < old.length; j++) if (old[j]) freeBake(old[j]);
      state.bakes = keep;
    }
    function newBake(pl, k, key) {
      var L = pl.layout, Geo = geoOf();
      // the piece flat: its own warp (a short-row field) without wrap / roll / place
      var fw = null, wk;
      if (L.warp) {
        fw = {};
        for (wk in L.warp) if (Object.prototype.hasOwnProperty.call(L.warp, wk)) fw[wk] = L.warp[wk];
        fw.wrap = null; fw.roll = null; fw.place = null;
      }
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, p = [0, 0, 0];
      L.bands.forEach(function (b) {
        if (!b) return;
        var Rc = b.Rc > 0 ? b.Rc : 1e6;
        [b.x0, b.x0 + b.width].forEach(function (s) {
          [b.yBot, b.yTop].forEach(function (y) {
            Geo.warpPoint(fw, b, Rc * Math.sin(s / Rc), y, Rc * Math.cos(s / Rc) - Rc, p);
            x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
          });
        });
      });
      var pad = 0.6;
      x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
      /* texels a unit: at least BAKE_PX, and 1.5× what a stitch covers on
         screen at the fit the piece is going to, so a bake never looks soft
         in the frame it was made for; never past BAKE_MAX a side */
      var onScreen = state.fitTo && state.fitTo.scale > 0 ? stitchPxAt(state.fitTo.scale) / SW : 0;
      var want = Math.max(BAKE_PX, onScreen * 1.5);
      var px = Math.min(want, BAKE_MAX / Math.max(1e-6, x1 - x0), BAKE_MAX / Math.max(1e-6, y1 - y0));
      var w = pow2(Math.max(4, Math.ceil((x1 - x0) * px))), h = pow2(Math.max(4, Math.ceil((y1 - y0) * px)));
      // the piece at full detail, for the bake only
      var full;
      try { full = normalizeModel(pl.model, null, { mode: 'rows', bands: L.bands, warp: fw }); }
      catch (e) { full = null; }
      return { key: key, piece: k, warp: fw, rect: [x0, x1 - x0, y0, y1 - y0], w: w, h: h,
        full: full, next: 0, ready: false, built: {}, ms: 0, rowsBuilt: 0 };
    }
    function bakeBusy() {
      var bs = state.bakes || [];
      for (var i = 0; i < bs.length; i++) if (!bs[i].ready && !bs[i].failed) return true;
      return false;
    }
    /* Bake for up to `budget` ms (Infinity: to the end). */
    function bakeStep(budget) {
      var gl = state.gl, bs = state.bakes || [];
      if (!gl || !bs.length) return false;
      var t0 = now(), did = false;
      if (!state.bakeProg) {
        state.bakeProg = makeBakeProgram(gl);
        if (!state.bakeProg) { bs.forEach(function (b) { b.failed = true; }); return false; }
      }
      var bp = state.bakeProg;
      for (var j = 0; j < bs.length && now() - t0 < budget; j++) {
        var b = bs[j];
        if (b.ready || b.failed) continue;
        var pl = state.model.pieceList[b.piece], L = pl.layout;
        if (!b.full) { b.failed = true; continue; }
        if (!b.fbA) {
          b.texA = bakeTarget(gl, b.w, b.h); b.texN = bakeTarget(gl, b.w, b.h);
          b.depth = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, b.depth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, b.w, b.h);
          b.fbA = gl.createFramebuffer(); b.fbN = gl.createFramebuffer();
          [[b.fbA, b.texA], [b.fbN, b.texN]].forEach(function (fp) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fp[0]);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fp[1], 0);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b.depth);
            // the background is the piece's own yarn, flat, so a coarse edge never samples black
            var bc = b.full.rounds.length ? b.full.rounds[0].col : [0.5, 0.5, 0.5];
            if (fp[0] === b.fbA) gl.clearColor(Math.sqrt(bc[0]), Math.sqrt(bc[1]), Math.sqrt(bc[2]), 1);
            else gl.clearColor(0.5, 0.5, 1, 1);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          });
          gl.clearColor(0, 0, 0, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { b.failed = true; continue; }
        }
        gl.useProgram(bp.program);
        gl.uniform4f(bp.u.rect, b.rect[0], b.rect[1], b.rect[2], b.rect[3]);
        gl.uniform1f(bp.u.zs, 0.02);
        gl.viewport(0, 0, b.w, b.h);
        gl.disable(gl.BLEND);
        for (var a = 0; a < 4; a++) gl.enableVertexAttribArray(a);
        gl.disableVertexAttribArray(4); gl.disableVertexAttribArray(5);
        var rounds = b.full.rounds;
        while (b.next < rounds.length && now() - t0 < budget) {
          var i = b.next++, r = rounds[i], bd = L.bands[i];
          if (!bd || !(r.n > 0)) continue;
          // a row that repeats one already built is drawn again, moved
          var uniq = !!(bd.field || (b.warp && b.warp.chevron));
          var key = uniq ? 'i' + i : rowSig(r) + ':' + r3(bd.x0) + ':' + r3(bd.width) + ':' + (i & 1) + ':' + r3(bd.yTop - bd.yBot);
          var e = b.built[key];
          if (!e) {
            var g = buildRoundBand('rows', r, bd, i, BAKE_TIER);
            if (!g) continue;
            if (b.warp) warpGeo(g, b.warp, bd);
            e = b.built[key] = { chunk: uploadChunk(g, null), yBot: bd.yBot };
            b.rowsBuilt++;
          }
          bindChunk(gl, e.chunk);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.chunk.tbo);
          gl.uniform1f(bp.u.dy, uniq ? 0 : bd.yBot - e.yBot);
          gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbA);
          gl.uniform1f(bp.u.mode, 0);
          gl.drawElements(gl.TRIANGLES, e.chunk.triCount, gl.UNSIGNED_SHORT, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbN);
          gl.uniform1f(bp.u.mode, 1);
          gl.drawElements(gl.TRIANGLES, e.chunk.triCount, gl.UNSIGNED_SHORT, 0);
          did = true;
        }
        if (b.next >= rounds.length) {
          b.ready = true; freeBakeRows(b); b.full = null;
          // mipmaps: a whole garment is seen at a pixel or two a stitch, where a
          // plain linear lookup shimmers into moire (power-of-two sides, so WebGL1 can)
          [b.texA, b.texN].forEach(function (t) {
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.generateMipmap(gl.TEXTURE_2D);
          });
          gl.bindTexture(gl.TEXTURE_2D, null);
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.enable(gl.BLEND);
      gl.viewport(0, 0, state.w, state.h);
      state.bakeMs = (state.bakeMs || 0) + (now() - t0);
      return did;
    }

    /* Wave K: move the progress shown WITHOUT a rebuild. Every round of a
       model is already built (a ghost is the same mesh drawn as a wire), so
       a stitch tap or a row change in an assembled view only has to move
       which rounds are solid, how much of the working round is drawn, and
       where the glow is. `ref` names the part: a piece's `id` in a whole
       garment, a section's `id` in a chained sock, or null for the whole
       model. `round` is the round index INSIDE that part (its own
       model's), `done` the stitches done on it. Rounds of that part before
       it become worked, after it ghosts; other parts are left alone.
       o.animate: 'stitch' pops the stitch just made (default when the same
       round grows by one). Returns { ok, current, ms }. */
    function setDone(ref, round, done, o) {
      var t0 = now(), m = state.model;
      if (state.destroyed || !m || !m.rounds.length) return { ok: false, current: -1, ms: 0 };
      var from = 0, n = m.rounds.length, k;
      if (ref != null && m.pieces) {
        var pl = null;
        for (k = 0; k < m.pieceList.length; k++) if (m.pieceList[k].id === ref) { pl = m.pieceList[k]; break; }
        if (!pl) return { ok: false, current: m.current, ms: now() - t0 };
        from = pl.from; n = pl.n;
      } else if (ref != null && m.sections) {
        var sc = null;
        for (k = 0; k < m.sections.length; k++) if (m.sections[k].id === ref) { sc = m.sections[k]; break; }
        if (!sc) return { ok: false, current: m.current, ms: now() - t0 };
        from = sc.from; n = sc.to - sc.from + 1;
      }
      if (!(n > 0)) return { ok: false, current: m.current, ms: now() - t0 };
      var idx = from + clamp(round | 0, 0, n - 1);
      var prevCur = m.current, prevDone = m.rounds[idx] ? m.rounds[idx].done : 0;
      for (var i = from; i < from + n; i++) {
        var r = m.rounds[i];
        if (!r) continue;
        if (i < idx) { r.ghost = false; r.done = r.count; }
        else if (i === idx) { r.ghost = false; r.done = clamp(done | 0, 0, r.count); }
        else { r.ghost = true; r.done = 0; }
        r.doneSlices = r.count > 0
          ? (r.knit ? r.heldSlices + Math.round(r.done / r.count * r.workSlices) : Math.round(r.done / r.count * r.n))
          : 0;
      }
      m.current = idx;
      m.finished = !m.pieces && !m.sections ? finishedOf(m.rounds, idx) : false;
      var r0 = m.rounds[idx];
      var anim = (o && o.animate) || (prevCur === idx && r0.done === prevDone + 1 ? 'stitch' : 'none');
      if (!state.reducedMotion && anim === 'stitch' && r0.doneSlices > 0) {
        state.anim = { band: idx, slice: r0.doneSlices - 1, t0: now() };
      }
      kick();
      var ms = now() - t0;
      state.stats.setDoneMs = ms;
      return { ok: true, current: idx, ms: ms };
    }

    /* Wave K: a still of the piece as it is now, for the share card. One
       frame is rendered synchronously into the live canvas — at a bigger
       drawing buffer when the still is bigger than the canvas, with no safe
       insets and the fit at its target — read back in the same task (so
       preserveDrawingBuffer is not needed and no rAF has to run: it works on
       a hidden page), then the canvas is put back. The relief tier is held
       while it renders, so nothing is rebuilt. Returns a new 2D canvas, or
       null with no GL context or nothing drawn. */
    function snapshot(o) {
      o = o || {};
      if (state.destroyed || !state.gl || !state.model.rounds.length) return null;
      var doc = canvas.ownerDocument || global.document;
      if (!doc || !doc.createElement) return null;
      var size = clamp(Math.round(+o.size || 512), 64, 2048);
      var crop = o.crop !== false;
      var pad = o.pad != null && isFinite(+o.pad) ? clamp(+o.pad, 0, 0.4) : 0.06;
      var w0 = state.w, h0 = state.h, dpr0 = state.dpr, ins0 = state.insets, fit0 = state.fit;
      var fitTo0 = state.fitTo, fitT00 = state.fitT0;
      var W, H;
      if (w0 > 0 && h0 > 0) {
        var k = clamp(size * 1.25 / Math.max(w0, h0), 1, 2048 / Math.max(w0, h0));
        W = Math.round(w0 * k); H = Math.round(h0 * k);
      } else { W = size; H = size; }
      var out = null;
      state.snapping = true;
      try {
        if (W !== canvas.width || H !== canvas.height) { canvas.width = W; canvas.height = H; }
        state.w = W; state.h = H;
        if (!(state.dpr > 0)) state.dpr = 1;
        state.insets = { top: 0, right: 0, bottom: 0, left: 0 };
        applyFit(computeFit(), true);
        render(now());
        var tmp = doc.createElement('canvas');
        tmp.width = W; tmp.height = H;
        var tc = tmp.getContext('2d');
        tc.drawImage(canvas, 0, 0);
        var x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
        if (crop) {
          var px = tc.getImageData(0, 0, W, H).data;
          x0 = W; y0 = H; x1 = -1; y1 = -1;
          for (var y = 0; y < H; y++) {
            var row = y * W * 4;
            for (var x = 0; x < W; x++) {
              if (px[row + x * 4 + 3] > 8) {
                if (x < x0) x0 = x; if (x > x1) x1 = x;
                if (y < y0) y0 = y; if (y > y1) y1 = y;
              }
            }
          }
        }
        if (x1 >= x0 && y1 >= y0) {
          var bw = x1 - x0 + 1, bh = y1 - y0 + 1, m = Math.round(Math.max(bw, bh) * pad);
          var sw = bw + 2 * m, sh = bh + 2 * m;
          var s = size / Math.max(sw, sh);
          out = doc.createElement('canvas');
          out.width = Math.max(1, Math.round(sw * s)); out.height = Math.max(1, Math.round(sh * s));
          var oc = out.getContext('2d');
          if (o.background) { oc.fillStyle = String(o.background); oc.fillRect(0, 0, out.width, out.height); }
          oc.imageSmoothingEnabled = true;
          if ('imageSmoothingQuality' in oc) oc.imageSmoothingQuality = 'high';
          oc.drawImage(tmp, x0, y0, bw, bh, m * s, m * s, bw * s, bh * s);
        }
      } catch (e) {
        out = null;
      }
      // put the live canvas back as it was, and draw it again at once
      if (canvas.width !== Math.max(w0, 1) || canvas.height !== Math.max(h0, 1)) {
        if (w0 > 0 && h0 > 0) { canvas.width = w0; canvas.height = h0; }
      }
      state.w = w0; state.h = h0; state.dpr = dpr0; state.insets = ins0;
      state.fit = fit0; state.fitTo = fitTo0; state.fitT0 = fitT00;
      state.snapping = false;
      if (w0 > 0 && h0 > 0) { try { render(now()); } catch (e2) { /* the next frame draws it */ } }
      kick();
      return out;
    }

    /* Wave K: aim the tilt at the band being worked (follow mode, a bent
       piece, not finished), else back to upright. Returns true when the
       target moved, so the caller refits. A tap on the same round moves
       nothing here. */
    function updateTilt(snap) {
      var m = state.model, want = null, ci = -1;
      if (state.follow && !state.fitFinished && !m.finished && m.mode === 'rounds' &&
          state.geo && state.geo.warp && m.rounds.length) {
        ci = clamp(m.current, 0, m.rounds.length - 1);
        var raw = m.geoRaw ? m.geoRaw[ci] : null;
        if (!(raw && raw.countless)) want = followTilt(state.geo, ci);
      }
      if (want && !(want.deg > 0.01) && !(Math.abs(want.c[0]) + Math.abs(want.c[1]) + Math.abs(want.c[2]) > 1e-6)) want = null;
      var tv = want ? want.v : [0, 0, 0], tc = want ? want.c : [0, 0, 0];
      var to = state.tiltTo;
      function near(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-7; }
      var cur = to || { v: state.tiltV, c: state.tiltC };
      if (near(cur.v, tv) && near(cur.c, tc) && state.tiltGeo === state.geo) return false;
      var moved = !(near(cur.v, tv) && near(cur.c, tc));
      state.tiltTo = { v: tv, c: tc, deg: want ? want.deg : 0 };
      state.tiltBand = want ? ci : -1;
      state.tiltGeo = state.geo;
      var Geo = geoOf();
      state.tiltExt = want && Geo && Geo.extentsIn ? Geo.extentsIn(state.geo, state.bands, want.m, want.c) : null;
      if (!moved) return true;
      if (snap) {
        state.tiltV = tv.slice(); state.tiltC = tc.slice(); state.tiltAnim = null;
      } else {
        var dv = Math.sqrt(Math.pow(tv[0] - state.tiltV[0], 2) + Math.pow(tv[1] - state.tiltV[1], 2) + Math.pow(tv[2] - state.tiltV[2], 2));
        state.tiltAnim = { fromV: state.tiltV.slice(), fromC: state.tiltC.slice(), toV: tv, toC: tc,
          t0: now(), dur: followDuration(dv) };
      }
      kick();
      return true;
    }
    function tickTilt() {
      var a = state.tiltAnim;
      if (!a) return;
      var el = now() - a.t0;
      for (var k = 0; k < 3; k++) {
        state.tiltV[k] = followEase(a.fromV[k], a.toV[k], el, a.dur, state.reducedMotion);
        state.tiltC[k] = followEase(a.fromC[k], a.toC[k], el, a.dur, state.reducedMotion);
      }
      if (el >= a.dur || state.reducedMotion) state.tiltAnim = null;
    }

    /* A finished piece in follow mode has no stitch to follow; it turns at
       the old auto-rotate rate after the usual pause (the coordinator's
       call, wave F), still without the glow and the wedge. */
    function followTrophy() {
      return !!state.follow && (!!state.fitFinished || !!state.model.finished);
    }

    /* Keep the in-flight follow ease in the same turn as the yaw when the
       loop folds the yaw back into (−2π, 2π). */
    function shiftYaw(d) {
      state.yaw += d;
      if (state.followAnim) { state.followAnim.from += d; state.followAnim.to += d; }
      if (state.followYaw != null) state.followYaw += d;
    }

    /* ------------------------------------------------------------- loop */

    /* Rounds mode turns at a constant 12 deg/s. Rows mode turns a full circle
       as well, but a flat sheet is only worth looking at near face-on, so it
       dwells there at 6 deg/s and flicks through the edge-on zone at 60. */
    function spinSpeed(yaw) {
      if (state.model.mode !== 'rows') return ROT_SPEED;
      var d = Math.asin(Math.min(1, Math.abs(Math.sin(yaw))));  // 0 = face/back on
      return lerp(ROWS_SLOW, ROWS_FAST, smoothstep(ROWS_FACE, ROWS_EDGE, d));
    }

    function needsFrame(t) {
      if (state.dirty) return true;
      if (state.bench) return true;   // wave L: the quality self-check draws every frame
      if (state.fitT0) return true;
      if (state.anim || state.glowAnim) return true;
      if (state.dragging) return true;
      if (Math.abs(state.spinVel) > 0.0005) return true;
      if (state.followAnim || state.panAnim || state.tiltAnim) return true;
      if (bakeBusy()) return true;
      /* Follow mode turns on events, not on a clock: between taps nothing
         moves and nothing is drawn, except a user pitch easing home. A
         finished piece is the exception — it turns slowly, as a trophy. */
      if (state.follow && !followTrophy()) {
        return !state.reducedMotion && t >= state.pauseUntil && state.userPitch !== 0;
      }
      // once the pause is over, auto-rotation and the pitch return both want
      // frames, and both are off under reduced motion
      if (!state.reducedMotion && t >= state.pauseUntil) return true;
      return false;
    }

    function frame(t) {
      state.rafId = 0;
      if (state.destroyed) return;
      var dt = state.lastT ? Math.min((t - state.lastT) / 1000, 0.1) : 0;
      state.lastT = t;

      // spin
      if (state.dragging) {
        // yaw driven by pointer handlers
      } else if (Math.abs(state.spinVel) > 0.0005) {
        state.yaw += state.spinVel * dt;
        state.spinVel *= Math.pow(0.06, dt);   // inertia decay
        if (Math.abs(state.spinVel) < 0.0005) state.spinVel = 0;
      } else if (state.followAnim) {
        var fa = state.followAnim, fEl = now() - fa.t0;
        state.yaw = followEase(fa.from, fa.to, fEl, fa.dur, state.reducedMotion);
        if (fEl >= fa.dur || state.reducedMotion) state.followAnim = null;
      } else if ((!state.follow || followTrophy()) && !state.reducedMotion && t >= state.pauseUntil) {
        state.yaw += spinSpeed(state.yaw) * dt;
      }
      if (state.panAnim) {
        var pa = state.panAnim, pEl = now() - pa.t0;
        state.panX = followEase(pa.from, pa.to, pEl, pa.dur, state.reducedMotion);
        if (pEl >= pa.dur || state.reducedMotion) state.panAnim = null;
      }
      tickTilt();
      if (state.yaw > TAU) shiftYaw(-TAU);
      if (state.yaw < -TAU) shiftYaw(TAU);

      /* The yaw the user left behind is theirs to keep — auto-rotation simply
         carries on from it. A pitch is different: held at an odd angle the
         piece reads as broken, so it eases home once the pause is over. */
      if (!state.dragging && !state.reducedMotion && state.userPitch !== 0 &&
          t >= state.pauseUntil && dt > 0) {
        state.userPitch *= Math.pow(0.02, dt / PITCH_RETURN);
        if (Math.abs(state.userPitch) < 0.002) state.userPitch = 0;
      }

      // wave K (K2): bake a little of a whole garment's fabric, never on a tap
      if (bakeBusy() && bakeStep(BAKE_STEP_MS)) state.dirty = true;
      tickFit(t);
      state.dirty = false;
      var bench = state.bench;
      if (bench) state.yaw += 0.8 * dt;   // turn the real model, as a person would see it
      var r0 = bench ? now() : 0;
      render(t);
      if (bench) {
        // wave L: one sample per frame; the GPU's share shows in the gap between frames
        // once readPixels forces the frame to finish (finish() is not reliable everywhere)
        if (state.gl && bench.sync) {
          try { state.gl.readPixels(0, 0, 1, 1, state.gl.RGBA, state.gl.UNSIGNED_BYTE, bench.px); } catch (e) { bench.sync = false; }
        }
        bench.submits.push(now() - r0);
        if (bench.lastT) bench.frames.push(t - bench.lastT);
        bench.lastT = t;
        if (now() >= bench.until) { state.bench = null; bench.done(); }
      }

      /* An honest handle (05 #7): a frame that submitted nothing while the
         model has fabric in it means there is no piece on screen, whatever
         `mount` returned. The host puts its one-line fallback message up. */
      if (state.gl && state.w > 0) {
        report(state.stats.drawCalls === 0 && modelHasFabric() ? 'blank' : 'ok');
      }

      // fps
      state.fpsFrames++;
      if (!state.fpsT0) state.fpsT0 = t;
      else if (t - state.fpsT0 >= 500) {
        state.stats.fps = state.fpsFrames * 1000 / (t - state.fpsT0);
        state.fpsT0 = t; state.fpsFrames = 0;
      }

      if (needsFrame(t)) { schedule(); return; }
      state.running = false; state.lastT = 0; state.fpsT0 = 0;
      state.fpsFrames = 0; state.stats.fps = 0;
      // idle during the post-tap rotation pause: wake up when it expires
      // (in follow mode only a pitch waiting to ease home needs that)
      if (!state.reducedMotion && !state.dragging &&
          (!state.follow || followTrophy() || state.userPitch !== 0)) {
        var wait = state.pauseUntil - now();
        if (wait > 0) {
          if (state.resumeTimer) global.clearTimeout(state.resumeTimer);
          state.resumeTimer = global.setTimeout(function () {
            state.resumeTimer = 0;
            if (!state.destroyed) kick();
          }, wait + 16);
        }
      }
    }

    function schedule() {
      if (state.destroyed || state.rafId) return;
      state.running = true;
      state.rafId = global.requestAnimationFrame(frame);
    }

    function kick() {
      state.dirty = true;
      if (!state.rafId) { state.lastT = 0; schedule(); }
    }

    /* ----------------------------------------------------------- resize */

    /* The viewer sheet mounts before its layout has settled, so the very first
       resize() found a 0-sized box, bailed, and the canvas stayed at its HTML
       default of 300 x 150 — the "blank viewer" of 05 #7 whenever nothing else
       ever nudged it. Retry on the next few frames until the box is real. */
    function ensureSize(tries) {
      if (state.destroyed || state.w > 0) return;
      resize();
      if (state.w > 0 || (tries || 0) >= 20) return;
      global.requestAnimationFrame(function () { ensureSize((tries || 0) + 1); });
    }

    function resize() {
      if (state.destroyed) return;
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      var rect = canvas.getBoundingClientRect();
      var cssW = rect.width || canvas.clientWidth || 0;
      var cssH = rect.height || canvas.clientHeight || 0;
      if (cssW <= 0 || cssH <= 0) return;
      var w = Math.max(1, Math.round(cssW * dpr));
      var h = Math.max(1, Math.round(cssH * dpr));
      if (w === state.w && h === state.h && dpr === state.dpr) return;
      canvas.width = w; canvas.height = h;
      state.w = w; state.h = h; state.dpr = dpr;
      applyFit(computeFit(), true);
      // a rows sheet's slide depends on the frame's width: re-aim it at once
      if (state.follow && state.model.mode === 'rows') {
        var tgR = followTarget();
        state.panX = tgR ? tgR.pan : 0;
        state.panAnim = null;
      }
      kick();
    }

    var ro = null;
    if (global.ResizeObserver) {
      ro = new global.ResizeObserver(function () { resize(); });
      try { ro.observe(canvas); } catch (e) { ro = null; }
    }
    function onWinResize() { resize(); }
    global.addEventListener('resize', onWinResize);

    /* ------------------------------------------------------ context loss */

    /* The host gets told, once per transition, whether there is a 3D piece on
       screen at all. `mount` used to return a handle whatever happened, so the
       app's "The 3D view could not start." copy never fired and the user saw a
       silent empty rectangle (05 #7). */
    function report(status) {
      if (state.status === status) return;
      state.status = status;
      var cb = state.onStatus;
      if (!cb) return;
      try {
        cb({ webgl: !!state.gl, status: status, message: STATUS_MSG[status] || '' });
      } catch (e) { /* a host that throws must not stop the renderer */ }
    }

    function onLost(e) {
      if (e && e.preventDefault) e.preventDefault();
      state.gl = null;
      state.prog = null;
      state.chunks = [];
      state.capChunk = null;
      state.botChunk = null;
      state.shadowChunk = null;
      state.shadowHash = 0;
      state.hashes = [];
      state.bakes = []; state.bakeProg = null;   // their textures went with the context
      state.lost = true;
      if (state.rafId) { global.cancelAnimationFrame(state.rafId); state.rafId = 0; }
      state.running = false;
      if (handle) handle.webgl = false;
      if (!state.destroyed) report('lost');
    }
    function onRestored() {
      if (state.destroyed) return;
      state.fallback2d = null;
      if (initGL()) {
        state.lost = false;
        state.hashes = [];
        if (handle) handle.webgl = true;
        rebuild(state.model);
        planBakes();
        applyFit(computeFit(), true);
        report('restored');
        kick();
      }
    }
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onRestored, false);

    /* Hand the context back to the browser. Called for a mount that is being
       thrown away (destroy({ release: true })), and by `reapContexts` for one
       whose canvas has left the document. */
    function releaseContext(reason) {
      liveRec.dead = true;
      var gl = state.gl;
      if (!gl) return;
      disposeBakes();
      disposeChunks();
      if (state.prog) {
        try { gl.deleteProgram(state.prog.program); } catch (e) { /* ignore */ }
      }
      state.prog = null;
      state.gl = null;
      state.lost = true;
      if (handle) handle.webgl = false;
      if (state.rafId) { global.cancelAnimationFrame(state.rafId); state.rafId = 0; }
      state.running = false;
      try {
        var ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      } catch (e) { /* ignore */ }
      if (reason !== 'destroy' && !state.destroyed) report('lost');
    }
    var liveRec = { canvas: canvas, dead: false, release: releaseContext };

    /* ------------------------------------------------------- interaction */

    var pointers = {};
    var pinchDist = 0, lastTap = 0, dragMoved = 0;

    /* ---- shared rotation, used by the canvas's own pointer handlers AND by
       the host through handle.dragStart/dragMove/dragEnd. One implementation
       means the stitch button and the viewer sheet can never disagree about
       which way the model turns. ---- */

    /* Radians per CSS pixel: dragging the full width of the canvas turns the
       piece half a revolution, whatever size the canvas is, so it feels like
       the same physical ball in the button and in the sheet. */
    function dragScale() {
      var cssW = state.dpr > 0 ? state.w / state.dpr : state.w;
      return Math.PI / clamp(cssW || 320, 160, 900);
    }

    function dragBegin() {
      state.dragging = true;
      state.spinVel = 0;
      state.dragT = now();
      kick();
    }

    /* dx / dy are CSS pixels since the last move. Drag right -> the near face
       goes right; drag down -> the near face goes down and the top opens up. */
    function dragBy(dx, dy) {
      if (!state.dragging) dragBegin();
      var k = dragScale();
      /* The finger owns the yaw: an ease still on its way is dropped, and
         the offset the user leaves behind is kept until the next tap. */
      if (dx || dy) { state.followAnim = null; state.userTurned = true; }
      state.yaw += dx * k;
      state.userPitch = clamp(state.userPitch + dy * k, -PITCH_LIMIT, PITCH_LIMIT);
      var t = now();
      var ms = t - state.dragT;
      state.dragT = t;
      if (ms > 0) state.spinVel = clamp(dx * k * 1000 / ms, -FLICK_MAX, FLICK_MAX);
      kick();
    }

    function dragFinish() {
      if (!state.dragging) return;
      state.dragging = false;
      state.pauseUntil = now() + ROT_PAUSE;
      kick();
    }

    function onPointerDown(e) {
      if (!state.interactive) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
      var n = countPointers();
      if (n === 1) {
        dragBegin();
        dragMoved = 0;
      } else if (n === 2) {
        pinchDist = twoPointerDist();
      }
      e.preventDefault();
      kick();
    }
    function countPointers() { var n = 0; for (var k in pointers) if (pointers.hasOwnProperty(k)) n++; return n; }
    function twoPointerDist() {
      var a = null, b = null;
      for (var k in pointers) {
        if (!pointers.hasOwnProperty(k)) continue;
        if (!a) a = pointers[k]; else if (!b) b = pointers[k];
      }
      if (!a || !b) return 0;
      var dx = a.x - b.x, dy = a.y - b.y;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function onPointerMove(e) {
      if (!state.interactive) return;
      var p = pointers[e.pointerId];
      if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      var n = countPointers();
      if (n >= 2) {
        var d = twoPointerDist();
        if (pinchDist > 0 && d > 0) {
          state.zoom = clamp(state.zoom * (d / pinchDist), 0.35, 5);
          pinchDist = d;
        }
      } else if (state.dragging) {
        dragMoved += Math.abs(dx) + Math.abs(dy);
        dragBy(dx, dy);
      }
      e.preventDefault();
      kick();
    }
    function onPointerUp(e) {
      if (!state.interactive) return;
      delete pointers[e.pointerId];
      if (countPointers() < 2) pinchDist = 0;
      if (countPointers() === 0) {
        dragFinish();
        if (dragMoved < 6) {
          var t = now();
          // double-tap resets the view — viewer sheet only; the stitch button
          // drives rotation through the drag API and never calls this, so a
          // double tap there is two stitches, not a view reset.
          if (t - lastTap < 320) { resetView(); lastTap = 0; }
          else lastTap = t;
          state.spinVel = 0;
        }
      }
      kick();
    }
    function onWheel(e) {
      if (!state.interactive) return;
      e.preventDefault();
      var f = Math.exp(-e.deltaY * 0.0016);
      state.zoom = clamp(state.zoom * f, 0.35, 5);
      kick();
    }
    function onDblClick(e) { if (state.interactive) { e.preventDefault(); resetView(); } }

    function resetView() {
      state.zoom = 1;
      state.userPitch = 0;
      state.spinVel = 0;
      state.pauseUntil = 0;
      applyFit(computeFit(), false);
      if (state.follow) {
        // "home" in follow mode is the stitch being worked, at the front,
        // on the turn nearest wherever the user left it
        syncFollow('reset');
        kick();
        return;
      }
      state.yaw = state.model && state.model.mode === 'rows' ? 0 : -0.35;
      kick();
    }

    function bindInteraction(on) {
      var add = on ? 'addEventListener' : 'removeEventListener';
      if (global.PointerEvent) {
        canvas[add]('pointerdown', onPointerDown, false);
        canvas[add]('pointermove', onPointerMove, false);
        canvas[add]('pointerup', onPointerUp, false);
        canvas[add]('pointercancel', onPointerUp, false);
      }
      canvas[add]('wheel', onWheel, { passive: false });
      canvas[add]('dblclick', onDblClick, false);
      canvas.style.touchAction = on ? 'none' : '';
      canvas.style.cursor = on ? 'grab' : '';
    }

    /* ------------------------------------------------------------ public */

    function setModel(model, o) {
      if (state.destroyed) return;
      var animate = (o && o.animate) || 'none';
      /* The host may re-declare which frame this is and whether the piece is
         finished with every push: finishing the last round switches the
         viewer from "keep the worked row on screen" to "letterbox the whole
         piece honestly", and that has to take effect on the same push. */
      if (o && (o.fitPurpose === 'button' || o.fitPurpose === 'viewer' || o.fitPurpose === 'gallery')) {
        state.fitPurpose = o.fitPurpose;
      }
      if (o && o.finished !== undefined) state.fitFinished = !!o.finished;
      var prev = state.model;
      state.lastModelIn = model;
      piecesK = state.q ? state.q.pieces : 1;   // wave L: the whole garment's budget on this device
      /* wave L: on a lower tier a single big piece is drawn with fewer slices a
         round as well (tier 0 alone cannot bring a 300-round blanket under it) */
      if (state.q && state.q.budgetK < 1 && model && !model.pieces && Array.isArray(model.rounds) && model.rounds.length) {
        var lowVps = (LOD_TIERS[0].segs + 1) * (LOD_TIERS[0].rows[0] + 1) * (model.mode === 'rows' ? 2 : 1);
        var qb = (LOD_BUDGET[state.fitPurpose] || LOD_BUDGET.button) * state.q.budgetK;
        _sliceCap = clamp(Math.floor(qb / (model.rounds.length * lowVps)), 6, MAX_SLICES);
      }
      var next;
      var tN0 = now();
      try { next = normalizeModel(model, prev); } finally { piecesK = 1; _sliceCap = MAX_SLICES; }
      var tN1 = now();
      state.model = next;
      rebuild(next);
      var tN2 = now();
      updateTilt(!prev.rounds.length || state.reducedMotion);
      applyFit(computeFit(), !prev.rounds.length);
      planBakes();    // wave K (K2): after the fit, which sets the bake's resolution
      // wave L: where a push's time goes (the counter's row tap)
      state.stats.setMs = { normalize: tN1 - tN0, build: tN2 - tN1, fit: now() - tN2, geoReused: !!(prev.geo && next.geo === prev.geo) };
      /* Follow mode: the first model a canvas sees is faced at once; every
         later push eases to the absolute angle of the stitch being worked
         (a tap, an undo, a finished row, a jump — all the same rule). */
      if (state.follow) syncFollow(!prev.rounds.length ? 'snap' : animate);

      if (!state.reducedMotion && animate === 'stitch') {
        var ci = clamp(next.current, 0, Math.max(0, next.rounds.length - 1));
        var r = next.rounds[ci];
        if (r && r.doneSlices > 0) {
          state.anim = { band: ci, slice: r.doneSlices - 1, t0: now() };
        }
      }
      if (animate === 'round') {
        var gi = clamp(next.current, 0, Math.max(0, next.rounds.length - 1));
        // the ring that was just finished is normally the current one
        var gr = next.rounds[gi];
        if (gr && gr.doneSlices < gr.n && gi > 0) gi = gi - 1;
        state.glowAnim = { band: gi, t0: now() };
      }
      if (animate !== 'none') state.pauseUntil = now() + ROT_PAUSE;
      kick();
    }

    /**
     * @param {{release:boolean}} [o] `release: true` hands the GL context back
     *   to the browser (WEBGL_lose_context). Pass it when the <canvas> element
     *   itself is being thrown away — a canvas whose context has been lost can
     *   never get another one, so the app must NOT pass it for a canvas it
     *   intends to reuse.
     */
    function destroy(o) {
      if (state.destroyed) {
        if (o && o.release) { try { releaseContext('destroy'); } catch (e) { /* ignore */ } }
        return;
      }
      state.destroyed = true;
      state.onStatus = null;
      if (state.rafId) global.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
      if (state.resumeTimer) { global.clearTimeout(state.resumeTimer); state.resumeTimer = 0; }
      bindInteraction(false);
      canvas.removeEventListener('webglcontextlost', onLost, false);
      canvas.removeEventListener('webglcontextrestored', onRestored, false);
      global.removeEventListener('resize', onWinResize);
      if (ro) { try { ro.disconnect(); } catch (e) { /* ignore */ } }
      disposeBakes();
      disposeChunks();
      unregisterLive(liveRec);
      liveRec.dead = true;
      if (o && o.release) {
        releaseContext('destroy');
        state.fallback2d = null;
        return;
      }
      var gl = state.gl;
      if (gl && state.prog) gl.deleteProgram(state.prog.program);
      if (gl) {
        // clear the canvas but do NOT force context loss: the app reuses the
        // same <canvas> when it re-enters the project screen, and a lost
        // context can never be recreated on that element.
        try {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        } catch (e) { /* ignore */ }
      }
      state.gl = null; state.prog = null; state.fallback2d = null;
    }

    /* ------------------------------------------------------------- start */

    var ok = initGL();
    LIVE.push(liveRec);
    reapContexts(liveRec);
    resize();
    ensureSize(0);
    if (state.interactive) bindInteraction(true);
    kick();
    if (!ok) {
      /* asynchronously, so the host has its handle (and its DOM) before it is
         told to put a message up */
      global.setTimeout(function () { if (!state.destroyed) report(state.q.flat ? 'simple' : 'unavailable'); }, 0);
    }

    var handle = {
      webgl: ok,
      setModel: setModel,
      setPalette: setPalette,
      resize: resize,
      destroy: destroy,
      setInteractive: function (on) {
        on = !!on;
        if (on === state.interactive) return;
        bindInteraction(false);
        state.interactive = on;
        if (on) bindInteraction(true);
        else { state.zoom = 1; state.userPitch = 0; state.spinVel = 0; applyFit(computeFit(), false); }
        kick();
      },
      setReducedMotion: function (on) {
        state.reducedMotion = !!on;
        if (state.reducedMotion) {
          state.anim = null; state.spinVel = 0;
          // a follow move in flight lands where it was going, now
          if (state.followAnim) { state.yaw = state.followAnim.to; state.followAnim = null; }
          if (state.panAnim) { state.panX = state.panAnim.to; state.panAnim = null; }
        }
        kick();
      },
      /* Follow mode (wave F): turn the piece with the taps so the stitch
         being worked faces the viewer (rounds), or slide a wide sheet so it
         stays in the frame (rows), instead of turning on a clock. Off gives
         the old auto-rotate back after the usual pause. */
      setFollow: function (on) {
        on = !!on;
        if (state.destroyed || on === state.follow) return;
        state.follow = on;
        state.followKey = null;
        state.followYaw = null;    // the free spin moved the yaw: measure from it
        state.userTurned = false;
        // wave K: the tilt follows the switch (a free spin is about the upright piece)
        if (updateTilt(state.reducedMotion)) applyFit(computeFit(), false);
        if (on) {
          syncFollow('reset');
        } else {
          state.followAnim = null;
          if (state.panX) {
            if (state.reducedMotion) state.panX = 0;
            else state.panAnim = { from: state.panX, to: 0, t0: now(), dur: FOLLOW_PAN_MS };
          }
          state.pauseUntil = now() + ROT_PAUSE;
        }
        kick();
      },
      getFollow: function () { return !!state.follow; },
      resetView: resetView,
      /* CSS-pixel margins the piece must stay out of (the stitch button's
         number and pills). The fit box shrinks to what is left and the
         projection shifts so the piece is centred in the free area. */
      setSafeInsets: setSafeInsets,
      /** true while there is a working GL context on this canvas. */
      isLive: function () { return !!state.gl; },
      /* Wave K: a still of the piece for the share card. See snapshot(). */
      snapshot: function (o) { return snapshot(o); },
      /* K2: finish any bake now (a test, a snapshot that must show the fabric). */
      finishBake: function () { if (state.destroyed) return; while (bakeBusy()) { if (!bakeStep(Infinity) && bakeBusy()) break; } kick(); },
      /* Wave K: move the progress of an assembled view (a whole garment, a
         chained sock) or any model WITHOUT a rebuild. See setDone(). */
      setDone: function (ref, round, done, o) { return setDone(ref, round, done, o); },
      /* Wave L: draw the real model for about `ms` (default 1000), turning,
         and report the frame times. Never blocks: it only watches frames, so
         a tap during it is handled as usual. Resolves { frames, frameMs,
         submitMs, tier } (tier null when no frame was drawn, e.g. a hidden page). */
      benchmark: function (o) {
        var ms = Math.max(200, Math.min(5000, (o && o.ms) || 1000));
        return new Promise(function (resolve) {
          if (state.destroyed || !state.gl) { resolve({ frames: 0, frameMs: null, submitMs: null, tier: state.gl ? null : 'simple' }); return; }
          var b = { frames: [], submits: [], lastT: 0, until: now() + ms, sync: true, px: new Uint8Array(4) };
          var settled = false;
          var finish = function () {
            if (settled) return;
            settled = true;
            if (state.bench === b) state.bench = null;
            var s = b.frames.slice().sort(function (x, y) { return x - y; });
            var u = b.submits.slice().sort(function (x, y) { return x - y; });
            resolve({
              frames: b.frames.length,
              frameMs: s.length ? Math.round(s[Math.floor(s.length / 2)] * 10) / 10 : null,
              frameP90: s.length ? Math.round(s[Math.floor(s.length * 0.9)] * 10) / 10 : null,
              submitMs: u.length ? Math.round(u[Math.floor(u.length / 2)] * 100) / 100 : null,
              verts: state.stats.verts, tier: s.length >= 5 ? qualityPick(b.frames, b.submits) : null
            });
          };
          b.done = finish;
          state.bench = b;
          kick();
          global.setTimeout(finish, ms + 1500);   // a hidden page draws nothing: give up honestly
        });
      },
      /* Wave L: change this canvas's tier. 'simple' cannot be entered or left
         on a live canvas (a canvas keeps the kind of context it first had):
         the result says { remount: true } and the host mounts a fresh canvas. */
      setQuality: function (tier) {
        if (!QUALITY[tier] || state.destroyed) return { ok: false };
        var wasFlat = !!state.q.flat;
        if (!!QUALITY[tier].flat !== wasFlat) return { ok: false, remount: true };
        state.quality = tier;
        state.q = QUALITY[tier];
        state.noBake = opts.bake === false || !state.q.bake;
        state.hashes = [];
        if (state.lastModelIn) {
          var keep = state.model;
          state.model = normalizeModel(null);   // re-normalise from scratch at the new budget
          setModel(state.lastModelIn, { animate: 'none' });
          if (!state.model) state.model = keep;
        }
        kick();
        return { ok: true, remount: false };
      },
      snapshotBlob: function (o) {
        var c = snapshot(o);
        return new Promise(function (res) {
          if (!c || !c.toBlob) { res(null); return; }
          try { c.toBlob(function (b) { res(b || null); }, 'image/png'); } catch (e) { res(null); }
        });
      },
      /* Host-driven rotation for a canvas that cannot see pointers itself.
         Works whether or not `interactive` is on. */
      dragStart: function () { if (!state.destroyed) dragBegin(); },
      dragMove: function (dx, dy) { if (!state.destroyed) dragBy(dx || 0, dy || 0); },
      dragEnd: function () { if (!state.destroyed) dragFinish(); },
      getStats: function () {
        var s = state.stats;
        return {
          webgl: !!state.gl,
          status: state.status,
          lost: !!state.lost,
          fps: Math.round(s.fps * 10) / 10,
          /* Real frame time: the wall-clock gap between rendered frames while
             something is animating (02 #20). `submitMs` is the old `frameMs` —
             the JS submit loop, which never waits on the GPU and read 0.12 ms
             at 57k triangles. Both are here so nobody confuses them again. */
          frameMs: Math.round(s.frameMs * 100) / 100,
          submitMs: Math.round(s.submitMs * 100) / 100,
          buildMs: Math.round(s.buildMs * 100) / 100,
          rebuilt: s.rebuilt || 0,
          rebuilds: s.rebuilds || 0,      // wave K: how many times the geometry was rebuilt in all
          setMs: s.setMs || null,         // wave L: the last setModel, split (normalize / build / fit, geo reused?)
          // wave L: this canvas's quality tier and what it allows
          quality: {
            tier: state.quality,
            budget: Math.round((LOD_BUDGET[state.fitPurpose] || LOD_BUDGET.button) * state.q.budgetK),
            maxTier: state.q.maxTier, bake: !state.noBake
          },
          triangles: s.triangles,
          drawCalls: s.drawCalls,
          chunks: s.chunks,
          verts: s.verts,
          running: state.running,
          dpr: state.dpr,
          canvasPx: state.w + 'x' + state.h,
          stitchPx: r3(state.stitchPx || 0),
          tex: r3(state.tex),
          /* the stitch relief the chunks were built with (wave E): the tier,
             its grid, the stitch size it was picked for, how many chain-space
             slices were opened into holes, and how often a frame had to
             rebuild because the stitch size crossed a tier */
          lod: {
            tier: state.lod, name: LOD_TIERS[state.lod].name,
            segs: LOD_TIERS[state.lod].segs, rows: LOD_TIERS[state.lod].rows.slice(),
            px: r3(state.lodPx || 0), switches: state.lodSwitches,
            budget: LOD_BUDGET[state.fitPurpose] || LOD_BUDGET.button
          },
          holes: s.holes || 0,
          contexts: LIVE.length,
          /* the composed alpha future rounds and the pending grid actually
             render at — the number 02 #1 was about */
          ghostAlpha: {
            ghost: r3(GHOST_ALPHA * (state.ghostLin[3] == null ? 1 : state.ghostLin[3])),
            pending: r3(PENDING_ALPHA * (state.ghostLin[3] == null ? 1 : state.ghostLin[3])),
            marker: MARKER_ALPHA
          },
          /* Is this piece finished, and therefore was the working-round marker
             and the pending grid drawn at all? (06 #5.) `markerOn` is what the
             last frame really did, and is null until a frame has run. */
          finished: !!state.fitFinished || !!state.model.finished,
          markerOn: state.markerOn == null ? null : !!state.markerOn,
          /* the per-stitch bump the last rebuild actually used (06 #6): the
             absolute ceiling, the relative one, and the range over the bands */
          bump: {
            abs: r3(BUMP * SW), rel: BUMP_R,
            // the relief tiers (wave E): a higher relative ceiling and a floor
            relRelief: BUMP_R_RELIEF, floor: RELIEF_FLOOR,
            min: r3(state.bumpLo || 0), max: r3(state.bumpHi || 0)
          },
          /* `wedgeFrom`: the slice the over-count wedge started at on the last
             frame, -1 when none was drawn (always -1 on a finished piece) */
          alert: { mix: ALERT_MIX, glow: ALERT_GLOW,
            wedgeFrom: state.wedgeFrom == null ? -1 : state.wedgeFrom },
          insets: {
            top: state.insets.top, right: state.insets.right,
            bottom: state.insets.bottom, left: state.insets.left
          },
          // camera, so a test can assert direction without reading pixels
          yaw: Math.round(state.yaw * 1000) / 1000,
          pitch: Math.round((state.pitch + state.userPitch) * 1000) / 1000,
          userPitch: Math.round(state.userPitch * 1000) / 1000,
          zoom: Math.round(state.zoom * 1000) / 1000,
          fitScale: Math.round(state.fit.scale * 1000) / 1000,
          fitClamp: state.fitClamp || '',
          fitPurpose: state.fitPurpose,
          fitFinished: !!state.fitFinished,
          fitCy: Math.round(state.fit.cy * 1000) / 1000,
          dragging: !!state.dragging,
          /* follow mode (wave F): what it is aiming at and whether it is on
             its way. `angle` is where the working point sits on its ring
             (radians from stitch 0), `front` the ring angle facing the camera
             now (yaw + π/2), `target` the yaw it is easing to (unwrapped),
             `pan` the rows-mode slide. */
          follow: (function () {
            var tg = state.follow ? followTarget() : null;
            return {
              on: !!state.follow,
              angle: tg && tg.angle != null ? r3(tg.angle) : null,
              front: r3(state.yaw + FOLLOW_FRONT),
              target: state.followYaw == null ? null : r3(state.followYaw),
              animating: !!(state.followAnim || state.panAnim),
              trophy: followTrophy(),
              reason: tg ? (tg.finished ? 'finished' : (tg.reason || '')) : '',
              userTurned: !!state.userTurned,
              pan: r3(state.panX),
              key: state.followKey,
              // wave K: the tilt that stands a bent piece's working segment up
              tilt: {
                on: !!(state.tiltTo && state.tiltTo.deg > 0.01),
                deg: r3(state.tiltTo ? state.tiltTo.deg : 0),
                band: state.tiltBand,
                animating: !!state.tiltAnim
              }
            };
          }()),
          /* geometry, so a test or the gallery can assert the reference table
             without re-deriving it (01 ranked change 14) */
          geo: state.geo ? {
            height: r3(state.geo.height),
            width: r3(state.geo.width),
            maxRadius: r3(state.geo.maxRadius),
            aspect: r3(state.geo.aspect),
            equatorFrac: r3(state.geo.equatorFrac),
            corners: state.geo.corners || 0,
            ruffles: state.geo.ruffles || 0,
            slack: state.geo.slack,
            closedTop: !!state.geo.closedTop,
            closedBottom: !!state.geo.closedBottom,
            anchor: state.geo.anchor || null
          } : null,
          // wave K (K1): the whole piece on screen
          pieces: state.model.pieces ? {
            kind: state.model.pieceKind,
            count: state.model.pieceList.length,
            rounds: state.model.rounds.length, sliceCap: state.model.sliceCap, current: state.model.current,
            // K2: the baked pieces (texels = both textures)
            bake: (function () {
              var bs = state.bakes || [], o = { jobs: bs.length, ready: 0, failed: 0, rowsBuilt: 0, texels: 0, ms: r3(state.bakeMs || 0) };
              bs.forEach(function (b) { if (b.ready) o.ready++; if (b.failed) o.failed++; o.rowsBuilt += b.rowsBuilt; o.texels += 2 * b.w * b.h; });
              return o;
            }())
          } : null
        };
      }
    };
    return handle;
  }

  /* The inter-round profile, as numbers a test can assert: the old BULGE put
     the mid-band at +0.084 SW and the edges at −0.038 SW. */
  var BLG_MAX = -Infinity, BLG_MIN = Infinity;
  (function () {
    for (var t = 0; t < VROWS; t++) {
      if (BLG[t] > BLG_MAX) BLG_MAX = BLG[t];
      if (BLG[t] < BLG_MIN) BLG_MIN = BLG[t];
    }
  }());

  global.Diagram = {
    mount: mount,
    version: '1.9.0',
    /* Wave L: the quality tier of this device (docs/wave-l/api/data.md §7).
       get() → { tier, frameMs, at, source } | null; set(tier | null) is the
       "Looks slow? Use the simple view" switch (source 'chosen');
       measure(handle, { ms }) runs handle.benchmark and remembers the pick
       unless the maker chose one; pick(frames, submits) is the pure rule. */
    quality: {
      TIERS: ['high', 'mid', 'low', 'simple'],
      get: function () { return qualityRead(); },
      set: function (tier) {
        if (tier === null || tier === undefined) { qualityWrite(null); return null; }
        if (!QUALITY[tier]) return qualityRead();
        var o = { tier: tier, frameMs: null, at: Date.now(), source: 'chosen' };
        qualityWrite(o);
        return o;
      },
      pick: qualityPick,
      measure: function (handle, o) {
        if (!handle || typeof handle.benchmark !== 'function') return Promise.resolve(null);
        return handle.benchmark(o).then(function (res) {
          var cur = qualityRead();
          if (res && res.tier && !(cur && cur.source === 'chosen')) {
            qualityWrite({ tier: res.tier, frameMs: res.frameMs, submitMs: res.submitMs, verts: res.verts, at: Date.now(), source: 'measured' });
          }
          return res;
        });
      },
      onChange: function (fn) {
        if (typeof fn !== 'function') return function () {};
        qualitySubs.push(fn);
        return function () { var i = qualitySubs.indexOf(fn); if (i >= 0) qualitySubs.splice(i, 1); };
      },
      budgets: function (tier) { var q = QUALITY[tier] || QUALITY.high; return { budgetK: q.budgetK, maxTier: q.maxTier, pieces: q.pieces, bake: q.bake, flat: !!q.flat }; },
      lodFor: lodFor
    },
    /* Follow mode's pure arithmetic (wave F), for hosts and the test page.
       angle(index, count[, a0, aw])  ring angle of the working point
       yawFor(angle)                  camera yaw that puts that angle in front
       nearest(target, ref)           target moved by whole turns nearest ref
       step(prevYaw, index, count[, a0, aw])  the yaw follow mode lands on
       duration(deltaYaw)             ms for a move (150 for one stitch)
       ease(from, to, elapsedMs, durMs, reducedMotion)   reduced motion snaps
       pan(xWork, xMin, xMax, halfVisible)   rows: horizontal slide, 0 if it fits
       rotation(yaw, pitch)           the camera matrix buildView uses */
    follow: {
      FRONT: FOLLOW_FRONT, MS: FOLLOW_MS, MAX_MS: FOLLOW_MAX_MS, PAN_MS: FOLLOW_PAN_MS,
      angle: followAngle,
      yawFor: followYawFor,
      nearest: nearestTurn,
      step: followStep,
      duration: followDuration,
      ease: followEase,
      pan: followPan,
      rotation: function (yaw, pitch) { return cameraRot(yaw, pitch || 0, null); },
      // wave K (K4): the tilt for band i of a laid-out piece, and the yaw
      // that brings walked angle a of that band to the front under it
      tilt: followTilt,
      aim: followAim,
      rotVec: function (v) { return rotVec(v, null); }
    },
    // exposed for tests / tuning
    _consts: {
      SW: SW, SH_SC: (global.DiagramGeo ? global.DiagramGeo.SH_SC : FB_SH_SC),
      MAX_SLICES: MAX_SLICES, BUMP: BUMP,
      /* 06 #6: the bump is min(BUMP*SW, BUMP_R*R), and the scallop may use at
         most DIP_SPAN of the band's own height, so neither can reach past the
         ring two bands share. */
      BUMP_R: BUMP_R, BUMP_R_RELIEF: BUMP_R_RELIEF, RELIEF_FLOOR: RELIEF_FLOOR,
      DIP: DIP, DIP_SPAN: DIP_SPAN,
      /* bump at the two ends of the useful range, as a fraction of the ring:
         a 6-stitch ring (r 0.95) and a 48-stitch one (r 7.64) */
      BUMP_AT_6: Math.round(Math.min(BUMP * SW, BUMP_R * 6 / TAU) / (6 / TAU) * 1e4) / 1e4,
      BUMP_AT_48: Math.round(Math.min(BUMP * SW, BUMP_R * 48 / TAU) / (48 / TAU) * 1e4) / 1e4,
      FT_EDGES_ZERO: FT[0] === 0 && Math.abs(FT[VROWS - 1]) < 1e-12,
      ALERT_MIX: ALERT_MIX, ALERT_GLOW: ALERT_GLOW,
      GROOVE: GROOVE,
      BLG_MAX: Math.round(BLG_MAX * 1e6) / 1e6,
      BLG_MIN: Math.round(BLG_MIN * 1e6) / 1e6,
      BLG_EDGES_EQUAL: Math.abs(BLG[0] - BLG[VROWS - 1]) < 1e-12,
      GHOST_ALPHA: GHOST_ALPHA, PENDING_ALPHA: PENDING_ALPHA,
      MARKER_ALPHA: MARKER_ALPHA,
      TEX_GROOVE: TEX_GROOVE, TEX_V: TEX_V, TEX_SEAM: TEX_SEAM,
      MAX_LIVE: MAX_LIVE,
      FLOATS: FLOATS,
      SHADOW_ALPHA: SHADOW_ALPHA, JIT_LIGHT: JIT_LIGHT, JIT_AMP: JIT_AMP,
      PITCH_RETURN: PITCH_RETURN, ROT_PAUSE: ROT_PAUSE,
      LOD_TIERS: LOD_TIERS, LOD_BUDGET: LOD_BUDGET, LOD_HYST: LOD_HYST, LOD_MAX: LOD_MAX,
      AO_CAV: AO_CAV, HOLE_TOP: HOLE_TOP, HOLE_MIN_H: HOLE_MIN_H,
      RELIEF_PEAK: RELIEF_PEAK,
      geo: global.DiagramGeo ? global.DiagramGeo.version : null
    },
    /* Pure pieces of the relief builder, for test/diagram.test.html's
       renderer block: no GL context needed. `buildRound(mode, round, band,
       index, tier)` prepares a Model round and builds its band exactly as
       the renderer would, returning the typed arrays. */
    _relief: {
      descOf: descOf,
      relief: relief,
      lodFor: lodFor,
      /* wedgeFrom(model, current, finished) on a RAW model: normalises it */
      wedgeFrom: function (model, cur, done) { return wedgeFrom(normalizeModel(model, null), cur | 0, !!done); },
      stamp: function (D, tier, rows, sdir) { return stampOf(D, tier, rows, sdir); },
      buildRound: function (mode, round, band, index, tier) {
        var pr = prepRound(round, DEFAULT_YARN, null, index | 0);
        var g = buildRoundBand(mode === 'rows' ? 'rows' : 'rounds', pr, band, index | 0, tier | 0);
        if (g) g.prep = pr;
        return g;
      },
      /* wave H: the knitted twins. `pad` is a DiagramGeo.knitPartials entry. */
      knitDescOf: knitDescOf,
      knitSpan: knitSpan,
      buildKnitRound: function (mode, round, band, index, tier, pad) {
        var md = mode === 'rows' ? 'rows' : 'rounds';
        var pr = prepKnitRound(round, DEFAULT_YARN, null, index | 0, pad || null, md);
        var g = buildRoundBand(md, pr, band, index | 0, tier | 0);
        if (g) g.prep = pr;
        return g;
      },
      warp: function (g, warp, band) { return warpGeo(g, warp, band); },
      normalize: function (model) { return normalizeModel(model, null); },
      FLOATS: FLOATS
    }
  };

}(typeof window !== 'undefined' ? window : this));
