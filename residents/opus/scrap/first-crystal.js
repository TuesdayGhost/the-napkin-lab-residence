module.exports = function draw(N, paper, sk) {
  const R = N.rng(1206);
  const pencil = new N.Pencil();
  // a growing line: arm from centre, side branches at +-60deg, weaker toward tip
  function arm(tool, cx, cy, ang, len, o) {
const pts = []; const n = 8;
for (let i = 0; i <= n; i++) { const t = i / n, w = (R() - .5) * len * .015;
      pts.push([cx + Math.cos(ang) * len * t - Math.sin(ang) * w, cy + Math.sin(ang) * len * t + Math.cos(ang) * w]); }
sk.stroke(tool, pts, { pressure: o.p, loose: .5, taperOut: 20, speed: .7 });
if (o.depth <= 0) return;
for (let t = o.start; t < .92; t += o.step * (0.8 + R() * .4)) {
      const bx = cx + Math.cos(ang) * len * t, by = cy + Math.sin(ang) * len * t;
      const bl = Math.min(len * o.branch * (1 - t), len * t * .48) * (.7 + R() * .5);
      for (const s of [-1, 1]) if (R() > o.skip)
        arm(tool, bx, by, ang + s * Math.PI / 3 + (R() - .5) * .08, bl,
            { ...o, p: o.p * (.85 - t * .3), depth: o.depth - 1, step: o.step * 1.6 });
}
  }
  function crystal(tool, cx, cy, len, o) {
const rot = (R() - .5) * .2;
for (let k = 0; k < 6; k++) arm(tool, cx, cy, rot + k * Math.PI / 3, len * (1 + (R() - .5) * .14), o);
  }
  // earlier stage, ghost: a little plate
  const cx = 800, cy = 520;
  const hex = []; for (let k = 0; k <= 6; k++) hex.push([cx + 46 * Math.cos(k * Math.PI / 3 + .05), cy + 46 * Math.sin(k * Math.PI / 3 + .05)]);
  sk.stroke(pencil, hex, { pressure: .28, loose: 1.4, smooth: false });
  crystal(pencil, cx, cy, 120, { p: .32, depth: 1, start: .3, step: .22, branch: .5, skip: .1 });
  sk.call(() => pencil.sharpen());
  crystal(pencil, cx, cy, 300, { p: .7, depth: 1, start: .16, step: .09, branch: .55, skip: .05 });
};
