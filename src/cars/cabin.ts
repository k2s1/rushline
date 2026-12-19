import type { Point } from '../lib/parts.ts'
import { mix } from '../lib/math.ts'
import { Body, Panel } from './body.ts'

export function cabin(body: Body) {
  const { spec, m, p, half, width, exotic } = body
  const [a, b, c, d] = spec.canopy, high = spec.size[2]
  const narrow = spec.id === 'prototype'
  const classic = spec.id === 'jdm' || spec.id === 'muscle'
  const roofWidth = (narrow ? .435 : exotic ? .617 : classic ? .71 : .672) * width
  const tintRoof = exotic || spec.id === 'sport' || spec.id === 'drift'
  const sill = (t: number) => (narrow ? .59 : exotic ? .809 : .859) - .074 * (2 * t - 1) ** 2
  const edgeHeight = (t: number) => high - .043 - (classic ? .019 : .062) * (2 * t - 1) ** 2
  const row = (f: number, v: number, rear: boolean) =>
    mix(rear ? d : a, rear ? c : b, v) + (rear ? 1 : -1) * (1 - f * f) * (.076 - .052 * v)
  const base = (t: number) => mix(body.belt(a), body.belt(d), t) - .034

  for (const side of [-1, 1]) {
    const sideGlass = new Panel(p, (t, v, o) => {
      const s = mix(row(1, v, false), row(1, v, true), t)
      const f = sill(t)
      const x = mix(f * width, roofWidth, v) + .023 * Math.sin(v * Math.PI)
      return [side * (x + o), mix(base(t), edgeHeight(t), v), s * half]
    })
    sideGlass.quad(m.glass, [0, 0], [1, 0], [1, 1], [0, 1], 0, 32)
    sideGlass.quad(m.paint, [.761, 0], [1, 0], [1, 1], [.917, 1], .009)
    sideGlass.quad(m.carbon, [.752, 0], [.762, 0], [.922, 1], [.898, 1], .012)
    sideGlass.quad(m.carbon, [0, 0], [.035, 0], [.019, 1], [0, 1], .005)
    sideGlass.quad(m.carbon, [0, .926], [1, .926], [1, 1], [0, 1], .005, 24)
    sideGlass.quad(m.paint, [0, 0], [1, 0], [1, .063], [0, .059], .013, 24)
    if (spec.id === 'turbo' || spec.id === 'sport' || spec.id === 'hatch') {
      sideGlass.quad(m.carbon, [.39, 0], [.444, 0], [.425, 1], [.346, 1], .009)
      sideGlass.line(m.chrome, .012, .012, [0, .073], [.44, .077], [.756, .08], [.901, .921])
    } else if (classic || spec.id === 'drift') {
      sideGlass.quad(m.carbon, [.578, 0], [.597, 0], [.693, 1], [.665, 1], .009)
    }

    for (const rear of [false, true]) {
      const glass = new Panel(p, (f, v, o) => {
        const t = rear ? 1 : 0, s = row(f, v, rear)
        const x = mix(sill(t) * width, roofWidth, v) + .023 * Math.sin(v * Math.PI)
        const y = mix(base(t) - .043 * (1 - f * f), edgeHeight(t) + .043 * (1 - f * f), v)
        return [side * x * f, y + o, s * half]
      })
      glass.quad(m.glass, [0, 0], [1, 0], [1, 1], [0, 1], 0, 28)
      glass.quad(m.carbon, [0, .009], [1, .009], [1, .102], [0, .083], .004)
      glass.quad(m.carbon, [.906, 0], [1, 0], [1, 1], [.92, 1], .008)
      const pillar = rear || !exotic ? m.paint : m.carbon
      glass.quad(pillar, [rear ? .797 : .966, .026], [1.006, .026], [1.007, 1], [rear ? .871 : .959, 1], .013)
      glass.line(pillar, .031, .003, [1, 0], [1, 1])
      if (rear && exotic) {
        for (let i = 0; i < 6; i++) {
          const y = .133 + .118 * i
          glass.quad(m.carbon, [0, y], [.831, y], [.831, y + .044], [0, y + .044], .023)
        }
      }
    }

    const roof = new Panel(p, (f, t, o) => [
      side * roofWidth * f, edgeHeight(t) + .043 * (1 - f * f) + o,
      half * mix(row(f, 1, false), row(f, 1, true), t),
    ])
    roof.quad(tintRoof ? m.carbon : m.paint, [0, 0], [1, 0], [1, 1], [0, 1], 0, 24)
    roof.quad(m.paint, [.924, 0], [1.013, 0], [1.013, 1], [.924, 1], .009, 24)
    roof.line(m.paint, .03, .002, [1, 0], [1, 1])
    if (spec.id === 'sport' || spec.id === 'turbo' || spec.id === 'hatch') {
      roof.line(m.carbon, .011, .009, [.904, 0], [.904, 1])
    }
    const mount = sideGlass.at(.166, exotic ? .326 : .127, 0), z = mount[2]
    const y = mount[1] + .094, x = (width + (exotic ? .074 : .107)) * side
    p.beam(m.carbon, mount, [x - .05 * side, y, z - .052], .045, .059, 8)
    p.ellipsoid(m.carbon, [x, y, z - .039], [.135, .057, .089], [0, side * -.25, side * .125])
    p.ellipsoid(m.paint, [x, y + .023, z - .047], [.137, .044, .087], [0, side * -.25, side * .125])
    p.ellipsoid(m.metal, [x, y + .007, z + .019], [.112, .037, .017], [0, side * -.25, side * .125])
    p.line(m.lamp, .009, [x - .005 * side, y, z - .123], [x + .095 * side, y + .007, z - .081])
  }
}

export function aerofoil(body: Body) {
  const { p, m, spec, width, half } = body
  const { id, wing } = spec
  const tall = wing === 'gt' || wing === 'swan'
  const visor = wing === 'visor'
  const raised = wing === 'active'
  const z = (visor ? .794 : raised ? .874 : .947) * half
  const h = visor ? spec.size[2] - .063 : body.belt(z / half) +
    (tall ? (id === 'drift' ? .463 : .364) : raised ? .064 : wing === 'ducktail' ? .125 : .057)
  const w = width * (tall ? .997 : visor ? .737 : raised ? .78 : .852)
  const chord = tall ? .283 : raised ? .238 : .147
  for (const side of [-1, 1]) {
    const blade = (u: number, v: number, top: boolean): Point =>
      [side * w * u, h + (tall ? .021 : .046) * u ** 2 + .041 * v + (top ? .029 : -.009),
        z + (v - .5) * chord - .117 * u ** 2]
    const skin = tall || wing === 'blade' ? m.carbon : m.paint
    for (const top of [true, false]) p.patch(skin, 16, 4, (u, v) => blade(u, v, top))
    for (const v of [0, 1]) p.patch(skin, 16, 1, (u, f) => blade(u, v, f > .5))
    p.face(skin, blade(1, 0, true), blade(1, 1, true), blade(1, 1, false), blade(1, 0, false))
    if (tall) {
      p.box(m.carbon, [w * side, h + .056, z - .109], [.019, .162, chord + .065], [.12, 0, 0])
      p.box(m.paint, [(w + .01) * side, h + .107, z - .11], [.01, .018, chord + .066], [.12, 0, 0])
    }
    if (visor) {
      p.beam(m.paint, [side * w * .84, h - .071, z - .317], [side * w * .84, h + .038, z - .096], .058, .131)
    } else {
      const x = side * w * (tall ? .542 : .793)
      p.beam(m.carbon, [x, body.belt(.82) - (raised ? .4 : .09), z - .227], [x, h + .021, z - .077], .044, .112)
      if (wing === 'swan') p.beam(m.carbon, [x, h - .047, z - .119], [x, h + .076, z + .017], .054, .067)
    }
  }
}
