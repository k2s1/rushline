export const TAU = Math.PI * 2
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const mod = (n: number, m: number) => ((n % m) + m) % m
export const ease = (x: number) => (x = clamp(x), x * x * (3 - 2 * x))
export const damp = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt))

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function spline(values: number[], t: number) {
  const idx = clamp(t) * (values.length - 1)
  const k = Math.min(values.length - 2, Math.floor(idx))
  const f = idx - k
  const b = values[k], c = values[k + 1]
  const a = values[k - 1] ?? 2 * b - c, d = values[k + 2] ?? 2 * c - b
  return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
}
