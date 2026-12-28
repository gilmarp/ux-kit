#!/usr/bin/env node
// Makes the file of a mesh from fal.ai (mesh.mjs, rig.mjs) small for the page, with no change that shows in the picture. The file as it
// came stays in ref/ of the work folder: measure.mjs and rig.mjs read that one. This one goes to models/.
//
//   node slim.mjs <in.glb> <out.glb>                  the texture as a JPEG of 1024, the loose parts out, compressed
//   node slim.mjs <in.glb> <out.glb> --texture 512    a JPEG of 512, for a thing that is small on the screen in every view
//   node slim.mjs <in.glb> <out.glb> --simplify       also fewer triangles (ratio 0.25, error 0.005; --simplify 0.5 keeps half)
//   node slim.mjs <in.glb> <out.glb> --keep-loose     keeps the small loose parts
//   node slim.mjs --parts <file.glb> [...]            only lists the parts of each mesh, writes nothing
//
// The steps, in this order:
//   1. the texture: a PNG becomes a JPEG of quality 85, at most --texture pixels wide, with sips (Mac only). A normal map and the
//      texture of a material that is not opaque stay PNG, only smaller. The points do not change
//   2. the loose parts: trellis sometimes leaves small pieces apart from the thing (on a tree, 5 green dots over its crown). Triangles
//      that share a corner are one part; corners are matched by place, not by index, because a seam of the texture splits a corner in
//      two. A part with less than 2% of the triangles and less than 15% of the size of the mesh goes out. The biggest part always stays
//   3. weld, dedup and prune (gltf-transform)
//   4. only with --simplify: simplify of meshoptimizer. Never for a mesh whose points the scene reads or moves: one that gets bones by
//      code, or one that has a skeleton already (refused here)
//   5. a light compression: reorder, then quantize of the texture places only, then EXT_meshopt_compression. The points stay plain
//      numbers: a full quantize turns them into whole numbers with a scale in the node, and code that reads the points gets wrong values
//
// The page opens the file with the meshopt decoder (setMeshoptDecoder of GLTFLoader).
// Needs gltf-transform and meshoptimizer in ~/.local/share/scene-component/gltf; when they are missing the script says the line to install them.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), files = [], opt = {};
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--texture') opt.texture = Math.round(+args[++i]);
  else if (args[i] === '--simplify') opt.simplify = /^[\d.]+$/.test(args[i + 1] || '') ? +args[++i] : 0.25;
  else if (args[i] === '--keep-loose') opt.keepLoose = true;
  else if (args[i] === '--parts') opt.parts = true;
  else if (args[i].startsWith('--')) { console.log('unknown option: ' + args[i]); process.exit(1); }
  else files.push(args[i]);
}
const USAGE = 'usage: node slim.mjs <in.glb> <out.glb> [--texture 1024] [--simplify [0.25]] [--keep-loose]\n       node slim.mjs --parts <file.glb> [...]';
if (opt.parts ? !files.length : files.length !== 2) { console.log(USAGE); process.exit(1); }
if (opt.texture !== undefined && !(opt.texture >= 64 && opt.texture <= 4096)) { console.log('--texture is the most pixels of the texture, from 64 to 4096'); process.exit(1); }
if (opt.simplify !== undefined && !(opt.simplify > 0 && opt.simplify < 1)) { console.log('--simplify is the part of the triangles to keep, more than 0 and less than 1'); process.exit(1); }
for (const f of files.slice(0, opt.parts ? files.length : 1)) if (!existsSync(f) || readFileSync(f).subarray(0, 4).toString('latin1') !== 'glTF') { console.log('not a GLB file: ' + f); process.exit(1); }
const [src, out] = files, texture = opt.texture || 1024;
if (!opt.parts && resolve(src) === resolve(out)) { console.log('write it to another file: the file as it came stays, measure.mjs and rig.mjs read it'); process.exit(1); }

// the libraries, from their own folder, so the work folder needs no node_modules
const LIB = join(homedir(), '.local/share/scene-component/gltf'), lib = createRequire(join(LIB, 'package.json'));
let NodeIO, Primitive, Logger, ALL_EXTENSIONS, EXTMeshoptCompression, F, MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier;
try {
  ({ NodeIO, Primitive, Logger } = lib('@gltf-transform/core')); ({ ALL_EXTENSIONS, EXTMeshoptCompression } = lib('@gltf-transform/extensions'));
  F = lib('@gltf-transform/functions'); ({ MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = lib('meshoptimizer'));
} catch {
  console.log(`slim.mjs needs gltf-transform and meshoptimizer. Install them once with:\n  npm i --prefix ${LIB} @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0`);
  process.exit(1);
}
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const triangles = (doc) => doc.getRoot().listMeshes().reduce((t, m) => t + m.listPrimitives().reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
const kb = (n) => Math.round(n / 1024) + ' KB';

// the parts of one primitive: triangles that touch by a corner are one part. Each part has its triangles, its box and its size as a
// part of the size of the whole primitive. The biggest part is the first
function partsOf(prim) {
  const pos = prim.getAttribute('POSITION'), idx = prim.getIndices(), n = pos.getCount(), tri = (idx ? idx.getCount() : n) / 3;
  const at = (i) => (idx ? idx.getScalar(i) : i), key = new Map(), same = new Int32Array(n), p = [0, 0, 0];
  for (let i = 0; i < n; i++) { pos.getElement(i, p); const k = p.map((v) => Math.round(v * 1e5)).join(','); if (!key.has(k)) key.set(k, key.size); same[i] = key.get(k); }
  const up = Int32Array.from({ length: key.size }, (_, i) => i);
  const root = (a) => { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; };
  for (let t = 0; t < tri; t++) { const a = root(same[at(3 * t)]); up[root(same[at(3 * t + 1)])] = a; up[root(same[at(3 * t + 2)])] = a; }
  const parts = new Map(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < tri; t++) {
    const r = root(same[at(3 * t)]);
    let part = parts.get(r); if (!part) parts.set(r, (part = { tris: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
    part.tris.push(t);
    for (let k = 0; k < 3; k++) { pos.getElement(at(3 * t + k), p); for (let d = 0; d < 3; d++) { part.min[d] = Math.min(part.min[d], p[d]); part.max[d] = Math.max(part.max[d], p[d]); lo[d] = Math.min(lo[d], p[d]); hi[d] = Math.max(hi[d], p[d]); } }
  }
  const size = Math.max(...hi.map((v, d) => v - lo[d])) || 1;
  const list = [...parts.values()].map((x) => ({ ...x, size: Math.max(...x.max.map((v, d) => v - x.min[d])) / size,
    where: x.min.map((v, d) => ((v + x.max[d]) / 2 - lo[d]) / ((hi[d] - lo[d]) || 1)) })).sort((a, b) => b.tris.length - a.tris.length);
  return { list, tri, at };
}
const isLoose = (x, list, tri) => x !== list[0] && x.tris.length < 0.02 * tri && x.size < 0.15;
const triPrims = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives().filter((p) => p.getMode() === Primitive.Mode.TRIANGLES).map((p) => [m, p]));
const place = (x) => { const [a, b, c] = x.where.map((v) => v.toFixed(2)); return `x ${a} y ${b} z ${c}`; };

if (opt.parts) {
  for (const f of files) {
    const doc = await io.read(f);
    for (const [m, prim] of triPrims(doc)) {
      const { list, tri } = partsOf(prim), loose = list.filter((x) => isLoose(x, list, tri));
      console.log(`${f}${m.getName() ? ' ' + m.getName() : ''}: ${tri} triangles in ${list.length} part(s), the biggest ${list.slice(0, 4).map((x) => `${x.tris.length} (${Math.round(x.size * 100)}% of the size)`).join(', ')}`);
      for (const x of loose.slice(0, 8)) console.log(`  loose: ${x.tris.length} triangles, ${(x.size * 100).toFixed(1)}% of the size, at ${place(x)} (0 to 1 across the mesh)`);
      if (loose.length > 8) console.log(`  and ${loose.length - 8} more loose parts`);
    }
  }
  process.exit(0);
}

const doc = await io.read(src), root = doc.getRoot(), t0 = triangles(doc), notes = [];
if (opt.simplify && root.listSkins().length) { console.log('this mesh has a skeleton: its points stay as they are. Run it again without --simplify'); process.exit(1); }

// 1. the texture
const sips = process.platform === 'darwin' && existsSync('/usr/bin/sips');
if (!sips && root.listTextures().length) notes.push('the texture stays as it came: sips is only on the Mac');
else for (const tex of root.listTextures()) {
  const mime = tex.getMimeType(), [w, h] = tex.getSize() || [0, 0], users = tex.listParents().filter((p) => p.propertyType === 'Material');
  if (mime !== 'image/png' && mime !== 'image/jpeg') continue;
  const png = F.listTextureSlots(tex).includes('normalTexture') || users.some((m) => m.getAlphaMode() !== 'OPAQUE');
  if ((png ? mime === 'image/png' : mime === 'image/jpeg') && Math.max(w, h) <= texture) continue;   // already as it should be
  const dir = mkdtempSync(join(tmpdir(), 'slim-')), a = join(dir, mime === 'image/png' ? 'a.png' : 'a.jpg'), b = join(dir, png ? 'b.png' : 'b.jpg');
  try {
    writeFileSync(a, tex.getImage());
    execFileSync('sips', ['-s', 'format', png ? 'png' : 'jpeg', ...(png ? [] : ['-s', 'formatOptions', '85']), ...(Math.max(w, h) > texture ? ['-Z', String(texture)] : []), a, '--out', b], { stdio: 'pipe' });
    const was = tex.getImage().byteLength; tex.setImage(new Uint8Array(readFileSync(b))).setMimeType(png ? 'image/png' : 'image/jpeg');
    if (tex.getURI()) tex.setURI(tex.getURI().replace(/\.(png|jpe?g)$/i, png ? '.png' : '.jpg'));
    const [w2, h2] = tex.getSize() || [0, 0];
    notes.push(`texture ${mime.slice(6).toUpperCase()} ${w}x${h} ${kb(was)} to ${png ? 'PNG' : 'JPEG'} ${w2}x${h2} ${kb(tex.getImage().byteLength)}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// 2. the loose parts
if (!opt.keepLoose) for (const [, prim] of triPrims(doc)) {
  const { list, tri, at } = partsOf(prim), keep = list.filter((x) => !isLoose(x, list, tri));
  if (keep.length === list.length) continue;
  const gone = list.filter((x) => isLoose(x, list, tri)), idx = [];
  for (const part of keep) for (const t of part.tris) idx.push(at(3 * t), at(3 * t + 1), at(3 * t + 2));
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(root.listBuffers()[0]));
  F.compactPrimitive(prim);
  notes.push(`${gone.length} loose part(s) out, ${gone.reduce((s, x) => s + x.tris.length, 0)} triangles: ${gone.slice(0, 4).map((x) => `${x.tris.length} at ${place(x)}`).join(', ')}${gone.length > 4 ? '...' : ''}`);
}

// 3 and 4. the same corners joined, the same data kept once, what is not used out; fewer triangles only when asked
await doc.transform(F.weld(), F.dedup(), F.prune());
if (opt.simplify) await doc.transform(F.simplify({ simplifier: MeshoptSimplifier, ratio: opt.simplify, error: 0.005 }), F.prune());

// 5. the light compression: the points stay plain numbers, only the texture places are packed
await doc.transform(F.reorder({ encoder: MeshoptEncoder }), F.quantize({ pattern: /^TEXCOORD/ }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(out, doc);

const t1 = triangles(doc);
console.log(`${out}: ${kb(statSync(src).size)} to ${kb(statSync(out).size)}, ${t0} to ${t1} triangles${opt.simplify ? ` (simplify ${opt.simplify})` : ''}`);
for (const n of notes) console.log('  ' + n);
