# Componentes do `@gilmarp/ux-kit`, por uso

Tudo sai de `import { ... } from '@gilmarp/ux-kit'`. O arquivo entre parênteses é o dos tipos, em `node_modules/@gilmarp/ux-kit/lib/types/`. Leia ele para ver as props.

## Moldura e navegação (`shell.d.ts`, `navigation.d.ts`, `components.d.ts`)

| Preciso de | Use |
| --- | --- |
| Moldura do app com menu lateral que recolhe e barra de cima | `AppShell` |
| Só o menu lateral | `Sidebar` |
| Título da página com caminho e botões | `PageHeader` |
| Caminho de páginas | `Breadcrumbs` (passe `onNavigate` para o roteador do app) |
| Navegação principal em pílulas | `NavTabs` |
| Abas dentro da página | `LineTabs` |
| Trocar a visão de um bloco | `Segmented` |
| Páginas de uma lista | `Pagination` |
| Blocos que abrem e fecham | `Accordion`, ou `Card collapsible` |
| Passos de um fluxo | `Steps` |
| Cabeçalho curto preso no topo ao rolar | `StickyBar`, `StickyBarExtra`, `useScrolledPast` |
| Avisar que tem mais conteúdo abaixo da dobra | `ScrollHint` (`target` é o ref da parte de baixo; `label`, `icon`; `delay`, `fadeDistance`, `side`, `container` quando quem rola não é a janela; espera sozinho enquanto tem `Skeleton` ou `aria-busy` na página, e `ready={false}` segura o balão até os dados do app chegarem) |

## Ações e blocos básicos (`components.d.ts`)

| Preciso de | Use |
| --- | --- |
| Botão | `Button` (`variant`: `dark`, `primary`, `soft`, `ghost`, `outline`, `danger`; `size`, `icon`, `loading`, `block`) |
| Botão só com ícone | `IconButton` (`size`, `variant="ghost"` em linha de tabela, `dot`, `loading`) |
| Etiqueta de estado | `Badge` (`tone`: `primary`, `coral`, `amber`, `neutral`, `dark`, `solid-coral`, `glass`) |
| Variação em % | `Delta` |
| Cartão | `Card` (`title`, `subtitle`, `action`, `variant="dark"`, `flush` para tabela encostada, `collapsible`) |
| Foto com iniciais | `Avatar`, `AvatarGroup` |
| Barra de progresso | `ProgressBar`, `SegmentBar`, `Ring` |
| Nota em estrelas | `Stars` |
| Número em placas | `FlipCounter` |
| Legenda de gráfico | `Legend` |
| Barra de busca com vários campos | `SearchBar` com `Field` e `SwapButton` |

## Campos (`forms.d.ts`, `pickers.d.ts`)

| Preciso de | Use |
| --- | --- |
| Texto | `Input` (`icon`, `trailing`, `size`, `mono`), `Textarea` |
| Escolher um item, lista curta | `Select` (`searchable` põe busca) |
| Escolher um item, lista longa | `Combobox` |
| Escolher vários | `MultiCombobox` |
| Sim ou não | `Switch`, `Checkbox` |
| Uma opção entre poucas | `RadioGroup` (`variant="cards"` para planos e modos) |
| Número | `NumberField`, `Slider` |
| Data | `DatePicker`, ou `Calendar` aberto na tela |
| Período | `DateRangePicker` (`presets` mostra os atalhos) |
| Hora | `TimePicker` (valor em `HH:MM`) |
| Filtro ou etiqueta que sai | `Chip` |
| Enviar arquivo | `FileDrop` |
| Embrulhar um campo que não é do kit | `FormField` |
| Fuso horário | `TimeZonePicker` (mapa, atalhos e busca; `places` são lugares com nome, por `zone` ou por `lat` e `lon`) |

Validação: `useForm`, `required`, `minLength`, `email`, `rules` (`form.d.ts`).

## Janelas e avisos (`overlays.d.ts`, `display.d.ts`, `help.d.ts`)

| Preciso de | Use |
| --- | --- |
| Janela no meio da tela | `Modal` (`size`: `sm`, `md`, `lg`, `xl`, `full`; `footer`) |
| Painel de detalhes ao lado | `Drawer` |
| Lista de ações num botão | `Menu` |
| Conteúdo pequeno preso a um botão | `Popover` |
| Dica ao passar o mouse | `Tooltip` |
| Aviso rápido | `useToast` com `ToastProvider` |
| Pergunta de sim ou não | `useConfirm` com `ConfirmProvider` |
| Aviso fixo na tela | `Alert` (`tone`: `success`, `error`, `warning`, `info`) |
| Busca de comandos com atalho | `CommandPalette` e `useHotkey('mod+k', ...)` |
| Ajuda da tela | `HelpDrawer` com `HelpTerms`, `HelpTopics`, `HelpExample` |

## Dados (`display.d.ts`)

| Preciso de | Use |
| --- | --- |
| Tabela | `Table` com `Column` (`sort` deixa a coluna ordenável; `selected` e `onSelectedChange` ligam a seleção; `page` e `pageSize` paginam; `expand` abre detalhes; `stickyHeader`; `dense`) |
| Número de destaque | `StatCard` (cabe um `Sparkline` como filho) |
| Lista de itens | `List` com `ListItem` |
| Linha do tempo | `Timeline` |
| Nada para mostrar | `EmptyState` |
| Carregando | `Skeleton`, `Spinner` |
| Separador | `Divider` |
| Tecla de atalho | `Kbd` |

## Gráficos (`charts.d.ts`)

| Preciso de | Use |
| --- | --- |
| Tendência no tempo, com previsão | `AreaChart` (`series`, `labels`, `max`, `forecastFrom`) |
| Barras | `BarChart` |
| Barras empilhadas | `StackedBarChart` (`stackColor` dá a cor de cada série para a legenda) |
| Barras por hora com o agora e o esperado | `SkylineChart` |
| Partes de um todo | `Donut`, `Gauge` |
| Linha pequena dentro de um cartão | `Sparkline` |
| Mapa de calor | `HeatGrid` |
| Ranking com barra | `RouteBars` |
| Mapa de assentos, código de barras | `SeatMap`, `Barcode` |
| Fluxo ao vivo entre sistemas, filas ou etapas | `FlowDiagram` (`flowLayout.d.ts` tem os tipos de nó e de ligação) |
| O mesmo fluxo em 3D, numa tela de destaque, com painel de detalhes ao clicar | `FlowDiagram3D` (`FlowDiagram3D.d.ts`; mesmos `nodes` e `links`) |
| Globo com rotas | `Globe` (`Globe.d.ts`) |
| Mapa-múndi de fusos, só o mapa | `TimeZoneMap`, `zoneCoords`, `zoneAt` (`TimeZoneMap.d.ts`) |

`useWidth` mede a largura de um elemento para desenhar SVG em pixels reais.

## Popups próprios (`floating.d.ts`)

`Floating` é a caixa flutuante pronta (portal, posição, fechar ao clicar fora). `useFloating`, `useDismiss` e `useKeepOnScreen` são as partes dela, para um popup feito no app.

## Tema e idioma (`theme.d.ts`, `i18n.d.ts`)

`setTheme`, `getTheme`, `useTheme`, `THEMES`, `ThemePicker`, `setMode`, `getMode`, `useMode`, `MODES`, `ModeSwitch`, `setLocale`, `getLocale`, `useText`.
