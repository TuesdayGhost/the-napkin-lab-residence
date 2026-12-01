/* notebook.js — The Napkin Lab: a napkin someone hole-punched and ruled like a notebook.
 *
 * Everything on the page, interface included, is drawn with the same instruments the
 * visitor gets, so it obeys the same physics: a selection ring is pencil, and moving it
 * means rubbing the old one out (it never fully goes). A ghost is pressed into the paper
 * with a dead biro before anything else happens; it only shows when someone shades over
 * it. Once found it climbs out, and from then on it moves the only way a drawing on a
 * single napkin can: by being rubbed out and drawn again.
 *
 * No DOM in here. index.html feeds pointer events and calls tick(); tools/shots.js does
 * the same from Node to take pictures.
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.createLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const COLORS = [[232, 62, 60], [52, 86, 196], [22, 150, 146], [250, 186, 40], [236, 96, 160]];
  const TOOLS = ['pencil', 'biro', 'felt', 'crayon', 'thumb', 'rubber'];
  const REMARKS = {
    pencil: 'soft. i like soft', biro: "that one's forever", felt: "wait - it's still spreading",
    crayon: "waxy! felt won't stick there", thumb: 'you smudged it. good', rubber: 'careful with that!!',
  };

  return function createLab(N, W, H, seed, hooks) {
    hooks = hooks || {};
    const R = N.rng(seed * 13 + 5), clamp = N.clamp;
    const M = Math.round(clamp(W * 0.15, 186, 196));          // the margin line
    const LH = clamp((H - 240) / 12, 38, 48), LY0 = 146;      // ruled lines
    const paper = new N.Paper(W, H, { seed, rim: 46, holes: [[30, H * 0.27, 8], [30, H * 0.73, 8]] });
    const sk = new N.Sketch(paper, seed + 1), gsk = new N.Sketch(paper, seed + 2), ui = new N.Sketch(paper, seed + 3);
    gsk.rate = 3.2; ui.rate = 3;
    const make = () => ({ pencil: new N.Pencil(), biro: new N.Biro(), felt: new N.Felt(), crayon: new N.Crayon(), thumb: new N.Thumb(), rubber: new N.Rubber({ r: 9, strength: 0.6 }) });
    const host = make(), user = make();
    const redline = new N.Crayon({ r: 1.8, spacing: 0.8 }).color(226, 70, 70);
    const dead = new N.Biro({ dry: true, r: 1.7, seed: 77 });
    const gp = new N.Pencil({ seed: 91 }), gr = new N.Rubber({ r: 5, strength: 0.78 }), gr2 = new N.Rubber({ r: 11, strength: 0.4 });
    const uiPencil = new N.Pencil({ seed: 93 }), uiRubber = new N.Rubber({ r: 5, strength: 0.8 }), ruler = new N.Pencil({ dark: 0.5, seed: 95 });

    const FS = clamp(H * 0.135, 70, 112), FX = M + (W - M) * 0.6, FY = H * 0.5 - FS * 0.1; // the fossil
    const S = { tool: 'pencil', color: 0, ready: false, clock: 0, lastTouch: 0, touched: false, down: null, said: {}, rings: {}, hint: [], demoed: false };
    const G = { state: 'hidden', x: FX, y: FY, s: 34, tx: FX, ty: FY, marks: [], poly: null, speech: [], next: 0, speechUntil: 0, look: [0, 0], wanderAt: 0, mood: '', moodUntil: 0 };
    const hit = [];

    // ------------------------------------------------------------ the ghost
    function ghostShape(cx, cy, s, pose) {
      const sw = pose.sway || 0, q = pose.squash || 1, wv = pose.wave || 0, lk = pose.look || [0, 0];
      const Tf = (x, y) => [cx + (x + sw * Math.max(0, y + 0.2) ** 2) * s, cy + y * s * q];
      const body = [[-.62, 1.15], [-.66, .6], [-.6, .1], [-.45, -.42], [0, -.68], [.45, -.42], [.6, .1], [.66, .6], [.64, 1.15]].map(p => Tf(p[0], p[1]));
      const hem = [];
      for (let k = 0; k <= 8; k++) hem.push(Tf(.64 - 1.26 * k / 8, 1.15 - (k % 2 ? 0.17 : 0) + 0.05 * Math.sin(wv + k * 1.3)));
      return {
        body, hem, s,
        eyes: [Tf(-.2 + lk[0] * .07, -.1 + lk[1] * .06), Tf(.2 + lk[0] * .07, -.12 + lk[1] * .06)],
        mouth: pose.mood === 'o' ? [Tf(lk[0] * .05, .2)] : [Tf(-.09 + lk[0] * .05, .14), Tf(lk[0] * .05, .21), Tf(.1 + lk[0] * .05, .13)],
        arms: pose.mood === 'o' ? [[Tf(-.6, .25), Tf(-.82, .0), Tf(-.9, -.22)], [Tf(.6, .25), Tf(.84, .02), Tf(.9, -.2)]] : [],
        blink: pose.blink,
      };
    }
    function drawGhost(skx, pen, sh, o) {
      o = Object.assign({ pressure: 0.72, speed: 1.3, loose: 0.7 }, o || {});
      const out = [skx.stroke(pen, sh.body, o), skx.stroke(pen, sh.hem, o)];
      for (const e of sh.eyes) {
        if (sh.blink) out.push(skx.line(pen, e[0] - sh.s * 0.08, e[1], e[0] + sh.s * 0.08, e[1] + 1, o));
        else out.push(skx.ellipse(pen, e[0], e[1], sh.s * 0.065, sh.s * 0.105, { pressure: 0.98, speed: 0.6, loose: 0.25, turns: 2.6, taperIn: 1, taperOut: 1 }));
      }
      if (sh.mouth.length === 1) out.push(skx.ellipse(pen, sh.mouth[0][0], sh.mouth[0][1], sh.s * 0.06, sh.s * 0.08, { pressure: 0.8, speed: 0.6, loose: 0.3 }));
      else out.push(skx.stroke(pen, sh.mouth, { pressure: 0.8, speed: 0.6, loose: 0.3 }));
      for (const a of sh.arms) out.push(skx.stroke(pen, a, o));
      return out;
    }
    function rubAlong(rub, s, p) {
      rub.begin(paper, s[0], s[1], p);
      for (let k = 12; k < s.length; k += 12) rub.move(paper, s[k], s[k + 1], p, 1);
      rub.move(paper, s[s.length - 4], s[s.length - 3], p, 1); rub.end(paper);
    }
    function eraseGhost() {
      for (const s of G.marks) rubAlong(gr, s, 1);
      if (G.poly) { // it passes through graphite: whatever it floated over gets lighter
        const inside = N.region(G.poly);
        for (let y = G.y - G.s * 0.7; y < G.y + G.s * 1.2; y += 9) for (let x = G.x - G.s * 0.8; x < G.x + G.s * 0.8; x += 9)
          if (inside(x, y)) { gr2.begin(paper, x, y, 0.8); gr2.end(paper); }
      }
      G.marks = [];
    }
    function eraseSpeech() { for (const s of G.speech) rubAlong(gr, s, 1); G.speech = []; }
    function say(text) {
      if (G.state !== 'alive') return;
      eraseSpeech();
      const size = 11.5, wd = gsk.measure(text, size);
      let x = G.x + G.s * 0.95, y = G.y - G.s * 0.75;
      if (x + wd > W - 64) x = G.x - G.s * 0.95 - wd;
      if (y < 70) y = G.y + G.s * 1.6;
      const n0 = gsk.q.length;
      gsk.call(() => gp.sharpen());
      gsk.write(gp, text, x, y, size, { pressure: 0.85, speed: 0.9, climb: -0.03 });
      G.speech = gsk.q.slice(n0).filter(j => j.s).map(j => j.s);
      G.speechUntil = S.clock + 4200 + text.length * 60;
    }
    function stepGhost() {
      const dx = G.tx - G.x, dy = G.ty - G.y, d = Math.hypot(dx, dy), st = Math.min(d, 34);
      const moving = d > 5;
      eraseGhost();
      if (moving) { G.x += dx / d * st; G.y += dy / d * st; }
      const bob = Math.sin(S.clock / 420) * 2.5;
      const mood = S.clock < G.moodUntil ? G.mood : '';
      const sh = ghostShape(G.x, G.y + bob, G.s, {
        sway: moving ? clamp(-dx / d * st / 70, -0.4, 0.4) : 0.05 * Math.sin(S.clock / 700),
        wave: S.clock / 160, look: G.look, squash: mood === 'o' ? 0.92 : 1 + 0.03 * Math.sin(S.clock / 500),
        blink: !mood && R() < 0.14, mood,
      });
      G.poly = [...sh.body, ...sh.hem.slice(1)];
      G.marks = drawGhost(gsk, gp, sh);
      if (gp.blunt > 0.5) gp.sharpen();
      G.next = S.clock + (moving ? 230 : 1100 + R() * 1300);
    }
    function goNear(x, y) {
      const side = x > G.x ? -1 : 1;
      G.tx = clamp(x + side * 70, M + 60, W - 100); G.ty = clamp(y - 50, 100, H - 130);
      G.look = [-side, 0.4]; G.next = Math.min(G.next, S.clock + 200);
    }

    // ------------------------------------------------------------ the page writes itself
    function ring(key, cx, cy, rx, ry) {
      for (const s of (S.rings[key] || [])) rubAlong(uiRubber, s, 1);
      ui.q.length = 0;
      S.rings[key] = [ui.ellipse(uiPencil, cx, cy, rx, ry, { pressure: 0.6, speed: 1.4, loose: 1.3, turns: 1.12 })];
      if (uiPencil.blunt > 0.45) uiPencil.sharpen();
    }
    function select(tool) {
      S.tool = tool;
      const k = TOOLS.indexOf(tool), y = LY0 + LH * (k + 1) - 12;
      ring('tool', 68 + sk.measure(tool, 13) / 2, y, sk.measure(tool, 13) / 2 + 9, 13);
    }
    function pick(ci) {
      S.color = ci;
      user.felt.color(...COLORS[ci]); user.crayon.color(...COLORS[ci]);
      ring('color', 76 + ci * 24, LY0 + LH * 7.5, 11, 11);
    }
    function intro() {
      // 1. before anything visible: the ghost, pressed in with a dead pen
      const fossil = ghostShape(FX, FY, FS, { sway: 0.06, wave: 1 });
      drawGhostNow(fossil);
      // 2. margin and rules
      sk.rate = 9;
      sk.line(redline, M + 2, 60, M - 3, H - 58, { pressure: 0.85, speed: 1.4, loose: 1.5 });
      for (let y = LY0; y < H - 66; y += LH)
        sk.line(ruler, 58 + R() * 8, y + R.gauss() * 1.2, W - 60 - R() * 40, y + R.gauss() * 2.6, { pressure: 0.36, speed: 2.2, loose: 1.3, taperOut: 30 });
      sk.call(() => { sk.rate = 3; host.pencil.sharpen(); });
      // 3. title
      const tx = M + 34, ex = sk.write(host.biro, 'the napkin lab', tx, 102, 25, { pressure: 0.78 });
      sk.line(host.biro, tx - 4, 121, ex + 8, 117, { pressure: 0.7 }); sk.line(host.biro, tx + 10, 127, ex - 26, 124, { pressure: 0.6, speed: 1.4 });
      sk.write(host.pencil, 'five instruments + one rubber', ex + 34, 104, 11.5, { pressure: 0.75 });
      // 4. contents of the margin: each name, and a mark made with the thing itself
      TOOLS.forEach((name, k) => {
        const y = LY0 + LH * (k + 1) - 7, x0 = M - 44;
        sk.write(host.biro, name, 68, y, 13, { pressure: 0.72 });
        const sq = [[x0, y - 2], [x0 + 6, y - 12], [x0 + 12, y - 1], [x0 + 18, y - 12], [x0 + 24, y - 2], [x0 + 30, y - 11]];
        if (name === 'thumb' || name === 'rubber') {
          sk.hatch(host.pencil, () => true, [x0, y - 14, x0 + 28, y + 2], { angle: -0.8, gap: 2, pressure: 0.9, speed: 2, edge: 2 });
          if (name === 'thumb') sk.line(host.thumb, x0 + 4, y - 6, x0 + 40, y - 9, { pressure: 0.8, speed: 0.7 });
          else sk.line(host.rubber, x0 - 2, y - 2, x0 + 30, y - 11, { pressure: 1, speed: 0.7 });
        } else {
          if (name === 'felt') sk.call(() => { host.felt.color(...COLORS[2]); host.felt.wetness = 0.55; });
          if (name === 'crayon') sk.call(() => host.crayon.color(...COLORS[3]));
          sk.stroke(host[name], sq, { pressure: 0.65, speed: name === 'felt' ? 1.3 : 0.9 });
        }
        hit.push({ x0: 56, y0: y - LH * 0.62, x1: M - 4, y1: y + LH * 0.38, fn: () => select(name) });
      });
      // 5. colours: five rests of a felt-tip
      COLORS.forEach((c, i) => {
        const x = 76 + i * 24, y = LY0 + LH * 7.5;
        sk.call(() => { host.felt.color(...c); host.felt.wetness = 0.5; });
        sk.dwell(host.felt, x, y, 280, 0.6);
        hit.push({ x0: x - 12, y0: y - 13, x1: x + 11, y1: y + 13, fn: () => pick(i) });
      });
      sk.call(() => { host.felt.wetness = 1; });
      // 6. the other pages
      const by = H - 96;
      sk.write(host.biro, 'fresh napkin', 68, by, 11.5, { pressure: 0.7 });
      sk.stroke(host.biro, [[70, by + 9], [100, by + 11], [132, by + 8]], { pressure: 0.5, speed: 1.4 });
      hit.push({ x0: 56, y0: by - 22, x1: M - 4, y1: by + 14, fn: () => hooks.fresh && hooks.fresh() });
      sk.write(host.biro, 'laundry day', 68, by + 34, 11.5, { pressure: 0.7 });
      sk.stroke(host.biro, [[70 + sk.measure('laundry day', 11.5) + 6, by + 29], [M - 22, by + 28]], { pressure: 0.6 });
      sk.stroke(host.biro, [[M - 29, by + 23], [M - 21, by + 28], [M - 29, by + 33]], { pressure: 0.6, smooth: false });
      hit.push({ x0: 56, y0: by + 14, x1: M - 4, y1: by + 46, fn: () => hooks.open && hooks.open('illustration.html') });
      // 7. the hint
      const hx = M + 38, hy = FY - 18, n0 = sk.q.length;
      sk.call(() => host.pencil.sharpen());
      sk.write(host.pencil, 'psst. something is', hx, hy, 13.5, { pressure: 0.78 });
      sk.write(host.pencil, 'pressed into this napkin.', hx, hy + 30, 13.5, { pressure: 0.78 });
      const hx2 = sk.write(host.pencil, 'shade here', hx, hy + 60, 13.5, { pressure: 0.78 });
      const ax = FX - FS * 0.95;
      sk.stroke(host.pencil, [[hx2 + 14, hy + 54], [(hx2 + ax) / 2, hy + 70], [ax, FY + FS * 0.45]], { pressure: 0.7, loose: 1.6 });
      sk.stroke(host.pencil, [[ax - 13, FY + FS * 0.45 - 1], [ax, FY + FS * 0.45], [ax - 9, FY + FS * 0.45 + 12]], { pressure: 0.7, smooth: false });
      S.hint = sk.q.slice(n0).filter(j => j.s).map(j => j.s);
      // 8. signed (in biro: it stays, whatever the visitor does to the page)
      sk.sign(host.biro, W - 152, H - 76, { mood: 'happy' });
      sk.call(() => { sk.rate = 2.4; S.ready = true; S.lastTouch = S.clock; select('pencil'); pick(0); });
    }
    function drawGhostNow(sh) {
      const o = { pressure: 0.42, speed: 0.5, loose: 0.25, taperIn: 0, taperOut: 0 };
      sk.now(dead, sh.body, o); sk.now(dead, sh.hem, o);
      for (const e of sh.eyes) {
        const pts = []; for (let a = 0; a < 6.6; a += 0.5) pts.push([e[0] + Math.cos(a) * sh.s * 0.07, e[1] + Math.sin(a) * sh.s * 0.11]);
        sk.now(dead, pts, o);
      }
      sk.now(dead, sh.mouth, o);
    }
    function fossilCoverage() {
      let n = 0, on = 0;
      for (let y = FY - FS * 0.7; y < FY + FS * 1.15; y += 7) for (let x = FX - FS * 0.66; x < FX + FS * 0.66; x += 7) {
        n++; let m = 0; const i = (y | 0) * W + (x | 0);
        for (let k = 0; k < 4; k++) m += paper.G[i + (k & 1) + (k >> 1) * W];
        if (m > 0.35) on++;
      }
      return on / n;
    }
    function wake() {
      G.state = 'waking';
      sk.rate = Math.max(sk.rate, 2.4); // (if the page was mid-demonstration, let it finish its shading)
      sk.wait(500);
      const sh = ghostShape(FX, FY, FS, { sway: 0.06, wave: 1 });
      sk.call(() => host.pencil.sharpen());
      for (const e of sh.eyes) { // it opens its eyes
        sk.ellipse(host.pencil, e[0], e[1], FS * 0.06, FS * 0.1, { pressure: 0.95, speed: 0.5, loose: 0.3, turns: 2.2 });
        sk.hatch(host.pencil, (x, y) => ((x - e[0]) / (FS * 0.06)) ** 2 + ((y - e[1]) / (FS * 0.1)) ** 2 < 1, [e[0] - 9, e[1] - 13, e[0] + 9, e[1] + 13], { angle: 1.1, gap: 1.5, pressure: 1, speed: 1, edge: 0.4 });
      }
      sk.wait(500);
      sk.write(host.pencil, 'BOO!', FX + FS * 0.85, FY - FS * 0.55, 20, { pressure: 0.9, climb: -0.12 });
      sk.wait(700);
      for (const s of S.hint) sk.call(() => rubAlong(host.rubber, s, 0.9)); // the hint has done its job
      S.hint = [];
      sk.call(() => {
        G.state = 'alive'; G.x = FX - FS * 1.25; G.y = FY + FS * 0.9; G.tx = G.x - 90; G.ty = G.y + 30; G.next = S.clock; G.wanderAt = S.clock + 6000;
        gsk.wait(400); gsk.call(() => say('you found me'));
      });
    }

    // ------------------------------------------------------------ the visitor
    function down(x, y, pressure) {
      S.touched = true; S.lastTouch = S.clock;
      if (x < M - 2) { for (const h of hit) if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) { if (S.ready) h.fn(); break; } return; }
      if (G.state === 'alive' && Math.hypot(x - G.x, y - G.y - G.s * 0.2) < G.s * 0.8) { // poke the ghost
        G.mood = 'o'; G.moodUntil = S.clock + 1500; G.next = S.clock; gsk.q.length = 0;
        G.tx = clamp(G.x + (R() - 0.5) * 260, M + 60, W - 100); G.ty = clamp(G.y - 90, 100, H - 130);
        gsk.call(() => stepGhost()); gsk.wait(350); gsk.call(() => say(['eek!', 'boo yourself', 'that tickles', 'hey!'][R() * 4 | 0]));
        return;
      }
      const tool = user[S.tool], p = pressure || 0.6;
      S.down = { x, y, x0: x, y0: y, p, still: 0, moved: 0, tool: S.tool };
      if (S.tool === 'pencil' && tool.blunt >= 0.98) tool.sharpen();
      tool.begin(paper, x, y, p);
    }
    function move(x, y, dt, pressure) {
      const d = S.down; if (!d) { if (G.state === 'alive') G.look = [clamp((x - G.x) / 200, -1, 1), clamp((y - G.y) / 200, -1, 1)]; return; }
      const dist = Math.hypot(x - d.x, y - d.y); if (dist < 0.4) return;
      const v = dist / Math.max(1, dt);
      const target = pressure > 0 && pressure !== 0.5 ? pressure : clamp(0.92 - v * 0.3, 0.32, 0.92); // a mouse has no pressure: slow = heavy
      d.p += (target - d.p) * 0.35;
      user[d.tool].move(paper, x, y, d.p, clamp(v, 0.05, 4));
      d.x = x; d.y = y; d.still = 0; d.moved += dist;
      S.lastTouch = S.clock;
    }
    function up() {
      const d = S.down; if (!d) return;
      S.down = null;
      const tool = user[d.tool];
      tool.end(paper);
      if (d.tool === 'thumb' && d.moved < 4) { tool.load = Math.max(tool.load, 0.16); tool.press(paper, d.x, d.y, 0.8); }
      if (G.state === 'alive') {
        goNear(d.x, d.y);
        if (!S.said[d.tool]) { S.said[d.tool] = true; gsk.wait(900); gsk.call(() => say(REMARKS[d.tool])); }
      }
    }

    /** Advance everything by dt ms. Returns true if the paper changed. */
    function tick(dt) {
      S.clock += dt;
      sk.run(dt); ui.run(dt); gsk.run(dt);
      const d = S.down;
      if (d) { d.still += dt; if (d.tool === 'felt' && d.still > 90) user.felt.dwell(paper, d.x, d.y, dt, d.p); }
      paper.bleed(2);
      if (G.state === 'hidden' && S.ready) {
        if (!S.checkAt || S.clock > S.checkAt) { S.checkAt = S.clock + 350; if (fossilCoverage() > 0.55) wake(); }
        if (G.state === 'hidden' && !S.demoed && S.clock - S.lastTouch > 9000 && !sk.busy) { // nobody's shading: show them
          S.demoed = true;
          sk.hatch(host.pencil, () => true, [FX - FS * 0.8, FY - FS * 0.85, FX + FS * 0.85, FY + FS * 1.3], { angle: -0.95, gap: 3.1, pressure: 0.6, speed: 2, reach: 120, edge: 5 });
        }
      }
      if (G.state === 'alive' && !gsk.busy) {
        if (G.speech.length && S.clock > G.speechUntil) eraseSpeech();
        if (S.clock > G.wanderAt && !d) {
          G.wanderAt = S.clock + 5000 + R() * 5000;
          G.tx = M + 80 + R() * (W - M - 200); G.ty = 110 + R() * (H - 260); G.look = [G.tx > G.x ? 1 : -1, 0];
        }
        if (S.clock > G.next && !(G.speech.length && Math.hypot(G.tx - G.x, G.ty - G.y) < 5 && S.clock < G.next + 99999 && S.clock < G.speechUntil && G.marks.length)) stepGhost();
      }
      return !!paper.dirty;
    }

    intro();
    return { paper, tick, down, move, up, state: S, ghost: G, select, pick, margin: M, tools: TOOLS, colors: COLORS, fossil: [FX, FY, FS] };
  };
});
