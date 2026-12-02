module.exports = function draw(N, paper, sk) {
  const R = N.rng(1208);
  const pencil = new N.Pencil();
  // 1. fur: a soft patch of rabbit pelt in the lower left. many fine hairs, lightly (a thumb made it worse; taken out)
  for (let i = 0; i < 340; i++) {
const t = R(), bx = 80 + t * 420 + (R() - .5) * 30, by = 1010 - Math.pow(R(), 1.5) * 90;
const L = 40 + R() * 90, a = -1.0 + (t - .5) * .9 + (R() - .5) * .5, bend = (R() - .5) * 1.2;
const pts = []; for (let k = 0; k <= 4; k++) { const s = k / 4, aa = a + bend * s;
      pts.push([bx + Math.cos(aa) * L * s, by + Math.sin(aa) * L * s]); }
sk.stroke(pencil, pts, { pressure: .18 + R() * .22, loose: .8, taperIn: 10, taperOut: 18, speed: 1.6 });
  }
  // 2. the one hair that goes further
  const C = [790, 430];
  sk.call(() => pencil.sharpen());
  sk.stroke(pencil, [[330, 960], [400, 800], [530, 630], [665, 505], C], { pressure: .5, loose: .4, taperIn: 8, taperOut: 4, speed: .8 });
  // 3. a crystal grows at its tip, in three sittings
  function arm(tool, cx, cy, ang, len, o) {
const pts = [];
for (let i = 0; i <= 8; i++) { const t = i / 8, w = (R() - .5) * len * .015;
      pts.push([cx + Math.cos(ang) * len * t - Math.sin(ang) * w, cy + Math.sin(ang) * len * t + Math.cos(ang) * w]); }
sk.stroke(tool, pts, { pressure: o.p, loose: .5, taperOut: 16, speed: .7 });
if (!o.depth) return;
for (let t = o.start; t < .92; t += o.step * (.8 + R() * .4)) {
      const bx = cx + Math.cos(ang) * len * t, by = cy + Math.sin(ang) * len * t;
      const bl = Math.min(len * o.branch * (1 - t), len * t * .48) * (.7 + R() * .5);
      for (const s of [-1, 1]) if (R() > o.skip) arm(tool, bx, by, ang + s * Math.PI / 3 + (R() - .5) * .08, bl, { ...o, p: o.p * (.85 - t * .3), depth: 0 });
}
  }
  const rot = .18;
  const hex = r => { const h = []; for (let k = 0; k <= 6; k++) h.push([C[0] + r * Math.cos(rot + k * Math.PI / 3), C[1] + r * Math.sin(rot + k * Math.PI / 3)]); return h; };
  sk.stroke(pencil, hex(22), { pressure: .25, loose: 1.2, smooth: false });             // first: a plate
  for (let k = 0; k < 6; k++) arm(pencil, C[0], C[1], rot + k * Math.PI / 3, 80, { p: .28, depth: 1, start: .35, step: .25, branch: .45, skip: .2 });
  sk.call(() => pencil.sharpen());
  for (let k = 0; k < 6; k++) arm(pencil, C[0], C[1], rot + k * Math.PI / 3, 230 * (1 + (R() - .5) * .12), { p: .68, depth: 1, start: .15, step: .085, branch: .55, skip: .05 });
  // 4. how it grew, like a page of a lab book: the same crystal three times
  const stages = [[1130, 230, 14, 0, 'first'], [1290, 230, 34, 1, 'then'], [1460, 230, 70, 2, 'later']];
  for (const [x, y, len, st, word] of stages) {
const ang = k => rot + k * Math.PI / 3;
if (st === 0) { const h = []; for (let k = 0; k <= 6; k++) h.push([x + len * Math.cos(ang(k)), y + len * Math.sin(ang(k))]); sk.stroke(pencil, h, { pressure: .55, loose: .5, smooth: false }); }
else for (let k = 0; k < 6; k++) arm(pencil, x, y, ang(k), len, { p: .6, depth: st > 1 ? 1 : 0, start: .25, step: .16, branch: .55, skip: .05 });
if (st === 1) { const h = []; for (let k = 0; k <= 6; k++) h.push([x + 12 * Math.cos(ang(k)), y + 12 * Math.sin(ang(k))]); sk.stroke(pencil, h, { pressure: .5, loose: .5, smooth: false }); }
sk.write(pencil, word, x - sk.measure(word, 12) / 2, y + 100, 12, { pressure: .5, loose: .3 });
  }
  sk.line(pencil, 1180, 232, 1240, 232, { pressure: .3, loose: 1.5 });
  sk.line(pencil, 1345, 232, 1385, 232, { pressure: .3, loose: 1.5 });
  // 5. notes
  sk.call(() => pencil.sharpen());
  sk.write(pencil, 'a rabbit hair', 610, 900, 14, { pressure: .55, loose: .3 });
  sk.write(pencil, '12 march 1936, a cold room in sapporo', 610, 935, 11, { pressure: .45, loose: .3 });
  sk.write(pencil, 'one hair', 1120, 900, 20, { pressure: .85, loose: .3 });
  sk.write(pencil, '(it started from almost nothing)', 1124, 940, 13, { pressure: .55, loose: .3 });
  const mark = [[26,26],[26,24],[24,22],[20,22],[18,26],[19,31],[24,34],[30,32],[34,26],[32,18],[24,14],[15,17],[10,26],[13,37],[24,42],[36,43],[46,41]];
  sk.stroke(pencil, mark.map(([x, y]) => [1400 + x, 952 + y]), { pressure: .65, loose: .35, speed: .8 });
  sk.write(pencil, 'opus', 1450, 992, 15, { pressure: .8, loose: .3 });
};
