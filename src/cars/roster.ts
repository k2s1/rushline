export type Tier = 'D' | 'C' | 'B' | 'A' | 'S'
export type Model = 'hatch' | 'jdm' | 'turbo' | 'muscle' | 'sport' | 'drift' | 'track' | 'v8' | 'gt' | 'wedge' | 'aero' | 'prototype'

export interface CarSpec {
  id: Model
  name: string
  kind: string
  tier: Tier
  color: string
  top: number
  sprint: number
  handling: number
  nitro: number
  mass: number
  pitch: number
  slide: number
  size: [length: number, width: number, height: number]
  wheels: [front: number, rear: number, radius: number]
  canopy: [base: number, roof: number, back: number, deck: number]
  belt: number[]
  taper: number[]
  spokes: number
  split: number
  exhaust: [pairs: number, spread: number, height: number, radius: number]
  wing: 'visor' | 'lip' | 'ducktail' | 'gt' | 'active' | 'swan' | 'blade'
}

// Longitudinal stations run from -1 (nose) to +1 (tail). All heights and dimensions are in metres.
export const cars: CarSpec[] = [
  {
    id: 'hatch', name: 'Zip RS', kind: 'Compact hot hatch', tier: 'D', color: '#b1ec2f',
    top: 210, sprint: 6.3, handling: 90, nitro: 54, mass: 1.05, pitch: 1.22, slide: .8,
    size: [3.83, 1.77, 1.43], wheels: [-.63, .63, .31], canopy: [-.41, -.1, .65, .92],
    belt: [.66, .79, .88, .9, .93, .95, .91], taper: [.85, 1, .98, 1, .91],
    spokes: 4, split: .16, exhaust: [1, .2, .24, .067], wing: 'visor',
  },
  {
    id: 'jdm', name: 'Kairo 86', kind: 'Classic JDM coupe', tier: 'D', color: '#f2f5f9',
    top: 230, sprint: 5.8, handling: 82, nitro: 62, mass: 1.14, pitch: 1.09, slide: 1.45,
    size: [4.29, 1.78, 1.29], wheels: [-.59, .59, .305], canopy: [-.35, -.02, .35, .77],
    belt: [.59, .702, .774, .8, .81, .84, .82], taper: [.87, 1, .98, 1, .93],
    spokes: 6, split: 0, exhaust: [1, .59, .215, .057], wing: 'lip',
  },
  {
    id: 'turbo', name: 'Linea T', kind: 'Turbo street sedan', tier: 'D', color: '#3078fe',
    top: 245, sprint: 5.4, handling: 79, nitro: 68, mass: 1.49, pitch: .94, slide: .97,
    size: [4.57, 1.86, 1.42], wheels: [-.624, .59, .327], canopy: [-.459, -.12, .39, .764],
    belt: [.685, .802, .87, .896, .91, .953, .91], taper: [.82, 1, .979, 1, .905],
    spokes: 10, split: 0, exhaust: [1, .647, .247, .06], wing: 'blade',
  },
  {
    id: 'muscle', name: 'Outlaw', kind: 'Muscle fastback', tier: 'C', color: '#f8b610',
    top: 265, sprint: 4.3, handling: 66, nitro: 75, mass: 1.73, pitch: .67, slide: 1.22,
    size: [4.87, 1.99, 1.31], wheels: [-.642, .59, .347], canopy: [-.263, -.007, .29, .82],
    belt: [.752, .811, .85, .83, .881, .921, .881], taper: [.946, .986, .936, 1, .961],
    spokes: 5, split: 0, exhaust: [1, .74, .202, .079], wing: 'ducktail',
  },
  {
    id: 'sport', name: 'Baron V', kind: 'Sport sedan', tier: 'C', color: '#344fc4',
    top: 285, sprint: 3.9, handling: 81, nitro: 76, mass: 2.04, pitch: .81, slide: 1.13,
    size: [4.96, 1.96, 1.411], wheels: [-.646, .578, .354], canopy: [-.369, -.065, .36, .748],
    belt: [.72, .835, .89, .912, .954, .964, .915], taper: [.873, 1, .97, 1, .896],
    spokes: 5, split: .27, exhaust: [2, .656, .222, .054], wing: 'lip',
  },
  {
    id: 'drift', name: 'Ronin', kind: 'Widebody drift GT', tier: 'C', color: '#9350e6',
    top: 295, sprint: 4.1, handling: 87, nitro: 84, mass: 1.42, pitch: 1.15, slide: 1.78,
    size: [4.6, 2, 1.284], wheels: [-.604, .585, .346], canopy: [-.325, -.036, .287, .674],
    belt: [.585, .758, .824, .832, .851, .876, .827], taper: [.822, 1, .906, 1, .897],
    spokes: 7, split: 0, exhaust: [1, .731, .247, .089], wing: 'gt',
  },
  {
    id: 'track', name: 'Kestrel', kind: 'German track coupe', tier: 'B', color: '#c8d3db',
    top: 320, sprint: 3.3, handling: 96, nitro: 81, mass: 1.41, pitch: .99, slide: .85,
    size: [4.51, 1.92, 1.279], wheels: [-.556, .548, .351], canopy: [-.427, -.088, .19, .901],
    belt: [.456, .631, .763, .79, .81, .787, .71], taper: [.746, .96, .923, 1, .867],
    spokes: 9, split: .083, exhaust: [1, .11, .244, .068], wing: 'swan',
  },
  {
    id: 'v8', name: 'Furia', kind: 'Mid-engine V8', tier: 'B', color: '#ee2034',
    top: 335, sprint: 2.82, handling: 91, nitro: 85, mass: 1.44, pitch: 1.19, slide: 1.05,
    size: [4.56, 1.978, 1.176], wheels: [-.557, .607, .351], canopy: [-.524, -.119, .18, .679],
    belt: [.437, .568, .684, .741, .801, .853, .798], taper: [.687, .992, .895, 1, .856],
    spokes: 5, split: .15, exhaust: [1, .593, .414, .074], wing: 'ducktail',
  },
  {
    id: 'gt', name: 'Royale', kind: 'Grand tourer', tier: 'B', color: '#09a699',
    top: 345, sprint: 3.12, handling: 84, nitro: 98, mass: 1.87, pitch: .77, slide: 1.19,
    size: [4.924, 2.017, 1.318], wheels: [-.66, .558, .37], canopy: [-.274, .066, .35, .824],
    belt: [.602, .754, .82, .834, .88, .922, .86], taper: [.772, .992, .937, 1, .825],
    spokes: 12, split: .067, exhaust: [2, .628, .292, .058], wing: 'blade',
  },
  {
    id: 'wedge', name: 'Tempest', kind: 'V12 supercar', tier: 'A', color: '#eac819',
    top: 375, sprint: 2.28, handling: 89, nitro: 91, mass: 1.58, pitch: 1.04, slide: .9,
    size: [4.79, 2.078, 1.108], wheels: [-.554, .602, .36], canopy: [-.62, -.094, .214, .698],
    belt: [.34, .514, .663, .764, .792, .858, .773], taper: [.712, .997, .884, 1, .904],
    spokes: 6, split: .19, exhaust: [2, .172, .41, .059], wing: 'gt',
  },
  {
    id: 'aero', name: 'Vortex R', kind: 'Aero hypercar', tier: 'S', color: '#ff6416',
    top: 405, sprint: 2.18, handling: 99, nitro: 95, mass: 1.37, pitch: 1.3, slide: .99,
    size: [4.737, 2.035, 1.174], wheels: [-.569, .596, .357], canopy: [-.57, -.113, .204, .715],
    belt: [.412, .539, .672, .735, .79, .814, .724], taper: [.737, .994, .92, 1, .795],
    spokes: 5, split: .22, exhaust: [1, .312, .414, .074], wing: 'active',
  },
  {
    id: 'prototype', name: 'Zenith X', kind: 'Track prototype', tier: 'S', color: '#3c92ff',
    top: 430, sprint: 2.03, handling: 94, nitro: 100, mass: 1.26, pitch: 1.41, slide: .96,
    size: [5.128, 2.089, 1.074], wheels: [-.574, .494, .356], canopy: [-.571, -.073, .13, .736],
    belt: [.328, .433, .567, .639, .69, .757, .663], taper: [.765, .982, .79, 1, .739],
    spokes: 8, split: .12, exhaust: [1, .123, .478, .083], wing: 'swan',
  },
]

export const palette = [
  ['Papaya', '#ff6416'], ['Crimson', '#ed1e36'], ['Sunburst', '#ffd02a'], ['Mint', '#15d6aa'],
  ['Cobalt', '#287aff'], ['Ultraviolet', '#9955ef'], ['Glacier', '#f2f5f9'], ['Graphite', '#222932'],
]
