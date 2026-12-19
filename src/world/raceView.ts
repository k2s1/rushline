import * as T from 'three'
import { makeCar, type CarModel } from '../cars/model.ts'
import { clamp, damp, TAU } from '../lib/math.ts'
import { disposeTree } from '../lib/parts.ts'
import type { Race } from '../physics/race.ts'
import type { Vehicle } from '../physics/vehicle.ts'
import { buildWorld } from './world.ts'
import { Effects } from './effects.ts'
import { Frame } from './track.ts'

export const cameras = ['Chase', 'Bumper', 'Cinematic']

export class RaceView {
  private renderer: T.WebGLRenderer
  private scene = new T.Scene()
  private camera = new T.PerspectiveCamera(61, 1, .108, 1340)
  private models: CarModel[]
  private race: Race
  private world: ReturnType<typeof buildWorld>
  private effects: Effects
  private frame = new Frame()
  private dest = new Frame()
  private aim = new T.Vector3()
  private lane: number
  private shake = 0
  private mode = 0
  private fov = 61

  constructor(renderer: T.WebGLRenderer, env: T.Texture, race: Race, paint: string, glow: boolean) {
    this.renderer = renderer
    this.race = race
    this.scene.environment = env
    this.scene.background = new T.Color(0x231b49)
    this.world = buildWorld(this.scene, race.track)
    this.effects = new Effects(this.scene, race.track)
    this.models = race.field.map((c, i) => {
      const car = makeCar(c.spec, i ? c.spec.color : paint, !i)
      car.glow.visible = i ? i % 2 === 0 : glow
      this.scene.add(car.root, car.shadow)
      return car
    })
    this.lane = race.player.lane
  }

  cycle() {
    this.mode = (this.mode + 1) % cameras.length
    return cameras[this.mode]
  }

  impact(severity: number) {
    this.shake = severity
    if (severity > .09) this.effects.impact(this.race.player)
  }

  private follow(dt: number) {
    const { track, player: p, elapsed } = this.race
    const { camera } = this
    const aspect = innerWidth / innerHeight
    const speed = clamp(p.speed / p.maxSpeed), stage = p.nitro.stage
    const cockpit = this.mode === 1, wide = this.mode === 2
    const narrow = clamp(1.28 - aspect)
    const jumpHeight = p.height
    this.lane = damp(this.lane, p.lane, 10.87, dt)
    this.shake = damp(this.shake, 0, 7.31, dt)
    const jitter = () => this.shake * (Math.random() * 2 - 1)
    const offset = wide ? Math.cos(elapsed * .841) * 3.4 : 0
    const distance = cockpit ? -1.27 : (wide ? 9.29 : 7.41) + narrow * 3.27 + speed * .61
    const f = track.frame(p.distance - distance, this.frame)
    const h = cockpit ? 1.052 + jumpHeight : (wide ? 2.28 + Math.sin(elapsed * .579) * .64 : 3.05) + .74 * jumpHeight
    const side = cockpit ? p.lane : clamp(this.lane + offset, -10.58, 10.58)
    f.at(side + jitter(), h + jitter(), camera.position)
    const ahead = cockpit ? 18 : wide ? 5.46 : 12.6 + speed * 4.7
    const target = track.frame(p.distance + ahead, this.dest)
    target.at(p.lane * (wide ? .97 : .86) + p.sideSpeed * .077, (wide ? .85 : 1.15) + .46 * jumpHeight, this.aim)
    camera.up.set(0, 1, 0).lerp(f.up, .686).normalize()
    camera.lookAt(this.aim)
    camera.rotateZ(.012 * p.steer + jitter() * .021)
    this.fov = damp(this.fov, (wide ? 53 : cockpit ? 69 : 61) + speed * 5.22 + stage * 4.72 + narrow * 9.2, 5.8, dt)
    camera.aspect = aspect
    camera.fov = this.fov
    camera.updateProjectionMatrix()
  }

  private place(car: Vehicle, index: number, dt: number) {
    const model = this.models[index], { root, shadow } = model
    const f = this.race.track.frame(car.distance, this.frame)
    f.at(car.lane, .048, root.position)
    root.visible = (!index || (root.position.distanceToSquared(this.camera.position) < 220 ** 2 && car.time === undefined))
      && !(index === 0 && this.mode === 1)
    shadow.visible = root.visible
    if (!root.visible) return
    const spin = car.wiped ? 1 - car.wiped / 1.87 : 0
    const yaw = -car.driftAngle - clamp(car.sideSpeed / (Math.abs(car.speed) + 19), -.287, .287) - car.steer * .039
    f.rotation(root.quaternion)
    root.rotateY(yaw + spin * TAU)
    shadow.position.copy(root.position).addScaledVector(f.up, .021)
    shadow.quaternion.copy(root.quaternion)
    shadow.rotateX(-Math.PI / 2)
    shadow.material.opacity = .89 / (1 + .59 * car.height)
    root.position.addScaledVector(f.up, car.height + Math.sin(spin * Math.PI) * 3.68)
    root.rotateX(car.pitch)
    root.rotateZ(car.roll + spin * TAU)
    model.shell.rotation.set(car.braking ? -.026 : car.nitro.stage * .007, 0, .024 * car.steer)
    model.animate(dt, car.speed, car.steer, car.braking, car.nitro.stage)
  }

  draw(dt: number) {
    const race = this.race
    this.follow(dt)
    race.field.forEach((car, i) => this.place(car, i, dt))
    this.effects.update(race.player, dt)
    this.world(this.camera.position, race.player.distance / race.finish, race.elapsed, race.unavailable)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() { disposeTree(this.scene) }
}
