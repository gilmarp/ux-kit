import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppShell, StickyBar, StickyBarExtra, useScrolledPast } from '..'
import { observers } from './setup'

function Page() {
  const { ref, past } = useScrolledPast()
  return (
    <>
      <div ref={ref} className="bz-sticky__mark" />
      <StickyBar show={past} lead={<b>Produção</b>} home={<a href="/">Início</a>} actions={<button>Atualizar</button>}>
        <span>abas</span>
      </StickyBar>
      <StickyBarExtra>
        <small>Execução 42</small>
      </StickyBarExtra>
    </>
  )
}

describe('StickyBar', () => {
  it('fica escondida até o marco sair por cima da janela', () => {
    render(<Page />)
    const bar = document.querySelector('.bz-sticky')!
    expect(bar).toHaveAttribute('aria-label', 'Resumo da página')
    expect(bar).not.toHaveClass('is-on')
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    // saiu por baixo: continua escondida
    act(() => observers[0].fire(false, 900))
    expect(bar).not.toHaveClass('is-on')
    // saiu por cima: aparece
    act(() => observers[0].fire(false, -20))
    expect(bar).toHaveClass('is-on')
    expect(bar).toHaveAttribute('aria-hidden', 'false')
    // enquanto aparece, avisa a página do espaço que ocupa
    expect(document.documentElement.style.getPropertyValue('--bz-sticky-offset')).toBe('66px')
    // voltou para a tela: some de novo
    act(() => observers[0].fire(true, 10))
    expect(bar).not.toHaveClass('is-on')
    expect(document.documentElement.style.getPropertyValue('--bz-sticky-offset')).toBe('')
  })

  it('é desenhada no body, fora do contêiner da página', () => {
    const { container } = render(<Page />)
    expect(container.querySelector('.bz-sticky')).toBeNull()
    expect(document.body.querySelector('.bz-sticky')).not.toBeNull()
  })

  it('StickyBarExtra põe o conteúdo dentro da barra, depois do lead', async () => {
    render(<Page />)
    await waitFor(() => expect(document.querySelector('.bz-sticky__extra')).toHaveTextContent('Execução 42'))
    const parts = [...document.querySelector('.bz-sticky__in')!.children].map((el) => el.className)
    expect(parts).toEqual(['bz-sticky__home', 'bz-sticky__lead', 'bz-sticky__extra', 'bz-sticky__mid', 'bz-sticky__actions'])
  })
})

describe('AppShell', () => {
  const groups = [
    {
      title: 'Operação',
      items: [
        { id: 'inicio', label: 'Início' },
        { id: 'voos', label: 'Voos' },
        { id: 'reservas', label: 'Reservas', badge: 12 },
        { id: 'equipe', label: 'Equipe' },
        { id: 'ajustes', label: 'Ajustes' },
      ],
    },
  ]

  it('marca a tela atual, troca de tela e recolhe o menu', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(
      <AppShell groups={groups} value="voos" onChange={onChange}>
        conteúdo
      </AppShell>,
    )
    const side = container.querySelector('.bz-shell__side')!
    expect(side.querySelector('[aria-current="page"]')).toHaveTextContent('Voos')
    await user.click(side.querySelectorAll('button')[2])
    expect(onChange).toHaveBeenCalledWith('reservas')
    await user.click(screen.getByRole('button', { name: 'Recolher menu' }))
    expect(container.querySelector('.bz-shell')).toHaveClass('is-collapsed')
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('a barra de baixo mostra quatro itens e o resto fica em Mais', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(
      <AppShell groups={groups} value="voos" onChange={onChange}>
        conteúdo
      </AppShell>,
    )
    const bottom = container.querySelector('.bz-shell__bottom')!
    expect(bottom.querySelectorAll('button')).toHaveLength(5)
    await user.click(bottom.querySelectorAll('button')[4])
    const sheet = container.querySelector('.bz-shell__sheet')!
    await user.click([...sheet.querySelectorAll('button')].find((b) => b.textContent === 'Ajustes')!)
    expect(onChange).toHaveBeenCalledWith('ajustes')
    expect(container.querySelector('.bz-shell__sheet')).toBeNull()
  })
})
