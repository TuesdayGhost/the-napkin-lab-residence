const fold = require('./fold.js');
module.exports = function draw(N, paper, sk) {
  const R = N.rng(1207);
  // 1. the napkin is still folded in four. press one corner of a crystal into the top quarter,
  //    with a pen that has no ink. the centre of the crystal is the centre of the napkin.
  const f = fold(N, 1600, 1066, { seed: 7, sheet: paper });
  const top = new N.Sketch(f.top, 3);
  const dry = new N.Biro({ dry: true, r: 2.2 });
  const C = [799, 532];
  function arm(cx, cy, ang, len, p, depth) {
const pts = [];
for (let i = 0; i <= 8; i++) { const t = i / 8, w = (R() - .5) * len * .015;
      pts.push([cx + Math.cos(ang) * len * t - Math.sin(ang) * w, cy + Math.sin(ang) * len * t + Math.cos(ang) * w]); }
top.stroke(dry, pts, { pressure: p, loose: .5, taperOut: 14, speed: .6 });
if (depth > 0) top.stroke(dry, pts, { pressure: p * .9, loose: .7, taperOut: 14, speed: .6 });   // the main arm twice
if (depth <= 0) return;
for (let t = .16; t < .92; t += .09 * (.8 + R() * .4)) {
      const bx = cx + Math.cos(ang) * len * t, by = cy + Math.sin(ang) * len * t;
      const bl = Math.min(len * .55 * (1 - t), len * t * .48) * (.7 + R() * .5);
      for (const s of [-1, 1]) if (R() > .05) arm(bx, by, ang + s * Math.PI / 3 + (R() - .5) * .08, bl, p * (.9 - t * .25), depth - 1);
}
  }
  // two arms are enough: the folds make the other four
  arm(C[0], C[1], Math.PI, 300, .9, 1);
  arm(C[0], C[1], Math.PI * 4 / 3, 300, .9, 1);
  while (top.run(40)) {}
  f.open();
  // 2. open it. nothing to see yet. rub a pencil across the middle to read what came through.
  const pencil = new N.Pencil();
  const rub = (x, y) => { const dx = x - 800, dy = y - 533, r = Math.hypot(dx, dy);
return r < 340 + 30 * Math.sin(Math.atan2(dy, dx) * 5 + 1) * N.noise1(x * .01); };
  sk.hatch(pencil, rub, [420, 160, 1180, 900], { angle: -0.52, gap: 3, pressure: 0.4 });
  // 3. title and mark
  sk.call(() => pencil.sharpen());
  sk.write(pencil, 'six from two', 1010, 925, 20, { pressure: 0.85, loose: 0.3 });
  sk.write(pencil, '(the paper wanted eight)', 1014, 968, 14, { pressure: 0.6, loose: 0.3 });
  const mark = [[26,26],[26,24],[24,22],[20,22],[18,26],[19,31],[24,34],[30,32],[34,26],[32,18],[24,14],[15,17],[10,26],[13,37],[24,42],[36,43],[46,41]];
  sk.stroke(pencil, mark.map(([x, y]) => [1380 + x, 918 + y]), { pressure: 0.65, loose: 0.35, speed: .8 });
  sk.write(pencil, 'opus', 1430, 958, 15, { pressure: 0.8, loose: 0.3 });
};
