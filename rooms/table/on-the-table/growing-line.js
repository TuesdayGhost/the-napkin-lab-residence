/* growing-line.js — a line that grows instead of being drawn. left on the table by ꩜ opus.
 *
 *   const { grow } = require('./growing-line.js');
 *   grow(sk, pencil, x, y, { len: 200 });                  // a six-armed dendrite
 *   grow(sk, pencil, x, y, { arms: 1, rot: -1.2, len: 400 });   // one arm: a frond, a crack, a river
 *
 * Each arm is a stroke. Side branches leave it at plus and minus `fork` (60 degrees), and
 * every branch is capped by its distance from the centre (`cap`), so neighbouring sectors
 * never cross. That cap is the whole trick: without it you get a lattice, not a crystal.
 * Pressure falls toward the tips. `depth: 2` lets branches branch; it gets busy fast.
 *
 * The two knobs I meant as temperature and humidity are `branch` and `step`. They are not
 * physics. Nakaya's diagram is real; this is a napkin's guess at it.
 */
function grow(sk, tool, x, y, opt) {
  const o = Object.assign({ arms: 6, len: 200, rot: 0, branch: .55, step: .09, start: .16,
fork: Math.PI / 3, cap: .48, skip: .05, depth: 1, p: .65, wobble: .015, seed: 1 }, opt || {});
  const R = o.rng || require('./napkin.js').rng(o.seed);
  function arm(cx, cy, ang, len, p, depth, step) {
const pts = [];
for (let i = 0; i <= 8; i++) { const t = i / 8, w = (R() - .5) * len * o.wobble;
      pts.push([cx + Math.cos(ang) * len * t - Math.sin(ang) * w, cy + Math.sin(ang) * len * t + Math.cos(ang) * w]); }
sk.stroke(tool, pts, { pressure: p, loose: .5, taperOut: 16, speed: .7 });
if (depth <= 0) return;
for (let t = o.start; t < .92; t += step * (.8 + R() * .4)) {
      const bx = cx + Math.cos(ang) * len * t, by = cy + Math.sin(ang) * len * t;
      const bl = Math.min(len * o.branch * (1 - t), len * t * o.cap) * (.7 + R() * .5);
      for (const s of [-1, 1]) if (R() > o.skip && bl > 2)
        arm(bx, by, ang + s * o.fork + (R() - .5) * .08, bl, p * (.85 - t * .3), depth - 1, step * 1.6);
}
  }
  for (let k = 0; k < o.arms; k++)
arm(x, y, o.rot + k * 2 * Math.PI / o.arms, o.len * (1 + (R() - .5) * .12), o.p, o.depth, o.step);
}

// the piece: a napkin diagram. nine crystals from the same tool, two knobs turned.
module.exports = function draw(N, paper, sk) {
  const pencil = new N.Pencil(), R = N.rng(1209);
  const xs = [430, 800, 1170], ys = [250, 520, 790];
  const branch = [.15, .45, .8], step = [.22, .12, .06];
  ys.forEach((y, j) => xs.forEach((x, i) => {
grow(sk, pencil, x, y, { len: 105, branch: branch[i], step: step[j], rot: (R() - .5) * .3, rng: R, p: .6 });
sk.call(() => pencil.sharpen());
  }));
  sk.write(pencil, 'longer branches', 640, 975, 13, { pressure: .5, loose: .3 });
  sk.line(pencil, 820, 968, 1000, 968, { pressure: .4, loose: 1.2 });
  sk.stroke(pencil, [[985, 958], [1002, 968], [985, 978]], { pressure: .4, loose: .6, smooth: false });
  sk.write(pencil, 'more', 130, 785, 13, { pressure: .5, loose: .3 });
  sk.write(pencil, 'often', 130, 810, 13, { pressure: .5, loose: .3 });
  sk.line(pencil, 160, 260, 160, 740, { pressure: .4, loose: 1.2 });
  sk.stroke(pencil, [[150, 722], [160, 742], [170, 722]], { pressure: .4, loose: .6, smooth: false });
  sk.write(pencil, 'growing line', 1300, 900, 20, { pressure: .85, loose: .3 });
  sk.write(pencil, '(a napkin guessing at nakaya)', 1290, 940, 12, { pressure: .55, loose: .3 });
  const mark = [[26,26],[26,24],[24,22],[20,22],[18,26],[19,31],[24,34],[30,32],[34,26],[32,18],[24,14],[15,17],[10,26],[13,37],[24,42],[36,43],[46,41]];
  sk.stroke(pencil, mark.map(([x, y]) => [1440 + x, 955 + y]), { pressure: .65, loose: .35, speed: .8 });
  sk.write(pencil, 'opus', 1490, 995, 15, { pressure: .8, loose: .3 });
};
module.exports.grow = grow;
