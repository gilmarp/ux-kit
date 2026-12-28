import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, CommandPalette, ConfirmProvider, DatePicker, Drawer, HelpDrawer, HelpTerms, HelpTopics, Menu, Modal, Popover, ToastProvider, Tooltip, useConfirm, useHotkey, useToast, type Command } from '..'

function ModalDemo({ size }: { size?: 'full' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Invite" size={size} footer={<Button onClick={() => setOpen(false)}>Send</Button>}>
        <input aria-label="Name" />
      </Modal>
    </>
  )
}

describe('Modal and Drawer', () => {
  it('opens with a title, closes with Esc and gives the focus back', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await user.click(opener)
    expect(screen.getByRole('dialog', { name: 'Invite' })).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
    expect(opener).toHaveFocus()
  })

  it('closes with the close button and with a click on the background', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(document.querySelector('.bz-overlay')!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the focus inside the window', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog')
    for (let i = 0; i < 6; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('takes the full size', async () => {
    const user = userEvent.setup()
    render(<ModalDemo size="full" />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('dialog')).toHaveClass('bz-modal--full')
  })

  it('Drawer opens as a dialog and closes with Esc', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} title="Details">
        content
      </Drawer>,
    )
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Menu, Popover and Tooltip', () => {
  it('Menu opens, runs the action and closes', async () => {
    const user = userEvent.setup()
    const edit = vi.fn()
    render(
      <Menu
        trigger={<button type="button">Actions</button>}
        items={[
          { id: 'edit', label: 'Edit', onSelect: edit },
          { id: 'del', label: 'Delete', danger: true },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))
    expect(edit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('Menu closes on a click outside', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Menu trigger={<button type="button">Actions</button>} items={[{ id: 'a', label: 'Edit' }]} />
        <p>outside</p>
      </>,
    )
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(screen.getByText('outside'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('Popover gives the close function to the content', async () => {
    const user = userEvent.setup()
    render(<Popover trigger={<button type="button">Filters</button>}>{(close) => <button onClick={close}>Apply</button>}</Popover>)
    await user.click(screen.getByRole('button', { name: 'Filters' }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument()
  })

  it('Tooltip shows on focus and goes away on blur', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label="Copy code">
        <button type="button">Copy</button>
      </Tooltip>,
    )
    await user.tab()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Copy code')
    await user.tab()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})

describe('Toast', () => {
  function Demo({ onUndo }: { onUndo: () => void }) {
    const toast = useToast()
    return <Button onClick={() => toast({ title: 'Booking saved', text: 'All good', duration: 1000, action: { label: 'Undo', onClick: onUndo } })}>Save</Button>
  }

  it('shows the toast, runs the action and goes away after the time', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const undo = vi.fn()
    render(
      <ToastProvider>
        <Demo onUndo={undo} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Booking saved')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.queryByText('Booking saved')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('useToast tells when the ToastProvider is missing', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Demo onUndo={() => {}} />)).toThrow(/ToastProvider/)
    quiet.mockRestore()
  })
})

describe('useConfirm', () => {
  function Demo({ onAnswer }: { onAnswer: (ok: boolean) => void }) {
    const confirm = useConfirm()
    return <Button onClick={async () => onAnswer(await confirm({ title: 'Delete the booking?', confirmLabel: 'Delete', danger: true }))}>Erase</Button>
  }
  const setup = (onAnswer: (ok: boolean) => void) =>
    render(
      <ConfirmProvider>
        <Demo onAnswer={onAnswer} />
      </ConfirmProvider>,
    )

  it('returns true on confirm', async () => {
    const user = userEvent.setup()
    const answer = vi.fn()
    setup(answer)
    await user.click(screen.getByRole('button', { name: 'Erase' }))
    expect(screen.getByRole('dialog', { name: 'Delete the booking?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(answer).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('returns false on cancel or Esc', async () => {
    const user = userEvent.setup()
    const answer = vi.fn()
    setup(answer)
    await user.click(screen.getByRole('button', { name: 'Erase' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Erase' }))
    await user.keyboard('{Escape}')
    expect(answer.mock.calls).toEqual([[false], [false]])
  })
})

describe('CommandPalette and useHotkey', () => {
  function Demo({ commands }: { commands: Command[] }) {
    const [open, setOpen] = useState(false)
    useHotkey('mod+k', () => setOpen(true))
    return <CommandPalette open={open} onClose={() => setOpen(false)} commands={commands} />
  }

  it('opens with the shortcut, filters, runs with Enter and closes', async () => {
    const user = userEvent.setup()
    const voos = vi.fn()
    const receita = vi.fn()
    render(
      <Demo
        commands={[
          { id: 'flights', label: 'Flights', group: 'Screens', onSelect: voos },
          { id: 'revenue', label: 'Revenue', group: 'Screens', keywords: 'money', onSelect: receita },
        ]}
      />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('combobox')).toHaveFocus()
    await user.keyboard('money')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('{Enter}')
    expect(receita).toHaveBeenCalledTimes(1)
    expect(voos).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('moves with the arrow keys and wraps around the list', async () => {
    const user = userEvent.setup()
    const a = vi.fn()
    const b = vi.fn()
    render(
      <Demo
        commands={[
          { id: 'a', label: 'Flights', onSelect: a },
          { id: 'b', label: 'Hotels', onSelect: b },
        ]}
      />,
    )
    await user.keyboard('{Control>}k{/Control}{ArrowUp}{Enter}')
    expect(b).toHaveBeenCalledTimes(1)
  })
})

describe('Popup inside a popup', () => {
  it('a click on the inner popup does not close the outer one', async () => {
    const user = userEvent.setup()
    function Demo() {
      const [date, setDate] = useState<Date | null>(null)
      return (
        <Popover trigger={<Button>Period</Button>}>
          <DatePicker label="From" value={date} onChange={setDate} />
        </Popover>
      )
    }
    render(<Demo />)
    await user.click(screen.getByRole('button', { name: 'Period' }))
    await user.click(screen.getByRole('button', { name: /^From:/ }))
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('button', { name: 'Next month' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^From:/ })).toBeInTheDocument()
    // picking a day closes only the calendar
    await user.click(screen.getByText('15'))
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^From:/ })).toBeInTheDocument()
    // a click outside closes everything
    await user.click(document.body)
    expect(screen.queryByRole('button', { name: /^From:/ })).not.toBeInTheDocument()
  })
})

describe('HelpDrawer', () => {
  it('opens the drawer with the first section open', async () => {
    const user = userEvent.setup()
    render(
      <HelpDrawer
        title="How to read"
        sections={[
          { id: 'a', title: 'Columns', content: <HelpTerms items={[{ term: 'Load factor', text: 'Seats sold' }]} /> },
          { id: 'b', title: 'Tips', content: <HelpTopics items={['Click the row']} /> },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'How to read this screen' }))
    expect(screen.getByRole('dialog', { name: 'How to read' })).toBeInTheDocument()
    expect(screen.getByText('Seats sold')).toBeVisible()
    expect(screen.getByText('Click the row')).not.toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Tips' }))
    expect(screen.getByText('Click the row')).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
