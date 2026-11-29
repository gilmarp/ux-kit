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
                      StickyBar e useScrolledPast
    display.tsx       Table, StatCard, List, Timeline, Alert, Spinner, Skeleton,
                      EmptyState, AvatarGroup, Divider, Kbd
    charts.tsx        AreaChart, BarChart, SkylineChart, Donut, Sparkline, Gauge, HeatGrid,
                      RouteBars, SeatMap, Barcode
    Globe.tsx         globo pontilhado em canvas, com rotas e aviões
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

A largura máxima da barra vem de `--bz-sticky-max` (padrão 1412px); ajuste para a largura do conteúdo da sua página. Detalhes dentro de `.bz-sticky__facts` somem em tela estreita.

## Usar o kit em outro projeto

Copie a pasta `src/kit` e instale `lucide-react` e `@fontsource-variable/urbanist`.

```tsx
import { Card, FlipCounter, Button } from './kit'

<Card title="Pontualidade" subtitle="Hoje">
  <FlipCounter label="No horário" value="93,6%" caption="+1,8 pt" />
  <Button variant="primary">Ver voos</Button>
</Card>
```

O kit vem com cinco temas de cores: `brisa` (padrão), `oceano`, `uva`, `floresta` e `grafite`. Para trocar:

```tsx
import { setTheme, useTheme, ThemePicker } from './kit'

setTheme('oceano')            // troca a página toda e guarda a escolha no navegador
const [theme, set] = useTheme()
<ThemePicker />               // cartões prontos para a pessoa escolher
```

Também dá para pintar só um trecho com `<div data-bz-theme="uva">`.

Cada tema tem modo claro e escuro:

```tsx
import { setMode, useMode, ModeSwitch } from './kit'

setMode('dark')               // 'light', 'dark' ou 'auto' (segue o sistema)
<ModeSwitch />                // botões Claro, Escuro e Automático
```

O modo escuro liga com `data-bz-mode="dark"` no `<html>`. Para um componente novo funcionar nos dois modos, use `--bz-paper` no lugar de branco, `--bz-edge` nas bordas claras e `--bz-primary-soft`, `--bz-primary-text` e `--bz-primary-icon` para fundo suave, texto e ícone na cor principal.

As paletas ficam em `src/kit/tokens.css`. A cor principal de cada tema é a escala `--bz-primary-*`. Para criar um tema, copie um bloco `[data-bz-theme='...']`, mude as cores e inclua o nome na lista `THEMES` de `src/kit/theme.tsx`.

Para usar os avisos rápidos, ponha o `ToastProvider` em volta do app:

```tsx
import { ToastProvider, useToast, Button } from './kit'

function Salvar() {
  const toast = useToast()
  return <Button onClick={() => toast({ title: 'Salvo', text: 'Tudo certo.' })}>Salvar</Button>
}

<ToastProvider>
  <Salvar />
</ToastProvider>
```

Um formulário com erro, lista e data:

```tsx
<Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={erro} />
<Select label="Área" value={area} onChange={setArea} options={[{ value: 'ops', label: 'Operações' }]} />
<DatePicker label="Prazo" value={prazo} onChange={setPrazo} min={new Date()} />
```

## Detalhes

- Os gráficos são SVG feitos à mão, sem biblioteca de gráfico.
- O globo aceita arrastar para girar.
- As animações respeitam `prefers-reduced-motion`.
- Menus, listas, datas e dicas abrem em portal no `body`, então não são cortados por cartões.
- Modal e gaveta prendem o foco, fecham com Esc e devolvem o foco para quem abriu.
- A tabela ordena e pagina sozinha quando recebe `page` e `pageSize`.
- Ainda não tem tema escuro.
- Abaixo de 1180px as grades viram uma coluna.
