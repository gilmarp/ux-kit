# The 2D map

A 2D drawing is an SVG built in code from the state, like the map of a metro: each item is a line or a station, the
flow is small marks that run on the lines, the limit is a ring or a gauge. It costs nothing to draw, reads at once in a
small card, works on any machine, and takes the app's fonts and colors as they are. In the first component the 2D map
became the default drawing.

## The shape of the module

The same shape as the 3D one (`scene3d.md`), so `LiveScene` and the adapter are shared. The `<svg>` goes in `labels`, and the
canvas stays empty. `labels` lets the clicks go through it, so set `pointer-events: auto` on the `<svg>`:

```ts
export interface MapOptions extends SceneBase {
  detail?: (pick: Pick) => Detail | null;      // the same detail as the 3D, from the same adapter
}
export function mountMap(canvas: HTMLCanvasElement, opts: MapOptions): SceneHandle<SceneState> { /* ... */ }
```

## Building it

- One `<svg>` with a `viewBox` in pixels of the host. Make the elements once and change their attributes on `update`;
  build again only when the items change (one more server, one less).
- Two palettes in a `PAL` table, light and dark, read from the app's theme colors. `night` swaps them.
- Text in the app's font, in SVG `<text>` or in HTML chips over the SVG (better for long labels).
- A branch, a loop or a mark is drawn only when there is something on it: an empty branch is a thing that means nothing.

## Motion

- One `requestAnimationFrame` loop moves the marks along their paths (`getPointAtLength` on each path, or the math of
  straight segments and arcs).
- The rate is how close the marks come one after the other, and their speed; keep a floor so a slow line still moves.
- The same rules as the 3D: ease into a new state, cap the step, nothing on top of anything, and with
  `prefers-reduced-motion` the marks stand still.

## Layout and the card

The map is laid out by numbers worked out from the size of the host, never fixed pixels:

- For the page: margins as parts of the width and height, stations spaced by the count of items, the ring sized by the
  free height.
- For the card: try two places and keep the one that gives the bigger map: at the side (right of the title, between the
  words) or in the band between the top words and the bottom words, over the full width (a tall card). Fit the map's
  own size into each place, then scale every size of the map by one factor `k` (lines, stations, icons, gaps, fonts,
  dashes and the speed of the marks), held between 1 and about 2.4 so it never gets thin or fat:

```ts
const side = { x0: W * 0.45, x1: W - W * 0.035, y0: H * 0.1, y1: H * 0.74 };
const band = { x0: 22, x1: W - 22, y0: 84, y1: H - 86 };          // the words of the card take 84 px on top and 86 below
const fit = (b) => Math.min((b.y1 - b.y0) / MAP_H, (b.x1 - b.x0) / MAP_W);
const room = fit(band) > fit(side) ? band : side;
const k = clamp(fit(room), 1, 2.4);
```

## Clicks and the detail

- Hover on a station, the governor or the ring shows a chip with its name and numbers.
- A click opens the same detail as the 3D: the map goes faint behind a panel at the right, a button at the top left goes
  back, and a click outside the panel also goes back. The panel is made again on each new reading while it is open; when
  its item goes away, it closes.
- In the card: no chips, a click anywhere calls `onOpen`.
