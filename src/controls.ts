import type { Input } from './physics/vehicle.ts'

export interface Commands {
  pause(): void
  camera(): void
  boost(): void
  reset(): void
}

const keys = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyR', 'Escape'])

export function controls(ui: HTMLElement, actions: Commands, signal: AbortSignal) {
  const down = new Set<string>()
  function press(code: string) {
    if (down.has(code)) return
    down.add(code)
    if (code === 'KeyC') actions.camera()
    if (code === 'KeyR') actions.reset()
    if (code === 'Escape') actions.pause()
    if (code.startsWith('Shift')) actions.boost()
  }

  window.addEventListener('keydown', e => {
    if (!keys.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    if (!e.repeat) press(e.code)
  }, { signal })
  window.addEventListener('keyup', e => down.delete(e.code), { signal })
  window.addEventListener('blur', () => down.clear(), { signal })
  ui.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(button => {
    const key = button.dataset.key!
    button.addEventListener('pointerdown', e => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      press(key)
    }, { signal })
    button.addEventListener('lostpointercapture', () => down.delete(key), { signal })
  })
  return (): Input => ({
    throttle: down.has('KeyW') || down.has('ArrowUp'),
    brake: down.has('KeyS') || down.has('ArrowDown'),
    steer: +(down.has('KeyD') || down.has('ArrowRight')) - +(down.has('KeyA') || down.has('ArrowLeft')),
    drift: down.has('Space'),
  })
}
