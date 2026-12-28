# Direction: the data map, the idea and the look

Steps 2, 3 and 4 of the flow. Each ends with the user's approval. Nothing is built before the data map is approved, and
nothing is spent before the budget is approved.

## The data map

The drawing is a way to read data, so the data comes first. Read the code of the feature (its types, the service that
builds the view, the API route) and write one plain state that every drawing will read, 3D or 2D:

Each piece of data shows at one level only. What the detail of a click shows (the machines of a group, their disks)
does not also stand in the wide view: the wide view gets cleaner and nothing is lost.

```ts
// what the drawings read: built from the app's data by one pure function (the state adapter, see app.md)
interface SceneState {
  items: { key: string; name: string; rate: number; waiting: number; state: "fine" | "slow" | "held" | "off" }[];
  limit: { used: number; of: number };      // what the whole system can take
  held: boolean;                             // a rule of the system stopped part of the work
  refused: { last24h: number; now: boolean }; // what failed, with "now" when it is happening
}
```

The fields are the feature's own, this is only the shape. Keep it small: what a person must see, not all the app knows.

Then the table, one line for each field:

| data | in the drawing | how it moves |
|---|---|---|
| each server | a loading bay with a door | the door is down when the server is off |
| the rate of a server | the speed of its feeder belt and how many letters ride it | faster and fuller with a bigger rate |
| the waiting email | a pile of letters in the bay | grows and shrinks with the count |
| the quota | a shelf with a line | fills up to the line |
| held | the barrier of the batch lane closes | |
| refused now | a lamp blinks coral | blinks only while it happens |

Rules for the map:

- Every moving thing has a line in the table. If you cannot write its line, the thing goes.
- Proportions are honest: twice the rate looks faster, but a slow item still moves (a floor), or the user reads it as
  stopped. In the example the fastest feeder ran at the top speed and the others by the square root of their part of
  it, never under 40% of it.
- Counts are drawn as counts only while they are small; past that, the pile has a top and the number is in the chip.
- A thing that has a state also has a word for it in the chip, never color alone.
- With many items (more than about 6) plan the layout now: two rows, two sides of a belt, or fewer and bigger lines on a
  2D map. Ask the most items the app can have.

## Ideas

Offer three to six ideas. At least one is 2D. For each idea write:

- one sentence of what it is ("a mail sorting hall: each server is a loading bay, the provider is the building at the
  end of the belts");
- the three or four main lines of the data map in that idea;
- why it fits this data and what it does badly (a metaphor of water reads load well and reads one item badly);
- one picture from words, the whole scene in a plain style, so the ideas can be compared side by side.

The pictures are new pictures from text, from `scripts/pictures.mjs` (one line per idea in a things file, see
`objects.md`), or from another image tool the user has. Budget first: an idea picture of
Flux 3 at fal costs US$ 0.048 (December 2026), so six ideas cost about US$ 0.30.

What the first component taught:

- The metaphor must match the domain, not only the shape of the data. Water read the load of the system very well and the
  user loved it, but "water does not match email". Letters inside pipes and glass tanks of letters were rejected as a
  mix that looked wrong. The fix was to bring email in by marks, shapes and status around the water, not by what flows.
- The user often brings their own idea after seeing the pictures, or mixes two. Ask which parts they liked in each.
- One idea in 2D is not a fallback: the metro map in 2D ended as the default, because it reads at once in a small card
  and costs nothing to draw.
- Ten pictures of ten ideas is fine when the user is still looking; three is enough when they know what they want.

Write the chosen idea and the rejected ones in `decisions.md`, with the reason in the user's words.

## The look

For a 3D idea:

1. The style is smooth clay (see "The default style" below). Do not ask for it: use it unless the user names another
   one (toy plastic, paper, low poly, their own). Ask the palette: the app's own colors (read its theme), or a palette made for the scene. The colors that carry state
   (fine, warning, failed, held) are the app's status colors and are used for nothing else.
2. Make the picture of the whole scene, two to four takes, from words, with the chosen idea, style and palette, seen from
   the camera the page will use (three quarter, from above, the whole block inside the picture). Name every thing of the
   data map in the prompt so it shows.
3. The user picks one. It is the target: the objects and the scene should end close to it. "The same as the picture"
   means each object looks like its part of the picture, not boxes that stand for it.
4. Night: decide it now. Night follows the dark mode of the app. At night the lamps and windows that are light in the
   picture glow (see "Glow at night" in `objects.md`), and the rest goes dark blue.
5. No sky and no card under the scene: the page shows around the block and the block's shadow falls on the page. A
   drawing inside a frame of its own looks pasted on the page.

For a 2D idea:

- Use the app's own fonts and colors. Draw a mock of the map in SVG at the size of the page and of the card, in the
  app's light and dark themes, and show both.
- Keep the marks few and big: a line for each item, a station for each place, a moving mark for the flow (a small
  envelope), a ring or a gauge for the limit.

Save the picked target in `ref/target.png` and its prompt in `things.json`.

## The default style: smooth clay

Every 3D scene uses this style unless the user asks for another. It is the look of the first component (the mail
sorting hall) and of the rail of docks made after it: soft chunky shapes, smooth matte surfaces, calm colors, like a
polished toy model of a real place.

Put these words in the prompt of the target picture, after the things of the data map:

```
a clean 3D render in a smooth matte clay style: soft rounded chunky shapes with perfectly smooth surfaces, like a
polished toy model, simple forms, no fingerprints, no tool marks, no rough texture, calm colors, real proportions of
real things, warm soft light from the upper left with soft shadows
```

- Do not write "modelling clay", "plasticine" or "handmade": the model then draws finger marks and lumps, which is
  another style.
- Do not write "glossy", "glass" or "plastic": the meshes come out best for matte soft shapes, and a flat shiny face
  shows every dent of a mesh.
- The colors are few: a white or cream, two or three calm tones of the app (navy, blue-grey), and the status colors of
  the app only where they tell a state.
- To move a picture the user liked into this style, ask it again as an edit of that picture with the same words.
- In the scene this style is matte materials and a warm strong sun: the numbers are in `scene3d.md`, "Renderer, light
  and the page around".
