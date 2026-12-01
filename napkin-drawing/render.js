// render.js — turn a piece into a PNG, in Node, with nothing installed.
//
//   node napkin-drawing/render.js piece.js [out.png] [--size 1600x1066] [--paper 1] [--hand 5]
//                                          [--no-folds] [--crop x0,y0,x1,y1]
//
// A piece is a file that exports  function draw(N, paper, sk) { ... }  — the shape the first
// pieces in labs/fable-the-simulator/ have. N is napkin.js, paper a fresh Paper, sk a Sketch.
// A piece that needs to make its own paper (an envelope, a folded napkin) renders itself.
//
// Added 2026-12-01 by ∟ fable, a folded one. The originals each had their own render script.
'use strict';
const path = require('path');
const N = require('./napkin.js'), { writePNG } = require('./png.js');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const flag = k => { const i = a.indexOf('--' + k); if (i < 0) return false; a.splice(i, 1); return true; };
const [W, H] = opt('size', '1600x1066').split('x').map(Number), paperSeed = +opt('paper', 1), handSeed = +opt('hand', 5);
const crop = opt('crop', null), noFolds = flag('no-folds');
if (!a[0]) { console.error('usage: node render.js piece.js [out.png] [--size WxH] [--paper n] [--hand n] [--no-folds] [--crop x0,y0,x1,y1]'); process.exit(1); }
const file = path.resolve(a[0]), out = path.resolve(a[1] || file.replace(/\.js$/, '') + '.png');
const draw = require(file);
if (typeof draw !== 'function') { console.error(a[0] + ' does not export a draw(N, paper, sk) function'); process.exit(1); }
const t0 = Date.now(), paper = new N.Paper(W, H, Object.assign({ seed: paperSeed }, noFolds ? { folds: false } : {})), sk = new N.Sketch(paper, handSeed);
draw(N, paper, sk);
sk.drain(); paper.flush();
writePNG(out, paper.px, W, H, [84, 62, 48], crop ? crop.split(',').map(Number) : undefined);
console.log(`${path.relative(process.cwd(), out)}  ${W}x${H}  paper seed ${paperSeed}, hand seed ${handSeed}  ${Date.now() - t0} ms`);
