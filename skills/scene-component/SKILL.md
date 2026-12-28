---
name: scene-component
description: >
  Make a live drawing of a feature of an app, as a component that goes inside that app and moves with its real data: a 3D
  scene in three.js (a toy or clay world where each thing stands for a piece of data, with objects made in code or from
  pictures turned into meshes at fal.ai) or a 2D map in SVG. Goes from the data to the metaphor, the look, the objects, a
  prototype board the user tunes in rounds, the words and panels, the performance check, and the component in the app with
  LiveScene of the @gilmarp/ux-kit package, also small for a card. Use it whenever the user wants a feature of their app
  shown as a picture that lives, even if they do not say 3D: a monitor of jobs, of virtual machines, of a database, of
  queues, quotas or rates, "a 3D component for the monitor of X", "I want to see the queue in a visual way", "an animated
  card in the overview". Also reads a project and suggests which of its features would make good live drawings, ranked,
  with no spending: "scan the app for scene ideas". Not for a plain chart or dashboard, and not for a diagram of nodes and
  lines, which is FlowDiagram of the kit.
---

# Scene component

A scene component is a drawing that lives inside an app and tells the state of one feature at a glance. Each thing in it
stands for a piece of data: a server is a loading bay, a queue is a pile of letters, a rate is the speed of a belt, a
limit is a line on a shelf. It is not a chart: the user should read it the way they read a street, and open the exact
numbers with a click.

It can be 3D (three.js, a small world on a block, in a toy or clay look) or 2D (an SVG map, like a metro map). Both read
the same state, so an app can offer both and let the person pick.

`SK` below is this skill's folder (the one holding this file). Its scripts are in `SK/scripts`: `pictures.mjs` (pictures
of the objects), `mesh.mjs` (a mesh from a picture), `rig.mjs` (a skeleton for a person), `slim.mjs` (cleans and shrinks a
mesh) and `measure.mjs` (the size of a mesh). The ones that spend money send nothing without `--go`.

## Rules

- Talk to the user in their language. The words inside the drawing are in the language of the app.
- Each thing in the drawing must mean a piece of data, and it must move only when that data moves. A pretty thing that
  means nothing is noise, and a thing that moves on its own tells a lie about the system.
- Every word and number in the drawing uses the names and formats the app already shows on its screens. The drawing
  never makes up a second name for a thing the app has named.
- Spending is shown before it happens. Before the first picture or mesh, show a budget in US dollars, one line for each
  thing, and wait for the user's word. Prices are in `references/objects.md`; `scripts/pictures.mjs` prints the price of
  a run without sending anything.
- `FAL_KEY` comes from the environment. Never print it and never write it to a file. When fal answers 403 with
  "Exhausted balance", stop and tell the user to add credit at fal.ai: do not retry.
- A picture that shows an idea is always a new picture from words. Never send a render of the scene to an image model
  to be touched up: it tells the user nothing new and it spends money. An edit with a reference is only for the things of
  one scene (a part taken off, a pose), as `references/objects.md` says.
- No client names, hosts, emails or personal data in prompts sent to an image model or in the pictures. Use the kind of
  thing ("a server", "a database"), never its real name.
- If a thing can be made the same in code, make it in code. Only a thing that code does not make as well comes from a
  picture and a mesh. This keeps the files small and the scene easy to change.
- When the user says "let's discuss first" , show the options side by side and change
  nothing until they pick. When they say "undo", put back exactly what was there: keep a copy of the scene
  before each round.
- Keep a decisions file for the component (`decisions.md` in the work folder, started from `SK/assets/decisions.md`):
  what the user approved, what they rejected (never offer it again), the defaults they set on the board, what was spent
  and the performance numbers. Read it at the start of every round.
- Never use `sleep` to wait. Long jobs go in the background and notify when done.
- The app is changed only in the step "Into the app". Commit, push and deploy only when the user asks.

## Where things live

- **The work folder**, outside the app repository: `~/.local/share/scene-component/<name>/`. It holds `decisions.md`,
  `things.json` (the prompts), `ref/` (pictures, meshes as they came, request notes), `models/` (clean meshes),
  `board/` (the prototype: scene source, bundle, test pages) and `shots/` (screenshots of each round).
- **The board**: a page with the scene and its tweaks, where the user looks and decides
  (`references/board.md`).
- **The app** gets only the finished parts: the state adapter with its tests, the scene module, the
  `LiveScene` that shows it, the clean meshes in a public folder, and the switch between drawings when there is more than one
  (`references/app.md`).

## Suggesting components

When the user asks what in their app would make a good drawing, or asks for a component and names no feature, read
`references/scout.md` and do that first. It reads the project, scores each feature by how well it fits a live drawing,
and ends with a ranked list (with a 3D and a 2D idea, effort, cost and risk for each) for the user to pick from. It
changes nothing and spends nothing. The pick starts the flow below at step 1, with the brief mostly filled.

## Flow

Each step ends in front of the user. Steps 1 to 5 end with their approval before anything is built or spent. For a 2D
idea, steps 5 and 6 are skipped (the map is drawn in code) and step 9 is a short check of the frame time.

### 0. Tools

Check once: `node -v`; Playwright with Chrome (`node -e "import('<SK>/scripts/pw.mjs')"`, with the real path of `SK`);
`esbuild` (`npx esbuild --version`); `FAL_KEY` set (test with `[ -n "$FAL_KEY" ]`, never echo it); the mesh tools of
slim.mjs, in `~/.local/share/scene-component/gltf` (when they are missing, its first run says the line to install them).
Read the app: its framework, its UI kit, how it does dark mode, where it keeps static files, and whether `three` is
already a dependency. Say what is missing.

### 1. Brief

Ask in one message, skipping what the user already said, and read the code before asking what the code can answer:

- the feature, and what a person should understand in one look (is it healthy, what is stuck, who uses the most);
- the data: where it comes from in the app (types, service, API), how often it changes, how many items there can be
  (1 server or 40), and the states that matter (fine, near the limit, held, failed, idle);
- where it shows: a full page, a card of an overview page, or both, and the sizes of that card;
- what a click should open (the last hours of one item, its numbers);
- who can see it (the access rules of the app for this data).

Write the **scenarios**: a few named states of the data, made up but real in shape ("All fine", "Near the limit", "Held",
"One server down", "Empty"). The board and the checks use them.

### 2. The data map (approval)

Write the state the drawings will read, as a type, and a table: each field, what it is in the drawing, and how it moves.
Start from the data, not from the picture. Read `references/direction.md`, section "The data map".

### 3. The idea (approval)

Offer three to six ideas, at least one of them 2D. For each: one sentence, what each main piece of data becomes, and one
picture from words (budget first). Let the user mix ideas: the one used in the end is often their own mix. Read
`references/direction.md`, section "Ideas".

### 4. The look (approval)

The style is smooth clay, the default of this skill (`references/direction.md`, "The default style"): use it without
asking, unless the user names another one. Pick the palette with the user, then make the picture of the whole scene (two
to four takes). The picked
one is the target of the 3D: the scene should end close to it. For a 2D idea, a drawn mock of the map in the app's own
colors takes its place. Decide day and night (night follows the dark mode of the app) and that there is no sky and no card
under the drawing, so the page shows around it. Read `references/direction.md`, section "The look".

### 5. The objects and the budget (approval)

List every object of the target picture. For each: code or mesh, and why; its view for the picture (side or three
quarter); if it moves in parts or needs a skeleton. Show the budget, one line each, and the sum. Read
`references/objects.md`.

### 6. Build the objects

Pictures of each thing alone (`scripts/pictures.mjs`), a mesh from each picture (`SK/scripts/mesh.mjs`, trellis first), a
skeleton when a person moves (`SK/scripts/rig.mjs`, or bones by code for a machine), then `SK/scripts/slim.mjs` on every
mesh before the scene loads it. The objects made in code are built next to them, looking at the same picture. Read
`references/objects.md`.

### 7. The board, in rounds

Build the scene as a module that takes a canvas and the state, bundle it, and put it on the board with its tweaks
(scenario, how many items, night, page or card). Then work in rounds: the user looks, asks, you change, check with
screenshots and update the board. Read `references/board.md`, and `references/scene3d.md` or `references/scene2d.md` for
how the scene itself is built.

### 8. Words and panels

Chips, the hover, the detail that a click opens, the lens for a small thing that matters, the text of the empty state and
of a failed start. Check that the colors that fill shapes can be told apart by color blind people. Read `references/editorial.md`.

### 9. Performance

Measure triangles, draw calls and the time of one frame, also with the CPU four times slower. Fix what costs and shows
nothing. Read `references/scene3d.md`, section "Performance". Show the user the numbers before and after.

### 10. Into the app (approval)

Say the files that will be added or changed in the app, then build: the state adapter with tests, the scene module, the
`LiveScene`, the small version for a card, the switch between drawings, the access rules. Check with the type checker, the
linter, the tests and screenshots of the page and the card at several sizes, day and night. Read `references/app.md`.

### 11. Close

Say what was spent, by line; what is in the app; what was left for later. Update `decisions.md`. If the app has help
videos or guided tours that show the changed screen, say which ones and ask if they should be made again.

## A worked example

The repository of the kit (https://github.com/gilmarp/ux-kit) has two scenes that draw the same state, the email of 8 apps
that goes to one mail provider with a daily limit, and a governor that gives each app its pace:

- `src/app/live/sorting-scene.ts`: a mail sorting hall in clay. Each app is a loading bay with a pile of letters and a belt,
  and two lanes go to the building of the provider.
- `src/app/live/water-scene.ts`: the same email as water in tanks and pipes, almost all of it made in code.
- `src/app/live/mail.ts`: the state adapter, with made up data. `src/app/live/LiveScenes.tsx`: the page and the cards.
- `public/models/`: the clean meshes of the hall. They are not in the npm package.

Both have light and dark mode. "The first component" in the references is this one, and "the rail of docks" is the second.
