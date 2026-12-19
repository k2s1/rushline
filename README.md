# Rushline

An original, single-player arcade racer for WebGL 2 browsers. Choose any of 12 cars, then race five opponents over three laps of Port Azure, a 2.38 km street circuit that goes from sunset to night.

[Read the original prompt used to build Rushline](PROMPT.md)

## Start

Use Node.js 24 or newer. From this directory:

```sh
npm ci
npm run dev -- --open
```

The dependency install needs npm access. The game itself uses no remote services, image files for the 3D scene, car model downloads, or audio samples. Vite bundles Three.js and the Barlow typefaces locally.

## Drive

Drag the car to orbit it. Use the carousel or left/right arrow keys to pick a model, choose a paint color, and toggle underglow. Your choices persist across races in the current page. Acceleration is the time from 0 to 100 km/h.

| Action | Keys |
| --- | --- |
| Accelerate | W or Up |
| Brake, then reverse | S or Down |
| Steer | A / D or Left / Right |
| Drift | Hold Space while steering |
| Fire or upgrade nitro | Tap Shift |
| Cycle chase, bumper, cinematic views | C |
| Reset to the road center | R |
| Pause or resume | Esc |

Touch devices also show driving buttons. The speaker toggles all audio. The game pauses when you switch tabs.

- Hold the throttle during the countdown. Steering works relative to the road. Ease off or drift through sharp bends rather than riding the barriers.
- To chain boosts, tap Shift once, then again as the moving marker crosses the orange arc. Repeat in the next window for Shockwave. A mistimed tap stops the boost.
- Counter-steer during a drift to control your slide and build nitro. The multiplier rewards larger angles. Collect blue or gold bottles for more charge.
- On the first straight, follow the right ramp for air time or move left to the banked ramp for a barrel roll. Stay clear of the rails through landing for the bonus.
- Pass close for a near miss, or hit a rival with enough closing speed or active nitro for a knockdown.

## Project

- `src/main.ts`, `src/session.ts`, `src/controls.ts`: scene lifetime, race states, keyboard and touch input.
- `src/cars/`: roster, body profiles, glass, lights, wheels and active aero.
- `src/garage/`: turntable, floor reflections and car previews.
- `src/world/`: circuit spline, instanced city, road materials, lighting, track props, cameras and effects.
- `src/physics/`, `src/ai/`: 100 Hz driving simulation, stunts, contacts, boost timing and opponents.
- `src/audio/`: RPM-responsive Web Audio synthesis and effects.
- `src/ui/`: showroom controls, live race overlay, minimap and results.

Run `npm test` for the simulation checks, `npm run check` for TypeScript, or `npm run build` to type-check and create the production bundle in `dist/`. `npm run preview` serves that build locally.
