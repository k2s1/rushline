import * as T from 'three'
import { clamp, TAU } from './math.ts'

export function paintCanvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function halo(strength = .4) {
  return paintCanvas(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(.23, `rgba(255,255,255,${strength})`)
    g.addColorStop(.6, `rgba(255,255,255,${strength * .22})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}

// Floating-point soft boxes give the paint a continuous reflection even off camera.
export function studioMap(renderer: T.WebGLRenderer) {
  const w = 1024, h = w / 2
  const pixels = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++) {
    const a = Math.PI * (j / h - .5), y = Math.sin(a)
    for (let i = 0; i < w; i++) {
      const x = Math.cos(a) * Math.cos(TAU * i / w), z = Math.cos(a) * Math.sin(TAU * i / w)
      let v = y < 0 ? .075 + .16 * -y : .035 + y * y * .7
      const u = Math.abs(x), l = Math.abs(z)
      if (y > 0) {
        const tx = (x + .28 * z) / y, tz = (z - .28 * x) / y
        if (Math.abs(tx) < 1.9 && Math.abs(tz) < 1.25) {
          v += 1.1 * clamp(1 - Math.abs(tz) * .7)
          if (Math.abs(tz + .85) < .1 || Math.abs(tz - .9) < .06) v += 5.5
        }
        if (Math.abs(tx + 1.55) < .18 && Math.abs(tz) < 3.1) v += 4.5
        if (y > .16 && y < .33 && u > .35 && l > .08) v += 1.8 * (y - .16) / .17
        if (y > .085 && y < .122 && (u > .65 || z > 0)) v += 4
        if (x > .4 && l < .32 && y < .72) v += .9
      }
      if (y < -.12 && y > -.25) v += .13
      const offset = 4 * (j * w + i)
      pixels[offset] = v * .93
      pixels[offset + 1] = v * .99
      pixels[offset + 2] = v * 1.12
      pixels[offset + 3] = 1
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromEquirectangular(map)
  pmrem.dispose()
  map.dispose()
  return env
}
