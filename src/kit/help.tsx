import { useState, type ReactNode } from 'react'
import { CircleHelp } from 'lucide-react'
import { IconButton } from './components'
import { useText } from './i18n'
import { Accordion } from './navigation'
import { Drawer, Tooltip } from './overlays'

export type HelpSection = { id: string; title: ReactNode; content: ReactNode }

/**
 * Screen help: a round button with a question mark that opens a drawer at the side, to read with the screen in view.
 * The sections open and close, and the first one is already open. `children` comes before the sections.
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
  /** Text of the tooltip and of the screen reader. The default comes from the kit language. */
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

/** List of term and description, to explain columns, states and short names. */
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

/** List of topics. */
export function HelpTopics({ items }: { items: ReactNode[] }) {
  return (
    <ul className="bz-help__topics">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

/** An example: the badge (or another piece of the screen) on one side and what it means on the other. */
export function HelpExample({ badge, children }: { badge: ReactNode; children: ReactNode }) {
  return (
    <div className="bz-help__example">
      <span className="bz-help__badge">{badge}</span>
      <p>{children}</p>
    </div>
  )
}
