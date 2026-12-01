/* "what a drop leaves behind" — a page of notes, made while looking something up.
 *
 * None of the stains on this napkin are drawn. Each one is a puddle that dries:
 * the edge is pinned, the edge dries fastest, so the liquid flows outward to replace
 * what is lost and carries its solids to the rim (Deegan et al., Nature 1997).
 * stain() does that with a few tens of thousands of particles and the paper's own grain.
 *
 *   stain()  coffee ring, stick-slip rings, the mug's double line, whisky's even film,
 *            and the tide line that plain water leaves in paper
 *   felt     one resting felt-tip, for comparison: the same thing, sideways through tissue
 *   pencil   the notes, the cross-section, the dots piled at the edge
 *   biro     headings, the flow arrows, the numbers
 *
 * Works in Node (tools/render-drops.js) and in the browser (drops.html).
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.drawDrops = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return function drawDrops(N, paper, sk) {
    const R = N.rng(2024), n1 = N.noise1, TAU = Math.PI * 2, W = paper.w, H = paper.h;
    const pencil = new N.Pencil(), biro = new N.Biro(), felt = new N.Felt().color(112, 196, 212);
    const COFFEE = N.ink(96, 60, 34), WHISKY = N.ink(196, 140, 60), TAN = N.ink(150, 112, 64);
    const lumpAt = (x, y) => paper.lump[((y & 511) << 9) | (x & 511)];

    /** Dry a puddle. inside(x,y) is the wetted area, box its bounds.
     *  o.ink density triple · o.mass how much solid · o.stay fraction that settles where it is
     *  o.slips [[level 0..1, share], ...] contact line letting go and catching again
     *  o.wash dissolved colour left everywhere · o.width rim width · o.steps batches (for playback) */
    function stain(inside, box, o) {
      const x0 = Math.floor(box[0]), y0 = Math.floor(box[1]), bw = Math.ceil(box[2]) - x0, bh = Math.ceil(box[3]) - y0;
      const d = new Float32Array(bw * bh), BIG = 1e6;
      const cells = [];
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const m = inside(x0 + x + 0.5, y0 + y + 0.5); d[y * bw + x] = m ? BIG : 0; if (m) cells.push(y * bw + x); }
      const at = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bh ? 0 : d[y * bw + x]);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = y * bw + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
      for (let y = bh - 1; y >= 0; y--) for (let x = bw - 1; x >= 0; x--) { const i = y * bw + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
      let dmax = 0; for (const i of cells) if (d[i] > dmax) dmax = d[i];
      const D = paper.D, ik = o.ink, slips = o.slips || [[0, 1]], width = o.width || 1.7, sd = R() * 100;
      const put = (fx, fy, a) => {
        const px = Math.round(fx), py = Math.round(fy);
        if (px < 0 || py < 0 || px >= W || py >= H) return;
        const j = 3 * (py * W + px), g = a * (0.45 + 1.1 * paper.toothAt(px, py));
        D[j] += ik[0] * g; D[j + 1] += ik[1] * g; D[j + 2] += ik[2] * g;
      };
      if (o.wash) for (const i of cells) { const x = x0 + i % bw, y = y0 + (i / bw | 0), j = 3 * (y * W + x), g = o.wash * (0.7 + 0.6 * lumpAt(x, y)); D[j] += ik[0] * g; D[j + 1] += ik[1] * g; D[j + 2] += ik[2] * g; }
      const total = Math.round(cells.length * (o.mass || 4)), steps = o.steps || 14, per = Math.ceil(total / steps), a = o.grain || 0.03;
      const batch = () => {
        for (let k = 0; k < per; k++) {
          const i = cells[R() * cells.length | 0], cx = i % bw, cy = i / bw | 0, dd = d[i];
          let gx = at(cx - 1, cy) - at(cx + 1, cy), gy = at(cx, cy - 1) - at(cx, cy + 1); const gl = Math.hypot(gx, gy);
          if (gl < 1e-3) { const t = R() * TAU; gx = Math.cos(t); gy = Math.sin(t); } else { gx /= gl; gy /= gl; }
          const px = x0 + cx + R(), py = y0 + cy + R();
          if (R() < (o.stay || 0.1)) { const t = o.even ? 0 : R() * R(); put(px + gx * dd * t, py + gy * dd * t, a * (o.even ? 0.7 + 0.6 * lumpAt(px | 0, py | 0) : 1)); continue; }
          let u = R(), L = 0;                                        // which contact line does it end up on?
          for (const [lev, share] of slips) { if (dd >= lev * dmax) { L = lev * dmax; if (u < share) break; u -= share; } }
          const thick = width * (1 + 0.5 * n1(Math.atan2(py - (y0 + bh / 2), px - (x0 + bw / 2)) * 3 + sd, 3)) * (L ? 0.7 : 1);
          const back = 0.4 + Math.abs(R.gauss()) * thick, travel = dd - L - back, wob = R.gauss() * 0.5;
          put(px + gx * travel - gy * wob, py + gy * travel + gx * wob, a);
        }
        paper.touch(x0 - 2, y0 - 2, x0 + bw + 2, y0 + bh + 2);
      };
      for (let s = 0; s < steps; s++) { sk.call(batch); sk.wait(o.slow || 110); }
    }
    const blob = (cx, cy, r, rough, seed, ragged) => (x, y) => {
      const t = Math.atan2(y - cy, x - cx);
      return Math.hypot(x - cx, y - cy) < r * (1 + rough * n1(t * 1.6, seed) + rough * 0.4 * n1(t * 5.1, seed + 1)) + (ragged ? ragged * (lumpAt(x | 0, y | 0) - 0.5) : 0);
    };
    const boxOf = (cx, cy, r) => [cx - r * 1.5, cy - r * 1.5, cx + r * 1.5, cy + r * 1.5];

    // ---- writing helpers ---------------------------------------------------------
    const note = (text, x, y, size, o) => { sk.call(() => pencil.sharpen()); return sk.write(pencil, text, x, y, size || 11.5, Object.assign({ pressure: 0.8, loose: 0.4 }, o)); };
    const arrow = (tool, pts, o) => {
      o = Object.assign({ pressure: 0.65, speed: 1, loose: 0.9 }, o);
      sk.stroke(tool, pts, o);
      const [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1], t = Math.atan2(by - ay, bx - ax), h = o.head || 9;
      sk.stroke(tool, [[bx - h * Math.cos(t - 0.5), by - h * Math.sin(t - 0.5)], [bx, by], [bx - h * Math.cos(t + 0.55), by - h * Math.sin(t + 0.55)]], Object.assign({}, o, { smooth: false, loose: 0.5 }));
    };

    // ---- 0. it starts with a mug ---------------------------------------------------
    const MUG = [196, 196, 74];
    const ringIn = (x, y) => {
      const t = Math.atan2(y - MUG[1], x - MUG[0]), r = Math.hypot(x - MUG[0], y - MUG[1]);
      const wide = 4.2 + 2.6 * n1(t * 1.3, 8) - (Math.abs(t - 2.3) < 0.5 ? 5 * (1 - Math.abs(t - 2.3) / 0.5) : 0);   // one dry stretch
      return Math.abs(r - MUG[2] * (1 + 0.012 * n1(t * 2, 9))) < wide;
    };
    stain(ringIn, boxOf(MUG[0], MUG[1], MUG[2] * 0.8), { ink: COFFEE, mass: 9, stay: 0.2, wash: 0.07, width: 0.9, grain: 0.035 });
    stain(blob(292, 262, 9, 0.2, 14), boxOf(292, 262, 9), { ink: COFFEE, mass: 6, wash: 0.05, width: 1 });
    stain(blob(313, 281, 4.5, 0.2, 15), boxOf(313, 281, 5), { ink: COFFEE, mass: 6, wash: 0.05, width: 0.8 });
    sk.wait(500);
    const tx = sk.write(biro, 'what a drop leaves behind', 336, 150, 19, { pressure: 0.76 });
    sk.stroke(biro, [[338, 166], [520, 170], [tx - 6, 165]], { pressure: 0.55, speed: 1.5, loose: 1 });
    note('(i faked a coffee ring last week. traced a circle. it bothered me.)', 342, 196, 11);
    note('0. the mug. two edges,', 100, 306, 11); note('so two lines', 124, 326, 11);

    // ---- the specimens ---------------------------------------------------------------
    const SX = [322, 588, 846, 1104, 1366], SYs = [428, 446, 420, 440, 426], SRs = [58, 62, 52, 0, 60];
    const label = (k, ...lines) => { const x = SX[k] - 78, y = SYs[k] + 102; sk.write(biro, (k + 1) + '.', x, y, 12, { pressure: 0.72 }); lines.forEach((t, i) => note(t, x + 24 + i * 3, y + i * 24, i ? 11 : 11.5)); };
    const spec = (k, seed, rough, o) => stain(blob(SX[k], SYs[k], SRs[k], rough, seed), boxOf(SX[k], SYs[k], SRs[k]), o);
    // 1. coffee, left alone
    spec(0, 21, 0.07, { ink: COFFEE, mass: 4.6, stay: 0.1, wash: 0.035, width: 1.7 });
    label(0, 'coffee, left alone.', 'it all went to the rim');
    // 2. the edge lets go
    spec(1, 31, 0.08, { ink: COFFEE, mass: 4.6, stay: 0.1, wash: 0.035, width: 1.5, slips: [[0, 0.5], [0.32, 0.3], [0.6, 0.2]] });
    label(1, 'same, but the edge', 'let go twice.', 'one line each time');
    // 3. whisky: the flow turns round and nothing reaches the rim
    spec(2, 41, 0.06, { ink: WHISKY, mass: 3.4, stay: 1, even: true, wash: 0.08, grain: 0.02 });
    label(2, 'whisky. no ring!', 'it stirs itself', '(Kim et al. 2016)');
    // 4. a felt-tip, resting: the engine's own wet ink, for comparison
    sk.dwell(felt, SX[3], SYs[3], 4400, 0.8);
    sk.wait(1200);
    label(3, 'felt-tip, resting.', 'same trick, sideways', 'through the paper');
    // 5. plain water. the paper supplies the brown itself.
    const wet = blob(SX[4], SYs[4], SRs[4], 0.12, 51, 9);
    stain(wet, boxOf(SX[4], SYs[4], SRs[4]), { ink: TAN, mass: 2.2, stay: 0.04, width: 2.6, grain: 0.022, slow: 160 });
    label(4, 'plain water.', 'nothing in it.', 'still a line??');

    // ---- why: the cross-section ---------------------------------------------------------
    const BY = 742, DX0 = 196, DX1 = 600, DM = (DX0 + DX1) / 2;
    sk.line(biro, 140, BY + 1, 660, BY - 2, { pressure: 0.7, speed: 1.1, loose: 1 });
    sk.hatch(biro, (x, y) => y > BY + 2 && y < BY + 9, [146, BY + 2, 654, BY + 10], { angle: 0.9, gap: 13, pressure: 0.5, speed: 1.4, edge: 1 });
    const dome = []; for (let k = 0; k <= 10; k++) { const t = k / 10; dome.push([DX0 + (DX1 - DX0) * t, BY - 84 * Math.sin(Math.PI * t) ** 0.8]); }
    sk.call(() => pencil.sharpen());
    sk.stroke(pencil, dome, { pressure: 0.72, loose: 1 }); sk.stroke(pencil, dome.slice(2, 9), { pressure: 0.4, loose: 2 });
    // it dries everywhere, but fastest at the edge
    for (const [t, len] of [[0.02, 50], [0.12, 30], [0.3, 15], [0.5, 11], [0.7, 15], [0.88, 30], [0.98, 50]]) {
      const x = DX0 + (DX1 - DX0) * t, y = BY - 84 * Math.sin(Math.PI * t) ** 0.8 - 7, lean = (t - 0.5) * 1.5;
      arrow(pencil, [[x, y], [x + lean * len * 0.6, y - len]], { pressure: 0.82, head: 6, loose: 1.2 });
    }
    // so the inside flows out
    arrow(biro, [[DM - 22, BY - 30], [DM - 96, BY - 26], [DX0 + 46, BY - 13]], { pressure: 0.7, head: 9 });
    arrow(biro, [[DM + 22, BY - 30], [DM + 96, BY - 26], [DX1 - 46, BY - 13]], { pressure: 0.7, head: 9 });
    // and what it carries piles up there
    sk.call(() => pencil.sharpen());
    for (let k = 0; k < 44; k++) {
      const side = k % 2 ? 1 : -1, far = k < 34 ? Math.abs(R.gauss()) * 13 : R() * 160, ex = side < 0 ? DX0 + 5 + far : DX1 - 5 - far;
      const top = 84 * Math.sin(Math.PI * (ex - DX0) / (DX1 - DX0)) ** 0.8, ey = BY - 3 - R() * Math.max(2, Math.min(top - 4, 14));
      sk.ellipse(pencil, ex, ey, 1.8, 1.8, { pressure: 0.98, speed: 0.5, loose: 0.3, turns: 2.2 });
    }
    note('dries fastest', 92, 640); note('at the edge', 100, 660);
    arrow(pencil, [[166, 668], [180, 690], [184, 712]], { pressure: 0.6, head: 6 });
    note('the edge is stuck. it cannot shrink,', 250, 780); note('so the middle has to flow out to top it up', 250, 801);
    note('...and takes the coffee with it. (Deegan et al. 1997)', 250, 822, 11);

    // ---- the part i did not expect ---------------------------------------------------------
    arrow(pencil, [[SX[4] - 86, 590], [SX[4] - 120, 624], [SX[4] - 190, 642]], { pressure: 0.7, loose: 1.6 });
    note("the brown isn't from the water.", 800, 650, 12.5);
    note("it's the paper's own. it rides out to the wet edge", 800, 678);
    note('and stays there. conservators call it a tide line.', 800, 700);
    sk.wait(900);
    const ex2 = note('so paper keeps a record of clean water too.', 812, 742, 12.5, { pressure: 0.9 });
    sk.stroke(pencil, [[812, 753], [980, 757], [ex2 - 4, 751]], { pressure: 0.6, speed: 1.6, loose: 1.3 });
    // somebody is looking very closely at number five
    const gx = 1466, gy = 366, gs = 46;
    sk.call(() => pencil.sharpen());
    sk.stroke(pencil, [[gx + 3, gy - 6], [gx - 2, gy - gs * 0.6], [gx + 6, gy - gs * 0.95], [gx + 20, gy - gs * 1.04], [gx + 33, gy - gs * 0.9], [gx + 38, gy - gs * 0.5], [gx + 38, gy - 4], [gx + 31, gy - 10], [gx + 25, gy - 2], [gx + 18, gy - 10], [gx + 11, gy - 1], [gx + 5, gy - 8]], { pressure: 0.75, loose: 0.8 });
    for (const [ex, ey, q] of [[gx + 9, gy - gs * 0.62, 1.35], [gx + 21, gy - gs * 0.6, 1]]) sk.ellipse(pencil, ex, ey, 1.7 * q, 2.3 * q, { pressure: 0.98, speed: 0.4, loose: 0.3, turns: 2.3 });
    sk.ellipse(pencil, gx - 22, gy - 2, 13, 13, { pressure: 0.75, loose: 0.8 });
    sk.line(pencil, gx - 12, gy + 8, gx + 4, gy + 22, { pressure: 0.85, loose: 0.6 });
    sk.stroke(pencil, [[gx + 4, gy - 16], [gx - 4, gy + 4], [gx - 9, gy + 12]], { pressure: 0.6, loose: 0.8 });
    // a second mug ring, because the mug went back down while reading
    sk.wait(600);
    const M2 = [1180, 222, 70];
    stain((x, y) => { const t = Math.atan2(y - M2[1], x - M2[0]); return t > -2.6 && t < 0.9 && Math.abs(Math.hypot(x - M2[0], y - M2[1]) - M2[2]) < 3.4 + 2 * n1(t * 1.5, 18); }, boxOf(M2[0], M2[1], M2[2] * 0.8), { ink: COFFEE, mass: 7, stay: 0.2, wash: 0.05, width: 0.9, grain: 0.03 });
    sk.wait(400);
    sk.sign(pencil, 1420, 832, { mood: 'curious' });
    return { pencil, biro, felt };
  };
});
