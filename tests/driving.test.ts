import assert from 'node:assert/strict'
import test from 'node:test'
import { cars } from '../src/cars/roster.ts'
import { Nitro } from '../src/physics/nitro.ts'
import { Vehicle, LIMIT } from '../src/physics/vehicle.ts'
import { Track } from '../src/world/track.ts'

const straight = { throttle: true, brake: false, steer: 0, drift: false }
const track = new Track()

test('12 distinct drivetrains reach the displayed 0-100 times and unboosted limits', () => {
  assert.equal(cars.map(c => c.tier).join(''), 'DDDCCCBBBASS')
  const limits = [210, 230, 245, 265, 285, 295, 320, 335, 345, 375, 405, 430]
  assert.equal(new Set(cars.map(c => c.pitch)).size, 12)
  for (const [index, spec] of cars.entries()) {
    const car = new Vehicle(spec, 5)
    let sprint = 0
    for (let i = 1; i <= 2500; i++) {
      car.drive(.01, straight, 0)
      if (!sprint && car.speed * 3.6 >= 100) sprint = i / 100
    }
    assert.ok(Math.abs(sprint - spec.sprint) < .012, spec.name)
    assert.equal(Math.round(car.speed * 3.6), limits[index])
    assert.equal(car.gear, 7)
  }
})

test('normal, timed perfect, shockwave, depletion and mistimed taps', () => {
  const nitro = new Nitro(90)
  assert.equal(nitro.tap(), 1)
  const first = nitro.power
  nitro.update(.54)
  assert.ok(nitro.perfect)
  assert.equal(nitro.tap(), 2)
  assert.ok(nitro.power > first)
  const second = nitro.power
  nitro.update(.51)
  assert.equal(nitro.tap(), 3)
  assert.ok(nitro.power > second)
  nitro.update(9)
  assert.equal(nitro.charge, 0)
  assert.equal(nitro.tap(), 0)
  nitro.add(203)
  assert.equal(nitro.charge, 100)
  nitro.tap()
  nitro.update(.061)
  assert.equal(nitro.tap(), 0)
  assert.equal(nitro.power, 0)
})

test('drift carries through counter-steer, increases charge, scores and recovers', () => {
  let points = 0
  const c = new Vehicle(cars[5], 5, (_, __, bonus) => { points += bonus ?? 0 })
  c.speed = 42
  for (let i = 0; i < 80; i++) c.drive(.01, { ...straight, steer: 1, drift: true }, .009)
  assert.ok(c.driftAngle > .5 && c.multiplier >= 2)
  for (let i = 0; i < 24; i++) c.drive(.01, { ...straight, steer: -1, drift: true }, .009)
  assert.ok(c.driftAngle > 0 && c.steer < 0 && c.nitro.charge > 70)
  for (let i = 0; i < 145; i++) c.drive(.01, straight, 0)
  assert.ok(Math.abs(c.driftAngle) < .01 && points > 30)
})

test('both ramp types take off, slow the roll, land level and reward clean landings only', () => {
  for (const ramp of track.ramps.slice(0, 2)) for (const clean of [true, false]) {
    let bonus = 0, rotation = 0, height = 0, slomo = false
    const car = new Vehicle(cars[7], 5, (action, _, score) => { if (action === 'land') bonus = score ?? 0 })
    car.distance = ramp.start - 1
    car.lane = ramp.lane
    car.speed = 52
    car.nitro.charge = 0
    for (let i = 0; i < 200; i++) {
      car.advance(.01, track)
      if (!clean && car.airborne) car.lane = LIMIT + 1
      rotation = Math.max(rotation, Math.abs(car.roll))
      height = Math.max(height, car.height)
      slomo ||= car.slowMotion
    }
    assert.ok(height >= 4)
    assert.equal(slomo, ramp.roll)
    assert.ok(ramp.roll ? rotation > 6.27 : rotation === 0)
    assert.equal(car.height, 0)
    assert.equal(car.roll, 0)
    assert.equal(bonus, clean ? (ramp.roll ? 500 : 250) : 0)
    assert.equal(car.nitro.charge > 0, clean)
  }
})

test('leaving the side of a ramp early drops the car without a jump bonus', () => {
  const ramp = track.ramps[1]
  const c = new Vehicle(cars[1], 5)
  c.speed = 19
  c.lane = ramp.lane
  c.distance = ramp.start - .1
  for (let i = 0; i < 18; i++) c.advance(.01, track)
  assert.ok(c.height > 0)
  c.lane = 0
  for (let i = 0; i < 50; i++) {
    c.advance(.01, track)
    assert.ok(c.height < 1)
  }
  assert.equal(c.height, 0)
  assert.equal(c.nitro.charge, 63)
})

test('guardrails contain the vehicle, and reset cannot skip distance or retain a jump', () => {
  const c = new Vehicle(cars[11], 5)
  c.speed = c.maxSpeed
  c.lane = -LIMIT + .01
  c.sideSpeed = -35
  c.advance(.02, track)
  assert.ok(c.hitCooldown > 0 && c.speed < c.maxSpeed && c.lane >= -LIMIT)
  c.airborne = .38
  c.roll = 4
  c.height = 5
  c.boost()
  const d = c.distance
  c.reset()
  assert.equal(c.distance, d)
  assert.deepEqual([c.lane, c.airborne, c.nitro.stage, c.roll, c.height, c.sideSpeed], [0, 0, 0, 0, 0, 0])
})
