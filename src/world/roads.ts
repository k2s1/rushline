import * as T from 'three'
import { randomStream, TAU } from '../lib/math.ts'
import { halo, paintCanvas } from '../lib/textures.ts'
import { type District, ribbon, turn } from './batch.ts'
import { GRID, GRID_LANE, HALF_ROAD, rampHeight, type Track } from './track.ts'
import type { Atmosphere } from './sky.ts'

function asphalt() {
  const map = paintCanvas(1024, 1024, c => {
    const rng = randomStream(625)
    const grain = c.createImageData(1024, 1024)
    for (let i = 0; i < grain.data.length; i += 4) {
      const shade = 45 + rng() * 43
      grain.data[i] = shade - 13
      grain.data[i + 1] = shade - 6
      grain.data[i + 2] = shade + 7
      grain.data[i + 3] = 255
    }
    c.putImageData(grain, 0, 0)
    for (let i = 0; i < 6200; i++) {
      const x = rng() * 1024, y = rng() * 1250 - 190
      c.fillStyle = rng() < .47 ? '#100e1d12' : '#b2cbe314'
      c.fillRect(x, y, 1 + rng() * 3, rng() * 170)
    }
    for (let j = 0; j < 4; j++) {
      for (const x of [87, 169]) {
        c.fillStyle = '#1415293d'
        c.fillRect(256 * j + x, 0, 23, 1024)
      }
    }
    c.fillStyle = '#e5e5df'
    for (const x of [256, 512, 768]) {
      for (const y of [0, 512]) c.fillRect(x - 4, y + 162, 8, 178)
    }
    for (const x of [30, 983]) {
      c.fillStyle = '#faf7e8'
      c.fillRect(x, 0, 11, 1024)
      c.fillStyle = '#ff722f'
      c.fillRect(x < 100 ? 10 : 1009, 0, 5, 1024)
    }
  })
  map.wrapT = map.wrapS = T.RepeatWrapping
  map.anisotropy = 8
  return map
}

function wetRoad(sky: Atmosphere) {
  return new T.ShaderMaterial({
    uniforms: {
      map: { value: asphalt() }, night: sky.night, sun: sky.sun,
      mist: { value: sky.fog.color }, reflection: { value: null },
    },
    vertexShader: `
      attribute float tunnel;
      varying float inside;
      varying vec2 tex;
      varying vec3 pos;
      varying vec3 n;
      void main(){
        pos=position;
        n=normal;
        tex=uv;
        inside=tunnel;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying float inside;
      varying vec3 pos;
      varying vec3 n;
      uniform sampler2D map;
      uniform sampler2D reflection;
      uniform mat4 projectionMatrix;
      uniform float night;
      uniform vec3 sun;
      uniform vec3 mist;
      void main(){
        vec3 eye=cameraPosition-pos;
        vec3 v=normalize(eye);
        vec3 road=texture2D(map,tex).rgb;
        float grains=clamp(texture2D(map,vec2(.11+tex.x*.055,tex.y*3.)).r,.012,.074);
        float wet=clamp(.4+grains*6.+(road.g-.05)*6.,0.,1.);
        vec3 ref=reflect(-v,normalize(n));
        float edge=abs(tex.x-.5)*2.;
        float spec=pow(max(dot(normalize(ref.xz),normalize(sun.xz)),.0),32.);
        float fall=pow(1.-max(dot(v,n),.0),3.);
        float glint=pow(max(0.,1.-abs(fract(tex.y+.05)-.5)*2.),1.7);
        float side=pow(max(0.,1.-abs(edge-.827+grains*.26)*3.5),3.);
        vec3 sky=mix(vec3(.18,.083,.126),vec3(.018,.024,.097),night);
        vec3 light=mix(vec3(.62,.22,.073),vec3(.08,.1,.35),night)*spec;
        vec3 street=vec3(.16,.339,.59)*side*(glint+.3)+vec3(.93,.16,.044)*pow(edge,12.);
        vec3 ceiling=vec3(.2,.27,.37)*(.17+glint*side*2.)+vec3(.9,.162,.014)*pow(edge,5.);
        vec3 shine=mix(sky+light+street,ceiling,inside)*wet*fall;
        vec4 proj=projectionMatrix*viewMatrix*vec4(ref,0.);
        vec2 uv=proj.xy/proj.w*.5+.5;
        float visible=smoothstep(.0,.18,min(uv.x,1.-uv.x))*smoothstep(.0,.13,1.-uv.y);
        uv+=vec2((grains-.04)*.26,(clamp(road.r,.01,.073)-.04)*.76);
        vec2 blur=vec2(.003,.012);
        vec3 mirrored=(texture2D(reflection,uv).rgb+texture2D(reflection,uv+blur).rgb
          +texture2D(reflection,uv-blur).rgb)/3.;
        vec3 film=mix(shine,mirrored*mirrored*(.14+.32*fall)*wet,.68*visible);
        vec3 col=road*mix(vec3(.72,.73,.82),vec3(.44,.54,.81),night)+film+shine*.2;
        float haze=1.-exp(-.000006*dot(eye,eye));
        gl_FragColor=vec4(mix(col,mist,haze),1.);
        #include <colorspace_fragment>
      }`,
  })
}

function stuntSurfaces(scene: T.Scene, track: Track) {
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    map: paintCanvas(512, 1024, c => {
      c.fillStyle = '#333241'
      c.fillRect(0, 0, 512, 1024)
      for (let i = 0; i < 1024; i += 12) {
        c.fillStyle = i % 48 ? '#191d28' : '#777586'
        c.fillRect(0, i, 512, 3)
      }
      for (const x of [0, 473]) {
        c.fillStyle = '#ff4a21'
        c.fillRect(x, 0, 39, 1024)
        c.fillStyle = '#fff0ab'
        c.fillRect(x + 12, 0, 14, 1024)
      }
      for (let i = 0; i < 6; i++) {
        const y = 59 + i * 166
        c.strokeStyle = i % 2 ? '#ff6724' : '#ffcd3a'
        c.shadowBlur = 16
        c.shadowColor = '#ff1b02'
        c.lineWidth = 61
        c.beginPath()
        c.moveTo(76, y + 82)
        c.lineTo(256, y)
        c.lineTo(436, y + 82)
        c.stroke()
      }
    }),
  })
  const steel = new T.MeshLambertMaterial({ color: 0x402a28, side: T.DoubleSide })
  for (const ramp of track.ramps) {
    const { start, run, lane, width } = ramp
    const top = ribbon(track, start, start + run, run, (f, u, d) => {
      const x = (u - .5) * width
      return f.at(lane + x, .04 + rampHeight(ramp, d - start, x))
    }, 12, 1)
    scene.add(new T.Mesh(top, mat))
    for (const x of [-width / 2, width / 2]) {
      const side = ribbon(track, start, start + run, run,
        (f, u, d) => f.at(lane + x, u * (.04 + rampHeight(ramp, d - start, x))), 1, 1)
      side.computeVertexNormals()
      scene.add(new T.Mesh(side, steel))
    }
  }
}

function markings(scene: T.Scene, district: District, track: Track) {
  const line = new T.MeshBasicMaterial({ map: paintCanvas(1024, 64, c => {
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i % 2 ? '#111520' : '#fdfff6'
      c.fillRect(i * 1024 / 48, 0, 22, 32)
      c.fillStyle = i % 2 ? '#fdfff6' : '#111520'
      c.fillRect(i * 1024 / 48, 32, 22, 32)
    }
  }) })
  scene.add(new T.Mesh(ribbon(track, -.58, .58, 1.16, (f, u) => f.at((u - .5) * 22.8, .036)), line))
  GRID.forEach((d, i) => {
    const f = track.frame(d + 2.88), x = (i % 2 ? 1 : -1) * GRID_LANE
    district.box(0xf4f1dd, f.at(x, .041), [4, .014, .19], f.rotation(), true)
    for (const side of [-1, 1]) district.box(0xf4f1dd, f.at(x + side * 1.92, .041).addScaledVector(f.dir, -.78), [.14, .014, 1.7], f.rotation(), true)
  })
}

export function roads(scene: T.Scene, district: District, track: Track, sky: Atmosphere) {
  const edge = HALF_ROAD, length = track.length
  const road = ribbon(track, 0, length, length / Math.round(length / 24), (f, u) => f.at((2 * u - 1) * edge), 5)
  const surface = new T.Mesh(road, wetRoad(sky))
  const resolution = new T.Vector2()
  // Capture the opaque skyline before drawing asphalt, avoiding a second city pass.
  surface.renderOrder = 4
  surface.onBeforeRender = renderer => {
    renderer.getDrawingBufferSize(resolution)
    const slot = surface.material.uniforms.reflection
    if (slot.value?.image.width !== resolution.x || slot.value.image.height !== resolution.y) {
      slot.value?.dispose()
      const image = new T.FramebufferTexture(resolution.x, resolution.y)
      image.minFilter = image.magFilter = T.LinearFilter
      // copyTexSubImage2D requires a linear RGBA destination for the default framebuffer.
      slot.value = image
    }
    renderer.copyFramebufferToTexture(slot.value)
  }
  scene.add(surface)
  const concrete = new T.MeshLambertMaterial({ color: 0x9295a4, side: T.DoubleSide })
  const sidewalk = new T.MeshBasicMaterial({
    side: T.DoubleSide, map: paintCanvas(256, 256, c => {
      c.fillStyle = '#595e6c'
      c.fillRect(0, 0, 256, 256)
      c.strokeStyle = '#363745'
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) c.strokeRect(i * 64, j * 128, 64, 128)
    }),
  })
  sidewalk.map!.wrapT = T.RepeatWrapping
  const guard = new T.MeshBasicMaterial({
    side: T.DoubleSide, map: paintCanvas(128, 512, c => {
      c.fillStyle = '#424553'
      c.fillRect(0, 0, 128, 512)
      c.fillStyle = '#202633'
      c.fillRect(41, 0, 42, 512)
      for (const x of [29, 96]) {
        c.fillStyle = '#dceffc'
        c.fillRect(x, 0, 4, 512)
      }
      for (const y of [0, 256]) {
        c.fillStyle = '#ff5120'
        c.fillRect(4, y, 120, 18)
        c.fillStyle = '#ffcb64'
        c.fillRect(28, y, 72, 8)
      }
    }),
  })
  guard.map!.wrapT = T.RepeatWrapping
  for (const sign of [-1, 1]) {
    const strip = (mat: T.Material, x: number, y: number, x2: number, y2: number, period = 8) => {
      const geo = ribbon(track, 0, length, period, (f, u) => f.at(sign * (u ? x2 : x), u ? y2 : y))
      geo.computeVertexNormals()
      scene.add(new T.Mesh(geo, mat))
    }
    strip(concrete, edge, .008, edge + .096, .196)
    strip(sidewalk, edge + .096, .196, edge + 7.85, .196, 4)
    strip(guard, edge + .11, .173, edge + .29, .902, 12)
    strip(concrete, edge + .29, .902, edge + .639, .902)
    strip(concrete, edge + 7.85, .196, edge + 7.85, -5)
    for (let d = 0; d < length; d += 4.4) {
      const f = track.frame(d)
      district.box(d % 8.8 < 4.4 ? 0xff4719 : 0xf3e8d9, f.at(sign * (edge - .234), .049), [.43, .07, 4.28], f.rotation(), true)
    }
  }
  stuntSurfaces(scene, track)
  markings(scene, district, track)
}

export function structures(scene: T.Scene, district: District, track: Track) {
  const [entry, exit] = track.tunnel
  const concrete = new T.MeshBasicMaterial({
    side: T.DoubleSide, map: paintCanvas(1024, 512, c => {
      const g = c.createLinearGradient(0, 0, 1024, 0)
      for (const s of [0, .25, .5, .75, 1]) g.addColorStop(s, s === .25 || s === .75 ? '#787278' : '#373e51')
      c.fillStyle = g
      c.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 16; i++) {
        c.strokeStyle = '#212433'
        c.strokeRect(i * 64, 0, 64, 512)
        c.fillStyle = '#222332'
        c.fillRect(i * 64, 0, 64, 18)
      }
    }),
  })
  concrete.map!.wrapT = T.RepeatWrapping
  const arch = ribbon(track, entry, exit, 9, (f, u) =>
    f.at(14.6 * Math.cos(TAU * u / 2), 12.1 * Math.sin(TAU * u / 2)), 20)
  scene.add(new T.Mesh(arch, concrete))
  for (const side of [-1, 1]) {
    for (const [x, y, width, height, color] of [[13.49, 4.15, 0, .285, 0xff8643],
      [6.61, 10.23, .59, 0, 0xcbf5ff], [12.02, 1.09, 0, .085, 0x00bfff]]) {
      const strip = ribbon(track, entry, exit, 1, (f, u) => f.at(side * (x + width * (u - .5)), y + height * (u - .5)))
      scene.add(new T.Mesh(strip, new T.MeshBasicMaterial({ color, side: T.DoubleSide })))
    }
  }
  for (const d of [entry, exit]) {
    const f = track.frame(d)
    for (let j = 0; j < 28; j++) {
      const angle = (i: number) => i * Math.PI / 28
      const pt = (i: number, h: number) => f.at((14.6 + h) * Math.cos(angle(i)), (12.1 + h) * Math.sin(angle(i)))
      district.beam(0x353649, pt(j, .78), pt(j + 1, .78), 1.86)
      district.beam(0xffc680, pt(j, -.22), pt(j + 1, -.22), .167, true)
    }
  }

  const [a, b] = track.bridge
  const towers = [a + 62, b - 62]
  for (const d of towers) {
    const f = track.frame(d)
    for (const side of [-1, 1]) {
      const x = side * 15.87
      district.box(0xc43322, f.at(x, 12), [3.3, 79, 5.15], f.rotation())
      district.box(0xff7741, f.at(x, 29.8).addScaledVector(f.dir, -2.67), [.192, 42, .17], f.rotation(), true)
      district.box(0xff3548, f.at(x, 51.8), [.55, .55, .55], f.rotation(), true)
    }
    for (const h of [16, 36, 47]) {
      district.box(0xae2921, f.at(0, h), [31, 2.58, 4.7], f.rotation())
      district.box(0xffcb8b, f.at(0, h - 1.34), [29, .186, 4.3], f.rotation(), true)
    }
    district.beam(0xa4312e, f.at(-14, 37), f.at(14, 46), 1.51)
    district.beam(0xa4312e, f.at(-14, 46), f.at(14, 37), 1.51)
  }
  for (const side of [-1, 1]) {
    const x = side * 15.91
    for (const [start, end, low, high] of [[a, towers[0], 0, 1], [towers[0], towers[1], -1, 1], [towers[1], b, -1, 0]]) {
      const n = Math.ceil((end - start) / 5.6)
      let previous: T.Vector3 | undefined
      for (let i = 0; i <= n; i++) {
        const t = i / n, f = track.frame(start + (end - start) * t)
        const h = 5.5 + 43.8 * (low + (high - low) * t) ** 2
        const point = f.at(x, h)
        if (previous) district.beam(0xd23925, previous, point, .436)
        district.beam(0xff7047, f.at(x, .18), point, .082)
        district.box(0xffdea2, point, [.48, .46, .46], f.rotation(), true)
        previous = point
      }
    }
  }
}

export function raceSigns(district: District, track: Track) {
  const turnMat = new T.MeshBasicMaterial({ map: paintCanvas(256, 128, c => {
    c.fillStyle = '#182331'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#68fdff'
    c.lineWidth = 18
    c.shadowColor = '#00dfff'
    c.shadowBlur = 19
    for (const x of [18, 103, 188]) {
      c.beginPath()
      c.moveTo(x, 12)
      c.lineTo(x + 45, 64)
      c.lineTo(x, 116)
      c.stroke()
    }
  }), side: T.DoubleSide })
  const glow = new T.MeshBasicMaterial({ map: halo(.17), blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })
  for (let d = 12; d < track.length; d += 9.4) {
    const f = track.frame(d), sign = Math.sign(f.bend)
    if (Math.abs(f.bend) < .0081) continue
    const pos = f.at(-sign * 12.78, 2.248)
    const rotation = turn(f.rotation(), sign * 1.04)
    if (sign < 0) rotation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI))
    district.sign(turnMat, pos, 5.87, 2.508, rotation)
    district.sign(glow, pos.clone().addScaledVector(f.dir, -.24), 8.7, 4.9, rotation, 0x096781)
  }
}
