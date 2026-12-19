import * as T from 'three'
import { type Vehicle } from '../physics/vehicle.ts'
import { Frame, type Track } from './track.ts'
import { halo } from '../lib/textures.ts'

const MARKS = 624
const COUNT = 284

export class Effects {
  private marks = new T.InstancedMesh(new T.PlaneGeometry(.258, 1),
    new T.MeshBasicMaterial({ color: 0x0d0c18, transparent: true, opacity: .678, depthWrite: false }), MARKS)
  private index = 0
  private previous = 0
  private offsets = new Float32Array(COUNT * 3)
  private attrs = new Float32Array(COUNT * 2)
  private particles = new T.BufferGeometry()
  private points = new T.Points(this.particles, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { sprite: { value: halo(.83) } },
    vertexShader: `
      attribute vec2 state;
      varying vec2 v;
      void main(){
        v=state;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*pos;
        gl_PointSize=clamp((state.y>0.?96.:1250.-state.x*820.)/max(.1,-pos.z),1.,168.);
      }`,
    fragmentShader: `
      uniform sampler2D sprite;
      varying vec2 v;
      void main(){
        if(v.x<=0.)discard;
        vec3 col=v.y>0.?vec3(1.,.19+v.x*.67,.044):vec3(.7,.76,.82);
        float a=texture2D(sprite,gl_PointCoord).a*v.x*(v.y>0.?1.7:.55);
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`,
  }))
  private pool = Array.from({ length: COUNT }, () => ({ p: new T.Vector3(), v: new T.Vector3(), age: 0, life: 0, spark: false }))
  private next = 0
  private frame = new Frame()
  private mesh = new T.Object3D()
  private track: Track

  constructor(scene: T.Scene, track: Track) {
    this.track = track
    this.particles.setAttribute('position', new T.BufferAttribute(this.offsets, 3).setUsage(T.DynamicDrawUsage))
    this.particles.setAttribute('state', new T.BufferAttribute(this.attrs, 2).setUsage(T.DynamicDrawUsage))
    this.marks.count = 0
    this.marks.frustumCulled = this.points.frustumCulled = false
    this.marks.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(this.points, this.marks)
  }

  private emit(p: T.Vector3, spark: boolean) {
    const fx = this.pool[this.next++ % COUNT]
    fx.p.copy(p)
    fx.spark = spark
    fx.age = 0
    fx.life = (spark ? .387 : .635) * (Math.random() + .686)
    const speed = spark ? 17.2 : 2.14
    fx.v.set((Math.random() - .5) * speed, Math.random() * speed * .53, (Math.random() - .5) * speed)
  }

  impact(car: Vehicle) {
    const p = this.track.frame(car.distance, this.frame).at(car.lane, .59)
    for (let j = 0; j < 64; j++) this.emit(p, true)
  }

  update(car: Vehicle, dt: number) {
    const d = car.distance - car.spec.size[0] * .31
    const f = this.track.frame(d, this.frame)
    if (car.driftSide && car.speed > 12) {
      const len = Math.min(4.19, Math.abs(d - this.previous))
      for (const side of [-1, 1]) {
        const x = car.lane + side * .815 - Math.sin(car.driftAngle) * 1.12
        this.emit(f.at(x, .212), false)
        if (len < .07) continue
        f.at(x, .063, this.mesh.position).addScaledVector(f.dir, -len * .5)
        f.rotation(this.mesh.quaternion)
        this.mesh.rotateX(-Math.PI / 2)
        this.mesh.scale.set(1, len + .22, 1)
        this.mesh.updateMatrix()
        this.marks.setMatrixAt(this.index++ % MARKS, this.mesh.matrix)
        this.marks.count = Math.min(this.index, MARKS)
        this.marks.instanceMatrix.needsUpdate = true
      }
    }
    this.previous = d
    let live = 0
    for (const fx of this.pool) {
      if (fx.age >= fx.life) continue
      fx.age += dt
      fx.p.addScaledVector(fx.v, dt)
      if (fx.spark) fx.v.y -= dt * 12
      fx.p.toArray(this.offsets, live * 3)
      this.attrs[2 * live] = 1 - fx.age / fx.life
      this.attrs[2 * live + 1] = +fx.spark
      live++
    }
    this.particles.setDrawRange(0, live)
    this.particles.attributes.position.needsUpdate = this.particles.attributes.state.needsUpdate = true
  }
}
