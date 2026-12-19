import { Driver, grid } from '../ai/driver.ts'
import type { CarSpec } from '../cars/roster.ts'
import { clamp, mod } from '../lib/math.ts'
import { LAPS, Track } from '../world/track.ts'
import { LIMIT, Vehicle, type Input, type Notify } from './vehicle.ts'

export const CLOCK_STEP = 1 / 100

export class Race {
  track = new Track()
  player: Vehicle
  rivals: Driver[]
  field: Vehicle[]
  elapsed = 0
  lapStart = 0
  lapTimes: number[] = []
  unavailable = this.track.bottles.map(() => 0)
  points = 0
  private lastDistance: number[] = []

  constructor(spec: CarSpec, notify: Notify = () => {}, random = Math.random) {
    this.player = new Vehicle(spec, 5, (type, title, points) => {
      this.points += points ?? 0
      notify(type, title, points)
    })
    this.rivals = grid(spec, random).map((car, i) => new Driver(car, i, random))
    this.field = [this.player, ...this.rivals]
  }

  get finish() { return this.track.length * LAPS }
  get lap() { return clamp(1 + this.lapTimes.length, 1, LAPS) }
  get position() {
    const player = this.player
    let rank = 1
    for (const rival of this.rivals) {
      if (rival.time !== undefined ? rival.time < (player.time ?? Infinity) : rival.distance > player.distance) rank++
    }
    return rank
  }
  get done() { return this.player.time !== undefined }

  step(dt: number, input: Input) {
    if (this.done) return
    const { player, track } = this
    const seconds = dt * (player.slowMotion ? .52 : 1)
    player.drive(seconds, input, track.bend(player.distance))
    this.tick(seconds)
  }

  private tick(dt: number) {
    const { player, track, field } = this
    for (const bot of this.rivals) bot.pilot(dt, this.elapsed, track, field, player)
    for (let i = 0; i < this.unavailable.length; i++) this.unavailable[i] = Math.max(0, this.unavailable[i] - dt)
    this.elapsed += dt
    for (let i = 0; i < field.length; i++) {
      const car = field[i]
      if (car.time !== undefined) continue
      this.lastDistance[i] = car.distance
      car.advance(dt, track)
      if (car === player && car.distance >= (this.lapTimes.length + 1) * track.length) {
        const crossing = this.elapsed - (car.distance - (this.lapTimes.length + 1) * track.length) / car.speed
        this.lapTimes.push(crossing - this.lapStart)
        this.lapStart = crossing
        if (this.lapTimes.length < LAPS) player.notify('lap', this.lap === LAPS ? 'Final lap' : `Lap ${this.lap}`)
      }
      if (car.distance >= this.finish) {
        car.time = this.elapsed - (car.distance - this.finish) / car.speed
        continue
      }
      if (!car.wiped && car.height < 2.17) this.collect(car)
    }
    for (let i = 0; i < field.length; i++) {
      if (field[i].time !== undefined || field[i].wiped) continue
      for (let j = i + 1; j < field.length; j++) {
        if (field[j].time === undefined && !field[j].wiped) this.contact(field[i], field[j], j)
      }
    }
  }

  private collect(car: Vehicle) {
    const d = mod(car.distance, this.track.length)
    for (let i = 0; i < this.unavailable.length; i++) {
      const bottle = this.track.bottles[i]
      if (this.unavailable[i] || Math.abs(d - bottle.distance) > 1.78 || Math.abs(car.lane - bottle.lane) > 1.82) continue
      this.unavailable[i] = 2.8
      car.nitro.add(bottle.gold ? 43 : 23)
      car.notify('pickup', bottle.gold ? 'Gold nitro' : 'Nitro pickup', bottle.gold ? 150 : 75)
    }
  }

  private contact(a: Vehicle, b: Vehicle, index: number) {
    const gap = a.distance - b.distance
    const longitudinal = Math.abs(gap)
    if (longitudinal > 5.3 || Math.abs(a.height - b.height) > 1.58) return
    const diff = a.lane - b.lane, lateral = Math.abs(diff)
    const width = (a.spec.size[1] + b.spec.size[1]) * .47
    if (lateral > width) {
      if (a === this.player && !b.nearCooldown && !a.collisionCooldown && lateral < width + 1.35 &&
        a.speed > 33 && gap >= 0 && this.lastDistance[0] < this.lastDistance[index]) {
        b.nearCooldown = 3
        a.nitro.add(9)
        a.notify('near', 'Near miss!', 150)
      }
      return
    }
    if (longitudinal >= (a.spec.size[0] + b.spec.size[0]) * .452 || a.collisionCooldown || b.collisionCooldown) return
    const side = Math.sign(diff) || 1
    const force = (Math.max(a.speed - b.speed, 0) + Math.abs(a.sideSpeed - b.sideSpeed) * 1.3) * a.spec.mass
    const slam = a.speed > 34 && (force > 12.1 || (a.speed > 67 && force > 5.65))
    if (a === this.player && (slam || a.nitro.stage && a.speed > 15)) {
      b.wiped = 1.87
      b.collisionCooldown = 2.78
      b.sideSpeed = -side * 12.7
      b.speed *= .42
      b.nitro.stop()
      b.height = b.roll = b.pitch = b.airborne = b.barrel = 0
      b.ramp = undefined
      a.nitro.add(44)
      a.notify('knockdown', 'Knockdown!', 750)
      return
    }
    const total = a.spec.mass + b.spec.mass
    const nudge = 9.4 + .27 * Math.abs(a.sideSpeed - b.sideSpeed)
    a.sideSpeed = side * nudge * b.spec.mass / total
    b.sideSpeed = -side * nudge * a.spec.mass / total
    a.lane = clamp(a.lane + side * .39, -LIMIT, LIMIT)
    b.lane = clamp(b.lane - side * .39, -LIMIT, LIMIT)
    a.collisionCooldown = b.collisionCooldown = .58
    const trailing = gap < 0 ? a : b
    trailing.speed *= .919
    if (a === this.player) a.notify('hit')
  }

  // Run remaining CPU competitors to the line off-screen, not a speed-based time estimate.
  results() {
    if (!this.done) throw new Error('Race in progress')
    while (this.rivals.some(r => r.time === undefined)) this.tick(1 / 40)
    return [...this.field].sort((a, b) => a.time! - b.time!)
  }
}
