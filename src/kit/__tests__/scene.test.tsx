import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LiveScene, setMode, type SceneBase } from '..'

type State = { n: number }
type Extra = { detail: (id: string) => string; size: number }

// a scene that draws nothing and keeps what it got
function fake() {
  const seen = { states: [] as State[], nights: [] as boolean[], stops: 0, options: null as (SceneBase & Extra) | null }
  const mount = vi.fn((_canvas: HTMLCanvasElement, options: SceneBase & Extra) => {
    seen.options = options
    return { update: (s: State) => void seen.states.push(s), night: (on: boolean) => void seen.nights.push(on), stop: () => void seen.stops++ }
  })
  return { seen, mount, load: () => Promise.resolve(mount) }
}
// the place of the scene comes near the screen when the test says it
let near = true
let arrive: (() => void)[] = []
beforeEach(() => {
  near = true
  arrive = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private tell: (seen: { isIntersecting: boolean }[]) => void) {}
      observe() {
        if (near) this.tell([{ isIntersecting: true }])
        else arrive.push(() => this.tell([{ isIntersecting: true }]))
      }
      disconnect() {}
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

const options = { detail: (id: string) => id, size: 3 }

describe('LiveScene', () => {
  it('starts the scene with the state, and gives it each new one without starting again', async () => {
    const { seen, mount, load } = fake()
    const view = render(<LiveScene load={load} state={{ n: 1 }} label="One" options={options} />)
    await waitFor(() => expect(seen.states).toEqual([{ n: 1 }]))
    view.rerender(<LiveScene load={load} state={{ n: 2 }} label="Two" options={options} />)
    expect(seen.states).toEqual([{ n: 1 }, { n: 2 }])
    expect(mount).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('img', { name: 'Two' })).toBeInTheDocument()
  })

  it('loads only when its place comes near the screen', async () => {
    near = false
    const { mount, load } = fake()
    const loading = vi.fn(load)
    render(<LiveScene load={loading} state={{ n: 1 }} label="One" options={options} />)
    await act(async () => {})
    expect(loading).not.toHaveBeenCalled()
    expect(document.querySelector('.bz-skel, [aria-busy="true"]')).toBeNull()
    await act(async () => arrive.forEach((go) => go()))
    await waitFor(() => expect(mount).toHaveBeenCalledTimes(1))
  })

  it('the scene calls the last function of the options', async () => {
    const { seen, load } = fake()
    const view = render(<LiveScene load={load} state={{ n: 1 }} label="One" options={options} />)
    await waitFor(() => expect(seen.options).not.toBeNull())
    expect(seen.options!.size).toBe(3)
    view.rerender(<LiveScene load={load} state={{ n: 1 }} label="One" options={{ ...options, detail: () => 'new' }} />)
    expect(seen.options!.detail('a')).toBe('new')
  })

  it('follows the dark mode of the page', async () => {
    const { seen, load } = fake()
    render(<LiveScene load={load} state={{ n: 1 }} label="One" options={options} />)
    await waitFor(() => expect(seen.states).toHaveLength(1))
    expect(seen.options!.night).toBe(false)
    act(() => setMode('dark'))
    await waitFor(() => expect(seen.nights[seen.nights.length - 1]).toBe(true))
    act(() => setMode('light'))
    await waitFor(() => expect(seen.nights[seen.nights.length - 1]).toBe(false))
  })

  it('hides the notes while a detail is open', async () => {
    const { seen, load } = fake()
    render(<LiveScene load={load} state={{ n: 1 }} label="One" options={options} notes="Near the limit" />)
    await waitFor(() => expect(seen.options).not.toBeNull())
    expect(screen.getByText('Near the limit')).toBeInTheDocument()
    act(() => seen.options!.onFocus(true))
    expect(screen.queryByText('Near the limit')).toBeNull()
  })

  it('stops the scene on unmount, also when it was still loading', async () => {
    const one = fake()
    const view = render(<LiveScene load={one.load} state={{ n: 1 }} label="One" options={options} />)
    await waitFor(() => expect(one.seen.states).toHaveLength(1))
    view.unmount()
    expect(one.seen.stops).toBe(1)
    const two = fake()
    render(<LiveScene load={two.load} state={{ n: 1 }} label="One" options={options} />).unmount()
    await act(async () => {})
    expect(two.mount).not.toHaveBeenCalled()
  })

  it('says it when the scene does not start, and a small one shows nothing', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    const load = () => Promise.reject(new Error('no WebGL'))
    render(<LiveScene load={load} state={{ n: 1 }} label="One" />)
    expect(await screen.findByText('The drawing did not start')).toBeInTheDocument()
    const small = render(<LiveScene load={load} state={{ n: 1 }} label="Small" mini />)
    await waitFor(() => expect(small.container).toBeEmptyDOMElement())
    quiet.mockRestore()
  })

  it('the small scene opens the page with a click', async () => {
    const onOpen = vi.fn()
    const load = async () => (canvas: HTMLCanvasElement, o: SceneBase) => {
      canvas.addEventListener('click', o.onOpen)
      return { update() {}, stop() {} }
    }
    render(<LiveScene load={load} state={{ n: 1 }} label="Card" mini onOpen={onOpen} />)
    await act(async () => {})
    fireEvent.click(screen.getByRole('img', { name: 'Card' }))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})
