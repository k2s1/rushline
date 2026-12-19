import * as T from 'three'
import { clamp, ease } from '../lib/math.ts'

const skyVertex = `
  varying vec3 world;
  void main(){
    world = (modelMatrix * vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
  }`

const noise = `
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float cloud(vec2 p){
    vec2 f=fract(p), i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }`

const skyFragment = `
  varying vec3 world;
  uniform float night;
  uniform vec3 sun;
  ${noise}
  void main(){
    vec3 d=normalize(world-cameraPosition);
    float y=clamp(d.y,0.,1.);
    vec3 pink=mix(vec3(1.,.38,.16),vec3(.97,.135,.22),smoothstep(0.,.3,y));
    vec3 base=mix(pink,vec3(.13,.08,.31),smoothstep(.07,.48,y));
    base=mix(base,vec3(.017,.026,.135),smoothstep(.4,.95,y));
    vec3 midnight=mix(vec3(.08,.067,.19),vec3(.003,.008,.04),smoothstep(0.,.44,y));
    float stars=step(.998,hash(floor(d.xz*880.))) * smoothstep(.19,.65,y);
    vec3 sky=mix(base,midnight+stars*.55,night);
    vec2 uv=d.xz/max(y+.06,.04)*1.55;
    float cl=cloud(uv)*.55+cloud(uv*2.4)*.28+cloud(uv*5.7)*.17;
    float wisps=smoothstep(.49,.74,cl)*smoothstep(.04,.28,y);
    sky=mix(sky,mix(vec3(.36,.096,.196),vec3(.016,.019,.05),night),wisps*.66);
    float radius=distance(d,sun);
    vec3 glow=vec3(1.,.42,.115)*(.27*exp(-radius*2.)+.84*exp(-radius*7.)+1.64*exp(-radius*29.));
    sky+=(glow+vec3(1.,.85,.65)*(1.-smoothstep(.062,.064,radius)))*(1.-night);
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
  }`

export class Atmosphere {
  night = { value: 0 }
  sun = { value: new T.Vector3(.059, .138, -1).normalize() }
  private time = { value: 0 }
  private dome: T.Mesh
  private key = new T.DirectionalLight(0xffc88d, 2.1)
  private ambient = new T.HemisphereLight(0xffeced, 0xb8aac9, 1.37)
  private dusk = new T.Color(0xfd9191)
  private blue = new T.Color(0x393772)
  fog = new T.FogExp2(0xfd9191, .00246)

  constructor(scene: T.Scene) {
    const uniforms = { night: this.night, sun: this.sun, time: this.time }
    this.dome = new T.Mesh(new T.SphereGeometry(1160, 36, 20),
      new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: skyVertex, fragmentShader: skyFragment, uniforms }))
    this.dome.renderOrder = 3
    const sea = new T.Mesh(new T.PlaneGeometry(3600, 3600), new T.ShaderMaterial({
      uniforms, vertexShader: skyVertex,
      fragmentShader: `
        varying vec3 world;
        uniform float time;
        uniform float night;
        uniform vec3 sun;
        ${noise}
        void main(){
          vec3 d=normalize(world-cameraPosition);
          float ripples=cloud(world.xz*vec2(.315,2.58)+vec2(0.,time*.59));
          float reflection=pow(max(dot(normalize(d.xz),normalize(sun.xz)),0.),72.)*ripples;
          vec3 water=mix(vec3(.1,.121,.224),vec3(.008,.019,.057),night);
          vec3 light=mix(vec3(.48,.102,.181),vec3(.029,.062,.122),night);
          vec3 col=mix(water,light,pow(ripples,4.))+vec3(1.,.33,.09)*reflection*(1.-night);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }))
    sea.rotation.x = -Math.PI / 2
    sea.position.y = -2.5
    this.key.position.set(22, 47, -62)
    scene.fog = this.fog
    scene.add(this.key, this.ambient, this.dome, sea)
  }

  update(scene: T.Scene, eye: T.Vector3, progress: number, time: number) {
    const n = ease(clamp(progress * 1.32))
    this.night.value = n
    this.sun.value.set(.06, .143 - n * .225, -1).normalize()
    this.dome.position.copy(eye)
    this.time.value = time
    this.fog.color.copy(this.dusk).lerp(this.blue, n)
    this.fog.density = .00259 + .00026 * n
    this.key.intensity = 2.32 - 1.69 * n
    this.ambient.intensity = 1.59 - .61 * n
    this.ambient.color.setRGB(1 - .53 * n, .86 - .31 * n, .91)
    scene.environmentIntensity = .81 - .31 * n
  }
}
