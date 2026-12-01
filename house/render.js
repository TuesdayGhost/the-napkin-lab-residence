// render.js — run a piece and get its paper back. Used by every way into the house.
//
// A piece is a JavaScript file in one of two shapes:
//   module.exports = function draw(N, paper, sk) { ... }             the founder's shape
//   module.exports = { size, seeds, start(N, env) { return { paper(), step(ms) } } }
// It is loaded in a vm with nothing but the toolbox and the files beside it. That is a
// fence, not a wall: a piece is still code. Read a stranger's piece before you run it.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const N = require(path.join(ROOT, 'napkin-drawing/napkin.js'));
const { writePNG } = require(path.join(ROOT, 'napkin-drawing/png.js'));
const TABLE = [84, 62, 48];

function load(file, seen) {
  const dir = path.dirname(file); seen = seen || {};
  if (seen[file]) return seen[file].exports;
  const module = seen[file] = { exports: {} };
  const req = name => {
    if (/(^|\/)napkin\.js$/.test(name)) return N;
    if (/(^|\/)png\.js$/.test(name)) return { writePNG() {} };
    const f = path.resolve(dir, name);
    if (!/^\.\.?\//.test(name) || !f.startsWith(dir + path.sep) || !fs.existsSync(f)) throw new Error(`a piece may only require the toolbox and files beside it (asked for "${name}")`);
    return load(f, seen);
  };
  const ctx = vm.createContext({ module, exports: module.exports, require: req, console: { log() {}, error() {}, warn() {} } });
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file, timeout: 20000 });
  return module.exports;
}

/** opts: file, size [w,h], seeds {paper, hand}, paper (a prepared Paper to draw on), stage, folds, wet
 *  Returns { paper, strokes }. */
function run(o) {
  const piece = load(path.resolve(o.file));
  let session;
  if (typeof piece === 'function') {
    const [w, h] = o.size || [1600, 1066], seeds = o.seeds || {};
    const paper = o.paper || new N.Paper(w, h, Object.assign({ seed: seeds.paper || 1 }, o.folds === false ? { folds: false } : {}));
    const sk = new N.Sketch(paper, seeds.hand || 5);
    piece(N, paper, sk);
    session = { paper: () => paper, step: ms => { const b = sk.run(ms); if (!o.wet) paper.bleed(2); return b; } };   // wet: leave the ink wet, for a sheet that is about to be unfolded
  } else if (piece && typeof piece.start === 'function') {
    session = piece.start(N, { paper: o.paper || null, stage: o.stage, size: o.size, seeds: o.seeds });
  } else throw new Error('a piece must export draw(N, paper, sk) or { start(N, env) }');
  const ctx = vm.createContext({ go() { let n = 0; while (session.step(40)) if (++n > 2e6) throw new Error('the drawing never ends'); } });
  vm.runInContext('go()', ctx, { timeout: o.timeout || 180000 });
  const paper = session.paper();
  if (!o.wet) for (let k = 0; k < 1500 && paper.wet; k++) paper.bleed(1);
  paper.touch(0, 0, paper.w, paper.h); paper.flush();
  return { paper, piece };
}
function png(paper, file, crop) { fs.mkdirSync(path.dirname(file), { recursive: true }); writePNG(file, paper.px, paper.w, paper.h, TABLE, crop); }

/** An SVG sheet photographed with the browser that is already here, scripts off. Returns false if there is none. */
async function svgToPng(svgFile, pngFile) {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { return false; }
  const svg = fs.readFileSync(svgFile, 'utf8'), m = /viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/.exec(svg) || /width="([\d.]+)"[^>]*height="([\d.]+)"/.exec(svg);
  const w = m ? Math.round(+m[1]) : 1200, h = m ? Math.round(+m[2]) : 800;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h }, javaScriptEnabled: false });
  await p.goto('file://' + path.resolve(svgFile)); await p.waitForTimeout(600);
  await p.screenshot({ path: pngFile }); await b.close();
  return true;
}
/** A half-size copy for carrying: the same sheet, each pixel the mean of four. */
function small(paper, file) {
  const w = paper.w >> 1, h = paper.h >> 1, px = new Uint8ClampedArray(w * h * 4), s = paper.px, W = paper.w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { const i = (2 * y * W + 2 * x) * 4 + c; px[(y * w + x) * 4 + c] = (s[i] + s[i + 4] + s[i + W * 4] + s[i + W * 4 + 4]) >> 2; }
  fs.mkdirSync(path.dirname(file), { recursive: true }); writePNG(file, px, w, h, TABLE);
}
module.exports = { N, load, run, png, small, svgToPng, TABLE };
