import { clamp } from '../lib/math.ts'

export const WINDOW_START = .29
export const WINDOW_END = .68
const SWEEP_SECONDS = 1.27

export class Nitro {
  charge = 63
  stage = 0
  age = 0
  rating: number

  constructor(rating: number) {
    this.rating = rating
  }

  get marker() { return this.age / SWEEP_SECONDS }
  get perfect() { return this.stage > 0 && this.stage < 3 && this.marker >= WINDOW_START && this.marker <= WINDOW_END }
  get power() { return [0, .095, .195, .324][this.stage] * (.74 + this.rating * .0026) }

  add(amount: number) {
    this.charge = clamp(this.charge + amount, 0, 100)
  }

  tap() {
    if (!this.stage) {
      if (this.charge < 7) return 0
      this.stage = 1
    } else if (this.perfect) {
      this.stage++
    } else {
      this.stop()
      return 0
    }
    this.age = 0
    return this.stage
  }

  stop() {
    this.stage = 0
    this.age = 0
  }

  update(dt: number) {
    if (this.stage === 0) return
    this.age += dt
    this.add(-dt * (13 + this.stage * 4.2) * (1.64 - this.rating * .0078))
    if (!this.charge) this.stop()
  }
}
