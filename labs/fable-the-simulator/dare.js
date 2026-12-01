/* "do not shade here" — a day off, a dare, and the page waking up.
 *
 * The napkin already has a world pressed into it (a pen with no ink did it, some other day).
 * Nobody knows. The afternoon starts as idle biro doodles. Then a box, a dare, a pencil.
 *
 *   biro     boredom: loops, a cube, a rigged game of noughts and crosses, a spiral whose
 *            ink gives out — the line carries on as a dent without anyone noticing
 *   pencil   the experiment. Tight in the box, then faster and wider as lines turn up white
 *   rubber   the door is opened by rubbing: the gap and the rays are erased, not drawn
 *   felt     the light in the gap, still wet, creeping past the frame
 *   crayon   grabbed in a hurry when the pencil was too slow: yellow to indigo, outward
 *   thumb    the heel of the hand dragged through it, and two prints where someone leaned in
 *
 * Works in Node (tools/render-dare.js) and in the browser (dare.html).
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.drawDare = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return function drawDare(N, paper, sk) {
    const R = N.rng(77), n1 = N.noise1, TAU = Math.PI * 2;
    const pencil = new N.Pencil(), biro = new N.Biro();
    const dryL = new N.Biro({ dry: true, r: 1.5, seed: 36 }), dryH = new N.Biro({ dry: true, r: 1.9, seed: 37 });
    const felt = new N.Felt(), ring = new N.Felt({ r: 1.9, wetness: 0.42, seed: 43 }).color(126, 84, 52);
    const crayon = new N.Crayon(), thumb = new N.Thumb(), rubber = new N.Rubber({ r: 7, strength: 0.85 }), rub2 = new N.Rubber({ r: 5, strength: 0.7, seed: 72 });
    const pace = k => sk.call(() => { sk.pace = k; });

    // ---- geometry in the page's head (not the artist's) -------------------------
    const DX0 = 742, DX1 = 898, DY0 = 420, DY1 = 668, DCX = 820, DR = 78;       // the door frame
    const inFrame = (x, y) => x > DX0 && x < DX1 && y < DY1 && (y >= DY0 || ((x - DCX) / DR) ** 2 + ((y - DY0) / DR) ** 2 < 1);
    const framePts = [[DX0, DY1], [DX0, 540], [DX0, DY0]];
    for (let k = 1; k < 8; k++) { const a = Math.PI - k * Math.PI / 8; framePts.push([DCX + DR * Math.cos(a), DY0 - DR * Math.sin(a)]); }
    framePts.push([DX1, DY0], [DX1, 540], [DX1, DY1]);
    const leafOf = ([x, y]) => { const t = (x - DX0) / (DX1 - DX0); return [DX0 + (x - DX0) * 0.62, 530 + (y - 530) * (1 - 0.09 * t)]; };
    const leafPts = framePts.map(leafOf);
    const inLeaf = N.region(leafPts);
    const gap = (x, y) => inFrame(x, y) && !inLeaf(x, y) && x > 790;
    const G0 = [868, 520];                                                        // where the light comes from
    const blobQ = (x, y) => { const a = Math.atan2(y - 505, x - 815), n = n1(a * 1.7, 5); return ((x - 815) / (178 + 26 * n)) ** 2 + ((y - 505) / (236 + 24 * n)) ** 2; };
    const blob = (x, y) => blobQ(x, y) < 1;
    const frame = (x, y) => x < 1568 + 10 * n1(y / 40, 22) && y > 30 + 9 * n1(x / 50, 23) && y < 850;
    const de = (x, y) => {                                                        // distance from the light, stretched up and to the right
      const dx = x - G0[0], dy = y - G0[1], th = Math.atan2(dy, dx);
      const s = 0.22 + 0.78 * Math.pow((1 + Math.cos(th + 0.47)) / 2, 2);
      return Math.hypot(dx, dy) / s + 60 * n1(th * 2.6, 9) + 26 * n1(th * 8.3, 12);
    };
    const wax = (lo, hi) => (x, y) => { if (!frame(x, y) || gap(x, y) || blobQ(x, y) < 0.74) return false; const d = de(x, y); return d >= lo && d < hi; };

    // ---- 0. what the napkin already remembers ----------------------------------
    // Pressed in with a dead pen. One path, replayed, so the passes land on each other.
    const dent = (pts, heavy, o) => {
      const s = sk.hand.path(pts, Object.assign({ pressure: heavy ? 1 : 0.5, speed: 0.6, loose: 0.8, taperIn: 0, taperOut: 0 }, o));
      const tool = heavy ? dryH : dryL;
      for (let pass = 0; pass < (heavy ? 3 : 1); pass++) {
        tool.begin(paper, s[0], s[1], s[2]);
        for (let k = 4; k < s.length; k += 4) tool.move(paper, s[k], s[k + 1], s[k + 2], 1 / s[k + 3]);
        tool.end(paper);
      }
    };
    const circ = (cx, cy, r, heavy, ry) => { const p = [], a0 = R() * TAU; for (let k = 0; k <= 13; k++) { const a = a0 + k / 12 * TAU; p.push([cx + r * Math.cos(a), cy + (ry || r) * Math.sin(a)]); } dent(p, heavy); };
    const cross = (x, y, s, heavy) => { dent([[x - s, y - s], [x + s, y + s]], heavy, { smooth: false }); dent([[x + s, y - s], [x - s, y + s]], heavy, { smooth: false }); };
    const plus = (x, y, s, heavy) => { dent([[x - s, y], [x + s, y]], heavy, { smooth: false }); dent([[x, y - s], [x, y + s]], heavy, { smooth: false }); };

    // the door (light: it has to stay secret until it is shaded)
    dent(framePts, false, { loose: 0.6 });
    dent(framePts.map(([x, y]) => [DCX + (x - DCX) * 1.13, y < DY1 ? DY0 + (y - DY0) * 1.08 - 6 : y]), false, { loose: 0.7 });
    dent(leafPts.slice(2), false, { loose: 0.5 });
    dent([leafPts[0], leafOf([DX1, DY1])], false, { smooth: false });
    for (const [a, b, c, d] of [[764, 450, 878, 520], [764, 548, 878, 640]]) {     // two panels
      const q = [[a, b], [c, b], [c, d], [a, d], [a, b]].map(leafOf);
      dent([q[0], q[1], q[1], q[2], q[2], q[3], q[3], q[4]], false, { loose: 0.5 });
    }
    circ(...leafOf([872, 536]), 4.5, false);                                       // the knob
    for (const y of [686, 704]) dent([[726 - (y - 668) * 0.6, y], [820, y + 3], [914 + (y - 668) * 0.6, y]], false);
    dent([[620, 676], [690, 670], [DX0, DY1]], true); dent([[DX1, DY1], [940, 662], [985, 640]], true);
    // the way in, and the way on
    const pathL = [[690, 792], [722, 744], [752, 700], [770, 670]];
    dent(pathL, true); dent([[956, 806], [926, 752], [894, 704], [874, 670]], true);
    dent([[930, 655], [1000, 640], [1062, 655], [1150, 626], [1232, 640], [1300, 602], [1366, 574]], true, { loose: 1.2 });
    // hills, three trees, one house with its light on
    dent([[985, 640], [1050, 604], [1140, 588], [1240, 616], [1320, 662], [1400, 700]], true, { loose: 1.3 });
    dent([[1230, 612], [1310, 572], [1400, 552], [1480, 568], [1540, 600]], true, { loose: 1.3 });
    dent([[900, 742], [1010, 716], [1130, 728], [1260, 772], [1380, 790], [1540, 770]], true, { loose: 1.5 });
    for (const [tx, ty, r] of [[1088, 590, 13], [1120, 586, 10], [1196, 600, 15]]) { dent([[tx, ty], [tx + 1, ty - 26]], true); circ(tx + 1, ty - 26 - r, r, true); }
    { const hx = 1384, hy = 556;
      dent([[hx - 15, hy], [hx - 15, hy - 24], [hx + 15, hy - 24], [hx + 15, hy]], true, { smooth: false });
      dent([[hx - 21, hy - 22], [hx, hy - 44], [hx + 21, hy - 22]], true, { smooth: false });
      dent([[hx - 3, hy], [hx - 3, hy - 12], [hx + 5, hy - 12], [hx + 5, hy]], true, { smooth: false });
      dent([[hx + 10, hy - 36], [hx + 10, hy - 50], [hx + 18, hy - 62], [hx + 12, hy - 76], [hx + 22, hy - 90]], true, { loose: 1.4 }); }
    // the whale
    const WC = [1338, 214], wr = -0.4, wc = Math.cos(wr), ws = Math.sin(wr);
    const Wp = ([x0, y]) => { const x = -x0; return [WC[0] + x * wc - y * ws, WC[1] + x * ws + y * wc]; };
    const whale = (pts, o) => dent(pts.map(Wp), true, Object.assign({ loose: 1 }, o));
    whale([[-150, -10], [-90, -38], [0, -62], [90, -56], [150, -28], [173, 6]]);
    whale([[173, 6], [160, 36], [100, 58], [10, 60], [-80, 34], [-150, 5]]);
    whale([[-150, -10], [-186, -40], [-218, -54], [-203, -22], [-189, -4]]);
    whale([[-189, -4], [-206, 18], [-224, 42], [-187, 30], [-150, 5]]);
    whale([[172, 12], [132, 31], [86, 27]]);
    whale([[62, 52], [42, 84], [14, 92], [30, 60]]);
    for (const k of [0, 1, 2]) whale([[118 - k * 8, 43 + k * 5], [70 - k * 4, 50 + k * 4], [20 + k * 4, 50 + k * 4]], { loose: 0.6 });
    { const e = Wp([114, 2]); circ(e[0], e[1], 4, true); }
    whale([[94, -60], [91, -88], [76, -106], [62, -100]]); whale([[98, -60], [105, -92], [124, -106], [136, -98]]);
    const whaleBody = N.region([[-150, -10], [-90, -38], [0, -62], [90, -56], [150, -28], [173, 6], [160, 36], [100, 58], [10, 60], [-80, 34], [-150, 5]].map(Wp));
    const hillPts = [[900, 668], [985, 640], [1050, 604], [1140, 588], [1240, 616], [1320, 600], [1400, 556], [1480, 568], [1600, 620]];
    const hillY = x => { for (let k = 1; k < hillPts.length; k++) if (x <= hillPts[k][0]) { const a = hillPts[k - 1], b = hillPts[k]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 620; };
    const inWhale = (x, y) => { const dx = x - WC[0], dy = y - WC[1], lx = dx * wc + dy * ws, ly = -dx * ws + dy * wc; return (lx / 250) ** 2 + ((ly + 10) / 125) ** 2 < 1; };
    // the game got out: noughts and crosses climbing from the board into the sky
    const escape = [[690, 306, 'x'], [748, 262, 'o'], [816, 226, 'x'], [884, 204, 'o'], [956, 190, 'x'], [1030, 166, 'o'], [1100, 132, 'x']];
    for (const [x, y, c] of escape) c === 'x' ? cross(x, y, 8, true) : circ(x, y, 9, true);
    { const b = Wp([100, -128]); circ(b[0], b[1], 7, true); circ(b[0] + 16, b[1] - 26, 10, true); circ(b[0] + 2, b[1] - 58, 13, true); }
    for (let k = 0; k < 70; k++) {
      const x = 600 + R() * 950, y = 64 + R() * 470;
      if (inWhale(x, y) || blobQ(x, y) < 1.25 || y > 520 - (x - 900) * 0.02 && x > 900 || escape.some(e => Math.hypot(e[0] - x, e[1] - y) < 34)) continue;
      const t = R();
      if (t < 0.35) cross(x, y, 4 + R() * 4, true); else if (t < 0.6) { plus(x, y, 7, true); cross(x, y, 4, true); } else if (t < 0.8) circ(x, y, 4 + R() * 3, true); else dent([[x, y], [x + 0.7, y + 0.5]], true);
    }
    // and one more secret, far from the door, for the next idle afternoon
    circ(424, 603, 6, false); dent([[421, 608], [416, 624], [433, 624], [427, 608]], false, { smooth: false });

    // ---- 1. a day off ----------------------------------------------------------
    pace(1);
    const idle = { pressure: 0.62, speed: 0.8, loose: 0.9 };
    sk.ellipse(ring, 205, 692, 58, 55, { pressure: 0.5, speed: 0.55, loose: 0.6, turns: 0.93 });
    sk.wait(500);
    { const p = []; for (let k = 0; k <= 70; k++) { const t = k / 70, a = t * TAU * 7; p.push([112 + 214 * t + 13 * Math.sin(a), 168 - 4 * t * 10 * 0 + 15 * Math.cos(a) - 6 * Math.sin(t * 3)]); } sk.stroke(biro, p, { pressure: 0.6, speed: 1.3, loose: 0.6 }); }
    { const x = 118, y = 440, s = 44, d = 18;                                     // the cube everyone draws
      sk.stroke(biro, [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], Object.assign({ smooth: false }, idle));
      sk.stroke(biro, [[x + d, y - d], [x + s + d, y - d], [x + s + d, y + s - d]], Object.assign({ smooth: false }, idle));
      for (const [a, b] of [[0, 0], [s, 0], [s, s]]) sk.line(biro, x + a, y + b, x + a + d, y + b - d, idle);
      sk.hatch(biro, (px, py) => px > x + s + 2 && px < x + s + d - 1 && py > y - (px - x - s) + 3 && py < y + s - (px - x - s) - 2, [x + s, y - d, x + s + d, y + s], { angle: 0.9, gap: 4, pressure: 0.5, speed: 1.4, edge: 1 }); }
    for (let k = 0; k < 4; k++) sk.line(biro, 236 + k * 9, 452, 238 + k * 9, 480, { pressure: 0.6, speed: 1.2, loose: 0.6 });
    sk.line(biro, 229, 474, 273, 456, { pressure: 0.6, speed: 1.4, loose: 0.6 });
    // noughts and crosses. X wins by going outside the board.
    const BX = 400, BY = 385, C = 32, cell = (i, j) => [BX + C * (i + 0.5), BY + C * (j + 0.5)];
    for (const k of [1, 2]) { sk.line(biro, BX + C * k, BY - 2, BX + C * k + 2, BY + C * 3 + 3, idle); sk.line(biro, BX - 3, BY + C * k, BX + C * 3 + 2, BY + C * k - 1, idle); }
    const X = (x, y, s, o) => { sk.line(biro, x - s, y - s, x + s, y + s, o || idle); sk.line(biro, x + s, y - s, x - s, y + s, o || idle); };
    const O = (x, y, r, o) => sk.ellipse(biro, x, y, r, r * 1.08, o || idle);
    X(...cell(1, 1), 9); O(...cell(0, 1), 10); X(...cell(2, 1), 9); O(...cell(2, 0), 10); O(...cell(1, 2), 10);
    sk.wait(700);
    X(BX + C * 3.55, BY + C * 1.5 - 2, 9, { pressure: 0.8, speed: 1, loose: 0.9 });
    sk.line(biro, BX + C * 0.9, BY + C * 1.5 + 3, BX + C * 4.3, BY + C * 1.5 - 5, { pressure: 0.8, speed: 1.6, loose: 1 });
    // a spiral, then the line just keeps going, and the pen gives up halfway
    { const p = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * TAU * 3.6 - 2.2, r = 4 + 42 * t; p.push([212 + r * Math.cos(a), 292 + r * Math.sin(a) * 0.92]); }
      p.push([288, 352], [302, 430], [306, 540], [346, 640]);
      sk.stroke(biro, p, { pressure: 0.6, speed: 0.9, loose: 0.7, taperOut: 0 });
      sk.stroke(biro, [[346, 640], [384, 680], [432, 701]], { pressure: 0.2, speed: 1.2, loose: 0.5, taperIn: 0, taperOut: 20 });
      const tail = [[432, 701], [520, 712], [562, 690], [546, 667], [520, 684], [548, 716], [620, 748], [690, 792]];
      for (let pass = 0; pass < 3; pass++) sk.stroke(dryH, tail, { pressure: 1, speed: 1, loose: 0.01, taperIn: 0, taperOut: 0 }); }
    sk.line(biro, 436, 706, 452, 705, { pressure: 0.25, speed: 0.5, loose: 0.3 });        // shake it. scratch. nothing.
    sk.stroke(biro, [[356, 730], [366, 722], [372, 734], [382, 723], [390, 735], [400, 724]], { pressure: 0.7, speed: 1.6, loose: 0.6 });
    // try the pencil instead. (it finds something. nobody notices.)
    sk.hatch(pencil, () => true, [396, 588, 452, 630], { angle: -0.7, gap: 2.1, pressure: 0.66, speed: 1.8, edge: 4 });

    // ---- 2. the dare -----------------------------------------------------------
    const BOX = [772, 548, 878, 640];
    { const [a, b, c, d] = BOX, dash = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 16); for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 0.55) / n; sk.line(biro, x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, { pressure: 0.7, speed: 0.8, loose: 0.5, taperIn: 1, taperOut: 2 }); } };
      dash(a, b, c, b + 2); dash(c, b + 2, c + 2, d); dash(c + 2, d, a - 1, d + 2); dash(a - 1, d + 2, a, b); }
    const tx = sk.write(biro, 'do not shade here', 452, 566, 13, { pressure: 0.72 });
    sk.stroke(biro, [[tx + 10, 560], [700, 548], [762, 584]], { pressure: 0.65, speed: 0.9, loose: 0.8 });
    sk.stroke(biro, [[750, 572], [763, 585], [746, 588]], { pressure: 0.7, speed: 0.8, loose: 0.4, smooth: false });
    sk.wait(1600);

    // ---- 3. shading there ------------------------------------------------------
    const inBox = (x, y) => x > BOX[0] + 3 && x < BOX[2] - 2 && y > BOX[1] + 3 && y < BOX[3] - 2;
    sk.hatch(pencil, inBox, BOX, { angle: -0.9, gap: 2.4, pressure: 0.74, speed: 1.5, edge: 3 });
    sk.wait(900);                                                                         // ...wait. what is that line
    sk.hatch(pencil, inBox, BOX, { angle: 0.35, gap: 2.8, pressure: 0.72, speed: 1.8, edge: 7 });
    pace(1.5);
    sk.hatch(pencil, (x, y) => ((x - 822) / 104) ** 2 + ((y - 566) / 128) ** 2 < 1 + 0.25 * n1(x / 30, 3), [700, 420, 950, 710], { angle: -1.05, gap: 2.9, pressure: 0.7, speed: 2.2, edge: 13, reach: 110 });
    pace(2.4);
    sk.hatch(pencil, blob, [610, 250, 1020, 760], { angle: -0.72, gap: 3.1, pressure: 0.66, speed: 3, edge: 24, reach: 210, fan: 0.06 });
    sk.hatch(pencil, blob, [610, 250, 1020, 760], { angle: -0.15, gap: 7, pressure: 0.6, speed: 3.2, edge: 30, reach: 240, fan: 0.1 });
    for (let k = 0; k < 9; k++) {                                                         // strokes that got away
      const a = -0.72 + R.gauss() * 0.12, th = R() * TAU, x = 815 + 170 * Math.cos(th), y = 505 + 230 * Math.sin(th), L = 60 + R() * 90;
      sk.line(pencil, x - Math.cos(a) * L * 0.3, y - Math.sin(a) * L * 0.3, x + Math.cos(a) * L, y + Math.sin(a) * L, { pressure: 0.5, speed: 3.4, loose: 1.4, taperOut: 40 });
    }

    // ---- 4. the door is opened with a rubber ------------------------------------
    sk.wait(500); pace(1.6);
    sk.hatch(rubber, gap, [800, 340, 900, 670], { angle: 1.5, gap: 5, pressure: 0.9, speed: 1.2, edge: 2, reach: 90 });
    sk.hatch(rubber, gap, [800, 340, 900, 670], { angle: 1.62, gap: 6, pressure: 0.9, speed: 1.2, edge: 2, reach: 90 });
    const rays = [[-1.12, 190], [-0.78, 250], [-0.5, 215], [-0.2, 270], [0.08, 200], [0.36, 150]];
    for (const [a, L] of rays) { const y0 = 520 + Math.sin(a) * 96; sk.line(rub2, 892, y0, 892 + Math.cos(a) * L, y0 + Math.sin(a) * L, { pressure: 0.75, speed: 1.6, loose: 1.2, taperOut: 60 }); }
    sk.call(() => { felt.color(255, 224, 76); felt.wetness = 0.4; });
    sk.hatch(felt, gap, [800, 340, 900, 670], { angle: 1.5, gap: 4.6, pressure: 0.55, speed: 0.95, edge: 1, reach: 300, loose: 0.7 });
    sk.call(() => { felt.wetness = 0.62; });
    sk.hatch(felt, (x, y) => gap(x, y) && y > 470 && x > 850, [840, 470, 900, 670], { angle: 1.45, gap: 7, pressure: 0.6, speed: 0.6, edge: 1, reach: 300, loose: 0.8 });
    sk.call(() => { felt.wetness = 1; });

    // ---- 5. the pencil is too slow for this: crayons -----------------------------
    pace(3.4);
    const fill = (inside, rgb, o) => { sk.call(() => crayon.color(...rgb)); sk.hatch(crayon, inside, [560, 70, 1530, 830], Object.assign({ angle: -0.6, gap: 6.5, pressure: 0.6, reach: 170, edge: 9, fan: 0.07, speed: 2.8 }, o)); };
    sk.call(() => crayon.color(253, 212, 84));
    for (const [a, L] of rays) { const y0 = 520 + Math.sin(a) * 96; sk.line(crayon, 900, y0, 900 + Math.cos(a) * L * 1.15, y0 + Math.sin(a) * L * 1.15, { pressure: 0.6, speed: 2, loose: 1.3 }); }
    fill(wax(-99, 215), [253, 212, 84], { pressure: 0.56, angle: -0.25 });
    fill(wax(172, 330), [249, 150, 98], { angle: -0.42 });
    fill(wax(288, 442), [222, 94, 150], { pressure: 0.64, angle: -0.55 });
    pace(4.6);
    { const w = wax(330, 720); fill((x, y) => w(x, y) && x > 905 && y > hillY(x) + 5, [36, 122, 116], { angle: 0.12, gap: 6.5, pressure: 0.7, reach: 90, edge: 6 }); }
    fill(wax(400, 572), [128, 88, 186], { pressure: 0.72, gap: 5.4, angle: -0.66 });
    fill(wax(530, 720), [58, 62, 160], { pressure: 0.82, gap: 4.9, edge: 26, angle: -0.6 });
    // by now the white lines are showing, and the colour goes around what they turned out to be
    const around = (lo, hi) => { const w = wax(lo, hi); return (x, y) => w(x, y) && !whaleBody(x, y); };
    fill(around(520, 705), [44, 48, 132], { angle: -1.0, gap: 6.5, pressure: 0.74, edge: 22 });
    fill(around(400, 540), [104, 70, 170], { angle: -1.0, gap: 8, pressure: 0.62, edge: 10 });
    fill(wax(280, 420), [200, 84, 150], { angle: -0.95, gap: 13, pressure: 0.45 });
    fill(wax(140, 300), [240, 120, 110], { angle: -0.05, gap: 15, pressure: 0.4 });
    // and it does not stop at the edge of what has been found
    const hues = [[222, 94, 150], [128, 88, 186], [58, 62, 160], [58, 62, 160], [44, 48, 132]];
    for (let k = 0; k < 60; k++) {
      const th = -0.47 + R.gauss() * 1.0, sT = 0.22 + 0.78 * Math.pow((1 + Math.cos(th + 0.47)) / 2, 2);
      const d0 = (590 + R() * 110) * sT, d1 = (770 + R() * 230) * sT, wob = R.gauss() * 0.05;
      const p0 = [G0[0] + Math.cos(th) * d0, G0[1] + Math.sin(th) * d0], p1 = [G0[0] + Math.cos(th + wob) * d1, G0[1] + Math.sin(th + wob) * d1];
      if (p1[0] > 1575 || p1[1] < 22 || p1[1] > 860 || whaleBody(p1[0], p1[1])) continue;
      const c = hues[Math.min(4, 1 + (R() * 4 | 0))];
      sk.call(() => crayon.color(...c));
      sk.stroke(crayon, [p0, p1], { pressure: 0.5 + R() * 0.3, speed: 3.4, loose: 1.5, taperIn: 20, taperOut: 46 });
    }

    // ---- 6. leaning in -----------------------------------------------------------
    pace(1.6);
    sk.call(() => { thumb.load = Math.max(thumb.load, 0.8); thumb.press(paper, 626, 820, 0.85); });
    sk.wait(200);
    sk.call(() => { thumb.load = Math.max(thumb.load, 0.6); thumb.press(paper, 1004, 838, 0.8); });
    // the mug got knocked
    sk.ellipse(ring, 222, 684, 58, 55, { pressure: 0.5, speed: 1.1, loose: 0.9, turns: 0.42, start: -0.4 });
    for (const [x, y, ms] of [[286, 652, 110], [314, 632, 60], [333, 622, 30], [300, 668, 30]]) sk.dwell(ring, x, y, ms, 0.6);
    // the biro is back in hand, joining in: the game climbs toward the dents that were waiting
    const quick = { pressure: 0.7, speed: 1.3, loose: 1 };
    O(556, 414, 10, quick); X(594, 378, 9, quick); O(636, 342, 10, { pressure: 0.5, speed: 1.4, loose: 1 });
    // somebody is behind the door
    sk.call(() => pencil.sharpen());
    sk.stroke(pencil, [[843, 520], [846, 488], [858, 474], [872, 478], [879, 496], [878, 522]], { pressure: 0.8, speed: 0.6, loose: 0.5 });
    for (const [ex, ey] of [[859, 492], [870, 493]]) sk.ellipse(pencil, ex, ey, 1.6, 2.6, { pressure: 0.98, speed: 0.4, loose: 0.3, turns: 2.4 });
    sk.wait(400);
    sk.write(pencil, 'oops.', 566, 600, 11.5, { pressure: 0.82 });
    // a note left in the corner, by whoever was holding the pencil
    sk.wait(900); pace(1);
    sk.call(() => pencil.sharpen());
    const note = { pressure: 0.8, climb: -0.03, loose: 0.45 };
    sk.write(pencil, 'this started as a joke.', 98, 782, 11.5, note);
    sk.wait(700);
    const n1x = sk.write(pencil, "i didn't plan a ", 104, 806, 11.5, note);
    const n2x = sk.write(pencil, 'wale', n1x, 806 - 0.03 * (n1x - 104), 11.5, note);
    sk.line(pencil, n1x - 2, 801 - 0.03 * (n1x - 104), n2x + 3, 799 - 0.03 * (n2x - 104), { pressure: 0.85, speed: 1.6, loose: 0.8 });
    sk.write(pencil, 'whale??', n2x + 9, 806 - 0.03 * (n2x - 104), 11.5, Object.assign({}, note, { speed: 1.1, loose: 0.7 }));
    sk.wait(1200);
    sk.call(() => pencil.sharpen());
    sk.write(pencil, '(i liked this one)', 168, 831, 10.5, { pressure: 0.63, climb: -0.02, loose: 0.4, speed: 0.6 });   // barely pressed
    // signed, still grinning, with the pencil that did it
    sk.wait(600);
    sk.call(() => pencil.sharpen());
    sk.sign(pencil, 1424, 830, { mood: 'mischief' });
    return { pencil, biro, felt, crayon, thumb, rubber };
  };
});
