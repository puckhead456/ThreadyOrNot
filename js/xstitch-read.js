'use strict';
/* =====================================================================
 * xstitch-read.js — window.XSRead
 *
 * Read a cross-stitch chart back out of a PICTURE of a chart (a
 * screenshot, an image file, a rendered PDF page): one square per stitch.
 * Classic image arithmetic only — no inference, no network, no model
 * weights, no dependency. Contract: docs/wave-j/CONTRACT.md §1 and §3.
 *
 * This is not the photo converter (js/xstitch-photo.js), which invents a
 * chart from any photo. This recovers the chart that is already drawn.
 *
 * Pipeline (all of it in XSReadCore, which runs in a Web Worker)
 *   locate    page ground = mode of the outer ring; mask of "not ground";
 *             closing + connected components on a coarse grid; the
 *             largest component's box, edges refined at full resolution
 *             (or the crop / lattice the caller gave)
 *   lattice   per axis: gradient-energy profile -> autocorrelation for the
 *             period, DFT magnitude for a sub-pixel pitch; then a comb fit
 *             (pitch +-1.2 %, origin +-1/4 pitch, the count of squares
 *             fixed) on the thresholded edge profile. With a declared size
 *             the pitch starts from the box; without one from the period.
 *   sample    every square's inner window (a quarter pitch in from each
 *             side), dominant colour = the densest Lab mode among its
 *             pixels (grid lines, symbol ink and anti-aliasing do not move
 *             it); coherence = the share of pixels in that mode
 *   cluster   Lab histogram -> leader clusters -> Ward agglomeration (to
 *             the key's colour count + fabric when there is a key, by a
 *             distance rule when there is not) -> blend clean-up -> a few
 *             Lloyd passes over every square
 *   match     fabric (the ground cluster: border share, or the key's
 *             unstitched count), then a one-to-one Hungarian assignment of
 *             classes to key entries, count agreement weighted heavily and
 *             CIEDE2000 lightly. When the key prints counts, candidate
 *             lattices (detected / declared, small origin shifts) are each
 *             read honestly and the one whose read agrees best wins.
 *   symbols   (mode 'symbol', or auto on a black-and-white chart) each
 *             square binarised and reduced to a 10 x 10 coverage
 *             descriptor, clustered by shape, classes matched to key
 *             entries by stitch count only; the rest stay unmatched with
 *             their glyph so the app can ask
 *   assemble  [main thread] palette (key entries, or nearest DMC), symbols,
 *             XStitch.normalize, the Check (§3), a flat preview
 *
 * Threading, cancel tokens and the main-thread fallback follow
 * xstitch-photo.js exactly: the worker source is String(XSReadCore) +
 * String(xsrWorkerBody) in a Blob URL; one worker, jobs queued; cancel()
 * terminates a running worker job outright; without Workers the same core
 * runs one step per setTimeout tick.
 *
 * NOTE: the worker source is produced with Function.prototype.toString.
 * If this file is ever minified, keep XSReadCore and xsrWorkerBody out of
 * the mangling (they reference nothing outside themselves on purpose).
 *
 * Nothing here throws across the promise boundary: failure resolves
 * { ok:false, reason, message } with a message the app can show as is.
 * ===================================================================== */
(function () {

  var W = typeof window !== 'undefined' ? window : self;
  var VERSION = '2.1.0';

  /* largest picture handed to the core; bigger sources are drawn down */
  var MAX_PIXELS = 16000000;

  /* ================================================================== *
   * 1. The core — pure numerics, stringified into the Worker
   * ================================================================== */

  function XSReadCore() {
    'use strict';

    var now = (typeof performance !== 'undefined' && performance && performance.now)
      ? function () { return performance.now(); }
      : function () { return Date.now(); };

    /* ---- colour maths ------------------------------------------------ */

    var LIN = new Float32Array(256);
    (function () {
      for (var i = 0; i < 256; i++) {
        var c = i / 255;
        LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      }
    })();
    var XN = 0.95047, ZN = 1.08883;
    var LEPS = 216 / 24389, LKAP = 24389 / 27;
    var cbrt = Math.cbrt || function (v) { return Math.pow(v, 1 / 3); };
    function labF(t) { return t > LEPS ? cbrt(t) : (LKAP * t + 16) / 116; }

    /* sRGB bytes -> Lab into out[o..o+2] */
    function labOf(r, g, b, out, o) {
      var R = LIN[r], G = LIN[g], B = LIN[b];
      var X = 0.4124564 * R + 0.3575761 * G + 0.1804375 * B;
      var Y = 0.2126729 * R + 0.7151522 * G + 0.0721750 * B;
      var Z = 0.0193339 * R + 0.1191920 * G + 0.9503041 * B;
      var fx = labF(X / XN), fy = labF(Y), fz = labF(Z / ZN);
      out[o] = 116 * fy - 16;
      out[o + 1] = 500 * (fx - fy);
      out[o + 2] = 200 * (fy - fz);
    }

    /* Lab -> sRGB bytes (for class hex values) */
    function labToRgb(L, a, b) {
      var fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
      function inv(f) { var f3 = f * f * f; return f3 > LEPS ? f3 : (116 * f - 16) / LKAP; }
      var X = inv(fx) * XN, Y = inv(fy), Z = inv(fz) * ZN;
      var R = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
      var G = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
      var B = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
      function gam(c) {
        c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(c, 0), 1 / 2.4) - 0.055;
        c = Math.round(c * 255);
        return c < 0 ? 0 : (c > 255 ? 255 : c);
      }
      return [gam(R), gam(G), gam(B)];
    }

    var DEG = Math.PI / 180;
    var POW25_7 = 6103515625;
    function hueDeg(b, ap) {
      if (ap === 0 && b === 0) return 0;
      var h = Math.atan2(b, ap) / DEG;
      return h < 0 ? h + 360 : h;
    }
    /* CIEDE2000, kL = kC = kH = 1 */
    function de2000(L1, a1, b1, L2, a2, b2) {
      var C1 = Math.sqrt(a1 * a1 + b1 * b1), C2 = Math.sqrt(a2 * a2 + b2 * b2);
      var Cbar7 = Math.pow((C1 + C2) / 2, 7);
      var G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + POW25_7)));
      var ap1 = (1 + G) * a1, ap2 = (1 + G) * a2;
      var Cp1 = Math.sqrt(ap1 * ap1 + b1 * b1), Cp2 = Math.sqrt(ap2 * ap2 + b2 * b2);
      var hp1 = hueDeg(b1, ap1), hp2 = hueDeg(b2, ap2);
      var dLp = L2 - L1, dCp = Cp2 - Cp1, dhp;
      if (Cp1 * Cp2 === 0) dhp = 0;
      else {
        dhp = hp2 - hp1;
        if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360;
      }
      var dHp = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dhp * DEG / 2);
      var Lbp = (L1 + L2) / 2, Cbp = (Cp1 + Cp2) / 2, hbp;
      if (Cp1 * Cp2 === 0) hbp = hp1 + hp2;
      else if (Math.abs(hp1 - hp2) <= 180) hbp = (hp1 + hp2) / 2;
      else hbp = (hp1 + hp2 + (hp1 + hp2 < 360 ? 360 : -360)) / 2;
      var T = 1 - 0.17 * Math.cos((hbp - 30) * DEG) + 0.24 * Math.cos(2 * hbp * DEG) +
        0.32 * Math.cos((3 * hbp + 6) * DEG) - 0.20 * Math.cos((4 * hbp - 63) * DEG);
      var dTheta = 30 * Math.exp(-Math.pow((hbp - 275) / 25, 2));
      var Cbp7 = Math.pow(Cbp, 7);
      var Rc = 2 * Math.sqrt(Cbp7 / (Cbp7 + POW25_7));
      var L50 = (Lbp - 50) * (Lbp - 50);
      var Sl = 1 + 0.015 * L50 / Math.sqrt(20 + L50);
      var Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
      var Rt = -Math.sin(2 * dTheta * DEG) * Rc;
      var tl = dLp / Sl, tc = dCp / Sc, th = dHp / Sh;
      return Math.sqrt(tl * tl + tc * tc + th * th + Rt * tc * th);
    }

    function d76(lab, i, cent, j) {
      var dL = lab[i] - cent[j], da = lab[i + 1] - cent[j + 1], db = lab[i + 2] - cent[j + 2];
      return Math.sqrt(dL * dL + da * da + db * db);
    }

    /* ---- small helpers ------------------------------------------------ */

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function medianOf(arr, n) {
      var a = Array.prototype.slice.call(arr, 0, n);
      a.sort(function (x, y) { return x - y; });
      return a.length ? a[a.length >> 1] : 0;
    }

    /* ================================================================ *
     * Locate the chart rectangle
     * ================================================================ */

    function groundOf(d, w, h) {
      /* a wide ring: a phone screenshot often has a thin frame or a status
         bar at the very edge, and the page itself is what we want */
      var ring = Math.max(2, Math.round(Math.min(w, h) * 0.05));
      var hist = new Int32Array(4096);
      var sr = new Float64Array(4096), sg = new Float64Array(4096), sb = new Float64Array(4096);
      function add(x, y) {
        var o = (y * w + x) * 4;
        var k = ((d[o] >> 4) << 8) | ((d[o + 1] >> 4) << 4) | (d[o + 2] >> 4);
        hist[k]++; sr[k] += d[o]; sg[k] += d[o + 1]; sb[k] += d[o + 2];
      }
      var x, y;
      for (y = 0; y < h; y++) {
        if (y < ring || y >= h - ring) { for (x = 0; x < w; x++) add(x, y); }
        else { for (x = 0; x < ring; x++) { add(x, y); add(w - 1 - x, y); } }
      }
      var best = 0;
      for (var k = 1; k < 4096; k++) if (hist[k] > hist[best]) best = k;
      var n = hist[best] || 1;
      var total = 0;
      for (k = 0; k < 4096; k++) total += hist[k];
      return { r: sr[best] / n, g: sg[best] / n, b: sb[best] / n, share: hist[best] / Math.max(1, total) };
    }

    /**
     * locate(d, w, h, ground, sizeHint) -> { x, y, w, h, conf } | null
     * Coarse mask of "not page ground", closed, labelled; the biggest
     * component's box (plus whatever touches it), each edge then pulled in
     * past sparse furniture (ruler digits) and refined to a sub-pixel edge.
     */
    function locate(d, w, h, ground, sizeHint, mask) {
      var b = Math.max(1, Math.ceil(Math.max(w, h) / 450));
      var bw = Math.ceil(w / b), bh = Math.ceil(h / b);
      var cnt = new Uint16Array(bw * bh);
      var gr = ground.r, gg = ground.g, gb = ground.b;
      var x, y, i, o;
      var st = b >= 2 ? 2 : 1;   /* a big picture is looked at every other pixel */
      var colBlk = new Int32Array(w);
      for (x = 0; x < w; x++) colBlk[x] = (x / b) | 0;
      var R0 = gr | 0, G0 = gg | 0, B0 = gb | 0;
      /* the segmenter's verdict: what is surely not chart (a key panel, a
         photo, text) reads as page ground here */
      var mT = mask ? mask.T : 1, mCol = null;
      if (mask) { mCol = new Int32Array(w); for (x = 0; x < w; x++) mCol[x] = (x / mT) | 0; }
      function masked(xx, yy) { return mask && mask.m[((yy / mT) | 0) * mask.tw + mCol[xx]] === 1; }
      for (y = 0; y < h; y += st) {
        var row = ((y / b) | 0) * bw;
        var mrow = mask ? ((y / mT) | 0) * mask.tw : 0;
        o = y * w * 4;
        for (x = 0; x < w; x += st, o += 4 * st) {
          if (mask && mask.m[mrow + mCol[x]] === 1) continue;
          var e1 = d[o] - R0, e2 = d[o + 1] - G0, e3 = d[o + 2] - B0;
          if ((e1 < 0 ? -e1 : e1) + (e2 < 0 ? -e2 : e2) + (e3 < 0 ? -e3 : e3) > 30) cnt[row + colBlk[x]]++;
        }
      }
      var need = Math.max(1, Math.round(b * b / (4 * st * st)));
      var m = new Uint8Array(bw * bh);
      for (i = 0; i < m.length; i++) m[i] = cnt[i] >= need ? 1 : 0;

      /* closing, radius 2 blocks (separable max then min) */
      function morph(src, dilate, r) {
        var tmp = new Uint8Array(src.length), dst = new Uint8Array(src.length), xx, yy, k, v;
        for (yy = 0; yy < bh; yy++) {
          for (xx = 0; xx < bw; xx++) {
            v = dilate ? 0 : 1;
            for (k = -r; k <= r; k++) {
              var X = xx + k;
              var s = (X < 0 || X >= bw) ? (dilate ? 0 : 1) : src[yy * bw + X];
              if (dilate) { if (s) { v = 1; break; } } else if (!s) { v = 0; break; }
            }
            tmp[yy * bw + xx] = v;
          }
        }
        for (yy = 0; yy < bh; yy++) {
          for (xx = 0; xx < bw; xx++) {
            v = dilate ? 0 : 1;
            for (k = -r; k <= r; k++) {
              var Y = yy + k;
              var s2 = (Y < 0 || Y >= bh) ? (dilate ? 0 : 1) : tmp[Y * bw + xx];
              if (dilate) { if (s2) { v = 1; break; } } else if (!s2) { v = 0; break; }
            }
            dst[yy * bw + xx] = v;
          }
        }
        return dst;
      }
      var mc = morph(morph(m, true, 2), false, 2);

      /* components */
      var lab = new Int32Array(bw * bh);
      var comps = [];
      var stack = new Int32Array(bw * bh);
      for (i = 0; i < mc.length; i++) {
        if (!mc[i] || lab[i]) continue;
        var id = comps.length + 1;
        var c = { n: 0, x0: bw, y0: bh, x1: -1, y1: -1 };
        var sp = 0;
        stack[sp++] = i; lab[i] = id;
        while (sp) {
          var p = stack[--sp];
          var px = p % bw, py = (p / bw) | 0;
          c.n++;
          if (px < c.x0) c.x0 = px; if (px > c.x1) c.x1 = px;
          if (py < c.y0) c.y0 = py; if (py > c.y1) c.y1 = py;
          if (px > 0 && mc[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
          if (px < bw - 1 && mc[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
          if (py > 0 && mc[p - bw] && !lab[p - bw]) { lab[p - bw] = id; stack[sp++] = p - bw; }
          if (py < bh - 1 && mc[p + bw] && !lab[p + bw]) { lab[p + bw] = id; stack[sp++] = p + bw; }
        }
        comps.push(c);
      }
      if (!comps.length) return null;
      comps.sort(function (a, b2) { return b2.n - a.n; });
      var core = comps[0];
      var box = { x0: core.x0, y0: core.y0, x1: core.x1, y1: core.y1 };
      /* pull in pieces of the same chart separated by a gap (a white-fabric
         chart with no grid lines is many islands) */
      var marg = Math.max(3, Math.round(Math.max(bw, bh) * 0.01));
      var grown = true, used = [true];
      for (i = 1; i < comps.length; i++) used.push(false);
      while (grown) {
        grown = false;
        for (i = 1; i < comps.length; i++) {
          if (used[i]) continue;
          var q = comps[i];
          if (q.x1 < box.x0 - marg || q.x0 > box.x1 + marg || q.y1 < box.y0 - marg || q.y0 > box.y1 + marg) continue;
          /* a long thin thing outside the box (a rule line) never joins */
          var inside = q.x0 >= box.x0 && q.x1 <= box.x1 && q.y0 >= box.y0 && q.y1 <= box.y1;
          if (!inside && (q.y1 - q.y0 <= 2 || q.x1 - q.x0 <= 2)) continue;
          if (!inside && q.n < core.n * 0.002) continue;
          /* a frame drawn round the whole page (or the page itself) encloses
             the chart: it is not part of it */
          var qa = (q.x1 - q.x0 + 1) * (q.y1 - q.y0 + 1);
          if (!inside && (qa > (box.x1 - box.x0 + 1) * (box.y1 - box.y0 + 1) * 0.8 || q.n < qa * 0.08)) continue;
          used[i] = true; grown = true;
          if (q.x0 < box.x0) box.x0 = q.x0; if (q.x1 > box.x1) box.x1 = q.x1;
          if (q.y0 < box.y0) box.y0 = q.y0; if (q.y1 > box.y1) box.y1 = q.y1;
        }
      }
      var fx0 = box.x0 * b, fy0 = box.y0 * b;
      var fx1 = Math.min(w, (box.x1 + 1) * b), fy1 = Math.min(h, (box.y1 + 1) * b);
      if (fx1 - fx0 < 8 || fy1 - fy0 < 8) return null;

      /* per column / row: share of "on" pixels inside the box */
      function onFrac(axis, pos, a0, a1) {
        var on = 0, tot = 0, t;
        for (t = a0; t < a1; t++) {
          if (mask && (axis === 'x' ? masked(pos, t) : masked(t, pos))) { tot++; continue; }
          var oo = axis === 'x' ? (t * w + pos) * 4 : (pos * w + t) * 4;
          var df2 = Math.abs(d[oo] - gr) + Math.abs(d[oo + 1] - gg) + Math.abs(d[oo + 2] - gb);
          if (df2 > 30) on++;
          tot++;
        }
        return tot ? on / tot : 0;
      }
      /* is the chart a filled block (fabric drawn as a colour), or lines and
         marks on the page ground? Only a filled block has edges that can
         be pulled in past rulers and rules; the other kind is left to the
         grid lines */
      var fills = [];
      for (var fc = 0; fc < 21; fc++) {
        var fxp = Math.floor(fx0 + (fx1 - fx0) * (0.25 + 0.5 * fc / 20));
        fills.push(onFrac('x', fxp, Math.floor(fy0 + (fy1 - fy0) * 0.25), Math.floor(fy0 + (fy1 - fy0) * 0.75)));
      }
      fills.sort(function (a, b) { return a - b; });
      var filled = fills[10] >= 0.8;
      function edgeOf(axis, lo, hi, a0, a1, fromLow) {
        /* trim sparse columns from the outside in (never past 15 %) */
        var len = hi - lo, k, fr = [], mx = 0;
        var aa = a0 + Math.round((a1 - a0) * 0.1), ab = a1 - Math.round((a1 - a0) * 0.1);
        var span = Math.max(4, Math.round(len * 0.15));
        for (k = 0; k < span; k++) {
          var pos = fromLow ? lo + k : hi - 1 - k;
          var f = onFrac(axis, pos, aa, ab);
          fr.push(f);
          if (f > mx) mx = f;
        }
        var thr = Math.max(0.2, mx * 0.5);
        /* the edge is a strong line with chart behind it, not a lone rule
           line (a title underline, a caption rule) with page behind it */
        for (k = 0; k < fr.length; k++) {
          if (fr[k] < thr) continue;
          var solid = true;
          for (var q2 = 1; q2 <= 8 && k + q2 < fr.length; q2++) if (fr[k + q2] < 0.3) { solid = false; break; }
          if (solid) break;
        }
        if (k >= fr.length || !filled) k = 0; else solidEdges++;
        /* sub-pixel: linear crossing of the half level between k-1 and k */
        var prev = k > 0 ? fr[k - 1] : 0, cur = fr[k];
        var t2 = cur > prev ? clamp((thr - prev) / (cur - prev), 0, 1) : 0.5;
        var off = k - 1 + t2 + 0.5;
        return fromLow ? lo + off : hi - off;
      }
      var solidEdges = 0;
      var ex0 = edgeOf('x', fx0, fx1, fy0, fy1, true);
      var ex1 = edgeOf('x', fx0, fx1, fy0, fy1, false);
      var ey0 = edgeOf('y', fy0, fy1, fx0, fx1, true);
      var ey1 = edgeOf('y', fy0, fy1, fx0, fx1, false);
      if (!(ex1 - ex0 > 8 && ey1 - ey0 > 8)) { ex0 = fx0; ex1 = fx1; ey0 = fy0; ey1 = fy1; }
      return {
        x: ex0, y: ey0, w: ex1 - ex0, h: ey1 - ey0,
        fill: core.n / Math.max(1, (core.x1 - core.x0 + 1) * (core.y1 - core.y0 + 1)),
        share: ((ex1 - ex0) * (ey1 - ey0)) / (w * h),
        /* all four edges are solid steps from page to chart: sub-pixel exact */
        solid: solidEdges === 4
      };
    }

    /* ================================================================ *
     * Page segmenter (wave K, R2): where does a consistent lattice
     * actually exist, and what else is on the page
     * ================================================================ */

    var LAT_S = 0.3;   /* folded-variance share that makes a tile "lattice" */

    /** smallest strong autocorrelation peak of a profile: { p, s } | null */
    function acPeak(g, L, maxLag) {
      var hw = Math.max(3, Math.round(maxLag)), i, t;
      var cs = new Float64Array(L + 1);
      for (i = 0; i < L; i++) cs[i + 1] = cs[i] + g[i];
      var x = new Float32Array(L), r0 = 0;
      for (i = 0; i < L; i++) {
        var a = Math.max(0, i - hw), b = Math.min(L, i + hw + 1);
        x[i] = g[i] - (cs[b] - cs[a]) / (b - a);
        r0 += x[i] * x[i];
      }
      if (!(r0 > 1e-6)) return null;
      var tmax = Math.min(maxLag, L - 3);
      if (tmax < 4) return null;
      var R = new Float32Array(tmax + 2);
      for (t = 1; t <= tmax + 1 && t < L; t++) {
        var s = 0;
        for (i = 0; i + t < L; i++) s += x[i] * x[i + t];
        R[t] = s / r0 * L / (L - t);
      }
      var best = 0, peaks = [];
      for (t = 3; t <= tmax; t++) {
        if (R[t] > R[t - 1] && R[t] >= R[t + 1] && R[t] > 0.15) { peaks.push(t); if (R[t] > best) best = R[t]; }
      }
      for (i = 0; i < peaks.length; i++) {
        if (R[peaks[i]] < best * 0.6) continue;
        var pk = peaks[i], y0 = R[pk - 1], y1 = R[pk], y2 = R[pk + 1], den = y0 - 2 * y1 + y2;
        return { p: pk + (den < 0 ? clamp(0.5 * (y0 - y2) / den, -0.5, 0.5) : 0), s: R[pk] };
      }
      return null;
    }

    /**
     * findSwatches(d, w, h, ground) -> { rows, box, size } | null
     * A colour key: a column of solid swatches of one size, evenly spaced,
     * each with text to its right.
     */
    function findSwatches(d, w, h, ground, exclude, dbg) {
      var b = Math.max(2, Math.round(Math.min(w, h) / 450));
      var bw = Math.floor(w / b), bh = Math.floor(h / b), nb = bw * bh;
      if (bw < 8 || bh < 8) return null;
      var col = new Int32Array(nb), uni = new Uint8Array(nb), i, x, y;
      var gR = ground.r, gG = ground.g, gB = ground.b;
      function px(xx, yy) { var o = (yy * w + xx) * 4; return (d[o] << 16) | (d[o + 1] << 8) | d[o + 2]; }
      function l1(c1, c2) { return Math.abs((c1 >> 16) - (c2 >> 16)) + Math.abs(((c1 >> 8) & 255) - ((c2 >> 8) & 255)) + Math.abs((c1 & 255) - (c2 & 255)); }
      for (y = 0; y < bh; y++) {
        for (x = 0; x < bw; x++) {
          var x0 = x * b, y0 = y * b, c = px(x0 + (b >> 1), y0 + (b >> 1));
          var k = y * bw + x;
          col[k] = c;
          if (Math.abs((c >> 16) - gR) + Math.abs(((c >> 8) & 255) - gG) + Math.abs((c & 255) - gB) < 40) continue;
          if (l1(c, px(x0, y0)) > 30 || l1(c, px(x0 + b - 1, y0)) > 30 || l1(c, px(x0, y0 + b - 1)) > 30 || l1(c, px(x0 + b - 1, y0 + b - 1)) > 30) continue;
          uni[k] = 1;
        }
      }
      var lab = new Int32Array(nb), stack = new Int32Array(nb), comps = [];
      for (i = 0; i < nb; i++) {
        if (!uni[i] || lab[i]) continue;
        var id = comps.length + 1, seed = col[i], sp = 0;
        var cmp = { n: 0, x0: bw, y0: bh, x1: -1, y1: -1 };
        stack[sp++] = i; lab[i] = id;
        while (sp) {
          var p = stack[--sp], qx = p % bw, qy = (p / bw) | 0;
          cmp.n++;
          if (qx < cmp.x0) cmp.x0 = qx; if (qx > cmp.x1) cmp.x1 = qx;
          if (qy < cmp.y0) cmp.y0 = qy; if (qy > cmp.y1) cmp.y1 = qy;
          var nbr = [qx > 0 ? p - 1 : -1, qx < bw - 1 ? p + 1 : -1, qy > 0 ? p - bw : -1, qy < bh - 1 ? p + bw : -1];
          for (var j = 0; j < 4; j++) {
            var q = nbr[j];
            if (q < 0 || !uni[q] || lab[q] || l1(col[q], seed) > 40) continue;
            lab[q] = id; stack[sp++] = q;
          }
        }
        comps.push(cmp);
      }
      /* swatch candidates */
      var cand = [];
      for (i = 0; i < comps.length; i++) {
        var cc = comps[i], cw = cc.x1 - cc.x0 + 1, ch = cc.y1 - cc.y0 + 1;
        if (exclude) {
          var ecx = (cc.x0 + cc.x1 + 1) / 2 * b, ecy = (cc.y0 + cc.y1 + 1) / 2 * b;
          if (ecx >= exclude.x && ecx <= exclude.x + exclude.w && ecy >= exclude.y && ecy <= exclude.y + exclude.h) continue;   /* inside the chart */
        }
        if (cw < 3 || ch < 3 || ch > bh / 6 || cw > bw / 5) continue;
        var asp = cw / ch;
        if (asp < 0.5 || asp > 3.2) continue;
        if (cc.n < cw * ch * 0.55) continue;
        cand.push({ x0: cc.x0, y0: cc.y0, x1: cc.x1, y1: cc.y1, w: cw, h: ch, xc: (cc.x0 + cc.x1) / 2, yc: (cc.y0 + cc.y1) / 2 });
      }
      if (dbg) dbg.cand = cand.length;
      if (cand.length < 3) return null;
      /* columns: same left edge, same size */
      var runs = [];
      for (i = 0; i < cand.length; i++) {
        var a = cand[i], mem = [];
        for (var j2 = 0; j2 < cand.length; j2++) {
          var c2 = cand[j2];
          if (Math.abs(c2.x0 - a.x0) <= Math.max(1, a.w * 0.2) && Math.abs(c2.h - a.h) <= Math.max(1, a.h * 0.35) && Math.abs(c2.w - a.w) <= Math.max(1, a.w * 0.35)) mem.push(c2);
        }
        if (mem.length < 3) continue;
        mem.sort(function (u, v) { return u.yc - v.yc; });
        /* the longest evenly spaced run */
        var run = [mem[0]], bestRun = [mem[0]];
        for (var m = 1; m < mem.length; m++) {
          var gap = mem[m].yc - mem[m - 1].yc;
          /* rows of a key have a gap between swatches; squares of a chart touch */
          var ok = gap >= a.h * 0.95 && gap <= a.h * 3.5 && (run.length < 2 || Math.abs(gap - (run[1].yc - run[0].yc)) <= Math.max(2, a.h * 0.35));
          if (ok) run.push(mem[m]); else run = [mem[m]];
          if (run.length > bestRun.length) bestRun = run.slice();
        }
        if (bestRun.length >= 3) runs.push(bestRun);
      }
      runs.sort(function (u, v) { return v.length - u.length || u[0].x0 - v[0].x0 || u[0].y0 - v[0].y0; });
      if (dbg) { dbg.runs = runs.length; dbg.fails = []; }
      for (var ru = 0; ru < runs.length && ru < 30; ru++) { var got = keyRun(runs[ru]); if (got) return got; }
      return null;
      function keyRun(best) {
      /* a key's swatches stand on the page: page ground just left of each
         one (a chart's squares have more chart round them) */
      var standalone = 0;
      for (i = 0; i < best.length; i++) {
        var sl = best[i], gN = 0, aN = 0;
        var lx0 = Math.max(0, (sl.x0 - Math.max(2, Math.round(Math.min(sl.w, sl.h) * 0.6))) * b), lx1 = Math.max(0, sl.x0 * b - 2);
        for (y = sl.y0 * b; y <= Math.min(h - 1, (sl.y1 + 1) * b - 1); y += 2) {
          for (x = lx0; x < lx1; x += 2) {
            var o3 = (y * w + x) * 4;
            aN++;
            if (Math.abs(d[o3] - gR) + Math.abs(d[o3 + 1] - gG) + Math.abs(d[o3 + 2] - gB) < 40) gN++;
          }
        }
        var leftOk = aN && gN / aN >= 0.6;
        /* or page between the swatch and its text */
        var rx0 = (sl.x1 + 1) * b + 1, rx1 = Math.min(w, rx0 + Math.max(4, Math.round(Math.min(sl.w, sl.h) * b * 0.4))), rg = 0, ra = 0;
        for (y = sl.y0 * b; y <= Math.min(h - 1, (sl.y1 + 1) * b - 1); y += 2) {
          for (x = rx0; x < rx1; x += 2) {
            var o5 = (y * w + x) * 4;
            ra++;
            if (Math.abs(d[o5] - gR) + Math.abs(d[o5 + 1] - gG) + Math.abs(d[o5 + 2] - gB) < 40) rg++;
          }
        }
        if (leftOk || (ra && rg / ra >= 0.6)) standalone++;
      }
      if (standalone < Math.max(3, best.length * 0.7)) { if (dbg) dbg.fails.push('alone ' + standalone + '/' + best.length + ' at ' + best[0].x0 * b + ',' + best[0].y0 * b); return null; }
      /* text to the right of each swatch */
      var withText = 0, s0 = best[0];
      for (i = 0; i < best.length; i++) {
        var sw = best[i], on = 0, tot = 0;
        var xa = (sw.x1 + 1) * b + Math.round(sw.w * b * 0.2), xb = Math.min(w, xa + sw.h * b * 10);
        for (y = sw.y0 * b; y <= Math.min(h - 1, (sw.y1 + 1) * b - 1); y += 2) {
          for (x = xa; x < xb; x += 2) {
            var o2 = (y * w + x) * 4;
            tot++;
            if (Math.abs(d[o2] - gR) + Math.abs(d[o2 + 1] - gG) + Math.abs(d[o2 + 2] - gB) > 90) on++;
          }
        }
        if (tot && on / tot > 0.02 && on / tot < 0.7) withText++;
      }
      if (withText < 3) { if (dbg) dbg.fails.push('text ' + withText + '/' + best.length + ' at ' + best[0].x0 * b + ',' + best[0].y0 * b); return null; }
      var last = best[best.length - 1];
      return {
        rows: best.length,
        box: { x: s0.x0 * b, y: s0.y0 * b, w: Math.min(w - s0.x0 * b, s0.w * b * 12), h: (last.y1 + 1 - s0.y0) * b },
        size: s0.h * b
      };
      }
    }

    /**
     * segment(d, w, h, ground) -> { T, tw, th, pitch, regions, chart, mask, kind }
     * Tile map (T px tiles): per tile the column / row gradient profiles,
     * page-ground share, how sharp its colour steps are. A global pitch from
     * windowed autocorrelation (squares are square: x and y must agree);
     * then each tile's lattice strength and phase from the Fourier
     * coefficient of its 3 x 3 neighbourhood at that pitch. The chart is the
     * largest phase-consistent lattice region (plus the flat fills it
     * encloses); everything else is a key, a photo, text or other.
     */
    function segment(d, w, h, ground) {
      /* a big picture is looked at half size (a square of 6 px stays 3) */
      if (w * h <= 2500000) return segmentAt(d, w, h, ground, 1);
      var w2 = w >> 1, h2 = h >> 1, d2 = new Uint8ClampedArray(w2 * h2 * 4);
      for (var yy = 0; yy < h2; yy++) {
        var oa = (2 * yy * w) * 4, ob = oa + w * 4, o2 = yy * w2 * 4;
        for (var xx = 0; xx < w2; xx++, oa += 8, ob += 8, o2 += 4) {
          d2[o2] = (d[oa] + d[oa + 4] + d[ob] + d[ob + 4] + 2) >> 2;
          d2[o2 + 1] = (d[oa + 1] + d[oa + 5] + d[ob + 1] + d[ob + 5] + 2) >> 2;
          d2[o2 + 2] = (d[oa + 2] + d[oa + 6] + d[ob + 2] + d[ob + 6] + 2) >> 2;
          d2[o2 + 3] = 255;
        }
      }
      return segmentAt(d2, w2, h2, ground, 2);
    }

    function segmentAt(d, w, h, ground, SC, Tforce) {
      var T = Tforce || Math.max(12, Math.min(48, Math.round(Math.max(w, h) / 64)));
      var tw = Math.ceil(w / T), th = Math.ceil(h / T), nt = tw * th;
      var colX = new Float32Array(nt * T), rowY = new Float32Array(nt * T);
      var ngN = new Float32Array(nt), pxN = new Float32Array(nt), stepN = new Float32Array(nt), midN = new Float32Array(nt);
      var chrS = new Float32Array(nt);
      var R0 = ground.r, G0 = ground.g, B0 = ground.b;
      var tmA = now(), sy = w * h > 8e6 ? 2 : 1, x, y, t, i;
      var tOfX = new Int32Array(w);
      for (x = 0; x < w; x++) tOfX[x] = (x / T) | 0;
      for (y = 1; y < h; y += sy) {
        var ty = (y / T) | 0, rowT = ty * tw, yi = y - ty * T;
        var o = (y * w + 1) * 4;
        for (x = 1; x < w; x++, o += 4) {
          var r = d[o], g = d[o + 1], bb = d[o + 2];
          var dx = Math.abs(r - d[o - 4]) + Math.abs(g - d[o - 3]) + Math.abs(bb - d[o - 2]);
          var ou = o - w * 4;
          var dy = Math.abs(r - d[ou]) + Math.abs(g - d[ou + 1]) + Math.abs(bb - d[ou + 2]);
          var tx = tOfX[x];
          t = rowT + tx;
          colX[t * T + x - tx * T] += dx;
          rowY[t * T + yi] += dy;
          pxN[t]++;
          if (Math.abs(r - R0) + Math.abs(g - G0) + Math.abs(bb - B0) > 30) ngN[t]++;
          if (dx > 12) { stepN[t]++; if (dx < 70) midN[t]++; }
          var mx = r > g ? (r > bb ? r : bb) : (g > bb ? g : bb), mn = r < g ? (r < bb ? r : bb) : (g < bb ? g : bb);
          chrS[t] += mx - mn;
        }
      }
      var tm0 = now(), tms = {};
      /* 1. the pitch: windows of B x B tiles */
      var B = Math.max(3, Math.ceil(128 / T)), WL = B * T, lag = Math.min(80, Math.floor(WL / 2.2));
      var Px = new Float32Array(WL), Py = new Float32Array(WL), votes = [];
      var wstep = B, wx, wy, j;
      for (wy = 0; wy + B <= th; wy += wstep) {
        for (wx = 0; wx + B <= tw; wx += wstep) {
          var ngs = 0, pxs = 0;
          for (var a1 = 0; a1 < B; a1++) for (var a2 = 0; a2 < B; a2++) { t = (wy + a1) * tw + wx + a2; ngs += ngN[t]; pxs += pxN[t]; }
          if (!pxs || ngs / pxs < 0.04) continue;
          for (j = 0; j < WL; j++) { Px[j] = 0; Py[j] = 0; }
          for (var a3 = 0; a3 < B; a3++) {
            for (var a4 = 0; a4 < B; a4++) {
              t = (wy + a3) * tw + wx + a4;
              var ob = t * T;
              for (j = 0; j < T; j++) { Px[a4 * T + j] += colX[ob + j]; Py[a3 * T + j] += rowY[ob + j]; }
            }
          }
          var ax = acPeak(Px, WL, lag), ay = acPeak(Py, WL, lag);
          if (!ax || !ay) continue;
          var ratio = ax.p / ay.p, pp;
          if (Math.abs(ratio - 1) < 0.06) pp = (ax.p + ay.p) / 2;
          else if (Math.abs(ratio - 2) < 0.12 || Math.abs(ratio - 0.5) < 0.03) pp = Math.min(ax.p, ay.p);
          else continue;
          votes.push({ p: pp, w: Math.min(ax.s, ay.s) });
        }
      }
      var res = { T: T, tw: tw, th: th, pitch: null, regions: [], chart: null, mask: null, key: null };
      var acc = {}, bk = null, bv = 0;
      for (i = 0; i < votes.length; i++) {
        var key = Math.round(Math.log(votes[i].p) / 0.015);
        acc[key] = (acc[key] || 0) + votes[i].w;
      }
      for (var kk in acc) {
        if (!acc.hasOwnProperty(kk)) continue;
        var kv = +kk, sc = acc[kv] + (acc[kv - 1] || 0) + (acc[kv + 1] || 0);
        if (sc > bv) { bv = sc; bk = kv; }
      }
      var p0 = null;
      if (bk !== null && bv >= 1.2) {
        var sp = 0, sw2 = 0;
        for (i = 0; i < votes.length; i++) {
          var kq = Math.round(Math.log(votes[i].p) / 0.015);
          if (Math.abs(kq - bk) <= 1) { sp += votes[i].p * votes[i].w; sw2 += votes[i].w; }
        }
        p0 = sp / sw2;
        /* a tile neighbourhood must span a couple of squares */
        if (!Tforce && p0 > T * 1.2) return segmentAt(d, w, h, ground, SC, Math.min(160, Math.ceil(p0)));
      }
      tms.pass = tm0 - tmA; tms.votes = now() - tm0;
      /* 2. lattice strength per tile at the pitch (refined): the tile's 3 x 3
         neighbourhood profile folded modulo the pitch. Whatever is drawn in
         a square (grid lines, a symbol, a stitched X) repeats square after
         square, so the folded profile keeps the variance; text, photos and
         key tables do not repeat at this pitch and fold flat. */
      var NB = 16, FXs = null, FYs = null, NXb = null, NYb = null;
      var Sx1 = new Float32Array(nt), Sx2 = new Float32Array(nt), Sy1 = new Float32Array(nt), Sy2 = new Float32Array(nt);
      var Nx1 = new Float32Array(nt), Ny1 = new Float32Array(nt);
      for (t = 0; t < nt; t++) {
        var obq = t * T;
        for (j = 0; j < T; j++) {
          var vx = colX[obq + j], vy = rowY[obq + j];
          Sx1[t] += vx; Sx2[t] += vx * vx; Sy1[t] += vy; Sy2[t] += vy * vy;
        }
      }
      function folds(p) {
        NB = Math.max(6, Math.min(16, Math.round(p)));
        FXs = new Float32Array(nt * NB); FYs = new Float32Array(nt * NB);
        NXb = new Float32Array(nt * NB); NYb = new Float32Array(nt * NB);
        var bx = new Int32Array(w), by = new Int32Array(h), q;
        for (q = 0; q < w; q++) { var fq = q / p; bx[q] = Math.min(NB - 1, ((fq - Math.floor(fq)) * NB) | 0); }
        for (q = 0; q < h; q++) { var fr = q / p; by[q] = Math.min(NB - 1, ((fr - Math.floor(fr)) * NB) | 0); }
        for (var tt = 0; tt < nt; tt++) {
          var tx2 = tt % tw, ty2 = (tt / tw) | 0, ob2 = tt * T, fb = tt * NB;
          for (var jj = 0; jj < T; jj++) {
            var X = tx2 * T + jj, Y = ty2 * T + jj;
            if (X < w) { FXs[fb + bx[X]] += colX[ob2 + jj]; NXb[fb + bx[X]]++; }
            if (Y < h) { FYs[fb + by[Y]] += rowY[ob2 + jj]; NYb[fb + by[Y]]++; }
          }
        }
      }
      var fsx = new Float64Array(16), fnx = new Float64Array(16), fsy = new Float64Array(16), fny = new Float64Array(16);
      function win(tt, out) {
        var tx3 = tt % tw, ty3 = (tt / tw) | 0, s1x = 0, s2x = 0, s1y = 0, s2y = 0, nx3 = 0, ny3 = 0, np = 0, b;
        for (b = 0; b < NB; b++) { fsx[b] = 0; fnx[b] = 0; fsy[b] = 0; fny[b] = 0; }
        for (var u = -1; u <= 1; u++) {
          var Y2 = ty3 + u;
          if (Y2 < 0 || Y2 >= th) continue;
          for (var v = -1; v <= 1; v++) {
            var X2 = tx3 + v;
            if (X2 < 0 || X2 >= tw) continue;
            var q2 = Y2 * tw + X2, fb2 = q2 * NB;
            s1x += Sx1[q2]; s2x += Sx2[q2]; s1y += Sy1[q2]; s2y += Sy2[q2]; np += pxN[q2];
            for (b = 0; b < NB; b++) { fsx[b] += FXs[fb2 + b]; fnx[b] += NXb[fb2 + b]; fsy[b] += FYs[fb2 + b]; fny[b] += NYb[fb2 + b]; }
          }
        }
        for (b = 0; b < NB; b++) { nx3 += fnx[b]; ny3 += fny[b]; }
        var mx2 = nx3 ? s1x / nx3 : 0, my2 = ny3 ? s1y / ny3 : 0, bvx = 0, bvy = 0;
        for (b = 0; b < NB; b++) {
          if (fnx[b]) { var ex2 = fsx[b] / fnx[b] - mx2; bvx += fnx[b] * ex2 * ex2; }
          if (fny[b]) { var ey2 = fsy[b] / fny[b] - my2; bvy += fny[b] * ey2 * ey2; }
        }
        var tvx = s2x - nx3 * mx2 * mx2, tvy = s2y - ny3 * my2 * my2;
        /* a random profile folds to about NB / N of its variance */
        var bx0 = NB / Math.max(1, nx3 / 3), by0 = NB / Math.max(1, ny3 / 3);
        out.sx = tvx > 0 ? clamp((bvx / tvx - bx0) / (1 - bx0), 0, 1) : 0;
        out.sy = tvy > 0 ? clamp((bvy / tvy - by0) / (1 - by0), 0, 1) : 0;
        out.e = np ? (s1x + s1y) / (2 * np) : 0;
        return out;
      }
      var kind = new Uint8Array(nt);   /* 0 ground, 1 lattice, 2 flat, 3 other */
      var SX = new Float32Array(nt), SY = new Float32Array(nt);
      if (p0) {
        var bestP = p0, bestS = -1, wo = {};
        for (var kq2 = -3; kq2 <= 3; kq2++) {
          var pc = p0 * (1 + kq2 * 0.006);
          folds(pc);
          var ssum = 0;
          for (t = 0; t < nt; t += 3) { if (ngN[t] < pxN[t] * 0.04) continue; win(t, wo); ssum += wo.sx + wo.sy; }
          if (ssum > bestS) { bestS = ssum; bestP = pc; }
        }
        folds(bestP);
        res.pitch = bestP;
      }
      tms.folds = now() - tm0;
      /* the picture against itself shifted by a whole square and by half
         one: inside a chart a square looks like its neighbour far more often
         than like the half-square next to it (runs of one colour, the same
         symbol, the grid line on the grid line); text and photos do not care */
      var dPx = new Float32Array(nt), dHx = new Float32Array(nt), dPy = new Float32Array(nt), dHy = new Float32Array(nt), dN = new Float32Array(nt);
      if (res.pitch) {
        /* the whole-square shift is sub-pixel (linear between two pixels) */
        var P = Math.max(2, Math.floor(res.pitch)), fP = res.pitch - P, gP = 1 - fP, H = Math.max(1, Math.round(res.pitch / 2));
        for (y = 0; y + P + 1 < h; y += 2) {
          var rT = ((y / T) | 0) * tw;
          for (x = 0; x + P + 1 < w; x += 2) {
            var o0 = (y * w + x) * 4, oP = o0 + P * 4, oH = o0 + H * 4, oPy = o0 + P * w * 4, oHy = o0 + H * w * 4, oP2 = oPy + w * 4;
            var r0 = d[o0], g0 = d[o0 + 1], b0 = d[o0 + 2];
            var t2 = rT + tOfX[x];
            dPx[t2] += Math.abs(r0 - gP * d[oP] - fP * d[oP + 4]) + Math.abs(g0 - gP * d[oP + 1] - fP * d[oP + 5]) + Math.abs(b0 - gP * d[oP + 2] - fP * d[oP + 6]);
            dHx[t2] += Math.abs(r0 - d[oH]) + Math.abs(g0 - d[oH + 1]) + Math.abs(b0 - d[oH + 2]);
            dPy[t2] += Math.abs(r0 - gP * d[oPy] - fP * d[oP2]) + Math.abs(g0 - gP * d[oPy + 1] - fP * d[oP2 + 1]) + Math.abs(b0 - gP * d[oPy + 2] - fP * d[oP2 + 2]);
            dHy[t2] += Math.abs(r0 - d[oHy]) + Math.abs(g0 - d[oHy + 1]) + Math.abs(b0 - d[oHy + 2]);
            dN[t2]++;
          }
        }
      }
      var SR = new Float32Array(nt);
      function shiftRatio(tt) {
        var tx4 = tt % tw, ty4 = (tt / tw) | 0, a = 0, bq = 0, c = 0, e = 0, n = 0;
        for (var u = -1; u <= 1; u++) {
          for (var v = -1; v <= 1; v++) {
            var X3 = tx4 + v, Y3 = ty4 + u;
            if (X3 < 0 || Y3 < 0 || X3 >= tw || Y3 >= th) continue;
            var q9 = Y3 * tw + X3;
            a += dPx[q9]; bq += dHx[q9]; c += dPy[q9]; e += dHy[q9]; n += dN[q9];
          }
        }
        if (!n || bq / n < 4 || e / n < 4) return 9;
        return Math.max(a / bq, c / e);
      }
      tms.shift = now() - tm0;
      var wo2 = {};
      for (t = 0; t < nt; t++) {
        var share = pxN[t] ? ngN[t] / pxN[t] : 0, stepD = pxN[t] ? stepN[t] / pxN[t] : 0;
        if (p0) { win(t, wo2); SX[t] = wo2.sx; SY[t] = wo2.sy; SR[t] = shiftRatio(t); }
        if (share < 0.02 && stepD < 0.01) kind[t] = 0;
        else if (p0 && wo2.e >= 2 && ((wo2.sx >= LAT_S && wo2.sy >= LAT_S) || SR[t] <= 0.65)) kind[t] = 1;
        else if (share > 0.9 && stepD < 0.02) kind[t] = 2;
        else kind[t] = 3;
      }
      res.tiles = { kind: kind, sx: SX, sy: SY, sr: SR };
      /* 3. lattice regions: phase-consistent neighbours */
      /* a bold 10-line or a centre line breaks the lattice locally: close
         one-tile gaps (3 x 3 dilation, then erosion) before labelling */
      var dil = new Uint8Array(nt), clo = new Uint8Array(nt);
      for (t = 0; t < nt; t++) {
        if (kind[t] !== 1) continue;
        var cx0 = t % tw, cy0 = (t / tw) | 0;
        for (var e1 = -1; e1 <= 1; e1++) for (var e2 = -1; e2 <= 1; e2++) {
          var ex3 = cx0 + e2, ey3 = cy0 + e1;
          if (ex3 >= 0 && ey3 >= 0 && ex3 < tw && ey3 < th) dil[ey3 * tw + ex3] = 1;
        }
      }
      for (t = 0; t < nt; t++) {
        if (!dil[t]) continue;
        var cx1 = t % tw, cy1 = (t / tw) | 0, all = 1;
        for (var e3 = -1; e3 <= 1 && all; e3++) for (var e4 = -1; e4 <= 1; e4++) {
          var ex4 = cx1 + e4, ey4 = cy1 + e3;
          if (ex4 >= 0 && ey4 >= 0 && ex4 < tw && ey4 < th && !dil[ey4 * tw + ex4]) { all = 0; break; }
        }
        if (all && kind[t] !== 0) clo[t] = 1;
      }
      for (t = 0; t < nt; t++) if (kind[t] === 1) clo[t] = 1;
      var comp = new Int32Array(nt), stack = new Int32Array(nt), regs = [];
      for (t = 0; t < nt; t++) {
        if (!clo[t] || comp[t]) continue;
        var cid = regs.length + 1, spn = 0, rg = { id: cid, lat: 0, n: 0, x0: tw, y0: th, x1: -1, y1: -1 };
        stack[spn++] = t; comp[t] = cid;
        while (spn) {
          var q3 = stack[--spn], qx = q3 % tw, qy = (q3 / tw) | 0;
          if (kind[q3] === 1) rg.lat++;
          rg.n++;
          if (qx < rg.x0) rg.x0 = qx; if (qx > rg.x1) rg.x1 = qx;
          if (qy < rg.y0) rg.y0 = qy; if (qy > rg.y1) rg.y1 = qy;
          var nb4 = [qx > 0 ? q3 - 1 : -1, qx < tw - 1 ? q3 + 1 : -1, qy > 0 ? q3 - tw : -1, qy < th - 1 ? q3 + tw : -1];
          for (var z = 0; z < 4; z++) {
            var q4 = nb4[z];
            if (q4 < 0 || comp[q4] || !clo[q4]) continue;
            comp[q4] = cid; stack[spn++] = q4;
          }
        }
        regs.push(rg);
      }
      regs.sort(function (a, b2) { return b2.lat - a.lat || a.id - b2.id; });
      /* flat fills join the lattice region they touch (largest first) */
      for (var ri = 0; ri < regs.length; ri++) {
        var R = regs[ri], spf = 0;
        for (t = 0; t < nt; t++) if (comp[t] === R.id) stack[spf++] = t;
        while (spf) {
          var q5 = stack[--spf], q5x = q5 % tw, q5y = (q5 / tw) | 0;
          var nb5 = [q5x > 0 ? q5 - 1 : -1, q5x < tw - 1 ? q5 + 1 : -1, q5y > 0 ? q5 - tw : -1, q5y < th - 1 ? q5 + tw : -1];
          for (var z2 = 0; z2 < 4; z2++) {
            var q6 = nb5[z2];
            if (q6 < 0 || comp[q6] || kind[q6] !== 2) continue;
            comp[q6] = R.id; stack[spf++] = q6; R.n++;
            var q6x = q6 % tw, q6y = (q6 / tw) | 0;
            if (q6x < R.x0) R.x0 = q6x; if (q6x > R.x1) R.x1 = q6x;
            if (q6y < R.y0) R.y0 = q6y; if (q6y > R.y1) R.y1 = q6y;
          }
        }
      }
      var chart = regs.length && regs[0].lat >= 6 ? regs[0] : null;
      /* the region's own edge squares are often sparse (a margin of empty
         grid, a ragged design edge): grow each side while the strip outside
         still looks like lattice and not like page, text or a key */
      if (chart) {
        var latish = function (tq) { return kind[tq] === 1 || kind[tq] === 2 || (kind[tq] !== 0 && (SR[tq] <= 0.9 || (SX[tq] >= 0.15 && SY[tq] >= 0.15))); };
        var strip = function (side) {
          var a = 0, n = 0, u;
          if (side === 0 && chart.x0 > 0) { for (u = chart.y0; u <= chart.y1; u++) { n++; if (latish(u * tw + chart.x0 - 1)) a++; } }
          if (side === 1 && chart.x1 < tw - 1) { for (u = chart.y0; u <= chart.y1; u++) { n++; if (latish(u * tw + chart.x1 + 1)) a++; } }
          if (side === 2 && chart.y0 > 0) { for (u = chart.x0; u <= chart.x1; u++) { n++; if (latish((chart.y0 - 1) * tw + u)) a++; } }
          if (side === 3 && chart.y1 < th - 1) { for (u = chart.x0; u <= chart.x1; u++) { n++; if (latish((chart.y1 + 1) * tw + u)) a++; } }
          return n ? a / n : 0;
        };
        for (var side = 0; side < 4; side++) {
          for (var gstep = 0; gstep < 3; gstep++) {
            if (strip(side) < 0.6) break;
            if (side === 0) chart.x0--; else if (side === 1) chart.x1++; else if (side === 2) chart.y0--; else chart.y1++;
          }
        }
      }
      function boxOf(rg2) {
        var bx = rg2.x0 * T, by = rg2.y0 * T;
        return { x: bx * SC, y: by * SC, w: (Math.min(w, (rg2.x1 + 1) * T) - bx) * SC, h: (Math.min(h, (rg2.y1 + 1) * T) - by) * SC };
      }
      var pitchF = res.pitch ? res.pitch * SC : null;
      var regions = [];
      for (ri = 0; ri < regs.length; ri++) {
        if (regs[ri].lat < 6) continue;
        var bxr = boxOf(regs[ri]);
        regions.push({ kind: 'chart', box: bxr, tiles: regs[ri].n, score: Math.round(clamp(regs[ri].lat / 40, 0.3, 1) * 100) / 100,
          pitch: pitchF ? { x: pitchF, y: pitchF } : null, chosen: regs[ri] === chart });
      }
      /* 4. everything else that is not page ground, outside the chart */
      var inChart = function (qx2, qy2) { return chart && qx2 >= chart.x0 && qx2 <= chart.x1 && qy2 >= chart.y0 && qy2 <= chart.y1; };
      var oc = new Int32Array(nt), others = [];
      for (t = 0; t < nt; t++) {
        if (kind[t] === 0 || oc[t] || (chart && comp[t] === chart.id) || inChart(t % tw, (t / tw) | 0)) continue;
        var oid = others.length + 1, spo = 0, og = { n: 0, x0: tw, y0: th, x1: -1, y1: -1, mid: 0, step: 0, px: 0, ng: 0, chr: 0, lat: 0 };
        stack[spo++] = t; oc[t] = oid;
        while (spo) {
          var q7 = stack[--spo], q7x = q7 % tw, q7y = (q7 / tw) | 0;
          og.n++;
          if (kind[q7] === 1) og.lat++;
          og.mid += midN[q7]; og.step += stepN[q7]; og.px += pxN[q7]; og.ng += ngN[q7]; og.chr += chrS[q7];
          if (q7x < og.x0) og.x0 = q7x; if (q7x > og.x1) og.x1 = q7x;
          if (q7y < og.y0) og.y0 = q7y; if (q7y > og.y1) og.y1 = q7y;
          for (var dyy = -1; dyy <= 1; dyy++) {
            for (var dxx = -1; dxx <= 1; dxx++) {
              var nx = q7x + dxx, ny = q7y + dyy;
              if (nx < 0 || ny < 0 || nx >= tw || ny >= th) continue;
              var q8 = ny * tw + nx;
              if (kind[q8] === 0 || oc[q8] || (chart && comp[q8] === chart.id) || inChart(nx, ny)) continue;
              oc[q8] = oid; stack[spo++] = q8;
            }
          }
        }
        others.push(og);
      }
      for (i = 0; i < others.length; i++) {
        var og2 = others[i];
        if (og2.n < 2) continue;
        var midR = og2.step ? og2.mid / og2.step : 0, ngR = og2.px ? og2.ng / og2.px : 0;
        var k2 = 'other';
        if (og2.n >= 6 && midR > 0.45 && ngR > 0.5) k2 = 'photo';
        else if (og2.step / Math.max(1, og2.px) > 0.04) k2 = 'text';
        regions.push({ kind: k2, box: boxOf(og2), tiles: og2.n, score: Math.round(clamp(k2 === 'photo' ? midR : 0.6, 0, 1) * 100) / 100, pitch: null, chosen: false,
          mid: Math.round(midR * 100) / 100 });
      }
      /* the mask: everything outside the chart region reads as page */
      var mask = null;
      if (chart) {
        mask = new Uint8Array(nt);
        for (t = 0; t < nt; t++) if (!inChart(t % tw, (t / tw) | 0)) mask[t] = 1;
      }
      regions.sort(function (a, b2) { return (b2.chosen ? 1 : 0) - (a.chosen ? 1 : 0) || b2.box.w * b2.box.h - a.box.w * a.box.h; });
      for (i = 0; i < regions.length; i++) regions[i].id = 'r' + i;
      res.regions = regions;
      var cb = chart ? boxOf(chart) : null;
      res.chart = chart ? { box: cb, lat: chart.lat, tiles: chart.n, cells: pitchF ? Math.round((cb.w / pitchF) * (cb.h / pitchF)) : 0 } : null;
      res.mask = mask ? { T: T * SC, tw: tw, m: mask } : null;
      res.pitch = pitchF;
      res.T = T * SC;
      tms.end = now() - tm0; res.tms = tms;
      return res;
    }

    function boxIoU(a, b) {
      var ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      var iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      var u = a.w * a.h + b.w * b.h - ix * iy;
      return u > 0 ? ix * iy / u : 0;
    }

    /** intersection over the smaller box's area */
    function boxOverlap(a, b) {
      var ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      var iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      return (ix * iy) / Math.max(1, Math.min(a.w * a.h, b.w * b.h));
    }

    function evBad(se, kind) {
      for (var i = 0; i < se.evidence.length; i++) if (se.evidence[i].kind === kind && se.evidence[i].ok === false) return true;
      return false;
    }

    function hasPhoto(sg, a, c) {
      for (var i = 0; i < sg.regions.length; i++) {
        var r = sg.regions[i];
        if (r.kind === 'photo' && r.tiles >= 12 && boxOverlap(r.box, c) < 0.3 && boxOverlap(r.box, a) > 0.5) return true;
      }
      return false;
    }

    /** share of box a covered by non-chart regions (text, photo, key) lying outside the chart box c */
    function junkShare(sg, a, c) {
      var s = 0;
      for (var i = 0; i < sg.regions.length; i++) {
        var r = sg.regions[i];
        if (r.kind === 'chart' || boxOverlap(r.box, c) > 0.5) continue;
        var ix = Math.max(0, Math.min(a.x + a.w, r.box.x + r.box.w) - Math.max(a.x, r.box.x));
        var iy = Math.max(0, Math.min(a.y + a.h, r.box.y + r.box.h) - Math.max(a.y, r.box.y));
        s += ix * iy;
      }
      return s / Math.max(1, a.w * a.h);
    }

    /** the tiles inside box a but outside box b: mostly not lattice? */
    function cutIsNotLattice(sg, a, b) {
      var T = sg.T, n = 0, lat = 0;
      for (var ty = 0; ty < sg.th; ty++) {
        var cy = (ty + 0.5) * T;
        if (cy < a.y || cy > a.y + a.h) continue;
        for (var tx = 0; tx < sg.tw; tx++) {
          var cx = (tx + 0.5) * T;
          if (cx < a.x || cx > a.x + a.w) continue;
          if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) continue;
          var k = sg.tiles.kind[ty * sg.tw + tx];
          if (k === 0) continue;
          n++;
          if (k === 1 || k === 2) lat++;   /* lattice, or a flat fill (fabric) */
        }
      }
      return n > 0 && lat / n < 0.2;
    }

    var REGION_LABEL = { chart: 'chart', key: 'colour key', photo: 'picture', text: 'text', other: 'other' };

    /** the regions as reported: the chart read (rect) first, then the rest */
    function regionsOut(st, rect, pitch) {
      var list = [], sg = st.seg, sw = st.swatches, i, keyed = false;
      if (rect) list.push({ kind: 'chart', box: { x: rect.x, y: rect.y, w: rect.w, h: rect.h }, score: 1, pitch: pitch || null, chosen: true });
      if (sg) {
        for (i = 0; i < sg.regions.length; i++) {
          var r = sg.regions[i];
          if (r.chosen && rect) continue;
          if (rect && boxOverlap(r.box, rect) > 0.5) continue;
          var k = r.kind;
          if (sw && k !== 'chart' && boxOverlap(sw.box, r.box) > 0.3) { k = 'key'; keyed = true; }
          list.push({ kind: k, box: r.box, score: r.score, pitch: r.pitch || null, chosen: !rect && r.chosen });
        }
      }
      if (sw && !keyed && (!rect || boxOverlap(sw.box, rect) < 0.3)) list.push({ kind: 'key', box: sw.box, score: 0.8, pitch: null, chosen: false });
      for (i = 0; i < list.length; i++) { list[i].id = 'r' + i; list[i].label = REGION_LABEL[list[i].kind] || 'other'; }
      return list;
    }

    /* ================================================================ *
     * Honest size: the lattice's own evidence (wave K)
     * ================================================================ */

    function lumAt(d, w, h, x, y) {
      x = x < 0 ? 0 : (x >= w ? w - 1 : x); y = y < 0 ? 0 : (y >= h ? h - 1 : y);
      var o = (y * w + x) * 4;
      return (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8;
    }

    /**
     * lineInk(d, w, h, lat, n, m, axis, groundLum) -> Float32Array(n + 1)
     * How much dark line each lattice line carries: the ink (under the page
     * lightness) in a band +-15 % of a square round it, along the middle of
     * up to 48 squares across. A bold 10-line carries clearly more.
     */
    function lineInk(d, w, h, lat, n, m, axis, gl, pq) {
      var p = axis === 'x' ? lat.pitchX : lat.pitchY, q = axis === 'x' ? lat.pitchY : lat.pitchX;
      var o0 = axis === 'x' ? lat.x0 : lat.y0, q0 = axis === 'x' ? lat.y0 : lat.x0;
      var band = Math.max(1, Math.round(p * 0.15)), out = new Float32Array(n + 1);
      var stp = Math.max(1, Math.floor(m / 48)), k, j, u, vals = [];
      var off = Math.max(2, Math.round(p * 0.4));
      for (k = 0; k <= n; k++) {
        var c = Math.round(o0 + k * p - 0.5);
        vals.length = 0;
        for (j = 0; j < m; j += stp) {
          var along = Math.floor(q0 + (j + 0.5) * q), best = 0;
          /* only what is darker than the squares on both sides (and the
             page) is line: a dark square next to the line is not line */
          var refA = axis === 'x' ? lumAt(d, w, h, c - off, along) : lumAt(d, w, h, along, c - off);
          var refB = axis === 'x' ? lumAt(d, w, h, c + off, along) : lumAt(d, w, h, along, c + off);
          var ref = Math.min(gl, refA, refB) - 25;
          for (u = c - band; u <= c + band; u++) {
            var L = axis === 'x' ? lumAt(d, w, h, u, along) : lumAt(d, w, h, along, u);
            if (L < ref) best += ref - L;
          }
          vals.push(best);
        }
        vals.sort(function (a, b) { return a - b; });
        out[k] = vals.length ? vals[Math.min(vals.length - 1, Math.floor(vals.length * (pq || 0.5)))] : 0;
      }
      return out;
    }

    /**
     * growGrid(d, w, h, L, ground) -> { lat, size, grew: {l,r,t,b} } | null
     * Wave L. The box a lattice was fitted in can be too small (a segmenter
     * region that missed an edge) or too big (a caption, a ruler band or a
     * key panel taken in). With grid lines on both axes the grid itself says
     * where it ends: a column belongs to the chart when the line on its far
     * side is drawn AND the horizontal lines cross it, like the columns in
     * the middle. Each side is moved out one square at a time while that
     * holds, and in while the outermost square fails it.
     */
    var GROWDBG = null;
    /* a line through (x, y) running across direction (dx, dy): darker than
       both sides, or a light gap between filled squares */
    function lineAtPx(d, w, h, x, y, dx, dy, off, gl) {
      x = Math.round(x - 0.5); y = Math.round(y - 0.5);
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return false;
      var m = 255, M = 0;
      for (var u = -1; u <= 1; u++) { var v = lumAt(d, w, h, x + u * dx, y + u * dy); if (v < m) m = v; if (v > M) M = v; }
      var a = lumAt(d, w, h, x - off * dx, y - off * dy), b = lumAt(d, w, h, x + off * dx, y + off * dy);
      return m < Math.min(a, b, gl + 8) - 12 || M > Math.max(a, b) + 14;
    }
    /**
     * halfLines(d, w, h, lat, nx, ny, ground) -> { x: share, y: share }
     * Wave L. How often a grid line shows half way between the lattice's
     * lines: a page whose faint lines were missed (every other line bold)
     * shows them there, as often as on the lattice lines themselves.
     */
    function halfLines(d, w, h, lat, nx, ny, ground) {
      var gl = (ground.r * 77 + ground.g * 150 + ground.b * 29) / 256, res = {}, ax;
      /* only where the paper shows on both sides (no symbol, no fill), and the
         line must run on (a symbol's stroke is short; a grid line is not) */
      function at2(x, y) { return lumAt(d, w, h, Math.round(x), Math.round(y)); }
      for (var t = 0; t < 2; t++) {
        ax = t ? 'y' : 'x';
        var p = ax === 'x' ? lat.pitchX : lat.pitchY, q = ax === 'x' ? lat.pitchY : lat.pitchX, n1 = ax === 'x' ? nx : ny, n2 = ax === 'x' ? ny : nx;
        var off = Math.max(1, Math.round(p * 0.2)), hit = 0, on = 0, seen = 0;
        var s1 = Math.max(1, Math.floor(n1 / 30)), s2 = Math.max(1, Math.floor(n2 / 20));
        for (var i = 0; i < n1; i += s1) for (var j = 0; j < n2; j += s2) {
          var a1 = (ax === 'x' ? lat.y0 : lat.x0) + (j + 0.25) * q, a2 = a1 + 0.5 * q;
          var mid = (ax === 'x' ? lat.x0 : lat.y0) + (i + 0.5) * p, at = (ax === 'x' ? lat.x0 : lat.y0) + i * p;
          var sideL = ax === 'x' ? at2(mid - 0.3 * p, a1) : at2(a1, mid - 0.3 * p), sideR = ax === 'x' ? at2(mid + 0.3 * p, a1) : at2(a1, mid + 0.3 * p);
          if (sideL < gl - 25 || sideR < gl - 25) continue;
          seen++;
          if (ax === 'x') {
            if (lineAtPx(d, w, h, mid, a1, 1, 0, off, gl) && lineAtPx(d, w, h, mid, a2, 1, 0, off, gl)) hit++;
            if (lineAtPx(d, w, h, at, a1, 1, 0, off, gl)) on++;
          } else {
            if (lineAtPx(d, w, h, a1, mid, 0, 1, off, gl) && lineAtPx(d, w, h, a2, mid, 0, 1, off, gl)) hit++;
            if (lineAtPx(d, w, h, a1, at, 0, 1, off, gl)) on++;
          }
        }
        res[ax] = seen >= 20 ? hit / seen : 0; res[ax + 'On'] = seen ? on / seen : 0; res[ax + 'N'] = seen;
      }
      return res;
    }
    function growGrid(d, w, h, L, ground, maxGrow) {
      var lat = L.lat, nx = L.size.w, ny = L.size.h;
      if (nx < 6 || ny < 6) return null;
      var px = lat.pitchX, py = lat.pitchY, offX = Math.max(2, Math.round(px * 0.4)), offY = Math.max(2, Math.round(py * 0.4));
      var gl = (ground.r * 77 + ground.g * 150 + ground.b * 29) / 256;
      /* a line through (x, y) running across direction (dx, dy): darker than both sides */
      function isLine(x, y, dx, dy, off) {
        x = Math.round(x - 0.5); y = Math.round(y - 0.5);
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return false;
        /* a line drawn a pixel or two off the fitted lattice (pitch rounding over many squares) still counts */
        var m = 255, M = 0, R9 = Math.max(1, Math.round((dx ? px : py) * 0.12));
        for (var u = -R9; u <= R9; u++) { var v = lumAt(d, w, h, x + u * dx, y + u * dy); if (v < m) m = v; if (v > M) M = v; }
        var a = lumAt(d, w, h, x - off * dx, y - off * dy), b = lumAt(d, w, h, x + off * dx, y + off * dy);
        /* a dark line, or a light gap between filled squares */
        return m < Math.min(a, b, gl + 8) - 12 || M > Math.max(a, b) + 14;
      }
      var e = { l: 0, r: nx, t: 0, b: ny };   /* in squares of the fitted lattice */
      function span(lo, hi) { var n = hi - lo, st2 = Math.max(1, Math.floor(n / 60)), a = []; for (var j = lo; j < hi; j += st2) a.push(j); return a; }
      /* vertical line k over rows [e.t, e.b) */
      /* a symbol centred in the square can hide the line at mid-square: look near its ends too */
      function presV(k) { var s = span(e.t, e.b), c = 0; for (var i = 0; i < s.length; i++) { var X = lat.x0 + k * px; if (isLine(X, lat.y0 + (s[i] + 0.5) * py, 1, 0, offX) || isLine(X, lat.y0 + (s[i] + 0.12) * py, 1, 0, offX) || isLine(X, lat.y0 + (s[i] + 0.88) * py, 1, 0, offX)) c++; } return c / s.length; }
      function presH(k) { var s = span(e.l, e.r), c = 0; for (var i = 0; i < s.length; i++) { var Y = lat.y0 + k * py; if (isLine(lat.x0 + (s[i] + 0.5) * px, Y, 0, 1, offY) || isLine(lat.x0 + (s[i] + 0.12) * px, Y, 0, 1, offY) || isLine(lat.x0 + (s[i] + 0.88) * px, Y, 0, 1, offY)) c++; } return c / s.length; }
      /* column k (between lines k and k+1) crossed by the horizontal lines */
      function crossC(k) { var s = span(e.t, e.b + 1), c = 0; for (var i = 0; i < s.length; i++) if (isLine(lat.x0 + (k + 0.5) * px, lat.y0 + s[i] * py, 0, 1, offY)) c++; return c / s.length; }
      function crossR(k) { var s = span(e.l, e.r + 1), c = 0; for (var i = 0; i < s.length; i++) if (isLine(lat.x0 + s[i] * px, lat.y0 + (k + 0.5) * py, 1, 0, offX)) c++; return c / s.length; }
      function med(f, lo, hi) { var v = [], st3 = Math.max(1, Math.floor((hi - lo) / 9)); for (var k = lo; k < hi; k += st3) v.push(f(k)); v.sort(function (a, b) { return a - b; }); return v[v.length >> 1]; }
      var refC = med(crossC, nx >> 2, nx - (nx >> 2)), refR = med(crossR, ny >> 2, ny - (ny >> 2));
      var refV = med(presV, nx >> 2, nx - (nx >> 2)), refH = med(presH, ny >> 2, ny - (ny >> 2));
      GROWDBG = [refC, refR, refV, refH].map(function (v) { return Math.round(v * 100) / 100; });
      if (refC < 0.4 || refR < 0.4 || refV < 0.4 || refH < 0.4) return null;
      var okC = function (k) { return crossC(k) >= refC * 0.5; }, okR = function (k) { return crossR(k) >= refR * 0.5; };
      /* a column (row) of coloured squares is chart even where the grid lines
         do not show over the fills: captions, margins and ruler bands are not coloured */
      function chromaAt(X, Y) { X = Math.max(0, Math.min(w - 1, Math.round(X))); Y = Math.max(0, Math.min(h - 1, Math.round(Y))); var o = (Y * w + X) * 4; return Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]); }
      function colourC(k) { var s = span(e.t, e.b), c = 0; for (var i = 0; i < s.length; i++) if (chromaAt(lat.x0 + (k + 0.5) * px, lat.y0 + (s[i] + 0.5) * py) > 40) c++; return c >= s.length * 0.3; }
      function colourR(k) { var s = span(e.l, e.r), c = 0; for (var i = 0; i < s.length; i++) if (chromaAt(lat.x0 + (s[i] + 0.5) * px, lat.y0 + (k + 0.5) * py) > 40) c++; return c >= s.length * 0.3; }
      /* wave M: 40 squares, or twice the box (Pokemon br p4: a box of 51 x 18 squares stopped at
         51 x 58 on a 51 x 84 grid); every step still needs the grid to go on */
      var lim = maxGrow || Math.max(40, 2 * Math.max(nx, ny)), grew = { l: 0, r: 0, t: 0, b: 0 }, changed = true, guard = 0;
      while (changed && guard++ < 400) {
        changed = false;
        /* in: the outermost square is not chart */
        if (e.r - e.l > 6 && !okC(e.l) && !colourC(e.l)) { e.l++; grew.l--; changed = true; }
        if (e.r - e.l > 6 && !okC(e.r - 1) && !colourC(e.r - 1)) { e.r--; grew.r--; changed = true; }
        if (e.b - e.t > 6 && !okR(e.t) && !colourR(e.t)) { e.t++; grew.t--; changed = true; }
        if (e.b - e.t > 6 && !okR(e.b - 1) && !colourR(e.b - 1)) { e.b--; grew.b--; changed = true; }
        if (changed) continue;
        /* out: the next square is crossed like the middle ones and closed by its line (or crossed
           as strongly as the middle: a symbol row can hide its closing line) */
        var outC = function (k, lineK) { var c = crossC(k); return (c >= refC * 0.5 || colourC(k)) && (presV(lineK) >= refV * 0.5 || c >= refC * 0.85); };
        var outR = function (k, lineK) { var c = crossR(k); return (c >= refR * 0.5 || colourR(k)) && (presH(lineK) >= refH * 0.5 || c >= refR * 0.85); };
        if (grew.l < lim && lat.x0 + (e.l - 1) * px >= 1 && outC(e.l - 1, e.l - 1)) { e.l--; grew.l++; changed = true; }
        if (grew.r < lim && lat.x0 + (e.r + 1) * px <= w - 2 && outC(e.r, e.r + 1)) { e.r++; grew.r++; changed = true; }
        if (grew.t < lim && lat.y0 + (e.t - 1) * py >= 1 && outR(e.t - 1, e.t - 1)) { e.t--; grew.t++; changed = true; }
        if (grew.b < lim && lat.y0 + (e.b + 1) * py <= h - 2 && outR(e.b, e.b + 1)) { e.b++; grew.b++; changed = true; }
      }
      GROWDBG.push([e.l, e.t, e.r, e.b, crossR(e.b), colourR(e.b), presH(e.b + 1), crossR(e.b - 1), lat.y0 + e.b * py, h]);
      if (!grew.l && !grew.r && !grew.t && !grew.b) return null;
      return { lat: { x0: lat.x0 + e.l * px, y0: lat.y0 + e.t * py, pitchX: px, pitchY: py }, size: { w: e.r - e.l, h: e.b - e.t }, grew: grew };
    }

    /**
     * designArea(d, w, h, lat, gw, gh, assign, ground, skip) -> Area | null
     * Wave L. Inside the grid read, where is the design? Publishers print the
     * grid past the design (Tiny Modernist: two squares round a coloured
     * frame; a magazine page gridded edge to edge with the key printed over
     * it). Three kinds of evidence, strongest first:
     *   frame   a coloured line drawn round the design on grid lines, with
     *           no stitches outside it
     *   marks   the centre arrows printed outside the grid: the design is
     *           symmetric about them
     *   stitches the stitched squares, when empty grid runs on past them on
     *           every side
     * skip: Uint8Array(gw*gh), 1 = not chart (a key panel the grid lines do
     * not cross). Area = { l, t, r, b (exclusive), how, detail, centre }.
     */
    function designArea(d, w, h, lat, gw, gh, assign, ground, skip, gridded) {
      var n = gw * gh, i, x, y;
      if (gw < 8 || gh < 8) return null;
      /* fabric: the class that fills the outer ring */
      var ringC = {}, ringN = 0;
      for (x = 0; x < gw; x++) { ringC[assign[x]] = (ringC[assign[x]] || 0) + 1; ringC[assign[n - gw + x]] = (ringC[assign[n - gw + x]] || 0) + 1; ringN += 2; }
      for (y = 1; y < gh - 1; y++) { ringC[assign[y * gw]] = (ringC[assign[y * gw]] || 0) + 1; ringC[assign[y * gw + gw - 1]] = (ringC[assign[y * gw + gw - 1]] || 0) + 1; ringN += 2; }
      var fab = null, fabN = 0;
      for (var kq in ringC) if (ringC.hasOwnProperty(kq) && ringC[kq] > fabN) { fabN = ringC[kq]; fab = +kq; }
      var fabShare = fabN / ringN;
      var st = new Uint8Array(n), tot = 0;
      for (i = 0; i < n; i++) if (assign[i] >= 0 && assign[i] !== fab && !(skip && skip[i])) { st[i] = 1; tot++; }
      if (!tot) return null;
      /* a stitched square on a gridded chart has the grid drawn round it; a
         key panel or a block of text printed over the grid does not */
      var gl6 = (ground.r * 77 + ground.g * 150 + ground.b * 29) / 256, linedN = 0, lined = new Uint8Array(n);
      var o6x = Math.max(2, Math.round(lat.pitchX * 0.3)), o6y = Math.max(2, Math.round(lat.pitchY * 0.3));
      function edgeLine(X, Y, dx, dy, off) {
        X = Math.round(X - 0.5); Y = Math.round(Y - 0.5);
        if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) return false;
        var m = 255, M = 0;
        for (var u = -1; u <= 1; u++) { var v = lumAt(d, w, h, X + u * dx, Y + u * dy); if (v < m) m = v; if (v > M) M = v; }
        var a = lumAt(d, w, h, X - off * dx, Y - off * dy), b = lumAt(d, w, h, X + off * dx, Y + off * dy);
        return m < Math.min(a, b, gl6 + 8) - 12 || M > Math.max(a, b) + 14;
      }
      for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) {
        if (!st[y * gw + x]) continue;
        var cxp = lat.x0 + (x + 0.5) * lat.pitchX, cyp = lat.y0 + (y + 0.5) * lat.pitchY, sides = 0;
        if (edgeLine(lat.x0 + x * lat.pitchX, cyp, 1, 0, o6x)) sides++;
        if (edgeLine(lat.x0 + (x + 1) * lat.pitchX, cyp, 1, 0, o6x)) sides++;
        if (edgeLine(cxp, lat.y0 + y * lat.pitchY, 0, 1, o6y)) sides++;
        if (edgeLine(cxp, lat.y0 + (y + 1) * lat.pitchY, 0, 1, o6y)) sides++;
        if (sides >= 2) { lined[y * gw + x] = 1; linedN++; }
      }
      /* per connected piece of stitches: a piece the grid hardly shows on
         (a key panel, a title band printed over the grid) is not chart, when
         the grid shows on the rest */
      var comp = new Int32Array(n).fill(-1), pieces = [], stk6 = [];
      for (i = 0; i < n; i++) {
        if (!st[i] || comp[i] >= 0) continue;
        var pc = { n: 0, lined: 0, cells: [], x0: gw, x1: -1, y0: gh, y1: -1 }, id6 = pieces.length;
        comp[i] = id6; stk6.length = 0; stk6.push(i);
        while (stk6.length) {
          var c6 = stk6.pop(), cx6 = c6 % gw, cy6 = (c6 / gw) | 0;
          pc.n++; pc.lined += lined[c6]; pc.cells.push(c6);
          if (cx6 < pc.x0) pc.x0 = cx6; if (cx6 > pc.x1) pc.x1 = cx6; if (cy6 < pc.y0) pc.y0 = cy6; if (cy6 > pc.y1) pc.y1 = cy6;
          for (var dy6 = -1; dy6 <= 1; dy6++) for (var dx6 = -1; dx6 <= 1; dx6++) {
            var nx6 = cx6 + dx6, ny6 = cy6 + dy6;
            if (nx6 < 0 || ny6 < 0 || nx6 >= gw || ny6 >= gh) continue;
            var j6 = ny6 * gw + nx6;
            if (st[j6] && comp[j6] < 0) { comp[j6] = id6; stk6.push(j6); }
          }
        }
        pieces.push(pc);
      }
      var linedPieces = 0, linedCells = 0;
      for (i = 0; i < pieces.length; i++) if (pieces[i].lined >= pieces[i].n * 0.35) { linedPieces++; linedCells += pieces[i].n; }
      var keyCol = 0;
      if (linedCells >= tot * 0.3 && linedCells < tot) {
        for (i = 0; i < pieces.length; i++) {
          if (pieces[i].lined >= pieces[i].n * 0.35) continue;
          pieces[i].gone = true;
          for (var q6 = 0; q6 < pieces[i].cells.length; q6++) { st[pieces[i].cells[q6]] = 0; tot--; }
        }
        /* wave M (the robin at 2,000 px): a key table printed over the grid
           has a column of colour swatches, each with its text (number, DMC
           code, skeins) printed beside it. Most swatches go above (the grid
           is not drawn round them), but a swatch whose table borders fall on
           grid lines looks lined and stays, and that one swatch drags the
           design's edge out over the whole key. A small piece is part of the
           key only when both say so: its position (in line with four or more
           swatches just left out: same left edge, same width, within 16 rows)
           and its text (ink inside the unstitched squares beside it, where a
           chart has blank fabric). Anything less stays stitched. */
        var inkIn = function (x6, y6) {
          var px0 = lat.x0 + x6 * lat.pitchX, py0 = lat.y0 + y6 * lat.pitchY, ink = 0, seen = 0;
          var ix = Math.max(1, Math.round(lat.pitchX * 0.2)), iy = Math.max(1, Math.round(lat.pitchY * 0.2));
          for (var yy6 = Math.round(py0) + iy; yy6 < Math.round(py0 + lat.pitchY) - iy; yy6++) {
            for (var xx6 = Math.round(px0) + ix; xx6 < Math.round(px0 + lat.pitchX) - ix; xx6++) {
              seen++; if (lumAt(d, w, h, xx6, yy6) < gl6 - 90) ink++;
            }
          }
          return seen ? ink / seen : 0;
        };
        var textBeside = function (p) {
          var hits = 0;
          for (var y7 = p.y0; y7 <= p.y1; y7++) {
            for (var x7 = p.x1 + 1; x7 <= Math.min(gw - 1, p.x1 + 8); x7++) {
              if (!st[y7 * gw + x7] && assign[y7 * gw + x7] === fab && inkIn(x7, y7) >= 0.04) hits++;
            }
          }
          return hits >= 2;
        };
        for (i = 0; i < pieces.length; i++) {
          var p7 = pieces[i];
          if (p7.gone || p7.n > 12 || p7.x1 - p7.x0 > 3) continue;
          var inLine = 0, cy7 = (p7.y0 + p7.y1) / 2, cols7 = {}, nCol7 = 0;
          for (var j7 = 0; j7 < pieces.length; j7++) {
            var q7 = pieces[j7];
            if (!q7.gone || q7.n > 12 || q7.x0 !== p7.x0 || q7.x1 !== p7.x1) continue;
            if (Math.abs((q7.y0 + q7.y1) / 2 - cy7) > 16) continue;
            inLine++;
            /* a key's swatches are each a different thread: a column of one colour (dots, a border) is not a key */
            var a7 = assign[q7.cells[0]];
            if (!cols7[a7]) { cols7[a7] = 1; nCol7++; }
          }
          if (inLine < 4 || nCol7 < 4 || !textBeside(p7)) continue;
          p7.gone = true; keyCol++;
          for (q6 = 0; q6 < p7.cells.length; q6++) { st[p7.cells[q6]] = 0; tot--; }
        }
      }
      var sx0 = gw, sx1 = -1, sy0 = gh, sy1 = -1;
      for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) if (st[y * gw + x]) { if (x < sx0) sx0 = x; if (x > sx1) sx1 = x; if (y < sy0) sy0 = y; if (y > sy1) sy1 = y; }
      function outside(l, t, r, b) { var c = 0; for (var yy = 0; yy < gh; yy++) for (var xx = 0; xx < gw; xx++) if (st[yy * gw + xx] && (xx < l || xx >= r || yy < t || yy >= b)) c++; return c; }
      /* 1. a coloured frame on grid lines */
      function rgbAt(px, py) { px = Math.max(0, Math.min(w - 1, Math.round(px))); py = Math.max(0, Math.min(h - 1, Math.round(py))); var o = (py * w + px) * 4; return [d[o], d[o + 1], d[o + 2]]; }
      function dist(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
      function stroke(axis, k, lo, hi) {
        var m = hi - lo, stp = Math.max(1, Math.floor(m / 50)), hit = 0, seen = 0, p = axis === 'x' ? lat.pitchX : lat.pitchY, off = Math.max(2, p * 0.4);
        for (var j = lo; j < hi; j += stp) {
          var along = axis === 'x' ? lat.y0 + (j + 0.5) * lat.pitchY : lat.x0 + (j + 0.5) * lat.pitchX;
          var at = (axis === 'x' ? lat.x0 : lat.y0) + k * p - 0.5, best = null, bc = -1;
          for (var u = -1; u <= 1; u++) {
            var c = axis === 'x' ? rgbAt(at + u, along) : rgbAt(along, at + u);
            var ch = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
            if (ch > bc) { bc = ch; best = c; }
          }
          var sa = axis === 'x' ? rgbAt(at - off, along) : rgbAt(along, at - off), sb = axis === 'x' ? rgbAt(at + off, along) : rgbAt(along, at + off);
          seen++;
          if (bc >= 40 && dist(best, sa) >= 60 && dist(best, sb) >= 60) hit++;
        }
        return seen ? hit / seen : 0;
      }
      var area = null;
      var fx = [], fy = [];
      for (x = -3; x <= gw + 3; x++) if (x <= 6 || x >= gw - 6) { var sxk = stroke('x', x, 0, gh); if (sxk >= 0.6) fx.push(x); }
      for (y = -3; y <= gh + 3; y++) if (y <= 6 || y >= gh - 6) { var syk = stroke('y', y, 0, gw); if (syk >= 0.6) fy.push(y); }
      var fl = null, fr = null, ft = null, fb = null;
      for (i = 0; i < fx.length; i++) { if (fx[i] <= 6 && fl === null) fl = fx[i]; if (fx[i] >= gw - 6) fr = fx[i]; }
      for (i = 0; i < fy.length; i++) { if (fy[i] <= 6 && ft === null) ft = fy[i]; if (fy[i] >= gh - 6) fb = fy[i]; }
      var dbg = { fx: fx, fy: fy, ext: [sx0, sy0, sx1 + 1, sy1 + 1], fab: fabShare, lined: [linedN, tot] };
      if (keyCol) dbg.keySwatches = keyCol;
      if (fl !== null && fr !== null && fr > fl + 6 && ft !== null && fb !== null && fb > ft + 6 && (fl !== 0 || ft !== 0 || fr !== gw || fb !== gh)) {
        var outN = outside(fl, ft, fr, fb);
        dbg.frame = [fl, ft, fr, fb, outN];
        if (outN <= Math.max(2, tot * 0.002)) {
          var inside = fl >= 0 && ft >= 0 && fr <= gw && fb <= gh;
          area = { l: fl, t: ft, r: fr, b: fb, how: 'frame', detail: inside ? 'The design sits inside a coloured frame drawn ' + plural(fl + gw - fr, 'column') + ' and ' + plural(ft + gh - fb, 'row') + ' in from the edge of the grid; the grid outside it was left out.' : 'The design is the area inside the coloured frame drawn round it.' };
        }
      }
      /* 2. the stitches, when blank grid runs on past them on every side */
      if (!area && gridded && fabShare >= 0.85 && sx0 >= 2 && sy0 >= 2 && gw - 1 - sx1 >= 2 && gh - 1 - sy1 >= 2) {
        area = { l: sx0, t: sy0, r: sx1 + 1, b: sy1 + 1, how: 'stitches', detail: 'The grid goes on past the stitches on every side (' + plural(sx0 + gw - 1 - sx1, 'empty column') + ', ' + plural(sy0 + gh - 1 - sy1, 'empty row') + '); the chart read is the stitched area.' };
      }
      if (area) area.dbg = dbg;
      return area || { none: true, dbg: dbg };
    }
    /**
     * overlapBands(paper, gw, gh) -> { l, t, r, b } (squares) | null
     * Wave L. A chart printed over several pages often shades the rows or
     * columns it repeats from the page before (grey paper under the symbols,
     * "OVERLAP" written down the band). paper: each square's paper colour
     * (Lab, before the ink was taken as the colour).
     */
    function overlapBands(paper, gw, gh) {
      if (!paper || gw < 8 || gh < 8) return null;
      function grey(i) { var L = paper[i * 3], C = Math.sqrt(paper[i * 3 + 1] * paper[i * 3 + 1] + paper[i * 3 + 2] * paper[i * 3 + 2]); return L > 55 && L < 93 && C < 8; }
      function colShare(x) { var c = 0; for (var y = 0; y < gh; y++) if (grey(y * gw + x)) c++; return c / gh; }
      function rowShare(y) { var c = 0; for (var x = 0; x < gw; x++) if (grey(y * gw + x)) c++; return c / gw; }
      var res = { l: 0, t: 0, r: 0, b: 0 }, k;
      for (k = 0; k < Math.min(12, gw >> 2) && colShare(k) >= 0.7; k++) res.l++;
      for (k = 0; k < Math.min(12, gw >> 2) && colShare(gw - 1 - k) >= 0.7; k++) res.r++;
      for (k = 0; k < Math.min(12, gh >> 2) && rowShare(k) >= 0.7; k++) res.t++;
      for (k = 0; k < Math.min(12, gh >> 2) && rowShare(gh - 1 - k) >= 0.7; k++) res.b++;
      /* a band is narrow and stands out from the page next to it */
      if (res.l && colShare(res.l) >= 0.3) res.l = 0;
      if (res.r && colShare(gw - 1 - res.r) >= 0.3) res.r = 0;
      if (res.t && rowShare(res.t) >= 0.3) res.t = 0;
      if (res.b && rowShare(gh - 1 - res.b) >= 0.3) res.b = 0;
      return (res.l || res.t || res.r || res.b) ? res : null;
    }

    function plural(nn, word) { return nn + ' ' + word + (nn === 1 ? '' : 's'); }

    /** bold lines: { bold: [k], phase, share } | null */
    function boldOf(ink, n) {
      if (n < 12) return null;
      var v = [], k;
      for (k = 1; k < n; k++) v.push(ink[k]);
      v.sort(function (a, b) { return a - b; });
      var med = v[v.length >> 1];
      var thr = Math.max(med * 1.5, med + 20);
      var bold = [], cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], inner = 0;
      for (k = 0; k <= n; k++) {
        if (ink[k] < thr) continue;
        bold.push(k);
        if (k > 0 && k < n) { cnt[k % 10]++; inner++; }
      }
      if (inner < 2) return { bold: bold, phase: null, share: 0, med: med };
      var bc = 0;
      for (k = 1; k < 10; k++) if (cnt[k] > cnt[bc]) bc = k;
      return { bold: bold, phase: bc, share: cnt[bc] / inner, med: med };
    }

    /** are the squares of columns (rows) [a, b) all page ground? */
    function stripEmpty(d, w, h, lat, gw, gh, axis, a, b, ground) {
      /* a centre arrow or a tick printed in the margin is allowed */
      var other = axis === 'x' ? gh : gw, stp = Math.max(1, Math.floor(other / 60)), inked = 0, seen = 0;
      for (var k = a; k < b; k++) {
        for (var j = 0; j < other; j += stp) {
          var cx = axis === 'x' ? k : j, cy = axis === 'x' ? j : k;
          var X = Math.round(lat.x0 + (cx + 0.5) * lat.pitchX - 0.5), Y = Math.round(lat.y0 + (cy + 0.5) * lat.pitchY - 0.5);
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          var o = (Y * w + X) * 4;
          seen++;
          if (Math.abs(d[o] - ground.r) + Math.abs(d[o + 1] - ground.g) + Math.abs(d[o + 2] - ground.b) > 60) inked++;
        }
      }
      return seen > 0 && inked <= 2 + seen * 0.01;
    }

    /**
     * sizeEvidence(d, w, h, L, ground, declared, mayTrim) -> { evidence, verdict, factor, trimmed: L|null }
     * The checks a size can get from the picture itself, each one plain:
     * square squares, a grid that ends where the chart ends, bold 10-lines
     * on multiples of 10 (from an edge or the centre). With no declared
     * size, a gridded margin outside a bold frame (empty squares the
     * publisher drew round the design) is trimmed off.
     */
    function sizeEvidence(d, w, h, L, ground, declared, mayTrim, sg, sw) {
      var ev = [], lat = L.lat, gw = L.size.w, gh = L.size.h, factor = 1, trimmed = null, crossDbg = null, unl = null;
      var gl = (ground.r * 77 + ground.g * 150 + ground.b * 29) / 256;
      function r1(v) { return Math.round(v * 10) / 10; }
      /* bold lines and the frame */
      var bx = null, by = null;
      if (L.linesX || L.linesY || gw * gh <= 250000) {
        bx = boldOf(lineInk(d, w, h, lat, gw, gh, 'x', gl), gw);
        by = boldOf(lineInk(d, w, h, lat, gh, gw, 'y', gl), gh);
      }
      if (mayTrim && !declared && bx && by && bx.bold.length >= 3 && by.bold.length >= 3) {
        var cut = { l: 0, r: 0, t: 0, b: 0 };
        /* the frame: the innermost bold line within 4 squares of each edge
           with only empty squares outside it (the outer edge itself may be
           drawn bold too) */
        var frameLo = function (b, n, axis) {
          for (var q = b.bold.length - 1; q >= 0; q--) { var k = b.bold[q]; if (k >= 1 && k <= 4 && stripEmpty(d, w, h, lat, gw, gh, axis, 0, k, ground)) return k; }
          return 0;
        };
        var frameHi = function (b, n, axis) {
          for (var q = 0; q < b.bold.length; q++) { var k = b.bold[q]; if (k < n && n - k <= 4 && stripEmpty(d, w, h, lat, gw, gh, axis, k, n, ground)) return n - k; }
          return 0;
        };
        cut.l = frameLo(bx, gw, 'x'); cut.r = frameHi(bx, gw, 'x');
        cut.t = frameLo(by, gh, 'y'); cut.b = frameHi(by, gh, 'y');
        /* a frame has two sides: an empty strip beyond a bold line on one side only is just empty chart */
        var hasB = function (b, k) { return b.bold.indexOf(k) >= 0; };
        if (!((cut.l || hasB(bx, 0)) && (cut.r || hasB(bx, gw)))) { cut.l = 0; cut.r = 0; }
        if (!((cut.t || hasB(by, 0)) && (cut.b || hasB(by, gh)))) { cut.t = 0; cut.b = 0; }
        /* a frame is drawn all round: at least three sides must show the empty margin */
        var sides = (cut.l ? 1 : 0) + (cut.r ? 1 : 0) + (cut.t ? 1 : 0) + (cut.b ? 1 : 0);
        if (sides >= 3 && gw - cut.l - cut.r >= 8 && gh - cut.t - cut.b >= 8) {
          lat = { x0: lat.x0 + cut.l * lat.pitchX, y0: lat.y0 + cut.t * lat.pitchY, pitchX: lat.pitchX, pitchY: lat.pitchY };
          gw = gw - cut.l - cut.r; gh = gh - cut.t - cut.b;
          trimmed = { lat: lat, size: { w: gw, h: gh }, cut: cut };
          var shiftB = function (b, c, n) { var o = { bold: [], phase: null, share: b.share }; for (var q = 0; q < b.bold.length; q++) { var v = b.bold[q] - c; if (v >= 0 && v <= n) o.bold.push(v); } o.phase = b.phase === null ? null : ((b.phase - c) % 10 + 10) % 10; return o; };
          bx = shiftB(bx, cut.l, gw); by = shiftB(by, cut.t, gh);
          ev.push({ kind: 'region', ok: true, detail: 'The grid has ' + (cut.l + cut.r) + ' empty column' + (cut.l + cut.r === 1 ? '' : 's') + ' and ' + (cut.t + cut.b) +
            ' empty row' + (cut.t + cut.b === 1 ? '' : 's') + ' outside the thick frame round the design; they were left out.' });
        }
      }
      /* square squares */
      var ratio = lat.pitchX / lat.pitchY, sq = Math.abs(ratio - 1) <= 0.025;
      ev.push({ kind: 'square', ok: sq, detail: sq ? 'The squares are square (' + r1(lat.pitchX) + ' x ' + r1(lat.pitchY) + ' pixels).'
        : 'The squares are ' + r1(lat.pitchX) + ' x ' + r1(lat.pitchY) + ' pixels, not square: the box probably includes something that is not chart, or the size is wrong.' });
      if (!sq) factor *= Math.abs(ratio - 1) > 0.06 ? 0.5 : 0.75;
      /* the grid ends where the chart ends: no lattice line one square outside */
      if (trimmed) {
        ev.push({ kind: 'edges', ok: true, detail: 'Past the thick frame there are only empty squares.' });
      } else if (L.linesX || L.linesY) {
        var cont = [];
        var probe = function (axis, k) {
          var n = axis === 'x' ? gw : gh, m = axis === 'x' ? gh : gw;
          var o0 = axis === 'x' ? lat.x0 : lat.y0, p = axis === 'x' ? lat.pitchX : lat.pitchY;
          var at1 = function (kk) {
            var pos1 = o0 + kk * p;
            var lt1 = axis === 'x' ? { x0: pos1, y0: lat.y0, pitchX: p, pitchY: lat.pitchY } : { x0: lat.x0, y0: pos1, pitchX: lat.pitchX, pitchY: p };
            /* a line over coloured squares is often not darker than them: judge by the clearer stretches */
            return lineInk(d, w, h, lt1, 0, m, axis, gl, 0.8)[0];
          };
          var pos = o0 + k * p;
          if (pos < 2 || pos > (axis === 'x' ? w : h) - 3) return false;
          /* the line one square outside against the nearest inner line */
          var ref = Math.max(at1(k < 0 ? 1 : n - 1), at1(k < 0 ? 2 : n - 2));
          var at = at1(k);
          return ref > 8 && at >= ref * 0.5;
        };
        if (L.linesX) { if (probe('x', -1)) cont.push('left'); if (probe('x', gw + 1)) cont.push('right'); }
        if (L.linesY) { if (probe('y', -1)) cont.push('top'); if (probe('y', gh + 1)) cont.push('bottom'); }
        ev.push({ kind: 'edges', ok: !cont.length, detail: !cont.length ? 'The grid lines stop at the edge of the chart.'
          : 'The grid lines go on past the ' + cont.join(' and ') + ' edge: the chart may be bigger than the box read.' });
        if (cont.length) factor *= 0.75;
      } else {
        ev.push({ kind: 'edges', ok: null, detail: 'There are no grid lines to say where the chart ends.' });
      }
      /* the outer rows and columns are crossed by the grid like the inner ones
         (a caption or a ruler band read as squares is not) */
      if ((L.linesX || L.linesY) && gw >= 8 && gh >= 8) {
        var crossed = function (axis, k) {
          /* along row (axis 'y') or column k: how many of the other axis's lines show */
          var n2 = axis === 'y' ? gw : gh, hit = 0, tot = 0, stp2 = Math.max(1, Math.floor(n2 / 40));
          for (var q2 = 1; q2 < n2; q2 += stp2) {
            var lx = axis === 'y' ? Math.round(lat.x0 + q2 * lat.pitchX - 0.5) : Math.round(lat.x0 + (k + 0.5) * lat.pitchX - 0.5);
            var ly = axis === 'y' ? Math.round(lat.y0 + (k + 0.5) * lat.pitchY - 0.5) : Math.round(lat.y0 + q2 * lat.pitchY - 0.5);
            var best2 = 255;
            for (var u2 = -1; u2 <= 1; u2++) best2 = Math.min(best2, axis === 'y' ? lumAt(d, w, h, lx + u2, ly) : lumAt(d, w, h, lx, ly + u2));
            var midL = axis === 'y' ? lumAt(d, w, h, Math.round(lx + lat.pitchX / 2), ly) : lumAt(d, w, h, lx, Math.round(ly + lat.pitchY / 2));
            tot++;
            if (best2 < Math.min(gl, midL) - 12) hit++;
          }
          return tot ? hit / tot : 0;
        };
        /* rows are crossed by the vertical lines (found when linesX), columns by the horizontal ones */
        var refY = Math.max(crossed('y', gh >> 1), crossed('y', gh >> 2), crossed('y', (gh * 3) >> 2));
        var refX = Math.max(crossed('x', gw >> 1), crossed('x', gw >> 2), crossed('x', (gw * 3) >> 2));
        var bare = [];
        crossDbg = [refY, crossed('y', 0), crossed('y', 1), crossed('y', gh - 2), crossed('y', gh - 1), refX, crossed('x', 0), crossed('x', gw - 1)].map(function (v) { return Math.round(v * 100) / 100; });
        if (L.linesX && refY >= 0.2) {
          if (crossed('y', 0) < refY * 0.2 && crossed('y', 1) < refY * 0.2) bare.push('top');
          if (crossed('y', gh - 1) < refY * 0.2 && crossed('y', gh - 2) < refY * 0.2) bare.push('bottom');
        }
        if (L.linesY && refX >= 0.2) {
          if (crossed('x', 0) < refX * 0.2 && crossed('x', 1) < refX * 0.2) bare.push('left');
          if (crossed('x', gw - 1) < refX * 0.2 && crossed('x', gw - 2) < refX * 0.2) bare.push('right');
        }
        if (bare.length) {
          ev.push({ kind: 'edges', ok: false, detail: 'The ' + bare.join(' and ') + ' rows or columns read have no grid lines through them: they are probably text or margin, not chart.' });
          factor *= 0.6;
        }
      }
      /* a colour key or a photo the segmenter found, inside the box read */
      var bxL = lat.x0, byL = lat.y0, bxR = lat.x0 + gw * lat.pitchX, byB = lat.y0 + gh * lat.pitchY;
      var inBox = function (x, y) { return x >= bxL && x <= bxR && y >= byL && y <= byB; };
      var junk = [];
      if (sw && inBox(sw.box.x + sw.size / 2, sw.box.y + sw.box.h / 2)) junk.push('a colour key');
      if (sg && sg.regions) {
        for (var rq = 0; rq < sg.regions.length; rq++) {
          var rg5 = sg.regions[rq];
          /* a region that is the box itself is the chart seen softly, not something else */
          var iou5 = boxIoU(rg5.box, { x: bxL, y: byL, w: bxR - bxL, h: byB - byL });
          if (iou5 > 0.4) continue;
          if (rg5.kind === 'photo' && rg5.tiles >= 12 && inBox(rg5.box.x + rg5.box.w / 2, rg5.box.y + rg5.box.h / 2)) { if (junk.indexOf('a picture') < 0) junk.push('a picture'); }
          if (rg5.kind === 'text' && rg5.tiles >= 10 && sg.chart && boxOverlap(rg5.box, sg.chart.box) < 0.3 && inBox(rg5.box.x + rg5.box.w / 2, rg5.box.y + rg5.box.h / 2)) { if (junk.indexOf('text') < 0) junk.push('text'); }
        }
      }
      if (junk.length) {
        ev.push({ kind: 'region', ok: false, detail: 'The box read holds ' + junk.join(' and ') + ' as well as the chart: the chart is smaller than the box. Crop to the chart, or pick the chart region.' });
        factor *= 0.5;
      }
      /* a block inside the box that the grid lines do not cross (a key panel
         or a photo printed over the grid, a caption): not chart */
      if ((L.linesX || L.linesY) && gw >= 12 && gh >= 12) {
        var sx3 = Math.max(1, Math.floor(gw / 60)), sy3 = Math.max(1, Math.floor(gh / 60));
        var nx3 = Math.ceil(gw / sx3), ny3 = Math.ceil(gh / sy3), un = new Uint8Array(nx3 * ny3);
        var lineAt = function (x1, y1, x2, y2, x3, y3) {
          var a = lumAt(d, w, h, x1, y1), b1 = lumAt(d, w, h, x2, y2), c1 = lumAt(d, w, h, x3, y3);
          return Math.abs(a - b1) > 14 && Math.abs(a - c1) > 14 && (a - b1) * (a - c1) > 0;
        };
        for (var gy = 0; gy < ny3; gy++) {
          for (var gx = 0; gx < nx3; gx++) {
            var cxq = gx * sx3, cyq = gy * sy3, hitL = false, hitT = false;
            var lxq = lat.x0 + cxq * lat.pitchX, tyq = lat.y0 + cyq * lat.pitchY;
            var myq = Math.round(tyq + lat.pitchY * 0.5), mxq = Math.round(lxq + lat.pitchX * 0.5), o4 = Math.max(2, Math.round(lat.pitchX * 0.3));
            for (var u3 = -1; u3 <= 1 && !hitL; u3++) { var X3 = Math.round(lxq - 0.5) + u3; hitL = lineAt(X3, myq, X3 - o4, myq, X3 + o4, myq); }
            for (var u4 = -1; u4 <= 1 && !hitT; u4++) { var Y3 = Math.round(tyq - 0.5) + u4; hitT = lineAt(mxq, Y3, mxq, Y3 - o4, mxq, Y3 + o4); }
            if (!hitL && !hitT) un[gy * nx3 + gx] = 1;
          }
        }
        /* the biggest connected unlined block */
        var seenU = new Uint8Array(un.length), bigU = 0, stkU = [];
        unl = null;
        for (var iu = 0; iu < un.length; iu++) {
          if (!un[iu] || seenU[iu]) continue;
          var nU = 0, ux0 = nx3, ux1 = -1, uy0 = ny3, uy1 = -1;
          stkU.length = 0; stkU.push(iu); seenU[iu] = 1;
          while (stkU.length) {
            var pu = stkU.pop(), pux = pu % nx3, puy = (pu / nx3) | 0;
            nU++;
            if (pux < ux0) ux0 = pux; if (pux > ux1) ux1 = pux; if (puy < uy0) uy0 = puy; if (puy > uy1) uy1 = puy;
            var nbU = [pux > 0 ? pu - 1 : -1, pux < nx3 - 1 ? pu + 1 : -1, puy > 0 ? pu - nx3 : -1, puy < ny3 - 1 ? pu + nx3 : -1];
            for (var zu = 0; zu < 4; zu++) if (nbU[zu] >= 0 && un[nbU[zu]] && !seenU[nbU[zu]]) { seenU[nbU[zu]] = 1; stkU.push(nbU[zu]); }
          }
          if (ux1 - ux0 >= 3 && uy1 - uy0 >= 3 && nU > bigU) { bigU = nU; unl = { x0: ux0 * sx3, y0: uy0 * sy3, x1: Math.min(gw, (ux1 + 1) * sx3), y1: Math.min(gh, (uy1 + 1) * sy3), share: 0 }; }
        }
        if (bigU / un.length >= 0.05) {
          ev.push({ kind: 'region', ok: false, detail: 'About ' + Math.round(bigU / un.length * 100) + ' % of the box read is a block the grid lines do not cross (a key panel, a picture or text), not chart squares: the chart is probably smaller than the box.' });
          factor *= 0.6;
        }
      }      /* bold 10-lines on multiples of 10 */
      function phaseOk(b, n) {
        if (!b || b.phase === null || b.share < 0.7) return null;
        if (b.phase === 0 || b.phase === n % 10) return 'edge';
        if (b.phase === Math.floor(n / 2) % 10 || b.phase === Math.ceil(n / 2) % 10) return 'centre';
        return false;
      }
      var px = phaseOk(bx, gw), py = phaseOk(by, gh);
      if (px === null && py === null) ev.push({ kind: 'bold10', ok: null, detail: 'No thicker every-10 lines to check the size against.' });
      else if (px === false || py === false) {
        var offX = px === false ? bx.phase : 0, offY = py === false ? by.phase : 0;
        ev.push({ kind: 'bold10', ok: false, detail: 'The thicker every-10 lines start ' + (offX ? offX + ' square' + (offX === 1 ? '' : 's') + ' in from the left' : '') +
          (offX && offY ? ' and ' : '') + (offY ? offY + ' square' + (offY === 1 ? '' : 's') + ' down from the top' : '') + ', not on a multiple of 10: the box may include squares that are not chart, or miss some.' });
        factor *= 0.75;
      } else {
        ev.push({ kind: 'bold10', ok: true, detail: 'The thicker every-10 lines fall on multiples of 10 (counted from the ' + ((px || py) === 'centre' ? 'centre' : 'edge') + ').' });
      }
      var bad = 0, good = 0;
      for (var i = 0; i < ev.length; i++) { if (ev[i].ok === false) bad++; else if (ev[i].ok === true && ev[i].kind !== 'region') good++; }
      var dbgB = { bx: bx ? bx.bold.slice(0, 40) : null, by: by ? by.bold.slice(0, 40) : null, n: [gw, gh], cross: crossDbg, lines: [!!L.linesX, !!L.linesY] };
      var bph = { x: bx && bx.phase !== null && bx.share >= 0.7 ? bx.phase : null, y: by && by.phase !== null && by.share >= 0.7 ? by.phase : null };
      return { unlined: unl, dbg: dbgB, boldPhase: bph, evidence: ev, verdict: declared ? (bad ? 'doubtful' : 'checked') : (bad ? 'doubtful' : 'consistent'), factor: factor, trimmed: trimmed, good: good };
    }

    /* ================================================================ *
     * The lattice, one axis at a time
     * ================================================================ */

    /**
     * Edge-energy profile along one axis over the rectangle (padded).
     * G[i] is the colour change across the pixel EDGE at coordinate
     * origin + i (between pixels origin+i-1 and origin+i).
     * raw: plain sum; thr: only what clears the texture noise floor.
     */
    function axisProfile(d, w, h, rect, axis) {
      var pad = 3;
      var lo = Math.max(1, Math.floor(axis === 'x' ? rect.x : rect.y) - pad);
      var hi = Math.min(axis === 'x' ? w - 1 : h - 1, Math.ceil(axis === 'x' ? rect.x + rect.w : rect.y + rect.h) + pad);
      var plo = Math.max(0, Math.floor(axis === 'x' ? rect.y : rect.x));
      var phi = Math.min(axis === 'x' ? h : w, Math.ceil(axis === 'x' ? rect.y + rect.h : rect.x + rect.w));
      var L = hi - lo + 1;
      var raw = new Float32Array(L), thr = new Float32Array(L), freq = new Float32Array(L), rows = 0;
      var stepP = Math.max(1, Math.floor((phi - plo) / 600));
      /* noise floor from a sample */
      var samp = [], s, t, i, o, o2, df;
      for (s = 0; s < 4000; s++) {
        t = plo + ((s * 7919) % Math.max(1, phi - plo));
        i = lo + 1 + ((s * 104729) % Math.max(1, L - 1));
        if (axis === 'x') { o = (t * w + i) * 4; o2 = o - 4; } else { o = (i * w + t) * 4; o2 = o - w * 4; }
        samp.push(Math.abs(d[o] - d[o2]) + Math.abs(d[o + 1] - d[o2 + 1]) + Math.abs(d[o + 2] - d[o2 + 2]));
      }
      samp.sort(function (a, b) { return a - b; });
      var floor = samp[Math.floor(samp.length * 0.6)] * 2 + 6;
      var stride = axis === 'x' ? 4 : w * 4;
      /* edge frequency: in how many lines across the chart this edge shows.
         A grid line shows in nearly all of them, a symbol stroke in some */
      var fFloor = Math.max(14, samp[samp.length >> 1] * 1.5 + 6);
      for (t = plo; t < phi; t += stepP) {
        rows++;
        var base = axis === 'x' ? (t * w + lo) * 4 : (lo * w + t) * 4;
        for (i = 0; i < L; i++) {
          o = base + i * stride;
          o2 = o - stride;
          df = Math.abs(d[o] - d[o2]) + Math.abs(d[o + 1] - d[o2 + 1]) + Math.abs(d[o + 2] - d[o2 + 2]);
          raw[i] += df;
          if (df > floor) thr[i] += df - floor;
          if (df > fFloor) freq[i]++;
        }
      }
      for (i = 0; i < L; i++) freq[i] /= Math.max(1, rows);
      return { raw: raw, thr: thr, freq: freq, origin: lo, L: L, floor: floor };
    }

    /** Period from the autocorrelation of the raw profile, refined by DFT. */
    function periodOf(prof, maxP, sig) {
      var g = sig || prof.raw, L = prof.L, i, t;
      var mean = 0;
      for (i = 0; i < L; i++) mean += g[i];
      mean /= L;
      /* high-pass: subtract a running mean of width ~ 2 * maxP */
      var hw = Math.max(4, Math.round(maxP));
      var cs = new Float64Array(L + 1);
      for (i = 0; i < L; i++) cs[i + 1] = cs[i] + g[i];
      var x = new Float32Array(L);
      for (i = 0; i < L; i++) {
        var a = Math.max(0, i - hw), b = Math.min(L, i + hw + 1);
        x[i] = g[i] - (cs[b] - cs[a]) / (b - a);
      }
      var tmax = Math.min(Math.floor(maxP) + 2, L - 2);
      var R = new Float32Array(tmax + 2);
      var r0 = 0;
      for (i = 0; i < L; i++) r0 += x[i] * x[i];
      if (!(r0 > 0)) return null;
      for (t = 1; t <= tmax + 1 && t < L; t++) {
        var s = 0;
        for (i = 0; i + t < L; i++) s += x[i] * x[i + t];
        R[t] = s / r0 * L / (L - t);
      }
      var peaks = [], best = 0;
      for (t = 3; t <= tmax; t++) {
        if (R[t] > R[t - 1] && R[t] >= R[t + 1] && R[t] > 0.05) {
          peaks.push(t);
          if (R[t] > best) best = R[t];
        }
      }
      if (!peaks.length) return null;
      var pick = -1;
      for (i = 0; i < peaks.length; i++) {
        if (R[peaks[i]] >= best * 0.3) { pick = peaks[i]; break; }
      }
      if (pick < 0) return null;
      /* the smallest strong period; a multiple of the true pitch is ruled out
         later by looking at the squares themselves (overSegment) */
      /* parabolic sub-sample */
      var y0 = R[pick - 1], y1 = R[pick], y2 = R[pick + 1];
      var den = y0 - 2 * y1 + y2;
      var tau = pick + (den < 0 ? clamp(0.5 * (y0 - y2) / den, -0.5, 0.5) : 0);
      /* DFT magnitude search around tau */
      var bestP = tau, bestM = -1, p, re, im, ang, k;
      function dftMag(pp) {
        var re2 = 0, im2 = 0, w0 = 2 * Math.PI / pp;
        for (var kk = 0; kk < L; kk++) { var an = w0 * kk; re2 += x[kk] * Math.cos(an); im2 += x[kk] * Math.sin(an); }
        return re2 * re2 + im2 * im2;
      }
      /* coarse, then fine around the best */
      for (p = tau * 0.96; p <= tau * 1.04; p += tau * 0.002) { var mg = dftMag(p); if (mg > bestM) { bestM = mg; bestP = p; } }
      var c0 = bestP;
      for (p = c0 - tau * 0.002; p <= c0 + tau * 0.002; p += tau * 0.0002) { var mg2 = dftMag(p); if (mg2 > bestM) { bestM = mg2; bestP = p; } }
      var conf = clamp(R[pick], 0, 1);
      /* how strong the half and double periods are, for the alternatives */
      function rAt(tt) {
        var ti = Math.floor(tt), fr = tt - ti;
        if (ti < 1 || ti + 1 > tmax + 1) return 0;
        return R[ti] * (1 - fr) + R[ti + 1] * fr;
      }
      return { p: bestP, conf: conf, half: rAt(bestP / 2), dbl: rAt(bestP * 2), R: R };
    }

    /** Comb fit: n squares, origin and pitch, on the thresholded profile. */
    function combFit(prof, n, x0g, p0, xRange, pRange, useFreq) {
      var g = useFreq ? prof.freq : prof.thr, L = prof.L, org = prof.origin, i;
      /* [1 2 1] smoothing so sub-pixel teeth still land on energy */
      var s = new Float32Array(L);
      for (i = 0; i < L; i++) s[i] = (g[i] * 2 + (i > 0 ? g[i - 1] : 0) + (i < L - 1 ? g[i + 1] : 0)) / 4;
      function at(xc) {
        var u = xc - org;
        if (u < 0 || u > L - 1) return 0;
        var ui = Math.floor(u), fr = u - ui;
        return ui + 1 < L ? s[ui] * (1 - fr) + s[ui + 1] * fr : s[ui];
      }
      function score(x0, p) {
        var sum = 0;
        for (var k = 0; k <= n; k++) sum += at(x0 + k * p);
        return sum;
      }
      var best = { x0: x0g, p: p0, s: -1 };
      var pStep = Math.max(p0 * 0.0004, 0.0005), xStep = Math.max(0.05, p0 * 0.02);
      var pass, pa, pb, xa, xb, ps, xs;
      for (pass = 0; pass < 2; pass++) {
        if (pass === 0) {
          pa = p0 * (1 - pRange); pb = p0 * (1 + pRange); ps = pStep * 4;
          xa = x0g - xRange; xb = x0g + xRange; xs = xStep * 2;
        } else {
          pa = best.p - pStep * 6; pb = best.p + pStep * 6; ps = pStep;
          xa = best.x0 - xStep * 3; xb = best.x0 + xStep * 3; xs = xStep / 2;
        }
        for (var p = pa; p <= pb + 1e-9; p += ps) {
          for (var x0 = xa; x0 <= xb + 1e-9; x0 += xs) {
            var sc = score(x0, p);
            if (sc > best.s) best = { x0: x0, p: p, s: sc };
          }
        }
      }
      /* contrast: mean tooth energy vs mean profile energy */
      var tot = 0;
      for (i = 0; i < L; i++) tot += s[i];
      var meanE = tot / Math.max(1, L);
      best.contrast = meanE > 0 ? (best.s / (n + 1)) / meanE : 0;
      return best;
    }

    /**
     * lineExtent(prof, p) -> { a, b, n, mean, p } | null
     * On a chart with grid lines: the run of lattice lines (edge frequency
     * high at every tooth) along this axis. Its ends are the chart's own
     * edges, which is what tells a grid from a ruler band glued to it.
     */
    function lineExtent(prof, p) {
      var f = prof.freq, L = prof.L, org = prof.origin, i;
      if (!(p >= 2.5) || L < p * 4) return null;
      var s = new Float32Array(L);
      /* a bold 10-line is wide: its edges sit up to ~7 % of a square either
         side of the boundary, so a tooth looks that far */
      var rr = Math.max(1, Math.round(p * 0.08));
      for (i = 0; i < L; i++) {
        var mxv = 0;
        for (var q = -rr; q <= rr; q++) {
          var ii = i + q;
          if (ii < 0 || ii >= L) continue;
          var fv = f[ii] * (q === 0 ? 1 : (Math.abs(q) === 1 ? 0.9 : 0.8));
          if (fv > mxv) mxv = fv;
        }
        s[i] = mxv;
      }
      function at(xc) {
        var u = xc - org;
        if (u < 0 || u > L - 1) return 0;
        var ui = Math.floor(u), fr = u - ui;
        return ui + 1 < L ? s[ui] * (1 - fr) + s[ui + 1] * fr : s[ui];
      }
      var best = null, pp, x0, k, sc;
      var xs = Math.max(0.1, p / 60), ps = p * 0.0008;
      for (pp = p * 0.985; pp <= p * 1.015; pp += ps) {
        var nT = Math.floor((L - 1) / pp);
        for (x0 = org; x0 < org + pp; x0 += xs) {
          sc = 0;
          for (k = 0; k <= nT; k++) sc += at(x0 + k * pp);
          if (!best || sc > best.s) best = { s: sc, x0: x0, p: pp, nT: nT };
        }
      }
      if (!best) return null;
      var v = [];
      for (k = 0; k <= best.nT; k++) v.push(at(best.x0 + k * best.p));
      /* the longest run of strong teeth, one weak tooth allowed inside */
      var bs = -1, be = -1, cs = -1, weak = 0, lastStrong = -1;
      for (k = 0; k < v.length; k++) {
        if (v[k] >= 0.45) {
          if (cs < 0) { cs = k; weak = 0; }
          lastStrong = k;
          if (lastStrong - cs > be - bs) { bs = cs; be = lastStrong; }
        } else if (cs >= 0) {
          weak++;
          if (weak > 1 || k - lastStrong > 1) { cs = -1; weak = 0; }
        }
      }
      if (bs < 0 || be - bs < 3) return null;
      var sum = 0;
      for (k = bs; k <= be; k++) sum += v[k];
      return { a: best.x0 + bs * best.p, b: best.x0 + be * best.p, n: be - bs, mean: sum / (be - bs + 1), p: best.p, v: v.slice(bs, be + 1) };
    }

    /**
     * fitRun(ex, n): a run of lines a little longer than the declared count
     * (a ruler tick or a frame line that happens to sit one pitch out):
     * keep the n squares whose lines are strongest.
     */
    function fitRun(ex, n) {
      if (!ex || !ex.v || ex.n <= n || ex.n > n + 3) return ex;
      var best = -1, bs = 0;
      for (var s = 0; s + n <= ex.n; s++) {
        var sum = 0;
        for (var k = s; k <= s + n; k++) sum += ex.v[k];
        if (sum > best) { best = sum; bs = s; }
      }
      return { a: ex.a + bs * ex.p, b: ex.a + (bs + n) * ex.p, n: n, mean: best / (n + 1), p: ex.p, v: ex.v.slice(bs, bs + n + 1) };
    }

    /**
     * crossTrim(d, w, h, exA, exB, axis): a grid column is crossed by the
     * other axis's lines; a ruler band glued to the grid is not. Drops end
     * intervals of exA (along `axis`) that exB's lines do not cross.
     */
    function crossTrim(d, w, h, exA, exB, axis) {
      if (!exA || !exB) return exA;
      var frac = [], k, j;
      for (k = 0; k < exA.n; k++) {
        var mid = Math.round(exA.a + (k + 0.5) * exA.p - 0.5), hits = 0, tot = 0;
        for (j = 0; j <= exB.n; j += Math.max(1, Math.floor(exB.n / 60))) {
          var t = Math.round(exB.a + j * exB.p), best = 0;
          for (var u = t - 1; u <= t + 1; u++) {
            var x1, y1, x2, y2;
            if (axis === 'x') { x1 = x2 = mid; y1 = u; y2 = u - 1; } else { y1 = y2 = mid; x1 = u; x2 = u - 1; }
            if (x1 < 0 || y1 < 0 || x2 < 0 || y2 < 0 || x1 >= w || x2 >= w || y1 >= h || y2 >= h) continue;
            var o1 = (y1 * w + x1) * 4, o2 = (y2 * w + x2) * 4;
            var df = Math.abs(d[o1] - d[o2]) + Math.abs(d[o1 + 1] - d[o2 + 1]) + Math.abs(d[o1 + 2] - d[o2 + 2]);
            if (df > best) best = df;
          }
          tot++;
          if (best > 30) hits++;
        }
        frac.push(tot ? hits / tot : 0);
      }
      var s = 0, e = exA.n - 1;
      while (s < e - 3 && frac[s] < 0.5) s++;
      while (e > s + 3 && frac[e] < 0.5) e--;
      if (s === 0 && e === exA.n - 1) return exA;
      return { a: exA.a + s * exA.p, b: exA.a + (e + 1) * exA.p, n: e - s + 1, mean: exA.mean, p: exA.p, trimmed: true };
    }

    /** mean colour difference between the chart and itself shifted by q px */
    function shiftDiff(d, w, h, rect, axis, q) {
      /* sub-pixel shift (linear interpolation): a pitch of 14.74 px must
         not be judged by a 15 px shift */
      var qi = Math.floor(q), f = q - qi;
      var x0 = Math.max(0, Math.ceil(rect.x)), x1 = Math.min(w, Math.floor(rect.x + rect.w));
      var y0 = Math.max(0, Math.ceil(rect.y)), y1 = Math.min(h, Math.floor(rect.y + rect.h));
      if (axis === 'x') x1 -= qi + 1; else y1 -= qi + 1;
      if (x1 <= x0 || y1 <= y0) return Infinity;
      var sy = Math.max(1, Math.floor((y1 - y0) / 300)), sx = Math.max(1, Math.floor((x1 - x0) / 600));
      var step = axis === 'x' ? 4 : w * 4;
      var off = qi * step, sum = 0, cnt = 0, g = 1 - f;
      for (var y = y0; y < y1; y += sy) {
        for (var x = x0; x < x1; x += sx) {
          var o = (y * w + x) * 4, o2 = o + off, o3 = o2 + step;
          sum += Math.abs(d[o] - (g * d[o2] + f * d[o3])) + Math.abs(d[o + 1] - (g * d[o2 + 1] + f * d[o3 + 1])) +
            Math.abs(d[o + 2] - (g * d[o2 + 2] + f * d[o3 + 2]));
          cnt++;
        }
      }
      return cnt ? sum / cnt : Infinity;
    }

    function wholeSquare(d, w, h, rect, axis, p) {
      var len = axis === 'x' ? rect.w : rect.h;
      var d1 = shiftDiff(d, w, h, rect, axis, p), ds = [d1, d1], m;
      for (m = 2; m <= 6; m++) {
        if (p * m > Math.min(80, len / 4)) break;
        ds.push(shiftDiff(d, w, h, rect, axis, p * m));
      }
      var top = ds.length - 1, mb = 0, dmin = Infinity;
      for (m = 2; m <= top; m++) if (ds[m] < dmin) { dmin = ds[m]; mb = m; }
      if (!mb || dmin >= d1 * 0.97) return p;
      /* a real dip, not a drift: clearly under the shifts either side of it
         (on a busy chart every shift differs a lot, so this is relative) */
      var left = ds[mb - 1], right = mb < top ? ds[mb + 1] : Infinity;
      if (dmin > 0.9 * Math.min(left, right) && dmin >= d1 * 0.75) return p;
      /* the smallest multiple that lands about as well (a pitch lands its
         own double just as well) */
      for (m = 2; m <= mb; m++) if (ds[m] <= dmin * 1.1 && mb % m === 0) return p * m;
      return p * mb;
    }

    /**
     * overSegment(d, w, h, lat, nx, ny) -> { x: { m, start }, y: { m, start } }
     * Read at a fraction of the true pitch, every true square becomes m
     * identical ones: the colour then only ever changes across one in m of
     * the column gaps. At the true pitch, changes fall on every gap.
     */
    function overSegment(d, w, h, lat, nx, ny) {
      var rs = Math.max(1, Math.floor(ny / 30)), cs = Math.max(1, Math.floor(nx / 30));
      var smp = sampleCells(d, w, h, lat, nx, ny, null, rs, cs), L = smp.lab;
      function test(axis) {
        var len = axis === 'x' ? nx : ny, other = axis === 'x' ? ny : nx;
        var res = { m: 1, start: 0 };
        if (len < 6) return res;
        var ch = new Float64Array(len - 1), c, t;
        for (c = 0; c < len - 1; c++) {
          for (t = 0; t < other; t += (axis === 'x' ? rs : cs)) {
            var i1 = axis === 'x' ? t * nx + c : c * nx + t;
            var i2 = axis === 'x' ? i1 + 1 : i1 + nx;
            var dL = L[i1 * 3] - L[i2 * 3], da = L[i1 * 3 + 1] - L[i2 * 3 + 1], db = L[i1 * 3 + 2] - L[i2 * 3 + 2];
            if (dL * dL + da * da + db * db > 100) ch[c]++;
          }
        }
        for (var m = 3; m >= 2; m--) {
          if (len < m * 3) continue;
          var sums = [], tot = 0, r;
          for (r = 0; r < m; r++) sums.push(0);
          for (c = 0; c < len - 1; c++) { sums[c % m] += ch[c]; tot += ch[c]; }
          var br = 0;
          for (r = 1; r < m; r++) if (sums[r] > sums[br]) br = r;
          /* a symbol stroke across the middle of a square still changes the
             colour now and then inside it: allow a fifth */
          if (sums[br] >= 12 && tot - sums[br] <= sums[br] * 0.2 * (m - 1)) {
            /* gaps c = br (mod m) are the true boundaries: squares start after them */
            res.m = m; res.start = (br + 1) % m;
            return res;
          }
        }
        return res;
      }
      return { x: test('x'), y: test('y'), smp: smp };
    }

    /**
     * Two fits per axis: one on edge energy (colour changes between
     * squares; the only signal on a stitched render), one on edge frequency
     * (grid lines run through every line of the chart; symbol strokes do
     * not). When the grid lines are there, they are the truth.
     */
    /**
     * refineByEdges: measure where the colour actually changes between
     * two neighbouring squares of different colours, on lines a seventh of
     * a square in from their top and bottom (clear of a centred symbol),
     * and move the lattice there. Medians near each end of the chart give
     * the origin and the pitch.
     */
    function refineByEdges(d, w, h, lat0, gw, gh, doX, doY, lim, smp0) {
      if (gw * gh > 250000) return lat0;
      var smp = smp0 || sampleCells(d, w, h, lat0, gw, gh, null), L = smp.lab, lat = lat0;
      var px = new Float32Array(3);
      function median(a) {
        if (!a.length) return null;
        a.sort(function (x, y) { return x - y; });
        return a[a.length >> 1];
      }
      function measure(axis) {
        var n = axis === 'x' ? gw : gh, third = Math.max(1, Math.floor(n / 3));
        var p = axis === 'x' ? lat.pitchX : lat.pitchY, q = axis === 'x' ? lat.pitchY : lat.pitchX;
        var o0 = axis === 'x' ? lat.x0 : lat.y0, q0 = axis === 'x' ? lat.y0 : lat.x0;
        var first = [], last = [], all = [];
        var budget = 6000;
        for (var a = 0; a < n - 1 && budget > 0; a++) {
          for (var b = 0; b < (axis === 'x' ? gh : gw) && budget > 0; b++) {
            var i1 = axis === 'x' ? b * gw + a : a * gw + b, i2 = axis === 'x' ? i1 + 1 : i1 + gw;
            var AL = L[i1 * 3], Aa = L[i1 * 3 + 1], Ab = L[i1 * 3 + 2];
            var BL = L[i2 * 3] - AL, Ba = L[i2 * 3 + 1] - Aa, Bb = L[i2 * 3 + 2] - Ab;
            var nn = BL * BL + Ba * Ba + Bb * Bb;
            if (nn < 625) continue;
            var edge = o0 + (a + 1) * p;
            for (var side = 0; side < 2; side++) {
              var line = Math.floor(q0 + (b + (side ? 0.86 : 0.14)) * q);
              var lo = Math.ceil(edge - 0.45 * p - 0.5), hi = Math.floor(edge + 0.45 * p - 0.5);
              var prevT = null, prevC = 0, bestX = null, bestDist = Infinity;
              for (var t = lo; t <= hi; t++) {
                var X = axis === 'x' ? t : line, Y = axis === 'x' ? line : t;
                if (X < 0 || Y < 0 || X >= w || Y >= h) { prevT = null; continue; }
                var o = (Y * w + X) * 4;
                labOf(d[o], d[o + 1], d[o + 2], px, 0);
                var tt = ((px[0] - AL) * BL + (px[1] - Aa) * Ba + (px[2] - Ab) * Bb) / nn;
                /* off the A-B line (a symbol stroke, a hole): not evidence */
                var eL = px[0] - AL - tt * BL, ea = px[1] - Aa - tt * Ba, eb = px[2] - Ab - tt * Bb;
                if (eL * eL + ea * ea + eb * eb > nn * 0.12) { prevT = null; continue; }
                var c = t + 0.5;
                if (prevT !== null && prevT < 0.5 && tt >= 0.5) {
                  var cross = prevC + (0.5 - prevT) / (tt - prevT) * (c - prevC);
                  if (Math.abs(cross - edge) < bestDist) { bestDist = Math.abs(cross - edge); bestX = cross; }
                }
                prevT = tt; prevC = c;
              }
              budget--;
              if (bestX === null) continue;
              var off = bestX - edge;
              all.push(off);
              if (a < third) first.push(off); else if (a >= n - 1 - third) last.push(off);
            }
          }
        }
        if (all.length < 8) return null;
        var mAll = median(all.slice());
        var m1 = first.length >= 8 ? median(first) : null, m2 = last.length >= 8 ? median(last) : null;
        if (m1 === null || m2 === null) return { x0: o0 + mAll, p: p };
        /* band centres, in boundaries counted from the origin */
        var c1 = third / 2 + 1, c2 = n - 1 - third / 2;
        var dp = (m2 - m1) / Math.max(1, c2 - c1);
        return { x0: o0 + m1 - dp * c1, p: p + dp };
      }
      /* twice: the second pass measures from where the first put it */
      for (var pass = 0; pass < 2; pass++) {
        var out = { x0: lat.x0, y0: lat.y0, pitchX: lat.pitchX, pitchY: lat.pitchY };
        if (doX) { var mx = measure('x'); if (mx && Math.abs(mx.p / lat0.pitchX - 1) < lim) { out.x0 = mx.x0; out.pitchX = mx.p; } }
        if (doY) { var my = measure('y'); if (my && Math.abs(my.p / lat0.pitchY - 1) < lim) { out.y0 = my.x0; out.pitchY = my.p; } }
        lat = out;
      }
      return lat;
    }

    function bestComb(prof, n, x0g, p0, tight) {
      /* a solid chart edge found to a fraction of a pixel pins the comb */
      var fe = tight ? combFit(prof, n, x0g, p0, p0 * 0.1, 0.002, false) : combFit(prof, n, x0g, p0, p0 * 0.3, 0.012, false);
      var ff = combFit(prof, n, x0g, p0, p0 * 0.3, 0.012, true);
      var meanTooth = ff.s / (n + 1);
      if (meanTooth >= 0.5 && ff.contrast >= 1.6) { ff.by = 'lines'; return ff; }
      fe.by = 'edges';
      return fe;
    }

    /**
     * lattice(img, rect, opts) -> { lat, size, sizeSource, conf, alternatives, why }
     */
    var PITCH_HINT = null;
    function findLattice(d, w, h, rect, size, userLat, quick) {
      if (userLat) {
        var uw = size ? size.w : Math.max(1, Math.round(rect.w / userLat.pitchX));
        var uh = size ? size.h : Math.max(1, Math.round(rect.h / userLat.pitchY));
        return {
          lat: { x0: userLat.x0, y0: userLat.y0, pitchX: userLat.pitchX, pitchY: userLat.pitchY },
          size: { w: uw, h: uh }, sizeSource: 'user', conf: 1, alternatives: [], why: null
        };
      }
      var px = axisProfile(d, w, h, rect, 'x');
      var py = axisProfile(d, w, h, rect, 'y');
      var maxPx = Math.min(80, rect.w / 3), maxPy = Math.min(80, rect.h / 3);
      var perX = periodOf(px, maxPx), perY = periodOf(py, maxPy);
      /* grid lines repeat far more cleanly than what is drawn between them */
      function widen(f) {
        /* a 1 px line is two edges 2 px apart: one bump, not two */
        var o = new Float32Array(f.length);
        for (var u = 0; u < f.length; u++) o[u] = Math.max(f[u], u > 0 ? f[u - 1] : 0, u < f.length - 1 ? f[u + 1] : 0);
        return o;
      }
      var lpX = periodOf(px, maxPx, widen(px.freq)), lpY = periodOf(py, maxPy, widen(py.freq));
      if (lpX && lpX.conf >= 0.5) perX = lpX;
      if (lpY && lpY.conf >= 0.5) perY = lpY;
      /* wave L: the square size known from elsewhere (the other pages of the same chart) */
      if (PITCH_HINT) { perX = { p: PITCH_HINT, conf: 1, half: 0, dbl: 0 }; perY = { p: PITCH_HINT, conf: 1, half: 0, dbl: 0 }; }
      /* the picture compared with itself shifted by one pitch: a stitched X
         or a symbol across the middle of every square repeats at half the
         pitch in a profile (grid lines included: a "+" is a line too), but
         only the whole square lands on itself */
      var osDone = false;
      if (!size && !PITCH_HINT) {
        if (perX) perX = { p: wholeSquare(d, w, h, rect, 'x', perX.p), conf: perX.conf, half: perX.half, dbl: perX.dbl };
        if (perY) perY = { p: wholeSquare(d, w, h, rect, 'y', perY.p), conf: perY.conf, half: perY.half, dbl: perY.dbl };
        /* and a page that is itself drawn in half squares (each stitch as
           two rectangles, a seam down the middle) looks right even to that
           test: only the colours tell, as they change on whole squares only */
        for (var osi = 0; osi < 2 && perX && perY; osi++) {
          osDone = true;
          var pnx = Math.max(1, Math.round(rect.w / perX.p)), pny = Math.max(1, Math.round(rect.h / perY.p));
          if (pnx * pny <= 400000 && pnx >= 6 && pny >= 6) {
            var pfx = bestComb(px, pnx, rect.x, rect.w / pnx), pfy = bestComb(py, pny, rect.y, rect.h / pny);
            var os0 = overSegment(d, w, h, { x0: pfx.x0, y0: pfy.x0, pitchX: pfx.p, pitchY: pfy.p }, pnx, pny);
            if (os0.x.m > 1) perX = { p: pfx.p * os0.x.m, conf: perX.conf, half: perX.half, dbl: perX.dbl };
            if (os0.y.m > 1) perY = { p: pfy.p * os0.y.m, conf: perY.conf, half: perY.half, dbl: perY.dbl };
            if (os0.x.m === 1 && os0.y.m === 1) break;
          } else break;
        }
      }
      /* grid lines: where they run is where the chart is, which beats the
         box (a grey ruler band glued to the grid is inside the box) */
      var solidRect = !!rect.solid;
      rect = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
      function guessP(per, len, n) {
        var pd = n ? len / n : 0;
        if (per && !pd) return per.p;
        /* the declared count says roughly how big a square is; the picture
           says exactly (a profile may have found half or a third of it) */
        if (per) for (var mm0 = 1; mm0 <= 4; mm0++) if (Math.abs(per.p * mm0 / pd - 1) < 0.15) return per.p * mm0;
        return pd || (per ? per.p : 0);
      }
      var exX = lineExtent(px, guessP(perX, rect.w, size ? size.w : 0));
      var exY = lineExtent(py, guessP(perY, rect.h, size ? size.h : 0));
      if (exX && exY && exX.mean >= 0.7 && exY.mean >= 0.7) {
        var tX = crossTrim(d, w, h, exX, exY, 'x'), tY = crossTrim(d, w, h, exY, exX, 'y');
        exX = tX; exY = tY;
      }
      var linesX = !!(exX && exX.mean >= 0.7 && (exX.b - exX.a) >= rect.w * 0.8);
      var linesY = !!(exY && exY.mean >= 0.7 && (exY.b - exY.a) >= rect.h * 0.8);
      if (linesX && size) exX = fitRun(exX, size.w);
      if (linesY && size) exY = fitRun(exY, size.h);
      if (linesX && (!size || exX.n === size.w)) { rect.x = exX.a; rect.w = exX.b - exX.a; } else linesX = false;
      if (linesY && (!size || exY.n === size.h)) { rect.y = exY.a; rect.h = exY.b - exY.a; } else linesY = false;
      var nx, ny, p0x, p0y, src, conf, alternatives = [], declCheck = null;
      if (size) {
        nx = size.w; ny = size.h;
        p0x = rect.w / nx; p0y = rect.h / ny;
        src = 'declared';
        /* agreement of the declared pitch with what the picture shows */
        var ax = perX ? Math.abs(perX.p - p0x) / p0x : 1;
        var ay = perY ? Math.abs(perY.p - p0y) / p0y : 1;
        var agreeX = ax < 0.03 ? 1 : (perX && Math.abs(perX.p * 2 - p0x) / p0x < 0.03 ? 0.7 : 0.4);
        var agreeY = ay < 0.03 ? 1 : (perY && Math.abs(perY.p * 2 - p0y) / p0y < 0.03 ? 0.7 : 0.4);
        conf = Math.min(agreeX, agreeY);
        /* wave L: what the picture itself says the size is, for the stitcher who typed one */
        var near = function (per, pd) { if (!per) return null; var bm = per.p, be = 1e9; for (var m9 = 1; m9 <= 4; m9++) { var e9 = Math.abs(Math.log(per.p * m9 / pd)); if (e9 < be) { be = e9; bm = per.p * m9; } } return bm; };
        var mpx = near(perX, rect.w / size.w), mpy = near(perY, rect.h / size.h);
        if (mpx && !mpy) mpy = mpx; if (mpy && !mpx) mpx = mpy;
        declCheck = mpx ? {
          measured: { w: Math.max(1, Math.round(rect.w / mpx)), h: Math.max(1, Math.round(rect.h / mpy)) },
          pitch: { x: mpx, y: mpy }
        } : null;
      } else {
        if (!perX && !perY) return { lat: null, why: 'no-grid' };
        var ppx = perX ? perX.p : perY.p, ppy = perY ? perY.p : perX.p;
        /* squares are nearly square: if one axis found a multiple, use the other */
        if (perX && perY) {
          var r = ppx / ppy;
          for (var mm = 2; mm <= 3; mm++) {
            if (Math.abs(r / mm - 1) < 0.04 && !linesX) ppx = ppx / mm;
            else if (Math.abs(r * mm - 1) < 0.04 && !linesY) ppy = ppy / mm;
          }
        }
        nx = linesX ? exX.n : Math.max(1, Math.round(rect.w / ppx));
        ny = linesY ? exY.n : Math.max(1, Math.round(rect.h / ppy));
        p0x = rect.w / nx; p0y = rect.h / ny;
        src = 'detected';
        conf = Math.min(perX ? perX.conf : 0.2, perY ? perY.conf : 0.2);
        conf = clamp(conf * 1.6, 0, 1);
        var hx = perX ? perX.half : 0, hy = perY ? perY.half : 0;
        var dx = perX ? perX.dbl : 0, dy = perY ? perY.dbl : 0;
        alternatives.push({ w: nx * 2, h: ny * 2, confidence: Math.round(clamp(Math.min(hx, hy), 0, 1) * 100) / 100 });
        if (nx >= 4 && ny >= 4) {
          alternatives.push({ w: Math.round(nx / 2), h: Math.round(ny / 2), confidence: Math.round(clamp(Math.min(dx, dy) * 0.8, 0, 1) * 100) / 100 });
        }
      }
      if (p0x < 1 || p0y < 1) return { lat: null, why: 'too-small', pitch: Math.min(p0x, p0y) };
      var fx = bestComb(px, nx, rect.x, p0x, solidRect && !linesX);
      var fy = bestComb(py, ny, rect.y, p0y, solidRect && !linesY);
      var lat = { x0: fx.x0, y0: fy.x0, pitchX: fx.p, pitchY: fy.p }, reuse = null;
      if (src === 'detected' && !osDone && !PITCH_HINT && (!linesX || !linesY) && nx * ny <= 400000) {
        /* a fraction of the true pitch read as the pitch: whole columns
           (rows) of squares that never differ from their neighbour */
        var os = overSegment(d, w, h, lat, nx, ny);
        if (os.x.m > 1 && !linesX) {
          nx = Math.max(1, Math.round((nx - os.x.start) / os.x.m));
          fx = bestComb(px, nx, lat.x0 + os.x.start * lat.pitchX, lat.pitchX * os.x.m);
        }
        if (os.y.m > 1 && !linesY) {
          ny = Math.max(1, Math.round((ny - os.y.start) / os.y.m));
          fy = bestComb(py, ny, lat.y0 + os.y.start * lat.pitchY, lat.pitchY * os.y.m);
        }
        lat = { x0: fx.x0, y0: fy.x0, pitchX: fx.p, pitchY: fy.p };
        alternatives = [{ w: nx * 2, h: ny * 2, confidence: alternatives.length ? alternatives[0].confidence : 0 }];
        if (nx >= 4 && ny >= 4) alternatives.push({ w: Math.round(nx / 2), h: Math.round(ny / 2), confidence: 0 });
      }
      /* no grid lines on an axis: the edge comb can be pulled by symbol
         strokes, so measure where the colour really changes between
         neighbouring squares and settle origin and pitch there (detect, the
         cheap live preview, skips this) */
      if (!quick && (fx.by !== 'lines' || fy.by !== 'lines')) {
        var lim = solidRect ? 0.004 : 0.015;
        lat = refineByEdges(d, w, h, lat, nx, ny, fx.by !== 'lines', fy.by !== 'lines', lim, reuse);
      }
      /* contrast 1 = the teeth sit on no more edge than anywhere else */
      var combConf = clamp((Math.min(fx.contrast, fy.contrast) - 1) / 0.5, 0, 1);
      conf = Math.round(clamp(conf * (0.3 + 0.7 * combConf), 0, 1) * 100) / 100;
      return {
        lat: lat, size: { w: nx, h: ny }, sizeSource: src, conf: conf, alternatives: alternatives,
        rect: rect, why: null, perX: perX ? perX.p : null, perY: perY ? perY.p : null,
        linesX: linesX, linesY: linesY, exX: exX ? [exX.a, exX.b, exX.n, exX.mean] : null, exY: exY ? [exY.a, exY.b, exY.n, exY.mean] : null,
        combX: fx.contrast, combY: fy.contrast, declCheck: declCheck
      };
    }

    /* ================================================================ *
     * Sampling every square
     * ================================================================ */

    /**
     * sampleCells -> { lab: Float32Array(n*3), coh: Float32Array(n), ...style stats }
     * Dominant colour of each square's inner window: the densest Lab mode
     * (radius 12) among up to 49 of its pixels, averaged.
     */
    function sampleCells(d, w, h, lat, gw, gh, marginShare, rs, cs, ring) {
      var n = gw * gh;
      var lab = new Float32Array(n * 3);
      var coh = new Float32Array(n);
      var spread = new Float32Array(n), ink = new Float32Array(n), inkLab = new Float32Array(n * 3);
      var tight = new Float32Array(n);
      var px = new Float32Array(64 * 3), cen = new Uint8Array(64), fdv = new Float32Array(64);
      var tmp = new Float32Array(3);
      var cenOff = 0, cenN = 0, outOff = 0, outN = 0;
      /* small squares: stay well clear of the blurred edges; big ones: take
         most of the square so a symbol drawn in it stays a minority */
      var mshare = marginShare || (Math.min(lat.pitchX, lat.pitchY) >= 9 ? 0.14 : 0.25);
      /* ring mode (squares carrying a big symbol): only the band between the
         grid line and the symbol, where the square's own colour shows */
      if (ring) mshare = 0.12;
      /* wave L: big squares get a denser look (a thin coloured symbol must not slip between the samples) */
      var per = ring ? 8 : (Math.min(lat.pitchX, lat.pitchY) >= 14 ? 7 : 5);
      var R2 = 12 * 12;
      var gridDiff = 0, gridN = 0;
      for (var cy = 0; cy < gh; cy++) {
        var ya = lat.y0 + cy * lat.pitchY, yb = ya + lat.pitchY;
        var my = Math.max(0.5, lat.pitchY * mshare);
        var py0 = Math.ceil(ya + my - 0.5), py1 = Math.floor(yb - my - 0.5);
        if (py1 < py0) { py0 = py1 = Math.floor((ya + yb) / 2); }
        for (var cx = 0; cx < gw; cx++) {
          if (rs && cy % rs && cx % cs) continue;   /* a lattice test needs only some lines of squares */
          var xa = lat.x0 + cx * lat.pitchX, xb = xa + lat.pitchX;
          var mx = Math.max(0.5, lat.pitchX * mshare);
          var px0 = Math.ceil(xa + mx - 0.5), px1 = Math.floor(xb - mx - 0.5);
          if (px1 < px0) { px0 = px1 = Math.floor((xa + xb) / 2); }
          var nxp = px1 - px0 + 1, nyp = py1 - py0 + 1;
          var sx = Math.max(1, Math.ceil(nxp / per)), sy = Math.max(1, Math.ceil(nyp / per));
          var ccx = (xa + xb) / 2, ccy = (ya + yb) / 2, hx = lat.pitchX * 0.25, hy = lat.pitchY * 0.25;
          var k = 0, x, y;
          for (y = py0; y <= py1; y += sy) {
            var yy = y < 0 ? 0 : (y >= h ? h - 1 : y);
            for (x = px0; x <= px1; x += sx) {
              var xx = x < 0 ? 0 : (x >= w ? w - 1 : x);
              var central = Math.abs(x + 0.5 - ccx) < hx && Math.abs(y + 0.5 - ccy) < hy;
              if (ring && central) continue;
              if (k >= 64) break;
              var o = (yy * w + xx) * 4;
              labOf(d[o], d[o + 1], d[o + 2], px, k * 3);
              cen[k] = central ? 1 : 0;
              k++;
            }
          }
          if (k === 0) {
            var oc = (Math.min(h - 1, Math.max(0, Math.floor(ccy))) * w + Math.min(w - 1, Math.max(0, Math.floor(ccx)))) * 4;
            labOf(d[oc], d[oc + 1], d[oc + 2], px, 0);
            cen[0] = 1;
            k = 1;
          }
          var ci = cy * gw + cx, bi = -1, bn = -1, i, j;
          if (k <= 2) {
            bi = 0; bn = k;
          } else {
            for (i = 0; i < k; i++) {
              var c = 0;
              for (j = 0; j < k; j++) {
                var dL = px[i * 3] - px[j * 3], da = px[i * 3 + 1] - px[j * 3 + 1], db = px[i * 3 + 2] - px[j * 3 + 2];
                if (dL * dL + da * da + db * db <= R2) c++;
              }
              if (c > bn) { bn = c; bi = i; }
            }
          }
          var sL = 0, sa = 0, sb = 0, m = 0;
          for (j = 0; j < k; j++) {
            var eL = px[j * 3] - px[bi * 3], ea = px[j * 3 + 1] - px[bi * 3 + 1], eb = px[j * 3 + 2] - px[bi * 3 + 2];
            if (k <= 2 || eL * eL + ea * ea + eb * eb <= R2) {
              sL += px[j * 3]; sa += px[j * 3 + 1]; sb += px[j * 3 + 2]; m++;
            }
          }
          /* tighten: on a clean render the mode's own pixels are identical
             and anti-aliased symbol edges only drag the mean; re-average
             what sits within 6 of it */
          var m12 = m;
          if (k > 2) {
            var m1L = sL / m, m1a = sa / m, m1b = sb / m, tL = 0, ta = 0, tb = 0, tm = 0;
            for (j = 0; j < k; j++) {
              var hL = px[j * 3] - m1L, ha = px[j * 3 + 1] - m1a, hb = px[j * 3 + 2] - m1b;
              if (hL * hL + ha * ha + hb * hb <= 36) { tL += px[j * 3]; ta += px[j * 3 + 1]; tb += px[j * 3 + 2]; tm++; }
            }
            if (tm >= 3 && tm >= m * 0.4) { sL = tL; sa = ta; sb = tb; m = tm; }
          }
          lab[ci * 3] = sL / m; lab[ci * 3 + 1] = sa / m; lab[ci * 3 + 2] = sb / m;
          coh[ci] = m12 / k;
          var tg = 0;
          for (j = 0; j < k; j++) {
            var gL = px[j * 3] - lab[ci * 3], ga = px[j * 3 + 1] - lab[ci * 3 + 1], gb = px[j * 3 + 2] - lab[ci * 3 + 2];
            var gd = gL * gL + ga * ga + gb * gb;
            if (k <= 2 || (px[j * 3] - px[bi * 3]) * (px[j * 3] - px[bi * 3]) + (px[j * 3 + 1] - px[bi * 3 + 1]) * (px[j * 3 + 1] - px[bi * 3 + 1]) + (px[j * 3 + 2] - px[bi * 3 + 2]) * (px[j * 3 + 2] - px[bi * 3 + 2]) <= R2) tg += Math.sqrt(gd);
          }
          tight[ci] = tg / m12;
          /* spread: how far the rest of the window sits from the mode */
          var sp = 0, inkN = 0, inkMax = 0;
          for (j = 0; j < k; j++) {
            var fL = px[j * 3] - lab[ci * 3], fa = px[j * 3 + 1] - lab[ci * 3 + 1], fb = px[j * 3 + 2] - lab[ci * 3 + 2];
            var fd = Math.sqrt(fL * fL + fa * fa + fb * fb);
            sp += fd;
            if (fd > 30) { inkN++; if (fd > inkMax) inkMax = fd; }
            fdv[j] = fd;
            if (cen[j]) { cenN++; if (fd > 30) cenOff++; } else { outN++; if (fd > 30) outOff++; }
          }
          spread[ci] = sp / k;
          ink[ci] = inkN / k;
          if (inkN) {
            /* the ink's core: the pixels nearly as far from the paper as the farthest (anti-aliased edges are paper and ink mixed) */
            var iN = 0;
            for (j = 0; j < k; j++) if (fdv[j] >= inkMax * 0.75 && fdv[j] > 30) { inkLab[ci * 3] += px[j * 3]; inkLab[ci * 3 + 1] += px[j * 3 + 1]; inkLab[ci * 3 + 2] += px[j * 3 + 2]; iN++; }
            inkLab[ci * 3] /= iN; inkLab[ci * 3 + 1] /= iN; inkLab[ci * 3 + 2] /= iN;
          }
          /* grid-line probe on a sparse subset: the boundary pixel vs centre */
          if ((ci % 7) === 0 && lat.pitchX >= 5) {
            var bx = Math.round(xa), by = Math.round((ya + yb) / 2 - 0.5);
            var cxp = Math.round((xa + xb) / 2 - 0.5);
            if (bx >= 0 && bx < w && by >= 0 && by < h && cxp >= 0 && cxp < w) {
              var ob = (by * w + bx) * 4;
              labOf(d[ob], d[ob + 1], d[ob + 2], tmp, 0);
              gridDiff += lab[ci * 3] - tmp[0];
              gridN++;
            }
          }
        }
      }
      /* the picture's own noise: how tight a square's main colour is */
      var ns = [], st2 = Math.max(1, Math.floor(n / 20000));
      for (var q = 0; q < n; q += st2) ns.push(tight[q]);
      ns.sort(function (a, b) { return a - b; });
      /* how far apart two squares of one colour read: neighbours that are
         nearly the same, median distance. This is the noise the clustering
         must forgive; per-pixel scatter averages out inside a square */
      var nd = [];
      for (var q3 = 0; q3 + 1 < n && nd.length < 40000; q3 += st2) {
        if ((q3 + 1) % gw === 0) continue;
        var e1 = lab[q3 * 3] - lab[q3 * 3 + 3], e2 = lab[q3 * 3 + 1] - lab[q3 * 3 + 4], e3 = lab[q3 * 3 + 2] - lab[q3 * 3 + 5];
        var ed = Math.sqrt(e1 * e1 + e2 * e2 + e3 * e3);
        if (ed < 8) nd.push(ed);
      }
      nd.sort(function (a, b) { return a - b; });
      var cellNoise = nd.length >= 20 ? nd[nd.length >> 2] / 1.556 : (ns.length ? ns[ns.length >> 1] : 0);
      var noise = ns.length ? ns[ns.length >> 1] : 0;
      return { lab: lab, coh: coh, spread: spread, ink: ink, inkLab: inkLab, noise: noise, cellNoise: cellNoise,
        centreInk: cenN ? cenOff / cenN : 0, ringInk: outN ? outOff / outN : 0, gridDark: gridN ? gridDiff / gridN : 0 };
    }

    /* ================================================================ *
     * Clustering
     * ================================================================ */

    /**
     * cluster(lab, n, opts) -> { cent: Float32Array(k*3), k, assign: Int16Array(n), counts }
     * opts.target: exact class count (key mode) or 0; opts.maxColors.
     */
    function cluster(lab, n, target, maxColors, noise, minExp, cellNoise) {
      /* how far apart two colours must be to stay two: from the noise */
      var MERGE_DE = clamp(1.5 + 3 * (noise || 0), 2, 9);
      /* with a key: only what is surely one colour is merged before the
         count of colours takes over */
      var SAME_DE = clamp(0.6 * (2 + 3 * (cellNoise || 0)), 1.5, 6);
      /* 1. histogram in 2-unit Lab bins */
      var bins = {}, keys = [], i, key;
      for (i = 0; i < n; i++) {
        var L = lab[i * 3], a = lab[i * 3 + 1], b = lab[i * 3 + 2];
        key = (Math.round(L / 2) + 10) * 65536 + (Math.round(a / 2) + 128) * 256 + (Math.round(b / 2) + 128);
        var bn = bins[key];
        if (!bn) { bn = bins[key] = { n: 0, L: 0, a: 0, b: 0 }; keys.push(key); }
        bn.n++; bn.L += L; bn.a += a; bn.b += b;
      }
      var list = [];
      for (i = 0; i < keys.length; i++) {
        var q = bins[keys[i]];
        list.push({ n: q.n, L: q.L / q.n, a: q.a / q.n, b: q.b / q.n, key: keys[i] });
      }
      list.sort(function (x, y) { return y.n - x.n || x.key - y.key; });

      /* 2. leader clustering, radius grows until <= 320 leaders */
      var RL = clamp(MERGE_DE / 2, 1.5, 4), leaders;
      for (;;) {
        leaders = [];
        for (i = 0; i < list.length; i++) {
          var it = list[i], bj = -1, bd = RL * RL;
          for (var j = 0; j < leaders.length; j++) {
            var ld = leaders[j];
            var dL = it.L - ld.L, da = it.a - ld.a, db = it.b - ld.b;
            var dd = dL * dL + da * da + db * db;
            if (dd < bd) { bd = dd; bj = j; }
          }
          if (bj < 0) leaders.push({ n: it.n, L: it.L, a: it.a, b: it.b, sL: it.L * it.n, sa: it.a * it.n, sb: it.b * it.n });
          else {
            var l2 = leaders[bj];
            l2.n += it.n; l2.sL += it.L * it.n; l2.sa += it.a * it.n; l2.sb += it.b * it.n;
          }
        }
        if (leaders.length <= 320 || RL > 40) break;
        RL *= 1.4;
      }
      var cl = [];
      for (i = 0; i < leaders.length; i++) {
        var le = leaders[i];
        cl.push({ n: le.n, L: le.sL / le.n, a: le.sa / le.n, b: le.sb / le.n, alive: true });
      }

      /* 3. agglomeration */
      function dist(p, q2) {
        var dL = p.L - q2.L, da = p.a - q2.a, db = p.b - q2.b;
        return Math.sqrt(dL * dL + da * da + db * db);
      }
      var alive = cl.length;
      var minN = Math.max(2, Math.round(n * 0.0004));
      function join(i1, i2) {
        var A = cl[i1], B = cl[i2], nn = A.n + B.n;
        A.L = (A.L * A.n + B.L * B.n) / nn;
        A.a = (A.a * A.n + B.a * B.n) / nn;
        A.b = (A.b * A.n + B.b * B.n) / nn;
        A.n = nn;
        B.alive = false;
        alive--;
      }
      /* the cheapest Ward merge, optionally only among pairs closer than maxD
         or only pairs that involve a cluster smaller than minN */
      function cheapest(maxD, smallOnly, smallN) {
        var sN = smallN || minN;
        var bi = -1, bj = -1, bc = Infinity;
        for (var i2 = 0; i2 < cl.length; i2++) {
          if (!cl[i2].alive) continue;
          for (var j3 = i2 + 1; j3 < cl.length; j3++) {
            if (!cl[j3].alive) continue;
            if (smallOnly && cl[i2].n >= sN && cl[j3].n >= sN) continue;
            var dd2 = dist(cl[i2], cl[j3]);
            if (dd2 >= maxD) continue;
            var cost = smallOnly ? dd2 : (cl[i2].n * cl[j3].n) / (cl[i2].n + cl[j3].n) * dd2 * dd2;
            if (cost < bc) { bc = cost; bi = i2; bj = j3; }
          }
        }
        return bi < 0 ? null : [bi, bj];
      }
      var pair, tooMany = false;
      if (target > 0) {
        /* key mode: exactly as many classes as the key has colours */
        /* the same colour seen through noise is one colour even here */
        while ((pair = cheapest(SAME_DE, false))) join(pair[0], pair[1]);
        /* specks far smaller than any colour the key lists go first, so the
           budget of classes is not spent on JPEG debris while two real
           colours a few dE apart get merged */
        var speck = minExp > 0 ? Math.max(minN, Math.floor(minExp * 0.3)) : minN;
        while (alive > target && (pair = cheapest(Infinity, true, speck))) join(pair[0], pair[1]);
        while (alive > target && (pair = cheapest(Infinity, false))) join(pair[0], pair[1]);
      } else {
        /* one colour seen through noise is one colour */
        while ((pair = cheapest(MERGE_DE, false))) join(pair[0], pair[1]);
        /* specks: a handful of squares of their own colour are edge blends */
        while ((pair = cheapest(MERGE_DE * 3, true))) join(pair[0], pair[1]);   /* (a lone square of a clearly different colour is a detail, kept) */
        if (alive > maxColors) {
          tooMany = true;
          while (alive > maxColors && (pair = cheapest(Infinity, false))) join(pair[0], pair[1]);
        }
      }
      var live = [];
      for (i = 0; i < cl.length; i++) if (cl[i].alive) live.push(cl[i]);
      var k = live.length;
      var cent = new Float32Array(k * 3);
      for (i = 0; i < k; i++) { cent[i * 3] = live[i].L; cent[i * 3 + 1] = live[i].a; cent[i * 3 + 2] = live[i].b; }

      /* 4. Lloyd passes over every square */
      var assign = new Int16Array(n), counts = new Int32Array(k);
      for (var it2 = 0; it2 < 3; it2++) {
        var sums = new Float64Array(k * 3);
        for (i = 0; i < k; i++) counts[i] = 0;
        for (i = 0; i < n; i++) {
          var best = 0, bd2 = Infinity;
          for (var c = 0; c < k; c++) {
            var e1 = lab[i * 3] - cent[c * 3], e2 = lab[i * 3 + 1] - cent[c * 3 + 1], e3 = lab[i * 3 + 2] - cent[c * 3 + 2];
            var dv = e1 * e1 + e2 * e2 + e3 * e3;
            if (dv < bd2) { bd2 = dv; best = c; }
          }
          assign[i] = best; counts[best]++;
          sums[best * 3] += lab[i * 3]; sums[best * 3 + 1] += lab[i * 3 + 1]; sums[best * 3 + 2] += lab[i * 3 + 2];
        }
        for (c = 0; c < k; c++) {
          if (!counts[c]) continue;
          cent[c * 3] = sums[c * 3] / counts[c];
          cent[c * 3 + 1] = sums[c * 3 + 1] / counts[c];
          cent[c * 3 + 2] = sums[c * 3 + 2] / counts[c];
        }
      }
      /* drop empty classes, order largest first */
      var order = [];
      for (c = 0; c < k; c++) if (counts[c] > 0) order.push(c);
      order.sort(function (x, y) { return counts[y] - counts[x] || x - y; });
      var remap = new Int16Array(k);
      for (c = 0; c < k; c++) remap[c] = -1;
      var cent2 = new Float32Array(order.length * 3), counts2 = new Int32Array(order.length);
      for (i = 0; i < order.length; i++) {
        remap[order[i]] = i;
        cent2[i * 3] = cent[order[i] * 3]; cent2[i * 3 + 1] = cent[order[i] * 3 + 1]; cent2[i * 3 + 2] = cent[order[i] * 3 + 2];
        counts2[i] = counts[order[i]];
      }
      for (i = 0; i < n; i++) assign[i] = remap[assign[i]];
      return { cent: cent2, k: order.length, assign: assign, counts: counts2, tooMany: tooMany };
    }

    /** Per-square confidence from the nearest / second-nearest class margin. */
    function confidences(lab, n, cent, k, assign, coh) {
      var conf = new Uint8Array(n), low = 0;
      for (var i = 0; i < n; i++) {
        var d1 = Infinity, d2 = Infinity;
        for (var c = 0; c < k; c++) {
          var e1 = lab[i * 3] - cent[c * 3], e2 = lab[i * 3 + 1] - cent[c * 3 + 1], e3 = lab[i * 3 + 2] - cent[c * 3 + 2];
          var dv = Math.sqrt(e1 * e1 + e2 * e2 + e3 * e3);
          if (dv < d1) { d2 = d1; d1 = dv; } else if (dv < d2) d2 = dv;
        }
        var margin = k > 1 ? (d2 - d1) / Math.max(d2, 1) : 1;
        var v = clamp(margin * 1.6, 0, 1) * (0.5 + 0.5 * (coh ? coh[i] : 1));
        conf[i] = Math.round(v * 255);
        if (conf[i] < LOW_CONF) low++;
      }
      return { conf: conf, low: low };
    }
    var LOW_CONF = 90;

    /* ================================================================ *
     * Matching classes to the key
     * ================================================================ */

    /** Hungarian (min-cost) on a square matrix, rows -> cols. */
    function hungarian(C, S) {
      var INF = 1e18;
      var u = new Float64Array(S + 1), v = new Float64Array(S + 1);
      var p = new Int32Array(S + 1), way = new Int32Array(S + 1);
      for (var i = 1; i <= S; i++) {
        p[0] = i;
        var j0 = 0;
        var minv = new Float64Array(S + 1), used = new Uint8Array(S + 1);
        for (var j = 0; j <= S; j++) minv[j] = INF;
        do {
          used[j0] = 1;
          var i0 = p[j0], delta = INF, j1 = 0;
          for (j = 1; j <= S; j++) {
            if (used[j]) continue;
            var cur = C[(i0 - 1) * S + (j - 1)] - u[i0] - v[j];
            if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
            if (minv[j] < delta) { delta = minv[j]; j1 = j; }
          }
          for (j = 0; j <= S; j++) {
            if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
          }
          j0 = j1;
        } while (p[j0] !== 0);
        do { var jn = way[j0]; p[j0] = p[jn]; j0 = jn; } while (j0);
      }
      var rowTo = new Int32Array(S);
      for (j = 1; j <= S; j++) if (p[j] > 0) rowTo[p[j] - 1] = j - 1;
      return rowTo;
    }

    function countCost(nRead, expected) {
      return Math.min(3, Math.abs(nRead - expected) / Math.max(expected, 10));
    }

    /**
     * matchKey(classes, entries, fabricOpt, total, border, assignOpt)
     * classes: [{ lab:[L,a,b], n, border }]; entries: [{ lab|null, count|null, use }]
     * -> { fabric: classIndex|-1, entry: Int32Array(k) (-1 none), how: [], dE: [], cost }
     */
    function matchKey(cls, entries, fabricOpt, total, assignOpt) {
      var k = cls.length, i, j;
      var entryOf = new Int32Array(k), how = [], dE = [];
      for (i = 0; i < k; i++) { entryOf[i] = -1; how.push(null); dE.push(null); }
      var takenE = {}, fixedFabric = -1;
      if (assignOpt) {
        for (var ck in assignOpt) {
          if (!assignOpt.hasOwnProperty(ck)) continue;
          var ci = +ck;
          if (!(ci >= 0 && ci < k)) continue;
          var av = assignOpt[ck];
          if (av === 'fabric') { fixedFabric = ci; continue; }
          var ei = +av;
          if (ei >= 0 && ei < entries.length && entries[ei].use) {
            entryOf[ci] = ei; how[ci] = 'user'; takenE[ei] = true;
            if (entries[ei].lab) dE[ci] = de2000(cls[ci].lab[0], cls[ci].lab[1], cls[ci].lab[2], entries[ei].lab[0], entries[ei].lab[1], entries[ei].lab[2]);
          }
        }
      }
      var keyTotal = 0, haveCounts = 0, nUse = 0;
      for (j = 0; j < entries.length; j++) {
        if (!entries[j].use) continue;
        nUse++;
        if (entries[j].count > 0) { keyTotal += entries[j].count; haveCounts++; }
      }
      var countsKnown = haveCounts > 0 && haveCounts === nUse;
      /* some rows print a count and some do not (a key read from a picture
         that missed a count): the counted rows are placed first, by count;
         the rest then claim the nearest colours left over */
      var noCount = 0;
      for (j = 0; j < entries.length; j++) if (entries[j].use && entries[j].count === null) noCount++;
      var mixed = haveCounts > 0 && noCount > 0;
      var fabricWant = countsKnown && keyTotal <= total ? total - keyTotal : -1;

      /* fabric candidates */
      var fabCands = [];
      if (fixedFabric >= 0) fabCands = [fixedFabric];
      else if (fabricOpt === 'none') fabCands = [-1];
      else if (fabricOpt && fabricOpt.lab) {
        var bestF = -1, bd = 25;
        for (i = 0; i < k; i++) {
          var dd = de2000(cls[i].lab[0], cls[i].lab[1], cls[i].lab[2], fabricOpt.lab[0], fabricOpt.lab[1], fabricOpt.lab[2]);
          if (dd < bd && entryOf[i] < 0) { bd = dd; bestF = i; }
        }
        fabCands = [bestF];
      } else {
        /* auto: the border-heavy big classes, and "no fabric" when the key
           says every square is a stitch */
        var byBorder = [];
        for (i = 0; i < k; i++) if (entryOf[i] < 0) byBorder.push(i);
        byBorder.sort(function (a, b) { return cls[b].border - cls[a].border || cls[b].n - cls[a].n; });
        for (i = 0; i < byBorder.length && i < 3; i++) fabCands.push(byBorder[i]);
        /* wave L: the key's counts say how many squares are unstitched; the
           class of that size is a candidate even when the design runs to
           every edge (little fabric on the border) */
        if (fabricWant > 0) {
          var nearF = -1, nd = Infinity;
          for (i = 0; i < byBorder.length; i++) { var df = Math.abs(cls[byBorder[i]].n - fabricWant); if (df < nd) { nd = df; nearF = byBorder[i]; } }
          if (nearF >= 0 && fabCands.indexOf(nearF) < 0 && nd <= Math.max(3, fabricWant * 0.02)) fabCands.push(nearF);
        }
        if (fabricWant >= 0 && fabricWant < total * 0.02) fabCands.push(-1);
        if (!fabCands.length) fabCands.push(-1);
      }

      function solve(cw) {
      var best = null;
      for (var fc = 0; fc < fabCands.length; fc++) {
        var fab = fabCands[fc];
        var rows = [], cols = [];
        for (i = 0; i < k; i++) if (i !== fab && entryOf[i] < 0) rows.push(i);
        for (j = 0; j < entries.length; j++) if (entries[j].use && !takenE[j] && (!mixed || entries[j].count !== null)) cols.push(j);
        var S = Math.max(rows.length, cols.length);
        var cost = 0, rowTo = null, C = null;
        /* fabric's own cost */
        var fabCost = 0;
        if (fab >= 0) {
          if (fabricWant >= 0) fabCost = countCost(cls[fab].n, fabricWant) * 2;
          else fabCost = (1 - cls[fab].border) * 0.5;
        } else if (fabricWant > 0) fabCost = countCost(0, fabricWant) * 2;
        if (S > 0) {
          C = new Float64Array(S * S);
          for (var r = 0; r < S; r++) {
            for (var c = 0; c < S; c++) {
              var v;
              if (r >= rows.length || c >= cols.length) v = 1.2;      // unmatched
              else {
                var cl2 = cls[rows[r]], en = entries[cols[c]];
                var colourD = en.lab ? de2000(cl2.lab[0], cl2.lab[1], cl2.lab[2], en.lab[0], en.lab[1], en.lab[2]) : 25;
                if (en.count > 0) v = countCost(cl2.n, en.count) + cw * Math.min(2, colourD / 50);
                else v = Math.min(2, colourD / 25);
              }
              C[r * S + c] = v;
            }
          }
          rowTo = hungarian(C, S);
          for (r = 0; r < S; r++) cost += C[r * S + rowTo[r]];
        }
        cost += fabCost;
        if (!best || cost < best.cost - 1e-9) best = { cost: cost, fab: fab, rows: rows, cols: cols, rowTo: rowTo, S: S, C: C };
      }
      return best;
      }
      /* colour is weak evidence because the publisher's RGB is not the DMC
         table's; how weak, the picture tells: when the matched classes sit
         right on their key colours, colour may overrule a small count gap
         (two close colours whose read counts are a little off) */
      var best = solve(0.25);
      if (best.rowTo) {
        var des = [];
        for (var rr = 0; rr < best.rows.length; rr++) {
          var c3 = best.rowTo[rr];
          if (c3 >= best.cols.length) continue;
          /* each placed class's distance to its NEAREST key colour, so a
             count-driven swap cannot make colour look worse than it is */
          var k3 = cls[best.rows[rr]], nd3 = Infinity;
          for (var e4 = 0; e4 < entries.length; e4++) {
            var en4 = entries[e4];
            if (!en4.use || !en4.lab) continue;
            var dd4 = de2000(k3.lab[0], k3.lab[1], k3.lab[2], en4.lab[0], en4.lab[1], en4.lab[2]);
            if (dd4 < nd3) nd3 = dd4;
          }
          if (nd3 < Infinity) des.push(nd3);
        }
        des.sort(function (a, b) { return a - b; });
        var med = des.length ? des[des.length >> 1] : 99;
        var cw2 = 0.25 * clamp(8 / Math.max(med, 1), 1, 8);
        if (cw2 > 0.26) best = solve(cw2);
      }

      var fabric = best.fab;
      if (best.rowTo) {
        for (var r2 = 0; r2 < best.rows.length; r2++) {
          var cc = best.rowTo[r2];
          if (cc >= best.cols.length) continue;
          var ci2 = best.rows[r2], ej = best.cols[cc], en2 = entries[ej];
          var colour = en2.lab ? de2000(cls[ci2].lab[0], cls[ci2].lab[1], cls[ci2].lab[2], en2.lab[0], en2.lab[1], en2.lab[2]) : null;
          var cnt = en2.count > 0 ? countCost(cls[ci2].n, en2.count) : null;
          /* a match that neither the count nor the colour supports is a guess:
             leave it for the user */
          if (cnt !== null && cnt > 0.5 && (colour === null || colour > 20)) continue;
          if (cnt === null && colour !== null && colour > 30) continue;
          entryOf[ci2] = ej;
          dE[ci2] = colour;
          if (cnt !== null && cnt <= 0.1 && colour !== null && colour <= 20) how[ci2] = 'count+colour';
          else if (cnt !== null && (colour === null || cnt <= 0.1)) how[ci2] = 'count';
          else if (cnt !== null) how[ci2] = 'count+colour';
          else how[ci2] = 'colour';
        }
      }
      if (mixed) {
        var restC = [], restE = [];
        for (i = 0; i < k; i++) if (i !== fabric && entryOf[i] < 0) restC.push(i);
        var usedE = {};
        for (i = 0; i < k; i++) if (entryOf[i] >= 0) usedE[entryOf[i]] = true;
        for (j = 0; j < entries.length; j++) if (entries[j].use && entries[j].count === null && !usedE[j]) restE.push(j);
        /* a leftover class right next to a placed one is that colour split by noise, not a key colour */
        restC = restC.filter(function (ci5) {
          for (var i6 = 0; i6 < k; i6++) {
            if (entryOf[i6] < 0 || i6 === ci5) continue;
            var a6 = cls[ci5].lab, b6 = cls[i6].lab, e6 = (a6[0] - b6[0]) * (a6[0] - b6[0]) + (a6[1] - b6[1]) * (a6[1] - b6[1]) + (a6[2] - b6[2]) * (a6[2] - b6[2]);
            if (e6 < 36) return false;
          }
          return true;
        });
        if (restC.length && restE.length) {
          var S2 = Math.max(restC.length, restE.length), C2 = new Float64Array(S2 * S2), D2 = new Float64Array(S2 * S2);
          for (var r3 = 0; r3 < S2; r3++) {
            for (var c5 = 0; c5 < S2; c5++) {
              var v2 = 1e6, dd5 = null;
              if (r3 < restC.length && c5 < restE.length) {
                var en5 = entries[restE[c5]], cl5 = cls[restC[r3]];
                dd5 = en5.lab ? de2000(cl5.lab[0], cl5.lab[1], cl5.lab[2], en5.lab[0], en5.lab[1], en5.lab[2]) : 50;
                /* the bigger classes first: a speck should not take a key colour */
                v2 = dd5 - Math.min(10, Math.log(1 + cl5.n));
              } else v2 = 0;
              C2[r3 * S2 + c5] = v2; D2[r3 * S2 + c5] = dd5 === null ? -1 : dd5;
            }
          }
          var rt = hungarian(C2, S2);
          for (r3 = 0; r3 < restC.length; r3++) {
            var cE = rt[r3];
            if (cE >= restE.length) continue;
            entryOf[restC[r3]] = restE[cE];
            dE[restC[r3]] = D2[r3 * S2 + cE] >= 0 ? D2[r3 * S2 + cE] : null;
            how[restC[r3]] = 'colour';
          }
        }
      }
      return { fabric: fabric, entry: entryOf, how: how, dE: dE, cost: best.cost };
    }

    /* ================================================================ *
     * Symbol charts: shape descriptors
     * ================================================================ */

    var DS = 10;   // descriptor side

    /**
     * symbolDescriptors -> { desc: Float32Array(n*DS*DS), ink: Float32Array(n), thr }
     * Luminance, global Otsu threshold, each square's inner 80 % resampled
     * to DS x DS coverage (box filter), lightly blurred.
     */
    function symbolDescriptors(d, w, h, lat, gw, gh) {
      var n = gw * gh, i, x, y;
      /* Otsu on a sample of the chart area's luminance */
      var hist = new Float64Array(256), tot = 0;
      var xa = Math.max(0, Math.floor(lat.x0)), xb = Math.min(w, Math.ceil(lat.x0 + gw * lat.pitchX));
      var ya = Math.max(0, Math.floor(lat.y0)), yb = Math.min(h, Math.ceil(lat.y0 + gh * lat.pitchY));
      var st = Math.max(1, Math.floor(Math.sqrt((xb - xa) * (yb - ya) / 400000)));
      for (y = ya; y < yb; y += st) {
        for (x = xa; x < xb; x += st) {
          var o = (y * w + x) * 4;
          hist[(d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8]++; tot++;
        }
      }
      var sum = 0, sumB = 0, wB = 0, best = 0, thr = 128;
      for (i = 0; i < 256; i++) sum += i * hist[i];
      for (i = 0; i < 256; i++) {
        wB += hist[i]; if (!wB) continue;
        var wF = tot - wB; if (!wF) break;
        sumB += i * hist[i];
        var mB = sumB / wB, mF = (sum - sumB) / wF;
        var between = wB * wF * (mB - mF) * (mB - mF);
        if (between > best) { best = between; thr = i; }
      }
      var desc = new Float32Array(n * DS * DS), ink = new Float32Array(n);
      var acc = new Float32Array(DS * DS);
      var cap = Math.ceil(lat.pitchX + 2) * Math.ceil(lat.pitchY + 2);
      var sv = new Float32Array(cap), sxs = new Float32Array(cap), sys = new Float32Array(cap);
      for (var cy = 0; cy < gh; cy++) {
        for (var cx = 0; cx < gw; cx++) {
          var x0 = lat.x0 + cx * lat.pitchX, y0 = lat.y0 + cy * lat.pitchY;
          var mxp = lat.pitchX * 0.15, myp = lat.pitchY * 0.15;   /* clear of grid lines, bold ones too */
          var ax = x0 + mxp, bx = x0 + lat.pitchX - mxp, ay = y0 + myp, by = y0 + lat.pitchY - myp;
          for (i = 0; i < DS * DS; i++) acc[i] = 0;
          var ix0 = Math.max(0, Math.ceil(ax - 0.5)), ix1 = Math.min(w - 1, Math.floor(bx - 0.5));
          var iy0 = Math.max(0, Math.ceil(ay - 0.5)), iy1 = Math.min(h - 1, Math.floor(by - 0.5));
          /* soft ink per pixel, and its centroid: the glyph is registered on
             its own centre, so sub-pixel placement does not change it */
          var np2 = 0, sw = 0, mx = 0, my = 0;
          for (y = iy0; y <= iy1; y++) {
            for (x = ix0; x <= ix1; x++) {
              var o2 = (y * w + x) * 4;
              var lum = (d[o2] * 77 + d[o2 + 1] * 150 + d[o2 + 2] * 29) >> 8;
              var s = clamp((thr + 20 - lum) / 40, 0, 1);
              if (np2 < cap) { sv[np2] = s; sxs[np2] = x + 0.5; sys[np2] = y + 0.5; np2++; }
              sw += s; mx += s * (x + 0.5); my += s * (y + 0.5);
            }
          }
          var area = Math.max(1, (iy1 - iy0 + 1) * (ix1 - ix0 + 1));
          ink[cy * gw + cx] = sw / area;
          if (sw > 0) { mx /= sw; my /= sw; } else { mx = x0 + lat.pitchX / 2; my = y0 + lat.pitchY / 2; }
          /* keep the centre within a quarter square of the middle */
          mx = clamp(mx, x0 + lat.pitchX * 0.3, x0 + lat.pitchX * 0.7);
          my = clamp(my, y0 + lat.pitchY * 0.3, y0 + lat.pitchY * 0.7);
          var spanX = lat.pitchX * 0.7, spanY = lat.pitchY * 0.7;
          var binA = (spanX / DS) * (spanY / DS);
          for (var q = 0; q < np2; q++) {
            if (!sv[q]) continue;
            /* bilinear splat into the centred DS x DS grid */
            var fu = (sxs[q] - mx) / spanX * DS + DS / 2 - 0.5, fv = (sys[q] - my) / spanY * DS + DS / 2 - 0.5;
            var u0 = Math.floor(fu), v0 = Math.floor(fv), du = fu - u0, dv = fv - v0;
            for (var a2 = 0; a2 < 2; a2++) {
              var vv = v0 + a2;
              if (vv < 0 || vv >= DS) continue;
              var wv = a2 ? dv : 1 - dv;
              for (var b2 = 0; b2 < 2; b2++) {
                var uu = u0 + b2;
                if (uu < 0 || uu >= DS) continue;
                acc[vv * DS + uu] += sv[q] * wv * (b2 ? du : 1 - du);
              }
            }
          }
          var base = (cy * gw + cx) * DS * DS;
          for (i = 0; i < DS * DS; i++) desc[base + i] = Math.min(1, acc[i] / binA);
        }
      }
      /* 3x3 blur of each descriptor: a pixel of misregistration costs little */
      var tmpD = new Float32Array(DS * DS);
      for (var c = 0; c < n; c++) {
        var bb = c * DS * DS;
        for (y = 0; y < DS; y++) {
          for (x = 0; x < DS; x++) {
            var s2 = 0, nn = 0;
            for (var dy = -1; dy <= 1; dy++) {
              for (var dx = -1; dx <= 1; dx++) {
                var X = x + dx, Y = y + dy;
                if (X < 0 || Y < 0 || X >= DS || Y >= DS) continue;
                var wgt = (dx === 0 && dy === 0) ? 2 : 1;
                s2 += desc[bb + Y * DS + X] * wgt; nn += wgt;
              }
            }
            tmpD[y * DS + x] = s2 / nn;
          }
        }
        for (i = 0; i < DS * DS; i++) desc[bb + i] = tmpD[i];
      }
      return { desc: desc, ink: ink, thr: thr };
    }

    /**
     * clusterShapes -> { assign: Int16Array (-1 blank), k, counts, rep: Int32Array (cell index) }
     * Blank squares (ink under 3 %) are the fabric; the rest by leader
     * clustering on mean absolute descriptor difference, then merging
     * classes closer than the threshold, then a reassignment pass.
     */
    function clusterShapes(desc, ink, n, target, minExp) {
      var D = DS * DS, i, j, c;
      var assign = new Int16Array(n);
      var protos = [], pn = [];
      var TH = 0.015;
      function dist(cell, pbuf, pi) {
        var s = 0, b = cell * D, pb = pi * D;
        for (var t = 0; t < D; t++) s += Math.abs(desc[b + t] - pbuf[pb + t]);
        return s / D;
      }
      var P = new Float32Array(Math.min(n, 320) * D), np = 0;
      for (i = 0; i < n; i++) {
        if (ink[i] < 0.03) { assign[i] = -1; continue; }
        var bj = -1, bd = TH;
        for (j = 0; j < np; j++) {
          var dd = dist(i, P, j);
          if (dd < bd) { bd = dd; bj = j; }
        }
        if (bj < 0) {
          if (np >= 320) { bj = 0; bd = 0; for (j = 0; j < np; j++) { dd = dist(i, P, j); if (j === 0 || dd < bd) { bd = dd; bj = j; } } }
          else {
            for (var t = 0; t < D; t++) P[np * D + t] = desc[i * D + t];
            pn.push(1); bj = np; np++;
            assign[i] = bj;
            continue;
          }
        }
        /* running mean of the prototype */
        pn[bj]++;
        var f = 1 / pn[bj];
        for (t = 0; t < D; t++) P[bj * D + t] += (desc[i * D + t] - P[bj * D + t]) * f;
        assign[i] = bj;
      }
      /* merge: specks into their nearest, the same glyph seen through noise,
         and (with a key) down to the key's number of symbols */
      var alive = [];
      for (j = 0; j < np; j++) alive.push(true);
      var nAlive = np;
      var minN = Math.max(1, Math.round(n * 0.0003));
      var speck = minExp > 0 ? Math.max(minN, Math.floor(minExp * 0.3)) : minN;
      var SAME = 0.022;
      function pd(a, b) {
        var s = 0;
        for (var t2 = 0; t2 < D; t2++) s += Math.abs(P[a * D + t2] - P[b * D + t2]);
        return s / D;
      }
      var PD = new Float32Array(np * np);
      for (i = 0; i < np; i++) for (j = i + 1; j < np; j++) PD[i * np + j] = PD[j * np + i] = pd(i, j);
      for (;;) {
        var ba = -1, bb2 = -1, bc = Infinity, sa = -1, sb = -1, sc = Infinity, na = -1, nb = -1, nc = Infinity;
        for (i = 0; i < np; i++) {
          if (!alive[i]) continue;
          for (j = i + 1; j < np; j++) {
            if (!alive[j]) continue;
            var dd2 = PD[i * np + j];
            if (dd2 < nc) { nc = dd2; na = i; nb = j; }
            if (Math.min(pn[i], pn[j]) < speck && dd2 < sc) { sc = dd2; sa = i; sb = j; }
            var ward = pn[i] * pn[j] / (pn[i] + pn[j]) * dd2 * dd2;
            if (ward < bc) { bc = ward; ba = i; bb2 = j; }
          }
        }
        if (na < 0) break;
        var pa, pb;
        if (nc < SAME) { pa = na; pb = nb; }
        else if (target > 0) {
          if (nAlive <= target) break;
          if (sa >= 0) { pa = sa; pb = sb; } else { pa = ba; pb = bb2; }
        } else if (sa >= 0 && sc < SAME * 3) { pa = sa; pb = sb; }
        else break;
        var keep = pn[pa] >= pn[pb] ? pa : pb, drop = keep === pa ? pb : pa;
        var tn = pn[keep] + pn[drop];
        for (var t3 = 0; t3 < D; t3++) P[keep * D + t3] = (P[keep * D + t3] * pn[keep] + P[drop * D + t3] * pn[drop]) / tn;
        pn[keep] = tn; alive[drop] = false; nAlive--;
        for (j = 0; j < np; j++) if (alive[j] && j !== keep) PD[keep * np + j] = PD[j * np + keep] = pd(keep, j);
      }
      var live = [];
      for (j = 0; j < np; j++) if (alive[j]) live.push(j);
      /* reassign every inked square to its nearest live prototype */
      var counts = new Int32Array(live.length), rep = new Int32Array(live.length), repD = new Float32Array(live.length);
      for (c = 0; c < live.length; c++) { rep[c] = -1; repD[c] = 1e9; }
      for (i = 0; i < n; i++) {
        if (assign[i] < 0) continue;
        var bj2 = 0, bd2 = Infinity;
        for (c = 0; c < live.length; c++) {
          var d3 = dist(i, P, live[c]);
          if (d3 < bd2) { bd2 = d3; bj2 = c; }
        }
        assign[i] = bj2; counts[bj2]++;
        if (bd2 < repD[bj2]) { repD[bj2] = bd2; rep[bj2] = i; }
      }
      /* order by count */
      var order = [];
      for (c = 0; c < live.length; c++) if (counts[c] > 0) order.push(c);
      order.sort(function (a, b) { return counts[b] - counts[a] || a - b; });
      var remap = new Int16Array(live.length);
      for (c = 0; c < live.length; c++) remap[c] = -1;
      var counts2 = new Int32Array(order.length), rep2 = new Int32Array(order.length);
      for (c = 0; c < order.length; c++) { remap[order[c]] = c; counts2[c] = counts[order[c]]; rep2[c] = rep[order[c]]; }
      for (i = 0; i < n; i++) if (assign[i] >= 0) assign[i] = remap[assign[i]];
      return { assign: assign, k: order.length, counts: counts2, rep: rep2 };
    }

    /** Symbol classes -> key entries by stitch count only (unique, exact-ish). */
    function matchByCount(counts, k, entries, assignOpt) {
      var entryOf = new Int32Array(k), how = [], i, j;
      for (i = 0; i < k; i++) { entryOf[i] = -1; how.push(null); }
      var taken = {};
      if (assignOpt) {
        for (var ck in assignOpt) {
          if (!assignOpt.hasOwnProperty(ck)) continue;
          var ci = +ck, ev = +assignOpt[ck];
          if (ci >= 0 && ci < k && ev >= 0 && ev < entries.length && entries[ev].use) {
            entryOf[ci] = ev; how[ci] = 'user'; taken[ev] = true;
          }
        }
      }
      /* exact, unique counts first; then within 1 % when unambiguous */
      for (var pass = 0; pass < 2; pass++) {
        for (i = 0; i < k; i++) {
          if (entryOf[i] >= 0) continue;
          var cands = [];
          for (j = 0; j < entries.length; j++) {
            if (!entries[j].use || taken[j] || !(entries[j].count > 0)) continue;
            var tol = pass === 0 ? 0 : Math.max(2, entries[j].count * 0.01);
            if (Math.abs(entries[j].count - counts[i]) <= tol) cands.push(j);
          }
          if (cands.length !== 1) continue;
          /* and no other class claims the same entry */
          var rivals = 0;
          for (var i2 = 0; i2 < k; i2++) {
            if (i2 === i || entryOf[i2] >= 0) continue;
            var tol2 = pass === 0 ? 0 : Math.max(2, entries[cands[0]].count * 0.01);
            if (Math.abs(entries[cands[0]].count - counts[i2]) <= tol2) rivals++;
          }
          if (rivals) continue;
          entryOf[i] = cands[0]; taken[cands[0]] = true; how[i] = 'count';
        }
      }
      return { entry: entryOf, how: how };
    }

    /* ================================================================ *
     * Reading one lattice (colour mode)
     * ================================================================ */

    function borderShares(assign, gw, gh, k) {
      var b = new Float64Array(k), tot = 0, x, y, v;
      for (x = 0; x < gw; x++) {
        v = assign[x]; if (v >= 0) b[v]++;
        v = assign[(gh - 1) * gw + x]; if (v >= 0) b[v]++;
        tot += 2;
      }
      for (y = 1; y < gh - 1; y++) {
        v = assign[y * gw]; if (v >= 0) b[v]++;
        v = assign[y * gw + gw - 1]; if (v >= 0) b[v]++;
        tot += 2;
      }
      for (var c = 0; c < k; c++) b[c] /= Math.max(1, tot);
      return b;
    }

    /**
     * flatSquares(smp, gw, gh, conf) -> boolean
     * A chart is flat squares on a lattice: two neighbouring squares are
     * either the same colour (within the picture's noise) or clearly
     * different. A photo cut into squares is a smooth gradient: most
     * neighbours differ by a little.
     */
    function flatSquares(smp, gw, gh, conf) {
      if (!(conf >= 0.6)) return false;
      var L = smp.lab, lo = Math.max(2.5, 2.5 * (smp.cellNoise || 0)), grad = 0, tot = 0;
      var st = Math.max(1, Math.floor(gw * gh / 40000));
      for (var i = 0; i < gw * gh - 1; i += st) {
        if ((i + 1) % gw === 0) continue;
        var e1 = L[i * 3] - L[i * 3 + 3], e2 = L[i * 3 + 1] - L[i * 3 + 4], e3 = L[i * 3 + 2] - L[i * 3 + 5];
        var dd = Math.sqrt(e1 * e1 + e2 * e2 + e3 * e3);
        tot++;
        if (dd > lo && dd < 12) grad++;
      }
      return tot > 0 && grad / tot < 0.2;
    }

    function readColour(d, w, h, lat, gw, gh, o, ring) {
      var n = gw * gh;
      var tA = now();
      var smp = sampleCells(d, w, h, lat, gw, gh, null, 0, 0, ring);
      /* wave L: coloured symbols on a white (or pale tinted) square, the Fat
         Quarter Shop look. The square's main colour is the paper; the
         thread's colour is in the symbol's ink. Taken when most marked
         squares carry coloured ink on a pale ground. */
      if (!ring && o.mode !== 'symbol' && o.inkColour !== false) {
        var marked = 0, colourInk = 0;
        for (var q1 = 0; q1 < n; q1++) {
          if (smp.ink[q1] < 0.1) continue;
          marked++;
          var cI = Math.sqrt(smp.inkLab[q1 * 3 + 1] * smp.inkLab[q1 * 3 + 1] + smp.inkLab[q1 * 3 + 2] * smp.inkLab[q1 * 3 + 2]);
          var cG = Math.sqrt(smp.lab[q1 * 3 + 1] * smp.lab[q1 * 3 + 1] + smp.lab[q1 * 3 + 2] * smp.lab[q1 * 3 + 2]);
          if (cI > 18 && cG < 16 && smp.lab[q1 * 3] > 75) colourInk++;
        }
        if (marked >= n * 0.05 && colourInk >= marked * 0.6) {
          smp.inkMode = true;
          smp.paperLab = smp.lab.slice(0);
          /* the page's own paper: the lightest common paper colour */
          var wL = 0, wa = 0, wb = 0, wn = 0;
          for (q1 = 0; q1 < n; q1++) if (smp.ink[q1] < 0.08 && smp.lab[q1 * 3] > 93) { wL += smp.lab[q1 * 3]; wa += smp.lab[q1 * 3 + 1]; wb += smp.lab[q1 * 3 + 2]; wn++; }
          var white = wn ? labToRgb(wL / wn, wa / wn, wb / wn) : [255, 255, 255], tmpL = new Float32Array(3);
          for (q1 = 0; q1 < n; q1++) {
            var pL = smp.lab[q1 * 3], pC = Math.sqrt(smp.lab[q1 * 3 + 1] * smp.lab[q1 * 3 + 1] + smp.lab[q1 * 3 + 2] * smp.lab[q1 * 3 + 2]);
            /* grey-shaded paper (a printed overlap band): the shading is laid
               over the ink like a multiply, so it is divided back out, and an
               empty shaded square is plain paper */
            var shaded = pL > 55 && pL < 93 && pC < 8 && wn;
            if (smp.ink[q1] < 0.08) {
              if (shaded) { smp.lab[q1 * 3] = wL / wn; smp.lab[q1 * 3 + 1] = wa / wn; smp.lab[q1 * 3 + 2] = wb / wn; }
              continue;
            }
            if (shaded && o.bandMultiply) {
              var pr = labToRgb(smp.lab[q1 * 3], smp.lab[q1 * 3 + 1], smp.lab[q1 * 3 + 2]), ir = labToRgb(smp.inkLab[q1 * 3], smp.inkLab[q1 * 3 + 1], smp.inkLab[q1 * 3 + 2]);
              labOf(Math.round(clamp(ir[0] * white[0] / Math.max(1, pr[0]), 0, 255)), Math.round(clamp(ir[1] * white[1] / Math.max(1, pr[1]), 0, 255)), Math.round(clamp(ir[2] * white[2] / Math.max(1, pr[2]), 0, 255)), tmpL, 0);
              smp.lab[q1 * 3] = tmpL[0]; smp.lab[q1 * 3 + 1] = tmpL[1]; smp.lab[q1 * 3 + 2] = tmpL[2];
              continue;
            }
            /* wave M round 3 (Celebration Sampler border): a thin symbol that
               the sampling dots land on more often than on the paper between
               its strokes (a "#" in every other row, where the rows' phase
               against the dots shifts) has the thread as its main colour and
               the white paper as its "ink". Taking the ink there turned the
               stitch into fabric. When the ink is the page's own white and the
               main colour is a clear colour, the main colour is the thread. */
            if (wn && pC > 18 && pL < 90) {
              var iL = smp.inkLab[q1 * 3], ia = smp.inkLab[q1 * 3 + 1] - wa / wn, ib = smp.inkLab[q1 * 3 + 2] - wb / wn;
              if (Math.abs(iL - wL / wn) < 6 && Math.sqrt(ia * ia + ib * ib) < 6) continue;
            }
            smp.lab[q1 * 3] = smp.inkLab[q1 * 3]; smp.lab[q1 * 3 + 1] = smp.inkLab[q1 * 3 + 1]; smp.lab[q1 * 3 + 2] = smp.inkLab[q1 * 3 + 2];
          }
          /* ink means blend into the paper at their edges: forgive more */
          smp.noise = Math.max(smp.noise, 2.5);
        }
      }
      var tB = now();
      var nUse = 0;
      for (var j = 0; j < o.entries.length; j++) if (o.entries[j].use) nUse++;
      var target = nUse > 0 ? nUse + (o.fabric === 'none' ? 0 : 1) : 0;
      if (target > n) target = n;
      var minExp = 0;
      for (var j2 = 0; j2 < o.entries.length; j2++) {
        var ec = o.entries[j2];
        if (ec.use && ec.count > 0 && (!minExp || ec.count < minExp)) minExp = ec.count;
      }
      /* a row with no printed count may be the smallest colour: no speck size can be assumed */
      for (var j4 = 0; j4 < o.entries.length; j4++) if (o.entries[j4].use && o.entries[j4].count === null) minExp = 0;
      var cl = cluster(smp.lab, n, target, o.maxColors || 256, smp.noise, minExp, smp.cellNoise);
      var tC = now();
      var res = matchAll(cl, gw, gh, o, n, nUse);
      if (nUse > 0) {
        /* the key asked for more colours than the picture has: a class the
           key could not place that sits within the noise of another class
           is that class (a fabric split in two, say), never a colour */
        var near = Math.max(5, 2 + 3 * (smp.noise || 0));
        for (var guard = 0; guard < 8; guard++) {
          var drop = -1, into = -1;
          for (var c = 0; c < cl.k && drop < 0; c++) {
            if (res.m.entry[c] >= 0 || c === res.m.fabric || (o.assign && o.assign[c] !== undefined)) continue;
            var bd = Infinity, bj = -1;
            for (var c2 = 0; c2 < cl.k; c2++) {
              if (c2 === c) continue;
              var dL = cl.cent[c * 3] - cl.cent[c2 * 3], da = cl.cent[c * 3 + 1] - cl.cent[c2 * 3 + 1], db = cl.cent[c * 3 + 2] - cl.cent[c2 * 3 + 2];
              var dd = Math.sqrt(dL * dL + da * da + db * db);
              if (dd < bd) { bd = dd; bj = c2; }
            }
            if (bj >= 0 && bd < near) { drop = c; into = bj; }
          }
          if (drop < 0) break;
          cl = mergeClass(cl, drop, into, n);
          res = matchAll(cl, gw, gh, o, n, nUse);
        }
      }
      var tD = now();
      return { smp: smp, cl: cl, cls: res.cls, m: res.m, t: { sample: tB - tA, cluster: tC - tB, match: tD - tC } };
    }

    function matchAll(cl, gw, gh, o, n, nUse) {
      var bs = borderShares(cl.assign, gw, gh, cl.k);
      var cls = [];
      for (var c = 0; c < cl.k; c++) {
        cls.push({ lab: [cl.cent[c * 3], cl.cent[c * 3 + 1], cl.cent[c * 3 + 2]], n: cl.counts[c], border: bs[c] });
      }
      var m;
      if (nUse > 0) m = matchKey(cls, o.entries, o.fabricLab ? { lab: o.fabricLab } : o.fabric, n, o.assign);
      else m = noKeyFabric(cls, o, n);
      return { cls: cls, m: m };
    }

    /** cluster result with class `drop` folded into class `into`, re-ordered largest first */
    function mergeClass(cl, drop, into, n) {
      var k = cl.k, cent = cl.cent, counts = cl.counts, i, c;
      var nn = counts[into] + counts[drop];
      var nc = new Float32Array(k * 3), cnt = new Int32Array(k);
      for (c = 0; c < k; c++) { nc[c * 3] = cent[c * 3]; nc[c * 3 + 1] = cent[c * 3 + 1]; nc[c * 3 + 2] = cent[c * 3 + 2]; cnt[c] = counts[c]; }
      for (var t = 0; t < 3; t++) nc[into * 3 + t] = (cent[into * 3 + t] * counts[into] + cent[drop * 3 + t] * counts[drop]) / Math.max(1, nn);
      cnt[into] = nn; cnt[drop] = 0;
      var order = [];
      for (c = 0; c < k; c++) if (cnt[c] > 0) order.push(c);
      order.sort(function (a, b) { return cnt[b] - cnt[a] || a - b; });
      var remap = new Int16Array(k);
      for (c = 0; c < k; c++) remap[c] = -1;
      var cent2 = new Float32Array(order.length * 3), counts2 = new Int32Array(order.length);
      for (i = 0; i < order.length; i++) {
        remap[order[i]] = i;
        cent2[i * 3] = nc[order[i] * 3]; cent2[i * 3 + 1] = nc[order[i] * 3 + 1]; cent2[i * 3 + 2] = nc[order[i] * 3 + 2];
        counts2[i] = cnt[order[i]];
      }
      remap[drop] = remap[into];
      var assign = new Int16Array(n);
      for (i = 0; i < n; i++) assign[i] = remap[cl.assign[i]];
      return { cent: cent2, k: order.length, assign: assign, counts: counts2, tooMany: cl.tooMany };
    }

    function noKeyFabric(cls, o, n) {
      var k = cls.length, entry = new Int32Array(k), how = [], dE = [], i;
      for (i = 0; i < k; i++) { entry[i] = -1; how.push(null); dE.push(null); }
      var fab = -1;
      var fixed = -1;
      if (o.assign) for (var ck in o.assign) if (o.assign.hasOwnProperty(ck) && o.assign[ck] === 'fabric') fixed = +ck;
      if (fixed >= 0 && fixed < k) fab = fixed;
      else if (o.fabric === 'none') fab = -1;
      else if (o.fabricLab) {
        var bd = 25;
        for (i = 0; i < k; i++) {
          var dd = de2000(cls[i].lab[0], cls[i].lab[1], cls[i].lab[2], o.fabricLab[0], o.fabricLab[1], o.fabricLab[2]);
          if (dd < bd) { bd = dd; fab = i; }
        }
      } else {
        /* the class that owns most of the border, when it owns a lot of it */
        var bb = -1, bv = 0;
        for (i = 0; i < k; i++) if (cls[i].border > bv) { bv = cls[i].border; bb = i; }
        if (bb >= 0 && bv >= 0.4 && cls[bb].n >= n * 0.1) fab = bb;
      }
      return { fabric: fab, entry: entry, how: how, dE: dE, cost: 0 };
    }

    /** How well a read agrees with the key's counts (lower is better). */
    function agreementCost(r, o, n) {
      var e = o.entries, cost = 0, any = false;
      var read = {};
      for (var c = 0; c < r.cls.length; c++) {
        var en = r.m.entry[c];
        if (en >= 0) read[en] = (read[en] || 0) + r.cls[c].n;
        else if (c !== r.m.fabric) cost += r.cls[c].n;   // stitches nobody claimed
      }
      for (var j = 0; j < e.length; j++) {
        if (!e[j].use || !(e[j].count > 0)) continue;
        any = true;
        cost += Math.abs((read[j] || 0) - e[j].count);
      }
      return any ? cost : null;
    }

    /* ================================================================ *
     * Style (reported; also routes 'auto' to the symbol reader)
     * ================================================================ */

    function styleOf(smp, cl, n, lat) {
      var cohSum = 0, spSum = 0, i;
      for (i = 0; i < n; i++) { cohSum += smp.coh[i]; spSum += smp.spread[i]; }
      var coh = cohSum / n, spread = spSum / n;
      /* achromatic two-tone with mixed squares: a symbol chart */
      var chroma = 0, big = 0;
      for (var c = 0; c < cl.k; c++) {
        if (cl.counts[c] < n * 0.01) continue;
        big++;
        var C = Math.sqrt(cl.cent[c * 3 + 1] * cl.cent[c * 3 + 1] + cl.cent[c * 3 + 2] * cl.cent[c * 3 + 2]);
        if (C > chroma) chroma = C;
      }
      /* a symbol chart: grey-only squares, and a good share of them carry
         dark marks over a light ground */
      var marked = 0;
      for (i = 0; i < n; i++) if (smp.ink[i] > 0.1 || (smp.lab[i * 3] < 50 && smp.coh[i] < 0.9)) marked++;
      /* classes come largest first: the ground must be paper-white (a
         chart of grey blocks, like a black-background game sprite, is a
         colour chart whose colours happen to be greys) */
      var paper = cl.k > 0 && cl.cent[0] > 85;
      if (chroma < 8 && paper && marked >= n * 0.03) return 'symbols-bw';
      if (spread > 6 && coh < 0.9 && lat.pitchX >= 4) {
        /* texture inside every square: stitched look, or symbols on colour */
        if (smp.gridDark > 12) return 'blocks-symbols';
        return 'stitched';
      }
      if (smp.gridDark > 8) return 'blocks-grid';
      if (spread > 4 && coh < 0.95) return 'blocks-symbols';
      return 'blocks';
    }

    /* ================================================================ *
     * The step machine
     * ================================================================ */

    var BANDS = { locate: [0, 15], lattice: [15, 35], sample: [35, 70], cluster: [70, 88], match: [88, 100] };
    function pctOf(phase, local) {
      var b = BANDS[phase] || [0, 100];
      return b[0] + (b[1] - b[0]) * clamp(local, 0, 1);
    }

    /**
     * resample(d, w, h, s) -> { d, w, h }: the picture drawn at s (< 1) by
     * area averaging (every source pixel lands in the output pixels it
     * covers, in proportion), so thin grid lines fade evenly instead of
     * dropping out the way nearest-pixel sampling drops them.
     */
    function resample(d, w, h, s) {
      var W2 = Math.max(1, Math.round(w * s)), H2 = Math.max(1, Math.round(h * s));
      var sx = w / W2, sy = h / H2;
      /* columns first: per output column, the source span and edge weights */
      var x0s = new Int32Array(W2), x1s = new Int32Array(W2), wa = new Float32Array(W2), wb = new Float32Array(W2);
      for (var X = 0; X < W2; X++) {
        var a = X * sx, b = (X + 1) * sx;
        x0s[X] = Math.floor(a); x1s[X] = Math.min(w - 1, Math.ceil(b) - 1);
        wa[X] = 1 - (a - x0s[X]); wb[X] = b - Math.floor(b) || 1;
        if (x0s[X] === x1s[X]) { wa[X] = b - a; wb[X] = b - a; }
      }
      var tmp = new Float32Array(W2 * h * 3), x, y, c, o, t;
      for (y = 0; y < h; y++) {
        var row = y * w * 4, tr = y * W2 * 3;
        for (X = 0; X < W2; X++) {
          var r = 0, g = 0, bl = 0, ws = 0;
          for (x = x0s[X]; x <= x1s[X]; x++) {
            var f = x === x0s[X] ? wa[X] : (x === x1s[X] ? wb[X] : 1);
            o = row + x * 4; r += d[o] * f; g += d[o + 1] * f; bl += d[o + 2] * f; ws += f;
          }
          t = tr + X * 3; tmp[t] = r / ws; tmp[t + 1] = g / ws; tmp[t + 2] = bl / ws;
        }
      }
      var out = new Uint8ClampedArray(W2 * H2 * 4);
      for (var Y = 0; Y < H2; Y++) {
        var ay = Y * sy, by = (Y + 1) * sy, y0 = Math.floor(ay), y1 = Math.min(h - 1, Math.ceil(by) - 1);
        var fa = y0 === y1 ? by - ay : 1 - (ay - y0), fb = y0 === y1 ? by - ay : (by - Math.floor(by) || 1);
        for (X = 0; X < W2; X++) {
          var R = 0, G = 0, Bq = 0, Wq = 0;
          for (y = y0; y <= y1; y++) {
            var fy = y === y0 ? fa : (y === y1 ? fb : 1);
            t = (y * W2 + X) * 3; R += tmp[t] * fy; G += tmp[t + 1] * fy; Bq += tmp[t + 2] * fy; Wq += fy;
          }
          o = (Y * W2 + X) * 4;
          out[o] = R / Wq; out[o + 1] = G / Wq; out[o + 2] = Bq / Wq; out[o + 3] = 255;
        }
      }
      return { d: out, w: W2, h: H2 };
    }

    function fail(reason, message, extra) {
      var r = { ok: false, reason: reason, message: message };
      if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) r[k] = extra[k];
      return r;
    }

    /**
     * createJob({ buf, w, h, opts }) -> { step() }
     * opts (already normalised on the main thread):
     *   kind 'read' | 'detect', crop, size, lattice, entries [{lab,count,use}],
     *   fabric 'auto'|'none', fabricLab, mode, maxColors, assign
     */
    function createJob(job) {
      var o = {}, ok0;
      for (ok0 in job.opts) if (job.opts.hasOwnProperty(ok0)) o[ok0] = job.opts[ok0];
      var d = new Uint8ClampedArray(job.buf);
      var w = job.w, h = job.h;
      var st = {
        stage: 'locate', t0: now(), tPhase: now(),
        times: { locate: 0, lattice: 0, sample: 0, cluster: 0, match: 0 },
        warnings: []
      };
      function mark(phase) { var t = now(); st.times[phase] += t - st.tPhase; st.tPhase = t; }
      function addT(t) { if (!t) return; st.times.sample += t.sample; st.times.cluster += t.cluster; st.times.match += t.match; }
      function out(phase, local) { return { done: false, phase: phase, pct: pctOf(phase, local) }; }
      function done(res) {
        if (st.ws) res.workScale = st.ws;
        res.times = st.times;
        res.coreMs = now() - st.t0;
        res.warnings = st.warnings;
        st.stage = 'done';
        return { done: true, phase: 'match', pct: 100, result: res };
      }

      /* wave L: the design inside the grid read (a frame, or the stitches with
         blank grid past them on every side). When it is smaller, the lattice
         is cut to it and the squares are read again (once). */
      function toDesign(assign) {
        if (st.designDone || o.size || o.lattice || o.crop || o.design === false) return false;
        st.designDone = true;
        var gw5 = st.L.size.w, gh5 = st.L.size.h, skip = null, un5 = st.ev && st.ev.unlined;
        if (un5) {
          skip = new Uint8Array(gw5 * gh5);
          for (var y5 = un5.y0; y5 < un5.y1; y5++) for (var x5 = un5.x0; x5 < un5.x1; x5++) skip[y5 * gw5 + x5] = 1;
        }
        /* a grid drawn with a heavy border all round is the chart's own edge (a page of a bigger chart): its blank squares are chart */
        var bd5 = st.ev && st.ev.dbg, ob5 = !!(bd5 && bd5.bx && bd5.by && bd5.bx.indexOf(0) >= 0 && bd5.bx.indexOf(gw5) >= 0 && bd5.by.indexOf(0) >= 0 && bd5.by.indexOf(gh5) >= 0);
        var ar = designArea(d, w, h, st.L.lat, gw5, gh5, assign, st.ground, skip, !!(st.L.linesX && st.L.linesY) && !ob5);
        st.designDbg = ar ? ar.dbg : null;
        if (!ar || ar.none) return false;
        if (ar.l === 0 && ar.t === 0 && ar.r === gw5 && ar.b === gh5) return false;
        if (ar.r - ar.l < 4 || ar.b - ar.t < 4) return false;
        var lt = st.L.lat;
        st.L.lat = { x0: lt.x0 + ar.l * lt.pitchX, y0: lt.y0 + ar.t * lt.pitchY, pitchX: lt.pitchX, pitchY: lt.pitchY };
        st.L.size = { w: ar.r - ar.l, h: ar.b - ar.t };
        st.L.design = { how: ar.how, cut: { l: ar.l, t: ar.t, r: gw5 - ar.r, b: gh5 - ar.b } };
        st.ev0 = st.ev ? st.ev.evidence : null;
        var sev5 = sizeEvidence(d, w, h, st.L, st.ground, false, false, null, null);
        /* the box now ends inside the grid on purpose: grid lines going on past it are expected */
        var evs = [{ kind: 'region', ok: true, detail: ar.detail }];
        for (var q5 = 0; q5 < sev5.evidence.length; q5++) if (sev5.evidence[q5].kind !== 'edges') evs.push(sev5.evidence[q5]);
        /* the stitched area alone is a guess at the design's edges: it stands
           only when something else on the page agrees (the thick every-10
           lines falling on multiples of 10 from its edges) */
        if (ar.how === 'stitches') {
          var bold5 = null; for (q5 = 0; q5 < evs.length; q5++) if (evs[q5].kind === 'bold10') bold5 = evs[q5].ok;
          if (bold5 !== true) evs.push({ kind: 'region', ok: false, detail: 'This size is where the stitches end; nothing else on the page confirms it. If the pattern prints its size in stitches, type it.' });
        }
        var bad5 = 0; for (q5 = 0; q5 < evs.length; q5++) if (evs[q5].ok === false) bad5++;
        st.ev = { evidence: evs, verdict: bad5 ? 'doubtful' : 'consistent', boldPhase: sev5.boldPhase, unlined: null, factor: 1 };
        var oldEv = {};
        if (st.ev0) for (q5 = 0; q5 < st.ev0.length; q5++) oldEv[st.ev0[q5].detail] = true;
        st.warnings = st.warnings.filter(function (s5) { return !oldEv[s5]; });
        for (q5 = 0; q5 < evs.length; q5++) if (evs[q5].ok === false) st.warnings.push(evs[q5].detail);
        st.rect = { x: st.L.lat.x0, y: st.L.lat.y0, w: st.L.lat.pitchX * st.L.size.w, h: st.L.lat.pitchY * st.L.size.h };
        st.regions = regionsOut(st, st.rect, { x: lt.pitchX, y: lt.pitchY });
        st.stage = 'sample';
        return true;
      }

      function step() {
        switch (st.stage) {
          case 'locate': {
            if (!(w > 0 && h > 0) || d.length < w * h * 4) return done(fail('no-image', 'There is no picture to read.'));
            if (w < 12 || h < 12) return done(fail('too-small', 'This picture is too small to read. Try a bigger picture of the chart.'));
            st.ground = groundOf(d, w, h);
            /* the working scale: the reader is tuned for squares of about 15
               to 28 px. A page drawn bigger (a PDF rendered 3,200 or 4,000 px
               wide) is read at about 22 px a square, so the caller's choice of
               render width does not change the answer. Everything returned is
               put back into the caller's pixels on the main thread. */
            if (!st.wsDone) {
              st.wsDone = true;
              if (!o.lattice && o.workScale !== false && w * h > 1500000) {
                var given = typeof o.workScale === 'number';
                var sgW = given ? null : segment(d, w, h, st.ground), pW = given ? 22 / o.workScale : (sgW && sgW.pitch);
                /* a black-and-white symbol chart keeps its own scale: its symbols
                   are read stroke by stroke, and averaging thins them */
                var chroma = 0, seenC = 0;
                if (!given) for (var ci9 = 0; ci9 < w * h; ci9 += 97) {
                  var o9 = ci9 * 4, mx9 = Math.max(d[o9], d[o9 + 1], d[o9 + 2]), mn9 = Math.min(d[o9], d[o9 + 1], d[o9 + 2]);
                  seenC++; if (mx9 - mn9 > 40) chroma++;
                }
                if (!given && chroma < seenC * 0.02) pW = null;
                if (pW && pW > 30) {
                  var wsc = 22 / pW;
                  var rs0 = resample(d, w, h, wsc);
                  d = rs0.d; w = rs0.w; h = rs0.h;
                  wsc = w / job.w;
                  st.ws = wsc;
                  if (o.crop) o.crop = { x: o.crop.x * wsc, y: o.crop.y * wsc, w: o.crop.w * wsc, h: o.crop.h * wsc };
                  st.ground = groundOf(d, w, h);
                } else st.seg0 = sgW;
              }
            }
            if (o.crop) {
              st.rect = { x: o.crop.x, y: o.crop.y, w: o.crop.w, h: o.crop.h };
              st.rectFrom = 'given';
            } else if (o.lattice && o.size) {
              st.rect = { x: o.lattice.x0, y: o.lattice.y0, w: o.lattice.pitchX * o.size.w, h: o.lattice.pitchY * o.size.h };
              st.rectFrom = 'lattice';
            } else {
              var rr = locate(d, w, h, st.ground, o.size);
              /* the page segmenter: where a lattice really is, and what else is
                 on the page (a key panel, a photo, text). When the box found
                 above holds more than the lattice region, the rest is masked
                 out and the box found again. */
              if (o.segment !== false) {
                var sg = st.seg0 || segment(d, w, h, st.ground);
                /* a key is looked for only where it can matter: no chart, or a box that holds more than the chart */
                var needSw = !sg.chart || sg.chart.cells < 150 || !rr || rr.w * rr.h > sg.chart.box.w * sg.chart.box.h * 1.15;
                for (var ri2 = 0; ri2 < sg.regions.length && !needSw; ri2++) if (sg.regions[ri2].kind === 'text' && sg.regions[ri2].tiles >= 8) needSw = true;
                var swc = needSw ? findSwatches(d, w, h, st.ground, sg.chart && sg.chart.cells >= 150 ? sg.chart.box : null) : null;
                st.seg = sg; st.swatches = swc;
                var sc0 = sg.chart;
                if (swc && sc0 && boxOverlap(swc.box, sc0.box) > 0.5) swc = st.swatches = null;
                /* swatches no bigger than the chart's own squares are squares */
                if (swc && (swc.size < 12 || (sg.pitch && swc.size < sg.pitch * 1.15))) swc = st.swatches = null;   /* chart squares, not swatches */
                if (swc && (!sc0 || sc0.cells < 150) && (!rr || !sc0 || boxOverlap(swc.box, sc0.box) < 0.5)) {
                  return done(fail('looks-like-a-key', 'This looks like a colour key (colour swatches with text beside them), not a chart. ' +
                    'Add it as the key, and read the chart from a picture of the chart itself.', { regions: regionsOut(st, null) }));
                }
                st.segNote = 'swatches ' + JSON.stringify(swc) + ' ' + (sc0 ? ('lat ' + sc0.lat + ' seg ' + JSON.stringify(sc0.box) + ' J ' + (rr ? JSON.stringify({ x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.w), h: Math.round(rr.h) }) : 'none')) : 'no chart region');
                if (sc0 && sc0.lat >= 12) {
                  var hT0 = sg.T / 2;
                  st.rectS = { x: Math.max(0, sc0.box.x - hT0), y: Math.max(0, sc0.box.y - hT0), w: 0, h: 0 };
                  st.rectS.w = Math.min(w, sc0.box.x + sc0.box.w + hT0) - st.rectS.x; st.rectS.h = Math.min(h, sc0.box.y + sc0.box.h + hT0) - st.rectS.y;
                  if (rr) st.rectJ = rr;
                }
                if (sc0 && rr && sc0.lat >= 12) {
                  var aJ = rr.w * rr.h, aS = sc0.box.w * sc0.box.h;
                  if (aS >= aJ * 0.3 && aJ > aS * 1.15) {
                    var rm = locate(d, w, h, st.ground, o.size, sg.mask);
                    if (rm) st.rectM = rm;
                    st.segNote += ' masked ' + (rm ? JSON.stringify({ x: Math.round(rm.x), y: Math.round(rm.y), w: Math.round(rm.w), h: Math.round(rm.h) }) + ' cutOk ' + cutIsNotLattice(sg, rr, rm) : 'none');
                    /* what the mask took away must not be lattice itself (a
                       chart edge the tiles missed, a ruler band glued on) */
                    var aspOk = function (bx) { return !o.size || Math.abs((bx.w / bx.h) / (o.size.w / o.size.h) - 1) <= 0.06; };
                    /* something real was left out: a key panel or a photo */
                    var swIn = swc && swc.box.x + swc.size / 2 >= rr.x && swc.box.x + swc.size / 2 <= rr.x + rr.w && swc.box.y + swc.box.h / 2 >= rr.y && swc.box.y + swc.box.h / 2 <= rr.y + rr.h;
                    var reason = swIn || hasPhoto(sg, rr, sc0.box) || junkShare(sg, rr, sc0.box) >= 0.08;
                    if (reason && rm && rm.w * rm.h >= aS * 0.5 && (cutIsNotLattice(sg, rr, rm) || (st.segTentative = junkShare(sg, rr, sc0.box) >= 0.15)) && (aspOk(rm) || !aspOk(rr))) {
                      st.rectJ = rr; rr = rm; st.segUsed = true;
                      var hT = sg.T / 2;
                      st.rectS = { x: Math.max(0, sc0.box.x - hT), y: Math.max(0, sc0.box.y - hT), w: 0, h: 0 };
                      st.rectS.w = Math.min(w, sc0.box.x + sc0.box.w + hT) - st.rectS.x; st.rectS.h = Math.min(h, sc0.box.y + sc0.box.h + hT) - st.rectS.y;
                    }
                  }
                }
              }
              /* a full-bleed chart (no page around it): the whole picture */
              if (!rr || st.ground.share < 0.15) rr = { x: 0, y: 0, w: w, h: h, fill: 1, share: 1 };
              st.rect = rr;
              st.rectFrom = 'found';
              if (o.size && rr) {
                var aspD = o.size.w / o.size.h, aspR = rr.w / rr.h;
                if (Math.abs(aspR / aspD - 1) > 0.06) {
                  st.warnings.push('the chart area found is ' + Math.round(rr.w) + ' x ' + Math.round(rr.h) +
                    ' px, which does not have the shape of a ' + o.size.w + ' x ' + o.size.h + ' chart');
                  st.aspectOff = true;
                }
              }
            }
            mark('locate');
            st.stage = 'lattice';
            return out('locate', 1);
          }

          case 'lattice': {
            PITCH_HINT = o.pitch > 2 ? o.pitch * (st.ws || 1) : null;
            var L = findLattice(d, w, h, st.rect, o.size, o.lattice, o.kind === 'detect');
            if (!L.lat) {
              if (L.why === 'too-small') {
                return done(fail('too-small', 'The squares in this picture are too small to read (under 3 pixels each). Try a bigger picture, or zoom in on the chart before taking the screenshot.'));
              }
              return done(fail('no-grid', 'No grid of squares was found in this picture. Crop to just the chart, or type the chart size.'));
            }
            var pmin = Math.min(L.lat.pitchX, L.lat.pitchY);
            if (pmin < 3) {
              return done(fail('too-small', 'The squares in this picture are too small to read (about ' +
                (Math.round(pmin * 10) / 10) + ' pixels each). Try a bigger picture, or zoom in on the chart before taking the screenshot.',
                { crop: st.rect, lattice: L.lat, size: L.size }));
            }
            if (L.size.w * L.size.h > 1000000) {
              return done(fail('no-grid', 'The grid found would be ' + L.size.w + ' x ' + L.size.h + ' squares, which is not a real chart. Try cropping to just the chart, or type the chart size.'));
            }
            if (L.size.w < 2 || L.size.h < 2) {
              return done(fail('no-grid', 'No grid of squares was found in this picture. Crop to just the chart, or type the chart size.'));
            }
            if (st.aspectOff) L.conf = Math.round(L.conf * 0.6 * 100) / 100;
            /* wave L: where grid lines run on both axes, the grid says where it ends */
            var growOk = !o.size && !o.lattice && !o.crop && o.grow !== false;
            var grow = function (L1) {
              /* grid lines that run over only part of a box too big for them (a
                 page with a border round it taken as the chart): fit again
                 where the lines run */
              if (growOk && (!L1.linesX || !L1.linesY) && L1.exX && L1.exY && L1.exX[3] >= 0.7 && L1.exY[3] >= 0.7 &&
                  L1.exX[2] >= 10 && L1.exY[2] >= 10 && L1.rect) {
                var sub = { x: L1.exX[0], y: L1.exY[0], w: L1.exX[1] - L1.exX[0], h: L1.exY[1] - L1.exY[0] };
                if (sub.w * sub.h < L1.rect.w * L1.rect.h * 0.9) {
                  var L3 = findLattice(d, w, h, sub, null, null, o.kind === 'detect');
                  if (L3.lat && L3.linesX && L3.linesY && Math.min(L3.lat.pitchX, L3.lat.pitchY) >= 3) { L3.refit = true; L1 = L3; }
                }
              }
              if (!growOk || (!L1.linesX && !L1.linesY)) return L1;
              /* squares are square: one axis read at twice (three times) the
                 other's pitch has missed every other line */
              /* faint lines half way between the lines found: the squares are half as big */
              /* only for big squares (a missed line doubles the square; KG pages at 15-25 px show symbol strokes there) */
              if (o.halfLines !== false && !PITCH_HINT && Math.min(L1.lat.pitchX, L1.lat.pitchY) >= (o.halfLines ? 12 : 30) && L1.size.w * L1.size.h <= 250000) {
                var hl = halfLines(d, w, h, L1.lat, L1.size.w, L1.size.h, st.ground);
                var hx2 = hl.x >= 0.6 && hl.x >= hl.xOn * 0.8, hy2 = hl.y >= 0.6 && hl.y >= hl.yOn * 0.8;
                st.halfDbg = hl;
                if (hx2 || hy2) {
                  var bxH = { x: L1.lat.x0, y: L1.lat.y0, w: L1.lat.pitchX * L1.size.w, h: L1.lat.pitchY * L1.size.h };
                  var LH = findLattice(d, w, h, bxH, { w: L1.size.w * (hx2 ? 2 : 1), h: L1.size.h * (hy2 ? 2 : 1) }, null, o.kind === 'detect');
                  /* the colours must change on the smaller squares somewhere: pairs of columns that never differ are one square */
                  var osH = LH.lat ? overSegment(d, w, h, LH.lat, LH.size.w, LH.size.h) : null;
                  st.halfDbg.os = osH ? [osH.x.m, osH.y.m] : null;
                  if (LH.lat && !(hx2 && osH.x.m > 1) && !(hy2 && osH.y.m > 1)) { LH.sizeSource = 'detected'; LH.conf = L1.conf; LH.alternatives = L1.alternatives; LH.halved = true; L1 = LH; }
                }
              }
              var rq = L1.lat.pitchY / L1.lat.pitchX;
              /* the smaller pitch is the square (a missed line only ever makes a pitch bigger) */
              for (var mq = 0; mq < 1; mq++) {
                var sz = null, ext9 = { w: L1.lat.pitchX * L1.size.w, h: L1.lat.pitchY * L1.size.h };
                if (rq > 1.9) sz = { w: L1.size.w, h: Math.round(ext9.h / L1.lat.pitchX) };
                else if (rq < 1 / 1.9) sz = { w: Math.round(ext9.w / L1.lat.pitchY), h: L1.size.h };
                if (!sz) continue;
                var bx9 = { x: L1.lat.x0, y: L1.lat.y0, w: L1.lat.pitchX * L1.size.w, h: L1.lat.pitchY * L1.size.h };
                var L4 = findLattice(d, w, h, bx9, sz, null, o.kind === 'detect');
                if (L4.lat && Math.abs(L4.lat.pitchX / L4.lat.pitchY - 1) < 0.03) {
                  L4.sizeSource = 'detected'; L4.conf = L1.conf; L4.alternatives = L1.alternatives; L4.squared = true;
                  L1 = L4;
                }
                break;
              }
              if (!L1.linesX || !L1.linesY) return L1;
              var gg = growGrid(d, w, h, L1, st.ground);
              if (gg) { L1.lat = gg.lat; L1.size = gg.size; L1.grew = gg.grew; }
              return L1;
            };
            L = grow(L);
            /* wave L: no grid lines found in the box (a key panel or text taken in
               spoils the profile): the segmenter's chart region and the masked box
               are fitted too, and one with grid lines on both axes is taken */
            if (growOk && (!L.linesX || !L.linesY)) {
              var altsG = [st.rectS, st.rectM];
              for (var ag = 0; ag < altsG.length; ag++) {
                if (!altsG[ag]) continue;
                var LG = findLattice(d, w, h, altsG[ag], null, null, o.kind === 'detect');
                if (!LG.lat || Math.min(LG.lat.pitchX, LG.lat.pitchY) < 3) continue;
                LG = grow(LG);
                if (LG.linesX && LG.linesY) { L = LG; st.segUsed = 'lines'; break; }
              }
            }
            /* the lattice's own evidence for its size */
            var sev = sizeEvidence(d, w, h, L, st.ground, !!o.size, !o.size && !o.lattice && o.design !== false, st.seg, st.swatches);
            /* the masked box cut a grid that goes on: the segmenter was wrong, use the plain box */
            if ((st.rectS || st.rectJ) && st.rectFrom !== 'given' && !o.lattice && (evBad(sev, 'edges') || evBad(sev, 'square') || evBad(sev, 'region') || (st.segTentative && evBad(sev, 'bold10')))) {
              /* every candidate box is judged by its own evidence; the one with
                 the fewest objections wins (ties: the segmenter's first) */
              var nBad = function (se2) { var b2 = 0; for (var q7 = 0; q7 < se2.evidence.length; q7++) if (se2.evidence[q7].ok === false) b2++; return b2; };
              var bestBad = nBad(sev), alts = [st.rectS, st.rectJ];
              for (var ai = 0; ai < alts.length; ai++) {
                if (!alts[ai]) continue;
                var LJ = findLattice(d, w, h, alts[ai], o.size, o.lattice, o.kind === 'detect');
                if (!LJ.lat || Math.min(LJ.lat.pitchX, LJ.lat.pitchY) < 3) continue;
                LJ = grow(LJ);
                var sevJ = sizeEvidence(d, w, h, LJ, st.ground, !!o.size, !o.size && !o.lattice && o.design !== false, st.seg, st.swatches);
                if (nBad(sevJ) < bestBad) { L = LJ; sev = sevJ; bestBad = nBad(sevJ); st.segUsed = ai === 0 ? 'region' : false; }
              }
            }
            if (sev.trimmed) { L.lat = sev.trimmed.lat; L.size = sev.trimmed.size; }
            L.conf = Math.round(clamp(L.conf * sev.factor, 0, 1) * 100) / 100;
            st.ev = sev;
            for (var ei = 0; ei < sev.evidence.length; ei++) if (sev.evidence[ei].ok === false) st.warnings.push(sev.evidence[ei].detail);
            st.L = L;
            if (st.rectFrom !== 'given') st.rect = { x: L.lat.x0, y: L.lat.y0, w: L.lat.pitchX * L.size.w, h: L.lat.pitchY * L.size.h };
            st.regions = regionsOut(st, st.rect, { x: L.lat.pitchX, y: L.lat.pitchY });
            mark('lattice');
            if (o.kind === 'detect') {
              /* a quick style look on a thinned sample */
              var det = {
                ok: true, reason: null, message: null,
                crop: st.rect, lattice: L.lat, size: L.size, sizeSource: L.sizeSource,
                confidence: L.conf, alternatives: L.alternatives, style: 'unknown',
                regions: st.regions, sizeEvidence: sev.evidence, sizeVerdict: sev.verdict, declCheck: L.declCheck || null,
                debug: { half: st.halfDbg || null, grow: [GROWDBG, L.grew || null], ws: st.ws || 1, perX: L.perX, perY: L.perY, combX: L.combX, combY: L.combY, ground: st.ground, segUsed: !!st.segUsed, segNote: st.segNote || null, times: st.times, segT: st.seg ? st.seg.tms : null, bold: sev.dbg,
                  segMs: st.seg && st.seg.tms ? Math.round(st.seg.tms.end) : null }
              };
              if (L.size.w * L.size.h <= 40000) {
                var sm = sampleCells(d, w, h, L.lat, L.size.w, L.size.h, null);
                var cq = cluster(sm.lab, L.size.w * L.size.h, 0, o.maxColors || 60, sm.noise);
                det.style = styleOf(sm, cq, L.size.w * L.size.h, L.lat);
                /* the same design area read() will settle on */
                if (toDesign(cq.assign)) {
                  det.crop = st.rect; det.lattice = st.L.lat; det.size = st.L.size; det.regions = st.regions;
                  det.sizeEvidence = st.ev.evidence; det.sizeVerdict = st.ev.verdict;
                }
              }
              det.debug.design = st.designDbg || null;
              return done(det);
            }
            st.stage = 'sample';
            return out('lattice', 1);
          }

          case 'sample': {
            /* candidate lattices: the fitted one, and when the key prints
               counts, the same lattice nudged by a fraction of a square */
            var L2 = st.L, gw = L2.size.w, gh = L2.size.h;
            var cands = [L2.lat];
            var nUse = 0, counted = 0;
            for (var e = 0; e < o.entries.length; e++) {
              if (o.entries[e].use) { nUse++; if (o.entries[e].count > 0) counted++; }
            }
            /* candidate lattices are judged by the rows that print a count */
            st.counted = nUse > 0 && counted > 0;
            /* a read that already agrees with the key to a few stitches in a
               thousand is not second-guessed by nudged lattices */
            var keyTot = 0;
            for (var e2 = 0; e2 < o.entries.length; e2++) if (o.entries[e2].use) keyTot += o.entries[e2].count || 0;
            st.okCost = Math.max(4, keyTot * 0.003);
            if (st.counted && L2.sizeSource !== 'user' && gw * gh <= 400000) {
              var fr = [-0.2, 0.2];
              for (var a = 0; a < fr.length; a++) {
                cands.push({ x0: L2.lat.x0 + fr[a] * L2.lat.pitchX, y0: L2.lat.y0, pitchX: L2.lat.pitchX, pitchY: L2.lat.pitchY });
                cands.push({ x0: L2.lat.x0, y0: L2.lat.y0 + fr[a] * L2.lat.pitchY, pitchX: L2.lat.pitchX, pitchY: L2.lat.pitchY });
              }
            }
            st.cands = cands;
            st.ci = 0;
            st.best = null;
            st.stage = 'readc';
            mark('sample');
            return out('sample', 0.05);
          }

          case 'readc': {
            var lat = st.cands[st.ci];
            var g2w = st.L.size.w, g2h = st.L.size.h;
            var useSymbols = o.mode === 'symbol';
            var r;
            if (!useSymbols) {
              r = readColour(d, w, h, lat, g2w, g2h, o);
              addT(r.t);
              r.lat = lat;
              r.style = r.smp.inkMode ? 'symbols-colour' : styleOf(r.smp, r.cl, g2w * g2h, lat);
              /* a symbol in every square that covers its middle (a filled heart,
                 a bold diamond): read the square from the band round the
                 symbol instead. A stitched X has thread in the middle and
                 gaps at the sides, the other way about. Wave M: from 8 px (at 8 px a
                 JPEG's half-resolution colour mixed the symbol into the square: two
                 close threads, 98.9 % of confetti squares right; from the band 99.97 %). */
              if (r.style !== 'symbols-bw' && !r.smp.inkMode && Math.min(lat.pitchX, lat.pitchY) >= (o.ringFrom || 8) &&
                  r.smp.centreInk > Math.max(0.08, r.smp.ringInk * 1.8)) {
                var rr2 = readColour(d, w, h, lat, g2w, g2h, o, true);
                addT(rr2.t);
                rr2.lat = lat; rr2.style = 'blocks-symbols'; rr2.ring = true;
                r = rr2;
              }
              if (o.mode === 'auto' && r.style === 'symbols-bw' && st.ci === 0) useSymbols = true;
            }
            if (useSymbols) {
              r = { lat: lat, symbols: true, style: 'symbols-bw' };
              st.symbolMode = true;
            }
            r.cost = (!r.symbols && st.counted) ? agreementCost(r, o, g2w * g2h) : null;
            if (!st.best || (r.cost !== null && st.best.cost !== null && r.cost < st.best.cost)) st.best = r;
            st.ci++;
            st.tPhase = now();
            if (st.symbolMode || st.ci >= st.cands.length || (st.best.cost !== null && st.best.cost <= st.okCost)) {
              st.stage = st.symbolMode ? 'symbols' : 'finish';
            }
            return out('sample', st.ci / st.cands.length);
          }

          case 'symbols': {
            var gw3 = st.L.size.w, gh3 = st.L.size.h, n3 = gw3 * gh3;
            var lat3 = st.best.lat;
            /* wave M: black-and-white symbols under 13 px a square are not told
               apart reliably (measured on synthetic charts: 85-91 % of squares
               right at 9.5-12.5 px, 25-70 % below; exact from 13.7 px). An honest
               refusal, unless the caller asks for the doubtful read. */
            var symPx = Math.min(lat3.pitchX, lat3.pitchY) / (st.ws || 1);
            if (symPx < 13 && !o.smallSymbols) {
              return done(fail('symbols-too-small', 'The symbols in this chart are about ' + Math.max(1, Math.round(symPx)) +
                ' pixels across, too small to tell apart for sure: many squares would come out as the wrong symbol. ' +
                'Use a bigger or sharper picture of the chart, with each square at least 13 pixels across (for a PDF, draw the page larger; for a photo, take it closer).',
                { size: st.L.size, lattice: lat3, pitchPx: Math.round(symPx * 10) / 10 }));
            }
            var sd = symbolDescriptors(d, w, h, lat3, gw3, gh3);
            var symN = 0, symMin = 0;
            for (var se = 0; se < o.entries.length; se++) {
              if (!o.entries[se].use) continue;
              symN++;
              if (o.entries[se].count > 0 && (!symMin || o.entries[se].count < symMin)) symMin = o.entries[se].count;
            }
            var cs = clusterShapes(sd.desc, sd.ink, n3, symN, symMin);
            if (toDesign(cs.assign)) return out('sample', 0.5);
            var symCap = o.maxColors || Math.max(60, symN + 10);
            if (cs.k > symCap) {
              return done(fail('too-many-colors', 'This chart seems to use ' + cs.k + ' different symbols, more than the ' + symCap +
                ' the app can tell apart. Crop to just the chart, or use a sharper or bigger picture.'));
            }
            var mm = matchByCount(cs.counts, cs.k, o.entries, o.assign);
            mark('cluster');
            var conf3 = new Uint8Array(n3), low3 = 0;
            for (var i3 = 0; i3 < n3; i3++) {
              var ik = sd.ink[i3];
              /* blank is sure when there is no ink at all; inked squares are
                 as sure as their ink is clear of the blank threshold */
              var v3 = cs.assign[i3] < 0 ? clamp(1 - ik / 0.03, 0, 1) : clamp((ik - 0.03) / 0.08, 0, 1);
              conf3[i3] = Math.round(v3 * 255);
              if (conf3[i3] < LOW_CONF) low3++;
            }
            var classes3 = [];
            for (var c3 = 0; c3 < cs.k; c3++) {
              classes3.push({ id: c3, count: cs.counts[c3], lab: null, entry: mm.entry[c3] >= 0 ? mm.entry[c3] : null,
                fabric: false, how: mm.how[c3], deltaE: null, rep: cs.rep[c3] });
            }
            var cells3 = new Int16Array(n3);
            for (i3 = 0; i3 < n3; i3++) cells3[i3] = cs.assign[i3];
            mark('match');
            return done({
              ok: true, mode: 'symbol', crop: st.rect, lattice: lat3, size: st.L.size, sizeSource: st.L.sizeSource,
              confidence: st.L.conf, alternatives: st.L.alternatives, style: 'symbols-bw',
              classOf: cells3, classes: classes3, fabricClass: -1, cellConf: conf3, lowCells: low3,
              ground: st.ground, glyphSrc: true,
              regions: st.regions, sizeEvidence: st.ev ? st.ev.evidence : [], sizeVerdict: st.ev ? st.ev.verdict : null, boldPhase: st.ev ? st.ev.boldPhase : null, designArea: st.L.design || null, designDbg: st.designDbg || null, grew: st.L.grew || null, declCheck: st.L.declCheck || null
            });
          }

          case 'finish': {
            var b = st.best, gw4 = st.L.size.w, gh4 = st.L.size.h, n4 = gw4 * gh4;
            /* many colours: a chart of flat squares on a clean lattice may have
               them (a 150-colour photo-realistic chart); a photo does not sit
               in flat squares. A cap the caller gave is a hard cap. */
            var many = o.maxColors ? b.cl.tooMany : (b.cl.k > 60 && !flatSquares(b.smp, gw4, gh4, st.L.conf));
            if (many) {
              return done(fail('too-many-colors', 'This picture has more than ' + (o.maxColors || 60) + ' distinct colours' +
                (o.maxColors ? ', more than you allowed' : ' and they do not sit in flat squares') + ', so it does not look like a chart. If it is a photo, use "turn a photo into a chart" instead.'));
            }
            if (toDesign(b.cl.assign)) return out('sample', 0.5);
            var cf = confidences(b.smp.lab, n4, b.cl.cent, b.cl.k, b.cl.assign, b.smp.coh);
            var classes = [];
            for (var c4 = 0; c4 < b.cl.k; c4++) {
              var rgb = labToRgb(b.cl.cent[c4 * 3], b.cl.cent[c4 * 3 + 1], b.cl.cent[c4 * 3 + 2]);
              /* the most typical square of the class, for its glyph */
              classes.push({
                id: c4, count: b.cl.counts[c4], rgb: rgb,
                lab: [b.cl.cent[c4 * 3], b.cl.cent[c4 * 3 + 1], b.cl.cent[c4 * 3 + 2]],
                entry: b.m.entry[c4] >= 0 ? b.m.entry[c4] : null,
                fabric: c4 === b.m.fabric, how: b.m.how[c4],
                deltaE: b.m.dE[c4] === null ? null : Math.round(b.m.dE[c4] * 10) / 10,
                rep: -1, border: b.cls[c4].border
              });
            }
            var repBest = new Float32Array(b.cl.k);
            for (var i4 = 0; i4 < n4; i4++) {
              var cc = b.cl.assign[i4];
              if (cf.conf[i4] >= repBest[cc]) {
                if (cf.conf[i4] > repBest[cc] || classes[cc].rep < 0) { repBest[cc] = cf.conf[i4]; classes[cc].rep = i4; }
              }
            }
            mark('match');
            return done({
              ok: true, mode: 'colour', crop: st.rect, lattice: b.lat, size: st.L.size, sizeSource: st.L.sizeSource,
              confidence: st.L.conf, alternatives: st.L.alternatives, style: b.style,
              classOf: b.cl.assign, classes: classes, fabricClass: b.m.fabric,
              cellConf: cf.conf, lowCells: cf.low, ground: st.ground,
              candidates: st.cands.length, candidateCost: b.cost, noise: b.smp.noise, overlapBands: overlapBands(b.smp.paperLab, gw4, gh4),
              regions: st.regions, sizeEvidence: st.ev ? st.ev.evidence : [], sizeVerdict: st.ev ? st.ev.verdict : null, boldPhase: st.ev ? st.ev.boldPhase : null, designArea: st.L.design || null, designDbg: st.designDbg || null, grew: st.L.grew || null, declCheck: st.L.declCheck || null
            });
          }

          default:
            return done(fail('no-image', 'Nothing to read.'));
        }
      }
      return { step: step, state: st };
    }

    return {
      createJob: createJob,
      /* exposed for tests */
      labOf: labOf, labToRgb: labToRgb, de2000: de2000,
      groundOf: groundOf, locate: locate, segment: segment, findSwatches: findSwatches, acPeak: acPeak, axisProfile: axisProfile, periodOf: periodOf,
      combFit: combFit, lineExtent: lineExtent, crossTrim: crossTrim, fitRun: fitRun, bestComb: bestComb, findLattice: findLattice, sampleCells: sampleCells, cluster: cluster,
      wholeSquare: wholeSquare, shiftDiff: shiftDiff, overSegment: overSegment,
      hungarian: hungarian, matchKey: matchKey, symbolDescriptors: symbolDescriptors,
      clusterShapes: clusterShapes, matchByCount: matchByCount
    };
  }

  /* ================================================================== *
   * 2. The worker body — also stringified
   * ================================================================== */

  function xsrWorkerBody(core) {
    self.onmessage = function (ev) {
      var msg = ev.data || {};
      try {
        if (msg.t !== 'run') return;
        var job = core.createJob({ buf: msg.buf, w: msg.w, h: msg.h, opts: msg.opts });
        var r, lastPct = -1;
        for (;;) {
          r = job.step();
          var p = Math.round(r.pct);
          if (p !== lastPct) {
            lastPct = p;
            self.postMessage({ t: 'progress', id: msg.id, phase: r.phase, pct: p });
          }
          if (r.done) break;
        }
        var res = r.result, transfer = [];
        if (res.classOf && res.classOf.buffer) transfer.push(res.classOf.buffer);
        if (res.cellConf && res.cellConf.buffer) transfer.push(res.cellConf.buffer);
        self.postMessage({ t: 'done', id: msg.id, result: res }, transfer);
      } catch (e) {
        self.postMessage({ t: 'error', id: msg.id, error: (e && e.message) ? e.message : String(e) });
      }
    };
  }

  /* ================================================================== *
   * 3. Worker plumbing (as in xstitch-photo.js)
   * ================================================================== */

  var workerSrc = null, workerUrl = null, worker = null;
  var running = null, queue = [];

  function buildWorkerSrc() {
    if (workerSrc) return workerSrc;
    workerSrc = ["'use strict';", String(XSReadCore), String(xsrWorkerBody), 'xsrWorkerBody(XSReadCore());'].join('\n');
    return workerSrc;
  }

  function workerSupported() {
    return typeof W.Worker === 'function' && typeof W.Blob === 'function' && !!(W.URL && W.URL.createObjectURL);
  }

  function isAvailable() {
    return typeof document !== 'undefined' && typeof W.Uint8ClampedArray === 'function' && !!W.XStitch;
  }

  function getWorker() {
    if (worker) return worker;
    if (!workerSupported()) return null;
    try {
      if (!workerUrl) workerUrl = W.URL.createObjectURL(new W.Blob([buildWorkerSrc()], { type: 'text/javascript' }));
      worker = new W.Worker(workerUrl);
      worker.onmessage = onWorkerMessage;
      worker.onerror = onWorkerError;
    } catch (e) {
      worker = null;
      return null;
    }
    return worker;
  }

  function killWorker() {
    if (worker) { try { worker.terminate(); } catch (e) { /* ignore */ } }
    worker = null;
  }

  function onWorkerError() {
    var job = running;
    killWorker();
    running = null;
    if (job && !job.settled) job.failWorker('worker failed');
    else pump();
  }

  function onWorkerMessage(ev) {
    var msg = ev.data || {};
    var job = running;
    if (!job || job.id !== msg.id) return;
    if (msg.t === 'progress') { job.emitCore(msg.phase, msg.pct); return; }
    if (msg.t === 'done') { running = null; job.finish(msg.result); pump(); return; }
    if (msg.t === 'error') { running = null; job.failWorker(msg.error || 'worker error'); pump(); }
  }

  function pump() {
    if (running || !queue.length) return;
    var job = queue.shift();
    if (job.cancelled) { job.resolveCancelled(); pump(); return; }
    var wk = getWorker();
    if (!wk) { job.failWorker('no worker'); pump(); return; }
    running = job;
    try {
      /* the main-thread fallback needs the pixels if the worker dies, so
         post a copy rather than transferring the only one */
      var copy = job.px.buf.slice(0);
      wk.postMessage({ t: 'run', id: job.id, buf: copy, w: job.px.w, h: job.px.h, opts: job.core }, [copy]);
    } catch (e) {
      running = null;
      job.failWorker('postMessage failed');
      pump();
    }
  }

  /* ================================================================== *
   * 4. Decode (main thread)
   * ================================================================== */

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function numOr(v, dflt) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (typeof v === 'string' && v !== '' && isFinite(+v)) return +v;
    return dflt;
  }
  function isCanvas(v) {
    return !!v && typeof v === 'object' &&
      ((typeof W.HTMLCanvasElement === 'function' && v instanceof W.HTMLCanvasElement) ||
       (typeof W.OffscreenCanvas === 'function' && v instanceof W.OffscreenCanvas) ||
       (typeof v.getContext === 'function' && typeof v.width === 'number'));
  }
  function isImageEl(v) { return !!v && typeof W.HTMLImageElement === 'function' && v instanceof W.HTMLImageElement; }
  function isBitmap(v) { return !!v && typeof W.ImageBitmap === 'function' && v instanceof W.ImageBitmap; }
  function isImageData(v) {
    return !!v && ((typeof W.ImageData === 'function' && v instanceof W.ImageData) ||
      (typeof v.width === 'number' && typeof v.height === 'number' && v.data && typeof v.data.length === 'number' && !v.getContext));
  }
  function isBlobLike(v) {
    return !!v && ((typeof W.Blob === 'function' && v instanceof W.Blob) || (typeof W.File === 'function' && v instanceof W.File));
  }

  /** source -> Promise<{ buf, w, h, scale }>: RGBA over white, drawn down past MAX_PIXELS */
  function toPixels(source) {
    return new Promise(function (resolve, reject) {
      if (!source) { reject(new Error('no-image')); return; }
      if (isImageData(source) && !isCanvas(source)) {
        var iw = source.width, ih = source.height;
        if (!iw || !ih) { reject(new Error('no-image')); return; }
        if (iw * ih <= MAX_PIXELS) {
          /* composite over white so transparency reads as paper */
          var src = source.data, out = new Uint8ClampedArray(iw * ih * 4);
          for (var i = 0; i < out.length; i += 4) {
            var a = src[i + 3];
            if (a === 255) { out[i] = src[i]; out[i + 1] = src[i + 1]; out[i + 2] = src[i + 2]; }
            else {
              var f = a / 255;
              out[i] = Math.round(src[i] * f + 255 * (1 - f));
              out[i + 1] = Math.round(src[i + 1] * f + 255 * (1 - f));
              out[i + 2] = Math.round(src[i + 2] * f + 255 * (1 - f));
            }
            out[i + 3] = 255;
          }
          resolve({ buf: out.buffer, w: iw, h: ih, scale: 1 });
          return;
        }
        var cv0 = document.createElement('canvas');
        cv0.width = iw; cv0.height = ih;
        cv0.getContext('2d').putImageData(source, 0, 0);
        draw(cv0, iw, ih);
        return;
      }
      if (isBitmap(source) || isCanvas(source)) {
        if (!source.width || !source.height) { reject(new Error('no-image')); return; }
        /* wave L: a 2D canvas small enough to read as it is gives its pixels
           straight away (no second canvas of the same size: a phone's memory) */
        if (isCanvas(source) && source.width * source.height <= MAX_PIXELS && typeof source.getContext === 'function') {
          var c2d = null;
          try { c2d = source.getContext('2d'); } catch (e0) { c2d = null; }
          if (c2d) {
            var idd = null;
            try { idd = c2d.getImageData(0, 0, source.width, source.height); } catch (e1) { idd = null; }
            if (idd) {
              var dd = idd.data;
              for (var j = 3; j < dd.length; j += 4) {
                var al = dd[j];
                if (al === 255) continue;
                var fa = al / 255;
                dd[j - 3] = Math.round(dd[j - 3] * fa + 255 * (1 - fa)); dd[j - 2] = Math.round(dd[j - 2] * fa + 255 * (1 - fa)); dd[j - 1] = Math.round(dd[j - 1] * fa + 255 * (1 - fa)); dd[j] = 255;
              }
              resolve({ buf: dd.buffer, w: source.width, h: source.height, scale: 1 });
              return;
            }
          }
        }
        draw(source, source.width, source.height);
        return;
      }
      if (isImageEl(source)) {
        var nw = source.naturalWidth || source.width, nh = source.naturalHeight || source.height;
        if (!nw || !nh) { reject(new Error('no-image')); return; }
        draw(source, nw, nh);
        return;
      }
      if (isBlobLike(source)) {
        var name = source.name ? String(source.name) : '';
        /* servers and pickers often say octet-stream for an image: only a
           type that is clearly something else is refused up front */
        if (source.type && /^(application\/(pdf|json|zip|x-zip)|text\/)/i.test(String(source.type)) &&
            !/\.(png|jpe?g|gif|webp|bmp)$/i.test(name)) {
          reject(new Error('not-image'));
          return;
        }
        if (typeof W.createImageBitmap === 'function') {
          W.createImageBitmap(source).then(function (bmp) {
            try { draw(bmp, bmp.width, bmp.height); } finally { try { bmp.close(); } catch (e) { /* ignore */ } }
          }, function () { viaImg(source); });
          return;
        }
        viaImg(source);
        return;
      }
      reject(new Error('no-image'));

      function viaImg(blob) {
        var url;
        try { url = W.URL.createObjectURL(blob); } catch (e) { reject(new Error('decode')); return; }
        var img = new W.Image();
        img.onload = function () {
          try { draw(img, img.naturalWidth || img.width, img.naturalHeight || img.height); }
          finally { try { W.URL.revokeObjectURL(url); } catch (e2) { /* ignore */ } }
        };
        img.onerror = function () { try { W.URL.revokeObjectURL(url); } catch (e3) { /* ignore */ } reject(new Error('decode')); };
        img.src = url;
      }

      function draw(node, sw, sh) {
        if (!sw || !sh) { reject(new Error('no-image')); return; }
        var s = 1;
        if (sw * sh > MAX_PIXELS) s = Math.sqrt(MAX_PIXELS / (sw * sh));
        var tw = Math.max(1, Math.round(sw * s)), th = Math.max(1, Math.round(sh * s));
        var cv = document.createElement('canvas');
        cv.width = tw; cv.height = th;
        var ctx = cv.getContext('2d');
        if (!ctx) { reject(new Error('decode')); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, tw, th);
        try { ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high'; } catch (e) { /* ignore */ }
        ctx.drawImage(node, 0, 0, sw, sh, 0, 0, tw, th);
        var id = ctx.getImageData(0, 0, tw, th);
        resolve({ buf: id.data.buffer, w: tw, h: th, scale: tw / sw });
      }
    });
  }

  /* ================================================================== *
   * 5. Options
   * ================================================================== */

  function hexToLabMain(hex) {
    var XS = W.XStitch;
    if (!hex || !XS || typeof XS.hexToLab !== 'function') return null;
    try {
      var l = XS.hexToLab(String(hex).replace(/^#?/, '#'));
      return l && isFinite(l[0]) ? [l[0], l[1], l[2]] : null;
    } catch (e) { return null; }
  }

  function entryHex(e) {
    var hx = e && e.hex ? String(e.hex).replace(/^#/, '') : '';
    if (/^[0-9a-fA-F]{6}$/.test(hx)) return hx.toLowerCase();
    var XS = W.XStitch;
    if (XS && typeof XS.hexFor === 'function' && e && e.code) {
      try {
        var h = XS.hexFor(e.brand || 'DMC', String(e.code));
        if (!h && /^0\d$/.test(String(e.code))) h = XS.hexFor(e.brand || 'DMC', String(e.code).replace(/^0/, ''));
        if (h) return String(h).replace(/^#/, '').toLowerCase();
      } catch (er) { /* ignore */ }
    }
    return null;
  }

  /** The key entries the reader matches against: full crosses only. */
  function isCrossEntry(e) {
    if (!isObj(e)) return false;
    var k = e.kind || e.section || 'cross';
    return k === 'cross' || k === 'full' || k === 'crosses';
  }

  /**
   * The key's printed symbols as ink maps (0..1 per pixel), for matching
   * the squares of a black-and-white chart. Accepts { w, h, data: RGBA }
   * or the xs-keyread Glyph { w, h, bits: base64, 1 bit per pixel,
   * row-major, most significant bit first }. From opts.symbols
   * ([{ entry, glyph }]) or, when absent, from key entries that carry a
   * clean glyph.
   */
  function normSymbols(list, keyIn) {
    var out = [];
    function add(entry, g) {
      if (!isObj(g) || !(g.w > 0 && g.h > 0) || !(entry >= 0)) return;
      var n = g.w * g.h, ink = new Array(n), i;
      if (g.data && g.data.length >= n * 4) {
        for (i = 0; i < n; i++) {
          var o = i * 4, a = g.data[o + 3] / 255;
          var lum = ((g.data[o] * 77 + g.data[o + 1] * 150 + g.data[o + 2] * 29) >> 8) * a + 255 * (1 - a);
          ink[i] = Math.max(0, Math.min(1, (200 - lum) / 120));
        }
      } else if (typeof g.bits === 'string' && typeof W.atob === 'function') {
        var bin;
        try { bin = W.atob(g.bits); } catch (e) { return; }
        for (i = 0; i < n; i++) ink[i] = ((bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) ? 1 : 0;
      } else return;
      out.push({ entry: entry, w: g.w, h: g.h, ink: ink });
    }
    if (Array.isArray(list)) {
      for (var j = 0; j < list.length; j++) if (isObj(list[j])) add(+list[j].entry, list[j].glyph || list[j]);
    } else if (Array.isArray(keyIn)) {
      for (var k = 0; k < keyIn.length; k++) {
        var e = keyIn[k];
        if (isObj(e) && isObj(e.glyph) && e.glyph.clean !== false) add(k, e.glyph);
      }
    }
    return out.length ? out : null;
  }

  function normOpts(raw, srcScale) {
    raw = isObj(raw) ? raw : {};
    var s = srcScale || 1;
    function scaleRect(c) {
      if (!isObj(c)) return null;
      var x = numOr(c.x, NaN), y = numOr(c.y, NaN), w = numOr(c.w, NaN), h = numOr(c.h, NaN);
      if (!(w > 0 && h > 0 && isFinite(x) && isFinite(y))) return null;
      return { x: x * s, y: y * s, w: w * s, h: h * s };
    }
    var size = null;
    if (isObj(raw.size)) {
      var sw = Math.round(numOr(raw.size.w, 0)), sh = Math.round(numOr(raw.size.h, 0));
      if (sw >= 2 && sh >= 2 && sw <= 2000 && sh <= 2000) size = { w: sw, h: sh };
    }
    var lattice = null;
    if (isObj(raw.lattice)) {
      var lx = numOr(raw.lattice.x0, NaN), ly = numOr(raw.lattice.y0, NaN);
      var lpx = numOr(raw.lattice.pitchX, NaN), lpy = numOr(raw.lattice.pitchY, NaN);
      if (isFinite(lx) && isFinite(ly) && lpx > 0 && lpy > 0) lattice = { x0: lx * s, y0: ly * s, pitchX: lpx * s, pitchY: lpy * s };
    }
    var entries = [], keyIn = Array.isArray(raw.key) ? raw.key : (isObj(raw.key) && Array.isArray(raw.key.entries) ? raw.key.entries : []);
    for (var i = 0; i < keyIn.length; i++) {
      var e = keyIn[i];
      var use = isCrossEntry(e);
      var hx = use ? entryHex(e) : null;
      var cnt = e && (e.stitchCount !== undefined ? e.stitchCount : e.stitches);
      /* null: the key prints no count for this row; 0: it prints 0 */
      cnt = (cnt === undefined || cnt === null || cnt === '') ? null : numOr(cnt, null);
      entries.push({ lab: hx ? hexToLabMain(hx) : null, count: cnt === null ? null : (cnt > 0 ? Math.round(cnt) : 0), use: use });
    }
    var fabric = 'auto', fabricLab = null;
    if (raw.fabric === 'none') fabric = 'none';
    else if (typeof raw.fabric === 'string' && /^#?[0-9a-fA-F]{6}$/.test(raw.fabric)) {
      fabric = 'colour';
      fabricLab = hexToLabMain(raw.fabric);
      if (!fabricLab) fabric = 'auto';
    }
    var mode = raw.mode === 'colour' || raw.mode === 'color' ? 'colour' : (raw.mode === 'symbol' ? 'symbol' : 'auto');
    var assign = null;
    if (isObj(raw.assign)) {
      assign = {};
      for (var k in raw.assign) {
        if (!raw.assign.hasOwnProperty(k)) continue;
        var v = raw.assign[k];
        if (v === 'fabric') assign[k] = 'fabric';
        else if (typeof v === 'number' && v >= 0) assign[k] = v;
        else if (typeof v === 'string' && /^\d+$/.test(v)) assign[k] = +v;
      }
    }
    /* no cap given: decided by the evidence (a key's colour count, or flat
       squares on a lattice); a number given is a hard cap */
    var maxColors = null;
    if (raw.maxColors !== undefined && raw.maxColors !== null && isFinite(+raw.maxColors)) {
      maxColors = Math.round(numOr(raw.maxColors, 60));
      if (maxColors < 2) maxColors = 2;
      if (maxColors > 256) maxColors = 256;
    }
    var crop = scaleRect(raw.crop);
    if (!crop && isObj(raw.region)) crop = scaleRect(isObj(raw.region.box) ? raw.region.box : raw.region);
    return {
      crop: crop, size: size, lattice: lattice, entries: entries,
      fabric: fabric, fabricLab: fabricLab, mode: mode, maxColors: maxColors, assign: assign,
      pitch: numOr(raw.pitch, 0) > 2 ? numOr(raw.pitch, 0) * s : null,
      halfLines: raw.halfLines === true ? true : (raw.halfLines === false ? false : null),
      noWorker: !!raw.noWorker, segment: raw.segment !== false, workScale: (typeof raw.workScale === 'number' && raw.workScale > 0 && raw.workScale < 1) ? raw.workScale : raw.workScale !== false, design: raw.design !== false, grow: raw.grow !== false,
      rectify: raw.rectify === 'on' || raw.rectify === true ? 'on' : (raw.rectify === 'off' || raw.rectify === false ? 'off' : 'auto'),
      flatten: raw.flatten === false ? false : (raw.flatten === true ? true : 'auto'),
      symbols: normSymbols(raw.symbols, keyIn), smallSymbols: raw.smallSymbols === true, ringFrom: numOr(raw._ringFrom, 0) > 0 ? numOr(raw._ringFrom, 0) : null
    };
  }

  /* ================================================================== *
   * 6. Assembling the Result (main thread)
   * ================================================================== */

  function codeNorm(c) { return String(c == null ? '' : c).trim().toLowerCase().replace(/^0+(?=\d)/, ''); }
  function hex2(n) { var s = n.toString(16); return s.length < 2 ? '0' + s : s; }
  function rgbHex(rgb) { return hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2]); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function unscaleRect(r, s) {
    if (!r) return null;
    return { x: r.x / s, y: r.y / s, w: r.w / s, h: r.h / s };
  }
  function unscaleRegions(list, s) {
    if (!Array.isArray(list)) return [];
    return list.map(function (r) {
      return { id: r.id, kind: r.kind, label: r.label, box: unscaleRect(r.box, s), score: r.score,
        pitch: r.pitch ? { x: r.pitch.x / s, y: r.pitch.y / s } : null, chosen: !!r.chosen };
    });
  }
  function chosenId(list) {
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) if (list[i].chosen) return list[i].id;
    return null;
  }
  function unscaleLat(l, s) {
    if (!l) return null;
    return { x0: l.x0 / s, y0: l.y0 / s, pitchX: l.pitchX / s, pitchY: l.pitchY / s };
  }

  /** §3 Check, from per-entry read counts. */
  function buildCheck(keyIn, readByEntry, unmatchedClasses, readTotal) {
    var rows = [], hasCounts = false, expectedTotal = 0, unmatchedEntries = [];
    var exact = true, close = true, agreeSum = 0, i;
    var okN = 0, rowsWith = 0, worst = null;
    for (i = 0; i < keyIn.length; i++) {
      var e = keyIn[i];
      if (!isCrossEntry(e)) continue;
      var exp = numOr(e.stitchCount !== undefined ? e.stitchCount : e.stitches, NaN);
      exp = exp > 0 ? Math.round(exp) : null;
      var read = readByEntry[i] || 0;
      var row = {
        entry: i, code: String(e.code || ''), brand: e.brand || 'DMC', name: e.name || '',
        hex: entryHex(e), read: read, expected: exp, delta: null, pct: null, ok: null
      };
      if (exp !== null) {
        hasCounts = true;
        rowsWith++;
        expectedTotal += exp;
        row.delta = read - exp;
        row.pct = Math.round((read - exp) / exp * 1000) / 10;
        var tol = Math.max(2, exp * 0.01);
        row.ok = Math.abs(read - exp) <= tol;
        if (read !== exp) exact = false;
        if (!row.ok) close = false;
        if (row.ok) okN++;
        agreeSum += Math.min(read, exp);
        if (!row.ok && (!worst || Math.abs(row.delta) > Math.abs(worst.delta))) worst = row;
      }
      if (!read) unmatchedEntries.push(i);
      rows.push(row);
    }
    var verdict = !hasCounts ? 'unchecked' : (exact && !unmatchedClasses ? 'exact' : (close ? 'close' : 'off'));
    var summary;
    var label = function (r) { return (r.brand ? r.brand + ' ' : '') + r.code; };
    if (!hasCounts) {
      summary = 'Read ' + fmt(readTotal) + ' stitches. ' + (keyIn.length ? 'The key gives no stitch counts to check them against.' : 'There is no colour key to check them against; the colours are named by the nearest DMC thread.');
    } else if (verdict === 'exact') {
      summary = 'All ' + rowsWith + ' colours match the key exactly (' + fmt(expectedTotal) + ' stitches).';
    } else if (verdict === 'close') {
      summary = 'All ' + rowsWith + ' colours are within 1% of the key (' + fmt(readTotal) + ' of ' + fmt(expectedTotal) + ' stitches).';
    } else {
      summary = okN + ' of ' + rowsWith + ' colours match' + (worst ? '; ' + label(worst) + ' reads ' + fmt(worst.read) + ' of ' + fmt(worst.expected) + '.' : '.');
    }
    if (unmatchedClasses) {
      summary += ' ' + unmatchedClasses + (unmatchedClasses === 1 ? ' colour in the picture is' : ' colours in the picture are') + ' not in the key yet.';
    }
    return {
      hasCounts: hasCounts, rows: rows, unmatchedEntries: unmatchedEntries, unmatchedClasses: unmatchedClasses,
      readTotal: readTotal, expectedTotal: hasCounts ? expectedTotal : null, exact: hasCounts && exact && !unmatchedClasses,
      agree: hasCounts && expectedTotal ? Math.round(agreeSum / expectedTotal * 1000) / 1000 : 0,
      verdict: verdict, summary: summary
    };
  }

  function glyphOf(px, cellIdx, gw, lat, size) {
    if (cellIdx < 0 || !px) return null;
    var cx = cellIdx % gw, cy = (cellIdx / gw) | 0;
    var x0 = lat.x0 + cx * lat.pitchX, y0 = lat.y0 + cy * lat.pitchY;
    var G = Math.max(4, Math.min(32, Math.round(Math.max(lat.pitchX, lat.pitchY))));
    var out = new Uint8ClampedArray(G * G * 4);
    var data = new Uint8ClampedArray(px.buf);
    for (var y = 0; y < G; y++) {
      for (var x = 0; x < G; x++) {
        var sx = Math.floor(x0 + (x + 0.5) / G * lat.pitchX), sy = Math.floor(y0 + (y + 0.5) / G * lat.pitchY);
        if (sx < 0) sx = 0; if (sy < 0) sy = 0; if (sx >= px.w) sx = px.w - 1; if (sy >= px.h) sy = px.h - 1;
        var o = (sy * px.w + sx) * 4, q = (y * G + x) * 4;
        out[q] = data[o]; out[q + 1] = data[o + 1]; out[q + 2] = data[o + 2]; out[q + 3] = 255;
      }
    }
    return { w: G, h: G, data: out };
  }

  function buildPreview(cells, w, h, palette) {
    var s = Math.max(1, Math.min(4, Math.floor(1200 / Math.max(w, h))));
    var pw = w * s, ph = h * s;
    var arr = new Uint8ClampedArray(pw * ph * 4);
    var rgb = [], i;
    for (i = 0; i < palette.length; i++) {
      var hx = palette[i].hex || '808080';
      rgb.push([parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)]);
    }
    for (var y = 0; y < ph; y++) {
      for (var x = 0; x < pw; x++) {
        var v = cells[((y / s) | 0) * w + ((x / s) | 0)];
        var c = (v >= 0 && rgb[v]) ? rgb[v] : [255, 255, 255];
        var o = (y * pw + x) * 4;
        arr[o] = c[0]; arr[o + 1] = c[1]; arr[o + 2] = c[2]; arr[o + 3] = 255;
      }
    }
    return { w: pw, h: ph, data: arr, scale: s };
  }

  function assemble(core, rawOpts, px, t) {
    var XS = W.XStitch;
    var s = px.scale || 1;
    var keyIn = Array.isArray(rawOpts.key) ? rawOpts.key : (isObj(rawOpts.key) && Array.isArray(rawOpts.key.entries) ? rawOpts.key.entries : []);
    var gw = core.size.w, gh = core.size.h, n = gw * gh, i;
    var warnings = (core.warnings || []).slice();
    var strands = 2;
    if (isObj(rawOpts.key) && rawOpts.key.strandsDefault) strands = rawOpts.key.strandsDefault;

    /* palette: every key entry first (index = entry index), then one per
       unmatched class (nearest DMC) */
    var palette = [], palOfClass = [], c;
    for (i = 0; i < keyIn.length; i++) {
      var e = keyIn[i] || {};
      palette.push({
        i: i, symbol: e.symbol || '', brand: e.brand || 'DMC', code: String(e.code || ''), name: e.name || '',
        hex: entryHex(e), strands: e.strands || strands, kind: isCrossEntry(e) ? 'cross' : (e.kind || 'cross'),
        stitchCount: 0, skeins: e.skeins || 0
      });
    }
    var classes = [];
    var takenCodes = {};
    for (i = 0; i < keyIn.length; i++) if (keyIn[i] && keyIn[i].code) takenCodes[codeNorm(keyIn[i].code)] = true;
    var unmatched = 0;
    for (c = 0; c < core.classes.length; c++) {
      var k = core.classes[c];
      var hex = k.rgb ? rgbHex(k.rgb) : null;
      var cl = {
        id: k.id, count: k.count, hex: hex, entry: k.entry, fabric: !!k.fabric, how: k.how || null,
        deltaE: k.deltaE === undefined ? null : k.deltaE, glyph: null
      };
      var pi = -1;
      if (cl.fabric) pi = -1;
      else if (cl.entry !== null && cl.entry !== undefined) pi = cl.entry;
      else {
        /* nothing in the key for it: name it by the nearest DMC that no key
           row and no other class has taken (two colours in the picture stay
           two flosses), never silently */
        var near = null;
        if (k.lab && XS && typeof XS.nearestFloss === 'function') {
          var list = [];
          try { list = XS.nearestFloss({ lab: k.lab }, { limit: 12 }) || []; } catch (er) { list = []; }
          for (var li = 0; li < list.length && !near; li++) if (!takenCodes[codeNorm(list[li].code)]) near = list[li];
          if (!near && list.length) near = list[0];
        }
        if (near) takenCodes[codeNorm(near.code)] = true;
        pi = palette.length;
        palette.push({
          i: pi, symbol: '', brand: 'DMC', code: near ? near.code : '', name: near ? near.name : 'Unknown colour',
          hex: near ? near.hex : (hex || '808080'), strands: strands, kind: 'cross', stitchCount: 0, skeins: 0
        });
        if (!keyIn.length) {
          cl.how = 'nearest-dmc';
          cl.deltaE = near ? Math.round(near.de * 10) / 10 : null;
        } else {
          unmatched++;
        }
        if (core.mode === 'symbol' && !near) palette[pi].name = 'Symbol ' + (c + 1);
      }
      palOfClass.push(pi);
      cl.palette = pi;
      if (core.mode === 'symbol' || cl.entry === null || cl.entry === undefined) {
        cl.glyph = glyphOf(px, k.rep, gw, core.lattice, core.size);
      }
      classes.push(cl);
    }
    var cells = new Int16Array(n);
    var counts = [];
    for (i = 0; i < palette.length; i++) counts.push(0);
    for (i = 0; i < n; i++) {
      var cc = core.classOf[i];
      var p = cc >= 0 ? palOfClass[cc] : -1;
      cells[i] = p;
      if (p >= 0) counts[p]++;
    }
    for (i = 0; i < palette.length; i++) palette[i].stitchCount = counts[i];
    /* drop key-less placeholder rows nobody uses? No: the key's rows stay so
       indices line up; unused extra rows cannot exist (made on demand). */
    if (XS && typeof XS.assignSymbols === 'function') {
      var needSym = false;
      for (i = 0; i < palette.length; i++) if (!palette[i].symbol) needSym = true;
      if (needSym) {
        var keep = [];
        for (i = 0; i < palette.length; i++) keep.push(palette[i].symbol);
        XS.assignSymbols(palette);
        for (i = 0; i < palette.length; i++) if (keep[i]) palette[i].symbol = keep[i];
      }
    }
    var readTotal = 0;
    for (i = 0; i < n; i++) if (cells[i] >= 0) readTotal++;
    var readByEntry = {};
    for (i = 0; i < keyIn.length; i++) readByEntry[i] = counts[i] || 0;
    var check = buildCheck(keyIn, readByEntry, unmatched, readTotal);

    var data = null;
    if (XS && typeof XS.normalize === 'function') {
      try {
        data = XS.normalize({
          v: 1,
          design: { w: gw, h: gh, title: (isObj(rawOpts.key) && rawOpts.key.title) || '', designer: '', copyright: '' },
          fabric: (isObj(rawOpts.key) && isObj(rawOpts.key.fabric)) ? rawOpts.key.fabric : {},
          strandsDefault: strands,
          palette: palette,
          chart: { w: gw, h: gh, cells: XS.packCells(cells, gw, gh), part: [], back: [], knots: [] },
          source: { kind: 'picture', importedAt: Date.now(), warnings: warnings.slice(),
            check: { verdict: check.verdict, summary: check.summary, readTotal: check.readTotal, expectedTotal: check.expectedTotal } }
        }, null);
      } catch (e2) {
        warnings.push('the chart could not be packed (' + ((e2 && e2.message) || 'error') + ')');
        data = null;
      }
    }

    /* one Check for both producers: the key module's own checkCounts when it
       is there (it matches palette rows to key rows by code, and every extra
       palette row here has a code no key row uses), this file's otherwise */
    if (data && keyIn.length && XS && typeof XS.checkCounts === 'function') {
      try {
        var kc = XS.checkCounts(data, keyIn);
        if (kc && Array.isArray(kc.rows) && typeof kc.verdict === 'string') {
          check = kc;
          if (data.source) data.source.check = { verdict: kc.verdict, summary: kc.summary, readTotal: kc.readTotal, expectedTotal: kc.expectedTotal };
        }
      } catch (e3) { /* keep the local check */ }
    }

    if (core.lowCells > n * 0.05) warnings.push(fmt(core.lowCells) + ' squares are unsure');
    if (unmatched) warnings.push(unmatched + (unmatched === 1 ? ' colour is' : ' colours are') + ' not matched to the key');
    if (core.confidence < 0.5) warnings.push('the grid of squares is not clear in this picture');

    var preview = buildPreview(cells, gw, gh, data ? data.palette : palette);
    var times = core.times || {};
    var r1 = function (v) { return Math.round((v || 0) * 10) / 10; };
    return {
      ok: true, reason: null, message: null,
      crop: unscaleRect(core.crop, s), lattice: unscaleLat(core.lattice, s),
      size: { w: gw, h: gh }, sizeSource: core.sizeSource, confidence: core.confidence,
      alternatives: core.alternatives || [], style: core.style || 'unknown',
      ms: 0,
      regions: unscaleRegions(core.regions, s), region: chosenId(core.regions),
      sizeEvidence: core.sizeEvidence || [], sizeVerdict: core.sizeVerdict || null, rectified: null, boldPhase: core.boldPhase || null,
      designArea: core.designArea || null, overlapBands: core.overlapBands || null,
      data: data, cells: cells, classes: classes, check: check,
      cellConf: core.cellConf, lowCells: core.lowCells, preview: preview,
      stats: {
        ms: 0, worker: !!t.worker, colors: classes.length, mode: core.mode,
        phases: { decode: r1(t.decode), locate: r1(times.locate), lattice: r1(times.lattice), sample: r1(times.sample),
          cluster: r1(times.cluster), match: r1(times.match), assemble: 0 },
        candidates: core.candidates || 1, noise: core.noise === undefined ? null : Math.round(core.noise * 100) / 100, warnings: warnings, scale: s,
        debug: { design: core.designDbg || null, grew: core.grew || null }
      }
    };
  }

  /* ================================================================== *
   * 7. read() / detect()
   * ================================================================== */

  var seq = 0, jobs = {}, mainCore = null;

  function getMainCore() {
    if (!mainCore) mainCore = XSReadCore();
    return mainCore;
  }
  function nowMs() {
    return (typeof performance !== 'undefined' && performance && performance.now) ? performance.now() : Date.now();
  }

  var MSG = {
    'no-image': 'There is no picture to read.',
    'not-image': 'That file is not a picture. Choose a PNG, JPEG or WebP image of the chart.',
    'decode': 'That picture could not be opened. Try saving it as a PNG or JPEG and pick it again.',
    'cancelled': 'Stopped.'
  };

  function run(kind, source, opts, onProgress) {
    var raw = isObj(opts) ? opts : {};
    var token = raw.token ? String(raw.token) : ('xsr' + (++seq));
    var settle = null;
    var promise = new Promise(function (resolve) { settle = resolve; });
    promise.token = token;

    var job = {
      id: token, token: token, kind: kind, cancelled: false, settled: false,
      px: null, core: null, timer: null, t0: nowMs(), t: { decode: 0, worker: false },
      emit: function (phase, pct) {
        if (typeof onProgress !== 'function' || job.settled) return;
        try { onProgress({ phase: phase, pct: Math.max(0, Math.min(100, Math.round(pct))) }); } catch (e) { /* ignore */ }
      },
      emitCore: function (phase, pct) { job.emit(phase, 8 + pct * 0.88); },
      done: function (res) {
        if (job.settled) return;
        job.settled = true;
        delete jobs[token];
        res.token = token;
        try { Object.defineProperty(res, "_from", { value: { source: source, opts: raw, kind: kind }, enumerable: false }); } catch (eF) { /* frozen */ }
        settle(res);
      },
      resolveCancelled: function () {
        if (job.slow) job.done({ ok: false, reason: 'too-slow', message: 'Reading this picture took longer than ' + Math.max(1, Math.ceil(numOr(raw.budgetMs, kind === 'detect' ? 30000 : 60000) / 1000)) + ' seconds and was stopped. Crop to just the chart (or one page of it), or type its size, and try again.' });
        else job.done({ ok: false, reason: 'cancelled', message: MSG.cancelled });
      },
      fail: function (reason, message) {
        job.done({ ok: false, reason: reason, message: message || MSG[reason] || 'That picture could not be read.' });
      },
      failWorker: function (msg) {
        if (job.cancelled) { job.resolveCancelled(); return; }
        if (!job.px || !job.px.buf) { job.fail('no-image', 'That picture could not be read (' + msg + ').'); return; }
        job.workerNote = 'read on the main thread (' + msg + ')';
        job.t.worker = false;
        runOnMain(job);
      },
      finish: function (res) {
        if (job.cancelled) { job.resolveCancelled(); return; }
        try {
          var out = finishResult(job, res, raw);
          job.emit('match', 100);
          job.done(out);
        } catch (e) {
          job.fail('no-image', 'That picture could not be read (' + ((e && e.message) || 'error') + ').');
        }
      }
    };
    jobs[token] = job;
    /* wave L: the caller's AbortSignal stops the work for real (the worker
       is terminated), and every read has its own time budget */
    var sig = raw.signal;
    if (sig && typeof sig === 'object') {
      if (sig.aborted) { job.cancelled = true; job.resolveCancelled(); return promise; }
      if (typeof sig.addEventListener === 'function') sig.addEventListener('abort', function () { cancel(token); });
    }
    var budget = numOr(raw.budgetMs, kind === 'detect' ? 30000 : 60000);
    if (budget > 0) {
      var bt = W.setTimeout(function () {
        if (job.settled) return;
        job.slow = true;
        cancel(token);
      }, budget);
      promise.then(function () { W.clearTimeout(bt); });
    }

    if (!W.XStitch) { job.fail('no-image', 'The cross-stitch module is not loaded.'); return promise; }
    job.emit('decode', 1);
    pixelsFor(source, raw._reuse, raw._noCache).then(function (px) {
      if (job.cancelled) { job.resolveCancelled(); return; }
      job.px = px;
      job.t.decode = nowMs() - job.t0;
      var o = normOpts(raw, px.scale);
      o.kind = kind;
      job.core = o;
      job.emit('decode', 8);
      if (!o.noWorker && workerSupported() && getWorker()) {
        job.t.worker = true;
        queue.push(job);
        pump();
      } else {
        job.t.worker = false;
        runOnMain(job);
      }
    }, function (err) {
      if (job.cancelled) { job.resolveCancelled(); return; }
      var why = err && err.message;
      job.fail(why === 'not-image' ? 'no-image' : 'no-image', MSG[why] || MSG['no-image']);
    })['catch'](function (e) {
      job.fail('no-image', 'That picture could not be read (' + ((e && e.message) || 'error') + ').');
    });
    return promise;
  }

  /* wave L: the last picture decoded is kept (one only), so a correction
     re-read (reread) does not decode the same picture again */
  var lastPx = null;
  function pixelsFor(source, reuse, noCache) {
    if (reuse && lastPx && lastPx.src === source) return Promise.resolve(lastPx.px);
    return toPixels(source).then(function (px) {
      if (source && typeof source === 'object' && !noCache) lastPx = { src: source, px: px };
      return px;
    });
  }

  /* a result read at the core's own working scale, back into the decoded picture's pixels */
  function fromWorkScale(res) {
    var k = res && res.workScale;
    if (!k || k === 1) return;
    if (res.crop) res.crop = unscaleRect(res.crop, k);
    if (res.lattice) res.lattice = unscaleLat(res.lattice, k);
    if (res.regions) res.regions = unscaleRegions(res.regions, k).map(function (r, i) { r.tiles = res.regions[i].tiles; return r; });
  }

  function finishResult(job, res, raw) {
    fromWorkScale(res);
    var s = job.px.scale || 1;
    var ms = Math.round((nowMs() - job.t0) * 10) / 10;
    if (!res || !res.ok) {
      var f = { ok: false, reason: (res && res.reason) || 'no-grid', message: (res && res.message) || 'That picture could not be read.' };
      if (res && res.crop) f.crop = unscaleRect(res.crop, s);
      if (res && res.lattice) f.lattice = unscaleLat(res.lattice, s);
      if (res && res.size) f.size = res.size;
      if (res && res.regions) f.regions = unscaleRegions(res.regions, s);
      f.ms = ms;
      return f;
    }
    if (job.kind === 'detect') {
      return {
        ok: true, reason: null, message: null,
        crop: unscaleRect(res.crop, s), lattice: unscaleLat(res.lattice, s),
        size: res.size, sizeSource: res.sizeSource, confidence: res.confidence,
        alternatives: res.alternatives || [], style: res.style, ms: ms,
        regions: unscaleRegions(res.regions, s), region: chosenId(res.regions),
        sizeEvidence: res.sizeEvidence || [], sizeVerdict: res.sizeVerdict || null, rectified: job.rectified || null,
        sizeCheck: sizeCheckOf(raw, res, { size: res.size }),
        stats: { worker: !!job.t.worker, warnings: (res.warnings || []).slice(), debug: res.debug || null, workScale: res.workScale || 1 }
      };
    }
    var tA = nowMs();
    var out = assemble(res, raw, job.px, job.t);
    out.stats.phases.assemble = Math.round((nowMs() - tA) * 10) / 10;
    if (job.workerNote) out.stats.warnings.push(job.workerNote);
    out.stats.workScale = res.workScale || 1;
    out.sizeCheck = sizeCheckOf(raw, res, out);
    out.ms = out.stats.ms = Math.round((nowMs() - job.t0) * 10) / 10;
    return out;
  }

  /* wave L: a size the stitcher typed, against what the squares in the picture say */
  function sizeCheckOf(raw, res, out) {
    if (!isObj(raw.size) || !res.declCheck || !out.size) return null;
    var m = res.declCheck.measured, t = { w: out.size.w, h: out.size.h };
    var agrees = Math.abs(m.w - t.w) <= 1 && Math.abs(m.h - t.h) <= 1;
    return {
      typed: t, measured: { w: m.w, h: m.h }, agrees: agrees,
      detail: agrees ? 'The squares in the picture fit ' + m.w + ' x ' + m.h + ': the size typed agrees.'
        : 'The squares in the picture fit about ' + m.w + ' x ' + m.h + ' in this box, not the ' + t.w + ' x ' + t.h + ' typed. Check the size, or drag the box to the edges of the chart.'
    };
  }

  function runOnMain(job) {
    var core = getMainCore(), runner;
    try {
      runner = core.createJob({ buf: job.px.buf.slice(0), w: job.px.w, h: job.px.h, opts: job.core });
    } catch (e) {
      job.fail('no-image', 'That picture could not be read (' + ((e && e.message) || 'error') + ').');
      return;
    }
    function tick() {
      job.timer = null;
      if (job.cancelled) { job.resolveCancelled(); return; }
      var r;
      try { r = runner.step(); } catch (e) {
        job.fail('no-image', 'That picture could not be read (' + ((e && e.message) || 'error') + ').');
        return;
      }
      job.emitCore(r.phase, r.pct);
      if (r.done) { job.finish(r.result); return; }
      job.timer = W.setTimeout(tick, 0);
    }
    job.timer = W.setTimeout(tick, 0);
  }

  /**
   * cancel(token) -> boolean. No token cancels everything in flight. A
   * running worker job is terminated (the worker is rebuilt next time).
   */
  function cancel(token) {
    var ids = [];
    if (token === undefined || token === null || token === '') {
      for (var k in jobs) if (jobs.hasOwnProperty(k)) ids.push(k);
    } else {
      var t = (typeof token === 'object' && token && token.token) ? String(token.token) : String(token);
      if (jobs[t]) ids.push(t);
    }
    if (!ids.length) return false;
    for (var i = 0; i < ids.length; i++) {
      var job = jobs[ids[i]];
      if (!job || job.settled) continue;
      job.cancelled = true;
      if (job.timer) { W.clearTimeout(job.timer); job.timer = null; }
      if (running === job) { killWorker(); running = null; }
      for (var q = queue.length - 1; q >= 0; q--) if (queue[q] === job) queue.splice(q, 1);
      job.resolveCancelled();
    }
    pump();
    return true;
  }

  function read(source, opts, onProgress) {
    try { return run('read', source, opts, onProgress); }
    catch (e) { return Promise.resolve({ ok: false, reason: 'no-image', message: 'That picture could not be read.' }); }
  }
  /**
   * reread(prev, change, onProgress) -> Promise<Result>   (wave L)
   * The stitcher's correction: the same picture read again with the box they
   * dragged (change.crop, source px) and / or the size they typed
   * (change.size {w,h}); change.key / change.fabric / change.mode replace
   * the earlier ones, anything else is kept from the read being corrected.
   * The decoded picture and the working scale are reused, so only the box
   * is read. Same Result as read(), with sizeCheck when a size was typed.
   */
  function reread(prev, change, onProgress) {
    var from = prev && prev._from;
    if (!from || !from.source) return Promise.resolve({ ok: false, reason: 'no-image', message: 'There is no earlier read of this picture to correct. Read it again from the start.' });
    change = isObj(change) ? change : {};
    var o = {}, k;
    for (k in from.opts) if (from.opts.hasOwnProperty(k) && k !== 'token' && k !== 'region' && k !== 'signal' && k !== '_reuse') o[k] = from.opts[k];
    for (k in change) if (change.hasOwnProperty(k)) o[k] = change[k];
    if (change.crop === null) delete o.crop;
    else if (!o.crop && prev.crop && change.size) o.crop = prev.crop;       /* a typed size alone: the box read before */
    if (change.size === null) delete o.size;
    if (prev.stats && prev.stats.workScale && prev.stats.workScale !== 1 && o.workScale !== false) o.workScale = prev.stats.workScale;
    o._reuse = true;
    return run(from.kind === 'detect' ? 'detect' : 'read', from.source, o, onProgress);
  }

  function detect(source, opts) {
    try { return run('detect', source, opts, null); }
    catch (e) { return Promise.resolve({ ok: false, reason: 'no-image', message: 'That picture could not be read.' }); }
  }

  /* ================================================================== *
   * 8. Charts split across pages as pictures (wave K, #11)
   * ================================================================== */

  /**
   * placeTiles(tiles, opts) -> { cols, rows, at: [{x, y}], seams, score } | null
   * tiles: [{ w, h, g: Int32Array (global class per cell, -1 fabric) , bx, by }]
   * (bx, by: the tile's bold-line phase, or null). Pages run in reading
   * order. For each candidate number of columns, every seam's overlap is
   * found by matching the repeated columns / rows (allowing a row or two of
   * slip), bold-line phase breaking ties; the layout whose seams agree best
   * (and whose size matches the declared one) wins.
   */
  var HOWRANK = { order: 0, bold10: 1, size: 1, overlap: 2, printed: 3 };
  /* the agreement of two pages over an overlap of k squares (best of +-2 squares of slip) */
  /* occ: compare only stitched-or-empty (under a printed grey band the inks print darker and cannot be compared by colour) */
  function agreeAt(A, B, axis, k, occ) {
    var best = { ag: -1, info: 0, s: 0 };
    for (var s = -2; s <= 2; s++) {
      var same = 0, info = 0, x, y;
      if (axis === 'x') {
        for (y = 0; y < A.h; y++) { var yb = y + s; if (yb < 0 || yb >= B.h) continue;
          for (x = 0; x < k; x++) { var va = A.g[y * A.w + A.w - k + x], vb = B.g[yb * B.w + x]; if (va < 0 && vb < 0) continue; info++; if (occ ? (va >= 0) === (vb >= 0) : va === vb) same++; } }
      } else {
        for (y = 0; y < k; y++) for (x = 0; x < A.w; x++) { var xb = x + s; if (xb < 0 || xb >= B.w) continue;
          var va2 = A.g[(A.h - k + y) * A.w + x], vb2 = B.g[y * B.w + xb]; if (va2 < 0 && vb2 < 0) continue; info++; if (occ ? (va2 >= 0) === (vb2 >= 0) : va2 === vb2) same++; }
      }
      var ag = info ? same / info : 0;
      if (info >= 6 && (ag > best.ag || (ag === best.ag && Math.abs(s) < Math.abs(best.s)))) best = { ag: ag, info: info, s: s };
    }
    return best;
  }

  function placeTiles(tiles, opts) {
    var n = tiles.length, best = null;
    function seam(a, b, axis) {
      /* b to the right of a (axis x) or below a (axis y) */
      var A = tiles[a], B = tiles[b], res = { overlap: 0, slip: 0, cells: 0, agree: null, how: 'order' };
      var maxK = Math.floor(Math.min(axis === 'x' ? Math.min(A.w, B.w) : Math.min(A.h, B.h)) / 2);
      var bestK = null;
      /* wave L: an overlap band the pattern printed (shaded squares at the
         joining edge) is the overlap; the repeated squares only check it */
      var band = axis === 'x' ? ((B.bands && B.bands.l) || (A.bands && A.bands.r) || 0) : ((B.bands && B.bands.t) || (A.bands && A.bands.b) || 0);
      if (band) {
        var chk = agreeAt(A, B, axis, band, true);
        res.occ = true;
        res.overlap = band; res.how = 'printed'; res.cells = chk.info; res.agree = chk.info ? Math.round(chk.ag * 1000) / 1000 : null; res.slip = chk.s;
        return res;
      }
      for (var k = 1; k <= maxK; k++) {
        for (var s = -2; s <= 2; s++) {
          var same = 0, info = 0;
          if (axis === 'x') {
            for (var y = 0; y < A.h; y++) {
              var yb = y + s;
              if (yb < 0 || yb >= B.h) continue;
              for (var x = 0; x < k; x++) {
                var va = A.g[y * A.w + A.w - k + x], vb = B.g[yb * B.w + x];
                if (va < 0 && vb < 0) continue;
                info++; if (va === vb) same++;
              }
            }
          } else {
            for (var y2 = 0; y2 < k; y2++) {
              for (var x2 = 0; x2 < A.w; x2++) {
                var xb = x2 + s;
                if (xb < 0 || xb >= B.w) continue;
                var va2 = A.g[(A.h - k + y2) * A.w + x2], vb2 = B.g[y2 * B.w + xb];
                if (va2 < 0 && vb2 < 0) continue;
                info++; if (va2 === vb2) same++;
              }
            }
          }
          if (info < 6) continue;
          var ag = same / info;
          /* bold-line phase: the join must keep the every-10 lines on 10s */
          var pa = axis === 'x' ? A.bx : A.by, pb = axis === 'x' ? B.bx : B.by, len = axis === 'x' ? A.w : A.h;
          var phaseOk = pa === null || pb === null || pa === undefined || pb === undefined || ((len - pa + pb - k) % 10 + 10) % 10 === 0;
          var sc = ag + (phaseOk ? 0.01 : -0.05) + Math.min(0.01, info / 1e5);
          if (!bestK || sc > bestK.sc) bestK = { k: k, s: s, ag: ag, info: info, sc: sc, phaseOk: phaseOk };
        }
      }
      if (bestK && bestK.ag >= 0.97) {
        res.overlap = bestK.k; res.slip = bestK.s; res.cells = bestK.info; res.agree = bestK.ag; res.how = 'overlap';
      } else {
        var pa2 = axis === 'x' ? A.bx : A.by, pb2 = axis === 'x' ? B.bx : B.by, len2 = axis === 'x' ? A.w : A.h;
        if (pa2 !== null && pb2 !== null && pa2 !== undefined && pb2 !== undefined) {
          var kk = ((len2 - pa2 + pb2) % 10 + 10) % 10;
          res.overlap = kk; res.how = 'bold10';
        }
        if (bestK) res.best = { overlap: bestK.k, agree: bestK.ag };
      }
      return res;
    }
    var colsList = [];
    if (opts.layout && opts.layout.cols > 0) colsList = [Math.min(n, opts.layout.cols)];
    else for (var c = 1; c <= n; c++) colsList.push(c);
    for (var ci = 0; ci < colsList.length; ci++) {
      var C = colsList[ci], R = Math.ceil(n / C), seams = [], score = 0, at = [], i;
      for (i = 0; i < n; i++) at.push({ x: 0, y: 0 });
      var rowW = [], ok = true, r, cc;
      /* every seam first; then one overlap per column boundary and per row
         boundary, taken from the seam with the most evidence (an empty
         overlap on one row says nothing; the next row may show it) */
      var ovX = [0], ovY = [0], bestX = [null], bestY = [null];
      for (r = 0; r < R; r++) {
        for (cc = 0; cc < C; cc++) {
          i = r * C + cc;
          if (i >= n) break;
          if (cc > 0) {
            var sm = seam(i - 1, i, 'x');
            seams.push({ a: i - 1, b: i, axis: 'x', overlap: sm.overlap, slip: sm.slip, cells: sm.cells, agree: sm.agree, how: sm.how, col: cc });
            if (!bestX[cc] || HOWRANK[sm.how] > HOWRANK[bestX[cc].how] || (sm.how === bestX[cc].how && sm.cells > bestX[cc].cells)) bestX[cc] = sm;
          }
          if (r > 0) {
            var sv = seam(i - C, i, 'y');
            seams.push({ a: i - C, b: i, axis: 'y', overlap: sv.overlap, slip: sv.slip, cells: sv.cells, agree: sv.agree, how: sv.how, row: r });
            if (!bestY[r] || HOWRANK[sv.how] > HOWRANK[bestY[r].how] || (sv.how === bestY[r].how && sv.cells > bestY[r].cells)) bestY[r] = sv;
          }
        }
      }
      for (cc = 1; cc < C; cc++) ovX[cc] = bestX[cc] ? bestX[cc].overlap : 0;
      for (r = 1; r < R; r++) ovY[r] = bestY[r] ? bestY[r].overlap : 0;
      /* wave L: a declared size settles the one boundary on an axis that has
         no evidence of its own (the agreement over it is still measured) */
      if (opts.size) {
        var fit = function (ov, bestA, nB, tileLen, want, axis) {
          var weak = [], tot = 0, b9;
          for (b9 = 1; b9 < nB; b9++) if (!bestA[b9] || HOWRANK[bestA[b9].how] <= 1) weak.push(b9);
          tot = tileLen(0); for (b9 = 1; b9 < nB; b9++) tot += tileLen(b9) - ov[b9];
          if (weak.length !== 1 || tot === want) return;
          var k9 = ov[weak[0]] + (tot - want);
          if (k9 < 0 || k9 > 20) return;
          ov[weak[0]] = k9;
          bestA[weak[0]] = { overlap: k9, how: 'size', cells: 0, agree: null };
        };
        fit(ovX, bestX, C, function (b9) { return tiles[b9].w; }, opts.size.w, 'x');
        fit(ovY, bestY, R, function (b9) { return tiles[b9 * C].h; }, opts.size.h, 'y');
      }
      /* seams with no evidence of their own take the boundary's overlap */
      for (var sq = 0; sq < seams.length; sq++) {
        var S = seams[sq], bo = S.axis === 'x' ? bestX[S.col] : bestY[S.row];
        if (S.how !== 'overlap' && S.how !== 'printed' && bo && bo.how !== 'order' && bo !== S) {
          S.overlap = bo.overlap; S.how = 'from-' + bo.how;
          var ck = agreeAt(tiles[S.a], tiles[S.b], S.axis, S.overlap, bo.how === 'printed');
          if (S.overlap > 0 && ck.info) { S.cells = ck.info; S.agree = ck.ag; S.slip = ck.s; }
        }
        if (S.how === 'overlap') score += S.cells;
        else if (S.how === 'printed') score += 1000 + S.cells;
        else if (S.agree !== null && S.agree < 0.8) score -= 1;
      }
      var colX = [0], rowYs = [0];
      for (cc = 1; cc < C; cc++) colX[cc] = colX[cc - 1] + tiles[cc - 1].w - ovX[cc];
      for (r = 1; r < R; r++) rowYs[r] = rowYs[r - 1] + tiles[(r - 1) * C].h - ovY[r];
      for (r = 0; r < R; r++) {
        for (cc = 0; cc < C && r * C + cc < n; cc++) { at[r * C + cc].x = colX[cc]; at[r * C + cc].y = rowYs[r]; }
        var last = Math.min(n, (r + 1) * C) - 1;
        rowW.push(at[last].x + tiles[last].w);
      }
      var W2 = 0, H2 = 0;
      for (i = 0; i < n; i++) { W2 = Math.max(W2, at[i].x + tiles[i].w); H2 = Math.max(H2, at[i].y + tiles[i].h); }
      for (r = 0; r < rowW.length; r++) if (Math.abs(rowW[r] - W2) > 2 && r < rowW.length - 1) ok = false;
      if (opts.size) score += (W2 === opts.size.w ? 1e6 : 0) + (H2 === opts.size.h ? 1e6 : 0);
      if (!ok) score -= 1e5;
      /* with no evidence at all, prefer the squarest page grid */
      score -= Math.abs(C - Math.sqrt(n)) * 1e-3;
      if (!best || score > best.score) best = { cols: C, rows: R, at: at, seams: seams, score: score, w: W2, h: H2 };
    }
    return best;
  }

  function readTiles(sources, opts, onProgress) {
    var raw = isObj(opts) ? opts : {};
    var t0 = nowMs(), token = raw.token ? String(raw.token) : ('xst' + (++seq)), cancelled = false;
    var list = Array.isArray(sources) ? sources : [];
    var out = new Promise(function (resolve) {
      var settled = false, res0 = resolve, bt = null;
      resolve = function (v) { if (settled) return; settled = true; if (bt) W.clearTimeout(bt); res0(v); };
      if (!list.length) { resolve({ ok: false, reason: 'no-image', message: 'There are no pictures to read.' }); return; }
      /* wave L: one page is never a join */
      if (list.length < 2) { resolve({ ok: false, reason: 'one-page', message: 'There is only one page, so there is nothing to join. Read that page on its own.' }); return; }
      if (!W.XStitch) { resolve({ ok: false, reason: 'no-image', message: 'The cross-stitch module is not loaded.' }); return; }
      /* the caller's AbortSignal, and a time budget for the whole join */
      var stopAll = function () { cancelled = true; for (var j = 0; j < list.length; j++) { cancel(token + '-' + j); cancel(token + '-r' + j); } };
      var sig = raw.signal;
      if (sig && typeof sig === 'object') {
        if (sig.aborted) { resolve({ ok: false, reason: 'cancelled', message: MSG.cancelled }); return; }
        if (typeof sig.addEventListener === 'function') sig.addEventListener('abort', function () { stopAll(); resolve({ ok: false, reason: 'cancelled', message: MSG.cancelled }); });
      }
      var budget = numOr(raw.budgetMs, Math.min(180000, 40000 * list.length));
      bt = W.setTimeout(function () {
        stopAll();
        resolve({ ok: false, reason: 'too-slow', message: 'Joining the pages took longer than ' + Math.max(1, Math.ceil(budget / 1000)) + ' seconds and was stopped (it got to page ' + Math.min(list.length, i + 1) +
          ' of ' + list.length + '). Read one page at a time, or a picture of the whole design.' });
      }, budget);
      var reads = [], i = 0;
      /* wave L: a page may be given as a function that draws it (Promise of a
         canvas / blob): it is drawn only when its turn comes and its canvas
         is let go straight after, so only one page is in memory at a time */
      function withPage(j, fn) {
        var lazy = typeof list[j] === 'function';
        return Promise.resolve().then(function () { return lazy ? list[j]() : list[j]; }).then(function (src) {
          return Promise.resolve(fn(src)).then(function (r) {
            if (lazy && src && isCanvas(src)) { try { src.width = 0; src.height = 0; } catch (e) { /* ignore */ } }
            return r;
          });
        }, function () { return { ok: false, reason: 'no-image', message: 'Page ' + (j + 1) + ' could not be drawn.' }; });
      }
      function emit(p, text) { if (typeof onProgress === 'function') { try { onProgress({ phase: 'tiles', pct: Math.round(p), text: text || null }); } catch (e) { /* ignore */ } } }
      function next() {
        if (cancelled) { resolve({ ok: false, reason: 'cancelled', message: MSG.cancelled }); return; }
        if (i >= list.length) { finish(); return; }
        var to = Array.isArray(raw.tileOpts) && isObj(raw.tileOpts[i]) ? raw.tileOpts[i] : {};
        var o = {};
        for (var k in to) if (to.hasOwnProperty(k)) o[k] = to[k];
        if (raw.mode && !o.mode) o.mode = raw.mode;
        if (raw.maxColors && !o.maxColors) o.maxColors = raw.maxColors;
        if (raw.fabric === 'none' && !o.fabric) o.fabric = 'none';
        /* a page of a bigger chart: its blank squares are chart too */
        if (o.design === undefined) o.design = false;
        if (o.budgetMs === undefined) o.budgetMs = 45000;
        o.token = token + '-' + i;
        emit(i / list.length * 90, 'Reading page ' + (i + 1) + ' of ' + list.length + '…');
        o._noCache = true;
        withPage(i, function (src) { return read(src, o); }).then(function (r) { reads.push(r); i++; emit(i / list.length * 90, i < list.length ? 'Reading page ' + (i + 1) + ' of ' + list.length + '…' : 'Joining the pages…'); next(); });
      }
      function finish() {
        /* pages that are not chart (a cover photo, a key page) are left out,
           not allowed to fail the whole join */
        var good = [], left = [];
        for (var q = 0; q < reads.length; q++) {
          if (reads[q].ok && reads[q].confidence >= 0.5) good.push(q);
          else left.push(q);
        }
        if (!good.length) {
          var r0 = reads[0];
          resolve({ ok: false, reason: r0.reason, message: 'No page could be read as a chart: ' + r0.message,
            tiles: reads.map(function (r, j) { return { index: j, ok: r.ok, size: r.size || null, message: r.message || null }; }) });
          return;
        }
        if (good.length < 2) {
          resolve({ ok: false, reason: 'one-page', message: 'Only page ' + (good[0] + 1) + ' reads as a chart (the other ' + (left.length === 1 ? 'page does' : 'pages do') +
            ' not), so there is nothing to join. Read page ' + (good[0] + 1) + ' on its own.', page: good[0],
            tiles: reads.map(function (r, j) { return { index: j, ok: j === good[0], size: r.size || null, message: j === good[0] ? null : 'Left out: ' + (r.ok ? 'no clear grid of squares on this page' : r.message) }; }) });
          return;
        }
        /* every page of one chart has the same squares: a page read at a
           multiple of the common pitch is read again at it */
        var ps = good.map(function (j) { return (reads[j].lattice.pitchX + reads[j].lattice.pitchY) / 2; }).sort(function (a, b) { return a - b; });
        var med = ps[ps.length >> 1], redo = [];
        good.forEach(function (j) {
          var pj = (reads[j].lattice.pitchX + reads[j].lattice.pitchY) / 2;
          if (good.length >= 3 && (pj > med * 1.25 || pj < med * 0.8)) redo.push(j);
        });
        var chain = Promise.resolve();
        redo.forEach(function (j) {
          chain = chain.then(function () {
            var cr = reads[j].crop, sw = Math.max(1, Math.round(cr.w / med)), sh = Math.max(1, Math.round(cr.h / med));
            /* wave L: the whole page again with the other pages' square size, so the grid's own lines give its extent */
            var o2 = { pitch: med, design: false, token: token + '-r' + j };
            if (raw.mode) o2.mode = raw.mode;
            o2._noCache = true;
            return withPage(j, function (src) { return read(src, o2); }).then(function (r2) { if (r2.ok) { r2.repitched = true; reads[j] = r2; } });
          });
        });
        chain.then(function () {
          try {
            var res = assembleTiles(good.map(function (j) { return reads[j]; }), raw, t0);
            if (res.ok && res.tiles) {
              /* page numbers as given, the left-out pages listed too */
              res.tiles.forEach(function (t) { t.index = good[t.index]; });
              res.seams.forEach(function (s) { s.a = good[s.a]; s.b = good[s.b]; });
              left.forEach(function (j) { res.tiles.push({ index: j, ok: false, size: null, at: null, how: 'left-out', message: 'Left out: ' + (reads[j].ok ? 'no clear grid of squares on this page' : reads[j].message) }); });
              res.tiles.sort(function (a, b) { return a.index - b.index; });
              if (left.length) res.stats.warnings.unshift(left.length + (left.length === 1 ? ' page was' : ' pages were') + ' left out as not chart (page ' + left.map(function (j) { return j + 1; }).join(', ') + ')');
              if (redo.length) res.stats.warnings.push('page ' + redo.map(function (j) { return j + 1; }).join(', ') + ' read again at the other pages\' square size');
            }
            resolve(res);
          } catch (e) { resolve({ ok: false, reason: 'no-layout', message: 'The pages could not be put together (' + ((e && e.message) || 'error') + ').' }); }
        });
      }
      next();
    });
    out.token = token;
    readTiles.active = readTiles.active || {};
    readTiles.active[token] = function () { cancelled = true; for (var j = 0; j < list.length; j++) cancel(token + '-' + j); };
    return out;
  }

  function assembleTiles(reads, raw, t0) {
    var C = getMainCore(), XS = W.XStitch, n = reads.length, i, j;
    /* 1. one class list for every page: the colours as printed, merged
       across pages when they are the same ink */
    var gcls = [], tileMaps = [];
    for (i = 0; i < n; i++) {
      var r = reads[i], map = {};
      for (j = 0; j < r.classes.length; j++) {
        var k = r.classes[j];
        var lab = hexToLabMain(k.hex) || [50, 0, 0];
        var hit = -1, bd = Infinity, ent = (k.entry !== null && k.entry !== undefined && !k.fabric) ? k.entry : null;
        for (var g = 0; g < gcls.length; g++) {
          if (ent !== null) { if (gcls[g].entry === ent) { hit = g; bd = 0; break; } continue; }
          if (gcls[g].entry !== null) continue;
          var dd = C.de2000(lab[0], lab[1], lab[2], gcls[g].lab[0], gcls[g].lab[1], gcls[g].lab[2]);
          if (dd < bd) { bd = dd; hit = g; }
        }
        if (hit < 0 || bd > 4.5) {
          hit = gcls.length;
          gcls.push({ lab: lab.slice(), n: 0, fabricVotes: 0, entry: ent });
        }
        var G = gcls[hit], tot = G.n + k.count;
        if (tot > 0) for (var t = 0; t < 3; t++) G.lab[t] = (G.lab[t] * G.n + lab[t] * k.count) / tot;
        G.n = tot;
        if (k.fabric) G.fabricVotes += k.count;
        map[k.palette] = hit;
        if (k.fabric) map['f'] = hit;
      }
      tileMaps.push(map);
    }
    var tiles = [];
    for (i = 0; i < n; i++) {
      var rr = reads[i], gw = rr.size.w, gh = rr.size.h, gg = new Int32Array(gw * gh);
      var fab = tileMaps[i]['f'];
      for (j = 0; j < gw * gh; j++) {
        var p = rr.cells[j];
        gg[j] = p < 0 ? (fab === undefined ? -1 : fab) : (tileMaps[i][p] === undefined ? -1 : tileMaps[i][p]);
      }
      tiles.push({ w: gw, h: gh, g: gg, bx: rr.boldPhase ? rr.boldPhase.x : null, by: rr.boldPhase ? rr.boldPhase.y : null, bands: rr.overlapBands || null });
    }
    /* the fabric class: the one most pages called fabric; it reads as -1
       for the overlap matching (empty squares say nothing) */
    var fabG = -1, fv = 0;
    for (j = 0; j < gcls.length; j++) if (gcls[j].fabricVotes > fv) { fv = gcls[j].fabricVotes; fabG = j; }
    if (raw.fabric === 'none') fabG = -1;
    if (fabG >= 0) for (i = 0; i < n; i++) for (j = 0; j < tiles[i].g.length; j++) if (tiles[i].g[j] === fabG) tiles[i].g[j] = -1;
    var size = isObj(raw.size) && raw.size.w > 1 && raw.size.h > 1 ? { w: Math.round(raw.size.w), h: Math.round(raw.size.h) } : null;
    var lay = placeTiles(tiles, { layout: isObj(raw.layout) ? raw.layout : null, size: size });
    if (!lay) return { ok: false, reason: 'no-layout', message: 'The pages could not be put together.' };
    /* 2. the whole chart; overlaps written once (the first page wins, the
       seam agreement says how often the second agreed) */
    var Wd = lay.w, Hd = lay.h, cells = new Int32Array(Wd * Hd), seen = new Uint8Array(Wd * Hd);
    for (j = 0; j < cells.length; j++) cells[j] = -1;
    for (i = 0; i < n; i++) {
      var T = tiles[i], ax = lay.at[i].x, ay = lay.at[i].y;
      for (var y = 0; y < T.h; y++) {
        var Y = ay + y;
        if (Y < 0 || Y >= Hd) continue;
        for (var x = 0; x < T.w; x++) {
          var X = ax + x;
          if (X < 0 || X >= Wd) continue;
          var q = Y * Wd + X;
          if (!seen[q]) { cells[q] = T.g[y * T.w + x]; seen[q] = 1; }
        }
      }
    }
    var holes = 0;
    for (j = 0; j < seen.length; j++) if (!seen[j]) holes++;
    /* 3. match the joined classes to the key, with its counts this time */
    var counts = new Int32Array(gcls.length), N = Wd * Hd;
    for (j = 0; j < N; j++) if (cells[j] >= 0) counts[cells[j]]++;
    var o = normOpts(raw, 1);
    var used = [];
    for (j = 0; j < gcls.length; j++) if (counts[j] > 0) used.push(j);
    var cls = used.map(function (g2) { return { lab: gcls[g2].lab, n: counts[g2], border: 0 }; });
    var nUse = 0;
    for (j = 0; j < o.entries.length; j++) if (o.entries[j].use) nUse++;
    var m = null;
    if (nUse) {
      /* empty squares are fabric already: no fabric class to find */
      m = C.matchKey(cls, o.entries, 'none', N, null);
      /* a colour the key cannot place that sits close to one it did is that
         colour seen through another page's compression: fold it in */
      for (var guard = 0; guard < 8; guard++) {
        var drop = -1, into = -1;
        for (j = 0; j < cls.length && drop < 0; j++) {
          if (m.entry[j] >= 0 || !cls[j].n) continue;
          var bd2 = Infinity, bj2 = -1;
          for (var j3 = 0; j3 < cls.length; j3++) {
            if (j3 === j || m.entry[j3] < 0 || !cls[j3].n) continue;
            var dd3 = C.de2000(cls[j].lab[0], cls[j].lab[1], cls[j].lab[2], cls[j3].lab[0], cls[j3].lab[1], cls[j3].lab[2]);
            if (dd3 < bd2) { bd2 = dd3; bj2 = j3; }
          }
          if (bj2 >= 0 && bd2 < 10) { drop = j; into = bj2; }
        }
        if (drop < 0) break;
        for (var q2 = 0; q2 < N; q2++) if (cells[q2] === used[drop]) cells[q2] = used[into];
        cls[into].n += cls[drop].n; cls[drop].n = 0;
        m = C.matchKey(cls, o.entries, 'none', N, null);
      }
      var keepU = [], keepC = [];
      for (j = 0; j < cls.length; j++) if (cls[j].n) { keepU.push(used[j]); keepC.push(cls[j]); }
      used = keepU; cls = keepC;
      m = C.matchKey(cls, o.entries, 'none', N, null);
    }
    var classes = [], classOf = new Int16Array(N), idOf = {};
    for (j = 0; j < used.length; j++) {
      idOf[used[j]] = j;
      var rgb = C.labToRgb(cls[j].lab[0], cls[j].lab[1], cls[j].lab[2]);
      classes.push({ id: j, count: cls[j].n, rgb: rgb, lab: cls[j].lab, entry: m && m.entry[j] >= 0 ? m.entry[j] : null,
        fabric: false, how: m ? m.how[j] : null, deltaE: m && m.dE[j] !== null ? Math.round(m.dE[j] * 10) / 10 : null, rep: -1 });
    }
    for (j = 0; j < N; j++) classOf[j] = cells[j] >= 0 ? idOf[cells[j]] : -1;
    var core = {
      ok: true, mode: 'colour', crop: { x: 0, y: 0, w: Wd, h: Hd }, lattice: { x0: 0, y0: 0, pitchX: 1, pitchY: 1 },
      size: { w: Wd, h: Hd }, sizeSource: 'tiles', confidence: 1, alternatives: [], style: reads[0].style,
      classOf: classOf, classes: classes, fabricClass: -1, cellConf: new Uint8Array(N), lowCells: 0, warnings: []
    };
    for (j = 0; j < N; j++) core.cellConf[j] = 255;
    var res = assemble(core, raw, { scale: 1 }, { worker: false });
    var seams = lay.seams.map(function (s) {
      return { a: s.a, b: s.b, axis: s.axis, overlap: s.overlap, cells: s.cells, agree: s.agree === null ? null : Math.round(s.agree * 1000) / 1000,
        ok: s.how === 'overlap' ? s.agree >= 0.97 : (s.overlap > 0 && s.cells >= 20 && s.agree !== null ? (s.agree >= (/printed/.test(s.how) ? 0.85 : 0.9) ? true : (s.agree < 0.6 ? false : null)) : null), how: s.how,
        compared: /printed/.test(s.how) ? 'stitched-or-empty' : 'colour' };
    });
    var warn = [];
    if (holes) warn.push(fmt(holes) + ' squares are not on any page');
    var unsure = seams.filter(function (s) { return s.ok === null; }).length;
    if (unsure) warn.push(unsure + ' of the joins between pages could not be checked (no repeated rows or columns)');
    var against = seams.filter(function (s) { return s.ok === false; }).length;
    if (against) warn.push(against + (against === 1 ? ' join' : ' joins') + ' between pages read differently on the two pages where they overlap: check the joined chart against the pages');
    if (size && (Wd !== size.w || Hd !== size.h)) warn.push('the pages join to ' + Wd + ' x ' + Hd + ', not the ' + size.w + ' x ' + size.h + ' the pattern gives');
    res.layout = { cols: lay.cols, rows: lay.rows };
    res.tiles = reads.map(function (r2, k2) {
      var hows = seams.filter(function (s) { return s.b === k2; }).map(function (s) { return s.how; });
      return { index: k2, ok: true, size: r2.size, at: lay.at[k2], how: k2 === 0 ? 'order' : (hows.indexOf('overlap') >= 0 ? 'overlap' : (hows[0] || 'order')), message: null };
    });
    res.seams = seams;
    res.stats.warnings = warn.concat(res.stats.warnings || []);
    /* the join's own honesty: a size other than the pattern's, or a page
       whose size was doubtful, makes the whole read doubtful; a wrong size
       is "off" in the Check, whatever the colours say */
    var doubtPages = reads.filter(function (r3) { return r3.sizeVerdict === 'doubtful'; }).length;
    res.sizeVerdict = (size && (Wd !== size.w || Hd !== size.h)) || doubtPages || against ? 'doubtful' : (size ? 'checked' : 'consistent');
    res.sizeOff = size && (Wd !== size.w || Hd !== size.h) ? { read: { w: Wd, h: Hd }, expected: size } : null;
    if (doubtPages) res.stats.warnings.push(doubtPages + (doubtPages === 1 ? ' page has' : ' pages have') + ' a doubtful size of its own');
    if (res.sizeOff && res.check) {
      var ck = {};
      for (var kq in res.check) if (res.check.hasOwnProperty(kq)) ck[kq] = res.check[kq];
      ck.verdict = 'off'; ck.exact = false;
      ck.summary = 'The pages join to ' + Wd + ' x ' + Hd + ', not the ' + size.w + ' x ' + size.h + ' the pattern gives. ' + (res.check.summary || '');
      res.check = ck;
    }
    res.ms = res.stats.ms = Math.round((nowMs() - t0) * 10) / 10;
    return res;
  }

  /**
   * motifs(cells, w, h, opts) -> { count, motifs:[{ x, y, w, h, squares }], union, text }
   * Wave M. A page of separate designs (a magazine page with two motifs, a
   * sampler page of letters) is read as one picture of the page; this says
   * which separate designs it holds. cells: one value per square, row by row
   * from the top, empty = negative / null / undefined (the read result's
   * `cells`, or readSymbolChart's). Squares within `gap` empty squares of each
   * other belong together (default 4); designs whose boxes overlap are one;
   * `opts.back` ([{ x1, y1, x2, y2 }] in squares, readSymbolChart's back)
   * ties together what a backstitch line joins (a branch and its berries);
   * a speck (under `minSquares`, default 2 % of the biggest and at least 6)
   * joins the nearest design within twice the gap. Pure, synchronous.
   */
  function motifs(cells, w, h, opts) {
    opts = isObj(opts) ? opts : {};
    w = w | 0; h = h | 0;
    var none = { count: 0, motifs: [], union: null, text: '' };
    if (!cells || w <= 0 || h <= 0 || cells.length < w * h) return none;
    var gap = Math.max(1, Math.min(40, (+opts.gap > 0 ? +opts.gap : 4) | 0));
    var n = w * h, lab = new Int32Array(n), i, x, y;
    function full(k) { var v = cells[k]; return v !== null && v !== undefined && v >= 0; }
    for (i = 0; i < n; i++) lab[i] = full(i) ? -1 : -2;
    var groups = [], stack = [];
    for (i = 0; i < n; i++) {
      if (lab[i] !== -1) continue;
      var g = { x0: i % w, y0: (i / w) | 0, x1: i % w, y1: (i / w) | 0, squares: 0, id: groups.length };
      lab[i] = g.id; stack.length = 0; stack.push(i);
      while (stack.length) {
        var k = stack.pop(), kx = k % w, ky = (k / w) | 0;
        g.squares++;
        if (kx < g.x0) g.x0 = kx; if (kx > g.x1) g.x1 = kx; if (ky < g.y0) g.y0 = ky; if (ky > g.y1) g.y1 = ky;
        var ya = Math.max(0, ky - gap), yb = Math.min(h - 1, ky + gap), xa = Math.max(0, kx - gap), xb = Math.min(w - 1, kx + gap);
        for (y = ya; y <= yb; y++) for (x = xa; x <= xb; x++) {
          var q = y * w + x;
          if (lab[q] === -1) { lab[q] = g.id; stack.push(q); }
        }
      }
      groups.push(g);
    }
    if (!groups.length) return none;
    /* union-find over the groups */
    var par = groups.map(function (gg, k2) { return k2; });
    function root(a) { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }
    function join(a, b) { a = root(a); b = root(b); if (a !== b) par[b] = a; }
    function groupAt(cx, cy) {
      for (var d = 0; d <= 1; d++) for (var yy = Math.floor(cy) - d; yy <= Math.floor(cy) + d; yy++) for (var xx = Math.floor(cx) - d; xx <= Math.floor(cx) + d; xx++) {
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (lab[yy * w + xx] >= 0) return lab[yy * w + xx];
      }
      return -1;
    }
    /* a backstitch line ties what it joins (only lines that start and end on stitches) */
    if (Array.isArray(opts.back)) {
      opts.back.forEach(function (s) {
        if (!s) return;
        var a = groupAt(+s.x1, +s.y1), b = groupAt(+s.x2, +s.y2);
        if (a >= 0 && b >= 0) join(a, b);
      });
    }
    function boxes() {
      var m = {};
      groups.forEach(function (gg) {
        var r = root(gg.id), b = m[r];
        if (!b) b = m[r] = { id: r, x0: gg.x0, y0: gg.y0, x1: gg.x1, y1: gg.y1, squares: 0 };
        b.x0 = Math.min(b.x0, gg.x0); b.y0 = Math.min(b.y0, gg.y0); b.x1 = Math.max(b.x1, gg.x1); b.y1 = Math.max(b.y1, gg.y1);
        b.squares += gg.squares;
      });
      return Object.keys(m).map(function (k3) { return m[k3]; });
    }
    function boxGap(a, b) {
      var dx = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) - 1);
      var dy = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1) - 1);
      return Math.max(dx, dy);
    }
    function overlaps(a, b) { return a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1; }
    /* designs whose boxes overlap are one design (birds around a house), and
       a speck joins its nearest design */
    for (var pass = 0; pass < 50; pass++) {
      var bx = boxes(), changed = false;
      for (var a = 0; a < bx.length && !changed; a++) for (var b = a + 1; b < bx.length && !changed; b++) {
        if (overlaps(bx[a], bx[b])) { join(bx[a].id, bx[b].id); changed = true; }
      }
      if (changed) continue;
      var big = 0;
      bx.forEach(function (bb) { if (bb.squares > big) big = bb.squares; });
      var minSq = +opts.minSquares > 0 ? +opts.minSquares : Math.max(6, Math.ceil(big * 0.02));
      bx.sort(function (p, q2) { return p.squares - q2.squares; });
      for (a = 0; a < bx.length && !changed; a++) {
        if (bx[a].squares >= minSq || bx.length < 2) continue;
        var best = -1, bd = Infinity;
        for (b = 0; b < bx.length; b++) {
          if (b === a) continue;
          var dg = boxGap(bx[a], bx[b]);
          if (dg < bd) { bd = dg; best = b; }
        }
        if (best >= 0 && bd <= gap * 2) { join(bx[best].id, bx[a].id); changed = true; }
      }
      if (!changed) break;
    }
    var list = boxes().map(function (bb) { return { x: bb.x0, y: bb.y0, w: bb.x1 - bb.x0 + 1, h: bb.y1 - bb.y0 + 1, squares: bb.squares }; });
    /* reading order: top to bottom by rows of designs, then left to right */
    list.sort(function (p, q2) { return (p.y + p.h <= q2.y ? -1 : q2.y + q2.h <= p.y ? 1 : p.x - q2.x) || p.y - q2.y; });
    var ux0 = Infinity, uy0 = Infinity, ux1 = -1, uy1 = -1;
    list.forEach(function (m2) { ux0 = Math.min(ux0, m2.x); uy0 = Math.min(uy0, m2.y); ux1 = Math.max(ux1, m2.x + m2.w - 1); uy1 = Math.max(uy1, m2.y + m2.h - 1); });
    var text = '';
    if (list.length > 1) {
      var sizes = list.map(function (m2) { return m2.w + ' × ' + m2.h; });
      text = list.length <= 6
        ? 'This chart has ' + list.length + ' separate designs: ' + sizes.slice(0, -1).join(', ') + ' and ' + sizes[sizes.length - 1] + ' squares.'
        : 'This chart has ' + list.length + ' separate designs (the biggest ' + list.slice().sort(function (p, q2) { return q2.squares - p.squares; })[0].w + ' × ' + list.slice().sort(function (p, q2) { return q2.squares - p.squares; })[0].h + ' squares).';
    }
    return { count: list.length, motifs: list, union: { x: ux0, y: uy0, w: ux1 - ux0 + 1, h: uy1 - uy0 + 1 }, text: text };
  }

  W.XSRead = {
    version: VERSION,
    isAvailable: isAvailable,
    motifs: motifs,
    read: read,
    detect: detect,
    readTiles: readTiles,
    reread: reread,
    cancel: cancel,
    _placeTiles: placeTiles,

    /* test/debug surface — not part of the contract */
    _core: XSReadCore,
    _workerSrc: buildWorkerSrc,
    _normOpts: normOpts,
    _buildCheck: buildCheck,
    LOW_CONF: 90
  };

})();
