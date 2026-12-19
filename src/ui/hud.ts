import { randomStream } from '../lib/math.ts'
import { WINDOW_END, WINDOW_START } from '../physics/nitro.ts'
import type { Race } from '../physics/race.ts'
import type { Feedback } from '../physics/vehicle.ts'
import { LAPS } from '../world/track.ts'
import { brand, controls, icon } from './icons.ts'
import { minimap } from './map.ts'
import './hud.css'

const arc = 'M16 155 A140 140 0 0 1 296 155'
const ordinal = (n: number) => ['','st','nd','rd'][n] ?? 'th'
const digits = (n: number, width = 2) => String(Math.floor(n)).padStart(width, '0')
export const clock = (time: number) => `${digits(time / 60)}:${digits(time % 60)}.${digits(time * 1000 % 1000, 3)}`

function meter() {
  return `<div class="dial" id="dial">
    <svg viewBox="0 0 312 182" class="arc" fill="none" aria-label="Nitro gauge">
      <path d="${arc}" stroke="#060c18b5" stroke-width="22"/>
      <path d="${arc}" stroke="#ffffff30" stroke-width="11"/>
      <path id="bar" d="${arc}" stroke="currentColor" stroke-width="11" pathLength="100"/>
      <path d="${arc}" stroke="#ff993c" stroke-width="4" pathLength="100"
        stroke-dasharray="0 ${100 * WINDOW_START} ${100 * (WINDOW_END - WINDOW_START)} 100" transform="translate(156 155) scale(1.081) translate(-156 -155)"/>
      <path id="marker" d="M0 155H32" stroke="#fff" stroke-width="5"/>
    </svg>
    <div class="speed"><strong id="speed">0</strong><span>km/h</span></div>
    <div id="gear">1</div>
    <div class="boost-label"><svg viewBox="0 0 16 24" fill="currentColor"><path d="M9 0 0 14h6L5 24l11-15h-6l3-9Z"/></svg><b id="level">Nitro</b></div>
  </div>`
}

function lines() {
  const random = randomStream(3)
  return Array.from({ length: 62 }, () => `<i style="--angle:${random() * 360}deg;--delay:${-random() * .38}s;--duration:${.26 + random() * .29}s"></i>`).join('')
}

export interface Actions {
  pause: () => void
  camera: () => void
  mute: () => void
  garage: () => void
  restart: () => void
}

export function raceUI(root: HTMLElement, race: Race, actions: Actions) {
  root.className = 'race-ui'
  root.innerHTML = `
    <div id="dash">
      <div id="streaks">${lines()}</div>
      <div id="flash"></div>
      <div class="scores">
        <div><span>Position</span><strong id="place">6<sup>th</sup></strong><small>/6</small></div>
        <div><span>Lap</span><strong id="lap">1</strong><small>/${LAPS}</small></div>
        <div class="watch"><span>Time</span><strong id="timer">00:00.000</strong></div>
      </div>
      <div class="race-tools">
        <button id="mute"></button>
        <button id="camera" aria-label="Switch camera" title="Camera (C)">${icon('camera')}</button>
        <button id="pause" aria-label="Pause" title="Pause (Esc)">${icon('pause')}</button>
      </div>
      <canvas id="map" aria-label="Live circuit map"></canvas>
      ${meter()}
      <div id="callouts" aria-live="polite"></div>
      <div id="combo"></div>
      <div id="count"></div>
      <div class="touch">
        <div><button data-key="KeyA" aria-label="Steer left">${icon('left')}</button>
        <button data-key="KeyD" aria-label="Steer right">${icon('right')}</button></div>
        <div><button data-key="Space">Drift</button><button data-key="KeyS">Brake</button>
        <button data-key="KeyW">Gas</button><button data-key="ShiftLeft">Nitro</button></div>
      </div>
    </div>
    <div id="panel" hidden></div>`
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!
  const speed = el('speed'), gear = el('gear'), bar = el('bar'), marker = el('marker'), label = el('level')
  const dial = el('dial'), place = el('place'), lap = el('lap'), timer = el('timer'), panel = el('panel')
  const count = el('count'), streaks = el('streaks'), combo = el('combo'), notices = el('callouts')
  const map = minimap(root.querySelector('canvas')!, race)
  const mute = el('mute')
  mute.onclick = actions.mute
  el('camera').onclick = actions.camera
  el('pause').onclick = actions.pause
  let lastRank = 0, lastTime = -1

  function textOnly(node: HTMLElement, text: string) {
    if (node.textContent !== text) node.textContent = text
  }

  function countdown(n: number) {
    count.innerHTML = n >= 0 ? `<b>${n || 'Go!'}</b>${n ? '<span>Port Azure &nbsp; / &nbsp; 3 laps</span>' : ''}` : ''
  }

  function update() {
    const p = race.player, n = p.nitro
    if (lastRank !== race.position) {
      lastRank = race.position
      place.innerHTML = `${lastRank}<sup>${ordinal(lastRank)}</sup>`
    }
    textOnly(lap, String(race.lap))
    textOnly(timer, clock(race.elapsed))
    textOnly(speed, String(Math.round(Math.abs(p.speed) * 3.6)))
    textOnly(gear, p.gear === -1 ? 'R' : String(p.gear))
    bar.style.strokeDasharray = `${n.charge} 101`
    marker.style.display = (n.stage && n.stage < 3 && n.marker < 1) ? '' : 'none'
    marker.setAttribute('transform', `rotate(${n.marker * 180} 156 155)`)
    const color = ['#5adeff', '#5adeff', '#ff9129', '#de74ff'][n.stage]
    dial.style.color = color
    dial.classList.toggle('ready', n.perfect)
    textOnly(label, n.perfect ? 'Shift now' : ['Nitro', 'Boost', 'Perfect', 'Shockwave'][n.stage])
    streaks.hidden = n.stage === 0
    streaks.style.color = color
    streaks.style.opacity = String(n.stage * .21)
    textOnly(combo, p.driftSide ? `Drift  ${Math.floor(p.driftMeters)} m  ×${p.multiplier}` :
      p.airborne ? `${p.barrel ? 'Barrel roll' : 'Air time'}  ${p.airborne.toFixed(2)}s` : '')
    if (race.elapsed - lastTime >= .031) {
      map()
      lastTime = race.elapsed
    }
  }
  function flash(type: Feedback) {
    const color = type === 'hit' ? '#ff3e2864' : type === 'knockdown' ? '#ff9b42b0' : '#c2eeff45'
    el('flash').animate([{ backgroundColor: color }, { backgroundColor: 'transparent' }], { duration: 295 })
  }
  function notice(title: string, bonus?: number) {
    const row = document.createElement('div')
    if (notices.childElementCount >= 3) notices.firstElementChild!.remove()
    row.textContent = title
    if (bonus) {
      const b = document.createElement('b')
      b.textContent = ` +${bonus}`
      row.append(b)
    }
    notices.prepend(row)
    row.addEventListener('animationend', () => row.remove(), { once: true })
  }
  function paused(on: boolean) {
    panel.hidden = !on
    el('dash').classList.toggle('frozen', on)
    if (!on) {
      panel.replaceChildren()
      return
    }
    panel.innerHTML = `<section class="glass-dialog pause-sheet">
      <h2>Paused</h2>
      ${controls}
      <div class="panel-buttons"><button id="exit">Garage</button><button id="retry">Restart</button>
      <button class="primary" id="resume">Resume</button></div></section>`
    el('exit').onclick = actions.garage
    el('retry').onclick = actions.restart
    el('resume').onclick = actions.pause
  }
  function finished() {
    const order = race.results()
    const rank = 1 + order.indexOf(race.player)
    el('dash').hidden = true
    panel.hidden = false
    panel.innerHTML = `<section class="results">
      ${brand}
      <div class="finish-title">Port Azure &nbsp; / &nbsp; ${LAPS} laps</div>
      <h2>${rank === 1 ? 'Victory' : 'Race complete'} <em>${rank}${ordinal(rank)}</em></h2>
      <div class="times"><span>Best lap <b>${clock(Math.min(...race.lapTimes))}</b></span>
        <span>Score <b>${race.points.toLocaleString('en-US')}</b></span></div>
      <ol>${order.map((car, i) => `
        <li class="${car === race.player ? 'player' : ''}"><strong>${i + 1}</strong>
          <span class="badge ${car.spec.tier}">${car.spec.tier}</span>
          <b>${car.spec.name} ${car === race.player ? '<small>You</small>' : ''}</b>
          <time>${clock(car.time!)}</time></li>`).join('')}</ol>
      <div class="panel-buttons"><button id="exit">Garage</button><button class="primary" id="retry">Race again ${icon('restart')}</button></div>
    </section>`
    el('exit').onclick = actions.garage
    el('retry').onclick = actions.restart
  }
  return {
    update, countdown, flash, notice, paused, finished,
    audio(muted: boolean) {
      mute.innerHTML = icon(muted ? 'mute' : 'sound')
      mute.title = muted ? 'Unmute' : 'Mute'
      mute.setAttribute('aria-label', mute.title)
    },
  }
}
