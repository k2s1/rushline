import * as T from 'three'
import type { Frame, Track } from './track.ts'

type Instance = { matrix: T.Matrix4, color: T.Color }
type Bucket = { geometry: T.BufferGeometry, material: T.Material, instances: Instance[] }
const cube = new T.BoxGeometry(), plane = new T.PlaneGeometry()
const axisY = new T.Vector3(0, 1, 0)
const one = new T.Quaternion()

export function turn(rotation: T.Quaternion, angle: number) {
  return rotation.clone().multiply(new T.Quaternion().setFromAxisAngle(axisY, angle))
}

export class District {
  private buckets = new Map<string, Bucket>()
  solid = new T.MeshLambertMaterial()
  luminous = new T.MeshBasicMaterial()

  add(geometry: T.BufferGeometry, material: T.Material, at: T.Vector3, size: number[],
    rotation: T.Quaternion, color: T.ColorRepresentation = 0xffffff, cell = 244) {
    const key = `${geometry.id}:${material.id}:${Math.floor(at.x / cell)}:${Math.floor(at.z / cell)}`
    let bucket = this.buckets.get(key)
    if (!bucket) this.buckets.set(key, bucket = { geometry, material, instances: [] })
    const matrix = new T.Matrix4().compose(at, rotation, new T.Vector3(...size))
    bucket.instances.push({ matrix, color: new T.Color(color) })
  }

  box(color: T.ColorRepresentation, at: T.Vector3, size: number[], rotation = one, lit = false) {
    this.add(cube, lit ? this.luminous : this.solid, at, size, rotation, color)
  }

  facade(material: T.Material, at: T.Vector3, size: number[], rotation = one, color = 0xffffff) {
    this.add(cube, material, at, size, rotation, color, 480)
  }

  sign(material: T.Material, at: T.Vector3, w: number, h: number, rotation: T.Quaternion, color = 0xffffff) {
    this.add(plane, material, at, [w, h, 1], rotation, color, 450)
  }

  beam(color: number, a: T.Vector3, b: T.Vector3, width: number, lit = false, depth = width) {
    const dir = b.clone().sub(a), len = dir.length()
    this.box(color, a.clone().lerp(b, .5), [width, len, depth],
      new T.Quaternion().setFromUnitVectors(axisY, dir.normalize()), lit)
  }

  build(scene: T.Scene) {
    for (const { geometry, material, instances } of this.buckets.values()) {
      const mesh = new T.InstancedMesh(geometry, material, instances.length)
      instances.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.computeBoundingSphere()
      scene.add(mesh)
    }
    this.buckets.clear()
  }
}

export function ribbon(track: Track, from: number, to: number, repeat: number,
  at: (f: Frame, u: number, d: number) => T.Vector3, cols = 1, step = 2.25) {
  const rows = Math.ceil((to - from) / step)
  const xyz: number[] = [], uv: number[] = [], indices: number[] = []
  const normal: number[] = [], tunnel: number[] = []
  for (let i = 0; i <= rows; i++) {
    const d = from + (to - from) * i / rows
    const f = track.frame(d)
    for (let j = 0; j <= cols; j++) {
      const a = xyz.length / 3, b = a + cols + 1
      xyz.push(...at(f, j / cols, d).toArray())
      normal.push(...f.up.toArray())
      tunnel.push(+track.inTunnel(d))
      uv.push(j / cols, (d - from) / repeat)
      if (i < rows && j < cols) indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('tunnel', new T.Float32BufferAttribute(tunnel, 1))
  geo.setIndex(indices)
  return geo
}
