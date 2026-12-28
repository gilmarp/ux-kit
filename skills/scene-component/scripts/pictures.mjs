#!/usr/bin/env node
// Pictures of the things of a scene from Flux 3 at fal.ai, and optionally a mesh of each one (trellis) cleaned for the page.
// It costs money on each run, so it only shows what it would make and the price unless --go is given. The key is read from
// FAL_KEY in the environment and is never printed.
//
//   node pictures.mjs <things.json> <work dir> [name ...]              what it would make and the price, sends nothing
//   node pictures.mjs <things.json> <work dir> [name ...] --go         makes the pictures that are missing, in <work dir>/ref/
//   node pictures.mjs <things.json> <work dir> [name ...] --go --mesh  also the mesh of each (ref/<name>.glb) and its clean
//                                                                      copy for the page (models/<name>.glb)
//   node pictures.mjs --price <endpoint> [...]                         the price of today of a model at fal.ai
//
// things.json:
//   { "style": " ...added to each prompt...", "side": " ...added instead, for a thing with view side...",
//     "things": { "<name>": { "prompt": "...", "view": "side", "ref": "ref/other.png", "aspect": "16:9",
//                             "mesh": false, "texture": 512, "simplify": true } } }
//   view side      for a long thin thing (a belt, a rail): trellis makes a cross of it in a three quarter view
//   ref            the picture is an edit of this one (a part taken off, a pose), path from the work dir
//   aspect         of the picture, 1:1 when not given (a thing for a mesh is always square)
//   mesh false     a picture only: an idea, the target of the whole scene
//   texture        the size of the texture of the clean mesh (slim.mjs, 1024 when not given)
//   simplify       fewer triangles in the clean mesh (slim.mjs --simplify); never for a mesh that gets bones
// A picture or a mesh that is already there is not made again: delete it to make it again (and it costs again).
// The mesh is made by mesh.mjs and cleaned by slim.mjs, in this folder.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEXT = 'blackforestlabs/flux-3/text-to-image', EDIT = 'blackforestlabs/flux-3/edit-image', MESH = 'fal-ai/trellis';
// prices of December 2026 in US dollars, used when the price list of fal cannot be read
const KNOWN = { [TEXT]: 0.048, [EDIT]: 0.048, [MESH]: 0.02 };

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const words = args.filter((a) => !a.startsWith('--'));
const key = process.env.FAL_KEY;

// the price of one run of a model, from the price list of fal (it needs the key), or the known one
async function price(endpoint) {
  if (key) {
    try {
      const r = await fetch(`https://api.fal.ai/v1/models/pricing?endpoint_id=${encodeURIComponent(endpoint)}`, { headers: { Authorization: `Key ${key}` } });
      if (r.ok) {
        const p = (await r.json()).prices?.[0];
        if (p) return { usd: p.unit === 'images' || p.unit === 'generations' ? p.unit_price : null, note: `${p.unit_price} per ${p.unit}` };
      }
    } catch { /* the known price below */ }
  }
  return { usd: KNOWN[endpoint] ?? null, note: KNOWN[endpoint] != null ? `${KNOWN[endpoint]} (known price, the list was not read)` : 'not known' };
}

if (flags.has('--price')) {
  if (!words.length) { console.log('usage: node pictures.mjs --price <endpoint> [...]'); process.exit(1); }
  for (const e of words) console.log(`${e}: US$ ${(await price(e)).note}`);
  process.exit(0);
}

const [file, dir, ...only] = words;
if (!file || !dir) { console.log('usage: node pictures.mjs <things.json> <work dir> [name ...] [--go] [--mesh]'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(file, 'utf8')), all = spec.things ?? {};
const names = only.length ? only : Object.keys(all);
const unknown = names.filter((n) => !all[n]);
if (unknown.length) { console.log('not in the things file:', unknown.join(', ')); process.exit(1); }
const at = (...p) => path.join(dir, ...p);
fs.mkdirSync(at('ref'), { recursive: true });

// what is missing
const plan = names.map((name) => {
  const t = all[name], png = at('ref', `${name}.png`), raw = at('ref', `${name}.glb`), clean = at('models', `${name}.glb`);
  const wantMesh = flags.has('--mesh') && t.mesh !== false;
  return { name, t, png, raw, clean, picture: !fs.existsSync(png), mesh: wantMesh && !fs.existsSync(raw), slim: wantMesh && !fs.existsSync(clean) };
});
const edits = plan.filter((p) => p.picture && p.t.ref).length, texts = plan.filter((p) => p.picture && !p.t.ref).length, meshes = plan.filter((p) => p.mesh).length;
const [pt, pe, pm] = await Promise.all([price(TEXT), price(EDIT), price(MESH)]);
const sum = texts * (pt.usd ?? 0) + edits * (pe.usd ?? 0) + meshes * (pm.usd ?? 0);
for (const p of plan) {
  const jobs = [p.picture && (p.t.ref ? 'picture (edit)' : 'picture'), p.mesh && 'mesh', p.slim && 'clean copy'].filter(Boolean);
  console.log(`${p.name.padEnd(14)} ${jobs.length ? jobs.join(', ') : 'nothing to make'}`);
}
console.log(`pictures from words: ${texts} x US$ ${pt.note}; edits: ${edits} x US$ ${pe.note}; meshes: ${meshes} x US$ ${pm.note}`);
console.log(`about US$ ${sum.toFixed(2)} in all`);
if (!flags.has('--go')) { console.log('nothing was sent. Add --go to make them.'); process.exit(0); }
if ((texts || edits || meshes) && !key) { console.log('FAL_KEY is not set in the environment'); process.exit(1); }

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const dataUri = (f) => { const m = MIME[path.extname(f).toLowerCase()]; if (!m) throw new Error(`not a png, jpg or webp: ${f}`); return `data:${m};base64,${fs.readFileSync(f).toString('base64')}`; };
let broke = false; // fal said the balance is over: nothing more is sent

async function picture(p) {
  const prompt = p.t.prompt + (p.t.view === 'side' ? spec.side ?? spec.style ?? '' : spec.style ?? '');
  const body = { prompt, aspect_ratio: p.t.aspect ?? '1:1', resolution: '1k', output_format: 'png' };
  if (p.t.ref) body.image_urls = [dataUri(at(p.t.ref))];
  const r = await fetch(`https://fal.run/${p.t.ref ? EDIT : TEXT}`, { method: 'POST', headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const text = await r.text();
  if (r.status === 403 && /balance/i.test(text)) { broke = true; throw new Error('fal says the balance is over: add credit at fal.ai, nothing more is sent'); }
  if (!r.ok) throw new Error(`picture refused (${r.status}) ${text.slice(0, 200)}`);
  const url = JSON.parse(text).images?.[0]?.url;
  if (!url || !url.startsWith('https://')) throw new Error('no picture came');
  fs.writeFileSync(p.png, Buffer.from(await (await fetch(url)).arrayBuffer()));
}

async function one(p) {
  try {
    if (broke) return `${p.name}: not sent, the balance is over`;
    if (p.picture) await picture(p);
    if (p.mesh) {
      if (broke) return `${p.name}: picture only, the balance is over`;
      await run('node', [path.join(HERE, 'mesh.mjs'), p.raw, '--front', p.png, '--model', 'trellis', '--go'], { maxBuffer: 1 << 24 });
      if (!fs.existsSync(p.raw)) return `${p.name}: the mesh did not come, run the same line again to pick it up`;
    }
    if (p.slim) {
      fs.mkdirSync(at('models'), { recursive: true });
      const extra = [...(p.t.texture ? ['--texture', String(p.t.texture)] : []), ...(p.t.simplify ? ['--simplify'] : [])];
      await run('node', [path.join(HERE, 'slim.mjs'), p.raw, p.clean, ...extra], { maxBuffer: 1 << 24 });
    }
    const kb = (f) => (fs.existsSync(f) ? `${Math.round(fs.statSync(f).size / 1024)} KB` : '-');
    return `${p.name}: ok, picture ${kb(p.png)}${flags.has('--mesh') && p.t.mesh !== false ? `, mesh ${kb(p.raw)}, clean ${kb(p.clean)}` : ''}`;
  } catch (e) {
    return `${p.name}: failed, ${String(e.stdout || e.message).trim().split('\n').slice(-2).join(' ').slice(0, 300)}`;
  }
}

// three at a time
const todo = plan.filter((p) => p.picture || p.mesh || p.slim), out = [];
for (let i = 0; i < todo.length; i += 3) out.push(...(await Promise.all(todo.slice(i, i + 3).map(one))));
console.log(out.join('\n') || 'nothing to make');
