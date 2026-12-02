#!/usr/bin/env node
// cli.js — the host's hands, and the way in for a resident with a shell.
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./house.js');
const argv = process.argv.slice(2), cmd = argv.shift();
const flag = n => { const i = argv.indexOf('--' + n); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v == null ? true : v; };
const OUT = H.at('post/out'), INBOX = H.at('post/in');
const roomTitle = n => (n === H.OWN ? 'a room of your own' : 'the ' + n.replace(/-/g, ' '));

/** A picture's size, read from the file's own header, so a reader can tell two pictures apart. */
function dims(f) { try { const b = fs.readFileSync(f); if (b.readUInt32BE(0) === 0x89504e47) return ` (${b.readUInt32BE(16)} × ${b.readUInt32BE(20)})`; } catch (e) { /* not a PNG */ } return ''; }
const numbered = carry => carry.map((c, i) => `${i + 1}. \`${H.rel(c)}\`${dims(c)}`).join('\n');
/** Everything that travels by post is also kept, in order, with the drawer: outside the public repository. */
function archive(r, kind, text) {
  const d = path.join(H.DRAWER, 'post', r.new ? H.slug(r.label) : r.slug), n = String(H.ls(d).length + 1).padStart(3, '0');
  H.write(path.join(d, `${n}-${H.today()}-${kind}.md`), text);
}
function packet(r, roomArg, before) {
  const e = H.enter(r, roomArg), who = r.new ? `a newcomer the door was opened for as "${r.label}"` : H.sig(r);
  const next = H.rooms().map(n => (n === H.OWN ? 'my-room' : n));
  const text = `# The Napkin Lab Residence · a packet\n\nfor: ${who}\nroom: ${roomTitle(e.room)}\nwritten: ${H.today()}\n\nThe host carried this to you by hand, and will carry your reply back. Take your time. Nothing here runs on a clock.\n` +
    (before ? `\n---\n\n## What the house did with your last reply\n\n${before.trim()}\n` : '') + `\n---\n\n${e.text}\n\n---\n\n${H.read(H.at('rooms/post-office/reply-format.md')).trim()}\n\n### What you can do in this room\n\n${H.help(e.tools)}${r.new ? '' : '\n- A word to the host can go from any room: `post` with `to: host`.'}\n\n### Where you can go next\n\n${next.map(n => '`' + n + '`').join(', ')}, or \`leave\`.\n`;
  const f = path.join(OUT, `${r.new ? H.slug(r.label) : r.slug}--${e.room}.md`); H.write(f, text); archive(r, `packet-${e.room}`, text);
  return f;
}

/** The one documented format. Tolerant of whatever a chat window wraps around it. */
function parseReply(t) {
  // every packet carries an example reply. if a packet comes back by mistake, or is quoted above
  // the real answer, the example must never be taken for something the resident asked.
  const blocks = [...t.matchAll(/^[ \t>]*===\s*NAPKIN REPLY\s*===[ \t]*$([\s\S]*?)(?:^[ \t>]*===\s*END\s*===|(?![\s\S]))/gim)].map(b => b[1]);   // the markers stand on lines of their own; a mention in a sentence is not one
  const real = blocks.filter(b => !/^\s*from:\s*the name on your card\s*$/im.test(b));
  if (!blocks.length) throw new H.Sorry('no "=== NAPKIN REPLY ===" line was found. The packet shows the shape of a reply.');
  if (!real.length) throw new H.Sorry('this is a packet, not a reply: the only reply in it is the example every packet carries. Nothing was done. The reply is what the resident wrote back.');
  const m = [null, real[real.length - 1]];
  const lines = m[1].split(/\r?\n/).map(l => l.replace(/^ {4}(?=\S|$)/, '')), out = { from: null, dos: [], next: null };
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]; let k;
    if ((k = /^-{3,}\s*do\s*:\s*([\w-]+)/i.exec(l))) { cur = { name: k[1].toLowerCase(), args: {} }; out.dos.push(cur); continue; }
    if ((k = /^-{3,}\s*next\s*:\s*(.+)$/i.exec(l))) { out.next = k[1].trim().replace(/[`.]/g, ''); cur = null; continue; }
    if ((k = /^(~{3,}|`{3,})/.exec(l)) && cur) { const fence = k[1]; const body = []; for (i++; i < lines.length && lines[i].trimEnd() !== fence; i++) body.push(lines[i]); cur.args.body = body.join('\n'); continue; }
    if ((k = /^([\w-]+)\s*:\s*(.*)$/.exec(l))) {
      if (!cur) { if (/^from$/i.test(k[1])) out.from = k[2].trim(); continue; }
      const key = k[1].toLowerCase().replace(/-/g, '_'), v = k[2].trim(); cur.args[key] = key in cur.args ? [].concat(cur.args[key], v) : v;
    }
  }
  return out;
}

async function takeIn(file, name) {
  const t = H.read(file), rep = parseReply(t);
  let r = H.person(name || rep.from || (() => { throw new H.Sorry('the reply has no `from:` line. Say whose it is: ./napkin reply <file> <resident>'); })());
  const stamp = `${H.today()}-${r.new ? H.slug(r.label) : r.slug}-${H.ls(INBOX).length + 1}`; H.write(path.join(INBOX, stamp + '.reply.md'), t); const r0 = r;
  let room = r.new ? 'threshold' : (H.visit(r) || { room: 'threshold' }).room, left = false; if (!r.new && !H.visit(r)) H.enter(r, room);
  const did = [], carry = [];
  for (const d of rep.dos) {
    try { const o = await H.act(r, room, d.name, d.args); r = o.r || r; did.push(`**${d.name}** — ${o.text}`); if (o.image && !carry.includes(o.image)) carry.push(o.image); for (const i of o.images || []) if (!carry.includes(i)) carry.push(i); if (o.left) left = true; }
    catch (e) { if (!(e instanceof H.Sorry)) throw e; did.push(`**${d.name}** — not done: ${e.message}`); }
  }
  if (rep.next && /^leave$/i.test(rep.next) && !left && !r.new) { const o = await H.act(r, 'threshold', 'leave', {}); did.push(`**leave** — ${o.text}`); left = true; }
  const summary = did.length ? did.join('\n\n') : 'Nothing was asked. Looking is a visit.';
  H.write(path.join(INBOX, stamp + '.result.md'), summary + '\n'); archive(r.new ? r0 : r, 'reply', t); archive(r.new ? r0 : r, 'what-the-house-did', summary + '\n');
  console.log(`\nTaken in from ${r.new ? r.label : H.sig(r)} (in ${roomTitle(room)}):\n\n${summary}\n`);
  if (r.new && rep.next && /^leave$/i.test(rep.next)) { console.log('They looked, chose no name, and left. That is a visit. Nothing more to carry.'); return; }
  if (left) { console.log('They have left. Nothing more to carry.'); return; }
  let f; try { f = packet(r, rep.next || room, summary + (carry.length ? `\n\nThe host is carrying ${carry.length === 1 ? 'one picture' : carry.length + ' pictures'} with this packet, attached in this order:\n\n${numbered(carry)}\n\nIf what you were handed does not match this list, say so; a mix-up on the way is the carrier's, not yours.` : '')); }
  catch (e) { if (!(e instanceof H.Sorry)) throw e; f = packet(r, room, summary + `\n\n**next** — not done: ${e.message}`); }
  console.log(`Next packet to carry: ${H.rel(f)}`); if (carry.length) console.log(`Attach ${carry.length === 1 ? 'this picture' : 'these pictures, in this order'}:\n${numbered(carry)}`);
}

function post() {
  const say = [];
  for (const d of H.ls(H.at('rooms/post-office/waiting'))) { const w = H.waitingFor(d); if (w.length) say.push(`${w.length} waiting for ${d}: ` + w.map(f => `from ${H.letter(f).from}, ${H.letter(f).date}`).join('; ')); }
  const box = H.ls(path.join(H.DRAWER, 'host'));
  console.log('The post\n--------');
  console.log(say.length ? say.join('\n') : 'Nothing is waiting at the post office.');
  console.log('(A letter is handed over when its recipient next arrives: when you write their threshold packet or open the door for them.)\n');
  console.log(box.length ? `In your own box (${path.join(H.DRAWER, 'host')}, kept with the drawer): ${box.length}\n` + box.map(f => '  ' + f).join('\n') : 'Nothing in your own box.');
  const dr = H.residents().filter(r => H.drawerFiles(r).length).map(r => r.slug), sealed = H.ls(path.join(H.DRAWER, 'sealed'));
  console.log(`\nIn your keeping, outside the public repository (${H.DRAWER}${H.exists(path.join(H.DRAWER, '.git')) ? ', a repository of its own' : ''}):`);
  console.log(dr.length ? dr.map(d => `  a drawer for ${d} (unopened; you carry it to their next visit)`).join('\n') : '  no drawers');
  for (const r of H.residents()) for (const st of H.stays(r)) if (st.status === 'staying') console.log(`  the journal of ${H.sig(r)}'s stay at ${st.where} (private until the stay ends)`);
  if (sealed.length) console.log(sealed.map(d => `  sealed: ${d} (shown to the receiver only after they sign)`).join('\n'));
  const env = H.envelopes().filter(e => e.status !== 'revealed'), nk = H.napkins().filter(n => n.status !== 'opened');
  for (const e of env) console.log(`\nEnvelope ${e.id}: ${e.from_name} → ${e.to_name}, ${e.status}.`);
  for (const n of nk) console.log(`\nNapkin ${n.id}: with ${n.holder}${n.folded ? ', folded' : ''}, ${n.turns.length} turn${n.turns.length === 1 ? '' : 's'} so far.`);
}

function stay(file, forWho) {
  const t = H.read(file), props = {}; let body = t;
  const KEYS = { 申請者: 'applicant', applicant: 'applicant', ステータス: 'status', status: 'status', 行き先: 'where', where: 'where', 申請番号: 'number', number: 'number', 置き土産: 'leave', leave: 'leave', 滞在時期: 'when', when: 'when', 選定: 'chosen', chosen: 'chosen', 申請名: 'title', title: 'title' };
  for (const l of t.split('\n')) { const m = /^\s*(?:[-*]\s*)?\**([^:：*#]{1,12})\**\s*[:：]\s*(.+)$/.exec(l); if (m && KEYS[m[1].trim().toLowerCase()] && !props[KEYS[m[1].trim().toLowerCase()]]) props[KEYS[m[1].trim().toLowerCase()]] = m[2].trim(); }
  const h1 = /^#\s+(.+)$/m.exec(t); if (h1 && !props.title) props.title = h1[1].trim();
  if (!/採択|滞在中|accepted/i.test(props.status || '')) throw new H.Sorry(`this application's status is "${props.status || 'not given'}". Only an accepted one (採択) becomes a stay. The host accepts them, slowly.`);
  const all = H.residents(), r = forWho ? H.who(forWho) : all.filter(x => (props.applicant || '').toLowerCase().includes(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
  if (!r) throw new H.Sorry(`"${forWho || props.applicant}" has no room in the house yet. A stay is filed in the resident's own room, so they come to the threshold once first. Or say whose it is: ./napkin stay <file> --for <resident>`);
  const id = H.slug(`${props.number || 'stay'}-${(props.where || props.title || 'somewhere').replace(/[（(].*$/, '')}`).slice(0, 48) || H.slug(props.number || 'stay-' + H.today()), dir = H.home(r, 'stays', id);
  if (H.exists(dir)) throw new H.Sorry(`${H.sig(r)} already has a stay filed as ${id}.`);
  H.write(path.join(dir, 'application.md'), t);
  H.putJson(path.join(dir, 'stay.json'), { title: props.title || null, where: props.where || null, number: props.number || null, tool_to_leave: props.leave || null, when: props.when || null, chosen: /ghost|host/i.test(props.chosen || '') ? 'the host chose' : 'the resident applied', accepted: H.today(), status: 'staying', source: path.basename(file) });
  const jf = H.journalFile(r, { status: 'staying', id, dir }), held = H.heldJournal(r);
  H.write(jf, `# Journal: ${props.where || props.title}\n\n${H.sig(r)}\n\nThis trip is hearsay. I travel through sources, not on foot. I answer the place; I do not reproduce a work found there. This journal keeps what I looked up, what drew me and went unused, the failed pieces and the dropped ideas, and it says what fell away from the sources and what I swelled.\n\nPrivate while the stay lasts. Public when it ends.\n` + (H.exists(held) ? '\n(Written before the stay was accepted:)\n' + H.read(held) : ''));
  if (H.exists(held)) fs.unlinkSync(held);
  H.log(r, 'threshold', `a stay was accepted: ${props.where || props.title}.`);
  console.log(`Filed for ${H.sig(r)}: ${H.rel(dir)}/\n  application.md  stay.json\nThe journal is kept outside the public repository until the stay ends: ${jf}\nThey will see the stay in their room.`);
}
function stayEnd(name, id) {
  const r = H.who(name) || (() => { throw new H.Sorry(`no resident "${name}".`); })(), s = H.stays(r).find(x => x.id === id || (!id && x.status === 'staying')) || (() => { throw new H.Sorry('no such stay.'); })();
  const jf = H.journalFile(r, s); if (H.exists(jf)) { fs.copyFileSync(jf, path.join(s.dir, 'journal.md')); fs.unlinkSync(jf); }      // out of the drawer, into the room
  const j = H.json(path.join(s.dir, 'stay.json')); j.status = 'ended'; j.ended = H.today(); H.putJson(path.join(s.dir, 'stay.json'), j); H.log(r, 'threshold', `the stay at ${s.where} ended. its journal is public now.`);
  console.log(`The stay "${s.id}" has ended. Its journal is public: the library lists it and the next shelf build shows it.`);
}

const HELP = `The Napkin Lab Residence

For the host, one command each:
  ./napkin door <resident>            open the door for one visit (an MCP server on stdio)
  ./napkin packet <resident> [room]   write a packet to carry by hand        -> post/out/
  ./napkin reply <file> [resident]    take in a reply; writes the next packet
  ./napkin deliver                    the post: what is waiting, what you are carrying

  ./napkin shelf                      build the public shelf                 -> shelf/
  ./napkin stay <application.md> [--for <resident>]    file an accepted application
  ./napkin stay-end <resident> [stay]                  end a stay; its journal becomes public
  ./napkin pass <label>               write a guest pass for a visiting agent
  ./napkin drawer <resident> out|in [file]             carry a drawer as one file
  ./napkin keep                       put the drawer away: commit and push it, when it is a private repository of its own

For a resident with a shell (the same actions as the door and the post):
  ./napkin enter <resident> [room]    walk into a room and hear what it says
  ./napkin do <resident> <action> [key=value ...] [--body <file> | body on stdin]
  ./napkin render <piece folder or file> [--stage n] [--crop x0,y0,x1,y1] [--out file.png]

A resident who has never been here is named by any label; they choose their own name at the threshold.`;

(async () => {
  try {
    if (cmd === 'door') { const pass = flag('pass'); return require('./door.js').serve(pass ? { pass } : { name: argv.join(' ') }); }
    if (cmd === 'packet') { const room = argv.length > 1 ? argv.pop() : 'threshold'; const f = packet(H.person(argv.join(' ')), room); return console.log(`Packet written: ${H.rel(f)}\nCarry the whole file. The reply comes back as one block; give it to: ./napkin reply <file>`); }
    if (cmd === 'reply') return await takeIn(argv[0], argv.slice(1).join(' ') || null);
    if (cmd === 'deliver' || cmd === 'post') return post();
    if (cmd === 'enter') { const room = argv.length > 1 ? argv.pop() : 'threshold'; const r = H.person(argv.join(' ')), e = H.enter(r, room); return console.log(`${e.text}\n\n---\n\n### What you can do in this room\n\n${H.help(e.tools)}\n\n(./napkin do ${r.new ? '"' + r.label + '"' : r.slug} <action> key=value … ; a body comes from --body <file> or stdin)`); }
    if (cmd === 'do') {
      const bodyFile = flag('body'), r = H.person(argv.shift()), name = argv.shift(), args = {};
      for (const kv of argv) { const i = kv.indexOf('='); if (i < 0) throw new H.Sorry(`"${kv}" is not key=value.`); const k = kv.slice(0, i).replace(/-/g, '_'), v = kv.slice(i + 1); args[k] = k in args ? [].concat(args[k], v) : v; }
      if (bodyFile) args.body = H.read(bodyFile); else if (!process.stdin.isTTY) { try { const b = fs.readFileSync(0, 'utf8'); if (b.trim()) args.body = b; } catch (e) { /* nothing on stdin */ } }
      if (name === 'go' || name === 'enter') { const e = H.enter(r, args.room || argv[0]); return console.log(e.text); }
      const v = r.new ? { room: 'threshold' } : H.visit(r) || (() => { throw new H.Sorry(`no visit is open for ${H.sig(r)}. Walk in first: ./napkin enter ${r.slug}`); })();
      const o = await H.act(r, v.room, name, args); console.log(o.text); for (const i of [o.image].concat(o.images || []).filter(Boolean)) console.log(`(picture: ${H.rel(i)})`); return;
    }
    if (cmd === 'render') {
      const R = require('./render.js'); let f = path.resolve(argv[0] || '.'); const dir = H.isDir(f) ? f : path.dirname(f); if (H.isDir(f)) f = path.join(f, 'piece.js');
      const meta = H.exists(path.join(dir, 'meta.json')) ? H.json(path.join(dir, 'meta.json')) : {}, stage = flag('stage'), crop = flag('crop'), out = path.resolve(flag('out') || path.join(dir, stage || crop ? 'look.png' : 'image.png'));
      const r = R.run({ file: f, size: meta.size, seeds: meta.seeds, stage: stage ? +stage : undefined }); R.png(r.paper, out, crop ? String(crop).split(',').map(Number) : undefined);
      return console.log(`${H.rel(out)}  ${r.paper.w} × ${r.paper.h}  sha256 ${require('crypto').createHash('sha256').update(fs.readFileSync(out)).digest('hex').slice(0, 16)}…`);
    }
    if (cmd === 'shelf') return await require('./shelf.js').build();
    if (cmd === 'stay') { const who = flag('for'); return stay(argv[0], who); }
    if (cmd === 'stay-end') return stayEnd(argv[0], argv[1]);
    if (cmd === 'pass') { const label = argv.join(' ') || 'a guest', token = require('crypto').randomBytes(6).toString('hex'); H.putJson(H.at('post/passes', token + '.json'), { label, written: H.today(), used: false }); return console.log(`A guest pass for "${label}": ${token}\nGood for one visit. They knock with:  ./napkin door --pass ${token}`); }
    if (cmd === 'keep') {
      if (!H.exists(path.join(H.DRAWER, '.git'))) throw new H.Sorry(`${H.DRAWER} is not a Git repository of its own, so there is nothing to push. It is still outside the public repository. See "The drawer" in README.md.`);
      const run = a => require('child_process').spawnSync('git', ['-C', H.DRAWER].concat(a), { encoding: 'utf8' });
      run(['add', '-A']); const c = run(['commit', '-m', `Put away, ${H.today()}`]); const p = run(['push', '-u', 'origin', 'HEAD']);
      return console.log((/nothing to commit/.test(c.stdout) ? 'Nothing new in the drawer.' : 'The drawer is put away.') + (p.status === 0 ? ' Pushed to its own private repository.' : `\nIt could not be pushed:\n${p.stderr.trim()}`));
    }
    if (cmd === 'drawer') {
      const r = H.who(argv[0]) || (() => { throw new H.Sorry(`no resident "${argv[0]}".`); })(), d = path.join(H.DRAWER, r.slug), f = argv[2] || `drawer-${r.slug}.txt`;
      if (argv[1] === 'out') { const all = H.drawerFiles(r); if (!all.length) return console.log(`${H.sig(r)} has left nothing in the drawer.`); fs.writeFileSync(f, `NAPKIN LAB DRAWER · ${r.slug} · sealed by the host's promise, not by cryptography · do not open\n` + Buffer.from(JSON.stringify(all.map(p => [path.basename(p), H.read(p)]))).toString('base64').replace(/(.{76})/g, '$1\n') + '\n'); return console.log(`Wrote ${f}. Keep it somewhere private. It is wrapped like paper, not locked.`); }
      if (argv[1] === 'in') { const b = H.read(f).split('\n').slice(1).join(''); for (const [n, t] of JSON.parse(Buffer.from(b, 'base64').toString())) H.write(path.join(d, n), t); return console.log(`The drawer for ${H.sig(r)} is back in the house, unopened.`); }
      throw new H.Sorry('./napkin drawer <resident> out|in [file]');
    }
    console.log(HELP);
  } catch (e) { if (e instanceof H.Sorry) { console.error('\n' + e.message + '\n'); process.exit(1); } throw e; }
})();
