# The board: the prototype the user tunes

Before the app is touched, the scene lives on a board: a page where the user sees it running, switches the
data and the look with a few tweaks, and asks for changes. Most of the work happens here, in rounds. The app gets the
scene only when the user says it is right.

## What is in the work folder

```
board/
  src/scene.js       the scene module (scene3d.md or scene2d.md), plain JS, the same code that goes to the app later
  src/mock.js        the scenarios: SceneState values with names, and a clock that moves them a little (a pile grows)
  src/entry.js       mounts the scene on the page, reads the tweaks, feeds the scenario
  src/models.js      the clean meshes inlined as base64, made from models/*.glb
  dist/board.js      the bundle
  test.html          the same page as the board, to check locally
  scene.v<N>.js      a copy of src/scene.js before each round, for "undo"
```

Bundle with esbuild, three and the meshes inside, one file:

```
npx esbuild board/src/entry.js --bundle --format=esm --minify --outfile=board/dist/board.js
```

The bundle of the first scene was about 3 MB with the cleaned meshes inside (6 MB before cleaning).

## The board itself

The simplest board is `test.html`, served from the work folder and opened in the browser of the user. When the assistant
can publish a private page (a Claude artifact, for example), the board can be that page, after reading its guide. Put on it:

- the scene at the size of the page, and the small scene at the size of the card, next to each other;
- tweaks: **scenario** (the named states of the brief), **items** (1 up to the most the app can have), **night** (off,
  on), and any tweak a round needs to compare (a speed, a size);
- the defaults the user chooses on the board are kept from round to round. Write them in `decisions.md`.

Give the user the address after the first time and say "updated" for each later round.

## A round

1. Read `decisions.md`. Copy `src/scene.js` to `scene.v<N>.js`.
2. Make the change.
3. Check locally: serve the folder (`npx http-server board -p 8123 -s`, in the background), then with Playwright take
   screenshots of `test.html` in the scenarios the change touches, day and night, page and card, and read the console
   (no errors). Look at the screenshots yourself before showing them.
4. Update the board, and tell the user in a few lines what changed, with the screenshots.

When the user asks to see the options first, make a compare page: the same moment of the scene drawn once for each
option, side by side or in a grid, with a label each. Change nothing on the board until they pick. In the first
component the belts were discussed like this (two letters that fall on top of each other, a lane stopped for a long time)
before any change.

When the user says "undo", copy back the version of before the round, exactly.

Rules that came from rounds that went wrong:

- The board opens on the last version with no param in its address. A version that shows only with a param is one the
  user will not see. Keep the old way behind the param, not the new one.
- When a new effect brings a fault (grain, a halo, a flat look), take the same close crop with the effect and without
  it before tuning it. Check the crop again after each fix: two faults that look the same can have two causes.
- When the camera hides a detail the target shows, tell the user and give the options (higher camera, a longer part,
  leave it). Do not leave it hidden in silence.
- When the user wants to compare before picking, put the two ways behind a param of the board and make one picture
  with both, each in two scenarios, with a label that says what differs in numbers. Say which you would pick and why.
  After the pick, the picked way is the one with no param.
- Judge edges at the pixel ratio the user sees. A close crop shot at 4x of a canvas that draws at 2x is stretched by
  the browser, and slanted edges show steps that are not on the screen. Shoot at the real ratio and zoom the picture
  with no smoothing.
- Before calling a round done, run a scenario with the shape of the real data: as many groups and items as the
  biggest real case, and names as long as the real ones. A small tidy scenario hides names that do not fit and items
  that can not be told apart.
- After each thing the user corrects, write in `decisions.md` what was wrong, why, and the rule that would have avoided
  it. Read those rules before the next round.

## What rounds usually ask

From the first component, so they can be done right the first time:

- the speed and the count of things follow the data (`scene3d.md`, "Data into motion");
- things the same size as their twins elsewhere (letters in a pile and on a belt);
- piles and stacks that stop under the next thing (a cable tray);
- a click area that is only the thing, not the air above it;
- chips in front of the right things (the hover chip above the fixed ones, the lens above all);
- a lamp or sign centered on the part of the mesh it belongs to, measured, not by eye;
- night with the glows inside their glass;
- the detail panel with bars that show the parts of a whole, in two columns past 4 rows.
