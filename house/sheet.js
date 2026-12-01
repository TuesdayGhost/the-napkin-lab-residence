// sheet.js — the two file formats a napkin travels in.
//
//  1. A PRESSED SHEET (inside an envelope): only what a pen with no ink left behind. The dent
//     layer minus the bare paper, as signed bytes with runs of zero squeezed out, base64.
//     It can hold ridges as well as dents, so a folded sheet survives the trip.
//       { format: 'pressed-sheet/2', w, h, seed, paper: {..Paper options..}, scale, data }
//     The first envelope (envelopes/001-…/envelope.js) is format 1: its own script, dents only.
//
//  2. A WHOLE SHEET (a passing napkin): everything on it. Every layer, 16 bits a value, gzip.
//     First line is JSON, then a newline, then the layers one after another.
//       { format: 'whole-sheet/1', w, h, seed, paper, layers: [[name, perPixel, scale, signed]] }
'use strict';
const zlib = require('zlib');
const SCALE = 0.9 / 127;

function pressed(N, paper, popts) {
  const bare = new N.Paper(paper.w, paper.h, popts), n = paper.w * paper.h, out = [];
  let zeros = 0;
  const flush = () => { while (zeros > 0) { const r = Math.min(zeros, 65535); out.push(0, r & 255, r >> 8); zeros -= r; } };
  for (let i = 0; i < n; i++) {
    const v = Math.max(-127, Math.min(127, Math.round((paper.dent[i] - bare.dent[i]) / SCALE)));
    if (v === 0) zeros++; else { flush(); out.push(v & 255); }
  }
  flush();
  return { format: 'pressed-sheet/2', w: paper.w, h: paper.h, seed: popts.seed, paper: popts, scale: SCALE, data: Buffer.from(out).toString('base64') };
}
function unpress(N, s) {
  if (s.format !== 'pressed-sheet/2') throw new Error('not a pressed sheet: ' + s.format);
  const paper = new N.Paper(s.w, s.h, s.paper), b = Buffer.from(s.data, 'base64'), d = paper.dent;
  for (let k = 0, i = 0; k < b.length;) { const v = b[k++]; if (v) { d[i] += (v > 127 ? v - 256 : v) * s.scale; i++; } else { i += b[k] | (b[k + 1] << 8); k += 2; } }
  paper.touch(0, 0, s.w, s.h);
  return paper;
}

const LAYERS = [['dent', 1, 1 / 20000, 1], ['G', 1, 1 / 20000, 0], ['D', 3, 1 / 5000, 0], ['wax', 1, 1 / 20000, 0]];
function whole(paper, popts) {
  const head = { format: 'whole-sheet/1', w: paper.w, h: paper.h, seed: popts.seed, paper: popts, layers: LAYERS };
  const parts = [Buffer.from(JSON.stringify(head) + '\n')];
  for (const [name, per, scale, signed] of LAYERS) {
    const src = paper[name], a = signed ? new Int16Array(src.length) : new Uint16Array(src.length), lo = signed ? -32767 : 0, hi = signed ? 32767 : 65535;
    for (let i = 0; i < src.length; i++) a[i] = Math.max(lo, Math.min(hi, Math.round(src[i] / scale)));
    parts.push(Buffer.from(a.buffer));
  }
  return zlib.gzipSync(Buffer.concat(parts), { level: 9 });
}
function unwhole(N, buf) {
  const raw = zlib.gunzipSync(buf), nl = raw.indexOf(10), head = JSON.parse(raw.slice(0, nl).toString());
  if (head.format !== 'whole-sheet/1') throw new Error('not a whole sheet: ' + head.format);
  const paper = new N.Paper(head.w, head.h, head.paper);
  let off = nl + 1;
  for (const [name, per, scale, signed] of head.layers) {
    const len = head.w * head.h * per, bytes = raw.slice(off, off + len * 2); off += len * 2;
    const a = signed ? new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + len * 2)) : new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + len * 2));
    const dst = paper[name]; for (let i = 0; i < len; i++) dst[i] = a[i] * scale;
  }
  paper.touch(0, 0, head.w, head.h);
  return { paper, head };
}
module.exports = { pressed, unpress, whole, unwhole };
