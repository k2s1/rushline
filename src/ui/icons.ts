const shapes = {
  gamepad: '<path d="M7 5h10c3 0 4 5 5 11 .5 3-1.7 4.6-4 2l-2.4-2.7H8.4L6 18c-2.3 2.6-4.5 1-4-2C3 10 4 5 7 5Z"/><path d="M6 10h4M8 8v4m7-1h.1M18 9h.1"/>',
  sound: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  mute: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5M9 20v-5H4"/>',
  left: '<path d="m15.2 5-7 7 7 7"/>',
  right: '<path d="m8.8 5 7 7-7 7"/>',
  check: '<path d="m5 12 4.6 4.6L19 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  glow: '<path d="M3 9h18M12 13v5M6 13l-2 4m14-4 2 4"/>',
  orbit: '<path d="M19 8c2 .8 3.2 2 3.2 3.4 0 2.1-4.6 4-10.2 4S1.8 13.5 1.8 11.4C1.8 10 3 8.8 5 8m10-3-3-2-3 2M9 19l3-3.5L9 12"/>',
  flag: '<path d="M4 21V4c5-4 10 4 16 0v10c-6 4-11-4-16 0"/><path stroke="none" fill="currentColor" d="M4 4q2-1.8 5.5-1v5L4 8zm5.5 4 5 1v5l-5-1zm5 1V4l5.5.5V9z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v12H3Z"/><circle cx="12" cy="12.5" r="3.6"/>',
  restart: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  palette: '<path d="M12 2a10 10 0 0 0 0 20c3 0 1-4 2-5 1-2 8 .2 8-6 0-5-5-9-10-9Z"/><circle cx="7" cy="12" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="16" cy="8" r=".6"/>',
}

export function icon(name: keyof typeof shapes) {
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`
}

export const brand = `<div class="brand"><img alt="" src="/mark.svg">Rushline</div>`
export const arrows = `<svg class="arrows" viewBox="0 0 48 37" fill="currentColor" aria-hidden="true"><path opacity=".32" d="M0 0h9l10 18.5L9 37H0l10-18.5z"/><path opacity=".62" d="M14 0h9l10 18.5L23 37h-9l10-18.5z"/><path d="M28 0h9l10 18.5L37 37h-9l10-18.5z"/></svg>`

export const controls = `<div class="bindings">
  <div><span>Drive & steer</span><b>W A S D</b> / <b>↑ ← ↓ →</b></div>
  <div><span>Drift</span><b>Space</b></div>
  <div><span>Nitro</span><b>Shift</b></div>
  <div><span>Camera</span><b>C</b></div>
  <div><span>Reset on track</span><b>R</b></div>
  <div><span>Pause</span><b>Esc</b></div>
</div>
<p>Steer and hold Space to drift. Counter-steer to extend the slide. Drift, collect bottles or land jumps to refill nitro.</p>
<p>Tap Shift to boost. Tap again as the marker crosses the orange zone for Perfect Nitro. Hit it once more for Shockwave.</p>`
