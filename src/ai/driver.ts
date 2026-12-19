import { cars, type CarSpec } from '../cars/roster.ts'
import { clamp, damp, mix } from '../lib/math.ts'
import { Vehicle } from '../physics/vehicle.ts'
import type { Track } from '../world/track.ts'

export function grid(player: CarSpec, random: () => number) {
  const rank = (car: CarSpec) => 'DCBAS'.indexOf(car.tier)
  const proximity = (car: CarSpec) => Math.abs(rank(player) - rank(car)) * 42 + Math.abs(car.top - player.top)
  const nearest = cars.filter(c => c !== player).sort((a, b) => proximity(a) - proximity(b)).slice(0, 5)
  for (let i = nearest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[nearest[i], nearest[j]] = [nearest[j], nearest[i]]
  }
  return nearest
}

export class Driver extends Vehicle {
  private bias: number
  private reaction: number
  private skill: number
  private pass = 0
  private target = 0
  private nextBoost: number

  constructor(spec: CarSpec, slot: number, random: () => number) {
    super(spec, slot)
    this.bias = (slot - 2) * 1.86
    this.reaction = .11 + random() * .43
    this.skill = .885 + slot * .022 + random() * .018
    this.nextBoost = 6 + random() * 6
  }

  pilot(dt: number, time: number, track: Track, field: Vehicle[], player: Vehicle) {
    if (time < this.reaction || this.time !== undefined) return
    if (this.wiped) {
      this.speed = damp(this.speed, 12, 1.89, dt)
      this.sideSpeed *= .94
      return
    }
    const v = this.speed, d = this.distance
    const bend = track.bend(d + 9), ahead = track.bend(d + 24 + v * .54)
    const worst = Math.max(Math.abs(bend), Math.abs(ahead), Math.abs(track.bend(d + v * .43)))
    const turn = clamp(bend * 416 - ahead * 260, -5.88, 5.88)
    const drift = Math.sin(d * .014 + this.bias) * 1.42
    let lane = clamp(this.bias + drift + turn, -8.6, 8.6)
    let obstruction = Infinity
    this.pass -= dt
    if (this.pass <= 0) {
      for (const other of field) {
        if (other === this || other.wiped || other.time !== undefined) continue
        const gap = other.distance - d
        if (gap < -3 || gap > 34 || Math.abs(other.lane - this.lane) > 3.24) continue
        if (gap >= 0) obstruction = Math.min(obstruction, gap)
        if (gap < 0 || v + 4.62 < other.speed) continue
        let side = other.lane > this.lane ? -1 : 1
        if (Math.abs(other.lane + side * 4) > 8.6) side *= -1
        this.target = other.lane + side * 4
        this.pass = .66 + .013 * gap
        break
      }
    }
    if (this.pass > 0) lane = this.target
    if (this.ramp || this.airborne) lane = this.lane
    const gridWeight = clamp((time - .79) / 2.74)
    const delta = (lane - this.lane) * gridWeight
    this.sideSpeed = damp(this.sideSpeed, clamp(delta * 2.12, -9.1, 9.1), 5.1, dt)
    this.steer = clamp(this.sideSpeed / 11 + bend * 32, -1, 1)
    const gap = player.time === undefined ? player.distance - this.distance : 0
    const rubber = 1 + clamp(gap / 695, -.161, .137)
    const corner = clamp(1 - worst * (5.5 + .064 * player.maxSpeed) * (1.58 - this.spec.handling * .006), .663, 1)
    if (time > this.nextBoost && corner > .948 && this.nitro.charge > 12) {
      this.nitro.tap()
      this.nextBoost = time + 9.32 + Math.abs(this.bias)
    }
    if (this.nitro.age > 1.85 || corner < .86) this.nitro.stop()
    const baseline = mix(player.maxSpeed, this.maxSpeed, .155) * this.skill
    const target = baseline * rubber * corner * (1 + this.nitro.power) * (obstruction < 5 ? .886 : 1)
    this.braking = v > target + 4
    const sprint = mix(player.spec.sprint, this.spec.sprint, .247)
    const accel = 27.78 / sprint * this.skill * (1 - .45 * clamp((v - 27) / (player.maxSpeed - 27)))
    this.speed = clamp(target, v - dt * 21, v + dt * (accel + this.nitro.power * 65))
    if (!this.nitro.stage) this.nitro.add(dt * (1.35 + worst * 82))
  }
}
