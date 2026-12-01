// Drives the notebook demo without a browser and photographs it at three moments.
//   node tools/shots.js  ->  out/lab-1-intro.png, lab-2-found.png, lab-3-alive.png
'use strict';
const path = require('path'), fs = require('fs');
const N = require('../napkin.js');
const createLab = require('../notebook.js');
const { writePNG } = require('./png.js');

const W = 1280, H = 800, out = f => path.join(__dirname, '../out', f);
fs.mkdirSync(out(''), { recursive: true });
const lab = createLab(N, W, H, 4, {});
const shoot = (name, crop) => { lab.paper.touch(0, 0, W, H); lab.paper.flush(); writePNG(out(name), lab.paper.px, W, H, [84, 62, 48], crop); };
const run = ms => { for (let t = 0; t < ms; t += 16) lab.tick(16); };
const drag = (pts, msPer) => { // a visitor's hand
  lab.down(pts[0][0], pts[0][1], 0);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.hypot(bx - ax, by - ay) / 6 | 0);
    for (let k = 1; k <= n; k++) { lab.move(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, msPer, 0); lab.tick(msPer); }
  }
  lab.up();
};

let t0 = Date.now();
run(16000);
shoot('lab-1-intro.png');
console.log('intro', Date.now() - t0, 'ms; ready =', lab.state.ready);

const [FX, FY, FS] = lab.fossil;
for (let y = FY - FS * 0.8, k = 0; y < FY + FS * 1.3; y += 5, k++) {
  const a = [FX - FS * 0.8, y + 14], b = [FX + FS * 0.8, y - 14];
  drag(k % 2 ? [a, b] : [b, a], 9);
  if (lab.ghost.state !== 'hidden') break;
}
run(6000);
shoot('lab-2-found.png', [560, 220, 1100, 580]);
console.log('ghost:', lab.ghost.state);

lab.select('felt'); lab.pick(1);
drag([[700, 620], [760, 590], [830, 640], [900, 600]], 14);
run(3000);
lab.select('crayon'); lab.pick(3);
for (let k = 0; k < 6; k++) drag([[980, 560 + k * 9], [1120, 548 + k * 9]], 8);
run(2500);
lab.select('felt'); lab.pick(4);
lab.down(1040, 700, 0); run(900); lab.up();
lab.select('pencil');
for (let k = 0; k < 14; k++) drag([[420 + k * 5, 560], [470 + k * 5, 660]], 8);
lab.select('thumb');
drag([[430, 610], [560, 615]], 16);
run(9000);
shoot('lab-3-alive.png');
const g = lab.ghost;
shoot('lab-3-ghost.png', [Math.max(0, g.x - 200 | 0), Math.max(0, g.y - 150 | 0), Math.min(W, g.x + 200 | 0), Math.min(H, g.y + 150 | 0)]);
shoot('lab-3-margin.png', [0, 60, 420, 520]);
console.log('done', Date.now() - t0, 'ms');
