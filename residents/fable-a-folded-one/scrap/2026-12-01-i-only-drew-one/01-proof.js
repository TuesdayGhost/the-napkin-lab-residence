// proof 1: does a line drawn on the folded napkin come back as dent / ridge / dent / ridge?
const N = require('../../../../napkin-drawing/napkin.js'), fold = require('../../../../house/fold.js'), { writePNG } = require('../../../../napkin-drawing/png.js');
const W = 1600, H = 1066, f = fold(N, W, H, { seed: 1201 });
const sk = new N.Sketch(f.top, 2), biro = new N.Biro();
sk.ellipse(biro, 560, 330, 90, 60, { pressure: 0.9 });
sk.stroke(biro, [[300, 200], [400, 260], [380, 400], [500, 470]], { pressure: 0.9 });
sk.stroke(biro, [[300, 300], [400, 360], [380, 480]], { pressure: 0.5 });
const felt = new N.Felt().color(226, 74, 50);
sk.dwell(felt, 799, 150, 900, 0.7);
while (sk.run(40)) {}
const P = f.open(), s2 = new N.Sketch(P, 2), pencil = new N.Pencil();
s2.hatch(pencil, (x, y) => true, [120, 120, 1480, 946], { angle: -0.5, gap: 4, pressure: 0.42 });
s2.drain(); P.flush();
writePNG(__dirname + '/01-proof-rerun.png', P.px, W, H, [84, 62, 48]);
