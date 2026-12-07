# Brisa UX Kit

Kit de interface em React + TypeScript, com um app de exemplo chamado **Rota** (painel de operações de viagem).
O visual segue a linha de painéis claros com vidro, verde-água, pêssego e contadores de placas.

Todos os dados são inventados. Não tem API, voo ou reserva real.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # checa tipos e gera dist/
```

## Telas do app de exemplo

| Rota          | Tela     | O que mostra                                                        |
| ------------- | -------- | ------------------------------------------------------------------- |
| `#/voos`      | Voos     | Globo animado com rotas, taxa de ocupação, partidas, mapa de assentos |
| `#/reservas`  | Reservas | Gráfico de tendência, tabela de reservas, cartão de embarque         |
| `#/hoteis`    | Hotéis   | Cartões de hotel, mapa de calor de ocupação, avaliações              |
| `#/receita`   | Receita  | Receita por mês com previsão, medidor de extras, barras por rota     |
| `#/equipe`    | Equipe   | Tabela com busca, filtro, ordem e seleção, gaveta de detalhes, convite em janela |
| `#/tarefas`   | Tarefas  | Quadro de arrastar, passos do turno, calendário, formulário de nova tarefa |
| `#/ajustes`   | Ajustes  | Menu lateral com perfil, notificações, segurança, aparência (tema de cores e modo escuro), plano e uso e ajuda |
| `#/entrar`    | Entrar   | Tela de login de exemplo, sem servidor                               |
| `#/kit`       | UX Kit   | Tokens e todos os componentes, com o nome de cada um                 |

Ajustes e Entrar abrem pelo menu do avatar, no canto de cima.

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
                      StickyBar, StickyBarExtra e useScrolledPast
    display.tsx       Table, StatCard, List, Timeline, Alert, Spinner, Skeleton,
                      EmptyState, AvatarGroup, Divider, Kbd
    form.ts           useForm e as regras required, minLength, email e rules
    help.tsx          HelpDrawer, HelpTerms, HelpTopics e HelpExample
    charts.tsx        AreaChart, BarChart, StackedBarChart, SkylineChart, Donut, Sparkline, Gauge, HeatGrid,
                      RouteBars, SeatMap, Barcode
    Globe.tsx         globo pontilhado em canvas, com rotas e aviões
    TimeZoneMap.tsx   mapa-múndi plano e pontilhado para escolher o fuso horário
    timezones.ts      contas do mapa de fusos: offsets, faixas, apelidos dos nomes IANA
    tzdata.ts         dados do mapa de fusos, gerados por scripts/build-timezones.mjs
    floating.tsx      base dos popups (posição, clicar fora, Esc)
    theme.tsx         temas de cores e modo claro ou escuro
    i18n.ts           textos que o kit escreve sozinho, em português e inglês
    forms.css, overlays.css, display.css   estilos dos grupos acima
    index.ts          ponto de entrada, importa a fonte e os estilos
  app/                o app de exemplo Rota
    App.tsx           topo, destaque, busca e troca de tela
    Flights.tsx, Bookings.tsx, Hotels.tsx, Revenue.tsx, KitPage.tsx
    Team.tsx, Tasks.tsx, Settings.tsx, Login.tsx
    data.ts           dados de exemplo dos painéis
    people.ts         dados de exemplo de equipe, tarefas e ajustes
    scenes.tsx        ilustrações dos hotéis
    app.css           layout das telas
```

## Idioma

Os textos que o kit escreve sozinho (botão de fechar, meses do calendário, "Nada encontrado") vêm em português e inglês. Datas e números seguem o mesmo idioma.

```tsx
import { setLocale } from './kit'

setLocale('en')
setLocale('es', { close: 'Cerrar', search: 'Buscar', noResults: 'Sin resultados' })
```

Para um idioma que não vem pronto, passe os textos no segundo argumento. O que faltar fica em português. A lista completa está em `src/kit/i18n.ts`. A escolha não fica guardada, chame `setLocale` ao abrir o app.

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
- `markers` são pinos com rótulo na cidade do fuso de cada um. Vários no mesmo fuso viram um pino só (`Acme +1`), e o hover nele lista todos. `tone: 'warn'` deixa o pino em coral. O clique chama `onMarkerClick(marcador, todosDoPino)`; sem ele, o clique escolhe o fuso do pino.
- `now` fixa o momento dos offsets e da hora da dica. Sem ele vale a hora atual, atualizada a cada minuto.
- `renderTip(faixa, marcadores, fuso)` troca o conteúdo da dica.
- Teclado: o mapa recebe foco, as setas para os lados passam de faixa e Enter escolhe. Na faixa do `value`, Enter devolve o próprio `value`; nas outras, devolve o fuso de um marcador da faixa ou o de uma cidade grande dela.

`zoneCoords(fuso)` devolve uma Promise com `{ lat, lon }` da cidade do fuso, pelo `zone.tab` do IANA, ou `undefined`.

Os dados (uns 18 KB com gzip) ficam num arquivo separado do pacote e só carregam quando o mapa aparece ou quando `zoneCoords` é chamado. Eles saem de `scripts/build-timezones.mjs`; o começo do script explica o que baixar. A grade tem 1 grau, da latitude 84 até −60, e o mapa junta células conforme a largura, para os pontos não ficarem colados.

Fontes: os limites dos fusos são do [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder), © colaboradores do OpenStreetMap, sob a licença [ODbL](https://opendatacommons.org/licenses/odbl/), que pede essa atribuição. A terra é do Natural Earth e as cidades e apelidos são do tzdata do IANA, os dois em domínio público.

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

## Usar o kit em outro projeto

O kit é um pacote, `@brisa/ux-kit`. Ele não está no registro do npm. Ele vai para o outro projeto como um arquivo `.tgz`, que fica guardado dentro do repositório desse projeto. Assim o build funciona em qualquer servidor, sem acesso a este repositório.

Aqui, no kit:

```bash
npm run pack:kit        # gera releases/brisa-ux-kit-<versão>.tgz
```

No outro projeto:

```bash
mkdir -p vendor && cp /caminho/para/ux-kit/releases/brisa-ux-kit-0.3.13.tgz vendor/
npm i ./vendor/brisa-ux-kit-0.3.13.tgz
npm i react react-dom lucide-react   # se o projeto ainda não tiver
```

O arquivo `.tgz` entra no commit do outro projeto, junto com o `package.json` e o `package-lock.json`.

```tsx
import '@brisa/ux-kit/style.css'   // uma vez, na entrada do app
import { Card, FlipCounter, Button } from '@brisa/ux-kit'

<Card title="Pontualidade" subtitle="Hoje">
  <FlipCounter label="No horário" value="93,6%" caption="+1,8 pt" />
  <Button variant="primary">Ver voos</Button>
</Card>
```

O `style.css` já traz a fonte Urbanist. O pacote funciona no Next (o arquivo começa com `'use client'`).

Para lançar uma versão nova: mude `version` no `package.json`, faça o commit, crie a tag (`git tag v0.3.14`) e rode `npm run pack:kit`. No outro projeto, copie o arquivo novo para `vendor`, apague o antigo e instale de novo.

Correção achada no outro projeto é feita aqui, no kit, e chega lá na versão seguinte. O pacote instalado não deve ser editado.

`npm test` roda os testes do kit (ficam em `src/kit/__tests__`), e o `pack:kit` só gera o arquivo se eles passarem.

Dentro deste repositório, `npm run build:kit` gera a pasta `lib` (JavaScript, tipos e um CSS só) e `npm run dev` abre o app de exemplo.

## Detalhes

- Os gráficos são SVG feitos à mão, sem biblioteca de gráfico.
- O globo aceita arrastar para girar.
- As animações respeitam `prefers-reduced-motion`.
- Menus, listas, datas e dicas abrem em portal no `body`, então não são cortados por cartões.
- Modal e gaveta prendem o foco, fecham com Esc e devolvem o foco para quem abriu.
- A tabela ordena e pagina sozinha quando recebe `page` e `pageSize`.
- Ainda não tem tema escuro.
- Abaixo de 1180px as grades viram uma coluna.
