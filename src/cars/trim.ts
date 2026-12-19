import { Body, type Panel } from './body.ts'
import { TAU } from '../lib/math.ts'

function headlights(body: Body, side: number, nose: Panel, hood: Panel) {
  const { p, m, spec, half, width } = body
  const { id } = spec
  if (id === 'jdm') {
    const y = body.belt(-.81) + .038, z = -.821 * half
    p.box(m.paint, [.683 * width * side, y, z], [.322, .175, .252], [-.27, 0, 0])
    p.box(m.dark, [.683 * width * side, y + .041, z - .123], [.297, .159, .016], [-.27, 0, 0])
    p.box(m.lamp, [.683 * width * side, y + .043, z - .135], [.225, .1, .02], [-.27, 0, 0])
    nose.quad(m.neon, [.51, .701], [.926, .756], [.908, .834], [.51, .819])
  } else if (id === 'muscle') {
    nose.quad(m.dark, [0, .405], [.953, .441], [.971, .94], [0, .932])
    for (const f of [.612, .827]) {
      const [x, y, z] = nose.at(f, .687, .013)
      p.beam(m.metal, [x, y, z + .016], [x, y, z - .036], .19, .19, 28)
      p.beam(m.lamp, [x, y, z - .036], [x, y, z - .045], .157, .157, 28)
      p.beam(m.glass, [x, y, z - .045], [x, y, z - .052], .118, .118, 28)
    }
  } else if (id === 'track') {
    const [x, y, z] = hood.at(-.787, .762, .012)
    p.ellipsoid(m.carbon, [x, y, z], [.14, .057, .203], [-.535, .1 * side, 0])
    p.ellipsoid(m.glass, [x, y + .019, z - .014], [.132, .057, .194], [-.535, .1 * side, 0])
    const ring = (a: number) => [x + Math.cos(a) * .113, y + .049 + Math.sin(a) * .084, z - .035 + Math.sin(a) * .142] as const
    for (let i = 0; i < 24; i++) p.beam(m.lamp, [...ring(i * TAU / 24)], [...ring((i + 1) * TAU / 24)], .016)
    p.ellipsoid(m.neon, [x, y + .079, z - .052], [.066, .029, .067], [-.53, 0, 0])
  } else if (body.exotic) {
    const wedge = id === 'wedge', aero = id === 'aero'
    const near = wedge ? .334 : id === 'prototype' ? .663 : .505
    const back = wedge ? -.785 : aero ? -.664 : -.584
    hood.quad(m.carbon, [-.977, near], [-.909, .934], [back, .869], [-.821, .634], .009, 18)
    hood.quad(m.dark, [-.964, near + .015], [-.912, .918], [back - .009, .858], [-.827, .655], .014, 18)
    hood.line(m.neon, .033, .021, [-.952, near + .047], [-.915, .863], [-.87, .893], [back - .039, .865])
    hood.line(m.lamp, .024, .031, [-.952, near + .047], [-.915, .863], [-.87, .893], [back - .039, .865])
    if (wedge) hood.line(m.lamp, .023, .026, [-.94, .678], [-.861, .694], [-.827, .852])
    if (aero) {
      hood.line(m.lamp, .016, .025, [-.934, .596], [-.883, .685], [-.807, .719])
      hood.line(m.carbon, .021, .012, [-.96, near], [-.912, .44], [-.719, .53])
    }
    for (let i = 0; i < (aero ? 3 : 2); i++) {
      const pt = hood.at(-.874 + i * .044, .776 + i * .017, .022)
      p.ellipsoid(m.metal, pt, [.048, .029, .046])
      p.ellipsoid(m.lamp, [pt[0], pt[1] + .009, pt[2] - .016], [.035, .021, .029])
    }
  } else {
    const sedan = id === 'sport', round = id === 'hatch'
    const x = sedan ? .418 : id === 'gt' ? .559 : round ? .47 : .394
    const h = round ? .579 : id === 'drift' ? .688 : .642
    nose.quad(m.glass, [x, h + .021], [.923, h - .011], [.986, .957], [x - .034, .866], .01)
    hood.quad(m.glass, [-1, x + .059], [-1, .946], [round ? -.819 : -.902, .896], [-.942, .721], .003)
    nose.line(m.lamp, .022, .026, [x + .015, h + .079], [.824, h + .066], [.935, h + .196])
    if (sedan || id === 'drift') nose.line(m.lamp, .018, .029, [x + .159, h + .076], [x + .212, h + .18], [.796, h + .187])
    for (const f of round ? [.752] : [x + .108, .803]) {
      const pt = nose.at(f, h + .145, .014)
      p.ellipsoid(m.neon, pt, [round ? .096 : .055, .042, .041])
    }
  }
}

export function front(body: Body) {
  const { p, m, spec, half, exotic, detail } = body
  const id = spec.id
  for (const side of [-1, 1]) {
    const top = body.hood(side), face = body.bumper(-1, side)
    headlights(body, side, face, top)
    const w = id === 'gt' ? .586 : exotic ? .36 : .454
    const h = id === 'gt' ? .785 : exotic ? .59 : id === 'muscle' ? .337 : .457
    face.quad(m.dark, [0, .035], [w + .052, .046], [w - .04, h], [0, h - .033], .006, 20)
    face.line(id === 'gt' ? m.chrome : m.carbon, .026, .014, [0, h - .033], [w - .04, h], [w + .052, .046])
    const vent = exotic ? .454 : .583
    const ventH = exotic ? .892 : .529
    face.quad(m.carbon, [vent, .038], [.991, .092], [.896, ventH], [vent + .157, ventH - .161], .008)
    face.quad(m.dark, [vent + .056, .082], [.961, .12], [.885, ventH - .078], [vent + .177, ventH - .202], .018)
    face.line(m.carbon, .03, .023, [vent + .015, .072], [vent + .142, ventH - .201], [.889, ventH - .026])
    if (exotic) {
      face.line(m.paint, .039, .045, [vent + .086, .068], [.621, .501], [.875, .793])
      face.quad(m.carbon, [.636, .112], [.963, .203], [.95, .268], [.687, .206], .046)
      face.line(m.carbon, .018, .05, [.01, .066], [.47, .089], [.563, .163], [.943, .21])
    } else if (id !== 'muscle' && id !== 'gt') {
      const corner = id === 'sport' ? .347 : .301
      const start = id === 'sport' ? .02 : 0
      face.quad(m.dark, [start, .526], [corner - .058, .537], [corner, .853], [start, .868], .013)
      face.line(m.metal, .012, .021, [start, .526], [corner - .058, .537], [corner, .853], [start, .868])
      if (id === 'sport') for (let j = 0; j < 7; j++) {
        const x = .039 + j * .038
        face.line(m.metal, .012, .021, [x, .548], [x + .013, .839])
      }
      face.line(m.lamp, .015, .033, [.695, .287], [.885, .299])
    }
    if (detail) {
      for (let j = 0; j < 8; j++) {
        const y = .082 + (h - .146) * j / 8
        face.line(id === 'gt' ? m.metal : m.carbon, .009, .012, [0, y], [w - .021, y])
      }
      top.line(m.gap, .006, .003, [-.992, .28], [-.873, .41], [-.659, .551], [spec.canopy[0], .736])
      top.line(m.gap, .005, .003, [-.992, 0], [-.992, .28])
    }
    if (id === 'v8' || id === 'aero' || id === 'prototype' || id === 'drift') {
      const s = id === 'v8' ? -.606 : -.668
      top.quad(m.carbon, [-.86, .294], [-.779, .434], [s, .48], [s - .022, .313], .006)
      top.quad(m.dark, [-.82, .32], [-.764, .424], [s - .022, .456], [s - .027, .336], .01)
      top.line(m.paint, .018, .012, [-.857, .294], [s - .023, .31])
    }
    if (id === 'prototype' || id === 'track' || id === 'wedge') {
      for (let j = 0; j < 4; j++) {
        const s = -.554 + j * .034
        top.quad(m.carbon, [s, .752], [s, .918], [s + .014, .905], [s + .018, .759], .012)
      }
    }
    if (id === 'muscle') top.quad(m.carbon, [-1, .036], [-1, .262], [-.313, .237], [-.308, .034], .006)
  }
  if (id === 'muscle') {
    p.box(m.carbon, [0, .859, -.524 * half], [.504, .132, .648], [-.055, 0, 0])
    p.box(m.dark, [0, .857, -.524 * half - .326], [.445, .073, .012])
  }
  const badge = body.hood(1)
  for (let k = -1; k <= 1; k++) {
    const x = k * .024
    badge.line(m.dark, .021, .007, [-.959, x - .01], [-.929, x + .01])
    badge.line(m.chrome, .012, .016, [-.959, x - .01], [-.929, x + .01])
  }
}

export function rear(body: Body) {
  const { spec, m, p, half, exotic } = body
  const { id, exhaust } = spec
  const [pairs, spread, h, radius] = exhaust
  const diffuser = id === 'wedge' || id === 'prototype'
  for (const side of [-1, 1]) {
    const face = body.bumper(1, side)
    const y = exotic ? .776 : .682
    face.quad(m.carbon, [0, y - .167], [.925, y - .146], [.998, .935], [0, .941], .008, 26)
    face.quad(m.dark, [0, .012], [.949, .027], [.893, diffuser ? .573 : .274], [0, diffuser ? .517 : .338], .01, 25)
    if (id === 'drift' || id === 'v8' || id === 'hatch') {
      const lamps = id === 'v8' ? [.731] : [.541, .812]
      for (const f of lamps) {
        const [x, y, z] = face.at(f, .763, .012)
        const d = id === 'v8' ? .197 : .152
        p.beam(m.lens, [x, y, z - .04], [x, y, z + .039], d, d, 28)
        p.beam(m.red, [x, y, z + .039], [x, y, z + .049], d * .849, d * .849, 28)
        p.beam(m.dark, [x, y, z + .049], [x, y, z + .053], d * .523, d * .523, 28)
      }
    } else if (id === 'muscle' || id === 'wedge') {
      for (let j = 0; j < 3; j++) {
        const f = (id === 'muscle' ? .45 : .356) + .169 * j
        if (id === 'muscle') face.quad(m.red, [f, .582], [f + .095, .603], [f + .149, .892], [f + .054, .889], .022)
        else face.line(m.red, .027, .024, [f, .68], [f + .116, .796], [f, .893])
      }
    } else {
      const f = id === 'aero' ? .416 : id === 'gt' ? .211 : id === 'sport' || id === 'turbo' ? .431 : 0
      const path: [number, number][] = [[f, y], [.562, y + .024], [.89, .864], [.968, .789], [.91, y - .067]]
      face.line(m.lens, id === 'jdm' ? .125 : .071, .024, ...path)
      face.line(m.red, id === 'prototype' ? .026 : .038, .05, ...path)
      if (id === 'aero' || id === 'sport' || id === 'jdm') face.line(m.red, .018, .037, [.624, y - .065], [.867, y - .042], [.962, .78])
    }
    face.line(m.red, .017, .025, [.733, .349], [.876, .353])
    for (let i = 0; i < (diffuser ? 5 : 3); i++) {
      const x = (i + .61) * (diffuser ? .182 : .232)
      const q = face.at(x, .049, -.069)
      p.box(m.carbon, [q[0], q[1] + .012, q[2]], [.019, diffuser ? .209 : .118, diffuser ? .444 : .322], [.15, 0, 0])
    }
    for (let j = 0; j < pairs; j++) {
      const f = spread + (2 * j - pairs + 1) * (radius + .014)
      const z = face.at(f, .326, .081)[2]
      const axis = side * f
      const seg = id === 'wedge' ? 6 : 22
      p.beam(m.metal, [axis, h, z - .21], [axis, h, z], 2 * radius, 2 * radius, seg)
      p.beam(m.chrome, [axis, h, z - .036], [axis, h, z + .001], 2.08 * radius, 2.08 * radius, seg)
      p.beam(m.dark, [axis, h, z], [axis, h, z + .003], 1.74 * radius, 1.74 * radius, seg)
    }
  }
  if (id === 'aero') {
    const tail = body.bumper(1, 1)
    for (const side of [-1, 1]) {
      const wing = body.bumper(1, side)
      wing.quad(m.carbon, [0, .281], [.658, .218], [.94, .663], [0, .678], .019, 18)
      wing.quad(m.dark, [0, .313], [.621, .262], [.889, .631], [0, .632], .024, 18)
      wing.line(m.paint, .021, .029, [0, .246], [.647, .193], [.94, .518])
      wing.line(m.red, .012, .032, [.452, .876], [.927, .914])
    }
    for (let i = -1; i <= 1; i++) {
      tail.line(m.chrome, .018, .027, [i * .041 - .016, .706], [i * .041 + .016, .817])
    }
  }
  if (id === 'prototype') {
    for (const s of [-1, 1]) {
      p.face(m.carbon, [s * .021, 1.064, .198], [s * .021, 1.163, half * .832],
        [s * .021, .653, half * .917], [s * .021, .59, .21])
      p.beam(m.paint, [s * .022, 1.051, .204], [s * .022, 1.153, half * .832], .023, .023)
    }
    p.ellipsoid(m.carbon, [0, 1.049, .12], [.164, .084, .312])
  }
}
