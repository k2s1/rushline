import * as T from 'three'
import { makeCar, type CarModel } from '../cars/model.ts'
import { cars } from '../cars/roster.ts'
import { clamp, damp } from '../lib/math.ts'
import { disposeTree } from '../lib/parts.ts'
import { buildBay, garageLights } from './bay.ts'

const previews = new Map<string, string>()
const heroAngle = -.936

export class Showroom {
  private scene = new T.Scene()
  private camera = new T.PerspectiveCamera(29, 1, .08, 64)
  private floor: ReturnType<typeof buildBay>
  private car: CarModel
  private renderer: T.WebGLRenderer
  private angle = heroAngle
  private reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  private pitch = .164
  private target = this.angle
  private elevation = this.pitch
  private idle = 0
  private drag?: { id: number, x: number, y: number }
  private events = new AbortController()
  private previewJobs = new MessageChannel()
  private queue: { index: number, color: string, set: (url: string) => void }[] = []
  private targetImage = new T.WebGLRenderTarget(344, 148, { samples: 2, colorSpace: T.SRGBColorSpace })

  constructor(renderer: T.WebGLRenderer, env: T.Texture, index: number, color: string, glow: boolean) {
    this.renderer = renderer
    // Browsers can stop animation frames in an unfocused pane. Queue one thumbnail per task instead.
    this.previewJobs.port1.onmessage = () => this.renderPreview()
    this.scene.environment = env
    this.scene.environmentIntensity = .89
    this.scene.background = new T.Color(0x111822)
    this.floor = buildBay(this.scene)
    this.car = makeCar(cars[index], color)
    this.car.glow.visible = glow
    this.scene.add(this.car.root)
    const canvas = renderer.domElement, signal = this.events.signal
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId)
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
      this.target = this.angle
      this.idle = -4
      canvas.classList.add('dragging')
    }, { signal })
    canvas.addEventListener('pointermove', e => {
      if (this.drag?.id !== e.pointerId) return
      this.target += (e.clientX - this.drag.x) * 5.4 / innerWidth
      this.elevation = clamp(this.elevation + (e.clientY - this.drag.y) * 1.63 / innerHeight, .032, .51)
      this.drag.x = e.clientX
      this.drag.y = e.clientY
    }, { signal })
    canvas.addEventListener('lostpointercapture', () => {
      this.drag = undefined
      canvas.classList.remove('dragging')
    }, { signal })
  }

  select(index: number, color: string, glow: boolean) {
    if (this.car.spec !== cars[index]) {
      disposeTree(this.car.root)
      this.car = makeCar(cars[index], color)
      this.scene.add(this.car.root)
      if (this.idle > 12) this.target = heroAngle
      this.idle = 0
      this.angle = this.target - .19
    } else this.car.paint(color)
    this.car.glow.visible = glow
  }

  preview(index: number, color: string, set: (url: string) => void) {
    const key = `${index}:${color}`, cached = previews.get(key)
    this.queue = this.queue.filter(t => t.index !== index)
    if (cached) {
      set(cached)
      return
    }
    this.queue.push({ index, color, set })
    this.previewJobs.port2.postMessage(null)
  }

  private renderPreview() {
    const next = this.queue.shift()
    if (!next) return
    const { index, color, set } = next
    const scene = new T.Scene(), { renderer, targetImage: image } = this
    const w = image.width, h = image.height
    scene.environment = this.scene.environment
    garageLights(scene)
    const { root, spec } = makeCar(cars[index], color, false)
    scene.add(root)
    root.rotation.y = -1.113
    const camera = new T.PerspectiveCamera(19, w / h, .1, 40)
    camera.position.set(0, 1.54, -Math.max(6.52, 1.52 * spec.size[0]))
    camera.lookAt(0, spec.size[2] * .433, 0)
    const pixels = new Uint8Array(w * h * 4)
    renderer.setRenderTarget(image)
    renderer.setClearColor(0, 0)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(image, 0, 0, w, h, pixels)
    renderer.setRenderTarget(null)
    const bitmap = new ImageData(w, h)
    for (let y = 0; y < h; y++) bitmap.data.set(pixels.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.putImageData(bitmap, 0, 0)
    const url = canvas.toDataURL()
    if (previews.size >= 36) previews.delete(previews.keys().next().value!)
    previews.set(`${index}:${color}`, url)
    set(url)
    disposeTree(scene)
  }

  draw(dt: number) {
    if (!this.drag && !this.reducedMotion.matches) this.idle += dt
    if (this.idle > 12) this.target -= dt * .214
    const idleTurn = Math.sin(clamp(this.idle / 12) * Math.PI) * .15
    this.angle = damp(this.angle, this.target + idleTurn, 11, dt)
    this.pitch = damp(this.pitch, this.elevation, 12, dt)
    this.car.root.rotation.y = this.angle
    const [length, , height] = this.car.spec.size
    const w = innerWidth, h = innerHeight, ratio = w / h
    const compact = ratio < 1.04
    const width = compact ? Math.min(.923, .722 / ratio) : Math.min(.65, 1.205 / ratio)
    const span = Math.max(length + .27, height * 3.07) * (1 + .65 * Math.max(0, this.pitch - .228))
    const distance = span / (2 * width * Math.tan(29 * Math.PI / 360) * ratio)
    const aim = height * .48
    this.camera.position.set(0, aim + Math.sin(this.pitch) * distance, -Math.cos(this.pitch) * distance)
    this.camera.lookAt(0, aim, 0)
    this.camera.setViewOffset(w, h, w * (compact ? .012 : -.126), h * (compact ? .17 : .055), w, h)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.events.abort()
    this.previewJobs.port1.close()
    this.previewJobs.port2.close()
    this.renderer.domElement.classList.remove('dragging')
    this.floor.getRenderTarget().dispose()
    this.targetImage.dispose()
    disposeTree(this.scene)
  }
}
