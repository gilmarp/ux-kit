import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar, ModeSwitch, Spinner, ThemePicker, getLocale, getMode, getTheme, setLocale, setMode, setTheme } from '..'

const html = document.documentElement

describe('Temas e modo', () => {
  it('setTheme grava no html e no navegador', () => {
    // o padrão do kit é o oceano
    expect(getTheme()).toBe('oceano')
    setTheme('brisa')
    expect(html.dataset.bzTheme).toBe('brisa')
    expect(localStorage.getItem('bz-theme')).toBe('brisa')
    expect(getTheme()).toBe('brisa')
    setTheme('oceano')
  })

  it('ThemePicker troca o tema e marca o cartão escolhido', async () => {
    const user = userEvent.setup()
    render(<ThemePicker />)
    await user.click(screen.getByRole('radio', { name: /Vinho/ }))
    expect(html.dataset.bzTheme).toBe('vinho')
    expect(screen.getByRole('radio', { name: /Vinho/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Oceano/ })).toHaveAttribute('aria-checked', 'false')
    setTheme('oceano')
  })

  it('setMode grava claro ou escuro, e o automático segue o sistema', () => {
    setMode('dark')
    expect(html.dataset.bzMode).toBe('dark')
    expect(localStorage.getItem('bz-mode')).toBe('dark')
    setMode('auto')
    // o sistema de mentira do teste prefere claro
    expect(html.dataset.bzMode).toBe('light')
    expect(getMode()).toBe('auto')
    setMode('light')
  })

  it('ModeSwitch troca o modo', async () => {
    const user = userEvent.setup()
    render(<ModeSwitch />)
    await user.click(screen.getByRole('button', { name: 'Escuro' }))
    expect(html.dataset.bzMode).toBe('dark')
    expect(screen.getByRole('button', { name: 'Escuro' })).toHaveAttribute('aria-pressed', 'true')
    setMode('light')
  })
})

describe('Idioma', () => {
  it('setLocale troca os textos e as datas dos componentes já na tela', async () => {
    render(
      <>
        <Spinner />
        <Calendar value={new Date(2026, 10, 10)} onChange={() => {}} />
        <ModeSwitch />
      </>,
    )
    expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument()
    expect(screen.getByText('Novembro de 2026')).toBeInTheDocument()
    const { act } = await import('@testing-library/react')
    act(() => setLocale('en'))
    expect(getLocale()).toBe('en')
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.getByText('November 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dark' })).toBeInTheDocument()
  })

  it('aceita textos próprios e completa o que falta', async () => {
    const { act } = await import('@testing-library/react')
    render(<Spinner />)
    act(() => setLocale('es', { loading: 'Cargando' }))
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument()
    act(() => setLocale('en-GB'))
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })
})
