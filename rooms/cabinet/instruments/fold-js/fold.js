/* fold.js — draw on a napkin while it is still folded in four, then open it.
 *
 * A napkin comes folded. Right half tucked under, then bottom half tucked under, so the
 * stack from the top is: upper-left (face up), upper-right (face down), lower-right
 * (face up), lower-left (face down). You only ever draw on the top quarter.
 *
 *   pressure  goes down through all four layers, weaker and wider each time. A layer that
 *             lies face down takes it from behind, so when the sheet is opened the same
 *             line is a DENT on two quarters and a RIDGE on the other two. Pencil skips a
 *             dent (white line) and piles up on a ridge (dark line).
 *   felt ink  soaks through while it is wet, less each layer. After opening, each copy
 *             goes on bleeding along the fibres of its own quarter, so no two match.
 *   graphite, wax, biro ink   stay on the top layer.
 *
 * It can be folded again with a different quarter on top (face: 1, 2, 3) and whatever is
 * already on the sheet, so several hands can each draw on a quarter without opening it.
 * On a quarter other than the first, the top paper's grain is not the grain of that part
 * of the whole sheet. I did not fix that.
 *
 *   const f = fold(N, 1600, 1066, { seed });   // f.top is a Paper, one quarter in size
 *   const sk = new N.Sketch(f.top, handSeed);  // draw; run the queue WITHOUT bleed()
 *   const paper = f.open();                    // the whole sheet. keep drawing on it.
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.fold = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function blur(a, w, h, r) {            // separable box blur, r may be fractional (0 = copy)
    if (r <= 0) return Float32Array.from(a);
    const n = Math.ceil(r), t = new Float32Array(a.length), o = new Float32Array(a.length);
    const wt = k => Math.max(0, Math.min(1, r + 0.5 - Math.abs(k)));
    let norm = 0; for (let k = -n; k <= n; k++) norm += wt(k);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -n; k <= n; k++) { const q = Math.min(w - 1, Math.max(0, x + k)); s += a[y * w + q] * wt(k); } t[y * w + x] = s / norm; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -n; k <= n; k++) { const q = Math.min(h - 1, Math.max(0, y + k)); s += t[q * w + x] * wt(k); } o[y * w + x] = s / norm; }
    return o;
  }
  /** opts: seed, press [4] share of pressure reaching each layer, soak [4] share of wet ink,
   *  spread [4] widening in px, + anything Paper takes.
   *  face: which quarter is on top (0 upper-left, 1 upper-right, 2 lower-right, 3 lower-left).
   *  sheet: an existing whole Paper to fold again, with whatever is already on it. */
  return function fold(N, W, H, opts) {
    const o = Object.assign({ press: [1, 0.75, 0.56, 0.42], soak: [1, 0.55, 0.32, 0.18], spread: [0, 1.4, 2.4, 3.4], face: 0 }, opts || {});
    if (W & 1 || H & 1) throw new Error('fold: width and height must be even');
    const qw = W >> 1, qh = H >> 1, face = o.face & 3;
    const qx = face === 1 || face === 2 ? qw : 0, qy = face >= 2 ? qh : 0;
    const full = o.sheet || new N.Paper(W, H, o);
    const top = new N.Paper(qw, qh, Object.assign({}, o, { napkin: false, sheet: null }));   // same seed: same tooth, same fibres
    for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) {
      const i = y * qw + x, I = (qy + y) * W + qx + x;
      top.dent[i] = full.dent[I]; top.alpha[i] = full.alpha[I]; top.G[i] = full.G[I]; top.wax[i] = full.wax[I];
      for (let c = 0; c < 3; c++) top.D[3 * i + c] = full.D[3 * I + c];
    }
    const base = Float32Array.from(top.dent);
    top.touch(0, 0, qw, qh);
    // layer k, counted down from the top -> which fold it was turned over, and which way up it lies
    const LAY = [{ fx: 0, fy: 0, s: 1 }, { fx: 1, fy: 0, s: -1 }, { fx: 1, fy: 1, s: 1 }, { fx: 0, fy: 1, s: -1 }];
    function open() {
      const n = qw * qh, d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = top.dent[i] - base[i];
      const wa = top.Wa, ch = [0, 1, 2].map(c => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = top.W[3 * i + c]; return a; });
      LAY.forEach((L, k) => {
        const dk = blur(d, qw, qh, o.spread[k]);
        // soft tissue gives way under a point: the groove gets wider going down, not shallower
        // from the widening alone. so restore the peak, then take this layer's share of it.
        let p0 = 0, p1 = 0; for (let i = 0; i < n; i++) { if (d[i] > p0) p0 = d[i]; if (dk[i] > p1) p1 = dk[i]; }
        const gain = p1 > 0 ? p0 / p1 : 1;
        const wk = blur(wa, qw, qh, o.spread[k] * 0.8), ck = ch.map(a => blur(a, qw, qh, o.spread[k] * 0.8));
        for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) {
          const i = y * qw + x, X = L.fx ? W - 1 - (qx + x) : qx + x, Y = L.fy ? H - 1 - (qy + y) : qy + y, I = Y * W + X;
          full.dent[I] += L.s * o.press[k] * gain * dk[i];
          full.Wa[I] += o.soak[k] * wk[i];
          for (let c = 0; c < 3; c++) full.W[3 * I + c] += o.soak[k] * ck[c][i];
          if (k === 0) { full.G[I] = top.G[i]; full.wax[I] = top.wax[i]; for (let c = 0; c < 3; c++) full.D[3 * I + c] = top.D[3 * i + c]; }
        }
      });
      full.wetTouch(0, 0, W, H);
      return full;
    }
    return { top, full, open, qw, qh };
  };
});
