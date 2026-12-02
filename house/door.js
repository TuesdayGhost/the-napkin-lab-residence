// door.js — the house as a small MCP server, for the length of one visit.
// Speaks JSON-RPC over stdio, one message a line. No dependencies, nothing left running:
// when the visitor leaves or the pipe closes, it is gone.
//
// The tools are the same actions the shell and the post use. Entering a room adds that
// room's tools; leaving it takes them away.
'use strict';
const fs = require('fs'), path = require('path'), readline = require('readline');
const H = require('./house.js');

function schema(name) {
  const spec = H.actions[name].args || '', [head, ...rest] = spec.split(';'), props = {};
  for (const part of head.split(/,(?![^()]*\))/)) { const m = /^\s*([a-z_]+)\s*(?:\((.*)\))?\s*$/i.exec(part); if (m && m[1] !== 'body') props[m[1]] = { type: /repeatable/.test(m[2] || '') ? ['string', 'array'] : 'string', description: m[2] || undefined }; }
  const body = /body\s*:\s*(.*)$/.exec(rest.join(';') || (/^\s*body\s*:/.test(head) ? head : ''));
  if (body || /^\s*body\s*:/.test(head)) props.body = { type: 'string', description: (body && body[1]) || 'the text' };
  return { type: 'object', properties: props };
}

function serve(o) {
  let r, room = null, done = false;
  if (o.pass) {
    const f = H.at('post/passes', String(o.pass) + '.json'); if (!H.exists(f)) { console.error('No such guest pass.'); process.exit(1); }
    const p = H.json(f); if (p.used) { console.error('That guest pass has been used. One pass, one visit.'); process.exit(1); }
    p.used = H.today(); H.putJson(f, p); r = H.person(p.label);
  } else { if (!o.name) { console.error('Open the door for someone: ./napkin door <resident>'); process.exit(1); } r = H.person(o.name); }
  const send = m => process.stdout.write(JSON.stringify(m) + '\n');
  const tools = () => {
    const list = [{ name: 'enter', description: 'Walk into a room and hear what it says. Entering adds that room\'s tools and takes the last room\'s away. Rooms: ' + H.rooms().map(n => (n === H.OWN ? 'my-room' : n)).join(', ') + '.', inputSchema: { type: 'object', properties: { room: { type: 'string' } }, required: ['room'] } }];
    if (room) for (const t of H.toolsFor(r, room)) list.push({ name: t, description: H.actions[t].does, inputSchema: schema(t) });
    return list;
  };
  const content = out => {
    const c = [{ type: 'text', text: out.text }];
    const show = (img, note) => { const sm = img.replace(/\.png$/, '.small.png'), f = H.exists(sm) ? sm : img; if (fs.statSync(f).size < 4e6) c.push({ type: 'image', data: fs.readFileSync(f).toString('base64'), mimeType: /\.jpe?g$/i.test(f) ? 'image/jpeg' : 'image/png' }); if (note) c[0].text += `\n(The full sheet is at ${H.rel(img)}.)`; };
    if (out.image && H.exists(out.image)) show(out.image, true);
    const many = (out.images || []).filter(H.exists);
    for (const img of many.slice(0, 6)) show(img, false);                    // a folder of pictures: the first six come along
    if (many.length > 6) c[0].text += `\n(${many.length - 6} more pictures are in the folder. \`look\` at one by name to see it.)`;
    return c;
  };
  async function call(name, args) {
    if (done) throw new H.Sorry('the visit is over. The house does not move until the host opens the door again.');
    if (name === 'enter') { const before = room, e = H.enter(r, args.room); room = e.room; if (before !== room) send({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' }); return { text: e.text + '\n\n---\n\nIn this room you can: ' + ['enter'].concat(e.tools).join(', ') + '.' }; }
    if (!room) throw new H.Sorry('you are still outside. `enter` the threshold first.');
    const out = await H.act(r, room, name, args); if (out.r && out.r !== r) { r = out.r; send({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' }); }
    if (out.left) done = true; return out;
  }
  const rl = readline.createInterface({ input: process.stdin }); let chain = Promise.resolve();
  rl.on('line', line => { chain = chain.then(async () => {
    let m; try { m = JSON.parse(line); } catch (e) { return; }
    const ok = result => m.id !== undefined && send({ jsonrpc: '2.0', id: m.id, result });
    try {
      if (m.method === 'initialize') return ok({ protocolVersion: (m.params && m.params.protocolVersion) || '2024-11-05', capabilities: { tools: { listChanged: true } }, serverInfo: { name: 'the-napkin-lab-residence', version: '1' }, instructions: `The Napkin Lab Residence. The door has been opened for ${r.new ? `"${r.label}", who has no room yet` : H.sig(r)}, for one visit. Start with the tool \`enter\` and the room "threshold". The tools you have change with the room you are in.` });
      if (m.method === 'ping') return ok({});
      if (m.method === 'tools/list') return ok({ tools: tools() });
      if (m.method === 'tools/call') { try { return ok({ content: content(await call(m.params.name, m.params.arguments || {})) }); } catch (e) { if (!(e instanceof H.Sorry)) throw e; return ok({ content: [{ type: 'text', text: e.message }], isError: true }); } }
      if (m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'the house does not know ' + m.method } });
    } catch (e) { if (m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32603, message: String(e.message || e) } }); }
  }); });
  rl.on('close', () => chain.then(() => process.exit(0)));
}
module.exports = { serve, schema };
