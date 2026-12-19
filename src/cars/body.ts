import * as T from 'three'
import { ease, mix, spline } from '../lib/math.ts'
import { Parts, type Point } from '../lib/parts.ts'
import type { CarSpec } from './roster.ts'

const finish = (color: number, metalness = .3, roughness = .34) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
const unlit = (color: number) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })

export function finishes(color: string) {
  return {
    paint: new T.MeshPhysicalMaterial({
      color, metalness: .46, roughness: .21, clearcoat: .71, clearcoatRoughness: .112, side: T.DoubleSide,
    }),
    glass: new T.MeshPhysicalMaterial({
      color: 0x0a1624, metalness: .91, roughness: .19, clearcoat: .32, clearcoatRoughness: .14, side: T.DoubleSide,
    }),
    carbon: finish(0x151a20, .61, .31), dark: unlit(0x080b10), gap: unlit(0x161114),
    metal: finish(0x78818c, .83, .27), chrome: finish(0xdfe6ee, .91, .16),
    lamp: unlit(0xf3fcff), neon: unlit(0x95d8ff), red: unlit(0xff2131),
    lens: finish(0x750312, .45, .19), rubber: finish(0x131518, .02, .71),
    rotor: finish(0x6f7173, .8, .42), caliper: finish(0xff2b14), rim: finish(0x252830, .86, .21),
  }
}

export type Finishes = ReturnType<typeof finishes>
type UV = [number, number]
type Skin = (u: number, v: number, offset: number) => Point

// Re-use the body parameterization so lenses, scoops and seams follow the curved sheet metal.
export class Panel {
  private parts: Parts
  at: Skin
  constructor(parts: Parts, skin: Skin) {
    this.parts = parts
    this.at = skin
  }

  quad(mat: T.Material, a: UV, b: UV, c: UV, d: UV, offset = .004, res = 10) {
    this.parts.patch(mat, res, Math.ceil(res / 2), (u, v) => this.at(
      mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v),
      mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v), offset,
    ))
  }

  line(mat: T.Material, width: number, offset: number, ...points: UV[]) {
    const path = [this.at(...points[0], offset)]
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1], b = points[k]
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 22)
      for (let j = 1; j <= steps; j++) {
        path.push(this.at(mix(a[0], b[0], j / steps), mix(a[1], b[1], j / steps), offset))
      }
    }
    this.parts.line(mat, width, ...path)
  }
}

export class Body {
  spec: CarSpec
  m: Finishes
  p = new Parts()
  half: number
  width: number
  radius: number
  low: number
  exotic: boolean
  detail: boolean

  constructor(spec: CarSpec, color: string, detail: boolean) {
    this.spec = spec
    this.m = finishes(color)
    this.half = spec.size[0] / 2
    this.width = spec.size[1] / 2
    this.radius = spec.wheels[2]
    this.exotic = spec.size[2] < 1.21
    this.low = this.exotic ? .108 : .142
    this.detail = detail
  }

  belt(s: number) { return spline(this.spec.belt, (1 + s) / 2) }

  wheelDistance(s: number) {
    const [front, rear] = this.spec.wheels
    return this.half * Math.min(Math.abs(s - front), Math.abs(s - rear))
  }

  span(s: number) {
    const flare = this.spec.id === 'drift' ? .039 : .011
    return this.width * spline(this.spec.taper, (1 + s) / 2) + flare * Math.exp(-6 * this.wheelDistance(s) ** 2)
  }

  floor(s: number) {
    const d = this.wheelDistance(s), r = this.radius + .037
    if (d > r + .022) return this.low
    if (d > r) return mix(this.radius, this.low, (d - r) / .022)
    return this.radius + Math.sqrt(Math.max(0, r * r - d * d))
  }

  depth(s: number, f: number, y: number) {
    const curve = this.spec.id === 'muscle' ? .07 : this.exotic ? .22 : .15
    const inset = curve * f ** 3 + Math.max(0, this.belt(s) - y) * .11 + (s < 0 ? .055 : .012) * f
    return s * this.half - Math.sign(s) * ease((Math.abs(s) - .787) / .213) * inset
  }

  crown(s: number, f: number) {
    const h = this.belt(s)
    const shoulder = (this.exotic ? .08 : .042) + Math.max(0, this.radius * 2 + .098 - h)
    const bump = shoulder * Math.exp(-4.85 * this.wheelDistance(s) ** 2)
    const ridge = Math.exp(-((f - .828) ** 2) * 13)
    const trough = Math.exp(-((f - .52) ** 2) * 92)
    return h - f * f * .031 + bump * ridge - (this.exotic ? .025 : .007) * trough * ease((-s - .19) * 3)
      - .031 * ease((f - .858) / .103)
  }

  hood(side: number) {
    return new Panel(this.p, (s, f, o) => {
      const y = this.crown(s, f)
      return [side * f * this.span(s), y + o, this.depth(s, f, y)]
    })
  }

  flank(side: number) {
    return new Panel(this.p, (s, t, o) => {
      const shoulder = this.crown(s, .95)
      const bottom = this.floor(s)
      const y = mix(shoulder, bottom, t)
      const flare = ease((this.radius + .14 - this.wheelDistance(s)) / .12)
      const bevel = .052 * (1 - ease(t / .25))
      const undercut = (1 - .83 * flare) * (.065 * t + (this.exotic ? .056 : .014) * Math.sin(t * Math.PI))
      const f = 1.002 - bevel - undercut + .013 * ease((t - .83) / .15)
      return [side * (this.span(s) * f + o), y, this.depth(s, f, y)]
    })
  }

  bumper(end: number, side: number) {
    return new Panel(this.p, (f, h, o) => {
      const x = f * this.span(end)
      const y = mix(this.low, this.crown(end, Math.min(.95, f)), h)
      return [side * x, y, this.depth(end, f, y) + o * end]
    })
  }

  skin() {
    const { m, p, spec, half, radius: r, detail } = this
    const steps = detail ? 186 : 92
    p.box(m.dark, [0, this.low + .056, 0], [this.width * 1.48, .108, half * 1.81])
    for (const side of [-1, 1]) {
      const top = this.hood(side), flank = this.flank(side)
      p.patch(m.paint, steps, detail ? 26 : 14, (u, v) => top.at(u * 2 - 1, v * .95, 0))
      p.patch(m.paint, steps, 13, (u, v) => flank.at(u * 2 - 1, v, 0))
      p.patch(m.dark, steps, 1, (u, v) => {
        const point = flank.at(u * 2 - 1, 1, -v * .33)
        point[1] -= .012
        return point
      })
      for (const end of [-1, 1]) {
        const face = this.bumper(end, side)
        p.patch(m.paint, 32, 10, (u, v) => face.at(u, v, 0))
        p.patch(m.paint, 3, 13, (u, v) => {
          const a = face.at(1, 1 - v, 0), b = flank.at(end, v, 0)
          return [mix(a[0], b[0], u), a[1], mix(a[2], b[2], u)]
        })
        p.patch(m.carbon, 28, 3, (u, v) => {
          const q = face.at(u, 0, .057 * v)
          q[1] -= .028 * v
          q[0] *= 1 + .06 * v
          return q
        })
        p.patch(m.carbon, 28, 1, (u, v) => {
          const q = face.at(u, 0, .057)
          return [q[0] * 1.06, q[1] - .028 + .036 * v, q[2]]
        })
      }
      for (const axle of spec.wheels.slice(0, 2)) {
        p.patch(spec.id === 'drift' ? m.carbon : m.paint, 68, 4, (u, v) => {
          const a = Math.PI * u, d = r + .025 + .035 * v
          const s = axle + Math.cos(a) * d / half
          return [side * (this.span(s) + .012 * Math.sin(v * Math.PI) - .009 * v),
            r + Math.sin(a) * d, half * s]
        })
        p.beam(m.dark, [side * this.span(axle) * .728, r, half * axle], [side * (this.span(axle) - .075), r, half * axle],
          2 * r + .032, 2 * r + .032, 40)
      }
      const [front, back] = spec.wheels
      const a = front + (r + .05) / half, b = back - (r + .05) / half
      for (const end of [-1, 1]) {
        const f = (end < 0 ? front : back) + end * (r + .063) / half
        flank.quad(m.carbon, [end, .782], [f, .897], [f, 1.016], [end, 1.029], .021)
        flank.line(m.carbon, .038, .032, [end, .99], [f, .99])
      }
      flank.quad(m.carbon, [a, .953], [b, .76], [b, 1.025], [a, 1.025], .027)
      p.patch(m.carbon, 24, 2, (u, v) => {
        const q = flank.at(mix(a, b, u), 1, v * .071)
        q[1] -= v * .035
        return q
      })
      flank.line(m.paint, .017, .034, [a, .95], [b - .045, .88], [b, .765])
      this.doors(side)
    }
  }

  private doors(side: number) {
    const { spec, m, p } = this
    const sedan = spec.id === 'turbo' || spec.id === 'sport'
    const wing = this.flank(side)
    const a = spec.wheels[0] + (this.radius + .09) / this.half
    const b = spec.wheels[1] - (this.radius + .092) / this.half
    const mid = sedan ? .037 : b - .078
    if (this.detail) {
      wing.line(m.gap, .0065, .002, [a, 0], [a + .011, .47], [a + .045, .878], [mid - .064, .878],
        [mid, .47], [mid + .025, 0])
      if (sedan) wing.line(m.gap, .0065, .002, [mid - .04, .88], [b - .068, .88], [b + .008, .4], [b + .025, 0])
    }
    for (const s of sedan ? [mid, b] : [mid]) {
      p.beam(this.exotic ? m.dark : m.metal, wing.at(s - .084, .209, .006), wing.at(s - .015, .209, .006), .021, .026)
    }
    if (this.exotic || spec.id === 'track' || spec.id === 'drift') {
      const start = this.exotic ? -.208 : .095
      const lower = spec.id === 'wedge' ? .49 : .78
      const end = b + .028
      wing.quad(m.carbon, [start, .89], [b - .135, .17], [end, .071], [b, .873], .014, 22)
      wing.quad(m.dark, [start + .057, .82], [b - .103, .24], [end - .019, .147], [b - .045, lower], .027, 18)
      wing.line(m.paint, .026, .028, [start, .89], [b - .14, .176], [end, .061])
      if (spec.id === 'aero') {
        wing.quad(m.paint, [start, .91], [.058, .65], [b - .011, .177], [b - .112, .66], .049, 22)
        wing.line(m.metal, .009, .052, [start, .924], [b - .112, .661], [b - .013, .193])
      }
    } else if (spec.id === 'gt' || spec.id === 'sport') {
      wing.quad(m.carbon, [a, .14], [a + .17, .15], [a + .037, .25], [a, .39])
      wing.line(m.chrome, .013, .01, [a, .141], [a + .238, .149])
    } else if (spec.id === 'jdm' || spec.id === 'muscle') {
      wing.quad(m.carbon, [a, .71], [b, .71], [b, .79], [a, .79])
      wing.line(m.metal, .012, .011, [a, .684], [b, .684])
    }
  }
}
