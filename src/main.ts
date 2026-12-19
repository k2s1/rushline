import * as T from 'three'
import './ui/global.css'
import { Engine } from './audio/engine.ts'
import { cars } from './cars/roster.ts'
import { Showroom } from './garage/showroom.ts'
import { studioMap } from './lib/textures.ts'
import { session } from './session.ts'
import { garageUI, setup } from './ui/garage.ts'

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const ui = document.querySelector<HTMLElement>('#ui')!
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const env = studioMap(renderer)
interface Screen { draw(dt: number): void, dispose(): void }
let switching = false

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight, false)
}

function garage(): Screen {
  canvas.classList.add('orbit')
  const showroom = new Showroom(renderer, env.texture, setup.index, setup.colors[setup.index], setup.glow)
  const off = garageUI(ui, showroom, startRace)
  return {
    draw: dt => showroom.draw(dt),
    dispose() {
      off()
      showroom.dispose()
      canvas.classList.remove('orbit')
    },
  }
}

function change(next: () => Screen) {
  if (switching) return
  switching = true
  document.body.classList.add('switching')
  window.setTimeout(() => {
    screen.dispose()
    screen = next()
    screen.draw(0)
    previous = performance.now()
    document.body.classList.remove('switching')
    switching = false
  }, 245)
}

function startRace() {
  if (switching) return
  // AudioContext activation must happen within the original click, before the fade.
  const engine = new Engine(cars[setup.index], setup.mute)
  change(() => session(renderer, env.texture, ui, engine, () => change(garage), startRace))
}

resize()
window.addEventListener('resize', resize)
let screen = garage()
screen.draw(0)
let previous = performance.now()
renderer.setAnimationLoop(now => {
  const dt = Math.max(0, Math.min((now - previous) / 1000, .15))
  previous = now
  if (!switching) screen.draw(dt)
})
window.addEventListener('pagehide', event => {
  if (event.persisted) return
  renderer.setAnimationLoop(null)
  screen.dispose()
  env.dispose()
  renderer.dispose()
})
