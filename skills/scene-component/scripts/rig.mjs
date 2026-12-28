#!/usr/bin/env node
// A skeleton for the mesh of a person (GLB), put in by Meshy at fal.ai, with its ready walk and run. It costs money on each run, so it only shows the price unless --go is given. The key is read from
// FAL_KEY in the environment and is never printed.
// Usage: node rig.mjs <in.glb> <out.glb> [--turn 180] [--height 1.7] [--clip <id>] [--fingers] [--go]
//   --turn     degrees to turn the mesh around before it goes. Meshy takes +z as the front of the figure and does not look at the face:
//              a mesh that faces -z (every trellis mesh) sent as it is comes back with the knees and the elbows bending the wrong
//              way. With --turn the mesh that goes is also written as <out>-sent.glb, with or without --go, to look at first
//   --height   how tall the person is, in meters (1.7 with none). Meshy uses it to place the joints
//   --clip     one more ready movement by its number, 0 to 696 (0 is idle; the list is at docs.meshy.ai/en/api/animation-library), 0.12 more
// The model takes people only: a figure with clear arms and legs, best in an A or T pose.
// The mesh is first put at the file store of fal (a public address that only who has it knows, gone after one hour), because the model
// reads it from an address. Written: <out.glb> the mesh with its skeleton, and what else came, each as <out>-<name>.glb (walking, running,
// the clip). <out.glb>.request.json keeps the id of the job: if the script stops, run the same line again, it does not send a second one.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--go' || args[i] === '--fingers') opt[args[i].slice(2)] = true; else if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else rest.push(args[i]); }
const [src, out] = rest, clip = opt.clip !== undefined ? Math.round(+opt.clip) : null, ENDPOINT = 'fal-ai/meshy/rigging';
if (!src || !out) { console.log('usage: node rig.mjs <in.glb> <out.glb> [--turn 180] [--height 1.7] [--clip <id>] [--fingers] [--go]'); process.exit(1); }
if (!fs.existsSync(src) || fs.readFileSync(src).subarray(0, 4).toString('latin1') !== 'glTF') { console.log('not a GLB file: ' + src); process.exit(1); }
{ const b = fs.readFileSync(src), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  if ((j.extensionsUsed || []).some((e) => /meshopt|quantization|draco/.test(e))) { console.log(`${src} is packed (slim.mjs): send the file as it came from mesh.mjs, in ref/`); process.exit(1); } }
if (clip !== null && !(clip >= 0 && clip <= 696)) { console.log('--clip is a number from 0 to 696'); process.exit(1); }
// the mesh turned around the y axis: every point, normal and tangent of the file, and the bounds of the points
function turned(buf, deg) {
  const n = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + n).toString('utf8')), bin = Buffer.from(buf.subarray(20 + n + 8)), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  if ((j.nodes || []).some((o) => o.matrix || o.rotation || o.translation)) console.log('warning: the file has nodes that are moved or turned, the turn may not be around the middle of the figure');
  const done = new Set();
  for (const m of j.meshes || []) for (const p of m.primitives) for (const k of ['POSITION', 'NORMAL', 'TANGENT']) { const id = p.attributes[k]; if (id === undefined || done.has(id)) continue; done.add(id);
    const a = j.accessors[id], v = j.bufferViews[a.bufferView], size = a.type === 'VEC4' ? 4 : 3, step = v.byteStride || size * 4, at = (v.byteOffset || 0) + (a.byteOffset || 0), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    if (a.componentType !== 5126) throw new Error('the points of the mesh are not floats');
    for (let i = 0; i < a.count; i++) { const o = at + i * step, x = bin.readFloatLE(o), z = bin.readFloatLE(o + 8), q = [x * c + z * s, bin.readFloatLE(o + 4), -x * s + z * c];
      bin.writeFloatLE(q[0], o); bin.writeFloatLE(q[2], o + 8); for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], Math.fround(q[d])); hi[d] = Math.max(hi[d], Math.fround(q[d])); } }
    if (k === 'POSITION') { a.min = lo; a.max = hi; } }
  let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + text.length + 8 + bin.length, 8);
  const h1 = Buffer.alloc(8); h1.writeUInt32LE(text.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, h1, text, h2, bin]);
}
const turn = opt.turn ? +opt.turn : 0, mesh = turn ? turned(fs.readFileSync(src), turn) : fs.readFileSync(src);
if (turn) { const f = out.replace(/\.glb$/i, '') + '-sent.glb'; fs.writeFileSync(f, mesh); console.log(`turned ${turn} degrees, the mesh that goes: ${f}`); }
const price = 0.8 + (clip !== null ? 0.12 : 0);   // 0.80 from the price list of fal (api.fal.ai/v1/models/pricing), December 19 2026; the 0.12 of a clip from fal.ai/models/fal-ai/meshy/rigging
const note = out + '.request.json', sent = fs.existsSync(note) ? JSON.parse(fs.readFileSync(note, 'utf8')) : null;
console.log(`${ENDPOINT}, ${path.basename(src)}${turn ? ', turned ' + turn : ''}${clip !== null ? ', with clip ' + clip : ''}, about US$ ${price.toFixed(2)} for one run`);
if (!sent && !opt.go) { console.log('nothing was sent. Add --go to send it.'); process.exit(0); }
const key = process.env.FAL_KEY; if (!key) { console.log('FAL_KEY is not set in the environment'); process.exit(1); }
const head = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
const safe = (u) => { if (new URL(u).origin !== 'https://queue.fal.run') throw new Error('not a fal queue address: ' + u); return u; };

let job = sent;
if (!job) {
  // the mesh goes to the file store of fal first (the same two calls its own client makes), to stay there for one hour
  const r0 = await fetch('https://rest.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3', { method: 'POST', headers: { ...head, 'X-Fal-Object-Lifecycle': JSON.stringify({ expiration_duration_seconds: 3600 }) },
    body: JSON.stringify({ content_type: 'model/gltf-binary', file_name: 'figure.glb' }) });
  if (!r0.ok) { console.log(`fal did not take the file (${r0.status}): ${(await r0.text()).slice(0, 300)}`); process.exit(1); }
  const { upload_url, file_url } = await r0.json();
  const r1 = await fetch(upload_url, { method: 'PUT', headers: { 'Content-Type': 'model/gltf-binary' }, body: mesh });
  if (!r1.ok) { console.log(`the file did not go up (${r1.status})`); process.exit(1); }
  const input = { model_url: file_url, height_meters: opt.height ? +opt.height : 1.7, ...(opt.fingers ? { include_fingers: true } : {}), ...(clip !== null ? { enable_animation: true, animation_action_id: clip } : {}) };
  const r = await fetch(`https://queue.fal.run/${ENDPOINT}`, { method: 'POST', headers: head, body: JSON.stringify(input) }), text = await r.text();
  if (!r.ok) { console.log(`fal refused the job (${r.status}): ${text.slice(0, 400)}`); process.exit(1); }   // refused before it started, so nothing to pick up
  const j = JSON.parse(text); job = { request_id: j.request_id, status_url: j.status_url, response_url: j.response_url, endpoint: ENDPOINT };
  fs.writeFileSync(note, JSON.stringify(job, null, 2) + '\n'); console.log('sent, request', job.request_id);
} else console.log('picking up request', job.request_id);

const until = Date.now() + 20 * 60 * 1000; let last = '';
for (;;) {
  let s; try { const r = await fetch(safe(job.status_url), { headers: head }); s = r.ok ? await r.json() : { status: `http ${r.status}` }; } catch (e) { s = { status: 'no answer from fal, trying again' }; }   // a network drop is not the end of the job
  if (s.status !== last) { console.log(s.status); last = s.status; }
  if (s.status === 'COMPLETED') break;
  if (Date.now() > until) { console.log('still not done after 20 minutes. Run the same line again later to pick it up.'); process.exit(1); }
  await new Promise((ok) => setTimeout(ok, 5000));
}
const res = await (await fetch(safe(job.response_url), { headers: head })).json();
// every GLB the answer has: the mesh with its skeleton under the name given, the others beside it
const found = []; (function walk(o, name) { if (!o || typeof o !== 'object') return; if (typeof o.url === 'string' && /\.glb(\?|$)/i.test(o.url)) found.push([name, o.url]); for (const [k, v] of Object.entries(o)) if (typeof v === 'object') walk(v, k); })(res, '');
const main = found.find(([n]) => n === 'rigged_character_glb');
if (!main) { console.log('the job ended with no mesh:', JSON.stringify(res).slice(0, 600)); fs.renameSync(note, note.replace(/\.json$/, '.failed.json')); process.exit(1); }   // it is over: the next run sends a new one
for (const [name, url] of found) {
  const to = name === 'rigged_character_glb' ? out : out.replace(/\.glb$/i, '') + '-' + name.replace(/_glb$|_url$/g, '').replace(/_/g, '-') + '.glb';
  const bin = Buffer.from(await (await fetch(url)).arrayBuffer()); fs.writeFileSync(to, bin); console.log(to, (bin.length / 1e6).toFixed(1) + ' MB');
}
