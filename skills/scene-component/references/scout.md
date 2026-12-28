# Scout: suggest components from the project

Use this when the user asks what in their app would make a good live drawing, or asks for a component and names no
feature. It reads the project and ends with a short list for the user to pick from. It changes nothing, makes no
picture and spends nothing: pictures come after the pick, in step 3 of the flow.

## 1. Map the app

Read, in this order, and note what each feature shows and where its data comes from:

- **What people see**: the menu or navigation component, then the pages and routes (Next.js `app/` or `pages/`, React
  Router routes, Angular or Vue routes). The menu says which features matter to the people who use the app.
- **The data of each feature**: the services, API routes and server actions behind the page, and the types of what they
  return. Note how many items of the same kind come back and which fields change over time.
- **What is live**: polling and refresh (`setInterval`, `refreshInterval` of SWR, `refetchInterval` of React Query),
  websockets, server sent events. A feature that refreshes on its own is a strong sign.
- **Work in the background**: jobs, schedules, queues, workers, pipelines, runs with a start and an end.
- **What is already drawn**: a scene already made for a feature (three.js, an SVG scene that moves with the data)
  takes that feature off the list, unless the user wants a second drawing of it. Charts, tables and KPI tiles do not
  count as a drawing: they are what a scene would sit next to or replace.
- **What can be reused**: meshes of earlier components in the app's public folder (`public/models/...`), a switch
  between drawings, `three` already in the dependencies. Reuse lowers the cost and keeps one look across the app.
- **Help videos and guided tours**: if the app keeps a list of them (a doc of help videos, `data-tour` anchors), note
  which ones show the screen of each candidate. A new drawing on that screen means they may need to be made again, so
  it goes in the risk.
- **Earlier components of the same app**: read their `decisions.md` in `~/.local/share/scene-component/`. What the user
  rejected there about the look or the app as a whole holds here too; a metaphor rejected for another feature is a
  warning, not a rule.
- **Read only tools**: an MCP server or a public API of the app lists the features that have data worth reading.
- **Access**: the roles or areas that guard each feature, so the suggestion says who would see it.
- **Docs**: the README and a docs folder often say what each feature is for.

On a big app (more than about 500 source files, or a repository with many apps), send an Explore agent for the wide
sweep (routes, services, refresh) and keep only its conclusions. A smaller app is read directly.

## 2. Read the signals of each feature

| signal | a good sign | 2 points | 1 point | 0 |
|---|---|---|---|---|
| items | several things of the same kind | servers, clients, machines, workers, 3 to 40 of them | 1 or 2 items, or more than 40 that can be grouped | no items, one number |
| motion | something moves through it | a rate, a queue, a run in progress | a count that changes slowly, or a queue that is a side field | nothing changes between two readings |
| states | each item has a state | fine, warning, failed, held, idle | on and off only | no state |
| limit | there is a capacity | a quota, a disk, a pool, a deadline | a soft target | no limit |
| flow | work goes from one part to another | A sends to B, a job passes stages | a parent and its children | parts that do not touch |
| live | the data comes fresh | refreshes every few seconds or minutes | refreshes on load, or when the user asks | a report of the past |
| seen | people look at it often | the first page, an overview card | a page of the main menu | a tab inside a page, a window |

Take points away:

- a screen of settings or a form (minus 3: nothing to watch);
- one number alone (minus 2: a stat tile tells it better);
- history only, no "now" (minus 2: a chart tells it better);
- no current state from the server, or only part of it (minus 1, and write in the risk what is missing and the API it
  would need; never plan a drawing that pretends to know what the server does not say);
- data that cannot be shown even as kinds of things (minus 3).

A feature with less than 6 points is not suggested. Say in one line why the best ones that fell out did not make it.

## 3. The list

Five to eight candidates, the best first, in one table, then a few lines for each of the first three. Add a second
table with the points of each signal, so the user sees how each total was reached. When one of the two ideas is a bad
fit for a feature, write "no 3D" (or "no 2D") in its cell with the reason in a few words.

| # | feature | points | why it fits | 3D idea | 2D idea | where | effort | cost | risk |
|---|---|---|---|---|---|---|---|---|---|
| 1 | backups | 11 | runs of many databases, stages, a time window | a toy factory, one line per database, a run is a box going through stations | a metro map of the stages | page and an overview card | 3D about 20 rounds, 2D about 5 | 3D about US$ 1 to 2 | the API gives runs, not the stage now |

- **Effort** in rounds on the board, as a rough range. A guide from the first component: a 2D map about 5 rounds; a 3D
  scene in a look the app already has, reusing its meshes, about 12 to 15; a 3D scene in a new world about 20 (the
  first one took about 19). Add a few rounds for many items (layout in rows or sides), a lens, or a detail panel of a
  new kind. Say these are estimates.
- **Cost** to build, from `objects.md`: about US$ 0.07 for each new object made from a picture, nothing for an object
  reused from the app or made in code, plus the target picture (two to four takes at US$ 0.048). Drawing a 2D map
  costs nothing. The idea pictures of step 3 (US$ 0.048 each, for 2D and 3D alike) are counted in that step, not here.
- **Risk**: what is missing to make it work (an API for the current state, a history to open on a click, too many items
  for a scene), or what makes it hard.

For each of the first three, also write:

- the files where the data comes from (paths);
- what a person would understand in one look;
- a first draft of the data map (`direction.md`, "The data map"): a short type and a table of three or four lines.

## 4. The pick

Ask the user to pick one, or two to compare as ideas, and stop there. Save the list in
`~/.local/share/scene-component/<app>-scout.md`, so it can be picked from later. After the pick, the new work folder
gets its name from the feature, and its `decisions.md` (from `SK/assets/decisions.md`) gets the list under "Scout" with
the pick marked. Then start the flow at step 1: the brief is already mostly filled from what was read, so ask only what is left
(the card sizes, what a click opens, the most items the app can have).
