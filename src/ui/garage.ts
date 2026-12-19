import { cars, palette } from '../cars/roster.ts'
import { Showroom } from '../garage/showroom.ts'
import { clamp, mod } from '../lib/math.ts'
import { arrows, brand, controls, icon } from './icons.ts'
import './garage.css'

export const setup = {
  index: 10, colors: cars.map(spec => spec.color), glow: false, mute: false,
}

function stat(name: string, n: string | number, unit: string, amount: number) {
  return `<div class="stat"><div>${name}<strong>${n}<small>${unit}</small></strong></div>
    <div class="segments"><i style="width:${amount}%"></i></div></div>`
}

export function garageUI(root: HTMLElement, showroom: Showroom, race: () => void) {
  root.className = 'garage'
  root.innerHTML = `
    <header class="topbar">
      ${brand}<span class="section">Garage</span>
      <div class="actions">
        <button id="controls" aria-label="Controls">${icon('gamepad')}<span>Controls</span></button>
        <button id="sound"></button>
        <button id="expand" aria-label="Toggle fullscreen" title="Fullscreen">${icon('expand')}</button>
      </div>
    </header>
    <section class="spec">
      <div id="identity" aria-live="polite"></div>
      <div id="stats"></div>
      <div class="finish">
        <div class="finish-title"><span>Paint</span>
          <button role="switch" id="glow">Underglow<i></i></button>
        </div>
        <div id="paints"></div>
      </div>
    </section>
    <div class="rotate-hint">${icon('orbit')}Drag to rotate</div>
    <footer class="selection">
      <div class="listing"><span>Car select</span><b id="index"></b><i></i></div>
      <div class="rail">
        <button class="nav" id="prev" aria-label="Previous car">${icon('left')}</button>
        <div class="strip" id="cars">${cars.map(c => `
          <button class="tile" aria-label="${c.name}, class ${c.tier}">
            <span class="badge ${c.tier}">${c.tier}</span>
            <img alt=""><b>${c.name}</b>${icon('check')}
          </button>`).join('')}
        </div>
        <button class="nav" id="next" aria-label="Next car">${icon('right')}</button>
      </div>
      <div class="destination">${icon('flag')} Port Azure <i></i>3 laps</div>
      <button class="race" id="race">Race ${arrows}</button>
    </footer>
    <dialog id="guide" class="glass-dialog">
      <button id="close-guide" aria-label="Close controls">${icon('close')}</button>
      <h2>Controls</h2>${controls}
    </dialog>`
  const get = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!
  const guide = get('guide') as HTMLDialogElement
  const strip = get('cars'), tiles = [...strip.querySelectorAll('button')]
  const events = new AbortController(), signal = events.signal
  const paints = get('paints')

  function showPaints() {
    const color = setup.colors[setup.index]
    const options = palette.map(v => v)
    const standard = cars[setup.index].color
    if (!options.some(([, c]) => c === standard)) options.unshift(['Factory', standard])
    paints.innerHTML = options.map(([name, c]) => `
      <button aria-label="${name} paint" title="${name}" style="--paint:${c}" aria-pressed="${c === color}"></button>`).join('') +
      `<label class="custom" title="Custom color">${icon('palette')}<input type="color" aria-label="Custom paint" value="${color}"></label>`
    paints.querySelectorAll('button').forEach((b, i) => b.onclick = () => paint(options[i][1]))
    paints.querySelector('input')!.oninput = e => paint((e.target as HTMLInputElement).value, false)
  }

  function thumbnail(i: number) {
    showroom.preview(i, setup.colors[i], url => tiles[i].querySelector('img')!.src = url)
  }
  function paint(color: string, rebuild = true) {
    setup.colors[setup.index] = color
    showroom.select(setup.index, color, setup.glow)
    if (rebuild) showPaints()
    else paints.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', `${b.style.getPropertyValue('--paint') === color}`))
    thumbnail(setup.index)
  }
  function align(smooth: boolean) {
    const tile = tiles[setup.index]
    const step = tiles[1].offsetLeft - tiles[0].offsetLeft
    const visible = Math.round(strip.clientWidth / step)
    const start = clamp(setup.index - Math.floor(visible / 2), 0, Math.max(cars.length - visible, 0))
    const animate = smooth && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches
    strip.scrollTo({ left: start * step, behavior: animate ? 'smooth' : 'instant' })
    tile.setAttribute('aria-pressed', 'true')
  }
  function select(index: number, smooth = true) {
    tiles[setup.index].setAttribute('aria-pressed', 'false')
    setup.index = mod(index, cars.length)
    const c = cars[setup.index], [name, suffix] = c.name.split(' ')
    showroom.select(setup.index, setup.colors[setup.index], setup.glow)
    get('identity').innerHTML = `<div class="type"><span class="badge ${c.tier}">${c.tier}</span>${c.kind}</div>
      <h1>${name}${suffix ? ` <em>${suffix}</em>` : ''}</h1>`
    get('stats').innerHTML = stat('Top speed', c.top, 'km/h', c.top / 4.3) +
      stat('Acceleration', c.sprint.toFixed(2), 's', 117 - c.sprint * 10) +
      stat('Handling', c.handling, '/100', c.handling) + stat('Nitro', c.nitro, '/100', c.nitro)
    get('index').innerHTML = `${String(setup.index + 1).padStart(2, '0')} <small>/ ${cars.length}</small>`
    showPaints()
    align(smooth)
  }

  tiles.forEach((tile, i) => tile.onclick = () => select(i))
  get('prev').onclick = () => select(setup.index - 1)
  get('next').onclick = () => select(setup.index + 1)
  get('glow').setAttribute('aria-checked', `${setup.glow}`)
  get('glow').onclick = () => {
    setup.glow = !setup.glow
    get('glow').setAttribute('aria-checked', `${setup.glow}`)
    showroom.select(setup.index, setup.colors[setup.index], setup.glow)
  }
  get('controls').onclick = () => guide.showModal()
  get('close-guide').onclick = () => guide.close()
  guide.onclick = e => {
    if (e.target === guide && !guide.matches(':hover')) guide.close()
  }
  const sound = get('sound')
  function audioIcon() {
    sound.innerHTML = icon(setup.mute ? 'mute' : 'sound')
    sound.title = setup.mute ? 'Unmute' : 'Mute'
    sound.setAttribute('aria-label', sound.title)
  }
  sound.onclick = () => { setup.mute = !setup.mute; audioIcon() }
  audioIcon()
  get('expand').hidden = !document.fullscreenEnabled
  get('expand').onclick = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange', () => {
    get('expand').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
  }, { signal })
  get('race').onclick = race
  window.addEventListener('keydown', e => {
    if (guide.open || e.target instanceof HTMLInputElement) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      if (!e.repeat) select(setup.index + (e.key === 'ArrowLeft' ? -1 : 1))
    }
    if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) race()
  }, { signal })
  window.addEventListener('resize', () => align(false), { signal })
  strip.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) strip.scrollLeft += e.deltaY
  }, { passive: true })
  select(setup.index, false)
  for (const i of tiles.map((_, i) => i).sort((a, b) => Math.abs(a - setup.index) - Math.abs(b - setup.index))) thumbnail(i)
  return () => events.abort()
}
