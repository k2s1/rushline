import type { CarSpec } from '../cars/roster.ts'
import type { Feedback, Vehicle } from '../physics/vehicle.ts'

export class Engine {
  private ctx = new AudioContext()
  private master = this.ctx.createGain()
  private engine = this.ctx.createGain()
  private filter = this.ctx.createBiquadFilter()
  private tire = this.ctx.createGain()
  private wind = this.ctx.createGain()
  private oscillators: OscillatorNode[] = []
  private noise: AudioBuffer
  private pitch: number
  private muted: boolean
  private paused = false

  constructor(spec: CarSpec, muted: boolean) {
    const ctx = this.ctx
    this.muted = muted
    this.pitch = spec.pitch
    this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    this.master.gain.value = muted ? 0 : .56
    this.filter.type = 'lowpass'
    this.filter.Q.value = .75
    this.filter.connect(this.engine).connect(this.master)
    this.engine.gain.value = 0
    const ratios = spec.tier === 'S' ? [1, 2.005, 3.004, 5.991] : [1, 1.014, 2.003, 3.005]
    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator(), mix = ctx.createGain()
      osc.type = i < 2 ? 'sawtooth' : 'triangle'
      osc.detune.value = 1200 * Math.log2(ratio)
      osc.frequency.value = 40
      mix.gain.value = [.41, .23, .18, .107][i]
      osc.connect(mix).connect(this.filter)
      osc.start()
      this.oscillators.push(osc)
    })
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
    for (const gain of [this.wind, this.tire]) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      src.buffer = this.noise
      src.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = gain === this.wind ? 465 : 2180
      filter.Q.value = gain === this.wind ? .83 : 3.75
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(this.master)
      src.start()
    }
    void ctx.resume()
  }

  private tone(type: OscillatorType | 'noise', from: number, to: number, duration: number, level: number, delay = 0) {
    const ctx = this.ctx, t = ctx.currentTime + delay
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(.0001, t)
    amp.gain.exponentialRampToValueAtTime(level, t + .008)
    amp.gain.exponentialRampToValueAtTime(.0001, t + duration)
    amp.connect(this.master)
    if (type === 'noise') {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
      src.buffer = this.noise
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(from, t)
      filter.frequency.exponentialRampToValueAtTime(to, t + duration)
      src.connect(filter).connect(amp)
      src.start(t)
      src.stop(t + duration)
    } else {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.setValueAtTime(from, t)
      osc.frequency.exponentialRampToValueAtTime(to, t + duration)
      osc.connect(amp)
      osc.start(t)
      osc.stop(t + duration)
    }
  }

  sound(type: Feedback | 'light' | 'go') {
    if (this.muted || this.paused) return
    switch (type) {
      case 'light': this.tone('sine', 522, 518, .252, .364); break
      case 'go': this.tone('triangle', 1035, 1410, .63, .53); break
      case 'boost':
        this.tone('noise', 7200, 227, 1.48, .71)
        this.tone('sawtooth', 91, 484, .366, .132)
        this.tone('sine', 821, 2395, .77, .102)
        break
      case 'gear':
        this.tone('noise', 3400, 470, .214, .39)
        this.tone('triangle', 164, 41, .116, .45)
        this.tone('sine', 1890, 836, .219, .043, .038)
        break
      case 'knockdown':
      case 'hit':
      case 'land': {
        const level = type === 'land' ? .375 : type === 'hit' ? .619 : 1
        this.tone('noise', type === 'land' ? 574 : 4800, 181, .72 * level, level)
        this.tone('triangle', 138, 19, .62, level)
        if (type === 'knockdown') this.tone('noise', 8400, 283, .98, .586, .099)
        break
      }
      case 'lap':
      case 'pickup':
        this.tone('sine', 682, 881, .239, .354)
        this.tone('sine', 1200, 1731, .469, .307, .069)
        break
      case 'near': this.tone('noise', 523, 1863, .441, .39); break
    }
  }

  update(player: Vehicle, throttle: boolean, countdown: boolean) {
    const time = this.ctx.currentTime
    const rpm = countdown && throttle ? .55 + .068 * Math.sin(time * 14) : player.rpm
    const hz = (34 + rpm * 149) * this.pitch * (player.slowMotion ? .81 : 1)
    for (const osc of this.oscillators) osc.frequency.setTargetAtTime(hz, time, .039)
    this.engine.gain.setTargetAtTime((throttle ? .44 : .26) + rpm * .117, time, .075)
    this.filter.frequency.setTargetAtTime(367 + rpm * (throttle ? 1925 : 940), time, .084)
    this.tire.gain.setTargetAtTime(Math.abs(player.driftAngle) * .644, time, .061)
    this.wind.gain.setTargetAtTime(Math.abs(player.speed) / player.maxSpeed * .19 + player.nitro.stage * .051, time, .097)
  }

  volume(muted: boolean, paused: boolean) {
    this.muted = muted
    this.paused = paused
    this.master.gain.setTargetAtTime(muted || paused ? 0 : .56, this.ctx.currentTime, .023)
    if (!paused && !muted && this.ctx.state === 'suspended') void this.ctx.resume()
  }

  dispose() { void this.ctx.close() }
}
