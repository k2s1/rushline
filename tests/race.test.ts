import test from 'node:test'
import assert from 'node:assert/strict'
import { cars } from '../src/cars/roster.ts'
import { randomStream } from '../src/lib/math.ts'
import { Race, CLOCK_STEP } from '../src/physics/race.ts'
import { LIMIT } from '../src/physics/vehicle.ts'
import { Track } from '../src/world/track.ts'

const drive = { throttle: true, brake: false, drift: false, steer: 0 }

test('the elevated circuit is closed, banked, smooth through the seam and has both turn directions', () => {
  const track = new Track(), { length } = track
  assert.ok(track.frame(0).point.distanceTo(track.frame(length).point) < .001)
  assert.ok(track.frame(-1).point.distanceTo(track.frame(length - 1).point) < .001)
  assert.ok(track.nodes.some(f => f.right.y > .08) && track.nodes.some(f => f.right.y < -.08))
  assert.ok(track.frame((track.bridge[0] + track.bridge[1]) / 2).point.y > 18)
  for (let i = 0; i < track.nodes.length; i++) {
    const f = track.nodes[i], next = track.nodes[(i + 1) % track.nodes.length]
    assert.ok(f.dir.dot(next.dir) > .998 && f.point.distanceTo(next.point) < 1.1)
    assert.ok(Math.abs(f.up.dot(f.dir)) < 1e-6)
  }
})

test('every model gets five distinct non-player opponents near its class', () => {
  for (const player of cars) {
    const race = new Race(player)
    assert.equal(race.position, 6)
    assert.equal(race.rivals.length, 5)
    assert.equal(new Set(race.field.map(c => c.spec.id)).size, 6)
    for (const bot of race.rivals) assert.ok(Math.abs(bot.spec.top - player.top) <= 115)
  }
})

test('blue and gold pickups add charge once and respawn after the player leaves', () => {
  for (const gold of [false, true]) {
    const r = new Race(cars[10])
    const i = r.track.bottles.findIndex(b => b.gold === gold)
    const b = r.track.bottles[i]
    r.player.distance = b.distance
    r.player.lane = b.lane
    r.player.nitro.charge = 0
    r.step(CLOCK_STEP, drive)
    assert.equal(r.player.nitro.charge, gold ? 43 : 23)
    r.step(CLOCK_STEP, drive)
    assert.equal(r.player.nitro.charge, gold ? 43 : 23)
    for (let j = 0; j < 293; j++) r.step(CLOCK_STEP, drive)
    assert.equal(r.unavailable[i], 0)
  }
})

test('boost or a hard hit causes a knockdown and refill; a close pass scores a near miss', () => {
  for (const mode of ['boost', 'slam', 'pass']) {
    const messages: string[] = []
    const r = new Race(cars[4], event => messages.push(event), randomStream(42))
    const bot = r.rivals[0], p = r.player
    p.distance = 72
    bot.distance = 72.1
    bot.lane = p.lane + (mode === 'pass' ? 2.47 : 0)
    bot.speed = mode === 'boost' ? 54 : 35
    p.speed = 56
    p.nitro.charge = 30
    if (mode === 'boost') p.boost()
    r.step(CLOCK_STEP, drive)
    assert.ok(messages.includes(mode === 'pass' ? 'near' : 'knockdown'))
    assert.equal(bot.wiped > 0, mode !== 'pass')
    assert.ok(p.nitro.charge > 30)
  }
})

test('three laps from the starting grid to six ordered finish times, with both a win and a loss possible', () => {
  const positions: number[] = []
  for (const skilled of [true, false]) {
    const r = new Race(cars[10], undefined, randomStream(62)), p = r.player
    assert.throws(() => r.results())
    for (let i = 0; i < 24000 && !r.done; i++) {
      const bend = r.track.bend(p.distance + p.speed * .29)
      const desired = bend * p.speed ** 2 * .112 - p.lane * 1.08 - p.sideSpeed * .17
      if (skilled && ((!p.nitro.stage && p.nitro.charge > 32) || p.nitro.perfect)) p.boost()
      r.step(CLOCK_STEP, { ...drive, steer: skilled && Math.abs(desired) > 4 ? Math.sign(desired) : 0,
        drift: skilled && Math.abs(bend) > .009 })
      assert.ok(r.field.every(c => Math.abs(c.lane) <= LIMIT))
    }
    assert.ok(r.done)
    assert.equal(r.lapTimes.length, 3)
    assert.ok(Math.abs(r.lapTimes.reduce((a, b) => a + b) - p.time!) < 1e-6)
    const order = r.results()
    positions.push(1 + order.indexOf(p))
    assert.equal(r.position, 1 + order.indexOf(p))
    assert.equal(order.length, 6)
    assert.ok(order.every((c, i) => c.time && (i === 0 || c.time >= order[i - 1].time!)))
  }
  assert.deepEqual(positions, [1, 6])
})
