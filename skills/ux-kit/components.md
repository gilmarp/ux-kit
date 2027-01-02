# Components of `@gilmarp/ux-kit`, by use

Everything comes from `import { ... } from '@gilmarp/ux-kit'`. The file in parentheses is the one with the types, in `node_modules/@gilmarp/ux-kit/lib/types/`. Read it to see the props.

## Frame and navigation (`shell.d.ts`, `navigation.d.ts`, `components.d.ts`)

| I need | Use |
| --- | --- |
| App frame with the menu as buttons at the top (default), or as a side menu that collapses (`nav="side"`). With `notch` the current screen is a button in a notch of the bar, that hops when the screen changes | `AppShell` |
| Only the side menu | `Sidebar` |
| Page title with breadcrumbs and buttons | `PageHeader` |
| Breadcrumbs | `Breadcrumbs` (pass `onNavigate` for the app router) |
| Main navigation in pills | `NavTabs` |
| Tabs inside the page | `LineTabs` |
| Change the view of a block | `Segmented` |
| Pages of a list | `Pagination` |
| Blocks that open and close | `Accordion`, or `Card collapsible` |
| Steps of a flow | `Steps` |
| Short header that stays at the top on scroll | `StickyBar`, `StickyBarExtra`, `useScrolledPast` |
| Say that there is more content below the fold | `ScrollHint` (`target` is the ref of the part below; `label`, `icon`; `delay`, `fadeDistance`, `side`, `container` when what scrolls is not the window; it waits by itself while there is a `Skeleton` or `aria-busy` on the page, and `ready={false}` holds the balloon until the app data arrives) |

## Actions and basic blocks (`components.d.ts`)

| I need | Use |
| --- | --- |
| Button | `Button` (`variant`: `dark`, `primary`, `soft`, `ghost`, `outline`, `danger`; `size`, `icon`, `loading`, `block`) |
| Button with only an icon | `IconButton` (`size`, `variant="ghost"` in a table row, `dot`, `loading`) |
| Status badge | `Badge` (`tone`: `primary`, `coral`, `amber`, `neutral`, `dark`, `solid-coral`, `glass`) |
| Change in % | `Delta` |
| Card | `Card` (`title`, `subtitle`, `action`, `variant="dark"`, `flush` for a table that touches the edges, `collapsible`) |
| Picture with initials | `Avatar`, `AvatarGroup` |
| Progress bar | `ProgressBar`, `SegmentBar`, `Ring` |
| Star rating | `Stars` |
| Number in flip cards | `FlipCounter` |
| Chart legend | `Legend` |
| Search bar with several fields | `SearchBar` with `Field` and `SwapButton` |

## Fields (`forms.d.ts`, `pickers.d.ts`)

| I need | Use |
| --- | --- |
| Text | `Input` (`icon`, `trailing`, `size`, `mono`), `Textarea` |
| Pick one item, short list | `Select` (`searchable` adds a search) |
| Pick one item, long list | `Combobox` |
| Pick several | `MultiCombobox` |
| Yes or no | `Switch`, `Checkbox` |
| One option among a few | `RadioGroup` (`variant="cards"` for plans and modes) |
| Number | `NumberField`, `Slider` |
| Date | `DatePicker`, or `Calendar` open on the screen |
| Date range | `DateRangePicker` (`presets` shows the shortcuts) |
| Time | `TimePicker` (value in `HH:MM`) |
| Filter or tag that can be removed | `Chip` |
| Upload a file | `FileDrop` |
| Wrap a field that is not from the kit | `FormField` |
| Time zone | `TimeZonePicker` (map, shortcuts and search; `places` are places with a name, by `zone` or by `lat` and `lon`) |

Validation: `useForm`, `required`, `minLength`, `email`, `rules` (`form.d.ts`).

## Windows and notices (`overlays.d.ts`, `display.d.ts`, `help.d.ts`)

| I need | Use |
| --- | --- |
| Window in the middle of the screen | `Modal` (`size`: `sm`, `md`, `lg`, `xl`, `full`; `footer`) |
| Details panel at the side | `Drawer` |
| List of actions in a button | `Menu` |
| Small content attached to a button | `Popover` |
| Tip on mouse over | `Tooltip` |
| Quick notice | `useToast` with `ToastProvider` |
| Yes or no question | `useConfirm` with `ConfirmProvider` |
| Notice that stays on the screen | `Alert` (`tone`: `success`, `error`, `warning`, `info`) |
| Command search with a shortcut | `CommandPalette` and `useHotkey('mod+k', ...)` |
| Screen help | `HelpDrawer` with `HelpTerms`, `HelpTopics`, `HelpExample` |

## Data (`display.d.ts`)

| I need | Use |
| --- | --- |
| Table | `Table` with `Column` (`sort` makes the column sortable; `selected` and `onSelectedChange` turn on the selection; `page` and `pageSize` split in pages; `expand` opens details; `stickyHeader`; `dense`) |
| Main number | `StatCard` (takes a `Sparkline` as a child) |
| List of items | `List` with `ListItem` |
| Timeline | `Timeline` |
| Nothing to show | `EmptyState` |
| Loading | `Skeleton`, `Spinner` |
| Divider | `Divider` |
| Shortcut key | `Kbd` |

## Charts (`charts.d.ts`)

| I need | Use |
| --- | --- |
| Trend over time, with forecast | `AreaChart` (`series`, `labels`, `max`, `forecastFrom`) |
| Bars | `BarChart` |
| Stacked bars | `StackedBarChart` (`stackColor` gives the color of each series for the legend) |
| Bars by hour with now and the expected value | `SkylineChart` |
| Parts of a whole | `Donut`, `Gauge` |
| Small line inside a card | `Sparkline` |
| Heat map | `HeatGrid` |
| Ranking with bars | `RouteBars` |
| Seat map, barcode | `SeatMap`, `Barcode` |
| Live flow between systems, queues or steps | `FlowDiagram` (`flowLayout.d.ts` has the types of node and link) |
| The same flow in 3D, on a feature screen, with a details panel on click | `FlowDiagram3D` (`FlowDiagram3D.d.ts`; same `nodes` and `links`) |
| A live scene made for the app, in 3D or 2D, that moves with the data | `LiveScene` (`LiveScene.d.ts`; `load`, `state`, `label`, `options`, `mini`) |
| Globe with routes | `Globe` (`Globe.d.ts`) |
| World map of time zones, only the map | `TimeZoneMap`, `zoneCoords`, `zoneAt` (`TimeZoneMap.d.ts`) |

`useWidth` measures the width of an element, to draw SVG in real pixels.

## Your own popups (`floating.d.ts`)

`Floating` is the ready floating box (portal, position, close on a click outside). `useFloating`, `useDismiss` and `useKeepOnScreen` are its parts, for a popup made in the app.

## Theme and language (`theme.d.ts`, `i18n.d.ts`)

`setTheme`, `getTheme`, `useTheme`, `THEMES`, `ThemePicker`, `setMode`, `getMode`, `useMode`, `MODES`, `ModeSwitch`, `setLocale`, `getLocale`, `useText`.
