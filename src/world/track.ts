import * as T from 'three'
import { clamp, mix, mod } from '../lib/math.ts'

export const HALF_ROAD = 11.6
export const LAPS = 3
export const GRID = [0, -5.5, -11, -16.5, -22, -27.5]
export const GRID_LANE = 3.05

export interface Ramp { start: number, lane: number, run: number, width: number, roll: boolean }
export interface Bottle { distance: number, lane: number, gold: boolean }

export function rampHeight(ramp: Ramp, along: number, lateral: number) {
  const t = clamp(along / ramp.run)
  const bank = ramp.roll ? clamp(.5 + lateral * Math.sign(ramp.lane) / ramp.width) : 0
  return (2.17 + 2.46 * bank ** 2) * (.52 * t + .48 * t ** 2)
}

const basis = new T.Matrix4(), back = new T.Vector3()

export class Frame {
  point = new T.Vector3()
  dir = new T.Vector3()
  right = new T.Vector3()
  up = new T.Vector3()
  bend = 0

  at(side = 0, height = 0, out = new T.Vector3()) {
    return out.copy(this.point).addScaledVector(this.right, side).addScaledVector(this.up, height)
  }

  rotation(out = new T.Quaternion()) {
    return out.setFromRotationMatrix(basis.makeBasis(this.right, this.up, back.copy(this.dir).negate()))
  }
}

const anchors = [
  [-275, 2, 90], [-275, 2, -136], [-258, 4, -229], [-176, 7, -287], [-67, 9, -289],
  [24, 5, -232], [114, 4, -211], [203, 9, -242], [288, 15, -221], [331, 19, -150],
  [331, 23, 0], [331, 21, 168], [316, 15, 246], [244, 9, 289], [154, 4, 277], [72, 3, 204],
  [21, 3, 209], [-28, 5, 254], [-48, 7, 331], [-121, 8, 389], [-208, 5, 374],
  [-262, 3, 308], [-275, 2, 224],
]

export class Track {
  readonly length: number
  readonly nodes: Frame[] = []
  readonly bridge: [number, number]
  readonly tunnel: [number, number]
  readonly ramps: Ramp[]
  readonly bottles: Bottle[] = []

  constructor() {
    const spline = new T.CatmullRomCurve3(anchors.map(p => new T.Vector3(...p)), true)
    spline.arcLengthDivisions = anchors.length * 256
    const distances = spline.getLengths()
    this.length = spline.getLength()
    const pin = (i: number) => distances[i * 256]
    this.bridge = [pin(9), pin(11)]
    this.tunnel = [pin(17) + 12, pin(21) - 8]
    const count = Math.ceil(this.length)
    for (let i = 0; i < count; i++) {
      const f = new Frame()
      spline.getPointAt(i / count, f.point)
      spline.getTangentAt(i / count, f.dir)
      f.right.set(-f.dir.z, 0, f.dir.x).normalize()
      this.nodes.push(f)
    }
    const delta = new T.Vector3()
    this.nodes.forEach((f, i) => {
      const prev = this.nodes[mod(i - 9, count)], next = this.nodes[(i + 9) % count]
      f.bend = delta.subVectors(next.dir, prev.dir).dot(f.right) / 18
      f.right.applyAxisAngle(f.dir, clamp(f.bend * 9.2, -.153, .153))
      f.up.crossVectors(f.right, f.dir).normalize()
    })
    this.ramps = [
      this.ramp(115, GRID_LANE, false), this.ramp(135, -6.3, true),
      this.ramp(pin(3) + 12, -5.8, false), this.ramp(pin(6) - 63, 6.3, true),
      this.ramp(pin(9) + 54, -5.9, true), this.ramp(pin(10) + 21, 4.4, false),
      this.ramp(pin(13) + 19, 5.9, true), this.ramp(pin(21) + 27, -4.8, false),
    ]
    for (let i = 0; i < 28; i++) {
      const distance = 49 + i * this.length / 28
      if (this.ramps.some(r => distance >= r.start && distance < r.start + r.run + 9)) continue
      const lane = [GRID_LANE, -6, 6, 0, -3, 7, -7][i % 7]
      this.bottles.push({ distance, lane, gold: i % 4 === 2 })
      if (i % 3 === 1) this.bottles.push({ distance, lane: lane < 0 ? 4 : -4, gold: false })
    }
  }

  private ramp(start: number, lane: number, roll: boolean): Ramp {
    return { start, lane, roll, run: roll ? 23 : 21, width: roll ? 6.7 : 7.1 }
  }

  inTunnel(d: number) { return d >= this.tunnel[0] && d <= this.tunnel[1] }
  onBridge(d: number) { return d >= this.bridge[0] && d <= this.bridge[1] }

  bend(distance: number) {
    return this.nodes[Math.floor(mod(distance, this.length) * this.nodes.length / this.length)].bend
  }

  // Rendering, driving, AI and the minimap share this arc-length coordinate system.
  frame(distance: number, out = new Frame()) {
    const f = mod(distance, this.length) * this.nodes.length / this.length
    const index = Math.floor(f), t = f - index
    const a = this.nodes[index], b = this.nodes[(index + 1) % this.nodes.length]
    out.point.lerpVectors(a.point, b.point, t)
    out.dir.lerpVectors(a.dir, b.dir, t).normalize()
    out.right.lerpVectors(a.right, b.right, t).normalize()
    out.up.crossVectors(out.right, out.dir).normalize()
    out.bend = mix(a.bend, b.bend, t)
    return out
  }
}
