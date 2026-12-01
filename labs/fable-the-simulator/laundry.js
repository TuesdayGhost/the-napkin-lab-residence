/* "laundry day, 6:40 pm" — one drawing, five instruments, drawn in the order a person would.
 *
 *   biro (run dry)  stars pressed into the paper before any colour goes down
 *   felt            the sun (one long rest of the tip), socks, stripes, flowers
 *   crayon          sky and hill; it skips the pressed-in stars and leaves them white
 *   pencil          construction lines, outlines, folds, shadows
 *   thumb           smudged shadows and folds; the moon is a thumbprint
 *   biro            rope, pegs, grass, the caption
 *
 * Works in Node (tools/render.js) and in the browser (illustration.html).
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.drawLaundry = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return function drawLaundry(N, paper, sk) {
    const R = N.rng(404), n1 = N.noise1;
    const pencil = new N.Pencil(), biro = new N.Biro(), dry = new N.Biro({ dry: true, r: 1.9, seed: 35 });
    const felt = new N.Felt(), crayon = new N.Crayon(), thumb = new N.Thumb(), rubber = new N.Rubber({ r: 6 });

    // ---- the plan in the artist's head -------------------------------------
    const hillY = x => 632 - 42 * Math.sin((x - 150) / 1350 * Math.PI) + 7 * Math.sin(x / 90);
    const PX0 = 212, PX1 = 1404;
    const lineY = x => { const t = (x - PX0) / (PX1 - PX0); return 322 + (296 - 322) * t + 64 * 4 * t * (1 - t); };
    const SUN = [1318, 512], MOON = [1296, 168, 31];

    function cloth(x0, x1, len, sway, waves, bulge) {
      const top = [], right = [], bottom = [], left = [], n = 6;
      for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; top.push([x, lineY(x) + 3]); }
      for (let k = 0; k <= 5; k++) { const t = k / 5; right.push([x1 + sway * t * t + bulge * Math.sin(t * 3.1), lineY(x1) + 3 + len * t]); }
      const yb0 = lineY(x1) + 3 + len, yb1 = lineY(x0) + 3 + len * 0.97;
      for (let k = 0; k <= 8; k++) { const t = k / 8; bottom.push([x1 + sway + (x0 - x1) * t, yb0 + (yb1 - yb0) * t + 7 * Math.sin(t * Math.PI * waves) - 5 * Math.sin(t * Math.PI)]); }
      for (let k = 0; k <= 5; k++) { const t = 1 - k / 5; left.push([x0 + sway * t * t - bulge * 0.5 * Math.sin(t * 3.1), lineY(x0) + 3 + len * 0.97 * t]); }
      return { sides: [top, right, bottom, left], poly: [...top, ...right.slice(1), ...bottom.slice(1), ...left.slice(1)], x0, x1, len, sway };
    }
    const towel = cloth(292, 392, 150, 14, 2, 4);
    const sheet = cloth(562, 812, 258, 36, 2.6, 9);
    const gx = 944, gt = lineY(gx) + 7, sw = 26;
    const ghostL = [[866 + sw, gt + 236], [860 + sw * 0.55, gt + 172], [871 + sw * 0.25, gt + 104], [881, gt + 56], [906, gt + 17], [gx, gt + 2]];
    const ghostR = [[gx, gt + 2], [980, gt + 17], [1003, gt + 56], [1011 + sw * 0.25, gt + 104], [1024 + sw * 0.6, gt + 172], [1034 + sw, gt + 240]];
    const hem = [];
    { const a = ghostR[5], b = ghostL[0]; for (let k = 0; k <= 8; k++) { const t = k / 8; hem.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (k % 2 ? -17 : 5)]); } }
    const ghost = { poly: [...ghostL, ...ghostR.slice(1), ...hem.slice(1)] };
    const sy = lineY(1170);
    const shirt = { poly: [[1100, sy + 5], [1132, sy + 2], [1152, sy + 15], [1176, sy + 15], [1196, sy + 1], [1242, sy + 4], [1256, sy + 52], [1226, sy + 60], [1228, sy + 120], [1236, sy + 178], [1140, sy + 182], [1128, sy + 120], [1126, sy + 60], [1094, sy + 54]] };
    const sock = x => { const y = lineY(x); return { poly: [[x, y + 2], [x + 19, y + 2], [x + 21, y + 48], [x + 41, y + 61], [x + 36, y + 76], [x + 6, y + 73], [x - 3, y + 50]] }; };
    const socks = [sock(446), sock(494), sock(1318)];
    const things = [towel, sheet, ghost, shirt, ...socks].map(t => (t.inside = N.region(t.poly), t));
    const occupied = (x, y) => {
      if (Math.hypot(x - MOON[0], y - MOON[1]) < MOON[2]) return true;
      if (Math.hypot(x - SUN[0], y - SUN[1]) < 39) return true;
      for (const t of things) if (t.inside(x, y)) return true;
      return false;
    };
    const frame = (x, y) => x > 82 + 9 * n1(y / 60, 21) && x < 1518 + 9 * n1(y / 60, 22) && y > 80 + 8 * n1(x / 70, 23);
    const sky = (x, y) => frame(x, y) && y < hillY(x) - 1 && !occupied(x, y);
    const hill = (x, y) => frame(x, y) && !occupied(x, y) && y >= hillY(x) && y < 762 + 16 * n1(x / 80, 31) - (x > 1040 ? 26 : 0);
    const bandY = [-99, 226, 372, 498, 999];
    const band = k => (x, y) => sky(x, y) && y > bandY[k] - 26 + 24 * n1(x / 150, 40 + k) && y < bandY[k + 1] + 26 + 24 * n1(x / 150, 41 + k);

    // ---- 1. ghost lines: light pencil construction ---------------------------
    pencil.sharpen();
    const lightly = { pressure: 0.3, speed: 1.6, loose: 1.6 };
    sk.stroke(pencil, [50, 250, 450, 650, 850, 1050, 1250, 1450, 1560].map(x => [x, hillY(x)]), lightly);
    sk.stroke(pencil, [PX0 - 40, 400, 600, 800, 1000, 1200, PX1 + 50].map(x => [x, lineY(x)]), lightly);
    sk.ellipse(pencil, gx, gt + 62, 66, 64, lightly);
    sk.line(pencil, gx, gt - 20, gx + 12, gt + 262, lightly);
    sk.ellipse(pencil, 687 + 18, lineY(687) + 130, 130, 136, lightly);
    sk.ellipse(pencil, MOON[0], MOON[1], MOON[2] + 2, MOON[2] + 2, lightly);

    // ---- 2. a biro with no ink: stars, pressed in --------------------------
    const star = (x, y, s) => {
      const o = { pressure: 1, speed: 0.5, loose: 0.4, taperIn: 0, taperOut: 0 };
      for (let pass = 0; pass < 3; pass++) {
        if (s < 3) { sk.stroke(dry, [[x, y], [x + 0.6, y + 0.4]], o); continue; }
        sk.line(dry, x - s, y, x + s, y, o); sk.line(dry, x, y - s, x, y + s, o);
        if (s > 5) { sk.line(dry, x - s * 0.6, y - s * 0.6, x + s * 0.6, y + s * 0.6, o); sk.line(dry, x - s * 0.6, y + s * 0.6, x + s * 0.6, y - s * 0.6, o); }
      }
    };
    for (let k = 0; k < 54; k++) {
      const x = 110 + R() * 1380, y = 96 + R() * R() * 300;
      if (occupied(x, y) || Math.hypot(x - MOON[0], y - MOON[1]) < 60) continue;
      star(x, y, R() < 0.4 ? 2 : R() < 0.75 ? 5 : 9);
    }
    for (let pass = 0; pass < 3; pass++) sk.stroke(dry, [[350, 118], [470, 150], [610, 204]], { pressure: 1, speed: 0.6, loose: 0.3, taperIn: 0, taperOut: 40 });

    // ---- 3. felt: rest the tip, and that's the sun -----------------------------
    felt.color(246, 96, 46);
    sk.dwell(felt, SUN[0], SUN[1], 2400, 0.9);
    sk.wait(900);

    // ---- 4. crayon sky, in the order the box of crayons suggested --------------
    const fill = (inside, y0, y1, rgb, o) => { sk.call(() => crayon.color(...rgb)); sk.hatch(crayon, inside, [70, y0, 1530, y1], Object.assign({ angle: -0.5, gap: 6.5, pressure: 0.6, reach: 170, edge: 3, fan: 0.05, speed: 2.4 }, o)); };
    fill(band(3), 440, 640, [252, 204, 92]);
    fill(band(2), 320, 560, [248, 142, 96]);
    fill(band(1), 170, 430, [216, 92, 150]);
    fill(band(0), 60, 290, [66, 70, 168], { pressure: 0.8, gap: 5.5 });
    fill(band(0), 60, 250, [50, 54, 140], { angle: -0.75, gap: 9, pressure: 0.6 });
    fill((x, y) => band(1)(x, y) && y < 300, 170, 310, [120, 84, 180], { angle: -0.3, gap: 13, pressure: 0.45 });
    fill((x, y) => band(2)(x, y) && y < 430, 330, 440, [226, 104, 140], { angle: -0.62, gap: 15, pressure: 0.4 });

    // ---- 5. pencil: shadows on the hill first, then crayon grass over them -----
    pencil.sharpen();
    const shadowAt = (cx, w) => {
      const y = hillY(cx) + 70, blob = (x, yy) => hill(x, yy) && ((x - cx + 50) / w) ** 2 + ((yy - y) / 13) ** 2 < 1 + 0.3 * n1(x / 14, 60);
      sk.hatch(pencil, blob, [cx - w - 60, y - 20, cx + w, y + 20], { angle: 0.1, gap: 3.4, pressure: 0.4, speed: 2 });
      sk.line(thumb, cx - 50 + w * 0.7, y, cx - 50 - w * 0.8, y + 3, { pressure: 0.6, speed: 0.9 });
    };
    shadowAt(350, 60); shadowAt(700, 130); shadowAt(950, 80); shadowAt(1180, 66);
    fill(hill, 580, 790, [104, 168, 96], { angle: -1.25, gap: 6, pressure: 0.62, reach: 60, edge: 6 });
    fill(hill, 580, 790, [44, 118, 112], { angle: -1.05, gap: 14, pressure: 0.5, reach: 46, edge: 8 });
    fill((x, y) => hill(x, y) && y < hillY(x) + 16, 580, 680, [238, 200, 90], { angle: -1.35, gap: 9, pressure: 0.5, reach: 30, edge: 4 });

    // ---- 6. felt colour: socks, stripes ---------------------------------------
    const feltFill = (t, rgb, o) => {
      sk.call(() => felt.color(...rgb));
      const xs = t.poly.map(p => p[0]), ys = t.poly.map(p => p[1]);
      sk.hatch(felt, t.inside, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], Object.assign({ angle: 0.5, gap: 4.6, pressure: 0.55, speed: 0.75, edge: 1, reach: 400, loose: 0.6 }, o));
    };
    feltFill(socks[0], [226, 52, 70]); feltFill(socks[1], [226, 52, 70], { angle: 0.7 });
    feltFill(socks[2], [250, 190, 40], { angle: 0.3 });
    sk.call(() => felt.color(24, 150, 150));
    for (const f of [0.22, 0.34, 0.74]) {
      const y = lineY(342) + 150 * f;
      sk.stroke(felt, [[294 + 14 * f * f, y - 2], [342 + 14 * f * f, y + 3], [390 + 14 * f * f, y - 1]], { speed: 0.5, pressure: 0.7, loose: 0.7 });
    }
    sk.call(() => felt.color(52, 86, 196));
    for (let k = 0; k < 5; k++) {
      const y = sy + 34 + k * 30;
      sk.stroke(felt, [[k < 1 ? 1100 : 1131, y + (k < 1 ? 2 : 0)], [1182, y + 3], [k < 1 ? 1250 : 1229, y + 1]], { speed: 0.3, pressure: 0.8, loose: 0.7 });
    }

    // ---- 7. pencil outlines, restated the way people restate them --------------
    pencil.sharpen();
    const outline = (pts, o) => sk.stroke(pencil, pts, Object.assign({ pressure: 0.62, speed: 0.9, loose: 1.1 }, o));
    for (const t of [towel, sheet]) { for (const s of t.sides) outline(s); outline(t.sides[1], { pressure: 0.4, loose: 2 }); outline(t.sides[2], { pressure: 0.45, loose: 2 }); }
    outline(ghostL, { pressure: 0.7 }); outline(ghostR, { pressure: 0.7 }); outline(hem, { pressure: 0.66 });
    outline(ghostR.slice(2), { pressure: 0.4, loose: 2.2 }); outline(ghostL.slice(0, 4), { pressure: 0.35, loose: 2.2 });
    outline([...shirt.poly, shirt.poly[0]], { smooth: false, pressure: 0.6 });
    for (const s of socks) outline([...s.poly, s.poly[0]], { pressure: 0.6, loose: 0.7 });
    // folds: hatch a few vertical bands, then pull them down with the thumb
    const folds = (t, xs, len, sway) => {
      for (const fx of xs) {
        const y0 = lineY(fx) + 14, bandIn = (x, y) => t.inside(x, y) && y > y0 + len * 0.12 * (fx % 5) && Math.abs(x - (fx + sway * ((y - y0) / len) ** 2)) < 4 + 8 * ((y - y0) / len);
        sk.hatch(pencil, bandIn, [fx - 30, y0, fx + sway + 40, y0 + len], { angle: 1.25, gap: 4.4, pressure: 0.27, speed: 2, reach: 50 });
        sk.stroke(thumb, [[fx, y0 + 8], [fx + sway * 0.3, y0 + len * 0.55], [fx + sway * 0.9, y0 + len - 22]], { pressure: 0.3, speed: 0.8 });
      }
    };
    folds(sheet, [606, 683, 762], 240, 34);
    folds(towel, [347], 136, 12);
    folds(ghost, [886, 1000], 214, 22);
    sk.stroke(rubber, [[640, lineY(640) + 30], [650, lineY(640) + 120], [672, lineY(640) + 236]], { pressure: 0.8, speed: 0.8 });
    // the face
    pencil.sharpen();
    for (const [ex, ey] of [[924, gt + 64], [966, gt + 61]]) {
      sk.ellipse(pencil, ex, ey, 7.5, 11, { pressure: 0.9, speed: 0.5, loose: 0.5 });
      sk.hatch(pencil, (x, y) => ((x - ex) / 7) ** 2 + ((y - ey) / 10.5) ** 2 < 1 && Math.hypot(x - ex - 2, y - ey + 4) > 2.6, [ex - 9, ey - 12, ex + 9, ey + 12], { angle: 1.1, gap: 1.5, pressure: 0.98, speed: 1, edge: 0.5 });
    }
    sk.stroke(pencil, [[938, gt + 87], [946, gt + 93], [955, gt + 86]], { pressure: 0.8, speed: 0.5, loose: 0.4 });
    sk.call(() => felt.color(255, 120, 150));
    sk.call(() => { felt.wetness = 0.22; });
    sk.dwell(felt, 903, gt + 87, 80, 0.5); sk.dwell(felt, 987, gt + 83, 80, 0.5);
    sk.call(() => { felt.wetness = 1; });

    // ---- 8. the moon is a thumbprint ------------------------------------------
    // a scribble in the margin is the palette: rub the thumb in it, then press.
    sk.hatch(pencil, () => true, [104, 790, 164, 826], { angle: -0.6, gap: 1.8, pressure: 0.98, speed: 1.8, edge: 4 });
    sk.hatch(pencil, () => true, [108, 792, 160, 824], { angle: 0.5, gap: 2.2, pressure: 0.98, speed: 1.8, edge: 4 });
    for (let k = 0; k < 4; k++) sk.stroke(thumb, [[112, 800 + k * 6], [156, 802 + k * 5], [118, 806 + k * 5]], { pressure: 0.9, speed: 0.8 });
    sk.call(() => { thumb.load = Math.max(thumb.load, 0.9); thumb.press(paper, MOON[0] + 2, MOON[1] + 1, 0.85); });
    sk.wait(300);
    sk.call(() => thumb.press(paper, 206, 808, 0.7)); // and once more, wiping it off

    // ---- 9. biro: everything that needs to be exact, and isn't -----------------
    const firm = { pressure: 0.75, speed: 0.9, loose: 0.8 };
    for (const px of [PX0, PX1]) {
      const top = lineY(px) - 26, bot = hillY(px) + 34, lean = px === PX0 ? -7 : 6;
      sk.line(biro, px - 4, top, px - 4 + lean, bot, firm); sk.line(biro, px + 4, top + 2, px + 5 + lean, bot + 3, firm);
      sk.line(biro, px - 30, top + 8, px + 30, top + 5, firm); sk.line(biro, px - 29, top + 15, px + 31, top + 12, firm);
      sk.hatch(biro, (x, y) => Math.abs(x - (px + lean * (y - top) / (bot - top))) < 4, [px - 12, top + 18, px + 12, bot], { angle: 0.5, gap: 7, pressure: 0.5, speed: 1.6, edge: 1 });
    }
    const ropeXs = []; for (let x = PX0; x <= PX1; x += 80) ropeXs.push(x); ropeXs.push(PX1);
    // the rope is drawn in pieces, between the things hanging on it
    const gaps = [[292, 392], [446, 465], [494, 513], [562, 812], [1100, 1242], [1318, 1337]];
    let from = PX0;
    for (const [a, b] of [...gaps, [PX1, PX1]]) {
      if (a - from > 6) { const pts = []; for (let k = 0; k <= 4; k++) { const x = from + (a - from) * k / 4; pts.push([x, lineY(x)]); } sk.stroke(biro, pts, firm); }
      from = b;
    }
    const peg = x => { const y = lineY(x); sk.line(biro, x - 2.5, y - 9, x - 3, y + 9, firm); sk.line(biro, x + 2.5, y - 9, x + 3, y + 9, firm); sk.line(biro, x - 3, y - 2, x + 3, y - 2, firm); };
    [300, 384, 455, 503, 574, 688, 800, gx, 1112, 1230, 1327].forEach(peg);
    // grass, birds, a few flowers
    for (let k = 0; k < 150; k++) {
      const x = 100 + R() * 1400, y0 = hillY(x) + (R() < 0.4 ? 2 : 8 + R() * 110);
      if (!hill(x, y0 - 1) && y0 > hillY(x) + 6) continue;
      const hgt = 6 + R() * 12, lean = 2 + R() * 7;
      sk.stroke(biro, [[x, y0], [x + lean * 0.3, y0 - hgt * 0.6], [x + lean, y0 - hgt]], { pressure: 0.6, speed: 1.6, loose: 0.5, taperOut: 8 });
    }
    for (const [bx, by, s] of [[1060, 420, 9], [1092, 404, 7], [1034, 396, 5]])
      sk.stroke(biro, [[bx - s, by - s * 0.5], [bx - s * 0.4, by - s * 0.8], [bx, by], [bx + s * 0.5, by - s * 0.9], [bx + s * 1.1, by - s * 0.5]], { pressure: 0.6, speed: 0.8, loose: 0.4 });
    for (let k = 0; k < 16; k++) {
      const x = 130 + R() * 1340, y = hillY(x) + 22 + R() * 90;
      if (!hill(x, y)) continue;
      const c = [[255, 120, 150], [250, 196, 40], [240, 240, 250]][k % 3];
      sk.call(() => felt.color(...c)); sk.dwell(felt, x, y, 40, 0.4);
    }
    // basket
    const bx = 432, by = 712;
    sk.ellipse(biro, bx, by, 52, 13, firm);
    sk.stroke(biro, [[bx - 51, by + 2], [bx - 40, by + 44], [bx, by + 52], [bx + 40, by + 44], [bx + 51, by + 2]], firm);
    sk.hatch(biro, (x, y) => y > by + 10 - 9 * Math.cos((x - bx) / 52 * 1.5) && y < by + 50 - 8 * ((x - bx) / 46) ** 2 && Math.abs(x - bx) < 48 - (y - by) * 0.2, [bx - 54, by, bx + 54, by + 54], { angle: 0.8, gap: 6, pressure: 0.55, speed: 1.4, edge: 1 });
    sk.hatch(biro, (x, y) => y > by + 10 - 9 * Math.cos((x - bx) / 52 * 1.5) && y < by + 50 - 8 * ((x - bx) / 46) ** 2 && Math.abs(x - bx) < 48 - (y - by) * 0.2, [bx - 54, by, bx + 54, by + 54], { angle: -0.8, gap: 6, pressure: 0.55, speed: 1.4, edge: 1 });
    sk.call(() => felt.color(255, 120, 150));
    sk.stroke(felt, [[bx - 30, by - 4], [bx - 12, by - 18], [bx + 8, by - 8], [bx + 26, by - 16], [bx + 34, by - 2]], { speed: 0.3, pressure: 0.8 });
    // caption
    sk.write(biro, 'laundry day, 6:40 pm', 1092, 802, 15, { pressure: 0.7 });
    sk.call(() => pencil.sharpen());
    sk.write(pencil, '(one of these is not a sheet)', 1100, 829, 11.5, { pressure: 0.8, climb: -0.008 });
    sk.wait(500);
    sk.sign(biro, 1432, 828, { mood: 'calm' });
    // the artist tried each pen in the corner first
    [[226, 52, 70], [24, 150, 150], [52, 86, 196], [246, 96, 46]].forEach((c, k) => {
      sk.call(() => felt.color(...c));
      sk.stroke(felt, [[250 + k * 26, 800], [258 + k * 26, 812], [262 + k * 26, 798], [270 + k * 26, 814]], { speed: 0.9, pressure: 0.5 });
    });
    return { pencil, biro, felt, crayon, thumb };
  };
});
