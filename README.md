# Brisa UX Kit

English | [Português](https://github.com/gilmarp/ux-kit/blob/main/docs/README.pt-BR.md)

A UI kit in React + TypeScript, with an example app called **Rota** (a travel operations dashboard).
The look is light panels with glass, blue, peach and flip counters.

All the data is made up. There is no real API, flight or booking.

![Flights screen of the example app, in the Oceano theme](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/flights-light.png)

![Revenue screen in dark mode](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/revenue-dark.png)

![Charts section of the kit page](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-charts.png)

## Some components

Live scenes that move with the data, with `LiveScene`. The first is a mail sorting hall with belts and cars, the second is water in tanks:

![Mail sorting hall in 3D, with belts, letters and cars](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-hall-light.jpg)

![Water in tanks and pipes in 3D, in dark mode](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-water-dark.jpg)

The live flow between systems, in 2D with `FlowDiagram` and in 3D with `FlowDiagram3D`:

![FlowDiagram with five sources, a queue and an email service](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-flow.png)

![The same diagram in FlowDiagram3D](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-flow-3d.png)

Forms:

![Checkbox, radio, switch, slider, file drop, form and combobox](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-forms.png)

Data:

![Stat cards, list, timeline and calendar](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-data.png)

Run the example app and open `#/kit` to see all of them.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # checks the types and builds dist/
```

## Screens of the example app

| Route         | Screen   | What it shows                                                        |
| ------------- | -------- | -------------------------------------------------------------------- |
| `#/flights`   | Flights  | Animated globe with routes, load factor, departures, seat map        |
| `#/bookings`  | Bookings | Trend chart, bookings table, boarding pass                           |
| `#/hotels`    | Hotels   | Hotel cards, occupancy heat map, reviews                             |
| `#/revenue`   | Revenue  | Revenue by month with forecast, extras gauge, bars by route          |
| `#/team`      | Team     | Table with search, filter, sort and selection, details drawer, invite in a modal |
| `#/tasks`     | Tasks    | Drag board, shift steps, calendar, new task form                     |
| `#/settings`  | Settings | Side menu with profile, notifications, security, appearance (color theme and dark mode), plan and usage, and help |
| `#/login`     | Sign in  | Example login screen, with no server                                 |
| `#/kit`       | UX Kit   | Tokens and all the components, with the name of each one             |

Settings and Sign in open from the avatar menu, at the top corner. The app opens in English, and the same menu changes it to Portuguese.

## Structure

```
src/
  kit/                the kit, with nothing from the app
    tokens.css        colors, radius, shadows, spacing (--bz-* variables)
    kit.css           styles of the components (.bz-* classes)
    components.tsx    Button, IconButton, Badge, Delta, Card, NavTabs, Segmented,
                      FlipCounter, SearchBar, Field, Avatar, ProgressBar,
                      SegmentBar, Ring, Stars, Legend
    forms.tsx         FormField, Input, Textarea, Select, Checkbox, RadioGroup, Switch,
                      Slider, NumberField, Chip, FileDrop, Calendar, DatePicker
    pickers.tsx       Combobox, MultiCombobox, DateRangePicker, TimePicker
    overlays.tsx      Modal, Drawer, Menu, Popover, Tooltip, ToastProvider and useToast,
                      ConfirmProvider and useConfirm, CommandPalette, useHotkey
    shell.tsx         AppShell, the app frame with side menu and top bar
    navigation.tsx    Sidebar, Breadcrumbs, PageHeader, LineTabs, Pagination, Accordion, Steps,
                      StickyBar, StickyBarExtra, useScrolledPast and ScrollHint
    display.tsx       Table, StatCard, List, Timeline, Alert, Spinner, Skeleton,
                      EmptyState, AvatarGroup, Divider, Kbd
    form.ts           useForm and the rules required, minLength, email and rules
    help.tsx          HelpDrawer, HelpTerms, HelpTopics and HelpExample
    charts.tsx        AreaChart, BarChart, StackedBarChart, SkylineChart, Donut, Sparkline, Gauge, HeatGrid,
                      RouteBars, SeatMap, Barcode
    Globe.tsx         dotted globe in canvas, with routes and planes
    TimeZoneMap.tsx   flat dotted world map to pick the time zone
    FlowDiagram.tsx   live flow diagram: nodes in columns, joined by lines with moving dots
    flowLayout.ts     math of the diagram: the place of each node and the path of each link
    flowDraw.ts       drawing of the diagram in canvas, with Konva; loads only when the diagram shows
    FlowDiagram3D.tsx the same diagram in 3D, with a details panel
    flowDraw3d.ts     drawing in 3D, with three.js; loads only when the 3D diagram shows
    LiveScene.tsx     puts on the page a live scene made by you, in 3D or 2D
    TimeZonePicker.tsx full time zone picker: map, shortcuts, search and named places
    timezones.ts      math of the time zone map: offsets, bands, aliases of the IANA names
    tzdata.ts         data of the time zone map, built by scripts/build-timezones.mjs
    floating.tsx      base of the popups (position, click outside, Esc)
    theme.tsx         color themes and light or dark mode
    i18n.ts           texts that the kit writes by itself, in English and Portuguese
    forms.css, overlays.css, display.css   styles of the groups above
    index.ts          entry point, imports the font and the styles
  app/                the example app Rota
    App.tsx           top bar, hero, search and screen switch
    Flights.tsx, Bookings.tsx, Hotels.tsx, Revenue.tsx, KitPage.tsx
    Team.tsx, Tasks.tsx, Settings.tsx, Login.tsx
    live/             the two example live scenes, the sorting hall and the water, with made up data
    Logo.tsx          the logo of the example app
    lang.ts           language of the example app, English or Portuguese
    data.ts           example data of the dashboards
    people.ts         example data of team, tasks and settings
    scenes.tsx        drawings of the hotels
    app.css           layout of the screens
```

## Language

The texts that the kit writes by itself (close button, calendar months, "Nothing found") come in English and Portuguese. Dates and numbers follow the same language. The default is English.

```tsx
import { setLocale } from './kit'

setLocale('pt-BR')
setLocale('es', { close: 'Cerrar', search: 'Buscar', noResults: 'Sin resultados' })
```

For a language that is not built in, pass the texts in the second argument. What is missing stays in English. The full list is in `src/kit/i18n.ts`. The choice is not saved, so call `setLocale` when the app opens.

Up to version 0.6.2 the default was Portuguese. An app in Portuguese that updates the kit needs to call `setLocale('pt-BR')`.

## Themes and dark mode

```tsx
import { setTheme, setMode, ThemePicker, ModeSwitch } from './kit'

setTheme('vinho')    // oceano (the default), brisa, ardosia, petroleo, vinho, grafite
setMode('auto')      // light (the default), dark, auto
```

There are six color themes and a light, dark or auto mode, and they apply to all the components. Oceano is blue, Brisa is sage green on a neutral background with terracotta, Ardósia is blue gray, Petróleo is petrol blue, Vinho is burgundy and Grafite is gray. The theme and the mode are saved in the browser and apply to the whole page (`data-bz-theme` and `data-bz-mode` on the `<html>`). In auto, the mode follows the system. `useTheme()` and `useMode()` return the value and the function to change it. `ThemePicker` and `ModeSwitch` are the ready controls for a settings screen.

A part of the page can have another theme with the attribute `data-bz-theme="vinho"` on the element. The palettes are in `src/kit/tokens.css`.

## Confirm and command palette

```tsx
import { ConfirmProvider, useConfirm, CommandPalette, useHotkey } from './kit'

// around the app: <ConfirmProvider>...</ConfirmProvider>
const confirm = useConfirm()
if (await confirm({ title: 'Delete the booking?', confirmLabel: 'Delete', danger: true })) remove()

const [open, setOpen] = useState(false)
useHotkey('mod+k', () => setOpen(true))
<CommandPalette open={open} onClose={() => setOpen(false)} commands={[{ id: 'flights', label: 'Flights', group: 'Screens', onSelect: goToFlights }]} />
```

The charts `AreaChart`, `BarChart` and `SkylineChart` show a tip with the value on mouse over. In `AreaChart` only the series that have a `name` go in the tip.

## Form with validation

```tsx
import { useForm, required, minLength, email, rules, Input, Select, Button } from './kit'

const form = useForm({
  initial: { name: '', email: '', area: null as string | null },
  rules: { name: rules(required(), minLength(3)), email: rules(required(), email()), area: required('Pick the area') },
  onSubmit: async (values) => save(values),
})

<form onSubmit={form.submit} noValidate>
  <Input label="Name" {...form.field('name')} />
  <Input label="Email" {...form.field('email')} />
  <Select label="Area" options={areas} {...form.bind('area')} />
  <Button type="submit" loading={form.submitting}>Save</Button>
</form>
```

`field` is for `Input` and `Textarea`; `bind` is for the components with `value` and `onChange` (`Select`, `Combobox`, `DatePicker`). The error of a field shows only after the person leaves it or tries to submit. A rule is a function that gets the value and returns the error message, so you can write your own.

In `Table`, the prop `expand={(row) => ...}` puts an arrow in each row that opens the details under it.

## Card that opens and closes

```tsx
<Card collapsible title="Accounts" subtitle="Accounts of this closing" summary={<><b>1,248</b> accounts</>} action={<Button size="sm">Export</Button>}>
  <AccountsTable />
</Card>
```

With `collapsible`, the whole header becomes the button to open and close. Closed, the card shows the title and the `summary`; open, it shows the `subtitle` and the content. The content is mounted only the first time it opens and then stays mounted, so filters inside are not lost when it closes. Use `defaultOpen` to start open, or `open` with `onOpenChange` to control it from outside. The `action` stays on the right, outside the button.

## Screen help

`HelpDrawer` is the round question mark button that opens a drawer at the side with the explanation of the screen. The sections open and close, and the first one comes open.

```tsx
import { HelpDrawer, HelpTerms, HelpTopics, HelpExample, Badge } from './kit'

<HelpDrawer
  title="How to read the flights screen"
  subtitle="What each part shows"
  sections={[
    { id: 'columns', title: 'Columns', content: <HelpTerms items={[{ term: 'Load factor', text: 'Seats sold over the total.' }]} /> },
    { id: 'states', title: 'States', content: <HelpExample badge={<Badge tone="coral">Delayed</Badge>}>More than 15 minutes after the plan.</HelpExample> },
    { id: 'tips', title: 'Tips', content: <HelpTopics items={['Click a row to see the details.']} /> },
  ]}
/>
```

The text of the button tip comes from the kit language (`helpScreen`) or from the prop `label`. What is passed as `children` shows before the sections.

## Globe with horizon view

```tsx
<Globe view="horizon" fade points={points} routes={routes} center={{ lat: 16, lon: -94 }} land={LAND_POINTS} />
```

With `view="horizon"` the planet is bigger than the area and only the top cap shows, with the curve of the horizon. It works on light and dark background, and the colors follow the theme. The point with `kind: 'hub'` is bigger and in amber; `label` and `labelSide` control the text of each point. The routes are dotted, with a light that runs from `from` to `to`. The points need to be north of the `center` to show (about 20 to 40 degrees, depending on the shape of the area). `land` gets the land points of the app in latitude, longitude pairs; without it the kit uses a simple outline. `fade` fades the sides and the base. In this view you can not drag, and `anchor` and the `status` of the routes do not apply.

## Time zone map

```tsx
<TimeZoneMap value={zone} onChange={setZone} markers={clients} onMarkerClick={(m) => setZone(m.zone)} />
```

A flat map of the world, dotted like the `Globe`, to pick the time zone. Each dot knows the IANA zone of the place (`America/Toronto`), and the band of a dot is the offset that this zone has now, calculated with `Intl`. So the bands follow daylight saving time: in July Toronto is in the −4 band, in December in the −5. At sea the nautical zones `Etc/GMT±N` apply. The half hour and 45 minute bands (India, Nepal, Chatham) also show and can be picked.

- Mouse over lights the whole band, on land and at sea, and the tip shows the city, the offset (`UTC−05:00`), the time in that band and its markers.
- `value` marks the band in amber and puts a pin on the city of the zone. It accepts aliases, like `Asia/Calcutta` or `UTC`.
- A click on a dot calls `onChange` with the IANA zone of that place.
- `markers` are pins with a label. Each one comes with `zone`, with `lat` and `lon`, or with both. With only `zone` the pin stays on the city of the zone. With only `lat` and `lon` the pin stays on the place and the kit finds the zone from the map grid. With both, the pin stays on the place and the given zone is used. Markers of the same zone that are close become one pin (`Acme +1`), and the hover on it lists all of them. `tone: 'warn'` makes the pin coral. The click calls `onMarkerClick(marker, allOfThePin)`, with the `zone` of each one already filled; without it, the click picks the zone of the pin.
- `now` fixes the moment of the offsets and of the time in the tip. Without it the current time is used, updated every minute.
- `renderTip(band, markers, zone)` replaces the content of the tip.
- Keyboard: the map takes focus, the left and right arrows move between bands and Enter picks. On the band of the `value`, Enter returns the `value` itself; on the others, it returns the zone of a marker of the band or of a big city in it.

`zoneCoords(zone)` returns a Promise with `{ lat, lon }` of the city of the zone, from the IANA `zone.tab`, or `undefined`. `zoneAt(lat, lon)` goes the other way and returns a Promise with the IANA zone of the place. The grid has 1 degree, so very close to a border the result can be the zone next to it; in this case pass the `zone` too.

The data (about 18 KB with gzip) is in a separate file of the package and loads only when the map shows or when `zoneCoords` is called. It comes from `scripts/build-timezones.mjs`; the start of the script explains what to download. The grid has 1 degree, from latitude 84 to −60, and the map joins cells depending on the width, so the dots do not touch.

Sources: the zone borders are from [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder), © OpenStreetMap contributors, under the [ODbL](https://opendatacommons.org/licenses/odbl/) license, which asks for this attribution. The land is from Natural Earth and the cities and aliases are from the IANA tzdata, both in the public domain.

## Time zone picker

```tsx
<TimeZonePicker
  value={zone}
  onChange={(zone, place) => setZone(zone)}
  places={[
    { id: 'cwb', label: 'Curitiba office', lat: -25.43, lon: -49.27 },
    { id: 'mao', label: 'Manaus office', lat: -3.1, lon: -60.02 },
    { id: 'acme', label: 'Acme', zone: 'America/Toronto', tone: 'warn' },
  ]}
/>
```

This is the full time zone picker: the `TimeZoneMap`, the OpenStreetMap credit line, the shortcuts "This computer" and "UTC" with the time of each one, and a search by city or zone name. The value is always the IANA zone.

`places` are the places that the person knows by name: offices, clients, servers. They show as pins on the map and in the search, and up to four become shortcut buttons. Who picks "Manaus office" does not need to know its time zone: `onChange` gets `America/Manaus`, and the picked place comes in the second argument. The places have the same shape as the `markers` of the map.

`noShortcuts` removes "This computer" and "UTC". The component has no window and does not save the choice: put it inside a `Modal` or right on the screen, and save the value where the app already saves the preferences.

## Flow diagram

```tsx
<FlowDiagram
  height={420}
  nodes={[
    { id: 'site', column: 0, title: 'Website', text: 'Bookings, production', value: '12/s', caption: '340 in the queue' },
    { id: 'app', column: 0, title: 'App', value: '8/s' },
    { id: 'control', column: 1, kind: 'hub', title: 'Control', text: '2 sources', active: true },
    { id: 'send', column: 2, kind: 'meter', title: 'Email service', caption: 'of 50,000 in 24 hours', meter: { value: 31200, max: 50000, markAt: 0.8 } },
  ]}
  links={[
    { from: 'site', to: 'control', rate: 12 },
    { from: 'app', to: 'control', rate: 8 },
    { from: 'control', to: 'send', rate: 20, weight: 11, label: 'Batch, 12/s' },
    { from: 'control', to: 'send', tone: 'coral', rate: 2, weight: 5, label: 'Urgent' },
  ]}
  onNodeClick={(node) => open(node.id)}
/>
```

It shows where something comes from and where it goes, now: orders, messages, emails, data between systems. The nodes stay in columns by the number in `column`, and the kit calculates the place of each one and the curves.

- Node types, in `kind`: `card` (the default, a box with title, text, value and caption), `hub` (a circle, for what controls or splits the flow), `meter` (a box with a usage ring and a mark at `markAt`), `queue` (a box with blocks that fill up) and `dot` (a dot with a label).
- States of a node: `tone` (`warn` in amber, `bad` in coral), `active` (highlights the border and makes the `hub` pulse), `idle` (fades it) and `badge` (a tag in the corner, on `card` and `queue`).
- On a link, `rate` becomes the number of moving dots, compared with the highest rate of the diagram. `held` makes the line dashed and with no dots. `tone` changes the color, `weight` the thickness and `label` puts a text in the middle.
- Two links between the same nodes become parallel lanes.
- When the data changes, new nodes appear, removed ones go away and the others slide to the new place. Always pass the whole current list.
- In a column with too many nodes for the height, the cards shrink, and the one under the mouse goes back to full size. With little width the boxes get narrower and, if it still does not fit, the whole drawing shrinks.
- A column with only `card` nodes, 6 or more, becomes a grid of two rows. When the height is small, the cards get shorter and not smaller: first the two lines join, then only the title and the value stay. The back row sits half a line lower, and its links pass in the gaps of the front row. With about 20 cards in a column it is still possible to read all of them. A column that mixes other node types does not become a grid, and its cards shrink down to half.
- With `onNodeClick` the nodes can be clicked, also from the keyboard. A node with `clickable: false` stays out: the cursor does not change and it is not a button. Screen reader users get the list of the nodes and of the links.
- The colors follow the theme and the dark mode, and with `prefers-reduced-motion` nothing moves.

The drawing is in canvas, with [Konva](https://konvajs.org). It comes with the install, but it is in a separate file that loads only when a `FlowDiagram` shows on the screen.

## Flow diagram in 3D

```tsx
<FlowDiagram3D
  nodes={nodes}
  links={links}
  height={460}
  renderDetail={(node) => <SourceDetails id={node.id} />}
/>
```

It is the same diagram as `FlowDiagram`, with the same `nodes` and `links`, seen from above and with depth: the nodes are blocks with shadow, the links are pipes with moving beads, the ring of the `meter` stands up and the full blocks of the `queue` rise. You can swap one for the other with no change in the data.

- The camera frames everything by itself, with a small margin, and does it again when the data or the width changes.
- The diagram opens from the front, stays like this for a moment and the camera goes down slowly to the tilt.
- `tilt` is how much the camera looks from above, in degrees. The default is 14 and zero is from the front. Dragging the mouse up and down changes the tilt.
- `sway` makes the camera go up and down slowly, so the depth shows. It is on by default; `sway={false}` keeps it still. It does not turn to the sides, so the text is always horizontal.
- `renderDetail` turns on the details panel. A click on a node takes the camera close to it, from the side, and opens a glass panel on the right with what the function returns. It closes on the X, with Esc, with a click outside or on the node again. Under 700px of width the panel goes to the bottom.
- `detailWidth` is the width of the panel, in px. The default is 296 and it does not go over 60% of the diagram width. The camera takes this width into account when it frames the clicked node.
- `onNodeClick` still works, with or without the panel.
- A node with `clickable: false` does not open the panel, and a click on it closes the one that is open.
- In the grid, the front row is lifted and the pipes of the back row pass under it.
- The label of a link becomes a small sign next to the pipe. A text with a comma, like `Urgent, 2/s reserved`, goes in two lines.

The drawing uses three.js and WebGL. three is loaded only when a `FlowDiagram3D` shows on the screen, so who uses only `FlowDiagram` does not carry this weight in the browser (it is about 150 kB more, with gzip). Without WebGL the list of the nodes and of the links is shown, the same one the screen reader gets. With "reduce motion" on in the system, nothing moves and the camera does not sway.

Use `FlowDiagram` for dashboards that are read at a glance and on small screens: the text is sharper and the cost is lower. `FlowDiagram3D` works better on a feature screen, with space.

## Live scene

A chart shows numbers. A live scene shows a feature as a small place that moves with its data: a queue is a pile of letters, a rate is the speed of a belt, a limit is a line on a tank. `LiveScene` puts a scene like this on the page:

```tsx
const load = () => import('./queue-scene').then((m) => m.mountScene)

<LiveScene
  height={560}
  load={load}
  state={state}
  label="5 apps sending, 28,560 of 75,000 emails today"
  options={{ models, detail }}
/>
```

The scene is yours. It is a function with no React inside, in three.js, in canvas or in SVG:

```ts
export function mountScene(canvas: HTMLCanvasElement, options: SceneBase & MyOptions): SceneHandle<MyState> {
  // draws on the canvas, puts the words in options.labels
  return { update(state) {}, night(on) {}, stop() {} }
}
```

`LiveScene` takes care of the rest:

- Loads the scene only when its place comes near the screen, with a skeleton while it loads.
- Calls `update` when `state` changes. Keep the same object while the data is the same.
- Calls `night` when the dark mode changes, and `stop` when the component leaves the page.
- When the scene does not start, for example with no WebGL, it shows a message, or your `fallback`.
- `mini` is the small scene for a card: the scene draws no words and a click calls `onOpen`.
- `label` says the state in one sentence, for the screen reader.
- `notes` shows something over the top left corner, and goes away while a detail is open.

The example app has two scenes with the same data, email from 8 apps that goes to one provider: a mail sorting hall with belts and cars, and water in tanks. Both work in light and dark mode. The code is in `src/app/live` and the meshes are in `public/models`. They are only in this repository, not in the npm package.

![The same hall in dark mode](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-hall-dark.jpg)

![The same water in light mode](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-water-light.jpg)

To make a scene for your app with an AI, see the `scene-component` skill in "Use with an AI".

## Tip that stays in the window

The tip of the kit charts already stays inside the window. For the tip of another library, use the same hook:

```tsx
const ref = useKeepOnScreen()
<div ref={ref} className="my-tip">...</div>
```

It measures the box on every paint and pushes it with `translate`, with 8px of room. Turn off the tip animation in the library, or the measure gets the position in the middle of the way.

## Bar stuck at the top

`StickyBar` is a short version of the header that slides in when the page scrolls. The mark is an empty element right after the normal header.

```tsx
import { StickyBar, useScrolledPast, LineTabs } from './kit'

const { ref, past } = useScrolledPast()

<div ref={ref} className="bz-sticky__mark" aria-hidden />
<StickyBar show={past} home={<a href="/"><Logo /></a>} lead={<b>Production environment</b>} actions={<Button size="sm">Refresh</Button>}>
  <LineTabs items={tabs} value={tab} onChange={setTab} />
</StickyBar>
```

A part of the page can put a piece in the bar, right after the `lead`, with `<StickyBarExtra>...</StickyBarExtra>`. It is good to show the item that is open inside a tab.

For long lists, `<Table stickyHeader />` sticks the table header at the top of the window. When the `StickyBar` is visible, the header stays right under it by itself; `stickyTop` adds an extra distance in px. On screens under 900px the table scrolls sideways again and the header scrolls with it.

The max width of the bar comes from `--bz-sticky-max` (default 1412px); set it to the width of the content of your page. Details inside `.bz-sticky__facts` are hidden on a narrow screen.

## "More below" balloon

`ScrollHint` is a round balloon with an icon, at the bottom corner of the window, that says a part of the page is below the fold. It comes only if the `target` is out of the window and the page is at the top. It waits `delay` (3500 ms) and then waits until the page stops animating. On scroll it goes up with the page and fades out over `fadeDistance` (180 px), and it does not come back. If the person scrolls before, it does not come. A click scrolls to the `target`.

While the page is loading it keeps waiting, and the `delay` counts again when the loading ends. The page counts as loading when there is a kit `Skeleton` or an element with `aria-busy="true"` in the document, or when the app passes `ready={false}`. If the page does not get ready in about 30 seconds, the balloon gives up.

```tsx
import { ScrollHint } from './kit'

const charts = useRef<HTMLElement>(null)

<section ref={charts}>...</section>
<ScrollHint target={charts} label="Charts below" icon={<ChartLine size={22} />} />
```

`side="left"` puts the balloon at the left corner. When what scrolls is not the window, pass the ref of that element in `container`. The `label` is not shown as text, it is the tip and the screen reader text.

## Use the kit in another project

The kit is on npm as `@gilmarp/ux-kit`.

```bash
npm i @gilmarp/ux-kit
npm i react react-dom lucide-react   # if the project does not have them yet
```

```tsx
import '@gilmarp/ux-kit/style.css'   // once, at the app entry
import { Card, FlipCounter, Button } from '@gilmarp/ux-kit'

<Card title="On time" subtitle="Today">
  <FlipCounter label="On schedule" value="93.6%" caption="+1.8 pt" />
  <Button variant="primary">See flights</Button>
</Card>
```

`style.css` already brings the Urbanist font. The package works in Next (the file starts with `'use client'`).

A fix found in the other project is made here, in the kit, and gets there in the next version. The installed package should not be edited.

## Use with an AI

The package carries a skill, in `skills/ux-kit`, that teaches a coding assistant to install the kit, pick the right component and apply the kit to a screen that already exists. In Claude Code, this repository is also a marketplace, so the skills can be installed from there:

```
/plugin marketplace add gilmarp/ux-kit
/plugin install ux-kit@gilmarp
```

This brings the two skills, for all your projects, and this gets the new version of them, in the terminal: `claude plugin marketplace update gilmarp && claude plugin update ux-kit@gilmarp`. To have a skill in only one project, with the same version of the installed package, copy the folder:

```bash
mkdir -p .claude/skills && cp -r node_modules/@gilmarp/ux-kit/skills/ux-kit .claude/skills/
```

Then just ask, for example "redo the clients screen with the ux-kit". Copy it again when you update the package. In another assistant, point it to `node_modules/@gilmarp/ux-kit/skills/ux-kit/SKILL.md`.

There is a second skill, `skills/scene-component`, to make a live scene: from the data to the idea, the drawing and the `LiveScene` in the app. It also reads a project and suggests what would make a good scene. It comes with the plugin too, or copy the folder in the same way. The objects can be made in code, with no cost. The pictures and meshes from fal.ai are optional and paid, they need your own `FAL_KEY` in the environment, and the scripts show the price and send nothing without `--go`.

## Release a version

```bash
npm version patch     # changes the version, makes the commit and creates the tag
npm test
npm publish           # builds the lib folder and sends it to npm
```

`npm test` runs the kit tests (they are in `src/kit/__tests__`). `npm run pack:kit` builds the `.tgz` in `releases/` with no publish, to check what goes in the package or to install from a file.

Inside this repository, `npm run build:kit` builds the `lib` folder (JavaScript, types and one CSS file) and `npm run dev` opens the example app.

## License

The code is free, under the [MIT](LICENSE) license. The Urbanist font goes inside `style.css` and follows the [SIL Open Font License 1.1](https://openfontlicense.org). The data of the time zone map follows the ODbL, as said in "Time zone map".

## Details

- The charts are SVG made by hand, with no chart library.
- Only two components use a drawing library, and each one is loaded only when the component shows: `FlowDiagram` uses Konva and `FlowDiagram3D` uses three.js. Both come with the install.
- The globe can be dragged to turn.
- The animations respect `prefers-reduced-motion`.
- Menus, lists, dates and tips open in a portal on the `body`, so cards do not cut them.
- Modal and drawer trap the focus, close with Esc and give the focus back to what opened them.
- The table sorts and pages by itself when it gets `page` and `pageSize`.
- Under 1180px the grids become one column.
