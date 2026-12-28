import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Calendar, ModeSwitch, Spinner, ThemePicker, getLocale, getMode, getTheme, setLocale, setMode, setTheme } from '..'

const html = document.documentElement

describe('Themes and mode', () => {
  it('setTheme saves in the html and in the browser', () => {
    // the kit default is oceano
    expect(getTheme()).toBe('oceano')
    setTheme('brisa')
    expect(html.dataset.bzTheme).toBe('brisa')
    expect(localStorage.getItem('bz-theme')).toBe('brisa')
    expect(getTheme()).toBe('brisa')
    setTheme('oceano')
  })

  it('ThemePicker changes the theme and marks the chosen card', async () => {
    const user = userEvent.setup()
    render(<ThemePicker />)
    await user.click(screen.getByRole('radio', { name: /Vinho/ }))
    expect(html.dataset.bzTheme).toBe('vinho')
    expect(screen.getByRole('radio', { name: /Vinho/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Oceano/ })).toHaveAttribute('aria-checked', 'false')
    setTheme('oceano')
  })

  it('setMode saves light or dark, and auto follows the system', () => {
    setMode('dark')
    expect(html.dataset.bzMode).toBe('dark')
    expect(localStorage.getItem('bz-mode')).toBe('dark')
    setMode('auto')
    // the fake system of the test prefers light
    expect(html.dataset.bzMode).toBe('light')
    expect(getMode()).toBe('auto')
    setMode('light')
  })

  it('ModeSwitch changes the mode', async () => {
    const user = userEvent.setup()
    render(<ModeSwitch />)
    await user.click(screen.getByRole('button', { name: 'Dark' }))
    expect(html.dataset.bzMode).toBe('dark')
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
    setMode('light')
  })
})

describe('Language', () => {
  it('setLocale changes the texts and the dates of the components already on the screen', async () => {
    render(
      <>
        <Spinner />
        <Calendar value={new Date(2026, 10, 10)} onChange={() => {}} />
        <ModeSwitch />
      </>,
    )
    // the kit default is English
    expect(getLocale()).toBe('en')
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.getByText('November 2026')).toBeInTheDocument()
    const { act } = await import('@testing-library/react')
    act(() => setLocale('pt-BR'))
    expect(getLocale()).toBe('pt-BR')
    expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument()
    expect(screen.getByText('Novembro de 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Escuro' })).toBeInTheDocument()
  })

  it('takes your own texts and fills in what is missing', async () => {
    const { act } = await import('@testing-library/react')
    render(<Spinner />)
    act(() => setLocale('es', { loading: 'Cargando' }))
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument()
    act(() => setLocale('en-GB'))
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    act(() => setLocale('pt'))
    expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument()
    act(() => setLocale('fr'))
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })
})
