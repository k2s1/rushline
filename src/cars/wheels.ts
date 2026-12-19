import * as T from 'three'
import { TAU } from '../lib/math.ts'
import { Parts, type Point } from '../lib/parts.ts'
import type { Body } from './body.ts'

export function fitWheels(body: Body, parent: T.Group) {
  const { spec, m, radius: r, detail } = body
  const { spokes, split } = spec
  const p = new Parts(), wheel = new T.Group()
  const depth = body.exotic ? .312 : .256
  const segments = detail ? 64 : 28
  const polar = (x: number, radius: number, a: number): Point => [x, radius * Math.cos(a), radius * Math.sin(a)]
  function ring(material: T.Material, x1: number, rad1: number, x2: number, rad2: number) {
    p.patch(material, segments, 1, (u, v) => polar(v ? x2 : x1, r * (v ? rad2 : rad1), u * TAU))
  }
  const rim = spec.id === 'muscle' || spec.id === 'jdm' ? .681 : body.exotic ? .814 : .764
  ring(m.rubber, -.006, rim, 0, .884)
  ring(m.rubber, 0, .884, -.01, .947)
  ring(m.rubber, -.01, .947, -.036, 1)
  ring(m.rubber, -.036, 1, -depth + .031, 1)
  ring(m.rubber, -depth + .031, 1, -depth, .941)
  ring(m.dark, -depth, .941, -depth, 0)
  if (detail) {
    ring(m.carbon, -.0001, .9, -.0004, .909)
    for (let j = 1; j < 5; j++) ring(m.dark, -j * depth / 5, 1.002, -j * depth / 5 + .007, 1.002)
  }
  ring(m.carbon, -.004, rim, .004, rim - .026)
  ring(m.metal, .005, rim - .026, .007, rim - .056)
  ring(m.rim, .003, rim - .054, -.08, rim - .061)
  ring(m.dark, -.082, rim - .06, -.083, 0)
  ring(m.rotor, -.056, rim - .132, -.056, .205)
  ring(m.carbon, -.056, .23, -.056, .087)
  if (detail) {
    ring(m.metal, -.055, rim - .148, -.055, rim - .159)
    for (let j = 0; j < 32; j++) {
      const a = TAU * j / 32, d = (rim - .204 - .073 * (j % 2)) * r
      p.beam(m.dark, polar(-.055, d, a), polar(-.054, d, a), .013, .013, 6)
    }
  }
  const width = spokes > 8 ? .05 : split ? .071 : .143
  for (let j = 0; j < spokes; j++) {
    const base = TAU * j / spokes
    for (const side of split ? [1, -1] : [1]) {
      const tip = base + split * side + (spokes % 2 ? .04 : -.113)
      const start = base + (split ? side * .044 : 0)
      const out = r * (rim - .038)
      const a = polar(-.015, r * .132, start - width * 1.51), b = polar(.006, out, tip - width)
      const c = polar(.006, out, tip + width), d = polar(-.015, r * .132, start + width * 1.51)
      const polished = spec.id === 'gt' || spec.id === 'jdm' || spec.id === 'muscle'
      p.face(polished ? m.metal : m.rim, a, b, c, d)
      p.face(m.carbon, a, b, polar(-.028, out, tip - width), polar(-.049, r * .142, start - width * 1.5))
      p.face(m.carbon, c, d, polar(-.049, r * .142, start + width * 1.5), polar(-.028, out, tip + width))
      if (detail || split) p.beam(m.metal, a, b, .007)
    }
  }
  p.beam(m.rim, [-.089, 0, 0], [.002, 0, 0], .131, .131, 20)
  p.beam(m.chrome, [.002, 0, 0], [.007, 0, 0], .073, .073, 18)
  p.beam(m.carbon, [.007, 0, 0], [.009, 0, 0], .063, .063, 18)
  p.beam(m.paint, [.009, 0, 0], [.011, 0, 0], .038, .038, 6)
  if (detail) for (let i = 0; i < 5; i++) {
    p.beam(m.chrome, polar(.002, .052, TAU * i / 5), polar(.009, .052, TAU * i / 5), .015, .015, 6)
  }
  p.build(wheel)
  const wheels: { steer: T.Group, spin: T.Group, front: boolean }[] = []
  for (const side of [-1, 1]) {
    for (const axle of spec.wheels.slice(0, 2)) {
      const steer = new T.Group(), spin = wheel.clone()
      steer.position.set(side * (body.span(axle) - .023), r, axle * body.half)
      if (side < 0) spin.rotation.y = Math.PI
      steer.add(spin)
      parent.add(steer)
      wheels.push({ steer, spin, front: axle < 0 })
      body.p.box(m.caliper, [steer.position.x - side * .038, r + .041, steer.position.z + .473 * r],
        [.027, .176, .069], [.232, 0, 0])
    }
  }
  return wheels
}
