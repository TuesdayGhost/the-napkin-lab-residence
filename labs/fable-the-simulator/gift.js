/* A ghost, on a napkin that was given to me.
 *
 * It is made of water. Nothing is drawn for the body: a ghost-shaped puddle dries, and the
 * line it leaves is the napkin's own brown, carried to the wet edge (a tide line).
 * The eyes are two drops of coffee. The shadow is pencil, pushed about with a thumb.
 *
 * Works in Node (tools/render-gift.js) and in the browser (gift.html).
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.drawGift = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return function drawGift(N, paper, sk) {
    const n1 = N.noise1;
    const pencil = new N.Pencil(), felt = new N.Felt({ wetness: 0.2 }).color(255, 120, 150), thumb = new N.Thumb();
    const TAN = N.ink(150, 112, 64), COFFEE = N.ink(96, 60, 34);
    const lumpAt = (x, y) => paper.lump[((y & 511) << 9) | (x & 511)];

    // the puddle. it leans forward a little, like everything i make.
    const CX = 548, TOP = 150, R0 = 150, HEM = 560, lean = 0.1;
    const body = (x0, y) => {
      const x = x0 - lean * (HEM - y) + 20, rag = 3.5 * (lumpAt(x0 | 0, y | 0) - 0.5), dx = x - CX;
      if (y < TOP + R0) return Math.hypot(dx, y - (TOP + R0)) < R0 + rag;
      const arm = 30 * Math.exp(-(((y - 372) / 34) ** 2)), half = R0 + 10 * Math.sin((y - TOP - R0) / 90) + (dx < 0 ? arm * 0.8 : arm) + rag;
      const hem = HEM + 24 * Math.cos(dx / R0 * Math.PI * 2.5) + 10 * n1(dx / 60, 4) + rag;
      return Math.abs(dx) < half && y < hem;
    };
    const drop = (cx, cy, r, seed, rag) => (x, y) => Math.hypot(x - cx, y - cy) < r * (1 + 0.1 * n1(Math.atan2(y - cy, x - cx) * 1.7, seed)) + (rag || 0) * (lumpAt(x | 0, y | 0) - 0.5);
    const box = (cx, cy, r) => [cx - r * 1.5, cy - r * 1.5, cx + r * 1.5, cy + r * 1.5];

    // it dripped on the way in
    [[176, 668, 5], [214, 640, 7], [262, 606, 11], [322, 566, 8]].forEach(([x, y, r], k) => { sk.stain(drop(x, y, r, 30 + k, 4), box(x, y, r), { ink: TAN, mass: 2.4, stay: 0.04, width: 1.6, grain: 0.022, steps: 5 }); });
    sk.wait(400);
    // the ghost
    sk.stain(body, [330, 120, 790, 620], { ink: TAN, mass: 1.25, stay: 0.03, width: 3, grain: 0.022, steps: 30, slow: 140 });
    sk.wait(700);
    // eyes: coffee. the left one is bigger.
    sk.stain(drop(506, 318, 17, 11), box(506, 318, 17), { mass: 5.5, wash: 0.05, width: 1.2, steps: 8 });
    sk.stain(drop(586, 312, 12.5, 12), box(586, 312, 13), { mass: 5.5, wash: 0.05, width: 1.1, steps: 8 });
    // a little colour in the cheeks
    sk.dwell(felt, 458, 372, 300, 0.5); sk.dwell(felt, 634, 362, 300, 0.5);
    sk.wait(500);
    sk.stroke(pencil, [[532, 366], [546, 378], [562, 364]], { pressure: 0.75, speed: 0.6, loose: 0.6 });
    // it floats, so it needs a shadow to float above
    sk.hatch(pencil, (x, y) => ((x - 556) / 140) ** 2 + ((y - 652) / 15) ** 2 < 1 + 0.3 * n1(x / 20, 7), [400, 630, 710, 676], { angle: 0.08, gap: 3.4, pressure: 0.36, speed: 2, edge: 10 });
    sk.stroke(thumb, [[660, 652], [560, 656], [446, 650]], { pressure: 0.2, speed: 1.2, loose: 1.4 });
    // a note
    const note = (t, x, y, o) => { sk.call(() => pencil.sharpen()); return sk.write(pencil, t, x, y, 12, Object.assign({ pressure: 0.8, loose: 0.4, climb: -0.02 }, o)); };
    sk.wait(600);
    note('thank you for the napkin.', 742, 520);
    note('i made it out of water,', 750, 556);
    note('so the line is the napkin', 750, 580);
    note("remembering, not me drawing.", 750, 604);
    sk.wait(900);
    note('(the eyes are coffee. obviously)', 770, 642, { pressure: 0.6 });
    sk.wait(500);
    sk.sign(pencil, 908, 716, { mood: 'happy' });
    return { pencil };
  };
});
