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
      <StickyBar show={past} lead={<b>Production</b>} home={<a href="/">Home</a>} actions={<button>Refresh</button>}>
        <span>tabs</span>
      </StickyBar>
      <StickyBarExtra>
        <small>Run 42</small>
      </StickyBarExtra>
    </>
  )
}

describe('StickyBar', () => {
  it('stays hidden until the mark leaves the window at the top', () => {
    render(<Page />)
    const bar = document.querySelector('.bz-sticky')!
    expect(bar).toHaveAttribute('aria-label', 'Page summary')
    expect(bar).not.toHaveClass('is-on')
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    // left at the bottom: still hidden
    act(() => observers[0].fire(false, 900))
    expect(bar).not.toHaveClass('is-on')
    // left at the top: it shows
    act(() => observers[0].fire(false, -20))
    expect(bar).toHaveClass('is-on')
    expect(bar).toHaveAttribute('aria-hidden', 'false')
    // while it shows, it tells the page how much space it takes
    expect(document.documentElement.style.getPropertyValue('--bz-sticky-offset')).toBe('66px')
    // back on the screen: hidden again
    act(() => observers[0].fire(true, 10))
    expect(bar).not.toHaveClass('is-on')
    expect(document.documentElement.style.getPropertyValue('--bz-sticky-offset')).toBe('')
  })

  it('is drawn in the body, outside the page container', () => {
    const { container } = render(<Page />)
    expect(container.querySelector('.bz-sticky')).toBeNull()
    expect(document.body.querySelector('.bz-sticky')).not.toBeNull()
  })

  it('StickyBarExtra puts the content inside the bar, after the lead', async () => {
    render(<Page />)
    await waitFor(() => expect(document.querySelector('.bz-sticky__extra')).toHaveTextContent('Run 42'))
    const parts = [...document.querySelector('.bz-sticky__in')!.children].map((el) => el.className)
    expect(parts).toEqual(['bz-sticky__home', 'bz-sticky__lead', 'bz-sticky__extra', 'bz-sticky__mid', 'bz-sticky__actions'])
  })
})

describe('AppShell', () => {
  const groups = [
    {
      title: 'Operation',
      items: [
        { id: 'home', label: 'Home' },
        { id: 'flights', label: 'Flights' },
        { id: 'bookings', label: 'Bookings', badge: 12 },
        { id: 'team', label: 'Team' },
        { id: 'settings', label: 'Settings' },
      ],
    },
  ]

  it('puts the menu at the top by default, with no side menu', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(
      <AppShell brand={<b>Rota</b>} groups={groups} value="flights" onChange={onChange} topbar={<i>me</i>} defaultCollapsed>
        content
      </AppShell>,
    )
    const top = container.querySelector('.bz-shell__top')!
    expect(container.querySelector('.bz-shell__side')).toBeNull()
    expect(container.querySelector('.bz-shell')).not.toHaveClass('is-collapsed')
    expect(screen.queryByRole('button', { name: 'Expand menu' })).toBeNull()
    expect(top).toHaveTextContent('Rota')
    expect(top).toHaveTextContent('me')
    expect(top.querySelectorAll('nav button')).toHaveLength(5)
    expect(top.querySelector('[aria-current="page"]')).toHaveTextContent('Flights')
    await user.click(top.querySelectorAll('nav button')[2])
    expect(onChange).toHaveBeenCalledWith('bookings')
  })

  it('scrolls with the page only when asked, and only with the menu at the top', () => {
    const shell = (props: object) => {
      const { container, unmount } = render(
        <AppShell groups={groups} value="home" onChange={() => {}} {...props}>
          content
        </AppShell>,
      )
      const page = container.querySelector('.bz-shell--page') != null
      unmount()
      return page
    }
    expect(shell({})).toBe(false)
    expect(shell({ scroll: 'page' })).toBe(true)
    expect(shell({ scroll: 'page', nav: 'side' })).toBe(false)
  })

  it('with nav side, marks the current screen, changes the screen and collapses the menu', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(
      <AppShell nav="side" groups={groups} value="flights" onChange={onChange}>
        content
      </AppShell>,
    )
    const side = container.querySelector('.bz-shell__side')!
    expect(side.querySelector('[aria-current="page"]')).toHaveTextContent('Flights')
    await user.click(side.querySelectorAll('button')[2])
    expect(onChange).toHaveBeenCalledWith('bookings')
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    expect(container.querySelector('.bz-shell')).toHaveClass('is-collapsed')
    expect(screen.getByRole('button', { name: 'Expand menu' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('with notch, the bar at the bottom has the notch and the round button on the current screen', () => {
    const shell = (value: string, props: object = { notch: true }) =>
      render(
        <AppShell groups={groups} value={value} onChange={() => {}} {...props}>
          content
        </AppShell>,
      ).container.querySelector('.bz-shell__bottom')!
    const on = (bar: Element) => [...bar.querySelectorAll('.bz-shell__tab')].findIndex((tab) => tab.classList.contains('is-on'))

    // the plain bar has none of it
    const plain = shell('flights', {})
    expect(plain).not.toHaveClass('bz-shell__bottom--notch')
    expect(plain.querySelector('.bz-notch__fab')).toBeNull()
    expect(on(plain)).toBe(-1)

    const bar = shell('flights')
    expect(bar).toHaveClass('bz-shell__bottom--notch')
    expect(bar.querySelector('.bz-notch path')).not.toBeNull()
    // the drawing is only for the eyes, the tabs are still the five buttons
    expect(bar.querySelector('.bz-notch__fab')).toHaveAttribute('aria-hidden', 'true')
    expect(bar.querySelectorAll('button')).toHaveLength(5)
    expect(bar.querySelectorAll('.bz-notch__fab > span')).toHaveLength(5)
    expect(on(bar)).toBe(1)
    expect(bar.querySelectorAll('.bz-notch__fab > span')[1]).toHaveClass('is-on')
    // a screen that is inside More puts the button on More
    expect(on(shell('settings'))).toBe(4)
    // a screen that is not in the menu has no button
    expect(on(shell('other'))).toBe(-1)
  })

  it('with notch, the menu at the top has the button with the icon and the name of the current screen', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container, rerender } = render(
      <AppShell notch groups={groups} value="bookings" onChange={onChange}>
        content
      </AppShell>,
    )
    const tabs = container.querySelector('.bz-shell__tabs')!
    expect(tabs).toHaveClass('bz-shell__tabs--notch')
    expect(tabs.querySelector('.bz-notch path')).not.toBeNull()
    // the menu is still the same five buttons
    expect(tabs.querySelectorAll('button')).toHaveLength(5)
    expect(tabs.querySelector('[aria-current="page"]')).toHaveTextContent('Bookings')
    const fab = tabs.querySelector('.bz-notch__fab')!
    expect(fab).toHaveAttribute('aria-hidden', 'true')
    expect(fab.querySelectorAll(':scope > span')).toHaveLength(5)
    expect(fab.querySelector('.is-on')).toHaveTextContent('Bookings12')
    await user.click(tabs.querySelectorAll('button')[0])
    expect(onChange).toHaveBeenCalledWith('home')
    // jsdom has no layout, so the button goes straight to the new screen
    rerender(
      <AppShell notch groups={groups} value="home" onChange={onChange}>
        content
      </AppShell>,
    )
    expect(fab.querySelector('.is-on')).toHaveTextContent('Home')
  })

  it('the notch is not for the side menu, only for its bar at the bottom', () => {
    const { container } = render(
      <AppShell notch nav="side" groups={groups} value="home" onChange={() => {}}>
        content
      </AppShell>,
    )
    expect(container.querySelector('.bz-shell__side .bz-notch')).toBeNull()
    expect(container.querySelector('.bz-shell__bottom')).toHaveClass('bz-shell__bottom--notch')
  })

  it('the bottom bar shows four items and the rest goes in More', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { container } = render(
      <AppShell groups={groups} value="flights" onChange={onChange}>
        content
      </AppShell>,
    )
    const bottom = container.querySelector('.bz-shell__bottom')!
    expect(bottom.querySelectorAll('button')).toHaveLength(5)
    await user.click(bottom.querySelectorAll('button')[4])
    const sheet = container.querySelector('.bz-shell__sheet')!
    await user.click([...sheet.querySelectorAll('button')].find((b) => b.textContent === 'Settings')!)
    expect(onChange).toHaveBeenCalledWith('settings')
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
      <ScrollHint target={target} label="Charts further down" icon={<i>g</i>} delay={100} fadeDistance={200} side={side} ready={ready} />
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

  it('shows after the wait, goes up and fades with the scroll, and does not come back', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      render(<HintPage side="left" />)
      expect(hint()).toBeNull()
      act(() => void vi.advanceTimersByTime(100))
      expect(hint()).toHaveAttribute('aria-label', 'Charts further down')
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

  it('does not show if the person scrolls before', () => {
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

  it('does not show if the part is already in the window', () => {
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

  it('waits for the page to finish loading, and the wait counts again after that', () => {
    vi.useFakeTimers()
    try {
      scrollTo(0)
      const { rerender } = render(<HintPage loading />)
      act(() => void vi.advanceTimersByTime(5000))
      expect(hint()).toBeNull()
      rerender(<HintPage />)
      // it saw that the loading ended, but it still waits the `delay` again
      act(() => void vi.advanceTimersByTime(150))
      expect(hint()).toBeNull()
      act(() => void vi.advanceTimersByTime(100))
      expect(hint()).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('with ready false waits for the app, and gives up if the page never gets ready', () => {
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

  it('a click scrolls to the part', () => {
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
