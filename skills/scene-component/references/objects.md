# The objects: code or mesh, pictures, meshes, skeletons, cleaning

Steps 5 and 6 of the flow.

## Code or mesh

Go through the target picture and list every object. First look in the app for meshes of earlier components (its
public folder, e.g. `public/models/<feature>/`): a tree, a car or a belt already cleaned is reused as it is, costs
nothing and keeps one look across the app. For each new object decide:

| made in code | made from a picture and a mesh |
|---|---|
| anything made of boxes with round corners, plates, layers, rings and tubes (a server, a base, a control box, a gauge ring), floors, walls of plain blocks, belts, cables, letters and envelopes, shelves, trays, lamps of state, anything that changes shape with the data | trees, bushes, cars, vans, people, a building with a face, a machine with soft shapes, anything where code takes many rounds and still looks like boxes |
| a few KB, any color, any size, easy to change | 60 to 150 KB after cleaning, its colors painted on it |

The clay look comes from the matte material and the light, not from the mesh. A round box and a bevelled plate in
code, under the light of `scene3d.md`, read as the same clay as a mesh, with the right color at once, any size and no
texture to repaint. In the second component (a rail of docks with servers) the same scene was built both ways and the
code way ended closer to the target: the meshes had come with a dark blotchy texture and dented fronts. So a thing of
plain geometry is code, and a mesh is for an organic thing. Start in code, with no spending, and ask a mesh only for
what code does not make well.

The rule from the user is: if it can be made the same in code, make it in code; if not, make the mesh and clean it. Try
the doubtful ones both ways and compare them in the scene: in the first component a wall lamp was made at fal, cleaned,
and still lost to the one in code, because the two looked the same.

Things that change with the data (a pile that grows, a door that goes down, a line on a shelf, a belt that runs) are code,
or code over a mesh, because the scene must move their parts.

Before asking a picture for a mesh, look at the ready ones in `public/models/` of the kit's repository
(https://github.com/gilmarp/ux-kit/tree/main/public/models): trees, a bush, a bench, lamps, a wall, a gate, a car, a van and a few
more, already clean and small. They are not in the npm package, so copy the ones the scene uses to `models/`. The longest
side of each is about 1. A ready mesh costs nothing, so it does not go in the budget.

## The budget

One line for each thing that is spent on, and the sum. Prices of December 2026 at fal.ai, read from its price list (run
`node SK/scripts/pictures.mjs --price <endpoint>` to read the price of today):

| what | model | US$ |
|---|---|---|
| a picture from words (an idea, the target, one object) | `blackforestlabs/flux-3/text-to-image` | 0.048 |
| a picture edited from a reference (a part taken off, an A pose) | `blackforestlabs/flux-3/edit-image` | 0.048 |
| a mesh from one picture | `fal-ai/trellis` | 0.02 |
| a mesh from three views, when trellis is not good enough | tripo (`mesh.mjs --front --left --back`) | about 0.40 |
| a skeleton and a walk for a person | `fal-ai/meshy/rigging` | about 0.80, check it |

Example: 18 objects as picture and mesh, plus the target in 4 takes: 18 × (0.048 + 0.02) + 4 × 0.048 = about US$ 1.42.
A thing redone costs again: say so before redoing it.

## Pictures of the objects

One picture of each thing alone, in the style of the target, on a plain white background with no shadow and no floor.
Ask each one as an edit of the target picture (`"ref": "ref/target.png"`): "Keep only the ... at the left of the
picture and remove everything else: the same ... alone, with the same shape and colors". The object then has the
shapes, the layers and the colors of the target. A picture from words alone gives an object of another scene. Use words
alone only for a thing the target does not show.
Write the prompts in `things.json` in the work folder:

```json
{
  "style": ", in a smooth matte clay style, soft rounded chunky shapes with perfectly smooth surfaces like a polished toy model, no fingerprints, no tool marks, simple, no small details, seen in a three-quarter view from the front left and slightly above, the whole object inside the picture with margin, centered, plain pure white background, no shadow, no floor, soft even studio light, one object only",
  "side": ", in a smooth matte clay style, soft rounded chunky shapes with perfectly smooth surfaces like a polished toy model, no fingerprints, no tool marks, simple, no small details, seen straight from the front like a side elevation drawing, camera level and only a little above, the long side facing the camera, the whole object inside the picture with margin, centered, plain pure white background, no shadow, no floor, soft even studio light, one object only, not crossed, one straight piece",
  "things": {
    "bay":  { "prompt": "A single loading dock module of a toy warehouse: one short straight block of thick warm beige wall with a cream rim on top, one large open rectangular doorway in the middle with a dark navy frame" },
    "belt": { "prompt": "A single straight segment of a toy conveyor belt, long and narrow: dark navy blue frame with low side rails, a flat dark charcoal belt surface on top, a round roller at each end, short legs, nothing on it", "view": "side" },
    "arm-parts": { "prompt": "The same robot arm with its gripper taken off, and the gripper alone beside it, far apart, same view, no shadows", "ref": "ref/arm.png" }
  }
}
```

`style` is added to the prompt of each thing, or `side` when the thing has `"view": "side"`. A thing with `"ref"` is an
edit of that picture. Then:

```
node SK/scripts/pictures.mjs things.json .                   # prints what it would make and the price, sends nothing
node SK/scripts/pictures.mjs things.json . --go              # makes the pictures that are missing, in ref/
node SK/scripts/pictures.mjs things.json . --go --mesh       # also a trellis mesh of each and its clean copy in models/
node SK/scripts/pictures.mjs things.json . bay belt --go     # only these
```

Rules for the prompt:

- Start with "A single ...", say the parts and their colors in the palette of the target, and what is not there ("nothing
  on it", "empty", "no text"). The name of a brand or a client never goes in a prompt.
- A long and thin thing (a belt, a barrier, a rail) needs the straight side view: in three quarter view trellis turns it
  into a cross.
- A wall seen from the front still comes back as a deep block. Make it in code, or set its depth by the scale in the
  scene.
- A thing that has letters on it (the name on a building) gets the letters in the prompt; the model writes them well
  enough for a sign seen from far.
- Small parts that are data (a status light, a row of dots, a meter, a bar) are asked off the picture ("a completely
  plain smooth front, no light, no dots, no slots") and made in code over the mesh. On a mesh they come dented, and
  they must move with the data anyway.
- Look at each picture before its mesh is made. A picture with two things, a floor or a shadow is made again, or the
  thing is made in code. Do not pay for a mesh of a picture that is not right.

## Meshes

`pictures.mjs --mesh` calls `SK/scripts/mesh.mjs ... --model trellis --go` for each picture and then
`SK/scripts/slim.mjs`. Alone:

```
node SK/scripts/mesh.mjs ref/bay.glb --front ref/bay.png --model trellis            # the price, sends nothing
node SK/scripts/mesh.mjs ref/bay.glb --front ref/bay.png --model trellis --go
node SK/scripts/slim.mjs ref/bay.glb models/bay.glb                              # texture 1024 JPEG, loose parts out, compressed
node SK/scripts/slim.mjs ref/tree.glb models/tree.glb --texture 512 --simplify   # small on screen and heavy: fewer triangles
```

- The mesh as it came stays in `ref/`; the scene and the app load only the clean one in `models/`.
- `--texture 512` is right for a thing that is small in every view (in the first component all objects were). A thing
  seen close in the detail view keeps 1024.
- `--simplify` (ratio 0.25) on the heavy ones: bays, walls, belts, bushes, trees, benches, buildings, cars. It took the
  first scene from about 670 thousand to 198 thousand triangles with no change that showed. Never on a mesh whose points
  the scene reads or moves (one that gets bones, one that is measured in code).
- The page loads the file with the meshopt decoder: `loader.setMeshoptDecoder(MeshoptDecoder)` from
  `three/examples/jsm/libs/meshopt_decoder.module.js`. Without it the file does not open.
- trellis meshes face `-z`. Measure a mesh before placing it (`node SK/scripts/measure.mjs ref/bay.glb`): its size, where
  its base is, where a door or a joint is. Place by those numbers, not by eye.
- Never stretch a mesh: one scale for the three axes (`setScalar`). A mesh scaled more on one axis gets flat corners
  and thick or thin edges, and it stops looking like clay. For a thing with several sizes, scale the whole mesh, or ask
  one picture for each size, or move only the points of its straight middle part and leave its round ends as they are.
- Do not paint a dark mesh light by its texture: the grain of the dark paint shows. Give the light copies a plain matte
  material on the same geometry, or ask the picture in a light color and paint it darker.
- A mesh is one closed piece. A part that moves (a barrier that opens, a door that goes down) is its own mesh or code over
  the mesh. When a mesh has two colors that must move apart (the board of a barrier and its posts), split its triangles
  by the color of the texture under them.

## Skeletons

- A person that walks or waves: an A pose picture (an edit of the person's picture), a trellis mesh, then
  `SK/scripts/rig.mjs` (Meshy). A trellis mesh faces `-z`, so send it with `--turn 180`. Meshy takes people only.
- A machine (a robot arm, a crane, a gate): bones by code over the fal mesh. Ask the picture of the machine standing
  straight (the arm "fully straight up like a vertical pole"), measure the heights of its joints, then give each point
  to the bone of its band, half and half at a joint:

```js
// the arm stands straight, 1 high; its joints are at these heights. Each point follows the bone of its band
const J = [0.256, 0.413, 0.587, 0.752];
for (let i = 0; i < n; i++) {
  const y = pos.getY(i);
  let b = 0;
  for (let q = 0; q < J.length; q++) if (y > J[q]) b = q + 1;
  si[i * 4] = b; sw[i * 4] = 1;
  for (let q = 0; q < J.length; q++) { const d = (y - J[q]) / 0.03; if (Math.abs(d) < 0.5) { si[i * 4] = q; si[i * 4 + 1] = q + 1; sw[i * 4] = 0.5 - d; sw[i * 4 + 1] = 0.5 + d; } }
}
// then a SkinnedMesh with a chain of bones, each one at the height of its joint, and skin.bind(new THREE.Skeleton(bones))
```

  The joints of a machine are round and wide, so the half and half band at each joint hides the bend. Do not simplify
  this mesh.

## Glow at night

Windows and lamps that look light in the picture can glow at night from their own texture: draw the texture on a small
canvas, keep the light warm pixels as white and the rest black, and use it as `emissiveMap` with a warm `emissive`. The
light then stays inside the glass. Light planes put in front of windows did not line up with the mesh and were taken
out. The headlights of a car were made the same way, plus two weak beams on the road that start a little ahead of the
car and fade.

## One mesh, many colors

For cars of many colors, or one item color per server: repaint the texture by hue. Draw it on a canvas and move only the
pixels of the painted part (for a blue car, hue between 185 and 240, saturation and lightness over 0.3) to the new hue,
keeping their lightness; windows and wheels stay. One mesh, one texture each.

## Objects in code, measured on the target

"Like the picture from memory" is not "the same as the picture". Before writing an object in code, take its numbers
from the pixels of the target (crop the part and enlarge it, read sizes and colors with a small script):

- Its proportions, the radius of its corners, how many layers it has and how thick each one is, where each detail sits
  and how big it is, all as a part of one known size (the height of the tallest thing).
- Which sizes change from one thing to the next and which do not. In the rail of docks the servers changed in height
  and kept almost the same width; scaling the whole server made the short ones thin.
- Count the layers of each thing and say which one changes with the state. There a base had three layers and only the
  middle one took the color of an alert.
- The distances between the things, not only the things: how far the second row is from the first, how far apart the
  lanes of cables are.
- The camera: its angle over the floor from the height of a thin layer and the depth of a top face, in two places of
  the picture, one far and one near. A picture from an image model can have more than one angle; then one camera does
  not copy all of it. Say it to the user, with what gets hidden.
- The colors, from pixels of a lit face. That is the lit color, not the paint: after the first render compare the pixel
  of the board with the pixel of the target at the same place and correct the paint. Dark colors come right, mid and
  light ones come washed.

The target is the rule. A picture of one object alone can change details, even when it was asked as an edit of the
target (a control box came with dark tubes standing up where the target has sleeves lying on the table). Compare it
with the same part of the target before measuring anything on it. To see a face the target hides, ask one more picture
from that angle (budget first).

## Compare with the target

After the objects are in the scene, put the target picture and a screenshot of the board from the same angle side by
side and look for what differs: proportions, colors, a missing part. Fix those, then show the user both.

The whole scene side by side hides most differences. Compare one part at a time: the same crop of the target and of the
board (a screenshot at four times the pixels), at the same size, one beside the other. Do it for each kind of object
and for the places where things meet (a cable going into a box, a thing on its base).
