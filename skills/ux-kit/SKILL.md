---
name: ux-kit
description: Uses the @gilmarp/ux-kit package (Brisa UX Kit, React components with color themes and dark mode) to build or redo screens. Use it when the project has @gilmarp/ux-kit in package.json, or when someone asks to install the kit, apply the kit to a screen that already exists, create a screen, form, table, chart, side menu, modal or drawer with it, or change the theme, dark mode or language.
---

# Brisa UX Kit (`@gilmarp/ux-kit`)

React component kit with TypeScript. Just one package, one CSS file, no Tailwind and no chart library. The components come from `@gilmarp/ux-kit` and the look comes from the `--bz-*` variables.

## Before writing code

1. Check if the kit is installed: look for `@gilmarp/ux-kit` in `package.json`. If it is not there, follow "Install".
2. The right props are in the types of the installed package, in `node_modules/@gilmarp/ux-kit/lib/types/*.d.ts`. Read the file of the group you will use before writing (for example `forms.d.ts` for fields, `display.d.ts` for the `Table`). The types are from the installed version, so trust them more than this text and more than your memory.
3. To pick the component, read [components.md](components.md), which lists all of them by use.
4. The `README.md` of the package (`node_modules/@gilmarp/ux-kit/README.md`) has longer examples of `useForm`, `HelpDrawer`, `StickyBar`, `ScrollHint`, `Globe` and `TimeZoneMap`.

Never make up a prop or a component. If it is not in the types, it does not exist.

## Install

```bash
npm i @gilmarp/ux-kit
npm i react react-dom lucide-react   # if the project does not have them yet
```

It needs React 18 or newer. The icons are from `lucide-react`.

At the app entry, only once:

```tsx
import '@gilmarp/ux-kit/style.css'
```

`style.css` already brings the Urbanist font, the tokens and all the styles. In Next with App Router this import goes in `app/layout.tsx`. The package starts with `'use client'`, so the components run in the browser; a server page can use the components, but code that passes a function (`onChange`, `onClick`, the `cell` of a column) has to be in a file with `'use client'`.

Around the app, if you will use toasts or confirm questions:

```tsx
import { ToastProvider, ConfirmProvider } from '@gilmarp/ux-kit'

<ToastProvider>
  <ConfirmProvider>
    <App />
  </ConfirmProvider>
</ToastProvider>
```

`useToast` only works inside `ToastProvider` and `useConfirm` inside `ConfirmProvider`.

## A typical screen

```tsx
import { AppShell, PageHeader, Card, Table, Button, Badge, StatCard, type Column } from '@gilmarp/ux-kit'
import { Plus, Users, Home } from 'lucide-react'

type Person = { id: string; name: string; active: boolean }

const columns: Column<Person>[] = [
  { id: 'name', header: 'Name', cell: (p) => p.name, sort: (a, b) => a.name.localeCompare(b.name) },
  { id: 'status', header: 'Status', cell: (p) => <Badge tone={p.active ? 'primary' : 'neutral'}>{p.active ? 'Active' : 'Stopped'}</Badge> },
]

<AppShell
  brand={<b>My app</b>}
  groups={[{ items: [{ id: 'home', label: 'Home', icon: <Home size={18} /> }, { id: 'team', label: 'Team', icon: <Users size={18} /> }] }]}
  value={screen}
  onChange={setScreen}
>
  <PageHeader title="Team" subtitle="Who has access" actions={<Button variant="primary" icon={<Plus size={16} />}>Invite</Button>} />
  <StatCard label="People" value="48" delta={4.2} />
  <Card title="People" flush>
    <Table columns={columns} rows={people} rowKey={(p) => p.id} page={page} pageSize={10} />
  </Card>
</AppShell>
```

`AppShell` takes the height of the parent element, so the parent needs a height (for example `height: 100vh`). With `scroll="page"` the whole page scrolls and the parent needs no height. The menu is at the top by default. Use `nav="side"` for an app with many screens or many groups. With `notch` the current screen is a button in a notch of the bar, that hops when the screen changes. It works in the menu at the top and in the bar that replaces the menu on a narrow screen.

## Rules of use

- Components with a value are controlled: they get `value` and `onChange`. `Select`, `Combobox`, `DatePicker`, `Switch`, `Checkbox`, `Slider` and the others call `onChange` with the value itself, not with the event. Only `Input` and `Textarea` follow the HTML `onChange`.
- The label, hint and error of a field go in the props `label`, `hint` and `error` of the field itself. `FormField` is to wrap a field that is not from the kit.
- For a form with validation use `useForm`: `form.field('name')` on `Input` and `Textarea`, `form.bind('area')` on the components with `value` and `onChange`, and `<form onSubmit={form.submit} noValidate>`.
- `Select` for a short list, `Combobox` for a long list with search, `MultiCombobox` for several items.
- `Modal` for a decision or a short form, `Drawer` for details at the side of the screen, `Popover` for something small attached to a button, `Menu` for a list of actions. All of them open in a portal on the `body`.
- Yes or no question: `if (await confirm({ title, danger: true })) ...`. Do not build a `Modal` for this.
- Quick notice after an action: `toast({ title, tone: 'success' })`. Notice that stays on the screen: `Alert`.
- An empty state uses `EmptyState`, loading uses `Skeleton` or `Spinner`, a button that is submitting uses `loading`.
- A button with only an icon is `IconButton` and needs an `aria-label`.
- `ScrollHint` says that a part of the page is below the fold. Use only one per page, pointing to a part that the person may not see without scrolling. The icon is the one of the part it points to: look at the title, the card, the tab or the menu item of that part on the page itself and repeat the same `lucide-react` icon, with `size={22}`. If that part has no icon on the page, pick a lucide icon that says what it is (chart, table, list), and use the down arrow only when nothing else works. The `label` says what is below, for example "Charts further down".
- `NavTabs` is the main navigation in pills, `LineTabs` are tabs inside the page, `Segmented` changes the view of a block.
- The charts (`AreaChart`, `BarChart`, `StackedBarChart`, `SkylineChart`, `Donut`, `Gauge`, `Sparkline`, `HeatGrid`) are from the kit. Do not install another chart library for what they already do. `AreaChart` needs `max`.
- A diagram of nodes joined by lines is `FlowDiagram`. Do not install React Flow or write SVG by hand for this. The 3D version is `FlowDiagram3D`, with the same data: use it only when someone asks for 3D or on a feature screen with space, because it loads three.js and the text is less sharp.
- `LiveScene` puts on the page a live scene made for the app, in 3D or 2D. It takes care of the loading, the dark mode and the stop, and the scene itself is code of the app. To make the scene, use the `scene-component` skill, in the same `skills` folder of the package. Use it only when someone asks for a drawing of a feature, not in place of a chart.

## Recipe: live flow

`FlowDiagram` shows where something comes from and where it goes, now: orders, messages, jobs, data between systems. Build `nodes` and `links` from the state that comes from the server and pass the whole list on each read. The kit animates what comes in, what goes out and what changes place.

```tsx
import { FlowDiagram, type FlowLink, type FlowNode } from '@gilmarp/ux-kit'

const nodes: FlowNode[] = [
  ...status.sources.map((s) => ({ id: s.id, column: 0, title: s.name, text: s.environment, value: `${s.rate}/s`, caption: `${s.queue} in the queue`, idle: s.rate === 0 })),
  { id: 'control', column: 1, kind: 'hub', title: 'Control', text: `${status.sources.length} sources`, active: status.sources.length > 0 },
  { id: 'target', column: 2, kind: 'meter', title: 'Target', caption: `of ${status.limit} today`, meter: { value: status.used, max: status.limit, markAt: 0.8 }, tone: status.stopped ? 'bad' : 'default' },
]
const links: FlowLink[] = [
  ...status.sources.map((s) => ({ from: s.id, to: 'control', rate: s.rate, held: status.stopped })),
  { from: 'control', to: 'target', rate: status.totalRate, held: status.stopped, weight: 9, label: status.stopped ? 'Stopped' : `${status.totalRate}/s` },
]

<FlowDiagram nodes={nodes} links={links} height={420} aria-label="Sending flow" onNodeClick={(node) => open(node.id)} />
```

- `column` puts the node in the column, from left to right. `kind` picks the shape: `card`, `hub`, `meter`, `queue` or `dot`.
- `id` has to be the same between one read and the next, if not the node goes out and comes in again and does not slide.
- `rate` only needs to be in the same unit on all the links. The kit compares it with the highest one.
- The parent needs a width. The height comes from the prop `height`.
- Many sources in a column need nothing special: a column with only `card` nodes, 6 or more, becomes a grid of two rows by itself. With more than about 30, group them before building the `nodes`.
- It is not for the user to build or drag the diagram, only to show a state.

## The app's own styles

For the layout of the screens (grids, spacing, widths) write app CSS with the tokens, so the theme and the dark mode still work:

```css
.panel { display: grid; gap: var(--bz-s-4); grid-template-columns: repeat(3, 1fr); }
.panel__note { color: var(--bz-muted); background: var(--bz-paper); border-radius: var(--bz-r-md); }
```

- Text: `--bz-ink`, `--bz-ink-2`, `--bz-muted`.
- Main color: `--bz-primary-50` to `--bz-primary-900`.
- Support: `--bz-coral`, `--bz-coral-soft`, `--bz-amber`, `--bz-amber-soft`, `--bz-danger`, `--bz-warning`.
- Surfaces: `--bz-bg`, `--bz-paper`, `--bz-paper-2`.
- Radius: `--bz-r-sm`, `--bz-r-md`, `--bz-r-lg`, `--bz-r-xl`, `--bz-r-pill`.
- Spacing: `--bz-s-1` (4px), `--bz-s-2`, `--bz-s-3`, `--bz-s-4` (16px), `--bz-s-5`, `--bz-s-6`, `--bz-s-8` (32px).
- Font: `--bz-font`.

Do not write a fixed color (`#fff`, `black`) on a screen that uses the kit, it breaks in dark mode. Do not override the `.bz-*` classes of the components; if a variation is missing, use the props or wrap the component. `cx('a', cond && 'b')` joins classes.

## Theme, dark mode and language

```tsx
import { setTheme, setMode, setLocale, ThemePicker, ModeSwitch } from '@gilmarp/ux-kit'

setTheme('vinho')    // oceano (default), brisa, ardosia, petroleo, vinho, grafite
setMode('auto')      // light, dark, auto
setLocale('pt-BR')   // en (default) or pt-BR
```

- The theme and the mode are saved in the browser and apply to the whole page (`data-bz-theme` and `data-bz-mode` on `<html>`). `useTheme()` and `useMode()` return the value and the function to change it. `ThemePicker` and `ModeSwitch` are the ready controls for the settings screen.
- A part of the page can have another theme with the attribute `data-bz-theme="vinho"` on the element.
- The kit texts come in English. If the app is in another language, call `setLocale` when the app opens, the choice is not saved. For a language that is not built in, pass the texts: `setLocale('es', { close: 'Cerrar', search: 'Buscar' })`. What is missing stays in English. The keys are in `lib/types/i18n.d.ts`.

## Apply the kit to a screen that already exists

1. Read the screen and list what it has: buttons, fields, table, tabs, windows, notices.
2. Change each piece to the kit component ([components.md](components.md)), keeping the state and the functions that already exist. Change one screen at a time.
3. Remove the old CSS of those pieces and the UI libraries that are no longer used on that screen. Uninstall a library only when no screen uses it anymore.
4. Adjust each `onChange` to the kit signature (the value itself, not the event).
5. Change the fixed colors of the layout to the `--bz-*` tokens.
6. Run the type check and the build of the project, and open the screen in light and in dark mode.

If the screen needs something that the kit does not have, write an app component with the tokens and tell the person, do not edit the package in `node_modules`.
