# Brisa UX Kit

[English](https://github.com/gilmarp/ux-kit/blob/main/README.md) | Português

Kit de interface em React + TypeScript, com um app de exemplo chamado **Rota** (painel de operações de viagem).
O visual segue a linha de painéis claros com vidro, azul, pêssego e contadores de placas.

Todos os dados são inventados. Não tem API, voo ou reserva real.

![Tela de voos do app de exemplo, no tema Oceano](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/flights-light.png)

![Tela de receita no modo escuro](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/revenue-dark.png)

![Seção de gráficos da página do kit](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-charts.png)

## Alguns componentes

Cenas ao vivo que se mexem com os dados, com o `LiveScene`. A primeira é um galpão de correio com esteiras e carros, a segunda é água em tanques:

![Galpão de correio em 3D, com esteiras, cartas e carros](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-hall-light.jpg)

![Água em tanques e canos em 3D, no modo escuro](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-water-dark.jpg)

O fluxo ao vivo entre sistemas, em 2D com o `FlowDiagram` e em 3D com o `FlowDiagram3D`:

![FlowDiagram com cinco origens, uma fila e um serviço de e-mail](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-flow.png)

![O mesmo diagrama no FlowDiagram3D](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-flow-3d.png)

Formulários:

![Checkbox, radio, switch, slider, envio de arquivo, formulário e combobox](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-forms.png)

Dados:

![Cards de número, lista, linha do tempo e calendário](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/kit-data.png)

Rode o app de exemplo e abra `#/kit` para ver todos.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # checa tipos e gera dist/
```

## Telas do app de exemplo

| Rota          | Tela     | O que mostra                                                        |
| ------------- | -------- | ------------------------------------------------------------------- |
| `#/flights`   | Voos     | Globo animado com rotas, taxa de ocupação, partidas, mapa de assentos |
| `#/bookings`  | Reservas | Gráfico de tendência, tabela de reservas, cartão de embarque         |
| `#/hotels`    | Hotéis   | Cartões de hotel, mapa de calor de ocupação, avaliações              |
| `#/revenue`   | Receita  | Receita por mês com previsão, medidor de extras, barras por rota     |
| `#/team`      | Equipe   | Tabela com busca, filtro, ordem e seleção, gaveta de detalhes, convite em janela |
| `#/tasks`     | Tarefas  | Quadro de arrastar, passos do turno, calendário, formulário de nova tarefa |
| `#/settings`  | Ajustes  | Menu lateral com perfil, notificações, segurança, aparência (tema de cores e modo escuro), plano e uso e ajuda |
| `#/login`     | Entrar   | Tela de login de exemplo, sem servidor                               |
| `#/kit`       | UX Kit   | Tokens e todos os componentes, com o nome de cada um                 |

Ajustes e Entrar abrem pelo menu do avatar, no canto de cima. O app abre em inglês, e o mesmo menu troca para português.

## Estrutura

```
src/
  kit/                o kit, sem nada do app
    tokens.css        cores, raios, sombras, espaços (variáveis --bz-*)
    kit.css           estilos dos componentes (classes .bz-*)
    components.tsx    Button, IconButton, Badge, Delta, Card, NavTabs, Segmented,
                      FlipCounter, SearchBar, Field, Avatar, ProgressBar,
                      SegmentBar, Ring, Stars, Legend
    forms.tsx         FormField, Input, Textarea, Select, Checkbox, RadioGroup, Switch,
                      Slider, NumberField, Chip, FileDrop, Calendar, DatePicker
    pickers.tsx       Combobox, MultiCombobox, DateRangePicker, TimePicker
    overlays.tsx      Modal, Drawer, Menu, Popover, Tooltip, ToastProvider e useToast,
                      ConfirmProvider e useConfirm, CommandPalette, useHotkey
    shell.tsx         AppShell, a moldura do app com menu lateral e barra de cima
    navigation.tsx    Sidebar, Breadcrumbs, PageHeader, LineTabs, Pagination, Accordion, Steps,
                      StickyBar, StickyBarExtra, useScrolledPast e ScrollHint
    display.tsx       Table, StatCard, List, Timeline, Alert, Spinner, Skeleton,
                      EmptyState, AvatarGroup, Divider, Kbd
    form.ts           useForm e as regras required, minLength, email e rules
    help.tsx          HelpDrawer, HelpTerms, HelpTopics e HelpExample
    charts.tsx        AreaChart, BarChart, StackedBarChart, SkylineChart, Donut, Sparkline, Gauge, HeatGrid,
                      RouteBars, SeatMap, Barcode
    Globe.tsx         globo pontilhado em canvas, com rotas e aviões
    TimeZoneMap.tsx   mapa-múndi plano e pontilhado para escolher o fuso horário
    FlowDiagram.tsx   diagrama de fluxo ao vivo: nós em colunas, ligados por linhas com pontos que andam
    flowLayout.ts     contas do diagrama: lugar de cada nó e caminho de cada ligação
    flowDraw.ts       desenho do diagrama em canvas, com Konva; só carrega quando o diagrama aparece
    FlowDiagram3D.tsx o mesmo diagrama em 3D, com painel de detalhes
    flowDraw3d.ts     desenho em 3D, com three.js; só carrega quando o diagrama 3D aparece
    LiveScene.tsx     põe na página uma cena ao vivo feita por você, em 3D ou 2D
    TimeZonePicker.tsx escolha de fuso completa: mapa, atalhos, busca e lugares com nome
    timezones.ts      contas do mapa de fusos: offsets, faixas, apelidos dos nomes IANA
    tzdata.ts         dados do mapa de fusos, gerados por scripts/build-timezones.mjs
    floating.tsx      base dos popups (posição, clicar fora, Esc)
    theme.tsx         temas de cores e modo claro ou escuro
    i18n.ts           textos que o kit escreve sozinho, em inglês e português
    forms.css, overlays.css, display.css   estilos dos grupos acima
    index.ts          ponto de entrada, importa a fonte e os estilos
  app/                o app de exemplo Rota
    App.tsx           topo, destaque, busca e troca de tela
    Flights.tsx, Bookings.tsx, Hotels.tsx, Revenue.tsx, KitPage.tsx
    Team.tsx, Tasks.tsx, Settings.tsx, Login.tsx
    live/             as duas cenas ao vivo de exemplo, o galpão e a água, com dados inventados
    Logo.tsx          o logo do app de exemplo
    lang.ts           idioma do app de exemplo, inglês ou português
    data.ts           dados de exemplo dos painéis
    people.ts         dados de exemplo de equipe, tarefas e ajustes
    scenes.tsx        ilustrações dos hotéis
    app.css           layout das telas
```

## Idioma

Os textos que o kit escreve sozinho (botão de fechar, meses do calendário, "Nada encontrado") vêm em inglês e português. Datas e números seguem o mesmo idioma. O padrão é o inglês.

```tsx
import { setLocale } from './kit'

setLocale('pt-BR')
setLocale('es', { close: 'Cerrar', search: 'Buscar', noResults: 'Sin resultados' })
```

Para um idioma que não vem pronto, passe os textos no segundo argumento. O que faltar fica em inglês. A lista completa está em `src/kit/i18n.ts`. A escolha não fica guardada, chame `setLocale` ao abrir o app.

Até a versão 0.6.2 o padrão era o português. Um app em português que atualizar o kit precisa chamar `setLocale('pt-BR')`.

## Temas e modo escuro

```tsx
import { setTheme, setMode, ThemePicker, ModeSwitch } from './kit'

setTheme('vinho')    // oceano (o padrão), brisa, ardosia, petroleo, vinho, grafite
setMode('auto')      // light (o padrão), dark, auto
```

São seis temas de cores e um modo claro, escuro ou automático, que valem para todos os componentes. O Oceano é azul, o Brisa é verde sálvia em fundo neutro com terracota, o Ardósia é azul acinzentado, o Petróleo é azul-petróleo, o Vinho é bordô e o Grafite é cinza. O tema e o modo ficam guardados no navegador e valem na página toda (`data-bz-theme` e `data-bz-mode` no `<html>`). No automático, o modo segue o sistema. `useTheme()` e `useMode()` devolvem o valor e a função de troca. `ThemePicker` e `ModeSwitch` são os controles prontos para uma tela de ajustes.

Um trecho da página pode ter outro tema com o atributo `data-bz-theme="vinho"` no elemento. As paletas ficam em `src/kit/tokens.css`.

## Confirmação e paleta de comandos

```tsx
import { ConfirmProvider, useConfirm, CommandPalette, useHotkey } from './kit'

// em volta do app: <ConfirmProvider>...</ConfirmProvider>
const confirm = useConfirm()
if (await confirm({ title: 'Excluir a reserva?', confirmLabel: 'Excluir', danger: true })) excluir()

const [open, setOpen] = useState(false)
useHotkey('mod+k', () => setOpen(true))
<CommandPalette open={open} onClose={() => setOpen(false)} commands={[{ id: 'voos', label: 'Voos', group: 'Telas', onSelect: irParaVoos }]} />
```

Nos gráficos `AreaChart`, `BarChart` e `SkylineChart` aparece uma dica com o valor ao passar o mouse. No `AreaChart` só entram na dica as séries que têm `name`.

## Formulário com validação

```tsx
import { useForm, required, minLength, email, rules, Input, Select, Button } from './kit'

const form = useForm({
  initial: { nome: '', email: '', area: null as string | null },
  rules: { nome: rules(required(), minLength(3)), email: rules(required(), email()), area: required('Escolha a área') },
  onSubmit: async (valores) => salvar(valores),
})

<form onSubmit={form.submit} noValidate>
  <Input label="Nome" {...form.field('nome')} />
  <Input label="E-mail" {...form.field('email')} />
  <Select label="Área" options={areas} {...form.bind('area')} />
  <Button type="submit" loading={form.submitting}>Salvar</Button>
</form>
```

`field` serve para `Input` e `Textarea`; `bind` serve para os componentes de `value` e `onChange` (`Select`, `Combobox`, `DatePicker`). O erro de um campo só aparece depois que a pessoa sai dele ou tenta enviar. Uma regra é uma função que recebe o valor e devolve a mensagem de erro, então dá para escrever as suas.

Na `Table`, a prop `expand={(linha) => ...}` põe uma seta em cada linha que abre os detalhes embaixo dela.

## Cartão que abre e fecha

```tsx
<Card collapsible title="Contas" subtitle="Contas deste fechamento" summary={<><b>1.248</b> contas</>} action={<Button size="sm">Exportar</Button>}>
  <TabelaDeContas />
</Card>
```

Com `collapsible`, o cabeçalho inteiro vira o botão de abrir e fechar. Fechado, o cartão mostra o título e o `summary`; aberto, mostra o `subtitle` e o conteúdo. O conteúdo só é montado na primeira vez que abre e depois fica montado, então filtros de dentro não se perdem ao fechar. Use `defaultOpen` para começar aberto, ou `open` com `onOpenChange` para controlar de fora. O `action` fica à direita, fora do botão.

## Ajuda de tela

`HelpDrawer` é o botão redondo de interrogação que abre uma gaveta ao lado com a explicação da tela. As seções abrem e fecham, e a primeira já vem aberta.

```tsx
import { HelpDrawer, HelpTerms, HelpTopics, HelpExample, Badge } from './kit'

<HelpDrawer
  title="Como ler a tela de voos"
  subtitle="O que cada parte mostra"
  sections={[
    { id: 'colunas', title: 'Colunas', content: <HelpTerms items={[{ term: 'Ocupação', text: 'Assentos vendidos sobre o total.' }]} /> },
    { id: 'estados', title: 'Estados', content: <HelpExample badge={<Badge tone="coral">Atrasado</Badge>}>Mais de 15 minutos depois do planejado.</HelpExample> },
    { id: 'dicas', title: 'Dicas', content: <HelpTopics items={['Clique em uma linha para ver os detalhes.']} /> },
  ]}
/>
```

O texto da dica do botão vem do idioma do kit (`helpScreen`) ou da prop `label`. O que for passado como `children` aparece antes das seções.

## Globo com vista de horizonte

```tsx
<Globe view="horizon" fade points={pontos} routes={rotas} center={{ lat: 16, lon: -94 }} land={PONTOS_DE_TERRA} />
```

Com `view="horizon"` o planeta fica maior que a área e só a calota de cima aparece, com a curva do horizonte. Serve em fundo claro e escuro, e as cores seguem o tema. O ponto com `kind: 'hub'` sai maior e em âmbar; `label` e `labelSide` controlam o texto de cada ponto. As rotas são pontilhadas, com uma luz que corre de `from` até `to`. Os pontos precisam ficar ao norte do `center` para aparecer (uns 20 a 40 graus, conforme a proporção da área). `land` recebe os pontos de terra do app em pares latitude, longitude; sem ele o kit usa um contorno simples. `fade` esmaece as laterais e a base. Nessa vista não dá para arrastar, e `anchor` e o `status` das rotas não valem.

## Mapa de fusos

```tsx
<TimeZoneMap value={fuso} onChange={setFuso} markers={clientes} onMarkerClick={(m) => setFuso(m.zone)} />
```

Mapa plano do mundo, pontilhado como o `Globe`, para escolher o fuso horário. Cada ponto sabe o fuso IANA do lugar (`America/Toronto`), e a faixa de um ponto é o offset que esse fuso tem agora, calculado com `Intl`. Por isso as faixas seguem o horário de verão: em julho Toronto fica na faixa −4, em dezembro na −5. No mar valem os fusos náuticos `Etc/GMT±N`. As faixas de meia hora e de 45 minutos (Índia, Nepal, Chatham) também aparecem e podem ser escolhidas.

- Passar o mouse acende a faixa inteira, em terra e no mar, e a dica mostra a cidade, o offset (`UTC−05:00`), a hora naquela faixa e os marcadores dela.
- `value` marca a faixa em âmbar e põe um pino na cidade do fuso. Aceita apelidos, como `Asia/Calcutta` ou `UTC`.
- Clicar num ponto chama `onChange` com o fuso IANA daquele lugar.
- `markers` são pinos com rótulo. Cada um vem com `zone`, com `lat` e `lon`, ou com os dois. Só com `zone` o pino fica na cidade do fuso. Só com `lat` e `lon` o pino fica no lugar e o kit descobre o fuso pela grade do mapa. Com os dois, o pino fica no lugar e vale o fuso passado. Os do mesmo fuso que ficam juntos viram um pino só (`Acme +1`), e o hover nele lista todos. `tone: 'warn'` deixa o pino em coral. O clique chama `onMarkerClick(marcador, todosDoPino)`, com o `zone` de cada um já preenchido; sem ele, o clique escolhe o fuso do pino.
- `now` fixa o momento dos offsets e da hora da dica. Sem ele vale a hora atual, atualizada a cada minuto.
- `renderTip(faixa, marcadores, fuso)` troca o conteúdo da dica.
- Teclado: o mapa recebe foco, as setas para os lados passam de faixa e Enter escolhe. Na faixa do `value`, Enter devolve o próprio `value`; nas outras, devolve o fuso de um marcador da faixa ou o de uma cidade grande dela.

`zoneCoords(fuso)` devolve uma Promise com `{ lat, lon }` da cidade do fuso, pelo `zone.tab` do IANA, ou `undefined`. `zoneAt(lat, lon)` faz o caminho contrário e devolve uma Promise com o fuso IANA do lugar. A grade tem 1 grau, então bem perto de uma divisa pode sair o fuso vizinho; nesse caso passe o `zone` junto.

Os dados (uns 18 KB com gzip) ficam num arquivo separado do pacote e só carregam quando o mapa aparece ou quando `zoneCoords` é chamado. Eles saem de `scripts/build-timezones.mjs`; o começo do script explica o que baixar. A grade tem 1 grau, da latitude 84 até −60, e o mapa junta células conforme a largura, para os pontos não ficarem colados.

Fontes: os limites dos fusos são do [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder), © colaboradores do OpenStreetMap, sob a licença [ODbL](https://opendatacommons.org/licenses/odbl/), que pede essa atribuição. A terra é do Natural Earth e as cidades e apelidos são do tzdata do IANA, os dois em domínio público.

## Escolha de fuso

```tsx
<TimeZonePicker
  value={fuso}
  onChange={(zone, lugar) => setFuso(zone)}
  places={[
    { id: 'cwb', label: 'Filial Curitiba', lat: -25.43, lon: -49.27 },
    { id: 'mao', label: 'Filial Manaus', lat: -3.1, lon: -60.02 },
    { id: 'acme', label: 'Acme', zone: 'America/Toronto', tone: 'warn' },
  ]}
/>
```

É a escolha de fuso completa: o `TimeZoneMap`, a linha de crédito do OpenStreetMap, os atalhos "Este computador" e "UTC" com a hora de cada um, e uma busca por cidade ou nome de fuso. O valor é sempre o fuso IANA.

`places` são os lugares que a pessoa conhece pelo nome: filiais, clientes, servidores. Eles aparecem como pinos no mapa e na busca, e até quatro viram botões de atalho. Quem escolhe "Filial Manaus" não precisa saber em que fuso ela fica: o `onChange` recebe `America/Manaus`, e o lugar escolhido vem no segundo argumento. Os lugares têm o mesmo formato dos `markers` do mapa.

`noShortcuts` tira "Este computador" e "UTC". O componente não tem janela nem guarda a escolha: ponha dentro de um `Modal` ou direto na tela, e guarde o valor onde o app já guarda as preferências.

## Diagrama de fluxo

```tsx
<FlowDiagram
  height={420}
  nodes={[
    { id: 'site', column: 0, title: 'Site', text: 'Reservas, produção', value: '12/s', caption: '340 na fila' },
    { id: 'app', column: 0, title: 'Aplicativo', value: '8/s' },
    { id: 'controle', column: 1, kind: 'hub', title: 'Controle', text: '2 origens', active: true },
    { id: 'envio', column: 2, kind: 'meter', title: 'Serviço de e-mail', caption: 'de 50.000 em 24 horas', meter: { value: 31200, max: 50000, markAt: 0.8 } },
  ]}
  links={[
    { from: 'site', to: 'controle', rate: 12 },
    { from: 'app', to: 'controle', rate: 8 },
    { from: 'controle', to: 'envio', rate: 20, weight: 11, label: 'Lote, 12/s' },
    { from: 'controle', to: 'envio', tone: 'coral', rate: 2, weight: 5, label: 'Urgente' },
  ]}
  onNodeClick={(no) => abrir(no.id)}
/>
```

Mostra de onde vem e para onde vai alguma coisa, agora: pedidos, mensagens, e-mails, dados entre sistemas. Os nós ficam em colunas pelo número em `column`, e o kit calcula o lugar de cada um e as curvas.

- Tipos de nó, em `kind`: `card` (o padrão, caixa com título, texto, valor e legenda), `hub` (círculo, para quem controla ou divide o fluxo), `meter` (caixa com um anel de uso e uma marca em `markAt`), `queue` (caixa com blocos que enchem) e `dot` (ponto com rótulo).
- Estados de um nó: `tone` (`warn` em âmbar, `bad` em coral), `active` (destaca a borda e faz o `hub` pulsar), `idle` (esmaece) e `badge` (etiqueta no canto, no `card` e no `queue`).
- Numa ligação, `rate` vira a quantidade de pontos andando, comparada com a maior taxa do diagrama. `held` deixa a linha tracejada e sem pontos. `tone` troca a cor, `weight` a espessura e `label` põe um texto no meio.
- Duas ligações entre os mesmos nós viram faixas paralelas.
- Quando os dados mudam, quem entra aparece, quem sai some e os outros deslizam até o lugar novo. Passe sempre a lista inteira de agora.
- Numa coluna com nós demais para a altura, os cartões encolhem, e o que está sob o mouse volta ao tamanho cheio. Com pouca largura as caixas ficam mais estreitas e, se ainda não couber, o desenho inteiro encolhe.
- Uma coluna só de `card`, com 6 ou mais, vira uma grade de duas fileiras. Quando a altura é pouca, os cartões ficam mais baixos em vez de menores: primeiro as duas linhas se juntam, depois sobram só o título e o valor. A fileira de trás fica meia linha abaixo, e as ligações dela passam nos vãos da fileira da frente. Com uns 20 cartões numa coluna ainda dá para ler tudo. Uma coluna que mistura outros tipos de nó não vira grade, e os cartões dela encolhem até a metade.
- Com `onNodeClick` os nós são clicáveis, também pelo teclado. Um nó com `clickable: false` fica de fora: o cursor não muda e ele não vira botão. Quem usa leitor de tela recebe a lista dos nós e das ligações.
- As cores seguem o tema e o modo escuro, e com `prefers-reduced-motion` nada anda.

O desenho é em canvas, com o [Konva](https://konvajs.org). Ele vem junto na instalação, mas fica num arquivo separado que só carrega quando um `FlowDiagram` aparece na tela.

## Diagrama de fluxo em 3D

```tsx
<FlowDiagram3D
  nodes={nodes}
  links={links}
  height={460}
  renderDetail={(node) => <DetalhesDaOrigem id={node.id} />}
/>
```

É o mesmo diagrama do `FlowDiagram`, com os mesmos `nodes` e `links`, visto de cima e com relevo: os nós são blocos com sombra, as ligações são canos com contas andando, o anel do `meter` fica em pé e os blocos cheios da `queue` sobem. Dá para trocar um pelo outro sem mexer nos dados.

- A câmera enquadra tudo sozinha, com uma margem pequena, e refaz a conta quando os dados ou a largura mudam.
- O diagrama abre de frente, fica um instante assim e a câmera desce devagar até a inclinação.
- `tilt` é quanto a câmera olha de cima, em graus. O padrão é 14 e zero é de frente. Arrastar com o mouse para cima e para baixo muda a inclinação.
- `sway` faz a câmera subir e descer devagar, para o relevo aparecer. Vem ligado; `sway={false}` deixa parada. Ela não gira para os lados, então o texto fica sempre na horizontal.
- `renderDetail` liga o painel de detalhes. Clicar num nó leva a câmera para perto dele, de lado, e abre um painel de vidro à direita com o que a função devolver. Fecha no X, com Esc, clicando fora ou de novo no nó. Abaixo de 700px de largura o painel fica embaixo.
- `detailWidth` é a largura do painel, em px. O padrão é 296 e ele não passa de 60% da largura do diagrama. A câmera desconta essa largura ao enquadrar o nó clicado.
- `onNodeClick` continua valendo, com ou sem o painel.
- Um nó com `clickable: false` não abre o painel, e clicar nele fecha o que estiver aberto.
- Na grade, a fileira da frente fica suspensa e os canos da de trás passam por baixo dela.
- O rótulo de uma ligação vira uma plaquinha ao lado do cano. Um texto com vírgula, como `Urgente, 2/s reservados`, fica em duas linhas.

O desenho usa three.js e WebGL. O three é carregado só quando um `FlowDiagram3D` aparece na tela, então quem usa só o `FlowDiagram` não leva esse peso no navegador (são uns 150 kB a mais, com gzip). Sem WebGL fica a lista dos nós e das ligações, que é a mesma que o leitor de tela recebe. Com "reduzir movimento" ligado no sistema, nada anda e a câmera não balança.

Use o `FlowDiagram` para painéis que se leem de relance e em telas pequenas: o texto fica mais nítido e o custo é menor. O `FlowDiagram3D` serve melhor numa tela de destaque, com espaço.

## Cena ao vivo

Um gráfico mostra números. Uma cena ao vivo mostra uma função do sistema como um pequeno lugar que se mexe com os dados: a fila é uma pilha de cartas, o ritmo é a velocidade de uma esteira, o limite é uma linha num tanque. O `LiveScene` põe uma cena dessas na página:

```tsx
const load = () => import('./queue-scene').then((m) => m.mountScene)

<LiveScene
  height={560}
  load={load}
  state={state}
  label="5 apps enviando, 28.560 de 75.000 e-mails hoje"
  options={{ models, detail }}
/>
```

A cena é sua. É uma função sem React dentro, em three.js, em canvas ou em SVG:

```ts
export function mountScene(canvas: HTMLCanvasElement, options: SceneBase & MyOptions): SceneHandle<MyState> {
  // desenha no canvas e põe os textos em options.labels
  return { update(state) {}, night(on) {}, stop() {} }
}
```

O `LiveScene` cuida do resto:

- Carrega a cena só quando o lugar dela chega perto da tela, com um skeleton enquanto carrega.
- Chama `update` quando o `state` muda. Mantenha o mesmo objeto enquanto os dados forem os mesmos.
- Chama `night` quando o modo escuro muda, e `stop` quando o componente sai da página.
- Quando a cena não inicia, por exemplo sem WebGL, mostra um aviso, ou o seu `fallback`.
- `mini` é a cena pequena para um card: a cena não escreve textos e um clique chama `onOpen`.
- `label` diz o estado em uma frase, para o leitor de tela.
- `notes` mostra algo sobre o canto de cima, à esquerda, e some enquanto um detalhe está aberto.

O app de exemplo tem duas cenas com os mesmos dados, o e-mail de 8 apps que vai para um provedor: um galpão de correio com esteiras e carros, e água em tanques. As duas funcionam no modo claro e no escuro. O código está em `src/app/live` e as malhas em `public/models`. Ficam só neste repositório, não vão no pacote do npm.

![O mesmo galpão no modo escuro](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-hall-dark.jpg)

![A mesma água no modo claro](https://raw.githubusercontent.com/gilmarp/ux-kit/main/docs/scene-water-light.jpg)

Para fazer uma cena para o seu app com uma IA, veja a skill `scene-component` em "Usar com uma IA".

## Dica que não sai da janela

A dica dos gráficos do kit já fica dentro da janela. Para a dica de outra biblioteca, use o mesmo hook:

```tsx
const ref = useKeepOnScreen()
<div ref={ref} className="minha-dica">...</div>
```

Ele mede a caixinha a cada desenho e empurra com `translate`, com 8px de folga. Desligue a animação da dica na biblioteca, senão a medida pega a posição no meio do caminho.

## Barra presa no topo

`StickyBar` é uma versão curta do cabeçalho que desliza para dentro quando a página rola. O marco é um elemento vazio logo depois do cabeçalho normal.

```tsx
import { StickyBar, useScrolledPast, LineTabs } from './kit'

const { ref, past } = useScrolledPast()

<div ref={ref} className="bz-sticky__mark" aria-hidden />
<StickyBar show={past} home={<a href="/"><Logo /></a>} lead={<b>Ambiente de produção</b>} actions={<Button size="sm">Atualizar</Button>}>
  <LineTabs items={tabs} value={tab} onChange={setTab} />
</StickyBar>
```

Uma parte da página pode pôr um pedaço na barra, logo depois do `lead`, com `<StickyBarExtra>...</StickyBarExtra>`. Serve para mostrar o item que está aberto dentro de uma aba.

Para listas longas, `<Table stickyHeader />` prende o cabeçalho da tabela no topo da janela. Quando a `StickyBar` está visível, o cabeçalho fica logo embaixo dela sozinho; `stickyTop` soma uma distância extra em px. Em telas com menos de 900px a tabela volta a rolar de lado e o cabeçalho rola junto.

A largura máxima da barra vem de `--bz-sticky-max` (padrão 1412px); ajuste para a largura do conteúdo da sua página. Detalhes dentro de `.bz-sticky__facts` somem em tela estreita.

## Balão de "tem mais embaixo"

`ScrollHint` é um balão redondo com um ícone, no canto de baixo da janela, que avisa que uma parte da página está abaixo da dobra. Ele só vem se o `target` estiver fora da janela e a página estiver no topo, espera `delay` (3500 ms) e depois espera a página parar de animar. Ao rolar ele sobe junto e some em `fadeDistance` (180 px), e não volta. Se a pessoa rolar antes, ele não vem. O clique rola até o `target`.

Enquanto a página carrega ele continua esperando, e o `delay` conta de novo quando ela termina. A página conta como carregando quando tem um `Skeleton` do kit ou um elemento com `aria-busy="true"` no documento, ou quando o app passa `ready={false}`. Se a página não ficar pronta em uns 30 segundos, o balão desiste.

```tsx
import { ScrollHint } from './kit'

const charts = useRef<HTMLElement>(null)

<section ref={charts}>...</section>
<ScrollHint target={charts} label="Gráficos mais abaixo" icon={<ChartLine size={22} />} />
```

`side="left"` põe o balão no canto esquerdo. Quando quem rola não é a janela, passe o ref desse elemento em `container`. O `label` não aparece escrito, é a dica e o texto do leitor de tela.

## Usar o kit em outro projeto

O kit está no npm como `@gilmarp/ux-kit`.

```bash
npm i @gilmarp/ux-kit
npm i react react-dom lucide-react   # se o projeto ainda não tiver
```

```tsx
import '@gilmarp/ux-kit/style.css'   // uma vez, na entrada do app
import { Card, FlipCounter, Button } from '@gilmarp/ux-kit'

<Card title="Pontualidade" subtitle="Hoje">
  <FlipCounter label="No horário" value="93,6%" caption="+1,8 pt" />
  <Button variant="primary">Ver voos</Button>
</Card>
```

O `style.css` já traz a fonte Urbanist. O pacote funciona no Next (o arquivo começa com `'use client'`).

Correção achada no outro projeto é feita aqui, no kit, e chega lá na versão seguinte. O pacote instalado não deve ser editado.

## Usar com uma IA

O pacote leva uma skill, em `skills/ux-kit`, que ensina um assistente de código a instalar o kit, escolher o componente certo e aplicar o kit numa tela que já existe. O texto da skill é em inglês. No Claude Code, este repositório também é um marketplace, então dá para instalar as skills por ele:

```
/plugin marketplace add gilmarp/ux-kit
/plugin install ux-kit@gilmarp
```

Isso traz as duas skills, para todos os seus projetos, e isto busca a versão nova delas, no terminal: `claude plugin marketplace update gilmarp && claude plugin update ux-kit@gilmarp`. Para ter uma skill em um projeto só, na mesma versão do pacote instalado, copie a pasta:

```bash
mkdir -p .claude/skills && cp -r node_modules/@gilmarp/ux-kit/skills/ux-kit .claude/skills/
```

Depois é só pedir, por exemplo "refaz a tela de clientes com o ux-kit". Copie de novo quando atualizar o pacote. Em outro assistente, aponte ele para `node_modules/@gilmarp/ux-kit/skills/ux-kit/SKILL.md`.

Há uma segunda skill, `skills/scene-component`, para fazer uma cena ao vivo: dos dados até a ideia, o desenho e o `LiveScene` no app. Ela também lê um projeto e sugere o que daria uma boa cena. Ela também vem no plugin, ou copie a pasta do mesmo jeito. Os objetos podem ser feitos em código, sem custo. As imagens e malhas do fal.ai são opcionais e pagas, pedem uma `FAL_KEY` sua no ambiente, e os scripts mostram o preço e não enviam nada sem `--go`.

## Lançar uma versão

```bash
npm version patch     # muda a versão, faz o commit e cria a tag
npm test
npm publish           # gera a pasta lib e envia para o npm
```

`npm test` roda os testes do kit (ficam em `src/kit/__tests__`). `npm run pack:kit` gera o `.tgz` em `releases/` sem publicar, para conferir o que vai no pacote ou instalar por arquivo.

Dentro deste repositório, `npm run build:kit` gera a pasta `lib` (JavaScript, tipos e um CSS só) e `npm run dev` abre o app de exemplo.

## Licença

O código é livre, sob a licença [MIT](../LICENSE). A fonte Urbanist vai dentro do `style.css` e segue a [SIL Open Font License 1.1](https://openfontlicense.org). Os dados do mapa de fusos seguem a ODbL, como está em "Mapa de fusos".

## Detalhes

- Os gráficos são SVG feitos à mão, sem biblioteca de gráfico.
- Só dois componentes usam biblioteca de desenho, e cada uma é carregada só quando o componente aparece: o `FlowDiagram` usa o Konva e o `FlowDiagram3D` usa o three.js. As duas vêm junto na instalação.
- O globo aceita arrastar para girar.
- As animações respeitam `prefers-reduced-motion`.
- Menus, listas, datas e dicas abrem em portal no `body`, então não são cortados por cartões.
- Modal e gaveta prendem o foco, fecham com Esc e devolvem o foco para quem abriu.
- A tabela ordena e pagina sozinha quando recebe `page` e `pageSize`.
- Abaixo de 1180px as grades viram uma coluna.
