---
name: ux-kit
description: Usa o pacote @gilmarp/ux-kit (Brisa UX Kit, componentes React com temas de cores e modo escuro) para montar ou refazer telas. Use quando o projeto tem @gilmarp/ux-kit no package.json, ou quando pedirem para instalar o kit, aplicar o kit numa tela que já existe, criar tela, formulário, tabela, gráfico, menu lateral, modal ou gaveta com ele, trocar tema, modo escuro ou idioma. Use this skill to build or restyle React screens with the @gilmarp/ux-kit component library.
---

# Brisa UX Kit (`@gilmarp/ux-kit`)

Kit de componentes React com TypeScript. Um pacote só, um CSS só, sem Tailwind e sem biblioteca de gráfico. Os componentes vêm de `@gilmarp/ux-kit` e o visual vem das variáveis `--bz-*`.

## Antes de escrever código

1. Veja se o kit está instalado: procure `@gilmarp/ux-kit` no `package.json`. Se não estiver, siga "Instalar".
2. As props certas estão nos tipos do pacote instalado, em `node_modules/@gilmarp/ux-kit/lib/types/*.d.ts`. Leia o arquivo do grupo que vai usar antes de escrever (por exemplo `forms.d.ts` para campos, `display.d.ts` para a `Table`). Os tipos são da versão instalada, então valem mais que este texto e que a memória.
3. Para escolher o componente, leia [componentes.md](componentes.md), que lista todos por uso.
4. O `README.md` do pacote (`node_modules/@gilmarp/ux-kit/README.md`) tem exemplos mais longos de `useForm`, `HelpDrawer`, `StickyBar`, `ScrollHint`, `Globe` e `TimeZoneMap`.

Nunca invente prop nem componente. Se não achar nos tipos, não existe.

## Instalar

```bash
npm i @gilmarp/ux-kit
npm i react react-dom lucide-react   # se o projeto ainda não tiver
```

Precisa de React 18 ou mais novo. Os ícones são do `lucide-react`.

Na entrada do app, uma vez só:

```tsx
import '@gilmarp/ux-kit/style.css'
```

O `style.css` já traz a fonte Urbanist, os tokens e todos os estilos. No Next com App Router esse import vai no `app/layout.tsx`. O pacote começa com `'use client'`, então os componentes rodam no navegador; uma página de servidor pode usar os componentes, mas quem passa função (`onChange`, `onClick`, `cell` de coluna) precisa estar num arquivo com `'use client'`.

Em volta do app, se for usar aviso ou pergunta de confirmação:

```tsx
import { ToastProvider, ConfirmProvider } from '@gilmarp/ux-kit'

<ToastProvider>
  <ConfirmProvider>
    <App />
  </ConfirmProvider>
</ToastProvider>
```

`useToast` só funciona dentro do `ToastProvider` e `useConfirm` dentro do `ConfirmProvider`.

## Uma tela típica

```tsx
import { AppShell, PageHeader, Card, Table, Button, Badge, StatCard, type Column } from '@gilmarp/ux-kit'
import { Plus, Users, Home } from 'lucide-react'

type Pessoa = { id: string; nome: string; ativo: boolean }

const colunas: Column<Pessoa>[] = [
  { id: 'nome', header: 'Nome', cell: (p) => p.nome, sort: (a, b) => a.nome.localeCompare(b.nome) },
  { id: 'estado', header: 'Estado', cell: (p) => <Badge tone={p.ativo ? 'primary' : 'neutral'}>{p.ativo ? 'Ativo' : 'Parado'}</Badge> },
]

<AppShell
  brand={<b>Meu app</b>}
  groups={[{ items: [{ id: 'inicio', label: 'Início', icon: <Home size={18} /> }, { id: 'equipe', label: 'Equipe', icon: <Users size={18} /> }] }]}
  value={tela}
  onChange={setTela}
>
  <PageHeader title="Equipe" subtitle="Quem tem acesso" actions={<Button variant="primary" icon={<Plus size={16} />}>Convidar</Button>} />
  <StatCard label="Pessoas" value="48" delta={4.2} />
  <Card title="Pessoas" flush>
    <Table columns={colunas} rows={pessoas} rowKey={(p) => p.id} page={pagina} pageSize={10} />
  </Card>
</AppShell>
```

O `AppShell` ocupa a altura do elemento pai, então o pai precisa ter altura (por exemplo `height: 100vh`).

## Regras de uso

- Componentes de valor são controlados: recebem `value` e `onChange`. `Select`, `Combobox`, `DatePicker`, `Switch`, `Checkbox`, `Slider` e os outros chamam `onChange` com o valor direto, não com o evento. Só `Input` e `Textarea` seguem o `onChange` do HTML.
- Rótulo, dica e erro do campo vão nas props `label`, `hint` e `error` do próprio campo. `FormField` serve para embrulhar um campo que não é do kit.
- Para formulário com validação use `useForm`: `form.field('nome')` em `Input` e `Textarea`, `form.bind('area')` nos componentes de `value` e `onChange`, e `<form onSubmit={form.submit} noValidate>`.
- `Select` para lista curta, `Combobox` para lista longa com busca, `MultiCombobox` para vários itens.
- `Modal` para uma decisão ou formulário curto, `Drawer` para detalhes ao lado da tela, `Popover` para algo pequeno preso a um botão, `Menu` para lista de ações. Todos abrem em portal no `body`.
- Pergunta de sim ou não: `if (await confirm({ title, danger: true })) ...`. Não monte um `Modal` para isso.
- Aviso rápido depois de uma ação: `toast({ title, tone: 'success' })`. Aviso que fica na tela: `Alert`.
- Estado vazio usa `EmptyState`, carregando usa `Skeleton` ou `Spinner`, botão em envio usa `loading`.
- Botão só com ícone é `IconButton` e precisa de `aria-label`.
- `ScrollHint` avisa que uma parte da página está abaixo da dobra. Use um só por página, apontando para uma parte que a pessoa pode não ver sem rolar. O ícone é o da parte para onde ele aponta: olhe o título, o cartão, a aba ou o item de menu dessa parte na própria página e repita o mesmo ícone do `lucide-react`, com `size={22}`. Se essa parte não tem ícone na página, escolha um do lucide que diga o que ela é (gráfico, tabela, lista), e só use a seta para baixo quando nada mais servir. O `label` diz o que tem embaixo, por exemplo "Gráficos mais abaixo".
- `NavTabs` é a navegação principal em pílulas, `LineTabs` são abas dentro da página, `Segmented` troca a visão de um bloco.
- Gráficos (`AreaChart`, `BarChart`, `StackedBarChart`, `SkylineChart`, `Donut`, `Gauge`, `Sparkline`, `HeatGrid`) são do kit. Não instale outra biblioteca de gráfico para o que eles já fazem. `AreaChart` pede `max`.
- Diagrama de nós ligados por linhas é `FlowDiagram`. Não instale React Flow nem escreva SVG à mão para isso. A versão em 3D é `FlowDiagram3D`, com os mesmos dados: use só quando pedirem 3D ou numa tela de destaque com espaço, porque ela carrega o three.js e o texto fica menos nítido.

## Receita: fluxo ao vivo

`FlowDiagram` mostra de onde vem e para onde vai alguma coisa agora: pedidos, mensagens, jobs, dados entre sistemas. Monte `nodes` e `links` a partir do estado que chega do servidor e passe a lista inteira a cada leitura. O kit anima a entrada, a saída e a troca de lugar.

```tsx
import { FlowDiagram, type FlowLink, type FlowNode } from '@gilmarp/ux-kit'

const nodes: FlowNode[] = [
  ...status.origens.map((o) => ({ id: o.id, column: 0, title: o.nome, text: o.ambiente, value: `${o.taxa}/s`, caption: `${o.fila} na fila`, idle: o.taxa === 0 })),
  { id: 'controle', column: 1, kind: 'hub', title: 'Controle', text: `${status.origens.length} origens`, active: status.origens.length > 0 },
  { id: 'destino', column: 2, kind: 'meter', title: 'Destino', caption: `de ${status.limite} hoje`, meter: { value: status.usado, max: status.limite, markAt: 0.8 }, tone: status.parado ? 'bad' : 'default' },
]
const links: FlowLink[] = [
  ...status.origens.map((o) => ({ from: o.id, to: 'controle', rate: o.taxa, held: status.parado })),
  { from: 'controle', to: 'destino', rate: status.taxaTotal, held: status.parado, weight: 9, label: status.parado ? 'Parado' : `${status.taxaTotal}/s` },
]

<FlowDiagram nodes={nodes} links={links} height={420} aria-label="Fluxo de envio" onNodeClick={(no) => abrir(no.id)} />
```

- `column` põe o nó na coluna, da esquerda para a direita. `kind` escolhe o desenho: `card`, `hub`, `meter`, `queue` ou `dot`.
- `id` precisa ser o mesmo entre uma leitura e outra, senão o nó sai e entra de novo em vez de deslizar.
- `rate` só precisa estar na mesma unidade em todas as ligações. O kit compara com a maior.
- O pai precisa ter largura. A altura vem da prop `height`.
- Muitas origens numa coluna não precisam de tratamento: uma coluna só de `card` com 6 ou mais vira sozinha uma grade de duas fileiras. Com mais de uns 30, junte por grupo antes de montar os `nodes`.
- Não serve para o usuário montar ou arrastar o diagrama, só para mostrar um estado.

## Estilo próprio do app

Para o layout das telas (grades, espaços, larguras) escreva CSS do app usando os tokens, assim tema e modo escuro continuam valendo:

```css
.painel { display: grid; gap: var(--bz-s-4); grid-template-columns: repeat(3, 1fr); }
.painel__nota { color: var(--bz-muted); background: var(--bz-paper); border-radius: var(--bz-r-md); }
```

- Texto: `--bz-ink`, `--bz-ink-2`, `--bz-muted`.
- Cor principal: `--bz-primary-50` até `--bz-primary-900`.
- Apoio: `--bz-coral`, `--bz-coral-soft`, `--bz-amber`, `--bz-amber-soft`, `--bz-danger`, `--bz-warning`.
- Superfícies: `--bz-bg`, `--bz-paper`, `--bz-paper-2`.
- Raio: `--bz-r-sm`, `--bz-r-md`, `--bz-r-lg`, `--bz-r-xl`, `--bz-r-pill`.
- Espaço: `--bz-s-1` (4px), `--bz-s-2`, `--bz-s-3`, `--bz-s-4` (16px), `--bz-s-5`, `--bz-s-6`, `--bz-s-8` (32px).
- Fonte: `--bz-font`.

Não escreva cor fixa (`#fff`, `black`) em tela que usa o kit, ela quebra no modo escuro. Não sobrescreva as classes `.bz-*` dos componentes; se faltar uma variação, use as props ou embrulhe o componente. `cx('a', cond && 'b')` junta classes.

## Tema, modo escuro e idioma

```tsx
import { setTheme, setMode, setLocale, ThemePicker, ModeSwitch } from '@gilmarp/ux-kit'

setTheme('vinho')    // oceano (padrão), brisa, ardosia, petroleo, vinho, grafite
setMode('auto')      // light, dark, auto
setLocale('en')      // pt-BR (padrão) ou en
```

- Tema e modo ficam guardados no navegador e valem na página toda (`data-bz-theme` e `data-bz-mode` no `<html>`). `useTheme()` e `useMode()` devolvem o valor e a função de troca. `ThemePicker` e `ModeSwitch` são os controles prontos para a tela de ajustes.
- Um trecho da página pode ter outro tema com o atributo `data-bz-theme="vinho"` no elemento.
- O idioma não fica guardado, chame `setLocale` ao abrir o app. Para outro idioma passe os textos: `setLocale('es', { close: 'Cerrar', search: 'Buscar' })`. O que faltar fica em português. As chaves estão em `lib/types/i18n.d.ts`.

## Aplicar o kit numa tela que já existe

1. Leia a tela e liste o que ela tem: botões, campos, tabela, abas, janelas, avisos.
2. Troque cada peça pelo componente do kit ([componentes.md](componentes.md)), mantendo o estado e as funções que já existem. Mude uma tela por vez.
3. Tire o CSS antigo dessas peças e as bibliotecas de interface que ficaram sem uso nessa tela. Só desinstale uma biblioteca quando nenhuma tela usar mais.
4. Ajuste os `onChange` para a assinatura do kit (valor direto, não evento).
5. Troque as cores fixas do layout pelos tokens `--bz-*`.
6. Rode a checagem de tipos e o build do projeto, e abra a tela no claro e no escuro.

Se a tela precisa de algo que o kit não tem, escreva um componente do app com os tokens e avise a pessoa, não edite o pacote em `node_modules`.
