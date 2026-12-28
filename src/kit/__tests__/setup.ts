import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { setLocale } from '../i18n'

// jsdom does not have these browser parts, so fake versions are used.
class FakeResizeObserver {
  constructor(private cb: ResizeObserverCallback) {}
  observe(el: Element) {
    // The charts draw only after they know the width.
    this.cb([{ target: el, contentRect: { width: 600, height: 300 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
  unobserve() {}
  disconnect() {}
}

export const observers: FakeIntersectionObserver[] = []
export class FakeIntersectionObserver {
  constructor(public cb: IntersectionObserverCallback) {
    observers.push(this)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
  /** Simulates the element coming in or going out of the window. */
  fire(isIntersecting: boolean, top: number) {
    this.cb([{ isIntersecting, boundingClientRect: { top } } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }
}

const browser = typeof window !== 'undefined'

if (browser) {
Object.assign(globalThis, { ResizeObserver: FakeResizeObserver, IntersectionObserver: FakeIntersectionObserver })
Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 600 })
Element.prototype.scrollIntoView = () => {}
window.scrollTo = () => {}
window.matchMedia =
  window.matchMedia ??
  ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }))
}

afterEach(() => {
  if (!browser) return
  cleanup()
  observers.length = 0
  setLocale('en')
  localStorage.clear()
  document.documentElement.removeAttribute('data-bz-theme')
  document.documentElement.removeAttribute('data-bz-mode')
})
