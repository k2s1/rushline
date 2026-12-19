import * as T from 'three'
import { Body } from './body.ts'
import { cabin, aerofoil } from './cabin.ts'
import { front, rear } from './trim.ts'
import type { CarSpec } from './roster.ts'
import { fitWheels } from './wheels.ts'
import { halo, paintCanvas } from '../lib/textures.ts'
import { clamp } from '../lib/math.ts'

function contactShadow(spec: CarSpec) {
  const map = paintCanvas(128, 256, c => {
    c.shadowColor = '#000'
    c.shadowBlur = 21
    c.filter = 'blur(5px)'
    c.beginPath()
    c.roundRect(21, 35, 86, 186, 21)
    for (let i = 0; i < 3; i++) c.fill()
    c.filter = 'blur(2px)'
    c.shadowBlur = 5
    for (const axle of spec.wheels.slice(0, 2)) {
      for (const x of [18, 110]) c.fillRect(x - 8, 121 + axle * 96, 16, 14)
    }
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(spec.size[1] * 1.32, spec.size[0] * 1.32),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: .85, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = .016
  return shadow
}

export function makeCar(spec: CarSpec, color = spec.color, detail = true) {
  const root = new T.Group(), shell = new T.Group()
  root.add(shell)
  const body = new Body(spec, color, detail)
  const { m } = body
  body.skin()
  cabin(body)
  front(body)
  rear(body)
  const wheels = fitWheels(body, root)
  body.p.build(shell)
  const spoiler = new T.Group()
  aerofoil(body)
  body.p.build(spoiler)
  shell.add(spoiler)
  const shadow = contactShadow(spec)
  root.add(shadow)
  const light = halo(.59)
  const glow = new T.Mesh(new T.PlaneGeometry(spec.size[1] * 2.3, spec.size[0] * 1.48),
    new T.MeshBasicMaterial({ color: 0x00daff, map: light, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  glow.rotation.x = -Math.PI / 2
  glow.position.y = .023
  glow.renderOrder = 1
  glow.visible = false
  root.add(glow)
  const brake = new T.SpriteMaterial({
    color: 0xff1423, opacity: .38, map: light, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  })
  const led = new T.SpriteMaterial({
    color: 0xbbdeff, opacity: .41, map: light, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  })
  const flames = new T.Group()
  const fire = new T.MeshBasicMaterial({ color: 0x48bfff, transparent: true, opacity: .88, side: T.DoubleSide,
    depthWrite: false, blending: T.AdditiveBlending })
  const plume = new T.SpriteMaterial({ color: 0x62dfff, map: light, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  const core = fire.clone()
  core.color.set(0xf4fdff)
  const [,, height, size] = spec.exhaust
  for (const side of [-1, 1]) {
    const rearLight = new T.Sprite(brake), frontLight = new T.Sprite(led)
    rearLight.position.set(...body.bumper(1, side).at(.766, .819, .094))
    frontLight.position.set(...(body.exotic ? body.hood(side).at(-.912, .773, .062) : body.bumper(-1, side).at(.697, .802, .065)))
    rearLight.scale.set(.94, .418, 1)
    frontLight.scale.set(.621, .243, 1)
    shell.add(rearLight, frontLight)
    const x = Math.max(.17, spec.exhaust[1]) * side
    const z = body.bumper(1, side).at(Math.abs(x), .326, .082)[2]
    for (const mat of [fire, core]) {
      const jet = new T.Mesh(new T.ConeGeometry(size * (mat === core ? .84 : 1.58), mat === core ? .72 : 1.64, 12), mat)
      jet.geometry.rotateX(Math.PI / 2)
      jet.geometry.translate(0, 0, mat === core ? .36 : .82)
      jet.position.set(x, height, z)
      flames.add(jet)
    }
    const flare = new T.Sprite(plume)
    flare.position.set(x, height, z + .209)
    flare.scale.set(1.35, 1.02, 1)
    flames.add(flare)
  }
  flames.visible = false
  shell.add(flames)

  return {
    spec, root, shell, shadow, glow,
    paint(next: string) {
      m.paint.color.set(next)
    },
    animate(dt: number, speed: number, steer: number, braking: boolean, stage: number) {
      for (const w of wheels) {
        if (w.front) w.steer.rotation.y = -steer * .29
        w.spin.rotation.x -= speed * dt / spec.wheels[2]
      }
      brake.opacity = braking ? .96 : .34
      m.red.color.set(braking ? 0xff6c55 : 0xff2131)
      m.rotor.emissive.setRGB(braking ? 1 : 0, braking ? .065 : 0, 0)
      if (spec.wing === 'active') spoiler.position.y = .207 * clamp((speed - 27) / 37) + (braking ? .083 : 0)
      flames.visible = stage > 0
      if (stage) {
        const tint = [0, 0x279aff, 0xff7034, 0xc148ff][stage]
        fire.color.set(tint)
        plume.color.set(tint)
        for (const jet of flames.children) jet.scale.z = .45 + stage * .287 + Math.random() * .38
      }
    },
  }
}

export type CarModel = ReturnType<typeof makeCar>
