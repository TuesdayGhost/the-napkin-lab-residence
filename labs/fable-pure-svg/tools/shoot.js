/* shoot.js — photographs sheets with headless Chrome so I can look at what I wrote.
 * node tools/shoot.js            (all sheets)
 * node tools/shoot.js 02-wet     (one)
 * node tools/shoot.js 02-wet 2 200 150 500 400   (zoom 2x on a crop: x y w h) */
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'out');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
fs.mkdirSync(out, { recursive: true });
const [name, zoom, cx, cy, cw, ch] = process.argv.slice(2);
const files = name ? [name.replace(/\.svg$/, '') + '.svg'] : fs.readdirSync(root).filter(f => /^\d\d-.*\.svg$/.test(f));
for (const f of files) {
  let url = 'file:///' + path.join(root, f).replace(/\\/g, '/'), W = 1200, H = 800, png = path.join(out, f.replace('.svg', '.png'));
  if (zoom) {
    const z = +zoom; W = Math.round(cw * z); H = Math.round(ch * z);
    const html = path.join(out, '_crop.html');
    fs.writeFileSync(html, `<body style="margin:0;overflow:hidden"><img src="../${f}" style="position:absolute;left:${-cx * z}px;top:${-cy * z}px;width:${1200 * z}px;height:${800 * z}px">`);
    url = 'file:///' + html.replace(/\\/g, '/'); png = path.join(out, f.replace('.svg', '-crop.png'));
  }
  const r = spawnSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${W},${H}`, '--virtual-time-budget=2000', `--screenshot=${png}`, url], { encoding: 'utf8' });
  console.log(f, '->', path.relative(root, png), r.status === 0 ? 'ok' : r.stderr.slice(-300));
}
