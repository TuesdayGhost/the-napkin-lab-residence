/* summer.js — sheet 15, "Once again".
 *
 * From a memory given to me: cycling beside rice paddies on a humid night at the end of the
 * rainy season, frogs in chorus, and the smell of growing grass that makes you think the
 * door to summer has opened again.
 *
 * What stayed with me, and what this file does about it:
 *   - At night you cannot see green. It arrives through the nose. So the map is drawn in
 *     night tones, and the green exists only in a circle that travels with the rider.
 *   - Frogs nearest to something that moves go quiet. So the same circle is silent.
 *   - Neighbouring tree frogs take turns (Aihara et al.). Each ring is one call, and each
 *     frog calls in the gaps its neighbours leave. Their phases come from a small
 *     simulation below, not from random numbers.
 *   - "Once again": the crossing loops.
 *
 * Nothing in the picture uses a filter. It is paths, patterns, gradients, masks and SMIL,
 * because everything here moves and has to be cheap to redraw.
 * Scale: 1 px is about 25 cm. One crossing takes P seconds, about 20 km/h.
 */
'use strict';
module.exports = function (kit) {
  const { sheet, SOFT, SERIF, MONO } = kit;
  const X = 104, Y = 92, W = 992, H = 600;
  const P = 56;          // seconds for the rider to travel the whole road, then again
  const T = 1.9;         // seconds per frog call. the real thing is about four calls a second
  const QUIET = 80;      // px: how near the rider has to be for a frog to stop
  const DOOR = 96;       // px: radius of the circle in which the green comes back
  const NOW = 0.40;      // where in the crossing the still picture is taken
  const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2), f3 = v => (+v).toFixed(4);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- the ground
  // A slope with some weather in it. Sliced at even heights it becomes terraces, and every
  // slice line is a levee. (Study 09 found this look by accident; here I need to know where
  // the lines are, so the ground is computed instead of filtered.)
  const hash = (ix, iy) => { let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  const fbm = (x, y) => 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.1 + 9.2, y * 2.1 + 3.7) + 0.15 * vnoise(x * 4.3 + 1.3, y * 4.3 + 7.9);
  const hAt = (px, py) => { const u = (px - X) / W, v = (py - Y) / H;
    return 0.95 - 0.55 * u - 0.42 * v + 0.1 * Math.sin(u * 5.2 + 1.1) * Math.cos(v * 3.1) + 0.34 * (fbm(px / 310 + 4.1, py / 310 + 1.7) - 0.5); };

  const CELL = 8, PADC = 3, NI = W / CELL + 1 + 2 * PADC, NJ = H / CELL + 1 + 2 * PADC;
  const nodeX = i => X + (i - PADC) * CELL, nodeY = j => Y + (j - PADC) * CELL;
  const grid = []; let hmin = 9, hmax = -9;
  for (let j = 0; j < NJ; j++) { grid.push([]); for (let i = 0; i < NI; i++) {
    const edge = i === 0 || j === 0 || i === NI - 1 || j === NJ - 1, v = edge ? -9 : hAt(nodeX(i), nodeY(j));
    grid[j].push(v); if (!edge) { hmin = Math.min(hmin, v); hmax = Math.max(hmax, v); } } }

  // marching squares, with the pieces chained into closed loops
  function loopsAt(L) {
    const pts = new Map(), segs = [], at = new Map();
    const cross = (key, x0, y0, v0, x1, y1, v1) => { if (!pts.has(key)) { const t = clamp((L - v0) / (v1 - v0), 0, 1); pts.set(key, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } return key; };
    for (let j = 0; j < NJ - 1; j++) for (let i = 0; i < NI - 1; i++) {
      const tl = grid[j][i], tr = grid[j][i + 1], br = grid[j + 1][i + 1], bl = grid[j + 1][i];
      const c = (tl >= L ? 8 : 0) | (tr >= L ? 4 : 0) | (br >= L ? 2 : 0) | (bl >= L ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const x0 = nodeX(i), x1 = nodeX(i + 1), y0 = nodeY(j), y1 = nodeY(j + 1);
      const top = () => cross('h' + i + ',' + j, x0, y0, tl, x1, y0, tr), bot = () => cross('h' + i + ',' + (j + 1), x0, y1, bl, x1, y1, br);
      const lef = () => cross('v' + i + ',' + j, x0, y0, tl, x0, y1, bl), rig = () => cross('v' + (i + 1) + ',' + j, x1, y0, tr, x1, y1, br);
      const mid = (tl + tr + br + bl) / 4 >= L, add = (a, b) => segs.push([a, b]);
      switch (c) {
        case 1: case 14: add(lef(), bot()); break;
        case 2: case 13: add(bot(), rig()); break;
        case 3: case 12: add(lef(), rig()); break;
        case 4: case 11: add(top(), rig()); break;
        case 6: case 9: add(top(), bot()); break;
        case 7: case 8: add(top(), lef()); break;
        case 5: if (mid) { add(top(), lef()); add(bot(), rig()); } else { add(top(), rig()); add(lef(), bot()); } break;
        case 10: if (mid) { add(top(), rig()); add(lef(), bot()); } else { add(top(), lef()); add(bot(), rig()); } break;
      }
    }
    segs.forEach((s, k) => { for (const key of s) { if (!at.has(key)) at.set(key, []); at.get(key).push(k); } });
    const used = new Uint8Array(segs.length), loops = [];
    for (let k = 0; k < segs.length; k++) {
      if (used[k]) continue;
      const loop = [], start = segs[k][0]; let cur = k, key = segs[k][1]; used[k] = 1; loop.push(pts.get(start));
      for (let guard = 0; guard < 1e5 && key !== start; guard++) {
        loop.push(pts.get(key));
        const next = at.get(key).find(q => !used[q]); if (next === undefined) break;
        used[next] = 1; key = segs[next][0] === key ? segs[next][1] : segs[next][0]; cur = next;
      }
      if (loop.length > 3) loops.push(loop);
    }
    return loops;
  }
  const chaikin = loop => { const out = []; for (let k = 0; k < loop.length; k++) { const a = loop[k], b = loop[(k + 1) % loop.length]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } return out; };
  const K = 15, levels = [];
  for (let k = 0; k < K; k++) {
    const L = hmin + (hmax - hmin) * (k + 0.7) / (K + 0.4), loops = loopsAt(L);
    levels.push({ L, loops, d: loops.map(l => 'M' + chaikin(l).map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z').join('') });
  }

  // ---------------------------------------------------------------- the road, and where the rider is at any moment
  const RC = [[-80, 505], [210, 560], [380, 330], [640, 345], [860, 358], [960, 470], [1290, 380]];
  const ROAD = `M${RC[0]}C${RC[1]} ${RC[2]} ${RC[3]}C${RC[4]} ${RC[5]} ${RC[6]}`;
  const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
  const rp = []; for (let s = 0; s < 2; s++) for (let k = (s ? 1 : 0); k <= 500; k++) rp.push(bez(RC[s * 3], RC[s * 3 + 1], RC[s * 3 + 2], RC[s * 3 + 3], k / 500));
  const cum = [0]; for (let k = 1; k < rp.length; k++) cum.push(cum[k - 1] + Math.hypot(rp[k][0] - rp[k - 1][0], rp[k][1] - rp[k - 1][1]));
  const LEN = cum[cum.length - 1];
  const roadAt = s => { s = clamp(s, 0, LEN); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const t = (s - cum[lo]) / (cum[hi] - cum[lo] || 1), a = rp[lo], b = rp[hi]; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, nx: -(b[1] - a[1]), ny: b[0] - a[0] }; };
  const distToRoad = (x, y) => { let m = 1e9; for (let k = 0; k < rp.length; k += 4) m = Math.min(m, Math.hypot(rp[k][0] - x, rp[k][1] - y)); return m; };
  const riderAt = t => roadAt(LEN * (((t % P) + P) % P) / P);
  const lamps = [250, 470, 690, 910, 1130].map((s, k) => { const q = roadAt(s), n = Math.hypot(q.nx, q.ny), side = k % 2 ? -1 : 1; return [q.x + q.nx / n * 10 * side, q.y + q.ny / n * 10 * side]; });

  // ---------------------------------------------------------------- the frogs
  // They sit on the levees (field recordings find them along the paddy edges), keep their
  // distance from each other, and avoid calling over their neighbours.
  const r = rng(77), cand = [];
  for (const lv of levels) for (const loop of lv.loops) for (let k = 0; k < loop.length; k += 2) { const p = loop[k]; if (p[0] > X + 10 && p[0] < X + W - 10 && p[1] > Y + 10 && p[1] < Y + H - 10 && distToRoad(p[0], p[1]) > 15) cand.push(p); }
  for (let k = cand.length - 1; k > 0; k--) { const q = (r() * (k + 1)) | 0; [cand[k], cand[q]] = [cand[q], cand[k]]; }
  const frogs = [];
  for (const p of cand) { if (frogs.length >= 150) break; if (frogs.every(f => Math.hypot(f.x - p[0], f.y - p[1]) > 31)) frogs.push({ x: p[0], y: p[1], ph: r() * Math.PI * 2 }); }
  for (let step = 0; step < 5000; step++) {                 // each frog is pushed away from the phase of the frogs near it
    const d = frogs.map(() => 0);
    for (let a = 0; a < frogs.length; a++) for (let b = a + 1; b < frogs.length; b++) {
      const dist = Math.hypot(frogs[a].x - frogs[b].x, frogs[a].y - frogs[b].y); if (dist > 150) continue;
      const w = Math.exp(-dist / 42) * Math.sin(frogs[a].ph - frogs[b].ph); d[a] += w; d[b] -= w;
    }
    frogs.forEach((f, k) => { f.ph += 0.06 * d[k]; });
  }
  let turn = 0, pairs = 0;                                    // how well did they end up taking turns?
  for (const a of frogs) { let best = null, bd = 1e9; for (const b of frogs) { if (a === b) continue; const dd = Math.hypot(a.x - b.x, a.y - b.y); if (dd < bd) { bd = dd; best = b; } } turn += Math.abs(Math.atan2(Math.sin(a.ph - best.ph), Math.cos(a.ph - best.ph))); pairs++; }
  console.log('  summer: ' + frogs.length + ' frogs, mean phase gap to nearest neighbour ' + Math.round(turn / pairs * 180 / Math.PI) + '° (180° is perfect turn-taking), road ' + Math.round(LEN) + ' px');

  const t0 = NOW * P, BEGIN = `begin="${f2(-t0)}s"`;
  let frogSvg = '', dots = '';
  frogs.forEach((f, k) => {
    const rr = rng(k * 13 + 5), shy = 2.5 + rr() * 5;        // some frogs take longer to start again than others
    let tin = null, tout = null;
    for (let t = 0; t <= P; t += 0.1) { const q = riderAt(t); if (Math.hypot(q.x - f.x, q.y - f.y) < QUIET) { if (tin === null) tin = t; tout = t; } }
    let gate = '';
    if (tin !== null) {
      const a = clamp(tin - 0.5, 0.01, P - 0.05), b = clamp(tin, a + 0.01, P - 0.04), c = clamp(tout + shy, b + 0.01, P - 0.03), e = clamp(c + 1.6, c + 0.01, P - 0.01);
      gate = `<animate attributeName="opacity" dur="${P}s" ${BEGIN} repeatCount="indefinite" values="1;1;0;0;1;1" keyTimes="0;${f3(a / P)};${f3(b / P)};${f3(c / P)};${f3(e / P)};1"/>`;
    }
    const off = f2(-(f.ph / (Math.PI * 2)) * T - 3 * T), big = f1(11 + rr() * 6);
    frogSvg += `\n      <g>${gate}<circle cx="${f1(f.x)}" cy="${f1(f.y)}" r="1"><animate attributeName="r" dur="${T}s" begin="${off}s" repeatCount="indefinite" values="0.6;${big}" calcMode="spline" keyTimes="0;1" keySplines=".3 .35 .6 1"/><animate attributeName="opacity" dur="${T}s" begin="${off}s" repeatCount="indefinite" values=".85;.5;0" keyTimes="0;.3;1"/></circle></g>`;
    dots += `<circle cx="${f1(f.x)}" cy="${f1(f.y)}" r="1.1"/>`;
  });

  // a few stars standing in the water
  let stars = ''; const rs = rng(5);
  for (let k = 0; k < 150; k++) stars += `<circle cx="${f1(X + rs() * W)}" cy="${f1(Y + rs() * H)}" r="${f2(0.35 + rs() * 0.6)}" opacity="${f2(0.25 + rs() * 0.6)}"/>`;

  // ---------------------------------------------------------------- drawing
  const rows = (id, k, stroke, w) => `<pattern id="${id}${k}" width="4.2" height="4.7" patternUnits="userSpaceOnUse" patternTransform="rotate(${-38 + ((k * 47) % 56) - 28})"><path d="M0 2.35h2.4" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/></pattern>`;
  const nightWater = k => { const v = ((k * 7) % 5 - 2) * 2.4; return `rgb(${Math.round(12 + v)},${Math.round(23 + v * 1.4)},${Math.round(28 + v * 1.6)})`; };
  const greenWater = k => { const v = ((k * 7) % 5 - 2) * 2; return `rgb(${Math.round(13 + v)},${Math.round(50 + v * 2)},${Math.round(28 + v)})`; };
  let defs = `
  <clipPath id="s-pic"><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="2"/></clipPath>
  <path id="s-road" d="${ROAD}"/>`;
  for (let k = -1; k < K; k++) defs += '\n  ' + rows('s-rn', k + 1, '#36575a', 0.85) + rows('s-rg', k + 1, '#8ff882', 1.05);
  levels.forEach((lv, k) => { defs += `\n  <path id="s-lv${k}" fill-rule="evenodd" d="${lv.d}"/>`; });
  defs += `
  <radialGradient id="s-door"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff"/><stop offset=".8" stop-color="#666"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="s-doorm" maskUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}">
    <circle r="${DOOR}" fill="url(#s-door)"><animateMotion dur="${P}s" ${BEGIN} repeatCount="indefinite"><mpath href="#s-road"/></animateMotion></circle>
  </mask>
  <radialGradient id="s-scent"><stop offset="0" stop-color="#9dffa0" stop-opacity=".2"/><stop offset=".55" stop-color="#6fe08a" stop-opacity=".1"/><stop offset="1" stop-color="#6fe08a" stop-opacity="0"/></radialGradient>
  <radialGradient id="s-lamp"><stop offset="0" stop-color="#fff0c6" stop-opacity=".62"/><stop offset=".12" stop-color="#ffe2a4" stop-opacity=".3"/><stop offset=".45" stop-color="#e8cf9a" stop-opacity=".09"/><stop offset="1" stop-color="#d8c79a" stop-opacity="0"/></radialGradient>
  <radialGradient id="s-beam"><stop offset="0" stop-color="#fff6d8" stop-opacity=".7"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
  <linearGradient id="s-gust" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8e0cf" stop-opacity="0"/><stop offset=".5" stop-color="#a8e0cf" stop-opacity=".075"/><stop offset="1" stop-color="#a8e0cf" stop-opacity="0"/></linearGradient>
  <radialGradient id="s-vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`;
  const ground = (water, pat, levee, lw, road, roadEdge) => `
      <rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="${water(-1)}"/><rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#${pat}0)"/>${levels.map((_, k) => `
      <use href="#s-lv${k}" fill="${water(k)}"/><use href="#s-lv${k}" fill="url(#${pat}${k + 1})" stroke="${levee}" stroke-width="${lw}" stroke-linejoin="round"/>`).join('')}
      <use href="#s-road" fill="none" stroke="${roadEdge}" stroke-width="12.5"/><use href="#s-road" fill="none" stroke="${road}" stroke-width="10.5"/>`;
  const motion = extra => `<animateMotion dur="${P}s" ${BEGIN} repeatCount="indefinite"${extra || ''}><mpath href="#s-road"/></animateMotion>`;
  const body = `
  <g clip-path="url(#s-pic)">
    <g>${ground(nightWater, 's-rn', '#3d4f4d', 1.5, '#161b1e', '#343d3f')}
    </g>
    <g fill="#cfe0ea" opacity=".5">${stars}</g>
    <g mask="url(#s-doorm)">${ground(greenWater, 's-rg', '#a87a48', 1.9, '#2b2a22', '#5a5340')}
    </g>
    <circle r="${Math.round(DOOR * 1.25)}" fill="url(#s-scent)" style="mix-blend-mode:screen">${motion()}</circle>
    <g style="mix-blend-mode:screen">${lamps.map(l => `<circle cx="${f1(l[0])}" cy="${f1(l[1])}" r="150" fill="url(#s-lamp)"/>`).join('')}</g>
    <g fill="#fff3d0">${lamps.map(l => `<circle cx="${f1(l[0])}" cy="${f1(l[1])}" r="1.7"/>`).join('')}</g>
    <g transform="rotate(-24 600 392)"><rect x="-460" y="-200" width="330" height="1200" fill="url(#s-gust)" style="mix-blend-mode:screen"><animateTransform attributeName="transform" type="translate" from="0 0" to="1900 0" dur="27s" begin="-11s" repeatCount="indefinite"/></rect></g>
    <g fill="#d8f2c4" opacity=".75">${dots}</g>
    <g fill="none" stroke="#cfe9dc" stroke-width=".9">${frogSvg}
    </g>
    <g>${motion(' rotate="auto"')}<ellipse cx="15" cy="0" rx="19" ry="7.5" fill="url(#s-beam)"/><circle r="2.1" fill="#fff8e2"/></g>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#s-vig)"/>
  </g>
  <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="2" fill="none" stroke="#0a1012" stroke-width="1.2"/>
  <text x="${X}" y="${Y + H + 25}" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${SOFT}">Once again. The door travels with you. Inside it the frogs fall quiet and the green comes back.</text>
  <text x="${X}" y="${Y + H + 41}" font-family="${MONO}" font-size="10" fill="${SOFT}">one crossing takes ${P} s, then it opens again. each ring is one frog call, slowed about seven times.</text>`;
  sheet({ file: '15-once-again.svg', n: '15', title: 'Once again', header: false, defs, body, hole: [X, Y, W, H] });
};
