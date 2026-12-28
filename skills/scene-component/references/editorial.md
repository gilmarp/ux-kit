# Words, chips and panels

Step 8. The drawing tells the state at a glance, and its words tell the exact numbers. Both must agree with the screens
of the app.

## Words

- Use the names of the app for every thing: the same name of the provider, of a server, of a state ("Batch held",
  "Near the hold"). Read them from the app's screens and code, never write new ones.
- Numbers in the app's formats: the same thousands mark, the same units and short forms ("3/s", "71,325 of 75,000").
  Keep the spaces the app shows ("25,515 in", not "25,515in").
- Plain words, short. A chip has a name and one or two numbers; a sentence goes in the detail.
- The language of the app, even when the user talks to you in another.

## Chips

- **Fixed chips** for the few main things (the provider, the governor): dark, always on, the name and the main number,
  tied by a thin line to the top of the thing.
- **Hover chip** for one item: light, only on hover, its name, its state in words and its numbers.
- A state is a word and a color, never a color alone.
- In the small scene of a card: no chips at all. The card's own words say the state.

## The detail

What a click opens, built by the state adapter (`app.md`), so the 3D and the 2D show the same:

- a title and a line under it with the state in words;
- a small chart of the last hours, with a chip for each hour on hover;
- a few rows of numbers;
- for a thing that shares something among items (the governor sharing a rate), one bar for each item: the bar is its part
  of the whole (0 to 100%), the percent and the pace next to the name, what waits under the bar; the most first; past 4
  items, two columns; the items of another group in one grey row ("The other 3").

## Colors

- The status colors of the app (fine, warning, serious, failed) are for state only, never for an item.
- A color for each item (the hue of a bay) is fine as a small dot or a stripe next to its name. Before filling bars or
  areas with item colors, check them for color blind people: in the first component the item hues failed the
  check for color blind people, so the bars stayed in one color and the item hue stayed only as a dot.
- Text never takes the item color; it stays in the app's text colors.

## Empty, failed, quiet

- Loading: a skeleton with the size of the drawing (`LiveScene` shows it while the file loads), and the scene shown once, when all its
  data is there. A scene that builds piece by piece as each request answers reads as a fault, and an entrance
  animation over it does not fix that.
- No data yet: the drawing still shows its place (the provider, the empty bays) and a line of text says why.
- The 3D did not start (no WebGL): on the page, the app's empty state with a line that says where the same numbers are
  (a table, a list); in a card, nothing, the card's words are enough.
- The canvas has `role="img"` and an `aria-label` that says the state in one sentence, made again at each update (the `label`
  of `LiveScene`).
- Reduced motion keeps the state and stops the movement (`scene3d.md`).
