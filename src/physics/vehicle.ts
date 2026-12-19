import type { CarSpec } from '../cars/roster.ts'
import { clamp, damp, ease, mix, mod, TAU } from '../lib/math.ts'
import { GRID, GRID_LANE, HALF_ROAD, rampHeight, type Ramp, type Track } from '../world/track.ts'
import { Nitro } from './nitro.ts'

export interface Input {
  throttle: boolean
  brake: boolean
  steer: number
  drift: boolean
}
export type Feedback = 'hit' | 'knockdown' | 'boost' | 'pickup' | 'gear' | 'land' | 'drift' | 'near' | 'lap' | 'reset'
export type Notify = (type: Feedback, title?: string, points?: number) => void
export const LIMIT = HALF_ROAD - 1.24
const KPH100 = 100 / 3.6
const GEARS = [0, .169, .291, .429, .567, .72, .868, 1.08]

export class Vehicle {
  spec: CarSpec
  nitro: Nitro
  distance: number
  lane: number
  speed = 0
  sideSpeed = 0
  steer = 0
  driftAngle = 0
  driftMeters = 0
  driftSide = 0
  counterTime = 0
  braking = false
  hitCooldown = 0
  collisionCooldown = 0
  nearCooldown = 0
  wiped = 0
  height = 0
  pitch = 0
  roll = 0
  airborne = 0
  flight = 0
  launchHeight = 0
  launchRoll = 0
  barrel = 0
  clean = true
  ramp?: Ramp
  time?: number
  gear = 1
  rpm = .14
  notify: Notify

  constructor(spec: CarSpec, slot: number, notify: Notify = () => {}) {
    this.spec = spec
    this.nitro = new Nitro(spec.nitro)
    this.distance = GRID[slot]
    this.lane = (slot % 2 ? 1 : -1) * GRID_LANE
    this.notify = notify
  }

  get maxSpeed() { return this.spec.top / 3.6 }
  get multiplier() { return 1 + Math.floor(Math.abs(this.driftAngle) * 3.85) }
  get slowMotion() { return this.barrel !== 0 && this.airborne > .19 * this.flight && this.airborne < .594 * this.flight }

  reset() {
    this.lane = this.sideSpeed = this.steer = this.driftAngle = this.driftMeters = this.driftSide = this.counterTime = 0
    this.roll = this.pitch = this.height = this.airborne = this.barrel = 0
    this.ramp = undefined
    this.speed = clamp(this.speed, 0, 22)
    this.collisionCooldown = 1.2
    this.nitro.stop()
    this.notify('reset', 'Back on track')
  }

  boost() {
    const stage = this.nitro.tap()
    if (stage) this.notify('boost', ['', 'Nitro', 'Perfect nitro', 'Shockwave'][stage])
  }

  drive(dt: number, input: Input, bend: number) {
    const { nitro, spec } = this
    this.braking = input.brake
    if (input.brake) nitro.stop()
    this.steer = damp(this.steer, input.steer, 8.9 + spec.handling * .064, dt)
    const grounded = !this.airborne && !this.ramp
    const drift = grounded && input.drift && this.speed > 12 && (this.driftSide || Math.abs(this.steer) > .16)
    if (drift) {
      if (!this.driftSide) this.driftSide = Math.sign(this.steer)
      const counter = this.steer * this.driftSide < -.23
      this.counterTime = counter ? this.counterTime + dt : 0
      if (this.counterTime > spec.slide * .49) {
        this.driftSide *= -1
        this.counterTime = 0
      }
      const angle = (.343 + .369 * Math.abs(this.steer) + .053 * spec.slide) * (counter ? .66 : 1)
      this.driftAngle = damp(this.driftAngle, angle * this.driftSide, 5 / spec.slide, dt)
      this.driftMeters += this.speed * dt
      nitro.add(dt * (4.3 + 3.25 * this.multiplier) * (counter ? 1.3 : 1))
    } else {
      if (this.driftMeters >= 6) {
        this.notify('drift', `Drift ${Math.round(this.driftMeters)} m`, Math.round(this.driftMeters * this.multiplier))
      }
      this.driftMeters = this.driftSide = this.counterTime = 0
      this.driftAngle = damp(this.driftAngle, 0, 8.4 / spec.slide, dt)
    }
    const limit = this.maxSpeed * (1 + nitro.power)
    const gas = input.throttle || nitro.stage > 0
    if (input.brake) {
      this.speed = Math.max(-12, this.speed - dt * (this.speed > 0 ? 29 : 7.9))
    } else if (gas) {
      if (this.speed <= limit) {
        const beyond = clamp((this.speed - KPH100) / (this.maxSpeed - KPH100))
        const acceleration = KPH100 / spec.sprint * (1 - .55 * beyond) + nitro.power * 88
        this.speed = Math.min(limit, this.speed + acceleration * dt)
      } else this.speed = Math.max(limit, this.speed - 15 * dt)
    } else {
      this.speed = Math.sign(this.speed) * Math.max(0, Math.abs(this.speed) - dt * (3.62 + Math.abs(this.speed) * .047))
    }
    if (drift && !nitro.stage) this.speed = Math.max(0, this.speed - dt * (3.6 + this.speed * .051) / spec.slide)
    const speed = Math.abs(this.speed), grip = spec.handling / 100
    const lock = Math.min(speed * .49, 11.3 + 8.3 * grip)
    const push = this.speed * speed * bend * .115 * (1.29 - .4 * grip)
    const turn = this.steer * lock * Math.sign(this.speed) * (drift ? 1.27 : 1)
    const desired = turn - push * (drift ? .61 : 1)
    this.sideSpeed = damp(this.sideSpeed, desired, !grounded ? 1.52 : drift ? 3.72 / spec.slide : 4.1 + grip * 4.68, dt)
    if (grounded && speed > 0) {
      const load = Math.abs(bend) * speed
      const friction = (Math.abs(this.steer) * 1.3 + load * load * 6.2) * (1.6 - grip)
      this.speed -= Math.sign(this.speed) * Math.min(speed, friction * dt)
    }
    const last = this.gear
    const ratio = speed / this.maxSpeed
    const gear = GEARS.findIndex(t => t > ratio)
    this.gear = this.speed < -.2 ? -1 : gear === -1 ? 7 : gear
    const g = Math.max(this.gear, 1)
    const rev = clamp((ratio - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]))
    this.rpm = damp(this.rpm, mix(g === 1 ? .135 : .566, .992, rev), 21, dt)
    if (this.gear > last && last >= 1) this.notify('gear')
  }

  advance(dt: number, track: Track) {
    this.collisionCooldown = Math.max(0, this.collisionCooldown - dt)
    this.hitCooldown = Math.max(0, this.hitCooldown - dt)
    this.nearCooldown = Math.max(0, this.nearCooldown - dt)
    this.wiped = Math.max(0, this.wiped - dt)
    this.nitro.update(dt)
    const before = this.distance
    this.distance = Math.max(GRID[5] - 38, this.distance + this.speed * dt)
    this.lane += this.sideSpeed * dt
    if (Math.abs(this.lane) >= LIMIT) {
      const edge = Math.sign(this.lane)
      this.lane = edge * LIMIT
      this.clean = false
      if (!this.hitCooldown && Math.abs(this.speed) > 8) {
        this.hitCooldown = .53
        this.speed *= this.airborne ? .88 : .766
        this.notify('hit')
      }
      this.sideSpeed = -edge * clamp(Math.abs(this.sideSpeed) * .6, 2.8, 9.82)
    }
    this.stunt(dt, track, before)
  }

  private stunt(dt: number, track: Track, before: number) {
    if (this.airborne > 0) {
      this.airborne += dt
      const t = clamp(this.airborne / this.flight)
      const arc = 4 * t * (1 - t)
      this.height = this.flight < .5 ? this.launchHeight * (1 - t * t) :
        this.launchHeight * (1 - t) + arc * (this.barrel ? 5.24 : 3.95)
      this.roll = mix(this.launchRoll, this.barrel * TAU, ease(t))
      this.pitch = mix(.164, -.179, t)
      if (t === 1) {
        if (this.clean) {
          this.nitro.add(this.barrel ? 36 : 21)
          this.notify('land', this.barrel ? 'Barrel roll' : 'Air time', this.barrel ? 500 : 250)
        } else this.notify('land')
        this.height = this.roll = this.airborne = this.barrel = this.pitch = 0
      }
      return
    }
    const d = mod(this.distance, track.length)
    if (!this.ramp && this.speed > 0) {
      for (const ramp of track.ramps) {
        const entry = d - ramp.start
        if (entry >= 0 && entry <= this.distance - before + .02 && Math.abs(this.lane - ramp.lane) < ramp.width / 2) {
          this.ramp = ramp
          this.clean = true
          break
        }
      }
    }
    if (this.ramp) {
      const r = this.ramp, u = d - r.start
      this.height = rampHeight(r, u, this.lane - r.lane)
      this.roll = r.roll ? .28 * Math.sign(r.lane) * clamp(u / r.run) : 0
      this.pitch = .118 * clamp(u / r.run)
      if (u < 0 || Math.abs(this.lane - r.lane) > r.width * .61 || u >= r.run) {
        const complete = u >= r.run && this.speed > 12
        this.barrel = r.roll && complete ? Math.sign(r.lane) : 0
        this.flight = complete ? (this.barrel ? 1.18 : .941) : .344
        this.clean &&= complete
        this.launchHeight = this.height
        this.launchRoll = this.roll
        this.airborne = dt
        this.ramp = undefined
      }
    }
  }
}
