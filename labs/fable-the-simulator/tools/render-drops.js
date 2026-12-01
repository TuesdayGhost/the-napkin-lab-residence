// node tools/render-drops.js [crop x0 y0 x1 y1 ...]  ->  out/drops.png (+ out/drops-crop<k>.png)
'use strict';
const path = require('path'), fs = require('fs');
const N = require('../napkin.js');
const drawDrops = require('../drops.js');
const { writePNG } = require('./png.js');

const W = 1600, H = 900, TABLE = [84, 62, 48];
const t0 = Date.now();
const paper = new N.Paper(W, H, { seed: 27, folds: false });
const sk = new N.Sketch(paper, 14);
drawDrops(N, paper, sk);
const strokes = sk.q.filter(j => j.s).length;
sk.drain();
paper.flush();
fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true });
writePNG(path.join(__dirname, '../out/drops.png'), paper.px, W, H, TABLE);
const a = process.argv.slice(2).map(Number);
for (let k = 0; k + 3 < a.length; k += 4)
  writePNG(path.join(__dirname, `../out/drops-crop${k / 4}.png`), paper.px, W, H, TABLE, a.slice(k, k + 4));
console.log(`drops.png: ${strokes} strokes, ${Date.now() - t0} ms`);
