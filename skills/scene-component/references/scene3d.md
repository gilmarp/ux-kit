# The 3D scene

How the scene module is built, for the board and for the app. It is plain TypeScript (or JavaScript on the board) with
three.js and nothing of the app's framework, so the same file runs on the board and inside the app.

## Contents

- The shape of the module
- Renderer, light and the page around
- The camera fits the box
- The small scene of a card
- Data into motion
- Chips over the canvas
- Clicks, hover and the detail
- The lens
- Passes after the render
- Night
- Performance
- Stop

## The shape of the module

```ts
export const MODEL_NAMES = ["bay", "belt", "tree" /* ... */] as const;

import type { SceneBase, SceneHandle } from "@gilmarp/ux-kit";

// SceneBase is what LiveScene gives to every scene: labels (an empty element over the canvas, for chips, lens and detail),
// mini, night, still, clear, onOpen and onFocus. Below is what this scene asks for more
export interface SceneOptions extends SceneBase {
  models: (name: string) => Promise<ArrayBuffer>; // the bytes of one clean mesh; the app fetches, the board reads its bundle
  detail: (pick: Pick) => Detail | null;        // the last hours of what was clicked, built by the state adapter
  room?: { top: number; bottom: number; left?: number }; // card: parts of the card the page writes over
  band?: { top: number; bottom: number; side: number }; // card: the free band between its words, in pixels
}

// update(state): a new reading, the scene eases to it. night(on): at once, no rebuild. stop(): frees everything
export function mountScene(canvas: HTMLCanvasElement, opts: SceneOptions): SceneHandle<SceneState> { /* ... */ }
```

- The scene never fetches data. It gets a state, and it asks the adapter for the detail of a click.
- `update` can come at any time, also before the meshes are loaded: keep the last state and draw it when they are.
- Keep the places of things in a few named tables (`Z.lawn`, `X.provider`, `Y.feeder`) at the top, and the colors in one `C`
  table. A round of "move the lamp a little left" is then one number.

## Renderer, light and the page around

- `new THREE.WebGLRenderer({ canvas, antialias: true, alpha: clear })`, `setPixelRatio(Math.min(devicePixelRatio, 2))`,
  `NeutralToneMapping`, a `RoomEnvironment` through `PMREMGenerator` at low intensity (about 0.3) for a soft base, a
  hemisphere light and one sun with a soft shadow. Clay looks right with matte materials (roughness near 1, metalness 0).
- The light of the default style (smooth clay), by day, as a start (then set it by the target, see below): `scene.environmentIntensity = 0.3`, a `HemisphereLight` at 1.15,
  a warm sun `DirectionalLight(0xfff4e6, 3.3)` from the upper left with `shadow.mapSize` 3072, `shadow.radius` 4 and
  `shadow.normalBias` 0.03, and a cool fill `DirectionalLight(0xf0f2ff, 0.9)` from the other side with no shadow. A weak
  sun with a strong environment makes the scene flat and grey.
- The materials of the default style: `MeshStandardMaterial({ map, roughness: 0.9 })` for a mesh, roughness about 0.92
  for the parts in code, no clearcoat and no metalness. Delete the normals of a loaded mesh and call
  `computeVertexNormals()`, or it can come out black. Parts in code get round edges (`RoundedBoxGeometry`, a bevel on
  an extruded plate) so they sit well beside the meshes.
- Set the fill light by the target: take a white thing and compare the color of its top and of its front in the
  target and in the render. When the two faces come out the same white, there is too much light from all sides
  (environment, hemisphere, fill) and the scene looks washed. In the rail of docks, on a white card, the numbers ended
  at environment 0.22, hemisphere 0.66, fill 0.3 and sun 3.1 from the front left. A white thing on a white page needs
  its shadow and a darker layer under it to show.
- The soft shade where a thing meets what is under it: a flat patch a bit bigger than the foot of the thing, with a
  dark `MeshBasicMaterial`, `transparent`, `depthWrite: false`, opacity 0.2 to 0.3, and an `alphaMap` drawn on a canvas
  as many faint steps from the edge to the middle. `ctx.filter = "blur()"` gave a hard patch in the screenshots, do not
  use it. This is cheap and has no grain.
- Two things left grain around every object: the corner shade pass (`GTAOPass`, even with more samples and a wider
  denoise) and a wide blur of the sun shadow (`shadow.radius` 9 with `PCFSoftShadowMap`; 2.5 is clean). Keep both out
  unless a close screenshot shows them clean.
- White things must not hit the top of the tone mapping. Sun, hemisphere, fill and environment add up, and on a white
  thing the sum passes 1: every top face lands on the same flat white and the shape is lost. Read the pixel of the top
  of a white thing in a screenshot. If it is at the top of the curve (about 245 of 255 with `NeutralToneMapping`),
  lower the lights until it has room.
- A thing too thin for the shadow map does not cast a shadow. A thin cable gave a saw on every slanted run and a dark
  blob under an arch. Turn `castShadow` off for it and give it the soft hand-made shade of the next point, as a band
  under its way.
- Cables and pipes: build the way from straight parts, turn each corner into a quarter circle with many points (18), let
  the first and the last part belong to one corner only, and make the tube on a curve that goes through the points in
  straight steps, with a segment every 0.04. A Catmull-Rom curve with few segments waves between the points.
- Many cables to one or more boxes:
  - One cable for each relation in the data, not for each thing. A client whose servers ask two governors gets two
    plugs and two cables, each with its own rate. One cable with the two rates added tells a thing that is not true.
    Put each plug under the things it serves, so one can see which is which.
  - Two cables never share a lane where their runs overlap, or one lies on top of the other.
  - Keep the corner radius smaller than the space between two lanes (lanes 0.48 apart, radius 0.3). With a bigger
    radius the corners of neighbour lanes mix and no cable can be followed.
  - Choose the order of the lanes by counting crossings: a cable goes down from its plug, along its lane, down to its
    box. It crosses another when its run passes the first part of the other nearer to the start than the lane of the
    other, or passes its last part nearer to the end. Swap two lanes at a time while the count goes down, then pack
    the lanes.
  - Where two cables still cross, one goes over the other in a low arch, as a real cable would (0.17 high, 0.34 to each
    side, not near a plug or an end). Cut the ways in short steps, find the crossings on the floor plan, lift the one
    that runs along the row. A cable that passes through another looks like a fault.
- More than one of a thing that others connect to (two governors): put them side by side, tied by a cable, not one on
  top of the other. A stack hides where each cable goes in, because the camera does not see its back.
- When the data does not say where a thing goes (a client that is not sending now has no governor), the drawing has to
  guess. Tell the user it is a guess and ask.
- With `clear`, no `scene.background`; under the block a large plane with `ShadowMaterial({ opacity: 0.14 })`, so the
  block's shadow falls on the page and nothing else shows.
- A clear canvas can show a pale line at the rim of a thing that lies over a soft shadow. The picture is see-through
  with its color multiplied by alpha, and tone mapping and sRGB are curves, so a half see-through pixel comes out too
  bright. To prove it, draw once with an opaque floor: the line is gone. The fix is to lay the picture over the exact
  color of the page in a last pass (the page gives the color), not to tune the lights.
- The canvas is new on each mount, and `LiveScene` does it (`app.md`): a canvas keeps its WebGL context, and the context of a
  scene that was stopped is lost.

## The camera fits the box

Never set the camera distance by hand for one screen size. Keep the corners of the block (the 8 corners of its box, plus
the top of anything tall) and on every resize find the distance where all of them fall inside the frame, with a binary
search on the projected corners:

```ts
const look = (d: number) => { camera.position.copy(aim).addScaledVector(DIR, d); camera.lookAt(aim);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return corners.map((c) => c.clone().project(camera)); };
let lo = 10, hi = 160;
for (let i = 0; i < 20; i++) { const d = (lo + hi) / 2, out = look(d).some((p) => Math.abs(p.x) > 0.965 || Math.abs(p.y) > 0.95); if (out) lo = d; else hi = d; }
// then move aim so the block sits in the middle (the mean of the min and max x and y), and search again; 3 to 5 passes
```

Leave room in the frame for what is drawn over the scene (the hover chip above the back wall). Run it from a
`ResizeObserver` on the canvas; skip when the size did not change.

## The small scene of a card

The card of an overview page has words on it (title and state at the top, the count and a pill at the bottom). The scene
goes in the free part, as big as it can:

- Work out two places and keep the one where the block is bigger: the side (right of the title, between the words, with a
  closer look at the part that matters) and the band (the full width between the top words and the bottom words, used in
  a tall card).
- Do it once per size, at the end of the fit (`fitSmall(w, h)`), by the same search on the projected corners, with the
  limits of that place in place of the frame. When the side place cuts the block at an edge, move the camera back until
  nothing is cut.
- The app passes the band in pixels, in `options`, read from the card's layout (in the example `{ top: 84, bottom: 86, side: 22 }`).
- Test the card at the heights it really takes (it often follows the card next to it): 240, 330, 400 and 520 pixels were
  the cases of the example.

## Data into motion

What made the first scene read right:

- **Speed from rate, with a floor.** The busiest item runs at the top speed and the others by the square root of their
  part of it, never under about 40% of it. Speed and the number of things on a belt grow together, so what arrives
  follows the rate.
- **Nothing goes through anything.** A thing that drops onto a belt checks the whole way ahead of it (not only the next
  thing), and waits when there is no room. A lane that waits takes turns with the others: in the example a bay that
  waited 0.8 seconds got the next free place, so no item stood still for a long time while its numbers said it was
  sending.
- **Piles have the size of the real thing.** Letters in a pile are the same size as letters on the belt, and the pile has a
  top it never passes (it stopped under the cable tray). Past that the chip says the number.
- **Ease into a new state**, never jump: doors, lines and piles move to the new value over a short time.
- **Time from the clock**, with the step capped (about 0.05 s), so a tab that comes back does not jump everything at once.
- **Off the screen**: with an `IntersectionObserver` on the canvas, draw nothing while it is not on the screen.
- **Reduced motion**: with `still` the step is 0. The scene still shows each new state.
- An item that is off keeps its place with the door down, while it has history to show; it goes when the history ends.
- **A data update changes the thing, it does not build it again.** A cable made again each time its rate changed
  showed up from nothing, with its lights at the start. Keep the object and set its values; build only what is new.
- **What moves in a loop keeps moving while something else comes in.** Lights that wait for the end of an entrance
  make the scene look frozen while it builds.
- **The wait between items of an entrance comes from how many there are.** With a fixed wait, from the fifth item on
  there was no time left and the last ones stopped half way. Share one total time among the items.
- **No linear motion.** A straight ramp reads as dead. Ease in and out, with a small overshoot where a thing lands.

## Chips over the canvas

Names and numbers are HTML, not 3D text: sharp at any size, in the app's font, easy to change.

- Each chip is an element in `labels`, placed every frame from a point of the scene (`point.project(camera)`, then to
  pixels). A thin line and a dot tie it to the roof or the top of its object.
- `pointer-events: none` on the chips, so clicks go to the canvas.
- Fixed chips (dark: the provider, the governor, with their main numbers) and a hover chip (white: one item, shown on
  hover). Set the order with `z-index`: the hover chip above the fixed ones, the lens above all, and `isolation: isolate`
  on `labels` so the order stays inside it.
- Hide a fixed chip when it would cover what the user is looking at (the governor chip hid while the lens was open).
- The font size follows the canvas width, between 10 and 15 pixels.

## Clicks, hover and the detail

- Pick with a `Raycaster` against invisible boxes, not against the meshes. A box is what the user sees as the thing:
  in the example the pile and the belt of a bay, and nothing above the cable tray. The pointer turns to a hand only over a
  box.
- A click opens the detail: an HTML panel in `labels` with what `opts.detail(pick)` returned (title, a small chart of the
  last hours, a few numbers). A click outside the panel, the back button or Escape closes it. `onFocus` tells the page,
  so it can hide what would cover the panel.
- The camera can move closer to the clicked thing while the detail is open, eased; it goes back on close.
- In the small scene there are no chips and no details: a click anywhere calls `onOpen` (the page of the feature).
- Many things of the same kind in one group (several servers on one dock) need a name on hover: a small tag with the
  name the app uses, so the user finds which is which with no more text in the scene.
- A tag, a chip or a card that floats over the scene is placed on the window (`position: fixed`, on the body), not
  inside the box of the drawing. Inside it, the tag is cut at the edge of the box and its shadow is clipped.

## The lens

When a small thing matters and is far from the camera (what the provider refused, near its door), show it bigger in a
round lens in a corner: a second camera rendered into a circle with scissor and viewport, a ring around the real place
and a line from the ring to the lens, and its numbers in words beside it. The ring writes depth 0, or thin cuts of the
near plane show around it. The lens is above every chip.

## Passes after the render

Tried on the first scenes, each one alone and with the same close crop with and without it:

- A color grade as the last pass was the one that helped: deeper darks and a stronger main color, whites stay white,
  in light and in dark. Corner shade (`GTAOPass`, `SSAOPass`) and more antialias (`SMAAPass`) showed no change worth
  their cost.
- A pass that divides the color by its alpha breaks where a glow lies over a faint shadow (low alpha, bright color):
  dark jagged patches. Keep the color multiplied by alpha through all the passes.
- A texture of a render target given to a `ShaderPass` in its uniforms comes out empty: the pass copies the uniforms
  and three only warns in the console. Set the texture on the pass after it is made.
- With a composer the scene is drawn every frame through it, and a glow of some things only needs a second draw of
  those things. A screen at 60 a second hides that cost: measure with the CPU slowed (Performance).

## Night

`night(on)` changes lights, colors and glows at once, without rebuilding: keep a list of night materials (glows from
`objects.md`) and set their `emissiveIntensity`; lamps on posts give a warm light in a few places only (two point lights
were enough for a block). The app's dark mode drives it (`app.md`).

- Light the dark scene as a night, not as a day with glows on top. A strong sun, cast shadows and shade patches made
  for the day fight the glow: the halo lights the patches and the feet of the things. Lower the sun and the patches,
  and let the small lights be the brightest things.
- A thing glows only if it gives light itself. A plain white ball in the glow pass shows no halo over a colored
  cable; give it its own material with `emissive` and a high `emissiveIntensity` in dark.
- Glow only the small lights (status lights, signals), with a second draw of those things, not a bloom over the
  whole picture: with a bloom every white face glows and the scene turns to fog.

## Performance

Measure on the board build, which can expose two hooks for the measure only:

```js
// triangles shown, split by meshes from files and shapes made in code
window.__perf = () => { const by = {}; scene.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { const n = (o.geometry.index ?? o.geometry.attributes.position).count / 3; const k = o.userData.model ? "models" : "code"; by[k] = (by[k] ?? 0) + n; } }); return { ...by, calls: renderer.info.render.calls }; };
// the time of one frame on the GPU too: readPixels waits for the drawing to end
window.__bench = (n) => { const gl = renderer.getContext(), px = new Uint8Array(4); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; };
```

Then, from Playwright: the most items the app can have, day and night, `__bench(200)`; the time of a frame from the
animation loop; and the same with the CPU four times slower (`Emulation.setCPUThrottlingRate` with `{ rate: 4 }` on a
CDP session). Write the numbers in `decisions.md` and show them before and after a change.

What the first scene found:

- After cleaning the meshes, the limit on a weak machine was the CPU work per object (about 800 draw calls), not the
  triangles. Merge what never moves, share geometries and materials, use `InstancedMesh` for many equal things.
- Shapes made in code can lose half their triangles with no change that shows, even with zoom: rounded boxes with 2
  steps, cylinders with 14 sides, spheres of 14 by 10.
- Shadows cost about 0.3 ms a frame there. Only things that need a shadow cast one.
- Night is the heavy one: measure it too.
- With 10 items, the CPU four times slower stayed near 60 frames a second.

- A frame time of 16.7 ms on a fast machine only says the screen caps it at 60 a second. To see what an effect costs,
  measure with the CPU slowed, before and after.

## Stop

`stop()` cancels the animation frame, disconnects the `ResizeObserver`, removes every listener and every element it put
in `labels`, disposes geometries (not the shared ones twice), textures, the PMREM and the renderer, and then calls
`renderer.forceContextLoss()`: the browser keeps few WebGL contexts, so give this one back at once.
