#!/usr/bin/env node
// Measures a mesh file (GLB), in its own units, so a part can be placed on it by numbers and not by eye: the axle ends of a truck for its
// wheels, the back face of a box for its doors, the joints of a machine that gets bones.
//
//   node measure.mjs <file.glb>                 the size, a front view drawn with letters (x across, y up) and the mesh slice by slice
//   node measure.mjs <file.glb> --side          the same seen from the side (z across, y up)
//   node measure.mjs <file.glb> --top           from above (x across, z down)
//   node measure.mjs <file.glb> --step 0.02     the height of a slice (0.025 with none)
//
// In a slice, the runs of x where the mesh is (two runs at the height of the knees are the two legs, three at the chest of an A pose are
// an arm, the body and the other arm) and how far it goes in z. In the picture a # is a point nearer than the middle in depth, a + one behind.
// A mesh is put in the scene with a scale and maybe a turn: a number read here is times that scale, and with
// turn 180 its x and z change sign.
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2), file = args.find((a) => !a.startsWith('--'));
if (!file) { console.error('usage: node measure.mjs <file.glb> [--side | --top] [--step 0.025]'); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : Number(args[i + 1]); };
const view = args.includes('--side') ? 'side' : args.includes('--top') ? 'top' : 'front', step = opt('--step', 0.025);

const buf = readFileSync(file);
if (buf.toString('latin1', 0, 4) !== 'glTF') { console.error('not a GLB file: ' + file); process.exit(1); }
const jl = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jl).toString()), bin = buf.subarray(20 + jl + 8);
if ((json.extensionsUsed || []).some((e) => /meshopt|quantization|draco/.test(e))) { console.error(`${file} is packed (slim.mjs): measure the file as it came from mesh.mjs, in ref/`); process.exit(1); }
const P = [];
for (const m of json.meshes) for (const pr of m.primitives) {
  const a = json.accessors[pr.attributes.POSITION], bv = json.bufferViews[a.bufferView], st = bv.byteStride || 12, o = (bv.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count; i++) P.push([bin.readFloatLE(o + i * st), bin.readFloatLE(o + i * st + 4), bin.readFloatLE(o + i * st + 8)]);
}
const f = (v) => (v >= 0 ? ' ' : '') + v.toFixed(3), lo = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k])));
console.log(`${file}: ${P.length} points, ${json.meshes.length} mesh(es)`);
console.log(`x ${f(lo[0])} .. ${f(hi[0])}   y ${f(lo[1])} .. ${f(hi[1])}   z ${f(lo[2])} .. ${f(hi[2])}   (the nodes of the file may add a scale or a turn: ${JSON.stringify(json.nodes).slice(0, 120)})`);

// the picture: u across, v down the page, w the depth
const [U, Vx, Wd, flip] = view === 'side' ? [2, 1, 0, true] : view === 'top' ? [0, 2, 1, false] : [0, 1, 2, true];
const COLS = 72, ROWS = Math.max(8, Math.round(COLS * (hi[Vx] - lo[Vx]) / (hi[U] - lo[U]) * 0.5)), mid = (lo[Wd] + hi[Wd]) / 2;
const grid = [...Array(ROWS + 1)].map(() => Array(COLS + 1).fill(' '));
for (const p of P) { const c = Math.round((p[U] - lo[U]) / (hi[U] - lo[U]) * COLS), k = (p[Vx] - lo[Vx]) / (hi[Vx] - lo[Vx]), r = Math.round((flip ? 1 - k : k) * ROWS); if (grid[r][c] !== '#') grid[r][c] = p[Wd] > mid ? '#' : '+'; }
console.log(`\n${view} view: ${'xyz'[U]} across from ${f(lo[U])} to ${f(hi[U])}, ${'xyz'[Vx]} at the left of each line`);
grid.forEach((row, r) => { const k = r / ROWS; console.log(f(flip ? hi[Vx] - k * (hi[Vx] - lo[Vx]) : lo[Vx] + k * (hi[Vx] - lo[Vx])) + ' ' + row.join('')); });

// slice by slice from the top: the runs of x, and the reach in z
console.log(`\nslices of ${step} in y: the runs of x where the mesh is, and z from .. to`);
for (let y = hi[1]; y > lo[1]; y -= step) {
  const s = P.filter((p) => p[1] <= y && p[1] > y - step); if (!s.length) continue;
  const xs = s.map((p) => p[0]).sort((a, b) => a - b), runs = [[xs[0], xs[0]]];
  for (const x of xs) { const r = runs[runs.length - 1]; if (x - r[1] > (hi[0] - lo[0]) * 0.05) runs.push([x, x]); else r[1] = x; }
  console.log(`y ${f(y)}  x ${runs.map((r) => f(r[0]) + '..' + f(r[1])).join('  ')}   z ${f(Math.min(...s.map((p) => p[2])))} .. ${f(Math.max(...s.map((p) => p[2])))}`);
}
