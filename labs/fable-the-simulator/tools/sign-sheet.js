// node tools/sign-sheet.js  ->  out/signatures.png : the same hand, in different moods and tools
'use strict';
const path = require('path');
const N = require('../napkin.js');
const { writePNG } = require('./png.js');

const W = 900, H = 520;
const paper = new N.Paper(W, H, { seed: 4, napkin: false });
const sk = new N.Sketch(paper, 9);
const pencil = new N.Pencil(), biro = new N.Biro(), felt = new N.Felt().color(226, 52, 70), crayon = new N.Crayon().color(52, 86, 196);
pencil.sharpen();
const moods = ['sleepy', 'calm', 'happy', 'mischief', 'excited'];
moods.forEach((m, k) => { sk.sign(biro, 40 + k * 172, 90, { mood: m }); });
moods.forEach((m, k) => { sk.call(() => pencil.sharpen()); sk.sign(pencil, 40 + k * 172, 180, { mood: m }); });
for (let k = 0; k < 5; k++) sk.sign(biro, 40 + k * 172, 270, { mood: 'happy' });      // five times, same mood
sk.sign(felt, 60, 400, { mood: 'calm' }); sk.sign(felt, 250, 400, { mood: 'excited' });
sk.sign(crayon, 470, 430, { mood: 'happy' }); sk.sign(crayon, 690, 430, { mood: 'mischief' });
sk.drain(); paper.flush();
writePNG(path.join(__dirname, '../out/signatures.png'), paper.px, W, H, [84, 62, 48]);
console.log('wrote out/signatures.png');
