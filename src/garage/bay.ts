import * as T from 'three'
import { Parts } from '../lib/parts.ts'
import { paintCanvas, halo } from '../lib/textures.ts'
import { randomStream } from '../lib/math.ts'
import { createFloor } from './floor.ts'

function concrete() {
  return paintCanvas(2048, 512, c => {
    const rng = randomStream(42)
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#1d242f')
    g.addColorStop(.45, '#47515d')
    g.addColorStop(.87, '#2a323e')
    g.addColorStop(1, '#0a0f16')
    c.fillStyle = g
    c.fillRect(0, 0, 2048, 512)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
      const x = 256 * i, y = j * 128
      c.fillStyle = `rgba(7,13,18,${rng() * .16})`
      c.fillRect(x, y, 256, 128)
      c.strokeStyle = '#0c142095'
      c.strokeRect(x, y, 256, 128)
      c.strokeStyle = '#aebfcd22'
      c.strokeRect(x + 1, y + 1, 254, 126)
      for (const dx of [12, 244]) for (const dy of [12, 116]) {
        c.fillStyle = '#10182090'
        c.beginPath()
        c.arc(x + dx, y + dy, 2, 0, Math.PI * 2)
        c.fill()
      }
    }
    for (let i = 0; i < 36000; i++) {
      c.fillStyle = `rgba(8,15,21,${rng() * .09})`
      c.fillRect(rng() * 2048, rng() * 512, 1 + rng() * 4, rng() * 22)
    }
    c.save()
    c.translate(1397, 273)
    c.transform(.79, 0, -.17, 1, 0, 0)
    c.font = '900 224px "Barlow", sans-serif'
    c.fillStyle = 'rgba(207,216,222,.43)'
    c.fillText('01', 0, 130)
    c.restore()
    for (let i = 0; i < 3; i++) {
      const x = 1278 + i * 42
      c.fillStyle = ['#733627', '#b44521', '#ed551b'][i]
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 31, 0)
      c.lineTo(x - 153, 512)
      c.lineTo(x - 184, 512)
      c.fill()
    }
    c.fillStyle = '#11161cbb'
    c.fillRect(0, 432, 2048, 80)
  })
}

export function garageLights(scene: T.Scene) {
  scene.add(new T.HemisphereLight(0xf5fbff, 0xa5b5cc, .93))
  const key = new T.DirectionalLight(0xfff5ee, 1.48)
  key.position.set(-2, 6, -6)
  const rim = new T.DirectionalLight(0xdbe9ff, 1.79)
  rim.position.set(4, 3.5, 2)
  scene.add(key, rim)
}

export function buildBay(scene: T.Scene) {
  garageLights(scene)
  const bay = new T.Group(), p = new Parts()
  bay.position.set(1.4, 0, 7.8)
  bay.rotation.y = -.218
  scene.add(bay)
  const floor = createFloor()
  scene.add(floor)
  const wall = new T.Mesh(new T.PlaneGeometry(22.4, 5.6), new T.MeshBasicMaterial({ map: concrete() }))
  wall.position.set(0, 2.8, 0)
  wall.rotation.y = Math.PI
  bay.add(wall)
  const black = new T.MeshStandardMaterial({ color: 0x0c1118, metalness: .55, roughness: .48 })
  const panel = new T.MeshStandardMaterial({ color: 0x303841, metalness: .71, roughness: .46 })
  const grate = new T.MeshStandardMaterial({ color: 0x202733, metalness: .66, roughness: .52 })
  const steel = new T.MeshStandardMaterial({ color: 0x667283, metalness: .72, roughness: .48 })
  const emit = new T.MeshBasicMaterial({ color: new T.Color(2.5, 3.1, 3.55) })
  const orange = new T.MeshBasicMaterial({ color: new T.Color(3.7, .297, .033) })
  const flare = halo(.34)
  function strip(x: number, y: number, z: number, w: number, h: number, hot = false) {
    p.box(black, [x, y, z + .043], [w + .093, h + .098, .082])
    p.box(hot ? orange : emit, [x, y, z - .01], [w, h, .031])
    const mat = new T.MeshBasicMaterial({
      map: flare, color: hot ? 0xff5117 : 0xa8d6ff, transparent: true, depthWrite: false, depthTest: true,
      blending: T.AdditiveBlending, opacity: hot ? .64 : .5, side: T.DoubleSide,
    })
    for (const scale of [1, 3.4]) {
      const bloom = new T.Mesh(new T.PlaneGeometry(w * 1.76 + .71 * scale, h * 1.76 + .71 * scale), mat)
      bloom.position.set(x, y, z - .046)
      bay.add(bloom)
    }
  }
  for (const x of [-9.6, -6.59, -2.94, 2.785, 6.49, 9.91]) {
    p.box(black, [x, 2.39, -.17], [.46, 4.78, .32])
    p.box(panel, [x, 2.34, -.382], [.334, 4.68, .27])
    p.box(black, [x, 1.94, -.519], [.19, 3.79, .04])
    p.box(black, [x, .325, -.362], [.489, .65, .477])
    for (let j = 0; j < 5; j++) p.box(steel, [x, .163 + .074 * j, -.609], [.275, .013, .016])
    if (x !== -2.94) strip(x, 2.213, -.561, .064, 2.78, x < 0)
    else {
      for (const offset of [-.102, .102]) strip(x + offset, 2.204, -.566, .034, 2.91)
    }
    p.beam(black, [x, 3.4, -.5], [x, 4.73, -2.81], .237, .246)
    p.box(black, [x, 4.72, -5.89], [.188, .28, 11.78])
  }
  for (const x of [-8.11, -.071, 8.2]) {
    const w = x < -5 || x > 5 ? 2.889 : 5.53
    p.box(black, [x, 1.584, -.093], [w, 3.17, .185])
    for (let j = 0; j < 35; j++) {
      const y = .071 + j * .085
      p.box(grate, [x, y, -.202], [w - .188, .081, .055], [-.17, 0, 0])
    }
    p.box(black, [x, 3.118, -.264], [w, .252, .232])
    strip(x, 2.977, -.327, w - .59, .041)
    strip(x, .201, -.337, w - .428, .028)
  }
  for (const y of [.202, .268, 3.724, 3.802, 3.954]) p.box(black, [0, y, -.09], [22.4, .049, .142])
  for (const x of [-4.769, 4.63]) {
    strip(x, .525, -.182, 3.254, .04, true)
    for (let j = 0; j < 4; j++) p.box(panel, [x, 3.224 + j * .071, -.176], [3.187, .048, .083])
  }
  for (let j = 0; j < 11; j++) p.box(black, [.51, 4.832, -j * 1.41], [23, .212, .191])
  p.box(black, [0, 5, -4.88], [24, .177, 12.2])
  p.build(bay)
  return floor
}
