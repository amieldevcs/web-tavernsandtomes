import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useSwipe } from '../useSwipe'

const scope = effectScope()
afterEach(() => (document.body.innerHTML = ''))

function swipe(selector: string, from: [number, number], to: [number, number]) {
  document.body.innerHTML = '<div id="area"><p>text</p><input /><dialog><b>item</b></dialog></div>'
  const onSwipe = vi.fn<(step: 1 | -1) => void>()
  scope.run(() => useSwipe(ref(document.querySelector<HTMLElement>('#area')), onSwipe))
  const fire = (type: string, [clientX, clientY]: [number, number], ended: boolean) => {
    const touch = [{ clientX, clientY }]
    document.querySelector(selector)!.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: ended ? [] : touch, changedTouches: touch }))
  }
  fire('touchstart', from, false)
  fire('touchend', to, true)
  return onSwipe.mock.calls.flat()
}

describe('useSwipe', () => {
  it('goes on to the left and back to the right', () => {
    expect(swipe('p', [300, 100], [150, 110])).toEqual([1])
    expect(swipe('p', [100, 100], [250, 110])).toEqual([-1])
  })
  it('ignores scrolling, short moves and the edge of the screen', () => {
    expect(swipe('p', [300, 100], [200, 300])).toEqual([])
    expect(swipe('p', [300, 100], [270, 100])).toEqual([])
    expect(swipe('p', [5, 100], [200, 100])).toEqual([])
  })
  it('ignores fields and dialogs', () => {
    expect(swipe('input', [300, 100], [150, 100])).toEqual([])
    expect(swipe('b', [300, 100], [150, 100])).toEqual([])
  })
})
