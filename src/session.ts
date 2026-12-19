import type * as T from 'three'
import { Engine } from './audio/engine.ts'
import { cars } from './cars/roster.ts'
import { controls } from './controls.ts'
import { Race, CLOCK_STEP } from './physics/race.ts'
import { setup } from './ui/garage.ts'
import { raceUI } from './ui/hud.ts'
import { RaceView } from './world/raceView.ts'

export function session(renderer: T.WebGLRenderer, env: T.Texture, ui: HTMLElement, engine: Engine,
  garage: () => void, restart: () => void) {
  const events = new AbortController(), signal = events.signal
  let paused = false, timer = 3.24, lastCount = 4, debt = 0, redraw = true, launch = false
  const race = new Race(cars[setup.index], (type, title, points) => {
    engine.sound(type)
    if (title) hud.notice(title, points)
    if (type === 'knockdown' || type === 'hit' || type === 'boost') hud.flash(type)
    if (type === 'knockdown' || type === 'hit' || type === 'land') view.impact(type === 'knockdown' ? .269 : type === 'hit' ? .16 : .084)
  })
  const view = new RaceView(renderer, env, race, setup.colors[setup.index], setup.glow)
  const actions = {
    pause() {
      if (race.done) return
      paused = !paused
      engine.volume(setup.mute, paused)
      hud.paused(paused)
    },
    camera() {
      if (!paused && !race.done) hud.notice(view.cycle())
    },
    mute() {
      setup.mute = !setup.mute
      engine.volume(setup.mute, paused)
      hud.audio(setup.mute)
    },
    boost() {
      if (paused || race.done) return
      if (timer <= 0) race.player.boost()
      else launch = true
    },
    reset() {
      if (!paused && !race.done && timer <= 0) race.player.reset()
    },
    garage, restart,
  }
  const hud = raceUI(ui, race, actions)
  hud.audio(setup.mute)
  const keyboard = controls(ui, actions, signal)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) actions.pause()
  }, { signal })
  window.addEventListener('resize', () => { redraw = true }, { signal })

  return {
    draw(dt: number) {
      if (paused || race.done) {
        if (redraw) view.draw(0)
        redraw = false
        return
      }
      const input = keyboard()
      timer -= dt
      const count = Math.max(-1, Math.min(3, Math.ceil(timer)))
      if (count !== lastCount) {
        hud.countdown(count)
        if (count >= 0) engine.sound(count === 0 ? 'go' : 'light')
        if (!count && launch) race.player.boost()
        lastCount = count
      }
      if (timer < 0) {
        debt += Math.min(dt, -timer)
        while (debt >= CLOCK_STEP && !race.done) {
          race.step(CLOCK_STEP, input)
          debt -= CLOCK_STEP
        }
      }
      engine.update(race.player, input.throttle, timer > 0)
      view.draw(dt)
      hud.update()
      if (race.done) {
        engine.volume(setup.mute, true)
        hud.finished()
      }
    },
    dispose() {
      events.abort()
      view.dispose()
      engine.dispose()
    },
  }
}
