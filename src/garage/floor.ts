import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { paintCanvas } from '../lib/textures.ts'
import { randomStream } from '../lib/math.ts'

export function createFloor() {
  const floor = new Reflector(new T.PlaneGeometry(48, 48), {
    textureWidth: 896, textureHeight: 512, multisample: 0, clipBias: .001,
    shader: {
      name: 'Brushed concrete',
      uniforms: { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: null }, grain: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec2 p;
        void main(){
          mirror = textureMatrix * vec4(position, 1.);
          p = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D grain;
        varying vec4 mirror;
        varying vec2 p;
        void main(){
          vec2 u = mirror.xy / mirror.w;
          vec3 g = texture2D(grain, p*.23).rgb;
          float fleck = texture2D(grain, p*.021).b;
          float blur = .004 + g.b*.009 + abs(p.y)*.0025;
          u += (g.xy-.5)*vec2(.005, blur*1.9);
          vec3 reflected = texture2D(tDiffuse, u).rgb*.22;
          for(int i=1;i<7;i++){
            float f = float(i);
            vec2 o = vec2(sin(f*5.)*.5, f*.42)*blur;
            reflected += .065*(texture2D(tDiffuse,u+o).rgb + texture2D(tDiffuse,u-o).rgb);
          }
          vec2 seams = abs(fract((p+vec2(.7,.45))/2.8)-.5);
          vec2 edge = smoothstep(vec2(.0008), vec2(.0025)+fwidth(p)*.33, seams);
          float diffuse = .21+.79*exp(-.05*dot(p,p));
          float gloss = (.39-.17*fleck)*(.57+g.x*.86);
          vec3 base = vec3(.083,.097,.117)*diffuse*(.43+g.r*.59+fleck*.33);
          vec3 light = base + reflected*gloss;
          light *= .52+.48*min(edge.x,edge.y);
          gl_FragColor = vec4(light,1.);
          #include <colorspace_fragment>
        }`,
    },
  })
  const grain = paintCanvas(512, 512, ctx => {
    const rng = randomStream(427)
    const data = ctx.createImageData(512, 512)
    for (let i = 0; i < data.data.length; i += 4) {
      data.data[i] = rng() * 255
      data.data[i + 1] = rng() * 255
      data.data[i + 2] = rng() * 255
      data.data[i + 3] = 255
    }
    ctx.putImageData(data, 0, 0)
    ctx.lineWidth = 1
    for (let j = 0; j < 420; j++) {
      const x = rng() * 512, y = rng() * 512
      ctx.strokeStyle = `rgba(80,100,120,${rng() * .28})`
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 7 + 52 * rng(), y - 10 + 20 * rng())
      ctx.stroke()
    }
  })
  grain.colorSpace = T.NoColorSpace
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  ;(floor.material as T.ShaderMaterial).uniforms.grain.value = grain
  floor.rotation.x = -Math.PI / 2
  return floor
}
