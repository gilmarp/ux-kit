import { useState, type ReactNode } from 'react'
import { CircleHelp } from 'lucide-react'
import { IconButton } from './components'
import { useText } from './i18n'
import { Accordion } from './navigation'
import { Drawer, Tooltip } from './overlays'

export type HelpSection = { id: string; title: ReactNode; content: ReactNode }

/**
 * Ajuda de tela: um botão redondo com interrogação que abre uma gaveta ao lado, para ler com a tela à vista.
 * As seções abrem e fecham, e a primeira já vem aberta. `children` aparece antes das seções.
 */
export function HelpDrawer({
  title,
  subtitle,
  sections = [],
  children,
  width = 620,
  label,
}: {
  title: ReactNode
  subtitle?: ReactNode
  sections?: HelpSection[]
  children?: ReactNode
  width?: number
  /** Texto da dica e do leitor de tela. O padrão vem do idioma do kit. */
  label?: string
}) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const text = label ?? t.helpScreen
  return (
    <>
      <Tooltip label={text}>
        <IconButton aria-label={text} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <CircleHelp size={18} />
        </IconButton>
      </Tooltip>
      <Drawer open={open} onClose={() => setOpen(false)} title={title} subtitle={subtitle} width={width}>
        <div className="bz-help">
          {children}
          {sections.length > 0 && <Accordion items={sections} multiple defaultOpen={[sections[0].id]} />}
        </div>
      </Drawer>
    </>
  )
}

/** Lista de termo e descrição, para explicar colunas, estados e siglas. */
export function HelpTerms({ items }: { items: { term: ReactNode; text: ReactNode }[] }) {
  return (
    <dl className="bz-help__terms">
      {items.map((it, i) => (
        <div key={i}>
          <dt>{it.term}</dt>
          <dd>{it.text}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Lista de tópicos. */
export function HelpTopics({ items }: { items: ReactNode[] }) {
  return (
    <ul className="bz-help__topics">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

/** Um exemplo: a etiqueta (ou outro pedaço da tela) de um lado e o que ela quer dizer do outro. */
export function HelpExample({ badge, children }: { badge: ReactNode; children: ReactNode }) {
  return (
    <div className="bz-help__example">
      <span className="bz-help__badge">{badge}</span>
      <p>{children}</p>
    </div>
  )
}
