// A 3D mesh (GLB) made from pictures of one thing, by a model hosted at fal.ai. It costs money on each run, so it only shows the price
// unless --go is given. The key is read from FAL_KEY in the environment and is never printed.
// Usage: node mesh.mjs <out.glb> --front <picture> [--left <picture>] [--back <picture>] [--right <picture>] [--model tripo|hunyuan|trellis] [--faces 40000] [--go]
//        node mesh.mjs <out.glb> --text "what the thing is" [--faces 40000] [--go]        from words alone, with no picture (tripo)
// The views are of the thing itself: --left is the picture that shows its left side. Without --go nothing is sent.
// --faces: the most triangles the mesh may have. Always give it: with none a small figure came with 1.8 million and 59 MB.
// After the job is sent, <out.glb>.request.json keeps its id. If the script stops, run the same line again: it picks the job up, it does not send a second one.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--go') opt.go = true; else if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else rest.push(args[i]); }
const out = rest[0], model = opt.text ? 'text' : opt.model || 'tripo', faces = opt.faces ? Math.round(+opt.faces) : 0;
if (!out || (!opt.front && !opt.text)) { console.log('usage: node mesh.mjs <out.glb> --front <picture> [--left <picture>] [--back <picture>] [--right <picture>] [--model tripo|hunyuan|trellis] [--faces 40000] [--go]\n       node mesh.mjs <out.glb> --text "what the thing is" [--faces 40000] [--go]'); process.exit(1); }
const views = ['front', 'left', 'back', 'right'].filter((v) => opt[v] && (model !== 'trellis' || v === 'front')), many = views.length > 1;
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const uri = (f) => { const m = MIME[path.extname(f).toLowerCase()]; if (!m) throw new Error('not a png, jpg or webp: ' + f); return `data:${m};base64,${fs.readFileSync(f).toString('base64')}`; };
// what each model takes, where its file comes back and what a run costs in US dollars (from its page at fal.ai/models/<endpoint>, December 2026)
const MODELS = {
  tripo: { endpoint: 'tripo3d/h3.5/multiview-to-3d', price: 0.4, need: 2,
    input: () => ({ image_urls: views.map((v) => uri(opt[v])), ...(faces ? { face_limit: faces } : {}) }),   // in the order front, left, back, right
    file: (r) => r.model_mesh?.url },
  text: { endpoint: 'tripo3d/h3.5/text-to-3d', price: 0.4, need: 0,
    input: () => ({ prompt: opt.text, ...(faces ? { face_limit: faces } : {}) }),
    file: (r) => r.model_mesh?.url },
  trellis: { endpoint: 'fal-ai/trellis', price: 0.02, need: 1,   // the cheap one: one picture only, the back is guessed. It has no face count, only how hard the mesh is thinned
    input: () => ({ image_url: uri(opt.front), mesh_simplify: 0.98, texture_size: 1024 }),
    file: (r) => r.model_mesh?.url },
  hunyuan: { endpoint: 'fal-ai/hunyuan-3d/v3.1/pro/image-to-3d', price: (many ? 0.525 : 0.375) + (faces ? 0.15 : 0), need: 1,   // a face count of your own costs more here
    input: () => ({ input_image_url: uri(opt.front), ...Object.fromEntries(views.filter((v) => v !== 'front').map((v) => [`${v}_image_url`, uri(opt[v])])), ...(faces ? { face_count: faces } : {}) }),
    file: (r) => r.model_glb?.url },
};
const M = MODELS[model]; if (!M) { console.log('unknown model:', model, '(tripo, hunyuan or trellis)'); process.exit(1); }
if (views.length < M.need) { console.log(`${model} needs at least ${M.need} views, the front and one more`); process.exit(1); }
if (model === 'tripo' && views.some((v, i) => v !== ['front', 'left', 'back', 'right'][i])) { console.log('tripo takes its views in order with none skipped: front, left, back, right'); process.exit(1); }
const note = out + '.request.json', sent = fs.existsSync(note) ? JSON.parse(fs.readFileSync(note, 'utf8')) : null;
console.log(`${M.endpoint}, ${opt.text ? 'from words' : 'views: ' + views.join(', ')}${faces ? ', at most ' + faces + ' faces' : ''}, about US$ ${M.price.toFixed(2)} for one run`);
if (!sent && !opt.go) { console.log('nothing was sent. Add --go to send it.'); process.exit(0); }
const key = process.env.FAL_KEY; if (!key) { console.log('FAL_KEY is not set in the environment'); process.exit(1); }
const head = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
const safe = (u) => { if (new URL(u).origin !== 'https://queue.fal.run') throw new Error('not a fal queue address: ' + u); return u; };

let job = sent;
if (!job) {
  const r = await fetch(`https://queue.fal.run/${M.endpoint}`, { method: 'POST', headers: head, body: JSON.stringify(M.input()) });
  const text = await r.text();
  if (!r.ok) { console.log(`fal refused the job (${r.status}): ${text.slice(0, 400)}`); process.exit(1); }   // refused before it started, so nothing to pick up
  const j = JSON.parse(text); job = { request_id: j.request_id, status_url: j.status_url, response_url: j.response_url, endpoint: M.endpoint };
  fs.writeFileSync(note, JSON.stringify(job, null, 2) + '\n'); console.log('sent, request', job.request_id);
} else console.log('picking up request', job.request_id);

const until = Date.now() + 20 * 60 * 1000; let last = '';
for (;;) {
  const r = await fetch(safe(job.status_url), { headers: head }), s = r.ok ? await r.json() : { status: `http ${r.status}` };
  if (s.status !== last) { console.log(s.status); last = s.status; }
  if (s.status === 'COMPLETED') break;
  if (Date.now() > until) { console.log('still not done after 20 minutes. Run the same line again later to pick it up.'); process.exit(1); }
  await new Promise((ok) => setTimeout(ok, 5000));
}
const res = await (await fetch(safe(job.response_url), { headers: head })).json();
const url = M.file(res);
if (!url) { console.log('the job ended with no file:', JSON.stringify(res).slice(0, 600)); fs.renameSync(note, note.replace(/\.json$/, '.failed.json')); process.exit(1); }   // it is over: the next run sends a new one
const bin = Buffer.from(await (await fetch(url)).arrayBuffer());
if (bin.subarray(0, 4).toString('latin1') !== 'glTF') console.log('warning: the file is not a GLB (it starts with', JSON.stringify(bin.subarray(0, 4).toString('latin1')) + '), saved as it came');
fs.writeFileSync(out, bin); console.log(out, (bin.length / 1e6).toFixed(1) + ' MB');
