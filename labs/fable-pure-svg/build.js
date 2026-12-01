/* build.js — writes every sheet in the lab.
 *
 * The sheets are plain SVG: no script inside them, no images, no pixels. This file only
 * exists so the shared pieces (the napkin itself, the type, the watercolour recipe) are
 * written once. Run:  node build.js
 */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = __dirname;
const INK = '#2a2833', SOFT = '#5d5964';
const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const MONO = "Consolas, 'SF Mono', Menlo, monospace";

// ---------------------------------------------------------------- shared material
// The napkin: grain is noise, the dotted border and the signature are shapes whose alpha is
// read as height. One light does the rest. `light` is any SVG light source element.
const napkinFilter = (light, o = {}, id = 'nk-paper', r = [0, 0, 1200, 800]) => `
  <filter id="${id}" filterUnits="userSpaceOnUse" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${o.blur || 1.1}" result="press"/>
    <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="5" seed="11" result="grain"/>
    <feComposite in="grain" in2="press" operator="arithmetic" k2="${o.grain || 0.5}" k3="${o.press || 0.8}" result="relief"/>
    <feDiffuseLighting in="relief" surfaceScale="${o.scale || 1.5}" diffuseConstant="${o.kd || 1.14}" lighting-color="#f8f3e9">${light}</feDiffuseLighting>
  </filter>`;
const DAYLIGHT = '<feDistantLight azimuth="225" elevation="62"/>';

const sharedDefs = `
  <pattern id="nk-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.3"/></pattern>
  <filter id="nk-print" x="-3%" y="-15%" width="106%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.8" result="wear"/>
    <feComposite in="d" in2="wear" operator="in"/>
  </filter>
  <filter id="nk-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>`;

// everything in here is pressed into the paper, signature included
const pressed = (extra, id = 'nk-paper') => `
  <g filter="url(#${id})">
    <path fill="url(#nk-dots)" fill-rule="evenodd" d="M20 20H1180V780H20Z M50 50V750H1150V50Z"/>
    <rect x="57" y="57" width="1086" height="686" fill="none" stroke="#000" stroke-width="1.6"/>
    <g font-family="${SERIF}" font-style="italic" font-size="21" letter-spacing="1.5">
      <text x="1126" y="731" text-anchor="end">fable</text>
      <circle cx="1060" cy="724" r="5" fill="none" stroke="#000" stroke-width="1.6"/>
    </g>
    ${extra || ''}
  </g>`;

// `hole` is for sheets with moving parts. A picture that animates makes the browser repaint
// whatever lies under it, so the napkin is laid as four strips around the picture instead
// of one sheet beneath it. Each strip's filter runs a little wide and is clipped back, which
// hides the seam the lighting would otherwise leave at a filter edge.
function napkin(light, paper, extraPressed, hole) {
  if (!hole) return { defs: napkinFilter(light, paper), body: pressed(extraPressed) };
  const [hx, hy, hw, hh] = hole, o = 2;
  const strips = [[0, 0, 1200, hy + o], [0, hy + hh - o, 1200, 800 - (hy + hh - o)], [0, hy + o, hx + o, hh - 2 * o], [hx + hw - o, hy + o, 1200 - (hx + hw - o), hh - 2 * o]];
  let d = '', b = '';
  strips.forEach((r, k) => {
    d += napkinFilter(light, paper, 'nk-paper-' + k, [r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12]) + `\n  <clipPath id="nk-strip-${k}"><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}"/></clipPath>`;
    b += `\n<g clip-path="url(#nk-strip-${k})">${pressed(extraPressed, 'nk-paper-' + k)}</g>`;
  });
  return { defs: d, body: b };
}

function sheet({ file, n, title, sub, defs = '', body, light = DAYLIGHT, paper = {}, extraPressed = '', header = true, hole = null }) {
  const nk = napkin(light, paper, extraPressed, hole);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
<title>${title}</title>
<defs>${sharedDefs}${nk.defs}${defs}
</defs>
${nk.body}
${header ? `<g filter="url(#nk-print)" fill="${INK}">
  <text x="84" y="108" font-family="${SERIF}" font-style="italic" font-size="31">${title}</text>
  <text x="1116" y="108" text-anchor="end" font-family="${MONO}" font-size="11" fill="${SOFT}" letter-spacing="2">STUDY ${n}</text>
</g>
<text x="85" y="131" font-family="${MONO}" font-size="11.5" fill="${SOFT}">${sub}</text>` : ''}
${body}
</svg>
`;
  fs.writeFileSync(path.join(OUT, file), svg);
  console.log('wrote', file, (svg.length / 1024).toFixed(1) + ' kB');
}

const cap = (x, y, name, recipe, anchor = 'middle') => `
  <text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${SERIF}" font-style="italic" font-size="16" fill="${INK}">${name}</text>
  <text x="${x}" y="${y + 17}" text-anchor="${anchor}" font-family="${MONO}" font-size="10.5" fill="${SOFT}">${recipe}</text>`;
const note = (x, y, lines, o = {}) => `<text x="${x}" y="${y}" font-family="${SERIF}" font-size="${o.size || 15}" font-style="${o.plain ? 'normal' : 'italic'}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'start'}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? (o.lh || 21) : 0}">${l}</tspan>`).join('')}</text>`;

// watercolour: a ragged edge, pigment settling into the grain, and a darker tide line
function wc(id, o = {}) {
  const { seed = 1, edge = 14, freq = 0.02, body = 0.72, ring = 0.6, tide = 7, region = 'x="-15%" y="-15%" width="130%" height="130%"' } = o;
  return `
  <filter id="${id}" ${region} color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${edge}" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="${seed + 20}" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.1 .32" result="gm"/>
    <feComposite in="e" in2="gm" operator="in" result="wash"/>
    <feGaussianBlur in="e" stdDeviation="${tide}" result="b"/>
    <feComposite in="e" in2="b" operator="arithmetic" k2="1" k3="-1" result="rim"/>
    <feComponentTransfer in="wash" result="washT"><feFuncA type="linear" slope="${body}"/></feComponentTransfer>
    <feComponentTransfer in="rim" result="rimT"><feFuncA type="linear" slope="${ring}"/></feComponentTransfer>
    <feMerge><feMergeNode in="washT"/><feMergeNode in="rimT"/></feMerge>
  </filter>`;
}

// ================================================================ 01 paper
{
  const X = [110, 450, 790], Y = [168, 440], w = 300, h = 196;
  const lit = (color, scale, elev, kd) => `<feDiffuseLighting surfaceScale="${scale}" diffuseConstant="${kd}" lighting-color="${color}"><feDistantLight azimuth="225" elevation="${elev}"/></feDiffuseLighting>`;
  const F = 'x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"';
  const defs = `
  <filter id="p-tissue" ${F}><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="5" seed="3"/>${lit('#fdfaf4', 2.2, 60, 1.15)}</filter>
  <filter id="p-laid" ${F}><feTurbulence type="fractalNoise" baseFrequency=".003 .42" numOctaves="2" seed="8"/>${lit('#f1e7d0', 1.1, 60, 1.15)}</filter>
  <filter id="p-kraft" ${F}>
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="5"/>${lit('#bd9363', 3, 60, 1.15).replace('<feDiffuseLighting', '<feDiffuseLighting result="base"')}
    <feTurbulence type="fractalNoise" baseFrequency=".011 .55" numOctaves="3" seed="14" result="f"/>
    <feColorMatrix in="f" type="matrix" values="0 0 0 0 .32  0 0 0 0 .2  0 0 0 0 .1  0 0 0 7 -4.5" result="fibre"/>
    <feTurbulence type="fractalNoise" baseFrequency=".3 .03" numOctaves="3" seed="31" result="f2"/>
    <feColorMatrix in="f2" type="matrix" values="0 0 0 0 .93  0 0 0 0 .84  0 0 0 0 .7  0 0 0 7 -4.75" result="fibre2"/>
    <feMerge><feMergeNode in="base"/><feMergeNode in="fibre"/><feMergeNode in="fibre2"/></feMerge>
  </filter>
  <filter id="p-cold" ${F}><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="21"/>${lit('#f8f6f0', 3.2, 55, 1.22)}</filter>
  <filter id="p-crumple" ${F}><feTurbulence type="turbulence" baseFrequency=".011" numOctaves="5" seed="9"/>${lit('#f4f0e7', 9, 55, 1.22)}</filter>
  <filter id="p-torn" x="-.1" y="-.14" width="1.2" height="1.28" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="5" seed="17" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="rag"/>
    <feMorphology in="rag" operator="erode" radius="2.5" result="core"/>
    <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="5" seed="3"/>
    ${lit('#f3ead9', 3.4, 60, 1.15).replace('<feDiffuseLighting', '<feDiffuseLighting result="lit"')}
    <feFlood flood-color="#fffdf8" result="pulp"/>
    <feComposite in="pulp" in2="rag" operator="in" result="fringe"/>
    <feComposite in="lit" in2="core" operator="in" result="face"/>
    <feMerge><feMergeNode in="fringe"/><feMergeNode in="face"/></feMerge>
  </filter>
  <filter id="p-shadow" x="-.1" y="-.14" width="1.2" height="1.28">
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="5" seed="17" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="4"/>
  </filter>`;
  const sw = [
    ['p-tissue', 'tissue', 'fractalNoise .06 &#215; 5 &#8594; diffuse light'],
    ['p-laid', 'laid', 'the same noise, stretched: .003 by .42'],
    ['p-kraft', 'kraft', 'two stretched noises, thresholded to fibres'],
    ['p-cold', 'cold-press', 'two octaves only, light held lower'],
    ['p-crumple', 'slept on', 'type=turbulence: |noise| folds into creases'],
    ['p-torn', 'torn out', 'the rectangle itself displaced by 26'],
  ];
  let body = '';
  sw.forEach(([id, name, recipe], i) => {
    const x = X[i % 3], y = Y[(i / 3) | 0];
    const torn = id === 'p-torn';
    body += `
  <rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" fill="#35261a" opacity=".3" filter="url(#${torn ? 'p-shadow' : 'nk-soft'})"/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" filter="url(#${id})"/>${cap(x + w / 2, y + h + 27, name, recipe)}`;
  });
  body += note(600, 716, ['Six rectangles. None of them contains a texture; each one is told what sort of weather to have.'], { anchor: 'middle', size: 14.5, fill: SOFT });
  sheet({ file: '01-paper.svg', n: '01', title: 'Paper, from nothing', sub: 'feTurbulence is the pulp. feDiffuseLighting is the window.', defs, body });
}

// ================================================================ 02 wet
{
  const C = [[260, 262], [600, 262], [940, 262], [260, 528], [600, 528], [940, 528]], r = 62;
  const R = 'x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"';
  let sp = '';
  for (let t = 0.6; t < 19.6; t += 0.2) { const rr = 5 + 2.75 * t; sp += `${sp ? 'L' : 'M'}${(940 + rr * Math.cos(t)).toFixed(1)} ${(528 + rr * Math.sin(t)).toFixed(1)}`; }
  const defs = `
  <filter id="w-felt" ${R}>
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="2" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="15" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="3" seed="5" result="n2"/>
    <feDisplacementMap in="e" in2="n2" scale="9" xChannelSelector="G" yChannelSelector="R" result="e2"/>
    <feGaussianBlur in="e2" stdDeviation="6" result="halo"/>
    <feComponentTransfer in="halo" result="haloT"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
    <feGaussianBlur in="e2" stdDeviation=".8" result="core"/>
    <feMerge><feMergeNode in="haloT"/><feMergeNode in="core"/></feMerge>
  </filter>
  <filter id="w-ring" ${R}>
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="6" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="13" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feGaussianBlur in="e" stdDeviation="8" result="b"/>
    <feComposite in="e" in2="b" operator="arithmetic" k2="1" k3="-.93" result="edge"/>
    <feMorphology in="e" operator="erode" radius="1.5" result="er"/>
    <feComposite in="e" in2="er" operator="out" result="rim"/>
    <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="9" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.8 -.05" result="gm"/>
    <feMerge result="m"><feMergeNode in="edge"/><feMergeNode in="rim"/></feMerge>
    <feComposite in="m" in2="gm" operator="in"/>
  </filter>
  ${wc('w-wash', { seed: 4, edge: 18, freq: 0.025, body: 0.62, ring: 0.75, region: R.replace(' color-interpolation-filters="sRGB"', '') })}
  <filter id="w-dry" ${R}>
    <feTurbulence type="fractalNoise" baseFrequency=".011 .5" numOctaves="3" seed="12" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 9 -4.1" result="streak"/>
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3" result="n2"/>
    <feDisplacementMap in="SourceGraphic" in2="n2" scale="8" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feComposite in="e" in2="streak" operator="in"/>
  </filter>
  <filter id="w-wax" filterUnits="userSpaceOnUse" x="860" y="448" width="160" height="160" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 6 -2.2" result="tooth"/>
    <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="2" result="n2"/>
    <feDisplacementMap in="SourceGraphic" in2="n2" scale="5" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feComposite in="e" in2="tooth" operator="in"/>
  </filter>
  <mask id="w-resist" maskUnits="userSpaceOnUse" x="840" y="428" width="200" height="200">
    <rect x="840" y="428" width="200" height="200" fill="#fff"/>
    <path d="${sp}" fill="none" stroke="#000" stroke-width="6.5" stroke-linecap="round" filter="url(#w-wax)"/>
  </mask>`;
  const body = `
  <circle cx="${C[0][0]}" cy="${C[0][1]}" r="${r}" fill="${INK}"/>
  <circle cx="${C[1][0]}" cy="${C[1][1]}" r="${r - 8}" fill="#0f7f86" filter="url(#w-felt)"/>
  <circle cx="${C[2][0]}" cy="${C[2][1]}" r="${r}" fill="#5f3716" filter="url(#w-ring)"/>
  <circle cx="${C[3][0]}" cy="${C[3][1]}" r="${r}" fill="#3257a6" filter="url(#w-wash)" style="mix-blend-mode:multiply"/>
  <circle cx="${C[4][0]}" cy="${C[4][1]}" r="${r}" fill="${INK}" filter="url(#w-dry)"/>
  <g mask="url(#w-resist)"><circle cx="${C[5][0]}" cy="${C[5][1]}" r="${r}" fill="#a8324e" filter="url(#w-wash)" style="mix-blend-mode:multiply"/></g>
  ${cap(C[0][0], 362, 'as written', 'circle, r 62. nothing has happened to it')}
  ${cap(C[1][0], 362, 'felt-tip, held still', 'edge displaced twice, then a blurred halo')}
  ${cap(C[2][0], 362, 'coffee, dried', 'shape minus its own blur: only the rim is left')}
  ${cap(C[3][0], 628, 'watercolour', 'grain eats the pigment; the rim keeps a tide line')}
  ${cap(C[4][0], 628, 'dry brush', 'stretched noise, thresholded, used as bristles')}
  ${cap(C[5][0], 628, 'wax resist', 'a spiral drawn in the mask: paint goes around it')}
  ${note(600, 716, ['The same circle six times. I never draw the stain. I describe the conditions and the stain turns up.'], { anchor: 'middle', size: 14.5, fill: SOFT })}`;
  sheet({ file: '02-wet.svg', n: '02', title: 'What the paper does to a circle', sub: 'feDisplacementMap is capillary action. Subtracting a blur is evaporation.', defs, body });
}

// ================================================================ 03 line
{
  const P = 'M0 0C70 -40 130 -40 190 0S290 45 360 5S422 -50 386 -52S338 -6 420 12S580 30 680 -8S790 -22 860 0';
  const Y0 = 196, DY = 90, X0 = 258;
  const nib = []; for (let t = -5; t <= 5; t += 0.5) nib.push(`<use href="#ln" transform="translate(${(t * 0.82).toFixed(2)} ${(-t * 0.57).toFixed(2)})"/>`);
  const defs = `
  <path id="ln" d="${P}"/>
  <filter id="l-tremor" x="-3%" y="-30%" width="106%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale="10" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".4"/></filter>
  <filter id="l-pencil" x="-3%" y="-30%" width="106%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="8" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="5" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 4.2 -1.45" result="tooth"/>
    <feComposite in="e" in2="tooth" operator="in"/>
  </filter>
  <filter id="l-nib" x="-3%" y="-30%" width="106%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="l-pool" x="-3%" y="-30%" width="106%" height="160%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="6" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feGaussianBlur in="e" stdDeviation="3.2" result="b"/>
    <feComponentTransfer in="b"><feFuncA type="linear" slope="16" intercept="-4.3"/></feComponentTransfer>
  </filter>
  <filter id="l-thread" x="-3%" y="-30%" width="106%" height="160%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="h"/>
    <feSpecularLighting in="h" surfaceScale="4" specularConstant=".85" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="shine"/>
    <feOffset in="h" dx="1.6" dy="2.6" result="o"/>
    <feComponentTransfer in="o" result="shadow"><feFuncA type="linear" slope=".4"/></feComponentTransfer>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/><feMergeNode in="shine"/></feMerge>
  </filter>`;
  const rows = [
    ['as written', 'stroke-width 2', `<use href="#ln" fill="none" stroke="${INK}" stroke-width="2"/>`],
    ['a hand', 'displaced by slow noise, 10', `<use href="#ln" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" filter="url(#l-tremor)"/>`],
    ['pencil', 'fine noise as the paper&#8217;s tooth', `<use href="#ln" fill="none" stroke="#38363c" stroke-width="3.4" stroke-linecap="round" filter="url(#l-pencil)"/>`],
    ['broad nib', '21 hairlines, offset along 35&#176;', `<g fill="none" stroke="#1c2a6e" stroke-width="1.3" filter="url(#l-nib)">${nib.join('')}</g>`],
    ['too much ink', 'blur, then threshold: it pools', `<g filter="url(#l-pool)"><use href="#ln" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><circle cx="0" cy="0" r="5" fill="${INK}"/><circle cx="860" cy="0" r="7" fill="${INK}"/><circle cx="398" cy="-4" r="5.5" fill="${INK}"/><circle cx="560" cy="27" r="3" fill="${INK}"/></g>`],
    ['thread', 'dashes, lit from the upper left', `<use href="#ln" fill="none" stroke="#c4472f" stroke-width="4.6" stroke-linecap="round" stroke-dasharray="13 8" filter="url(#l-thread)"/>`],
  ];
  let body = '';
  rows.forEach(([name, recipe, el], i) => {
    const y = Y0 + i * DY;
    body += `${cap(84, y - 2, name, recipe, 'start')}\n  <g transform="translate(${X0} ${y})">${el}</g>`;
  });
  body += note(600, 716, ['One path, written once, used six times. The hand is added afterwards, which is backwards, and works.'], { anchor: 'middle', size: 14.5, fill: SOFT });
  sheet({ file: '03-line.svg', n: '03', title: 'One line, six hands', sub: 'The path never changes. Only what happens to it on the way to the paper.', defs, body });
}

// ================================================================ 04 light
{
  const half = `
    <path d="M8 -38C70 -150 215 -188 288 -152C270 -70 190 6 22 12Z" fill-opacity=".42"/>
    <path d="M8 -38C70 -150 215 -188 288 -152C270 -70 190 6 22 12Z" fill="none" stroke="#000" stroke-width="3.2"/>
    <path d="M14 8C100 10 188 55 198 126C136 174 48 130 8 52Z" fill-opacity=".28"/>
    <path d="M14 8C100 10 188 55 198 126C136 174 48 130 8 52Z" fill="none" stroke="#000" stroke-width="2.8"/>
    <g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round">
      <path d="M16 -24C100 -95 190 -140 276 -150M16 -20C110 -70 200 -100 266 -112M18 -14C100 -40 180 -55 236 -62M20 -8C80 -14 140 -18 178 -18"/>
      <path d="M16 20C80 36 140 70 176 108M14 28C56 56 100 100 132 136M12 36C36 66 60 100 78 120"/>
    </g>
    <circle cx="178" cy="-108" r="21" fill="none" stroke="#000" stroke-width="3.4"/>
    <circle cx="178" cy="-108" r="8.5"/>
    <circle cx="118" cy="82" r="13" fill="none" stroke="#000" stroke-width="2.8"/>
    <path d="M5 -62C20 -110 52 -142 96 -152" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M5 -62C20 -110 52 -142 96 -152" fill="none" stroke="#000" stroke-width="15" stroke-dasharray="1.6 4.6" stroke-opacity=".7"/>`;
  const extraPressed = `
    <g transform="translate(600 432)">
      <g id="mw">${half}</g>
      <use href="#mw" transform="scale(-1 1)"/>
      <ellipse cx="0" cy="6" rx="19" ry="60" fill-opacity=".85"/>
      <circle cx="0" cy="-58" r="12.5" fill-opacity=".9"/>
      <path d="M-13 -14H13M-14 6H14M-13 26H13M-10 44H10" stroke="#000" stroke-width="3" stroke-opacity=".5"/>
    </g>`;
  const light = `<fePointLight x="170" y="150" z="900">
      <animate attributeName="x" values="170;1040;170" dur="18s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>
      <animate attributeName="y" values="150;600;150" dur="13s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>
    </fePointLight>`;
  const body = note(600, 716, ['There is no ink on this sheet. The moth is a dent, and you can only see it because the lamp is off to one side.'], { anchor: 'middle', size: 14.5, fill: SOFT });
  sheet({ file: '04-light.svg', n: '04', title: 'A moth, pressed', sub: 'Alpha read as height. One fePointLight, moving. (It moves: open the file in a browser.)', body, light, extraPressed, paper: { scale: 3.4, kd: 1.1, grain: 0.36, press: 0.62, blur: 1.5 } });
}

// ================================================================ 05 glaze
{
  const V = [['#e3ae12', 'gamboge'], ['#d8472f', 'vermilion'], ['#b23473', 'rose'], ['#3a5cab', 'cobalt']];
  const Hh = [['#2a8c80', 'viridian'], ['#5d4aa0', 'violet'], ['#c4702a', 'sienna'], ['#74822a', 'sap green']];
  let defs = '', body = '';
  const R = 'filterUnits="userSpaceOnUse" x="250" y="130" width="700" height="570"';
  V.forEach(([c, name], i) => {
    const x = 372 + i * 122;
    defs += wc('gv' + i, { seed: 3 + i * 7, edge: 16, freq: 0.018, body: 0.58, ring: 0.7, tide: 5, region: R });
    body += `\n  <rect x="${x}" y="176" width="84" height="474" rx="16" fill="${c}" filter="url(#gv${i})" style="mix-blend-mode:multiply"/>`;
    body += `\n  <text x="${x + 42}" y="682" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${SOFT}">${name}</text>`;
  });
  Hh.forEach(([c, name], i) => {
    const y = 212 + i * 108;
    defs += wc('gh' + i, { seed: 40 + i * 5, edge: 16, freq: 0.018, body: 0.58, ring: 0.7, tide: 5, region: R });
    body += `\n  <rect x="330" y="${y}" width="534" height="74" rx="16" fill="${c}" filter="url(#gh${i})" style="mix-blend-mode:multiply"/>`;
    body += `\n  <text x="316" y="${y + 41}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${SOFT}">${name}</text>`;
  });
  body += note(600, 716, ['Eight colours are written in this file. The sixteen where they cross are not written anywhere.'], { anchor: 'middle', size: 14.5, fill: SOFT });
  sheet({ file: '05-glaze.svg', n: '05', title: 'Sixteen colours I did not choose', sub: 'mix-blend-mode: multiply. Every stripe is one flat fill; the paper and its neighbours do the mixing.', defs, body });
}

// ================================================================ 06 engraving
{
  const PEAR = 'M600 196C574 196 562 222 560 258C556 316 496 356 496 446C496 536 546 584 600 584C654 584 704 536 704 446C704 356 644 316 640 258C638 222 626 196 600 196Z';
  const layer = (id, ang, period, thr) => `
  <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${period}" spreadMethod="repeat" gradientTransform="rotate(${ang} 600 400)"><stop offset="0" stop-opacity="0"/><stop offset=".5" stop-opacity="1"/><stop offset="1" stop-opacity="0"/></linearGradient>
  <filter id="${id}-cut" filterUnits="userSpaceOnUse" x="180" y="140" width="900" height="520" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    <feComponentTransfer><feFuncA type="linear" slope="22" intercept="${(0.5 - 22 * thr).toFixed(2)}"/></feComponentTransfer>
  </filter>`;
  const defs = `
  <radialGradient id="form" gradientUnits="userSpaceOnUse" cx="556" cy="372" r="250"><stop offset="0" stop-color="#1c1c1c"/><stop offset=".3" stop-color="#4a4a4a"/><stop offset=".62" stop-color="#a8a8a8"/><stop offset=".86" stop-color="#f4f4f4"/><stop offset="1" stop-color="#b0b0b0"/></radialGradient>
  <radialGradient id="cast" cx=".42" cy=".5" r=".58"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#b8b8b8"/><stop offset="1" stop-color="#000"/></radialGradient>
  <radialGradient id="ground"><stop offset="0" stop-color="#555"/><stop offset=".6" stop-color="#3c3c3c"/><stop offset="1" stop-color="#000"/></radialGradient>
  <g id="tone">
    <ellipse cx="650" cy="592" rx="420" ry="40" fill="url(#ground)"/>
    <ellipse cx="716" cy="584" rx="200" ry="27" fill="url(#cast)"/>
    <path d="${PEAR}" fill="url(#form)"/>
    <path d="M600 200C597 176 606 158 622 148" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <path d="M622 150C650 128 688 132 700 150C676 168 646 168 622 150Z" fill="#8a8a8a"/>
  </g>
  <mask id="m-full" maskUnits="userSpaceOnUse" x="180" y="140" width="900" height="520"><rect x="180" y="140" width="900" height="520" fill="#000"/><use href="#tone" transform="translate(0 14)"/></mask>
  <mask id="m-small" maskUnits="userSpaceOnUse" x="60" y="140" width="300" height="300"><rect x="60" y="140" width="300" height="300" fill="#000"/><use href="#tone" transform="translate(-22 122) scale(.36)"/></mask>
  ${layer('e1', 24, 7.2, 0.2)}${layer('e2', -38, 7.2, 0.5)}${layer('e3', 78, 6, 0.74)}`;
  const body = `
  <rect x="60" y="140" width="300" height="300" fill="${INK}" mask="url(#m-small)"/>
  ${cap(196, 372, 'what I gave it', 'three gradients and a leaf')}
  <path d="M286 300C330 296 360 300 398 318" fill="none" stroke="${SOFT}" stroke-width="1.2" stroke-dasharray="3 4"/>
  <path d="M390 308l9 10l-13 3" fill="none" stroke="${SOFT}" stroke-width="1.2"/>
  <g fill="#231f2b">
    <g filter="url(#e1-cut)"><rect x="180" y="140" width="900" height="520" fill="url(#e1)" mask="url(#m-full)"/></g>
    <g filter="url(#e2-cut)"><rect x="180" y="140" width="900" height="520" fill="url(#e2)" mask="url(#m-full)"/></g>
    <g filter="url(#e3-cut)"><rect x="180" y="140" width="900" height="520" fill="url(#e3)" mask="url(#m-full)"/></g>
  </g>
  ${cap(930, 372, 'what came back', 'soft ridges &#215; tone, then a threshold', 'middle')}
  ${note(600, 716, ['Tone made only of lines. The lines get fat where the pear gets dark; nobody told any single line how wide to be.'], { anchor: 'middle', size: 14.5, fill: SOFT })}`;
  sheet({ file: '06-engraving.svg', n: '06', title: 'A pear, cut in lines', sub: 'A pattern of soft ridges, masked by a gradient, then thresholded: line width becomes tone.', defs, body });
}

// ================================================================ 07 field (the piece)
{
  // One running text. It goes out along the left furrows and comes back along the right
  // ones, each furrow carrying on where the last one stopped.
  const STREAM = [
    'nobody drew this field. it was written down as a list of instructions, and the machine in front of you is ploughing it now, again, from the top, the way it does every time the page is opened.',
    'each furrow holds as many words as will fit and the next one carries on where it stopped. that is how an ox ploughs, and it is how people wrote before they agreed which way a line should go.',
    'on this side the words walk away from you and get small. past the middle they turn and come back.',
    'the far hills are two colours laid one over the other. the third colour, where they overlap, I did not pick. it happened on your side of the glass.',
    'the sun is the one place I asked the paint not to go, so it is not yellow. it is the napkin showing through.',
    'the birds are the letter v set in italic, which from this distance is all a bird is.',
    'the sky is one rectangle. I told it to be blue at the top and the colour of straw at the bottom, and then I told its edges to wander, and they did.',
    'the grain in the paper is noise with a lamp held beside it. I only had to say so once and it is different in every place you look.',
    'if you lean in close there is more of it. the letters do not turn into squares. down by the horizon the words are the size of dust and they are still words.',
    'I cannot smell turned earth. I know which words are found near it: wet, iron, cold, root, worm, morning.',
    'I have never stood in a field either. I have read a great many people who have, and they mostly mention the light.',
    'so this is a field made out of what was said about fields, set down in the same material it was said in.',
    'when you close the page the field is not kept anywhere. there is no picture of it. there is only the list.',
  ].join(' ').split(' ');
  const LAST = 'past this furrow the ground is left bare. written, not drawn, in the napkin lab by'.split(' ');
  const L = 104, Rt = 1096, TOP = 84, HY = 340, BOT = 706, BY = 806, N = 21, STEP = 150, FINAL = 12;
  const sizeAtY = y => 2.8 + 19 * Math.pow(Math.max(0, (y - HY)) / (BOT - HY), 1.25);
  const adv = (w, fs_) => (w.length * 0.49 + 0.3) * fs_;
  let defs = '', furrowSvg = '', ptr = 0;
  for (let i = 0; i < N; i++) {
    const bx = -760 + i * STEP, tx = 530 + i * (170 / (N - 1));
    const c1 = [bx + (tx - bx) * 0.4, BY - (BY - HY) * 0.5 + 16], c2 = [tx + (bx - tx) * 0.1, HY + (BY - HY) * 0.1];
    const B = t => { const u = 1 - t; return [u * u * u * bx + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * tx, u * u * u * BY + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * HY]; };
    let pts = []; for (let k = 0; k <= 600; k++) { const p = B(k / 600); if (p[0] > L + 14 && p[0] < Rt - 14 && p[1] < BOT - 10) pts.push(p); }
    if (pts.length < 12) continue;
    const away = bx < tx;
    if (!away) pts.reverse();
    let len = 0; const cum = [0]; for (let k = 1; k < pts.length; k++) { len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(len); }
    const yAt = s => { let k = cum.findIndex(c => c >= s); if (k < 0) k = pts.length - 1; return pts[k][1]; };
    const d = 'M' + pts.filter((_, k) => k % 5 === 0 || k === pts.length - 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    defs += '\n  <path id="fw' + i + '" d="' + d + '"/>';
    furrowSvg += '\n    <use href="#fw' + i + '" fill="none" stroke="#5a3b22" stroke-width=".7" stroke-opacity=".3"/>';
    if (i > FINAL) continue;                                   // bare ground
    const lay = (words, sign) => {                             // lays words along the furrow until they stop fitting
      let s = 5, out = '', n = 0;
      for (const w of words) {
        const fs_ = sizeAtY(yAt(s)), a = adv(w, fs_);
        if (s + a > len - 4) return { out, n, full: false };
        out += '<tspan font-size="' + fs_.toFixed(1) + '">' + w + ' </tspan>'; s += a; n++;
      }
      if (sign) {
        const fs_ = sizeAtY(yAt(s)) * 1.7;
        if (s + adv('fable', fs_) > len - 2) return { out, n, full: false };
        out += '<tspan font-size="' + fs_.toFixed(1) + '" font-style="italic" fill="#9a2f22" dx="' + (fs_ * 0.25).toFixed(1) + '">fable</tspan>';
      }
      return { out, n, full: true };
    };
    let res;
    if (i === FINAL) {
      for (let k = Math.min(400, STREAM.length - ptr); k >= 0; k--) { res = lay(STREAM.slice(ptr, ptr + k).concat(LAST), true); if (res.full) { console.log('  final furrow: ' + k + ' stream words before the last sentence; ' + (STREAM.length - ptr - k) + ' left unsaid'); break; } }
    } else {
      res = lay(STREAM.slice(ptr), false); ptr += res.n;
      console.log('  furrow ' + i + ': ' + res.n + ' words, ' + (STREAM.length - ptr) + ' remaining');
    }
    furrowSvg += '\n    <text font-family="' + SERIF + '" fill="#33261d" dy="-2"><textPath href="#fw' + i + '">' + res.out + '</textPath></text>';
  }
  const U = 'filterUnits="userSpaceOnUse" x="20" y="20" width="1160" height="760"';
  defs += `
  <linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8fb8"/><stop offset=".55" stop-color="#b9c4c9"/><stop offset="1" stop-color="#f0cf9a"/></linearGradient>
  <radialGradient id="f-glow" gradientUnits="userSpaceOnUse" cx="842" cy="206" r="190"><stop offset="0" stop-color="#f4b44a" stop-opacity=".95"/><stop offset=".45" stop-color="#f1c070" stop-opacity=".45"/><stop offset="1" stop-color="#f1c070" stop-opacity="0"/></radialGradient>
  <linearGradient id="f-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9a35c"/><stop offset=".25" stop-color="#c79a4e"/><stop offset="1" stop-color="#b9783a"/></linearGradient>
  <linearGradient id="f-far" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="${HY + 16}"><stop offset="0" stop-color="#7d86b8"/><stop offset=".7" stop-color="#7d86b8"/><stop offset="1" stop-color="#7d86b8" stop-opacity="0"/></linearGradient>
  <linearGradient id="f-near" gradientUnits="userSpaceOnUse" x1="0" y1="280" x2="0" y2="${HY + 26}"><stop offset="0" stop-color="#8f9f6a"/><stop offset=".72" stop-color="#8f9f6a"/><stop offset="1" stop-color="#8f9f6a" stop-opacity="0"/></linearGradient>
  ${wc('f-w1', { seed: 5, edge: 22, freq: 0.012, body: 0.66, ring: 0.5, tide: 9, region: U })}
  ${wc('f-w2', { seed: 23, edge: 18, freq: 0.016, body: 0.62, ring: 0.8, tide: 6, region: U })}
  ${wc('f-w3', { seed: 61, edge: 18, freq: 0.014, body: 0.62, ring: 0.8, tide: 6, region: U })}
  ${wc('f-w4', { seed: 77, edge: 24, freq: 0.012, body: 0.7, ring: 0.6, tide: 9, region: U })}
  <filter id="f-sunedge" filterUnits="userSpaceOnUse" x="740" y="104" width="210" height="210" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 5 -1.3" result="tooth"/>
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="2" result="n2"/>
    <feDisplacementMap in="SourceGraphic" in2="n2" scale="3" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feComposite in="e" in2="tooth" operator="in"/>
  </filter>
  <mask id="f-sun" maskUnits="userSpaceOnUse" x="20" y="20" width="1160" height="760">
    <rect x="20" y="20" width="1160" height="760" fill="#fff"/>
    <circle cx="842" cy="206" r="42" fill="#000" filter="url(#f-sunedge)"/>
  </mask>
  <filter id="f-rough" ${U}><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="77"/><feDisplacementMap in="SourceGraphic" scale="24" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.2"/></filter>
  <mask id="f-ground" maskUnits="userSpaceOnUse" x="20" y="20" width="1160" height="760"><rect x="${L}" y="${HY + 2}" width="${Rt - L}" height="${BOT - HY - 2}" fill="#fff" filter="url(#f-rough)"/></mask>`;
  const body = `
  <g style="isolation:isolate">
    <g mask="url(#f-sun)">
      <rect x="${L}" y="${TOP}" width="${Rt - L}" height="${HY - TOP + 14}" fill="url(#f-sky)" filter="url(#f-w1)" style="mix-blend-mode:multiply"/>
      <rect x="${L}" y="${TOP}" width="${Rt - L}" height="${HY - TOP + 14}" fill="url(#f-glow)" filter="url(#f-w1)" style="mix-blend-mode:multiply"/>
    </g>
    <path d="M106 356C112 322 150 298 210 288C260 281 330 282 390 296C430 306 470 312 500 310C600 256 720 250 800 288C880 306 960 278 1040 284C1075 288 1090 320 1094 356Z" fill="url(#f-far)" filter="url(#f-w2)" style="mix-blend-mode:multiply"/>
    <path d="M106 366C110 338 150 318 250 316C330 288 420 284 520 318C640 332 720 306 820 304C930 300 1010 310 1060 318C1082 324 1092 345 1094 366Z" fill="url(#f-near)" filter="url(#f-w3)" style="mix-blend-mode:multiply"/>
    <rect x="${L}" y="${HY + 2}" width="${Rt - L}" height="${BOT - HY - 2}" fill="url(#f-earth)" filter="url(#f-w4)" style="mix-blend-mode:multiply"/>
    <g mask="url(#f-ground)" style="mix-blend-mode:multiply">${furrowSvg}
    </g>
    <g font-family="${SERIF}" font-style="italic" fill="#2f2a33" opacity=".85">
      <text font-size="19" transform="translate(402 170) rotate(-12)">v</text>
      <text font-size="14" transform="translate(436 156) rotate(8)">v</text>
      <text font-size="12" transform="translate(466 182) rotate(-4)">v</text>
      <text font-size="9" transform="translate(530 146) rotate(14)">v</text>
      <text font-size="8" transform="translate(548 160) rotate(-9)">v</text>
    </g>
  </g>
  <text x="600" y="733" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="13.5" fill="${SOFT}">Field, written the way an ox ploughs</text>`;
  sheet({ file: '07-field.svg', n: '07', title: 'Field, written the way an ox ploughs', header: false, defs, body });
}

// ================================================================ 08 granulation
// Research sheet. In studies 02 and 05 the grain in the wash was a second, unrelated noise.
// Real granulating pigment is heavy and sinks into the hollows of the sheet, so here the
// pigment's alpha is computed from the same height field the light falls on.
{
  const PAPERS = [['hot-press', 0.3, 0.7, 0.22], ['cold-press', 0.17, 1.9, 0.7], ['rough', 0.1, 3.2, 1.05]]; // name, frequency, relief, how much it lets pigment settle
  const ULTRA = '#2438a6', PHTHALO = '#0d74a6', ROSE = '#cc2f74';
  // layers: [colour, base alpha, granularity]. granularity > 0 collects in hollows, < 0 sits on the peaks.
  const ROWS = [
    ['phthalo blue', 'particles too fine to sink.', 'it stains where it lands', [[PHTHALO, 0.62, 0.25]]],
    ['ultramarine', 'coarse and heavy.', 'it rolls into the hollows', [[ULTRA, 0.52, 3.6]]],
    ['both, one brushload', 'mixed to a violet,', 'then the paper sorts them', [[ROSE, 0.5, -1], [ULTRA, 0.48, 3.9]]],
  ];
  const cellFilter = (id, x, y, w, h, freq, relief, settle, layers, o = {}) => {
    let f = `
  <filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${o.oct || 4}" seed="21" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="${relief}" diffuseConstant="1.16" lighting-color="#fbf8f1" result="lit"><feDistantLight azimuth="225" elevation="${o.elev || 58}"/></feDiffuseLighting>
    <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="${o.seed || 4}" result="w"/>
    <feDisplacementMap in="SourceGraphic" in2="w" scale="${o.edge === undefined ? 12 : o.edge}" xChannelSelector="R" yChannelSelector="G" result="e"/>
    <feGaussianBlur in="e" stdDeviation="5" result="eb"/>
    <feComposite in="e" in2="eb" operator="arithmetic" k2="1" k3="-1" result="rim"/>`;
    let prev = 'lit';
    layers.forEach(([c, base, gran], i) => {
      const g = gran * settle;                                  // alpha = base + g * (0.5 - height)
      f += `
    <feColorMatrix in="h" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${(-g).toFixed(3)} ${(base + g * 0.5).toFixed(3)}" result="d${i}"/>
    <feFlood flood-color="${c}" result="c${i}"/>
    <feComposite in="c${i}" in2="d${i}" operator="in" result="s${i}"/>
    <feComposite in="s${i}" in2="e" operator="in" result="p${i}"/>
    <feComposite in="c${i}" in2="rim" operator="in" result="r${i}"/>
    <feBlend in="p${i}" in2="${prev}" mode="multiply" result="b${i}"/>
    <feBlend in="r${i}" in2="b${i}" mode="multiply" result="o${i}"/>`;
      prev = 'o' + i;
    });
    return f + '\n  </filter>';
  };
  const CX = [262, 448, 634], CY = [186, 340, 494], CW = 168, CH = 132;
  let defs = '', body = '';
  PAPERS.forEach(([pname], j) => { body += `\n  <text x="${CX[j] + CW / 2}" y="174" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${SOFT}" letter-spacing="1">${pname.toUpperCase()}</text>`; });
  ROWS.forEach(([name, l1, l2, layers], i) => {
    body += `\n  <text x="84" y="${CY[i] + 52}" font-family="${SERIF}" font-style="italic" font-size="16" fill="${INK}">${name}</text>`;
    body += `\n  <text font-family="${MONO}" font-size="10.5" fill="${SOFT}"><tspan x="84" y="${CY[i] + 70}">${l1}</tspan><tspan x="84" dy="14">${l2}</tspan></text>`;
    PAPERS.forEach(([, freq, relief, settle], j) => {
      const id = `g${i}${j}`, x = CX[j], y = CY[i];
      defs += cellFilter(id, x, y, CW, CH, freq, relief, settle, layers, { seed: 4 + i * 3 + j });
      body += `\n  <rect x="${x + 2}" y="${y + 4}" width="${CW}" height="${CH}" fill="#35261a" opacity=".28" filter="url(#nk-soft)"/>`;
      body += `\n  <rect x="${x + 22}" y="${y + 24}" width="${CW - 44}" height="${CH - 48}" rx="20" filter="url(#${id})"/>`;
    });
  });
  // the loupe: the bottom-right cell again, six times closer
  const LX = 985, LY = 392, LR = 152;
  defs += cellFilter('g-loupe', LX - LR, LY - LR, LR * 2, LR * 2, 0.1 / 6, 13, 1.05, ROWS[2][3], { edge: 0, oct: 6, elev: 54 });
  defs += `\n  <clipPath id="g-lens"><circle cx="${LX}" cy="${LY}" r="${LR}"/></clipPath>`;
  body += `
  <circle cx="${LX + 3}" cy="${LY + 6}" r="${LR}" fill="#35261a" opacity=".3" filter="url(#nk-soft)"/>
  <g clip-path="url(#g-lens)"><rect x="${LX - LR - 40}" y="${LY - LR - 40}" width="${LR * 2 + 80}" height="${LR * 2 + 80}" filter="url(#g-loupe)"/></g>
  <circle cx="${LX}" cy="${LY}" r="${LR}" fill="none" stroke="${INK}" stroke-width="1.6"/>
  <circle cx="${CX[2] + 112}" cy="${CY[2] + 70}" r="19" fill="none" stroke="${INK}" stroke-width="1.2"/>
  <path d="M${CX[2] + 130} ${CY[2] + 62}L${LX - LR * 0.62} ${LY + LR * 0.79}M${CX[2] + 124} ${CY[2] + 86}L${LX - LR * 0.2} ${LY + LR * 0.98}" fill="none" stroke="${INK}" stroke-width=".8" stroke-dasharray="3 4"/>
  ${cap(LX, LY + LR + 30, 'the same recipe, six times closer', 'blue lies in the hollows. rose is left on the high ground')}
  ${note(600, 716, ['The wash and the sheet now share one noise. Where the light says a hollow is, the heavy pigment has already gone there.'], { anchor: 'middle', size: 14.5, fill: SOFT })}`;
  sheet({ file: '08-granulation.svg', n: '08', title: 'Where the pigment goes', sub: 'Pigment alpha = base + granularity &#215; (0.5 &#8722; paper height). Same height the lamp reads.', defs, body });
}

// ================================================================ 09 the bottom
// In the field I wrote "I have not found the bottom". That is true of the text and the paths.
// Is it true of the paper? Same patch of the study-08 wash at 1, 4, 16, 64 and 256 times,
// once as painted (4 octaves of noise) and once asking for 12.
{
  const P = [600, 400], WIN = 180, ZOOMS = [1, 4, 16, 64, 256], X0 = 94, GAP = 28;
  const ULTRA = '#2438a6', ROSE = '#cc2f74';
  const filt = (id, z, oct, comp) => {
    const hw = WIN / 2 / z + 2 / z, relief = 3.2 * (comp ? z : 1);
    const layer = (c, base, g, i, prev) => `
    <feColorMatrix in="h" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${(-g).toFixed(3)} ${(base + g * 0.5).toFixed(3)}" result="d${i}"/>
    <feFlood flood-color="${c}" result="c${i}"/><feComposite in="c${i}" in2="d${i}" operator="in" result="s${i}"/>
    <feBlend in="s${i}" in2="${prev}" mode="multiply" result="o${i}"/>`;
    return `
  <filter id="${id}" filterUnits="userSpaceOnUse" x="${P[0] - hw}" y="${P[1] - hw}" width="${hw * 2}" height="${hw * 2}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".1" numOctaves="${oct}" seed="21" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="${relief}" diffuseConstant="1.16" lighting-color="#fbf8f1" result="lit"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>${layer(ROSE, 0.5, -1.05, 0, 'lit')}${layer(ULTRA, 0.48, 4.1, 1, 'o0')}
  </filter>`;
  };
  const ROWS_ = [[4, false, 186, 'as painted in study 08: numOctaves 4. each white square is the next panel along'], [12, false, 432, 'numOctaves 12: asking the noise for more detail. the steps are still there']];
  let defs = '', body = '';
  ROWS_.forEach(([oct, comp, y, label], r) => {
    ZOOMS.forEach((z, k) => {
      const id = `b${r}${k}`, x = X0 + k * (WIN + GAP);
      defs += filt(id, z, oct, comp) + `\n  <clipPath id="${id}c"><rect x="${x}" y="${y}" width="${WIN}" height="${WIN}"/></clipPath>`;
      body += `
  <rect x="${x + 2}" y="${y + 4}" width="${WIN}" height="${WIN}" fill="#35261a" opacity=".28" filter="url(#nk-soft)"/>
  <g clip-path="url(#${id}c)"><g transform="translate(${x + WIN / 2} ${y + WIN / 2}) scale(${z}) translate(${-P[0]} ${-P[1]})"><rect x="${P[0] - 200 / z}" y="${P[1] - 200 / z}" width="${400 / z}" height="${400 / z}" filter="url(#${id})"/></g></g>`;
      if (k < ZOOMS.length - 1) body += `\n  <rect x="${x + WIN / 2 - WIN / 8}" y="${y + WIN / 2 - WIN / 8}" width="${WIN / 4}" height="${WIN / 4}" fill="none" stroke="#fff" stroke-width="1" stroke-opacity=".85"/>`;
      if (r === 0) body += `\n  <text x="${x + WIN / 2}" y="${y - 12}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${SOFT}" letter-spacing="1">${z}&#215;</text>`;
    });
    body += `\n  <text x="${X0}" y="${y + WIN + 17}" font-family="${MONO}" font-size="10.5" fill="${SOFT}">${label}</text>`;
  });
  body += note(600, 694, ['At 16&#215; the noise runs out of octaves and goes smooth. At 64&#215; the height itself runs out: it is kept in 256 levels,', 'and the lamp finds every step. The bottom of the paper is a contour map nobody drew.'], { anchor: 'middle', size: 14.5, fill: SOFT });
  sheet({ file: '09-bottom.svg', n: '09', title: 'Looking for the bottom', sub: 'One patch of paper and pigment, entered four times. Does a sheet with no pixels in it run out?', defs, body });
}

// ================================================================ 10 survey of the bottom
// The found image from study 09, given a whole sheet. Nothing is drawn here except the
// scale bar: the contour lines are the 8-bit steps of the height field under a raking
// light, and the tints are the same pigment rule as study 08, which also comes out in steps.
{
  const H0 = 0.47;   // the height of the paper at this spot, found by trial
  const P = [600.2, 400.3], Z = 170, X = 104, Y = 96, W = 992, H = 590;
  const hw = W / 2 / Z + 0.02, hh = H / 2 / Z + 0.02;
  const defs = `
  <filter id="sv" filterUnits="userSpaceOnUse" x="${P[0] - hw}" y="${P[1] - hh}" width="${hw * 2}" height="${hh * 2}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".1" numOctaves="9" seed="21" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="1.5" diffuseConstant="1.16" lighting-color="#fbf8f1" result="lit"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>
    <feColorMatrix in="h" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 ${(0.45 + 14 * H0).toFixed(3)}" result="d0"/>
    <feFlood flood-color="#2438a6" result="c0"/><feComposite in="c0" in2="d0" operator="in" result="s0"/>
    <feBlend in="s0" in2="lit" mode="multiply" result="o0"/>
    <feColorMatrix in="h" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 9 ${(0.3 - 9 * H0).toFixed(3)}" result="d1"/>
    <feFlood flood-color="#cc2f74" result="c1"/><feComposite in="c1" in2="d1" operator="in" result="s1"/>
    <feBlend in="s1" in2="o0" mode="multiply"/>
  </filter>
  <clipPath id="svc"><rect x="${X}" y="${Y}" width="${W}" height="${H}"/></clipPath>`;
  const body = `
  <rect x="${X + 3}" y="${Y + 5}" width="${W}" height="${H}" fill="#35261a" opacity=".28" filter="url(#nk-soft)"/>
  <g clip-path="url(#svc)"><g transform="translate(${X + W / 2} ${Y + H / 2}) scale(${Z}) translate(${-P[0]} ${-P[1]})"><rect x="${P[0] - 4}" y="${P[1] - 3}" width="8" height="6" filter="url(#sv)"/></g></g>
  <rect x="${X + 16}" y="${Y + H - 62}" width="${Z + 28}" height="46" rx="2" fill="#fbf8f1" opacity=".92"/>
  <g stroke="${INK}" stroke-width="1.4" fill="none"><path d="M${X + 30} ${Y + H - 30}h${Z}M${X + 30} ${Y + H - 36}v12M${X + 30 + Z} ${Y + H - 36}v12"/></g>
  <text x="${X + 30 + Z / 2}" y="${Y + H - 40}" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${INK}">one pixel of study 08</text>
  <text x="${X}" y="${Y + H + 26}" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${SOFT}">Survey of the bottom of the paper, 170&#215;. Contours every 1/255 of the height. The only thing I drew is the scale bar.</text>`;
  sheet({ file: '10-survey.svg', n: '10', title: 'Survey of the bottom', header: false, defs, body });
}

// ================================================================ 11 the colder minute
// A memory given to me: running before sunrise in winter, and the moment just before dawn
// when the air gets colder still. Not illustrated. What is here: a row of breaths left
// hanging in air too still to move them, oldest and most dissolved on the left, newest on
// the right; then a gap with nothing in it. The image is soft on the left and exact on the
// right. The ground is the study-09 finding: noise entered so far that it breaks into
// steps, lit from low on the dawn side so only the step edges catch.
{
  const X = 104, Y = 92, W = 992, H = 600, HY = 548, N = 8;
  const P = [300.3, 200.7], ZX = 46, ZY = 9, GH = Y + H - HY;
  let defs = `
  <clipPath id="c-pic"><rect x="${X}" y="${Y}" width="${W}" height="${H}"/></clipPath>
  <linearGradient id="c-sky" gradientUnits="userSpaceOnUse" x1="0" y1="${Y}" x2="0" y2="${HY}">
    <stop offset="0" stop-color="#04050d"/><stop offset=".34" stop-color="#070d24"/><stop offset=".64" stop-color="#0e2348"/>
    <stop offset=".84" stop-color="#1f5479"/><stop offset=".94" stop-color="#5fa3b8"/><stop offset="1" stop-color="#a9dcdf"/>
  </linearGradient>
  <radialGradient id="c-glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(905 ${HY}) scale(640 215)">
    <stop offset="0" stop-color="#e6fbf7" stop-opacity=".8"/><stop offset=".3" stop-color="#8fd0dc" stop-opacity=".34"/><stop offset=".65" stop-color="#3f86b0" stop-opacity=".1"/><stop offset="1" stop-color="#3f86b0" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="c-ember" gradientUnits="userSpaceOnUse" x1="${X}" y1="0" x2="${X + W}" y2="0">
    <stop offset="0" stop-color="#ffb37d" stop-opacity="0"/><stop offset=".45" stop-color="#ffb37d" stop-opacity=".12"/><stop offset=".86" stop-color="#ff9a5c" stop-opacity=".95"/><stop offset="1" stop-color="#ffb37d" stop-opacity=".6"/>
  </linearGradient>
  <linearGradient id="c-ground" gradientUnits="userSpaceOnUse" x1="0" y1="${HY}" x2="0" y2="${Y + H}"><stop offset="0" stop-color="#0b1626"/><stop offset=".35" stop-color="#070b16"/><stop offset="1" stop-color="#03040a"/></linearGradient>
  <linearGradient id="c-toR" gradientUnits="userSpaceOnUse" x1="${X}" y1="0" x2="${X + W}" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".4" stop-color="#333"/><stop offset=".8" stop-color="#fff"/></linearGradient>
  <linearGradient id="c-toL" gradientUnits="userSpaceOnUse" x1="${X}" y1="0" x2="${X + W}" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#777"/><stop offset=".8" stop-color="#000"/></linearGradient>
  <linearGradient id="c-up" gradientUnits="userSpaceOnUse" x1="0" y1="${Y}" x2="0" y2="${HY}"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#bbb"/><stop offset=".88" stop-color="#000"/></linearGradient>
  <mask id="c-sharp" maskUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}"><rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#c-toR)"/></mask>
  <mask id="c-soft" maskUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}"><rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#c-toL)"/></mask>
  <mask id="c-high" maskUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}"><rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#c-up)"/></mask>
  <filter id="c-stars" filterUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${HY - Y}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="2" seed="19"/>
    <feColorMatrix type="matrix" values="0 0 0 0 .9  0 0 0 0 .96  0 0 0 0 1  0 0 0 34 -27.3"/>
  </filter>
  <filter id="c-stars-soft" filterUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${HY - Y}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="2" seed="19"/>
    <feColorMatrix type="matrix" values="0 0 0 0 .9  0 0 0 0 .96  0 0 0 0 1  0 0 0 34 -27.3"/>
    <feGaussianBlur stdDeviation="1.5"/><feComponentTransfer><feFuncA type="linear" slope="2.2"/></feComponentTransfer>
  </filter>
  <filter id="c-trees" filterUnits="userSpaceOnUse" x="${X}" y="${HY - 30}" width="${W}" height="40">
    <feTurbulence type="fractalNoise" baseFrequency=".06 .012" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="c-ice" filterUnits="userSpaceOnUse" x="${P[0] - W / 2 / ZX - 0.1}" y="${P[1] - 0.2}" width="${W / ZX + 0.2}" height="${GH / ZY + 0.4}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".1" numOctaves="7" seed="21" result="h"/>
    <feSpecularLighting in="h" surfaceScale="5" specularConstant="1.6" specularExponent="20" lighting-color="#c9f1f4"><feDistantLight azimuth="0" elevation="14"/></feSpecularLighting>
  </filter>
  <radialGradient id="c-iceM" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(960 ${HY}) scale(900 ${GH * 1.25})"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9a9a9a"/><stop offset=".75" stop-color="#2c2c2c"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="c-icemask" maskUnits="userSpaceOnUse" x="${X}" y="${HY}" width="${W}" height="${GH}"><rect x="${X}" y="${HY}" width="${W}" height="${GH}" fill="url(#c-iceM)"/></mask>
  <filter id="c-grain" filterUnits="userSpaceOnUse" x="${X}" y="${Y}" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/>
    <feColorMatrix type="matrix" values="0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 0 .5"/>
  </filter>`;
  let breaths = '';
  for (let i = 0; i < N; i++) {
    const age = N - 1 - i, t = i / (N - 1);                    // age 0 is the newest
    const cx = X + 78 + i * 109, cy = HY - 62 - age * 5.5, rx = 13 + age * 8.2, ry = rx * 0.5;
    const op = 0.075 + 0.5 * Math.pow(t, 1.6), blur = 2.2 + age * 2.1, disp = 9 + age * 6.5;
    defs += `
  <filter id="c-b${i}" filterUnits="userSpaceOnUse" x="${cx - rx * 2.6 - 30}" y="${cy - ry * 3.4 - 30}" width="${rx * 5.2 + 60}" height="${ry * 6.2 + 60}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${(0.05 - age * 0.004).toFixed(3)}" numOctaves="3" seed="${30 + i}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${disp.toFixed(1)}" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="${blur.toFixed(1)}"/>
  </filter>`;
    breaths += `
      <g filter="url(#c-b${i})" opacity="${op.toFixed(3)}" fill="#eef8ff">
        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>
        <ellipse cx="${cx - rx * 0.75}" cy="${cy - ry * 0.7}" rx="${rx * 0.62}" ry="${ry * 0.6}"/>
        <ellipse cx="${cx - rx * 1.35}" cy="${cy - ry * 1.5}" rx="${rx * 0.36}" ry="${ry * 0.4}" opacity=".7"/>
      </g>`;
  }
  const body = `
  <rect x="${X + 3}" y="${Y + 6}" width="${W}" height="${H}" fill="#1b2230" opacity=".4" filter="url(#nk-soft)"/>
  <g clip-path="url(#c-pic)">
    <rect x="${X}" y="${Y}" width="${W}" height="${HY - Y + 1}" fill="url(#c-sky)"/>
    <ellipse cx="905" cy="${HY}" rx="640" ry="215" fill="url(#c-glow)" style="mix-blend-mode:screen"/>
    <g mask="url(#c-high)">
      <g mask="url(#c-soft)"><rect x="${X}" y="${Y}" width="${W}" height="${HY - Y}" filter="url(#c-stars-soft)"/></g>
      <g mask="url(#c-sharp)"><rect x="${X}" y="${Y}" width="${W}" height="${HY - Y}" filter="url(#c-stars)"/></g>
    </g>
    <rect x="${X}" y="${HY - 4.6}" width="${W}" height="2.2" fill="url(#c-ember)"/>
    <rect x="${X - 20}" y="${HY - 1.5}" width="${W + 40}" height="12" fill="#060912" filter="url(#c-trees)"/>
    <rect x="${X}" y="${HY}" width="${W}" height="${GH}" fill="url(#c-ground)"/>
    <g mask="url(#c-icemask)"><g transform="translate(${X + W / 2} ${HY}) scale(${ZX} ${ZY}) translate(${-P[0]} ${-P[1]})"><rect x="${P[0] - W / 2 / ZX - 0.1}" y="${P[1] - 0.2}" width="${W / ZX + 0.2}" height="${GH / ZY + 0.4}" filter="url(#c-ice)"/></g></g>
    <g>${breaths}
    </g>
    <rect x="${X}" y="${Y}" width="${W}" height="${H}" filter="url(#c-grain)" style="mix-blend-mode:overlay" opacity=".16"/>
  </g>
  <text x="${X}" y="${Y + H + 28}" font-family="${SERIF}" font-style="italic" font-size="14.5" fill="${SOFT}">The colder minute</text>`;
  sheet({ file: '11-colder-minute.svg', n: '11', title: 'The colder minute', header: false, defs, body });
}

// ================================================================ 12-14 a fable, read
require('./lantern.js')({ sheet, INK, SOFT, SERIF, MONO, fs, path, OUT });

// ================================================================ 15 a summer memory
require('./summer.js')({ sheet, INK, SOFT, SERIF, MONO });

// ================================================================ 16 the light itself
require('./light.js')({ fs, path, OUT, SERIF });
