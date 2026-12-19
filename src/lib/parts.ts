import * as T from 'three'

export type Point = [number, number, number]
type Batch = { points: number[], indices: number[] }
const cube = new T.BoxGeometry()
const up = new T.Vector3(0, 1, 0)

// Keep vertices shared within a panel but not across creases. Each finish costs one draw call.
export class Parts {
  private batches = new Map<T.Material, Batch>()

  private batch(material: T.Material) {
    let batch = this.batches.get(material)
    if (!batch) this.batches.set(material, batch = { points: [], indices: [] })
    return batch
  }

  patch(m: T.Material, u: number, v: number, at: (s: number, t: number) => Point) {
    const { points, indices } = this.batch(m)
    for (let j = 0; j <= v; j++) {
      for (let i = 0; i <= u; i++) {
        const a = points.length / 3, b = a + u + 1
        points.push(...at(i / u, j / v))
        if (i < u && j < v) indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
  }

  face(m: T.Material, ...corners: Point[]) {
    const { points, indices } = this.batch(m)
    const a = points.length / 3
    corners.forEach(p => points.push(...p))
    for (let i = 1; i < corners.length - 1; i++) indices.push(a, a + i, a + i + 1)
  }

  private shape(m: T.Material, shape: T.BufferGeometry, at: Point, size: Point, rot: T.Quaternion) {
    const { points, indices } = this.batch(m)
    const offset = points.length / 3
    const pos = shape.getAttribute('position'), p = new T.Vector3()
    const matrix = new T.Matrix4().compose(new T.Vector3(...at), rot, new T.Vector3(...size))
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(matrix)
      points.push(p.x, p.y, p.z)
    }
    if (shape.index) {
      for (const index of shape.index.array) indices.push(offset + index)
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(offset + i)
    }
  }

  box(m: T.Material, at: Point, size: Point, rot: Point = [0, 0, 0]) {
    this.shape(m, cube, at, size, new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  }

  beam(m: T.Material, a: Point, b: Point, width: number, depth = width, round = 0) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a))
    const length = d.length()
    const middle = d.clone().multiplyScalar(.5).add(new T.Vector3(...a))
    const shape = round ? new T.CylinderGeometry(.5, .5, 1, round) : cube
    this.shape(m, shape, middle.toArray(), [width, length, depth], new T.Quaternion().setFromUnitVectors(up, d.normalize()))
  }

  line(m: T.Material, width: number, ...points: Point[]) {
    for (let i = 1; i < points.length; i++) this.beam(m, points[i - 1], points[i], width, width, 5)
  }

  ellipsoid(m: T.Material, at: Point, radii: Point, rot: Point = [0, 0, 0]) {
    this.shape(m, new T.SphereGeometry(1, 20, 10), at, radii, new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  }

  build(parent: T.Object3D) {
    for (const [material, batch] of this.batches) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(batch.points, 3))
      geo.setIndex(batch.indices)
      geo.computeVertexNormals()
      parent.add(new T.Mesh(geo, material))
    }
    this.batches.clear()
  }
}

export function disposeTree(root: T.Object3D) {
  const geos = new Set<T.BufferGeometry>()
  const finishes = new Set<T.Material>()
  const textures = new Set<T.Texture>()
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line || obj instanceof T.Sprite) {
      if (!(obj instanceof T.Sprite)) geos.add(obj.geometry)
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) finishes.add(m)
    }
  })
  for (const m of finishes) {
    for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value)
    if (m instanceof T.ShaderMaterial) {
      for (const { value } of Object.values(m.uniforms)) {
        if (value instanceof T.Texture && !value.isRenderTargetTexture) textures.add(value)
      }
    }
    m.dispose()
  }
  geos.forEach(g => g.dispose())
  textures.forEach(t => t.dispose())
  root.removeFromParent()
  root.clear()
}
