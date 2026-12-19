import * as T from 'three'
import { Parts } from '../lib/parts.ts'
import { halo } from '../lib/textures.ts'
import { District } from './batch.ts'
import { city, props } from './city.ts'
import { raceSigns, roads, structures } from './roads.ts'
import { Atmosphere } from './sky.ts'
import { Track } from './track.ts'

function canister(gold: boolean) {
  const group = new T.Group(), p = new Parts()
  const color = gold ? 0xffbc0d : 0x00abff
  const glass = new T.MeshStandardMaterial({ color, metalness: .48, roughness: .21, emissive: color, emissiveIntensity: .66 })
  const metal = new T.MeshStandardMaterial({ color: 0x8a99ae, metalness: .81, roughness: .25 })
  const white = new T.MeshBasicMaterial({ color: 0xfffddd, side: T.DoubleSide })
  p.beam(glass, [0, -.647, 0], [0, .614, 0], .804, .804, 14)
  p.ellipsoid(glass, [0, .584, 0], [.392, .193, .392])
  p.beam(metal, [0, .704, 0], [0, .943, 0], .46, .46, 14)
  for (const s of [-1, 1]) {
    p.beam(metal, [0, .522 * s, 0], [0, .665 * s, 0], .844, .844, 14)
    p.beam(white, [0, .448 * s, 0], [0, .505 * s, 0], .82, .82, 14)
    p.face(white, [.196, .38, .418 * s], [-.203, -.064, .418 * s], [.061, -.064, .418 * s])
    p.face(white, [-.18, -.384, .418 * s], [.199, .064, .418 * s], [-.066, .064, .418 * s])
  }
  p.build(group)
  const bloom = new T.Sprite(new T.SpriteMaterial({
    color, map: halo(.62), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .69,
  }))
  bloom.scale.set(4.87, 5.19, 1)
  group.add(bloom)
  return group
}

export function buildWorld(scene: T.Scene, track: Track) {
  const district = new District(), sky = new Atmosphere(scene)
  city(district, track)
  props(district, track)
  roads(scene, district, track, sky)
  structures(scene, district, track)
  raceSigns(district, track)
  district.build(scene)
  const gold = canister(true), blue = canister(false)
  const pickups = track.bottles.map(b => {
    const model = (b.gold ? gold : blue).clone()
    const f = track.frame(b.distance)
    f.at(b.lane, 1.61, model.position)
    scene.add(model)
    return { model, y: model.position.y }
  })
  return (eye: T.Vector3, progress: number, time: number, unavailable: number[]) => {
    sky.update(scene, eye, progress, time)
    for (const [i, { model, y }] of pickups.entries()) {
      model.visible = unavailable[i] <= 0 && eye.distanceToSquared(model.position) < 240 ** 2
      if (model.visible) {
        model.rotation.y = time * 2.63 + i
        model.position.y = y + Math.sin(i + time * 4.93) * .186
      }
    }
  }
}
