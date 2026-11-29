import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button, CommandPalette, ConfirmProvider, DatePicker, Drawer, HelpDrawer, HelpTerms, HelpTopics, Menu, Modal, Popover, ToastProvider, Tooltip, useConfirm, useHotkey, useToast, type Command } from '..'

function ModalDemo({ size }: { size?: 'full' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Convidar" size={size} footer={<Button onClick={() => setOpen(false)}>Enviar</Button>}>
        <input aria-label="Nome" />
      </Modal>
    </>
  )
}

describe('Modal e Drawer', () => {
  it('abre com título, fecha com Esc e devolve o foco', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    await user.click(opener)
    expect(screen.getByRole('dialog', { name: 'Convidar' })).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
    expect(opener).toHaveFocus()
  })

  it('fecha no botão de fechar e ao clicar no fundo', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.click(document.querySelector('.bz-overlay')!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('prende o foco dentro da janela', async () => {
    const user = userEvent.setup()
    render(<ModalDemo />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    const dialog = screen.getByRole('dialog')
    for (let i = 0; i < 6; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('aceita o tamanho full', async () => {
    const user = userEvent.setup()
    render(<ModalDemo size="full" />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('dialog')).toHaveClass('bz-modal--full')
  })

  it('Drawer abre como janela e fecha com Esc', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} title="Detalhes">
        conteúdo
      </Drawer>,
    )
    expect(screen.getByRole('dialog', { name: 'Detalhes' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Menu, Popover e Tooltip', () => {
  it('Menu abre, roda a ação e fecha', async () => {
    const user = userEvent.setup()
    const edit = vi.fn()
    render(
      <Menu
        trigger={<button type="button">Ações</button>}
        items={[
          { id: 'edit', label: 'Editar', onSelect: edit },
          { id: 'del', label: 'Excluir', danger: true },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Ações' }))
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }))
    expect(edit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('Menu fecha ao clicar fora', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Menu trigger={<button type="button">Ações</button>} items={[{ id: 'a', label: 'Editar' }]} />
        <p>fora</p>
      </>,
    )
    await user.click(screen.getByRole('button', { name: 'Ações' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(screen.getByText('fora'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('Popover entrega a função de fechar para o conteúdo', async () => {
    const user = userEvent.setup()
    render(<Popover trigger={<button type="button">Filtros</button>}>{(close) => <button onClick={close}>Aplicar</button>}</Popover>)
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(screen.queryByRole('button', { name: 'Aplicar' })).not.toBeInTheDocument()
  })

  it('Tooltip aparece no foco e some ao sair', async () => {
    const user = userEvent.setup()
    render(
      <Tooltip label="Copiar código">
        <button type="button">Copiar</button>
      </Tooltip>,
    )
    await user.tab()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Copiar código')
    await user.tab()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})

describe('Toast', () => {
  function Demo({ onUndo }: { onUndo: () => void }) {
    const toast = useToast()
    return <Button onClick={() => toast({ title: 'Reserva salva', text: 'Tudo certo', duration: 1000, action: { label: 'Desfazer', onClick: onUndo } })}>Salvar</Button>
  }

  it('mostra o aviso, roda a ação e some depois do tempo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const undo = vi.fn()
    render(
      <ToastProvider>
        <Demo onUndo={undo} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(screen.getByText('Reserva salva')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(undo).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.queryByText('Reserva salva')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('useToast avisa quando falta o ToastProvider', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Demo onUndo={() => {}} />)).toThrow(/ToastProvider/)
    quiet.mockRestore()
  })
})

describe('useConfirm', () => {
  function Demo({ onAnswer }: { onAnswer: (ok: boolean) => void }) {
    const confirm = useConfirm()
    return <Button onClick={async () => onAnswer(await confirm({ title: 'Excluir a reserva?', confirmLabel: 'Excluir', danger: true }))}>Apagar</Button>
  }
  const setup = (onAnswer: (ok: boolean) => void) =>
    render(
      <ConfirmProvider>
        <Demo onAnswer={onAnswer} />
      </ConfirmProvider>,
    )

  it('devolve true ao confirmar', async () => {
    const user = userEvent.setup()
    const answer = vi.fn()
    setup(answer)
    await user.click(screen.getByRole('button', { name: 'Apagar' }))
    expect(screen.getByRole('dialog', { name: 'Excluir a reserva?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(answer).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('devolve false ao cancelar ou apertar Esc', async () => {
    const user = userEvent.setup()
    const answer = vi.fn()
    setup(answer)
    await user.click(screen.getByRole('button', { name: 'Apagar' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    await user.click(screen.getByRole('button', { name: 'Apagar' }))
    await user.keyboard('{Escape}')
    expect(answer.mock.calls).toEqual([[false], [false]])
  })
})

describe('CommandPalette e useHotkey', () => {
  function Demo({ commands }: { commands: Command[] }) {
    const [open, setOpen] = useState(false)
    useHotkey('mod+k', () => setOpen(true))
    return <CommandPalette open={open} onClose={() => setOpen(false)} commands={commands} />
  }

  it('abre no atalho, filtra, roda com Enter e fecha', async () => {
    const user = userEvent.setup()
    const voos = vi.fn()
    const receita = vi.fn()
    render(
      <Demo
        commands={[
          { id: 'voos', label: 'Voos', group: 'Telas', onSelect: voos },
          { id: 'receita', label: 'Receita', group: 'Telas', keywords: 'dinheiro', onSelect: receita },
        ]}
      />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.keyboard('{Control>}k{/Control}')
    expect(screen.getByRole('combobox')).toHaveFocus()
    await user.keyboard('dinheiro')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('{Enter}')
    expect(receita).toHaveBeenCalledTimes(1)
    expect(voos).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('anda com as setas e dá a volta na lista', async () => {
    const user = userEvent.setup()
    const a = vi.fn()
    const b = vi.fn()
    render(
      <Demo
        commands={[
          { id: 'a', label: 'Voos', onSelect: a },
          { id: 'b', label: 'Hotéis', onSelect: b },
        ]}
      />,
    )
    await user.keyboard('{Control>}k{/Control}{ArrowUp}{Enter}')
    expect(b).toHaveBeenCalledTimes(1)
  })
})

describe('Popup dentro de popup', () => {
  it('clicar no popup de dentro não fecha o de fora', async () => {
    const user = userEvent.setup()
    function Demo() {
      const [date, setDate] = useState<Date | null>(null)
      return (
        <Popover trigger={<Button>Período</Button>}>
          <DatePicker label="De" value={date} onChange={setDate} />
        </Popover>
      )
    }
    render(<Demo />)
    await user.click(screen.getByRole('button', { name: 'Período' }))
    await user.click(screen.getByRole('button', { name: /^De:/ }))
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }))
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^De:/ })).toBeInTheDocument()
    // escolher um dia fecha só o calendário
    await user.click(screen.getByText('15'))
    expect(screen.queryByRole('button', { name: 'Próximo mês' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^De:/ })).toBeInTheDocument()
    // clicar fora fecha tudo
    await user.click(document.body)
    expect(screen.queryByRole('button', { name: /^De:/ })).not.toBeInTheDocument()
  })
})

describe('HelpDrawer', () => {
  it('abre a gaveta com a primeira seção aberta', async () => {
    const user = userEvent.setup()
    render(
      <HelpDrawer
        title="Como ler"
        sections={[
          { id: 'a', title: 'Colunas', content: <HelpTerms items={[{ term: 'Ocupação', text: 'Assentos vendidos' }]} /> },
          { id: 'b', title: 'Dicas', content: <HelpTopics items={['Clique na linha']} /> },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Como ler esta tela' }))
    expect(screen.getByRole('dialog', { name: 'Como ler' })).toBeInTheDocument()
    expect(screen.getByText('Assentos vendidos')).toBeVisible()
    expect(screen.getByText('Clique na linha')).not.toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Dicas' }))
    expect(screen.getByText('Clique na linha')).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
