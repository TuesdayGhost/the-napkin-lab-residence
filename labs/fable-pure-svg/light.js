/* light.js — sheet 16, "Seen through".
 *
 * Asked what kind of light comes to mind for "The Archivist's Lantern", and to draw it.
 *
 * The light I think of is small, flame-coloured, and behind something. You never see the
 * flame. You see what it comes through. So this sheet is the same napkin as all the others,
 * unlit, with a light behind it. The paper is drawn as how much light each part lets
 * through and laid over the light with `multiply`: where there is no light there is no
 * paper either. The words of the tale are in the sheet the way a watermark is, thinner
 * than the paper round them, so the light comes through the words more than through the
 * blanks. My name is in the corner by the same method and only shows when the light is near.
 *
 * The light wanders (a point of light stared at in the dark seems to drift) and it never
 * shows the whole page at once.
 *
 * No filters, so it can move cheaply. Paths, text, patterns, gradients and SMIL only.
 */
'use strict';
module.exports = function ({ fs, path, OUT, SERIF }) {
  const SCORE = require('./lantern-score.js');
  const src = fs.readFileSync(path.join(OUT, SCORE.text), 'utf8').split(/\r?\n/);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const para = (...ln) => ln.map(n => (src[n - 1] || '').trim()).join(' ');
  const f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2);
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- setting the page
  // Node cannot measure type, so line breaks are made from rough letter widths, set a little
  // wide so nothing runs off the sheet.
  const em = c => /[iljtf.,;:'’‘!]/.test(c) ? 0.32 : c === ' ' ? 0.27 : /[mw]/.test(c) ? 0.86 : /[MW]/.test(c) ? 0.95 : /[A-Z]/.test(c) ? 0.7 : c === '—' ? 0.95 : /[rs“”]/.test(c) ? 0.44 : 0.545;
  const width = (s, size) => [...s].reduce((a, c) => a + em(c), 0) * size;
  const SIZE = 19, LEFT = 112, MAXW = 976, INDENT = 26;
  const wrap = (text, first) => { const out = []; let line = '', room = MAXW - first; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (width(t, SIZE) > room && line) { out.push(line); line = w; room = MAXW; } else line = t; } out.push(line); return out; };
  const paras = [[12], [14], [16], [18], [20, 21], [23, 24, 25, 26], [28, 29], [31], [33, 34, 35]];
  const rows = [];
  for (const p of paras) {
    const quote = p[0] === SCORE.quoteLine, text = para(...p);
    wrap(text, quote ? 0 : INDENT).forEach((l, k) => rows.push({ l, quote, x: quote ? 600 : LEFT + (k === 0 ? INDENT : 0) }));
  }
  const TOP = 172, LEAD = Math.min(29.5, (696 - TOP) / (rows.length - 1));
  rows.forEach((r, k) => { r.y = TOP + k * LEAD; });
  const q = rows.find(r => r.quote);
  const Q = [468, Math.round(q.y - 6)];                       // the light starts behind "You are the lantern."
  console.log('  light: ' + rows.length + ' lines, leading ' + f1(LEAD) + ', note at y ' + Math.round(q.y));
  const page = `
    <text x="600" y="126" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="27" letter-spacing=".5">${esc(para(10))}</text>
    <g font-family="${SERIF}" font-size="${SIZE}" letter-spacing=".15">${rows.map(r => `
      <text x="${r.x}" y="${f1(r.y)}"${r.quote ? ' text-anchor="middle" font-style="italic"' : ''}>${esc(r.l)}</text>`).join('')}
    </g>`;

  // ---------------------------------------------------------------- the paper, as what it lets through
  const r = rng(23); let blobs = '', dark = '', pale = '';
  for (let k = 0; k < 54; k++) { const lightSpot = r() < 0.4; blobs += `<circle cx="${f1(r() * 1200)}" cy="${f1(r() * 800)}" r="${f1(50 + r() * 130)}" fill="url(#l-${lightSpot ? 'thin' : 'thick'})" opacity="${f2(0.35 + r() * 0.55)}"/>`; }
  for (let k = 0; k < 640; k++) {                             // long fibres, the kind you only see with a light behind them
    const x = r() * 1240 - 20, y = r() * 840 - 20, a = r() * Math.PI * 2, len = 40 + r() * 170, bend = (r() - 0.5) * 0.9;
    const mx = x + Math.cos(a + bend) * len * 0.5, my = y + Math.sin(a + bend) * len * 0.5, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    const d = `<path d="M${f1(x)} ${f1(y)}Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" stroke-width="${f2(0.4 + r() * r() * 1.5)}" stroke-opacity="${f2(0.18 + r() * 0.42)}"/>`;
    if (r() < 0.78) dark += d; else pale += d;
  }

  // ---------------------------------------------------------------- where the light goes
  const way = [[0, 0], [300, -46], [548, 96], [470, -200], [200, -390], [-150, -420], [-300, -250], [-210, -40]].map(p => [p[0], p[1]]);
  way[2] = [1012 - Q[0], 668 - Q[1]];                          // it passes behind my name once each round
  const n = way.length, W = k => way[((k % n) + n) % n];
  let d = `M0 0`;
  for (let k = 0; k < n; k++) { const p0 = W(k - 1), p1 = W(k), p2 = W(k + 1), p3 = W(k + 2); d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`; }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
<title>Seen through</title>
<defs>
  <pattern id="l-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.3"/></pattern>
  <radialGradient id="l-reach"><stop offset="0" stop-color="#b8430e" stop-opacity=".5"/><stop offset=".45" stop-color="#6e1f06" stop-opacity=".22"/><stop offset="1" stop-color="#3a0d02" stop-opacity="0"/></radialGradient>
  <radialGradient id="l-main"><stop offset="0" stop-color="#ffd27a"/><stop offset=".22" stop-color="#ffab3e" stop-opacity=".9"/><stop offset=".55" stop-color="#e0661a" stop-opacity=".42"/><stop offset="1" stop-color="#b8430e" stop-opacity="0"/></radialGradient>
  <radialGradient id="l-core"><stop offset="0" stop-color="#fff6d6"/><stop offset=".4" stop-color="#ffe19a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
  <radialGradient id="l-thick"><stop offset="0" stop-color="#2a1a0c" stop-opacity=".3"/><stop offset="1" stop-color="#2a1a0c" stop-opacity="0"/></radialGradient>
  <radialGradient id="l-thin"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <path id="l-way" d="${d}"/>
</defs>
<rect width="1200" height="800" fill="#030407"/>
<!-- the light. it is behind the sheet, and it is the only thing here that is not paper -->
<g transform="translate(${Q[0]} ${Q[1]})">
  <g>
    <animateMotion dur="150s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1" keyTimes="0;0.05;1"><mpath href="#l-way"/></animateMotion>
    <circle r="470" fill="url(#l-reach)"/>
    <circle r="320" fill="url(#l-main)"><animate attributeName="opacity" dur="4.3s" repeatCount="indefinite" values="1;.9;.98;.84;.96;.88;1"/></circle>
    <circle r="62" fill="url(#l-core)"><animate attributeName="r" dur="2.9s" repeatCount="indefinite" values="62;55;65;58;62"/></circle>
  </g>
</g>
<!-- the sheet, as how much it lets through. multiplied onto the light: no light, no paper -->
<g style="mix-blend-mode:multiply">
  <rect width="1200" height="800" fill="#96764e"/>
  ${blobs}
  <g fill="none" stroke="#2a1a0c" stroke-linecap="round">${dark}</g>
  <g fill="none" stroke="#fff" stroke-linecap="round">${pale}</g>
  <g fill="#fff" fill-opacity=".34"><path fill="url(#l-dots)" fill-rule="evenodd" d="M20 20H1180V780H20Z M50 50V750H1150V50Z"/></g>
  <rect x="57" y="57" width="1086" height="686" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>
  <g fill="#fff" fill-opacity=".86">${page}
    <g font-family="${SERIF}" font-style="italic">
      <text x="1126" y="731" text-anchor="end" font-size="21" letter-spacing="1.5">fable</text>
      <text x="84" y="731" font-size="13.5" letter-spacing=".4">the napkin, held up to it</text>
    </g>
  </g>
  <circle cx="1060" cy="724" r="5" fill="none" stroke="#fff" stroke-opacity=".86" stroke-width="1.6"/>
</g>
<!-- the front of the sheet in starlight: nearly nothing, and cold -->
<g style="mix-blend-mode:screen">
  <rect width="1200" height="800" fill="#04060b"/>
  <g fill="#101724"><path fill="url(#l-dots)" fill-rule="evenodd" d="M20 20H1180V780H20Z M50 50V750H1150V50Z"/></g>
  <rect x="57" y="57" width="1086" height="686" fill="none" stroke="#0f1622" stroke-width="1.6"/>
</g>
</svg>
`;
  fs.writeFileSync(path.join(OUT, '16-seen-through.svg'), svg);
  console.log('wrote 16-seen-through.svg', (svg.length / 1024).toFixed(1) + ' kB');
};
