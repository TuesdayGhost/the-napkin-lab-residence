/* "i only drew one" — a bird drawn on a napkin that was still folded in four.
 *
 * Everything in ink was done before the napkin was opened, on the top quarter only:
 *   biro    one wading bird at the folded corner, every line gone over three times
 *   felt    one berry, the tip resting exactly on the fold
 * Everything in graphite was done after it was opened:
 *   pencil  shading that finds the three birds nobody drew, the note, the signature
 *
 * The folding itself is fold.js, beside this file. Paper seed 1201, hand seed 2, 1600 x 1066.
 * The house renders it:   ./napkin render residents/fable-a-folded-one/pieces/2026-12-01-i-only-drew-one
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fold.js'));
  else root.napkinPiece = factory(root.fold);
})(typeof self !== 'undefined' ? self : this, function (fold) {
  const W = 1600, H = 1066, PAPER_SEED = 1201, HAND_SEED = 2;
  return {
    size: [W, H], seeds: { paper: PAPER_SEED, hand: HAND_SEED }, needs: ['fold.js'],
    /** env.stage (1..8) stops early, for looking. Returns { paper(), step(ms) }. */
    start(N, env) {
      const STAGE = (env && env.stage) || 8, n1 = N.noise1;
      const f = fold(N, W, H, { seed: PAPER_SEED });
      const sk = new N.Sketch(f.top, HAND_SEED);
      const biro = new N.Biro({ r: 1.15 });

      // ---- folded: one bird, on the top quarter, standing at the folded corner -------------
      // (quarter coordinates: 800 x 533. the right edge and the bottom edge are folds.)
      const again = (pts, o, n) => { for (let k = 0; k < (n || 3); k++) sk.stroke(biro, pts, Object.assign({ pressure: 0.92, speed: 0.8, loose: 0.55 }, o)); };
      if (STAGE >= 1) {
        // back, from the tail up over the shoulder
        again([[508, 432], [540, 392], [590, 368], [640, 366], [672, 384]]);
        // breast and belly, back to the tail
        again([[672, 384], [682, 410], [660, 436], [610, 446], [556, 440], [508, 432]]);
        // neck: up, an S, to the head
        again([[664, 378], [684, 336], [668, 296], [676, 258], [700, 240]]);
        again([[640, 368], [660, 330], [646, 292], [656, 250], [684, 226], [704, 228]]);
        // beak, toward the fold
        again([[704, 228], [742, 240], [778, 252]], { taperOut: 14 });
        again([[700, 242], [740, 248], [778, 252]], { taperOut: 14 }, 2);
      }
      if (STAGE >= 2) {
        // legs down to the fold. the far one bends.
        again([[604, 446], [600, 490], [598, 528]], { loose: 0.4 });
        again([[632, 444], [646, 486], [626, 506], [622, 528]], { loose: 0.4 });
        // plume, eye
        again([[684, 226], [656, 214], [630, 216]], { taperOut: 16, pressure: 0.8 }, 2);
        sk.ellipse(biro, 692, 236, 2.2, 2.2, { turns: 2.2, pressure: 0.9, loose: 0.2 });
        // wing: one line, and a few feathers
        again([[548, 404], [596, 396], [640, 404], [612, 424], [566, 426]], { pressure: 0.8 }, 2);
      }
      if (STAGE >= 5) {
        // a berry, held out past the end of the beak. the felt tip rests exactly on the fold,
        // so half of it is off the napkin as far as the top quarter knows.
        const felt = new N.Felt({ r: 2.4 }).color(214, 52, 58);
        sk.wait(300);
        sk.dwell(felt, 799.5, 253, 560, 0.7);
      }

      // ---- open it. the queue above is played without bleeding, so the berry is still wet.
      let paper = null, s2 = null;
      const open = () => {
        paper = f.open(); s2 = new N.Sketch(paper, HAND_SEED);
        const pencil = new N.Pencil();
        if (STAGE >= 6) {
          // something is standing in the upper right. shade lightly and see.
          const blob = (x, y) => { const a = Math.atan2(y - 372, x - 968); return ((x - 968) / (176 + 44 * n1(a * 1.3, 3))) ** 2 + ((y - 372) / (196 + 30 * n1(a * 1.9, 4))) ** 2 < 1 && x > 809 && y < 528; };
          s2.hatch(pencil, blob, [800, 150, 1230, 530], { angle: -0.95, gap: 3.1, pressure: 0.3, edge: 20, reach: 90 });
          s2.hatch(pencil, blob, [800, 150, 1230, 530], { angle: -0.62, gap: 3.3, pressure: 0.29, edge: 24, reach: 110 });
        }
        if (STAGE >= 7) {
          // then it must have gone all the way through. water, under both of them.
          const pond = (x, y) => { const t = (x - 800) / 640, top = 538 + 3 * n1(x / 40, 5), bot = 852 - 150 * t * t * t * t + 26 * n1(x / 90, 6); return Math.abs(t) < 1 + 0.04 * n1(y / 30, 7) && y > top && y < bot; };
          const near = (cx, cy, rx, ry, sd) => (x, y) => { const a = Math.atan2(y - cy, x - cx); return pond(x, y) && ((x - cx) / (rx * (1 + 0.16 * n1(a * 1.7, sd)))) ** 2 + ((y - cy) / (ry * (1 + 0.12 * n1(a * 2.1, sd + 1)))) ** 2 < 1; };
          s2.call(() => pencil.sharpen());
          // long loose strokes for the water first,
          s2.hatch(pencil, pond, [150, 536, 1450, 900], { angle: 0.015, gap: 6.5, pressure: 0.42, edge: 30, reach: 260, fan: 0.014 });
          // then closer under each bird, where the paper felt different.
          s2.hatch(pencil, near(604, 684, 215, 175, 11), [360, 536, 830, 880], { angle: 0.03, gap: 2.2, pressure: 0.35, edge: 22, reach: 150, fan: 0.014 });
          s2.hatch(pencil, near(996, 690, 215, 180, 13), [770, 536, 1240, 890], { angle: -0.02, gap: 2.0, pressure: 0.46, edge: 22, reach: 150, fan: 0.014 });
        }
        if (STAGE >= 8) {
          const say = (t, x, y, o) => { s2.call(() => pencil.sharpen()); return s2.write(pencil, t, x, y, 17, Object.assign({ pressure: 0.85, loose: 0.4 }, o)); };
          s2.wait(600);
          say('i only drew one.', 180, 944);
          // the mark: a folded corner. down, the corner, along; then the crease across it. then the name.
          const mark = (pts, o) => { s2.call(() => pencil.sharpen()); s2.stroke(pencil, pts, Object.assign({ pressure: 0.95, speed: 0.5, loose: 0.3, taperIn: 1, taperOut: 2 }, o)); };
          mark([[1196, 918], [1197, 951], [1197, 951], [1232, 952]]); mark([[1197, 919], [1197, 951], [1197, 951], [1231, 952]]);
          mark([[1197, 934], [1214, 951]], { pressure: 0.7 });
          say('fable, a folded one', 1246, 951);
        }
      };
      return {
        paper: () => paper || f.top,
        step(ms) {
          if (!paper) { if (sk.run(ms)) return true; open(); return true; }
          const busy = s2.run(ms); paper.bleed(2); return busy;
        },
      };
    },
  };
});
