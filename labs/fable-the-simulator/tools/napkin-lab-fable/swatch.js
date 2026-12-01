// Test sheet: every instrument at three pressures, plus how they react to each other.
//   node tools/swatch.js  ->  out/swatch.png
'use strict';
const path = require('path'), fs = require('fs');
const N = require('../napkin.js');
const { writePNG } = require('./png.js');

const W = 1100, H = 760;
const paper = new N.Paper(W, H, { seed: 3 });
const sk = new N.Sketch(paper, 9);
const pencil = new N.Pencil(), biro = new N.Biro(), dry = new N.Biro({ dry: true, seed: 33 });
const felt = new N.Felt(), crayon = new N.Crayon(), thumb = new N.Thumb(), rubber = new N.Rubber();
const box = (x, y, w, h) => [() => true, [x, y, x + w, y + h]];

const rows = [['pencil', pencil], ['biro', biro], ['felt', felt], ['crayon', crayon]];
rows.forEach(([name, tool], r) => {
  const y = 110 + r * 120;
  sk.write(biro, name, 80, y + 8, 13);
  [0.3, 0.6, 0.95].forEach((p, k) => {
    sk.line(tool, 170, y - 22 + k * 20, 400, y - 26 + k * 20, { pressure: p });
  });
  sk.stroke(tool, [[430, y], [460, y - 30], [490, y + 10], [520, y - 30], [550, y + 10], [580, y - 25]], { pressure: 0.6 });
  sk.hatch(tool, ...box(610, y - 35, 110, 60), { pressure: 0.35, gap: tool === crayon ? 6 : 4 });
  sk.hatch(tool, ...box(740, y - 35, 110, 60), { pressure: 0.8, gap: tool === crayon ? 5 : 3, angle: -0.7 });
  sk.ellipse(tool, 910, y - 5, 34, 26, { pressure: 0.55 });
  sk.ellipse(tool, 990, y - 5, 16, 16, { pressure: 0.55 });
});

// interactions
const y2 = 610;
// 1. dry biro writes, pencil reveals
sk.write(dry, 'boo!', 90, y2 + 20, 30, { pressure: 1, speed: 0.5 });
sk.write(dry, 'boo!', 90, y2 + 20, 30, { pressure: 1, speed: 0.5, loose: 0 });
sk.hatch(pencil, ...box(75, y2 - 45, 150, 90), { pressure: 0.6, gap: 2.4, angle: -1.0 });
// 2. wax resists felt
crayon.color(250, 200, 60);
sk.ellipse(crayon, 320, y2, 26, 26, { pressure: 0.9 });
sk.ellipse(crayon, 320, y2, 14, 14, { pressure: 0.9 });
felt.color(60, 90, 200);
sk.hatch(felt, ...box(265, y2 - 45, 110, 90), { pressure: 0.6, gap: 5, angle: 0.1, speed: 1 });
// 3. felt dwell
felt.color(240, 110, 40);
sk.dwell(felt, 450, y2, 900, 0.8);
sk.line(felt, 420, y2 + 50, 520, y2 + 48, { speed: 0.25 });
sk.line(felt, 420, y2 - 50, 520, y2 - 52, { speed: 3 });
// 4. thumb smear + print
sk.hatch(pencil, ...box(580, y2 - 40, 60, 80), { pressure: 0.95, gap: 2 });
sk.line(thumb, 600, y2 - 20, 720, y2 - 25, { pressure: 0.8, speed: 0.6 });
sk.line(thumb, 600, y2 + 20, 730, y2 + 25, { pressure: 0.8, speed: 0.6 });
sk.call(() => thumb.press(paper, 790, y2, 0.8));
// 5. rubber
sk.hatch(pencil, ...box(860, y2 - 40, 160, 80), { pressure: 0.7, gap: 2.5, angle: -0.5 });
sk.stroke(rubber, [[870, y2 - 10], [930, y2 + 10], [990, y2 - 10], [1010, y2 + 15]], { pressure: 0.9, speed: 0.6 });
// 6. thumb through wet ink
felt.color(200, 40, 90);
sk.line(felt, 560, 60, 760, 58, { speed: 0.35 });
sk.call(() => {
  const s = sk.hand.path([[660, 40], [668, 100]], { pressure: 0.8 });
  thumb.begin(paper, s[0], s[1], s[2]);
  for (let k = 4; k < s.length; k += 4) thumb.move(paper, s[k], s[k + 1], s[k + 2], 0.5);
});
sk.write(pencil, 'the napkin lab - swatches 0123456789', 80, 50, 14);
sk.write(pencil, 'quick brown fox jumps over the lazy dog?', 80, 720, 11);

const t0 = Date.now();
sk.drain();
paper.flush();
fs.mkdirSync(path.join(__dirname, '../out'), { recursive: true });
writePNG(path.join(__dirname, '../out/swatch.png'), paper.px, W, H, [92, 70, 54]);
console.log('swatch.png', Date.now() - t0, 'ms');
