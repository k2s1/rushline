import * as T from 'three'
import { randomStream, TAU } from '../lib/math.ts'
import { halo, paintCanvas } from '../lib/textures.ts'
import { type District, turn } from './batch.ts'
import type { Track } from './track.ts'

function facade(style: number) {
  const rand = randomStream(57 + style)
  const map = paintCanvas(512, 1024, c => {
    const glass = style === 0, apartment = style === 1
    const grad = c.createLinearGradient(0, 0, 158, 1024)
    grad.addColorStop(0, ['#5c5570', '#574953', '#594958'][style])
    grad.addColorStop(1, '#171e30')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 1024)
    const rows = glass ? 32 : apartment ? 14 : 24
    const cols = apartment ? 8 : 12
    const w = 512 / cols, h = 1024 / rows
    for (let j = 0; j < rows; j++) {
      const occupied = rand() * .54
      const hue = rand() > .55 ? '#ffc789' : '#9fdbff'
      for (let i = 0; i < cols; i++) {
        const x = i * w, y = j * h
        const on = rand() < occupied, tint = glass ? hue : rand() > .3 ? '#ffd297' : '#fff2d9'
        const gap = apartment ? 11 : glass ? 2 : 5
        c.fillStyle = on ? tint : '#071321'
        c.globalAlpha = on ? .38 + rand() * .59 : .26 + rand() * .47
        c.fillRect(x + gap, y + 2, w - gap * 2, h * (apartment ? .623 : .783))
        c.globalAlpha = 1
        c.fillStyle = '#17182ab9'
        c.fillRect(x + w * .51, y, 2, h * .9)
        if (glass) {
          c.fillStyle = '#161f2e'
          c.fillRect(x, y, 3, h)
          c.fillRect(x, y + h - 4, w, 4)
        } else if (apartment) {
          c.fillStyle = '#171b2b'
          c.fillRect(x + 4, y + h * .63, w - 8, 14)
          c.fillStyle = '#aa9789'
          c.fillRect(x + 6, y + h * .56, w - 12, 2)
        } else {
          c.fillStyle = '#ab859445'
          c.fillRect(x + 1, y, 5, h)
        }
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}

function advert(text: string, hot: string, second: string) {
  return new T.MeshBasicMaterial({ side: T.DoubleSide, map: paintCanvas(768, 256, c => {
    const g = c.createLinearGradient(43, 0, 744, 248)
    g.addColorStop(0, second)
    g.addColorStop(1, hot)
    c.fillStyle = g
    c.fillRect(0, 0, 768, 256)
    for (let i = -2; i < 17; i++) {
      c.beginPath()
      c.moveTo(i * 56, 0)
      c.lineTo(i * 56 - 135, 256)
      c.strokeStyle = '#ffffff26'
      c.lineWidth = 16
      c.stroke()
    }
    c.lineWidth = 8
    c.strokeStyle = hot
    c.strokeRect(2, 2, 764, 252)
    c.font = 'italic 900 146px "Barlow", sans-serif'
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.shadowColor = second
    c.shadowBlur = 16
    c.fillText(text, 384, 176, 692)
  }) })
}

function palmLeaves() {
  const points: number[] = [], colors: number[] = []
  const random = randomStream(877)
  for (let i = 0; i < 14; i++) {
    const angle = i / 14 * TAU, c = Math.cos(angle), s = Math.sin(angle)
    const height = 1.15 + random() * 2.2, r = 3.5 + random() * 2
    const color = new T.Color(i % 2 ? 0x33745e : 0x305953)
    const point = (t: number, f: number) => {
      const w = Math.sin(t * Math.PI) * .703 * f
      points.push(c * t * r - w * s, height * t * 2 - 4.78 * t ** 2 - Math.abs(w) * .59, s * t * r + w * c)
      colors.push(color.r, color.g, color.b)
    }
    for (let j = 0; j < 8; j++) for (const side of [-1, 1]) {
      const a = j / 8, b = (j + 1) / 8
      point(a, 0); point(b, 0); point(b + .041, side)
      point(a, 0); point(b + .041, side); point(a + .016, side)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

const origin = new T.Quaternion()
const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const colors = [0x36deff, 0xff477e, 0xffb36a, 0x87bfff, 0xb088ff]

export function city(district: District, track: Track) {
  const rand = randomStream(9844)
  const facades = [0, 1, 2].map(facade)
  const signs = [advert('RUSHLINE', '#ff4e1a', '#58132d'), advert('AURORA', '#bb4aff', '#0c2284'),
    advert('PORT AZURE', '#13ceec', '#13208c'), advert('TURBO', '#fe1442', '#320c52')]
  const pad = new T.MeshBasicMaterial({ transparent: true, map: paintCanvas(128, 128, c => {
    c.strokeStyle = '#ffd088'
    c.fillStyle = '#ffe6c1'
    c.lineWidth = 6
    c.beginPath()
    c.arc(64, 64, 56, 0, TAU)
    c.stroke()
    c.font = 'bold 84px Arial'
    c.fillText('H', 34, 93)
  }) })
  const top = new T.Quaternion().setFromAxisAngle(point(1, 0, 0), -Math.PI / 2)
  function tower(x: number, y: number, z: number, w: number, h: number, depth: number, q: T.Quaternion, nearby: boolean) {
    const style = h < 46 ? 1 : rand() < .672 ? 0 : 2
    const local = (u: number, v: number, l: number) => point(u, v, l).applyQuaternion(q).add(point(x, y, z))
    const light = colors[Math.floor(rand() * colors.length)]
    const shade = new T.Color().setScalar(.614 + rand() * .462)
    const block = (length: number, width: number, height: number, dy: number) => {
      district.facade(facades[style], local(0, height / 2 + dy, 0), [width, height, length], q, shade.getHex())
      district.box(0x293142, local(0, dy + height, 0), [width + .32, .9, length + .32], q)
    }
    if (style === 2) {
      block(depth, w, h * .59, 0)
      block(depth * .773, w * .79, h * .286, h * .59)
      block(depth * .48, w * .461, h * .124, h * .876)
      for (const side of [-1, 1]) district.box(light, local(side * .251 * w, h * .59 + .36, 0), [.16, .31, depth + .38], q, true)
    } else {
      block(depth, w, h, 0)
      if (style === 0 && rand() < .72) {
        for (const side of [-1, 1]) {
          district.box(light, local(w * .49 * side, h * .54, depth * .504), [.268, h * .922, .285], q, true)
          district.box(light, local(0, h - .94, side * depth * .504), [w, .342, .177], q, true)
        }
      }
    }
    if (h > 77 && rand() < .49) {
      const aerial = 6 + rand() * 13
      district.box(0x37404c, local(0, h + aerial / 2, 0), [.473, aerial, .473], q)
      district.box(0xff1c4c, local(0, h + aerial, 0), [.82, .79, .82], q, true)
    } else if (style !== 2 && rand() < .194) {
      district.sign(pad, local(0, h + .58, 0), w * .67, w * .67, q.clone().multiply(top))
    } else if (nearby || h < 51) {
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * w * .24
        district.box(0x87909e, local(u, h + 1.04, 0), [3.52, 1.96, 3.94], q)
        district.box(0x30303b, local(u, h + 2.04, 0), [2.92, .16, 3.27], q)
      }
    }
    if (nearby) {
      const z = depth / 2
      district.box(0x181627, local(0, 4.3, z + .19), [w, 8.5, 1.07], q)
      district.box(0x192f46, local(0, 3.91, z + .777), [w - .83, 5, .2], q, true)
      for (let i = -3; i <= 3; i++) {
        district.box(i % 2 ? 0xffca8f : 0x5f879d, local(i * w / 8, 4, z + .93), [w / 9, 4.5, .16], q, true)
      }
      district.box(light, local(0, 7.81, z + 1.01), [w, .552, .366], q, true)
      district.box(0x302839, local(0, 8.48, z + 1.12), [w, .779, 2.30], q)
      if (rand() < .74) {
        const y = 14 + rand() * 5, sw = w * .96
        district.box(0x201524, local(0, y, z + .458), [sw + .442, sw / 3 + .443, 1.17], q)
        district.sign(signs[Math.floor(rand() * signs.length)], local(0, y, z + 1.128), sw, sw / 3, q)
      }
    }
  }

  district.box(0x393648, point(-244, -2.02, 50), [992, 4, 1420])
  for (let i = -9; i <= 9; i++) {
    district.box(0x191e2b, point(-215, .024, 68 * i), [926, .02, 16])
    if (i < 4) district.box(0x191e2b, point(i * 68 + 13, .037, 50), [16, .02, 1212])
  }
  const samples = track.nodes.filter((_, i) => i % 13 === 0)
  for (let a = -10; a <= 4; a++) for (let b = -10; b <= 10; b++) {
    const x = a * 56 - 25 + rand() * 12, z = b * 56 + 30 + rand() * 12
    const min = Math.min(...samples.map(f => (f.point.x - x) ** 2 + (f.point.z - z) ** 2))
    if (min < 68 * 68 || (x < -231 && x > -330 && z < -265)) continue
    const h = 23 + rand() ** 1.83 * 132
    tower(x, 0, z, 23 + rand() * 17, h, 21 + rand() * 19, origin, false)
  }
  for (let d = 9; d < track.length; d += 33 + rand() * 9) {
    const f = track.frame(d)
    if (track.onBridge(d) || f.point.x > 263) continue
    for (const side of [-1, 1]) {
      const p = f.at((34 + rand() * 3) * side)
      if (p.x < -229 && p.x > -315 && p.z < -239 || p.x > 266) continue
      if (rand() < .1 || samples.some(n => n.point.distanceToSquared(p) < 27 ** 2)) continue
      const q = turn(f.rotation(), -side * Math.PI / 2)
      const orientation = new T.Quaternion().setFromAxisAngle(point(0, 1, 0),
        new T.Euler().setFromQuaternion(q, 'YXZ').y)
      const height = 24 + rand() ** 1.7 * (d < 350 || d > 1930 ? 88 : 57)
      tower(p.x, 0, p.z, 21 + rand() * 10, height, 22 + rand() * 10, orientation, true)
    }
  }
  for (let i = 0; i < 180; i++) {
    const a = i / 180 * TAU, h = 22 + rand() ** 2 * 162
    district.box(0x292139, point(Math.cos(a) * 705, h / 2 - 5, Math.sin(a) * 705), [20 + rand() * 27, h, 25])
  }
}

export function props(district: District, track: Track) {
  const rand = randomStream(7)
  const leaves = palmLeaves()
  const tree = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lamp = new T.MeshBasicMaterial({ map: halo(.27), transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, side: T.DoubleSide })
  for (let d = 13; d < track.length; d += 24) {
    if (track.inTunnel(d)) continue
    const f = track.frame(d), rot = f.rotation()
    for (const side of [-1, 1]) {
      const x = side * 13.49, tip = side * 9.63
      district.box(0x37405a, f.at(x, 4.66), [.193, 9, .197], rot)
      district.beam(0x697991, f.at(x, 9.1), f.at(tip, 10.22), .16)
      district.box(0xfff1c1, f.at(tip, 10.13), [2.56, .168, .53], rot, true)
      district.sign(lamp, f.at(tip, 10.051).addScaledVector(f.dir, -.42), 6.76, 6.76, rot, 0xffc997)
      if ((d < 320 || d > 650 && d < 1770 || d > 2150) && !track.onBridge(d) && rand() > .233) {
        const at = f.at(side * 16.7, .1).addScaledVector(f.dir, 8.9)
        const scale = .86 + rand() * .55
        const crown = at.clone().add(point(rand() * 1.8 - .9, scale * 9, 1.2))
        district.beam(0x6f4d48, at, crown, .462)
        district.add(leaves, tree, crown, [scale, scale, scale], turn(origin, rand() * TAU))
      }
    }
    if (Math.round((d - 13) / 24) % 4 === 0 && !track.onBridge(d)) {
      district.box(0x50505a, f.at(-7.81, 7.38), [11.46, .167, .199], rot)
      for (const x of [-8.9, -2.9]) {
        district.box(0x171321, f.at(x, 6.34), [.951, 2.19, .71], rot)
        for (let j = 0; j < 3; j++) district.box([0x7d292d, 0x3f2816, 0x28ffa3][j],
          f.at(x, 7.02 - .667 * j).addScaledVector(f.dir, -.38), [.45, .416, .1], rot, true)
      }
    }
  }
  for (const d of [0, 365, 863, 1482, 1807, 2189]) {
    const f = track.frame(d), rot = f.rotation()
    const h = d === 0 ? 9.5 : 10.37
    for (const side of [-1, 1]) {
      district.box(0x424151, f.at(side * 12.68, h / 2), [.669, h, .706], rot)
      district.box(0xff6826, f.at(side * 12.67, h / 2).addScaledVector(f.dir, -.387), [.105, h, .072], rot, true)
    }
    for (const y of [h - 1.54, h + 1.54]) district.box(0x343649, f.at(0, y), [26, .427, 1.49], rot)
    district.box(0x777589, f.at(0, h), [26, 3.11, .85], rot)
    const banner = paintCanvas(1536, 192, c => {
      c.fillStyle = d === 0 ? '#1a1925' : '#174451'
      c.fillRect(0, 0, 1536, 192)
      c.fillStyle = d === 0 ? '#ff5b1c' : '#14cec4'
      for (const side of [0, 1176]) for (let j = 0; j < 4; j++) {
        const x = side + j * 76
        c.beginPath()
        c.moveTo(x, 192); c.lineTo(x + 98, 0); c.lineTo(x + 143, 0); c.lineTo(x + 45, 192)
        c.fill()
      }
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'italic 900 153px "Barlow", sans-serif'
      const text = d === 0 ? 'RUSHLINE' : d === 1807 ? '↓  METRO TUNNEL' : d === 863 ? '↑  AZURE BRIDGE' : '↑  PORT AZURE'
      c.fillText(text, 768, 147, 815)
    })
    district.sign(new T.MeshBasicMaterial({ map: banner }), f.at(0, h).addScaledVector(f.dir, -.559), 25.56, 2.76, rot)
    district.box(0xffcd83, f.at(0, h - 1.8), [24.1, .099, .272], rot, true)
  }
}
