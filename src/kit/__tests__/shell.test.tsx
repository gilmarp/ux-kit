import { useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppShell, ScrollHint, Skeleton, StickyBar, StickyBarExtra, useScrolledPast } from '..'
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

function HintPage({ top = 2000, side, ready, loading }: { top?: number; side?: 'left'; ready?: boolean; loading?: boolean }) {
  const target = useRef<HTMLDivElement | null>(null)
  return (
    <>
      <div
        ref={(el) => {
          target.current = el
          if (el) el.getBoundingClientRect = () => ({ top }) as DOMRect
        }}
      />
      {loading && <Skeleton />}
      <ScrollHint target={target} label="Gráficos mais abaixo" icon={<i>g</i>} delay={100} fadeDistance={200} side={side} ready={ready} />
    </>
  )
}

describe('ScrollHint', () => {
  const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
  }
  const hint = () => document.querySelector<HTMLElement>('.bz-scrollhint')

  it('aparece depois da espera, sobe e some com a rolagem, e não volta', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      render(<HintPage side="left" />)
      expect(hint()).toBeNull()
      act(() => void vi.advanceTimersByTime(100))
      expect(hint()).toHaveAttribute('aria-label', 'Gráficos mais abaixo')
      expect(hint()).toHaveClass('bz-scrollhint--left')
      scrollTo(50)
      expect(hint()!.style.getPropertyValue('--bz-scrollhint-rise')).toBe('-50px')
      expect(hint()!.style.getPropertyValue('--bz-scrollhint-fade')).toBe('0.75')
      scrollTo(200)
      expect(hint()).toBeNull()
      scrollTo(0)
      act(() => void vi.advanceTimersByTime(20000))
      expect(hint()).toBeNull()
    } finally {
      vi.useRealTimers()
      scrollTo(0)
    }
  })

  it('não aparece se a pessoa rolar antes', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      render(<HintPage />)
      scrollTo(40)
      scrollTo(0)
      act(() => void vi.advanceTimersByTime(20000))
      expect(hint()).toBeNull()
    } finally {
      vi.useRealTimers()
      scrollTo(0)
    }
  })

  it('não aparece se a parte já está na janela', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      render(<HintPage top={300} />)
      act(() => void vi.advanceTimersByTime(20000))
      expect(hint()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('espera a página terminar de carregar, e a espera conta de novo depois', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      const { rerender } = render(<HintPage loading />)
      act(() => void vi.advanceTimersByTime(5000))
      expect(hint()).toBeNull()
      rerender(<HintPage />)
      // viu que acabou de carregar, mas ainda espera o `delay` de novo
      act(() => void vi.advanceTimersByTime(150))
      expect(hint()).toBeNull()
      act(() => void vi.advanceTimersByTime(100))
      expect(hint()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('com ready false espera o app, e desiste se a página nunca fica pronta', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      const { rerender, unmount } = render(<HintPage ready={false} />)
      act(() => void vi.advanceTimersByTime(3000))
      expect(hint()).toBeNull()
      rerender(<HintPage ready />)
      act(() => void vi.advanceTimersByTime(600))
      expect(hint()).not.toBeNull()
      unmount()

      const late = render(<HintPage ready={false} />)
      act(() => void vi.advanceTimersByTime(60000))
      late.rerender(<HintPage ready />)
      act(() => void vi.advanceTimersByTime(60000))
      expect(hint()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('o clique rola até a parte', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      const spy = vi.spyOn(Element.prototype, 'scrollIntoView')
      render(<HintPage />)
      act(() => void vi.advanceTimersByTime(100))
      act(() => hint()!.click())
      expect(spy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
      spy.mockRestore()
    } finally {
      vi.useRealTimers()
    }
  })
})
