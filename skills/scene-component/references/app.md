# Into the app

Step 10. Before writing, tell the user the files that will be added and changed, and wait for their word. Follow the
app's own patterns (its folders, how it does access), not the ones of this file, where they differ.

## The parts

| part | what it is | where |
|---|---|---|
| state adapter | pure functions: the app's data in, `SceneState` out; also `detail(pick)` and `label(state)` | next to the feature, with a test file |
| scene module | `scene3d.md` or `scene2d.md`, in TypeScript, browser only | next to the feature's components |
| `LiveScene` | the component of the kit that puts the module on the page | already in `@gilmarp/ux-kit` |
| meshes | the clean `.glb` files from `models/` | the app's public folder, e.g. `public/models/<feature>/` |
| switch | when there is more than one drawing: which one this browser shows | the page header, and the card follows it |

## The state adapter

One adapter feeds every drawing. It reads the app's view types and returns the plain state of the data map, the detail
of a click and the sentence for the screen reader. It has no three.js and no DOM, so it is tested like any function: each
scenario of the brief is a test, plus the edges (no items, one item, the most items, a state that is held, data with no
history).

## LiveScene

The kit has the part that is the same in every scene, so do not write a wrapper by hand:

```tsx
import { LiveScene } from '@gilmarp/ux-kit'

const load = () => import('./feature-scene').then((m) => m.mountScene)

const models = async (name: string) => {
  const r = await fetch(`/models/feature/${name}.glb`)
  if (!r.ok) throw new Error(`the mesh ${name} did not load: ${r.status}`)
  return r.arrayBuffer()
}

export function FeatureScene({ data }: { data: FeatureData }) {
  const state = useMemo(() => sceneState(data), [data])
  return (
    <LiveScene
      height={560}
      load={load}
      state={state}
      label={sceneLabel(state)}
      options={{ models, detail: (pick: Pick) => sceneDetail(pick, data) }}
    />
  )
}
```

What it does:

- Loads the scene file only when its place comes near the screen, so three.js does not weigh on the first load.
- Makes a new canvas and a new labels element on each mount, because the WebGL context of a stopped scene is lost.
- Calls `update` with each new `state`. Keep the same object while the data is the same (`useMemo`), because a new object
  is a new reading.
- Calls `night` when the dark mode of the kit changes. A 2D scene uses the same handle.
- Calls `stop` on unmount.
- Shows a skeleton while the file loads, and a message when the scene does not start. Pass `fallback` to say where the
  same numbers are.
- The functions of `options` always call the last one the app passed, so the detail of a click reads the newest data.
  The other values of `options` are read once.

What the scene gets from it, together with your `options`: `labels`, `mini`, `night`, `still` (the user asked for less
motion), `clear`, `onOpen` and `onFocus`. The types are `SceneMount<State, Options>`, `SceneBase` and
`SceneHandle<State>`.

- The meshes are static files fetched by name, not imported into the bundle: the page stays light and the browser caches
  them. The loader in the scene module needs `setMeshoptDecoder` (the meshes are compressed by `slim.mjs`).
- `three` comes with the kit. When the app imports it in its own code, add it to the dependencies of the app too, with a
  version that fits the one of the kit. Two copies of three on one page make the page heavy, and three warns about it.
- A failure after the scene started, for example a mesh that does not load, is for the scene to handle: catch it and
  show a line of text in `labels`.
- In an app without the kit, or without React, call `mountScene` direct and do the same work: a new canvas on each
  mount, `update`, `night`, `stop`.

## The card of an overview page

```tsx
<Card title="Email" subtitle="5 apps sending now">
  <LiveScene mini height={240} load={load} state={state} label={sceneLabel(state)} options={{ models, detail: () => null }} onOpen={openPage} />
</Card>
```

- The card shows the small scene (`mini`), its own title and state on top and its main number at the bottom; a click
  on the scene opens the feature's page.
- When the card writes its words over the scene, pass the free band from the card's layout in `options` (pixels from the
  top, the bottom and the sides) so the scene can grow into a tall card (`scene3d.md`, "The small scene of a card").
- With `mini`, a scene that does not start shows nothing. The card's words still tell the state.
- The canvas is not a button. Give the keyboard another way to the page, for example a link in the card.

## More than one drawing

When the app keeps 3D and 2D (or two metaphors), add a `Segmented` in the page header with one name for each
drawing, and give each `LiveScene` its own `key`. Keep the choice per browser (`localStorage`, a key named after the app
and the feature) and make the card follow the same choice. Decide the default with the user; with no choice saved, the
default shows.

## Access

The drawing shows the data of the feature, so it follows the app's access rules for that data: who can see the page and
the card, and who can open what a click shows. If the app has finer rights (see and change), the drawing needs only
"see". Ask the user when the rules are not clear.

## Checks

- The type checker, the linter and the tests (the adapter's tests run with the others).
- Playwright on the running app, as a user that can see the feature: the page and the card, day and night, every
  scenario the data can be put in, the card at the heights it takes, a hover, a click and its detail, a click outside to
  close. Screenshots of each, and no error in the console.
- A click on a thing of the drawing that changes the page, while a periodic update of the data is running: it must
  answer at once. When the update runs inside a React transition, the navigation of the click waits behind it and the
  app looks stuck. Keep the periodic update out of the transition.
- The performance numbers of `scene3d.md` on the app page.
- If the app has help videos or guided tours that show the changed screens (look for a list of them in its docs), say
  which ones and ask if they should be made again.

Commit, push and deploy only when the user asks.
