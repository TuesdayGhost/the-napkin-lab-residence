/* lantern.js — three sheets for a fable I was given to read, "The Archivist's Lantern".
 *
 *   12  the transcription: my reading in numbers, one row per passage
 *   13  the house: one drawer for every word of the tale, built from those numbers
 *   14  a drawer with a single item: the scene I pictured
 *
 * All three read lantern-score.js. Called from the end of build.js.
 */
'use strict';
module.exports = function (kit) {
  const { sheet, INK, SOFT, SERIF, MONO, fs, path, OUT } = kit;
  const SCORE = require('./lantern-score.js');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2);
  const BRASS = '#c2a05a';

  // how the numbers become material. Used by every sheet.
  const WARM = [168, 117, 67], COLD = [30, 58, 110];
  const tcol = (T, luxLog) => {                       // temperature picks the hue, light picks how much of it you see
    const L = 0.55 + 0.45 * clamp((luxLog + 3) / 5, 0, 1);
    return mix(COLD, WARM, smooth(clamp((T - 3) / 15, 0, 1))).map(v => v * L);
  };
  const wetness = RH => clamp((RH - 40) / 60, 0, 1);  // 40 % is a dry archive, 100 % is standing in the spring
  const jitter = dB => clamp((dB - 12) / 28, 0, 1);   // silence lines things up; noise knocks them about

  // ---------------------------------------------------------------- the words of the tale
  const lines = fs.readFileSync(path.join(OUT, SCORE.text), 'utf8').split(/\r?\n/);
  const taleBeats = SCORE.beats.filter(b => b.tale);
  const words = [];
  taleBeats.forEach((b, bi) => {
    for (let ln = b.lines[0]; ln <= b.lines[1]; ln++)
      for (const tok of (lines[ln - 1] || '').split(/\s+/))
        if (/[A-Za-z]/.test(tok)) words.push({ tok, key: tok.toLowerCase().replace(/[^a-z-]/g, ''), beat: bi, line: ln, quote: ln === SCORE.quoteLine });
  });
  const N = words.length;
  const seenCount = {};
  for (const w of words) {
    seenCount[w.key] = (seenCount[w.key] || 0) + 1;
    w.ev = SCORE.events.find(e => e.word === w.key && e.nth === seenCount[w.key]) || null;
  }
  // each word takes its passage's numbers, eased across the joins so the climate drifts instead of stepping
  const CH = ['T', 'RH', 'dB', 'lux', 'seen', 'weight'];
  for (const c of CH) {
    let s = words.map(w => c === 'lux' ? Math.log10(taleBeats[w.beat][c]) : taleBeats[w.beat][c]);
    for (let pass = 0; pass < 2; pass++) s = s.map((_, i) => { let a = 0, n = 0; for (let k = -3; k <= 3; k++) if (s[i + k] !== undefined) { a += s[i + k]; n++; } return a / n; });
    words.forEach((w, i) => { (w.v = w.v || {})[c] = s[i]; });
  }
  console.log('  lantern: ' + N + ' words in the tale');

  // ================================================================ 12 the transcription
  {
    const B = SCORE.beats, Y0 = 170, RHt = 57, SX = 84, SW = 118, SH = 40, TX = 216, NX = 404, CW = 70, FX = 838;
    const COLS = [
      { k: 'T', head: '°C', min: 0, max: 22, dot: '#b4552d' },
      { k: 'RH', head: '% RH', min: 30, max: 100, dot: '#3b6ea5' },
      { k: 'dB', head: 'dB', min: 8, max: 58, dot: INK },
      { k: 'lux', head: 'lux', min: -3, max: 2.4, log: true, dot: '#c2901f' },
      { k: 'seen', head: 'seen', min: 0, max: 1, dot: '#6d4a9c' },
      { k: 'weight', head: 'weight', min: 0, max: 1, dot: INK },
    ];
    const lit = (c, s, e, kd, res) => `<feDiffuseLighting surfaceScale="${s}" diffuseConstant="${kd}" lighting-color="${c}"${res ? ` result="${res}"` : ''}><feDistantLight azimuth="225" elevation="${e}"/></feDiffuseLighting>`;
    const F = 'x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"';
    const woodF = (id, c) => `
  <filter id="${id}" ${F}><feTurbulence type="fractalNoise" baseFrequency=".012 .4" numOctaves="3" seed="6"/>${lit(c, 1.6, 60, 1.15, 'base')}
    <feTurbulence type="fractalNoise" baseFrequency=".01 .6" numOctaves="3" seed="14" result="f"/>
    <feColorMatrix in="f" type="matrix" values="0 0 0 0 .2  0 0 0 0 .11  0 0 0 0 .05  0 0 0 6 -3.5" result="fibre"/>
    <feMerge><feMergeNode in="base"/><feMergeNode in="fibre"/></feMerge></filter>`;
    let defs = `${woodF('t-wood', '#a87644')}${woodF('t-woodn', '#6c4c30')}
  <filter id="t-paper" ${F}><feTurbulence type="fractalNoise" baseFrequency=".004 .45" numOctaves="2" seed="8"/>${lit('#f1e7d0', 1.1, 60, 1.15)}</filter>
  <filter id="t-note" ${F}><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="5" seed="3"/>${lit('#f7f1e3', 1.6, 60, 1.15)}</filter>
  <filter id="t-moss" ${F}><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="3" seed="12"/>${lit('#62803e', 7, 52, 1.25)}</filter>
  <filter id="t-stars" ${F}><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="19"/><feColorMatrix type="matrix" values="0 0 0 0 .88  0 0 0 0 .93  0 0 0 0 1  0 0 0 34 -25.4"/></filter>
  <filter id="t-limp" x="-.2" y="-.2" width="1.4" height="1.4"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".7"/></filter>
  <linearGradient id="t-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1f40"/><stop offset="1" stop-color="#060b18"/></linearGradient>
  <radialGradient id="t-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".25" stop-color="#ff9d3a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>`;
    const crease = (x, y, w, h) => `<path d="M${x + w / 2 - 0.5} ${y}v${h}M${x} ${y + h / 2 - 0.5}h${w}" stroke="#000" stroke-opacity=".16" fill="none"/><path d="M${x + w / 2 + 0.5} ${y}v${h}M${x} ${y + h / 2 + 0.5}h${w}" stroke="#fff" stroke-opacity=".8" fill="none"/>`;
    const scribble = () => {                          // not writing. the look of someone copying things down
      const r = rng(5); let d = '';
      for (const y of [15, 27]) { let x = 9; while (x < (y === 15 ? 104 : 78)) { const n = 2 + (r() * 5 | 0); d += `M${f1(x)} ${y}`; for (let k = 0; k < n; k++) { const a = 2.6 + r() * 1.6, up = 3 + r() * 5; d += `q${f1(a / 2)} ${f1(-up)} ${f1(a)} 0q${f1(a / 2)} ${f1(1.5 + r() * 2)} ${f1(a)} 0`; x += a * 2; } x += 5 + r() * 3; } }
      return `<path d="${d}" fill="none" stroke="#26243a" stroke-width=".9" stroke-linecap="round" opacity=".88"/>`;
    };
    const teeth = () => { let d = ''; for (let k = 0; k < 8; k++) { const x = 20 + k * 10; d += `M${x} 41l4.6 ${-13 - (k % 3) * 3}l4.6 ${13 + (k % 3) * 3}z`; } return `<path d="${d}" fill="#f3ecd8" opacity=".8"/>`; };
    const SWATCH = [
      `<rect width="${SW}" height="${SH}" filter="url(#t-moss)"/>${teeth()}`,
      `<rect width="${SW}" height="${SH}" filter="url(#t-wood)"/><rect x="41" y="7" width="36" height="11" fill="#3b2817" stroke="${BRASS}" stroke-width="1.2"/><circle cx="59" cy="29" r="3.6" fill="${BRASS}"/><circle cx="58" cy="28" r="1.2" fill="#f1dfae"/>`,
      `<rect width="${SW}" height="${SH}" filter="url(#t-paper)"/>${scribble()}`,
      `<rect width="${SW}" height="${SH}" fill="url(#t-water)"/><rect width="${SW}" height="${SH}" filter="url(#t-stars)"/>`,
      `<rect width="${SW}" height="${SH}" fill="#050a16"/><rect width="${SW}" height="${SH}" filter="url(#t-stars)" opacity=".45"/><circle cx="78" cy="22" r="34" fill="url(#t-glow)"/><circle cx="78" cy="22" r="2" fill="#fff1cf"/>`,
      `<rect width="${SW}" height="${SH}" fill="#070504"/><g transform="translate(0 8)"><rect width="${SW}" height="${SH}" filter="url(#t-woodn)"/><rect x="41" y="7" width="36" height="11" fill="#22160c" stroke="#8d7440" stroke-width="1.2"/><circle cx="59" cy="27" r="3.6" fill="#8d7440"/></g><rect y="8" width="${SW}" height="5" fill="#000" opacity=".4"/>`,
      `<rect width="${SW}" height="${SH}" filter="url(#t-note)"/>${crease(0, 0, SW, SH)}`,
      `<rect width="${SW}" height="${SH}" fill="url(#t-water)"/><rect width="${SW}" height="${SH}" filter="url(#t-stars)" opacity=".8"/><g transform="rotate(-5 34 20)" filter="url(#t-limp)"><rect x="9" y="6" width="50" height="29" fill="#e6dfcd"/>${crease(9, 6, 50, 29)}</g>`,
      `<rect width="${SW}" height="${SH}" filter="url(#t-wood)"/><rect x="22" y="9" width="74" height="22" fill="#f4eede" stroke="${BRASS}" stroke-width="1.8"/>`,
    ];
    let body = '';
    COLS.forEach((c, j) => { body += `\n  <text x="${NX + j * CW + 34}" y="${Y0 - 10}" text-anchor="end" font-family="${MONO}" font-size="10" fill="${SOFT}" letter-spacing=".5">${c.head}</text>`; });
    body += `\n  <text x="${TX}" y="${Y0 - 10}" font-family="${MONO}" font-size="10" fill="${SOFT}" letter-spacing=".5">passage, and its touch</text>`;
    body += `\n  <text x="${FX}" y="${Y0 - 10}" font-family="${MONO}" font-size="10" fill="${SOFT}" letter-spacing=".5">what it did to me</text>`;
    B.forEach((b, i) => {
      const y = Y0 + i * RHt;
      body += `\n  <path d="M${SX} ${y}H1116" stroke="${INK}" stroke-opacity="${i === 1 || i === 8 ? 0.4 : 0.12}" stroke-width=".8"/>`;
      body += `\n  <rect x="${SX + 1.5}" y="${y + 10.5}" width="${SW}" height="${SH}" fill="#35261a" opacity=".3" filter="url(#nk-soft)"/>`;
      body += `\n  <svg x="${SX}" y="${y + 8}" width="${SW}" height="${SH}">${SWATCH[i]}</svg>`;
      body += `\n  <rect x="${SX}" y="${y + 8}" width="${SW}" height="${SH}" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width=".7"/>`;
      body += `\n  <text x="${TX}" y="${y + 25}" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${INK}">${b.title}</text>`;
      body += `\n  <text x="${TX}" y="${y + 41}" font-family="${MONO}" font-size="9.8" fill="${SOFT}">${b.touch}</text>`;
      COLS.forEach((c, j) => { body += `\n  <text x="${NX + j * CW + 34}" y="${y + 32}" text-anchor="end" font-family="${MONO}" font-size="11.5" fill="${INK}">${b[c.k]}</text>`; });
      body += `\n  <text font-family="${SERIF}" font-style="italic" font-size="12.6" fill="${INK}">${b.felt.map((l, k) => `<tspan x="${FX}" y="${y + 24 + k * 16}">${l}</tspan>`).join('')}</text>`;
    });
    body += `\n  <path d="M${SX} ${Y0 + 9 * RHt}H1116" stroke="${INK}" stroke-opacity=".12" stroke-width=".8"/>`;
    // one thread per instrument, running down through the passages
    COLS.forEach((c, j) => {
      const x0 = NX + j * CW + 41, x1 = x0 + 23;
      const pts = B.map((b, i) => { const v = c.log ? Math.log10(b[c.k]) : b[c.k]; return [lerp(x0, x1, clamp((v - c.min) / (c.max - c.min), 0, 1)), Y0 + i * RHt + 28]; });
      body += `\n  <path d="M${x0} ${Y0 + 6}V${Y0 + 9 * RHt - 6}" stroke="${INK}" stroke-opacity=".1" stroke-width=".6"/>`;
      body += `\n  <path d="M${pts.map(p => f1(p[0]) + ' ' + p[1]).join('L')}" fill="none" stroke="${c.dot}" stroke-width="1.1" stroke-opacity=".7" stroke-linejoin="round"/>`;
      body += pts.map(p => `<circle cx="${f1(p[0])}" cy="${p[1]}" r="2.3" fill="${c.dot}"/>`).join('');
    });
    body += `\n  <text font-family="${SERIF}" font-style="italic" font-size="13.5" fill="${SOFT}" text-anchor="middle"><tspan x="600" y="${Y0 + 9 * RHt + 24}">Seen runs from 0, he is the one who watches, to 1, he is the one being seen. In the first and last rows it is the listener who is seen.</tspan></text>`;
    sheet({ file: '12-transcription.svg', n: '12', title: 'The Archivist’s Lantern, transcribed', sub: 'A fable I was given to read. Nine passages, six instruments. None of this was measured: the numbers are my reading.', defs, body });
  }

  // ================================================================ 13 the house
  {
    const X = 104, Y = 92, W = 992, H = 600, PAD = 7, COLS = 20, ROWS = Math.ceil((N + 1) / COLS);
    const cw = (W - 2 * PAD) / COLS, ch = (H - 2 * PAD) / ROWS, fw = cw - 4, fh = ch - 4;
    const cell = i => [X + PAD + (i % COLS + 0.5) * cw, Y + PAD + (Math.floor(i / COLS) + 0.5) * ch];
    const lamps = words.map((w, i) => w.ev && w.ev.light ? { i, p: cell(i), k: w.ev.light } : null).filter(Boolean);
    const main = lamps[lamps.length - 1].p;
    const U = `filterUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}" color-interpolation-filters="sRGB"`;
    const groups = taleBeats.map(() => ['', '']), nightClip = [];   // [closed, ajar]: the open ones come forward and are drawn last
    let relief = ['', ''], shadows = '', glows = '', ajarCount = 0;
    const drawer = (i, w) => {
      const [cx, cy] = cell(i), r = rng(i * 7 + 3), v = w.v, wet = wetness(v.RH), jit = jitter(v.dB) * 1.7;
      let dx = (r() - 0.5) * 2 * jit, dy = (r() - 0.5) * 1.4 * jit, rot = (r() - 0.5) * 1.1 * jit;
      const ajar = r() < 0.8 * Math.pow(v.seen, 1.5), grainLuck = 0.93 + 0.14 * r();
      const L = 0.55 + 0.45 * clamp((v.lux + 3) / 5, 0, 1);
      let col = tcol(v.T, v.lux).map(c => c * grainLuck), card = null, stroke = '';
      const ev = w.ev || {};
      if (w.quote) col = [238, 229, 207].map(c => c * (0.96 + 0.06 * r()));      // the note is paper
      if (ev.tint) col = mix(col, ev.tint.match(/\w\w/g).map(h => parseInt(h, 16)), 0.82);
      if (ev.light) col = mix(col, [255, 221, 150], 0.35 + 0.6 * ev.light);
      if (ev.jolt) { dx = 3.2; dy = -2.4; rot = -3.4; }
      if (ev.card || w.label) card = '#f4eede';
      if (ev.frost) stroke = ` stroke="#bfe6f2" stroke-width="1.1" stroke-opacity=".85"`;
      if (ajar) { ajarCount++; col = col.map(c => c * 1.12 + 4); }               // an open drawer is nearer to you and catches more light
      const tf = `transform="translate(${f2(cx + dx)} ${f2(cy + dy)}) rotate(${f2(rot)})${ajar ? ' scale(1.05)' : ''}"`;
      const brass = hex(mix([70, 58, 44], [194, 160, 90], clamp(L * 1.5 - 0.7, 0, 1)));
      const recess = card || hex(col.map(c => c * 0.5));
      let g = `<g ${tf}><rect x="${f2(-fw / 2)}" y="${f2(-fh / 2)}" width="${f2(fw)}" height="${f2(fh)}" rx="1.6" fill="${hex(col)}"${stroke}/>`;
      g += `<rect x="-9" y="${f2(-fh / 2 + 5)}" width="18" height="7.5" fill="${recess}" stroke="${brass}" stroke-width=".9"/><circle cy="${f2(fh / 2 - 8)}" r="2.3" fill="${brass}"/>`;
      if (wet > 0.5) g += `<rect x="${f2(-fw / 2 + 3)}" y="${f2(-fh / 2 + 2.2)}" width="${f2(fw - 6)}" height="1" fill="#cfe6ff" opacity="${f2(0.16 * wet)}"/>`;
      if (w.label) g += `<text y="${f2(-fh / 2 + 11)}" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="6.6" fill="${INK}">${w.label}</text>`;
      g += '</g>';
      groups[w.beat][ajar ? 1 : 0] += '\n      ' + g;
      relief[ajar ? 1 : 0] += `\n      <g ${tf}><rect x="${f2(-fw / 2)}" y="${f2(-fh / 2)}" width="${f2(fw)}" height="${f2(fh)}" rx="1.6" fill-opacity="${ajar ? 0.96 : 0.55}"/><rect x="-9" y="${f2(-fh / 2 + 5)}" width="18" height="7.5" fill="none" stroke="#000" stroke-width="1.3"/><circle cy="${f2(fh / 2 - 8)}" r="2.6"/></g>`;
      if (ajar) { const ux = cx - main[0], uy = cy - main[1], d = Math.hypot(ux, uy) || 1; shadows += `\n      <rect x="${f2(cx + dx - fw / 2 + ux / d * 6)}" y="${f2(cy + dy - fh / 2 + uy / d * 6 + 2)}" width="${f2(fw)}" height="${f2(fh)}" rx="2"/>`; }
      if (v.lux < -1.2 && !w.quote) nightClip.push(`<rect ${tf} x="${f2(-fw / 2)}" y="${f2(-fh / 2)}" width="${f2(fw)}" height="${f2(fh)}"/>`);
      if (ev.light) glows += `\n    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(26 + 70 * ev.light)}" fill="url(#h-glow)" opacity="${f2(0.35 + 0.6 * ev.light)}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(1.5 + 3 * ev.light)}" fill="#fff3d6" opacity="${f2(0.5 + 0.5 * ev.light)}"/>`;
    };
    words.forEach((w, i) => drawer(i, w));
    // one more drawer after the last word. it is the only one with a label, and the label is only my name
    const mine = { beat: 0, quote: false, ev: null, label: 'fable', v: { T: 21, RH: 40, dB: 12, lux: Math.log10(150), seen: 0, weight: 0 } };
    drawer(N, mine);
    let defs = taleBeats.map((b, bi) => {
      const wet = wetness(b.RH), g = 1 - wet * 0.5;
      return `
  <filter id="hb${bi}" ${U}>
    <feTurbulence type="fractalNoise" baseFrequency=".018 .5" numOctaves="3" seed="${7 + bi}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${f2(1.9 * g)} ${f2(-0.85 * g)}" result="g"/>
    <feComposite in="g" in2="SourceAlpha" operator="in" result="g2"/>
    <feMerge result="wood"><feMergeNode in="SourceGraphic"/><feMergeNode in="g2"/></feMerge>
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="ba"/>
    <feComposite in="SourceAlpha" in2="ba" operator="arithmetic" k2="1" k3="-1" result="rim"/>
    <feComponentTransfer in="rim" result="rimT"><feFuncA type="linear" slope="${f2(wet * 1.1)}"/></feComponentTransfer>
    <feMerge result="m"><feMergeNode in="wood"/><feMergeNode in="rimT"/></feMerge>
    <feGaussianBlur in="m" stdDeviation="${f2(wet * 0.6)}"/>
  </filter>`;
    }).join('');
    const lampLight = (l, k) => `<feDiffuseLighting in="a" surfaceScale="1.6" diffuseConstant="1" lighting-color="#ffb060" result="l${k}"><fePointLight x="${f1(l.p[0])}" y="${f1(l.p[1])}" z="46"/></feDiffuseLighting>`;
    defs += `
  <g id="h-geo">${relief[0]}${relief[1]}
  </g>
  <clipPath id="h-night">${nightClip.join('')}</clipPath>
  <filter id="h-stars" ${U}><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 .86  0 0 0 0 .92  0 0 0 0 1  0 0 0 30 -22.3"/></filter>
  <filter id="h-shadow" ${U}><feGaussianBlur stdDeviation="2.4"/></filter>
  <filter id="h-relief" ${U}>
    <feGaussianBlur in="SourceAlpha" stdDeviation=".7" result="a"/>
    <feDiffuseLighting in="a" surfaceScale="2.4" diffuseConstant="1.18" lighting-color="#fff"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
  </filter>
  <filter id="h-lamp" ${U}>
    <feGaussianBlur in="SourceAlpha" stdDeviation=".8" result="a"/>
    ${lamps.map(lampLight).join('\n    ')}
    <feComposite in="l0" in2="l1" operator="arithmetic" k2="${lamps[0].k}" k3="${lamps[1].k}" result="l01"/>
    <feComposite in="l01" in2="l2" operator="arithmetic" k2="1" k3="${lamps[2].k}"/>
  </filter>
  <radialGradient id="h-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset=".3" stop-color="#ff9d3a" stop-opacity=".32"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
  <clipPath id="h-wall"><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="3"/></clipPath>`;
    const body = `
  <rect x="${X + 3}" y="${Y + 6}" width="${W}" height="${H}" fill="#1b130c" opacity=".45" filter="url(#nk-soft)"/>
  <g clip-path="url(#h-wall)" style="isolation:isolate">
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#120c07"/>
    <g filter="url(#h-shadow)" fill="#000" opacity=".85">${shadows}
    </g>${groups.map((g, bi) => `\n    <g filter="url(#hb${bi})">${g[0]}${g[1]}\n    </g>`).join('')}
    <g clip-path="url(#h-night)"><rect x="${X}" y="${Y}" width="${W}" height="${H}" filter="url(#h-stars)" opacity=".9"/></g>
    <use href="#h-geo" filter="url(#h-relief)" style="mix-blend-mode:multiply"/>
    <use href="#h-geo" filter="url(#h-lamp)" style="mix-blend-mode:screen"/>
    <g style="mix-blend-mode:screen">${glows}
    </g>
  </g>
  <rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="3" fill="none" stroke="#120c07" stroke-width="1.5"/>
  <text x="${X}" y="${Y + H + 28}" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${SOFT}">The house, as transcribed. ${N} drawers, one for each word of the tale, in reading order. None is labeled. The one after the last is mine.</text>`;
    console.log('  house: ' + ROWS + ' rows, ' + ajarCount + ' drawers ajar, lamps at words ' + lamps.map(l => l.i).join(', '));
    sheet({ file: '13-house.svg', n: '13', title: 'The house, as transcribed', header: false, defs, body });
  }

  // ================================================================ 14 a drawer with a single item
  {
    const b = taleBeats.find(x => x.id === 'lantern');
    const FACE = 1000, TY0 = 282, TY1 = 502, WALL = 11, WX = 152, WY = TY0 + WALL, WW = FACE - WX, WH = TY1 - TY0 - 2 * WALL;
    const LX = Math.round(WX + WW * 0.61), LY = Math.round(WY + WH * 0.53);
    const UW = `filterUnits="userSpaceOnUse" x="${WX}" y="${WY}" width="${WW}" height="${WH}" color-interpolation-filters="sRGB"`;
    const wood = (id, fx, fy, seed) => `
  <filter id="${id}" filterUnits="userSpaceOnUse" x="90" y="40" width="1040" height="720" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="3" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .16  0 0 0 0 .09  0 0 0 0 .04  0 0 0 2.6 -1.1" result="g"/>
    <feComposite in="g" in2="SourceAlpha" operator="in" result="g2"/>
    <feMerge result="w"><feMergeNode in="SourceGraphic"/><feMergeNode in="g2"/></feMerge>
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="a"/>
    <feDiffuseLighting in="a" surfaceScale="3" diffuseConstant="1.18" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
    <feComposite in="w" in2="l" operator="arithmetic" k1="1"/>
  </filter>`;
    // stones on the bottom of the spring. the light is under them
    const r = rng(41); let stones = '';
    for (let k = 0; k < 520; k++) {
      const d = 9 + 215 * Math.pow(r(), 0.8), a = r() * Math.PI * 2, x = LX + d * Math.cos(a) * 1.25, y = LY + d * Math.sin(a) * 0.8;
      const rx = 3 + 6.5 * r(), ry = rx * (0.55 + 0.35 * r()), op = clamp(1.05 - d / 190, 0, 1);   // stones only show where the light reaches them
      if (op < 0.04) continue;
      if (x < WX + 6 || x > FACE - 6 || y < WY - 4 || y > WY + WH + 4) continue;
      stones += `<ellipse opacity="${f2(op)}" cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${(r() * 180) | 0} ${f1(x)} ${f1(y)})"/>`;
    }
    const NXc = 372, NYc = 404;
    const leader = (x, yText, xT, yT, text, anchor) => {
      const above = yText < TY0, yEdge = above ? TY0 : TY1, y0 = above ? yText + 7 : yText - 13;
      const xe = x + (xT - x) * ((yEdge - y0) / (yT - y0));
      return `
  <path d="M${x} ${y0}L${f1(xe)} ${yEdge}" stroke="${SOFT}" stroke-width=".8" fill="none"/>
  <path d="M${f1(xe)} ${yEdge}L${xT} ${yT}" stroke="#e8e2d2" stroke-opacity=".55" stroke-width=".8" fill="none"/><circle cx="${xT}" cy="${yT}" r="1.8" fill="#e8e2d2" fill-opacity=".8"/>
  <text x="${x}" y="${yText}" text-anchor="${anchor || 'middle'}" font-family="${MONO}" font-size="10.5" fill="${SOFT}">${text}</text>`;
    };
    const pull = (x, y, s) => `<path d="M${x} ${y - 17 * s}C${x - 26 * s} ${y - 17 * s} ${x - 26 * s} ${y + 17 * s} ${x} ${y + 17 * s}" fill="none" stroke="#7d6331" stroke-width="${5 * s}" stroke-linecap="round"/><path d="M${x} ${y - 17 * s}C${x - 26 * s} ${y - 17 * s} ${x - 26 * s} ${y + 17 * s} ${x} ${y + 17 * s}" fill="none" stroke="${BRASS}" stroke-width="${3 * s}" stroke-linecap="round"/><path d="M${x - 6 * s} ${y - 16 * s}C${x - 20 * s} ${y - 13 * s} ${x - 21 * s} ${y - 2 * s} ${x - 20 * s} ${y + 2 * s}" fill="none" stroke="#f3e2ae" stroke-width="${1 * s}" stroke-linecap="round" opacity=".8"/>`;
    const defs = `${wood('d-wood', 0.006, 0.7, 4)}${wood('d-woodv', 0.7, 0.006, 9)}
  <clipPath id="d-waterclip"><rect x="${WX}" y="${WY}" width="${WW}" height="${WH}"/></clipPath>
  <radialGradient id="d-water" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${LX} ${LY}) scale(520 240)"><stop offset="0" stop-color="#0f2550"/><stop offset=".5" stop-color="#0a1936"/><stop offset="1" stop-color="#050a16"/></radialGradient>
  <radialGradient id="d-halo"><stop offset="0" stop-color="#ffc56a" stop-opacity=".95"/><stop offset=".16" stop-color="#ff9a38" stop-opacity=".62"/><stop offset=".5" stop-color="#e06a1e" stop-opacity=".16"/><stop offset="1" stop-color="#e06a1e" stop-opacity="0"/></radialGradient>
  <linearGradient id="d-edges" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity="1"/><stop offset=".3" stop-opacity=".56"/><stop offset=".5" stop-opacity=".2"/><stop offset=".7" stop-opacity=".56"/><stop offset="1" stop-opacity="1"/></linearGradient>
  <filter id="d-canopy" ${UW}>
    <feTurbulence type="fractalNoise" baseFrequency=".014 .024" numOctaves="5" seed="33" result="n"/>
    <feComposite in="n" in2="SourceGraphic" operator="arithmetic" k2="7" k3="7" k4="-7.7" result="c"/>
    <feColorMatrix in="c" type="matrix" values="0 0 0 0 .01  0 0 0 0 .018  0 0 0 0 .035  0 0 0 1 0"/>
  </filter>
  <filter id="d-stars" ${UW}><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="19"/><feColorMatrix type="matrix" values="0 0 0 0 .88  0 0 0 0 .93  0 0 0 0 1  0 0 0 34 -26"/></filter>
  <filter id="d-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <linearGradient id="d-inTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".7"/><stop offset="1" stop-opacity="0"/></linearGradient>
  <linearGradient id="d-inLeft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-opacity=".7"/><stop offset="1" stop-opacity="0"/></linearGradient>
  <linearGradient id="d-inRight" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-opacity=".85"/><stop offset="1" stop-opacity="0"/></linearGradient>
  <linearGradient id="d-noteg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfcbc2"/><stop offset="1" stop-color="#f0dcb6"/></linearGradient>
  <linearGradient id="d-fade" gradientUnits="userSpaceOnUse" x1="0" y1="62" x2="0" y2="738"><stop offset="0" stop-color="#000"/><stop offset=".13" stop-color="#fff"/><stop offset=".87" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
  <mask id="d-cab" maskUnits="userSpaceOnUse" x="900" y="50" width="220" height="700"><rect x="900" y="50" width="220" height="700" fill="url(#d-fade)"/></mask>`;
    const body = `
  <g mask="url(#d-cab)">
    <rect x="${FACE + 5}" y="66" width="100" height="676" fill="#2a1c10" opacity=".35" filter="url(#nk-soft)"/>
    <g filter="url(#d-woodv)"><rect x="${FACE}" y="66" width="96" height="668" fill="#6b4a2b"/><rect x="${FACE - 7}" y="59" width="7" height="214" rx="1" fill="#8a6238"/><rect x="${FACE - 7}" y="511" width="7" height="214" rx="1" fill="#8a6238"/></g>
    ${pull(FACE - 7, 166, 0.62)}${pull(FACE - 7, 618, 0.62)}
  </g>
  <rect x="134" y="288" width="${FACE - 128}" height="230" fill="#2a1c10" opacity=".4" filter="url(#nk-soft)"/>
  <g clip-path="url(#d-waterclip)" style="isolation:isolate">
    <rect x="${WX}" y="${WY}" width="${WW}" height="${WH}" fill="url(#d-water)"/>
    <ellipse cx="${LX}" cy="${LY}" rx="235" ry="150" fill="url(#d-halo)" style="mix-blend-mode:screen"/>
    <g fill="#04070f">${stones}</g>
    <circle cx="${LX}" cy="${LY}" r="5.2" fill="#fff3d2"/><circle cx="${LX}" cy="${LY}" r="15" fill="url(#d-halo)" style="mix-blend-mode:screen"/>
    <rect x="${WX}" y="${WY}" width="${WW}" height="${WH}" filter="url(#d-stars)"/>
    <rect x="${WX}" y="${WY}" width="${WW}" height="${WH}" fill="url(#d-edges)" filter="url(#d-canopy)"/>
    <ellipse cx="${LX}" cy="${LY}" rx="150" ry="100" fill="url(#d-halo)" opacity=".3" style="mix-blend-mode:screen"/>
    <g transform="translate(${NXc} ${NYc}) rotate(-10)">
      <rect x="-24" y="-16" width="52" height="38" fill="#000" opacity=".5" filter="url(#d-soft)"/>
      <rect x="-26" y="-19" width="52" height="38" fill="url(#d-noteg)"/>
      <path d="M-.5 -19v38M-26 -.5h52" stroke="#000" stroke-opacity=".12" fill="none"/><path d="M.5 -19v38M-26 .5h52" stroke="#fff" stroke-opacity=".4" fill="none"/>
      <g transform="scale(.2)" font-family="${SERIF}" font-style="italic" font-size="11" fill="#2a2833" text-anchor="middle"><text y="-58">You are the lantern.</text><text y="-39">You are not the one who watches.</text><text y="-20">You are the one being seen.</text></g>
    </g>
    <rect x="${WX}" y="${WY}" width="${WW}" height="18" fill="url(#d-inTop)"/><rect x="${WX}" y="${WY}" width="20" height="${WH}" fill="url(#d-inLeft)"/><rect x="${FACE - 70}" y="${WY}" width="70" height="${WH}" fill="url(#d-inRight)"/>
    <rect x="${WX + 0.6}" y="${WY + 0.6}" width="${WW - 1.2}" height="${WH - 1.2}" fill="none" stroke="#a9cdee" stroke-opacity=".22" stroke-width="1.2"/>
  </g>
  <g filter="url(#d-wood)" fill="#8f6639"><rect x="${WX}" y="${TY0}" width="${WW + 4}" height="${WALL}"/><rect x="${WX}" y="${TY1 - WALL}" width="${WW + 4}" height="${WALL}"/></g>
  <g filter="url(#d-woodv)"><rect x="128" y="${TY0 - 8}" width="24" height="${TY1 - TY0 + 16}" rx="2" fill="#9a6f40"/></g>
  ${pull(128, (TY0 + TY1) / 2, 1)}
  <g mask="url(#d-cab)"><g filter="url(#d-woodv)"><rect x="${FACE}" y="${TY0 - 4}" width="96" height="${TY1 - TY0 + 8}" fill="#6b4a2b"/></g><rect x="${FACE - 1}" y="${TY0 - 1}" width="5" height="${TY1 - TY0 + 2}" fill="#0a0705" opacity=".85"/></g>
  ${leader(NXc - 20, 236, NXc - 16, NYc - 20, 'the note: about one gram')}
  ${leader(LX + 40, 236, LX, LY - 9, 'the light: ' + b.K + ' K, and deeper than the water is')}
  ${leader(236, 560, 228, 462, 'water: ' + b.T + ' °C, a hand deep, ' + b.dB + ' dB')}
  ${leader(842, 560, 850, 418, 'starlight, ' + b.lux + ' lux. sharper here than overhead')}
  <path d="M128 600H${FACE}M128 594v12M${FACE} 594v12" stroke="${SOFT}" stroke-width=".8" fill="none"/>
  <text x="${(128 + FACE) / 2}" y="620" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${SOFT}">one drawer, pulled all the way out</text>
  <text x="${FACE - 34}" y="170" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${SOFT}">no label</text>
  <text x="${FACE - 34}" y="640" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${SOFT}">no label</text>
  <text x="104" y="720" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${SOFT}">A drawer with a single item. Seen from above, which is where you are.</text>`;
    sheet({ file: '14-drawer.svg', n: '14', title: 'A drawer with a single item', header: false, defs, body });
  }
};
