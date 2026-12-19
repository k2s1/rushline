# Original Rushline prompt

```text
Build a proper, modular, playable 3D arcade racing game inspired by Asphalt 8 using Vite + Three.js + TypeScript (or ES modules). Do NOT put everything in a single HTML file — structure it cleanly as a real multi-file project (`package.json`, `index.html`, `src/main.ts`, `src/cars/`, `src/world/`, `src/physics/`, `src/ai/`, `src/audio/`, `src/ui/`).

1. 3D Showroom Garage & 12 Selectable Cars (Low Speed to Hypercar):
- Start screen opens in a sleek 3D rotating showroom garage where ALL 12 cars are unlocked and selectable right away, grouped from Class D (entry street) up to Class S (hypercars)
- Each car must have its own distinct procedurally built 3D body silhouette, proportions, headlights/taillights, spoiler/aero, rim style, exhaust layout, engine pitch, and real driving stat differences (Top Speed, Acceleration, Handling, Nitro):
  Class D (Low Speed / Street):
  1. Compact Hot Hatch (nimble, fast cornering, ~210 km/h)
  2. Classic JDM Street Coupe (pop-up headlight style, easy drift, ~230 km/h)
  3. Everyday Turbo Sedan (4-door street sedan, balanced starter, ~245 km/h)
  Class C (Sport):
  4. Retro Muscle Fastback (wide stance, hood scoop, strong torque, ~265 km/h)
  5. Modern Sport Sedan (BMW M5–style 4-door, aggressive front grille, quad exhausts, heavy knockdown power, ~285 km/h)
  6. Japanese Drift GT (widebody, big rear wing, longest drift control, ~295 km/h)
  Class B (Super Sport):
  7. German Track Coupe (rear-engine silhouette, crisp handling, ~320 km/h)
  8. Italian Mid-Engine V8 (sleek low nose, twin vents, quick acceleration, ~335 km/h)
  9. Luxury Grand Tourer (long hood, wide rear, strong nitro duration, ~345 km/h)
  Class A / S (Supercars & Hypercars):
  10. Wedge V12 Supercar (sharp angular bodywork, giant rear diffuser, brutal launch, ~375 km/h)
  11. McLaren-style Aero Hypercar (papaya orange, sculpted side intakes, active rear wing, razor-sharp high-speed handling, ~405 km/h)
  12. Track-Spec Prototype Hypercar (longtail carbon aero, central fin, highest top speed & shockwave nitro, ~430 km/h)
- Garage UI: carousel/grid selector with Class badges (D/C/B/A/S), stat bars, custom paint color swatches, underglow toggle, camera orbit drag, and a "RACE" button that transitions cleanly to the starting grid

2. Proper Dense 3D City & Circuit:
- Build a real, detailed sunset-to-night metropolitan city around a wide closed-loop racing circuit:
  - Multiple distinct architectural building styles: tall glass skyscrapers with procedural lit window grids, stepped art-deco/modern towers, mid-rise apartment blocks, rooftop AC units/antennas/helipads, ground-floor storefronts, and glowing neon billboards
  - Proper city road network feel: multi-lane wet reflective asphalt with lane markings, curbs, sidewalks, glowing streetlamps, traffic lights, overhead highway gantries, directional neon chevron signs on sharp turns, a lit concrete tunnel, an elevated coastal suspension bridge, palm trees, and a distant city skyline silhouette
  - Smooth closed-loop spline track with elevation changes, banked sweepers, chicanes, wide straightaways, and invisible/guardrail boundaries so the car never falls out of the world

3. Asphalt 8 Arcade Gameplay, Physics & AI:
- Controls: WASD / Arrow keys (drive/steer), Space (drift), Shift (Nitro), C (switch camera: chase / bumper / cinematic), R (reset on track), Esc (pause)
- Arcade drift physics with counter-steer feel, drift angle multiplier, tire smoke particles, glowing brake rotors, skid marks, and drift-to-fill nitro bar
- 3-stage Nitro system: tap Shift for normal boost, hit the Perfect Nitro zone for orange/purple Shockwave boost with dynamic FOV stretch, speed lines, and twin exhaust flames
- Stunt ramps: flat jump ramps + curved barrel-roll ramps that trigger automatic 360° mid-air barrel rolls with brief slow-mo and bonus nitro on clean landing
- Collectible blue and gold nitro bottles on the track
- 5 competitive AI rival cars (picked from the other 11 models, matched near the player's class) with racing line following, overtaking, rubber-banding, and Knockdown takedowns (slamming rivals at high speed or during nitro triggers sparks, takedown flash, and nitro refill)

4. HUD, Audio & Polish:
- Crisp Asphalt-style HUD: digital speedometer (KM/H), gear indicator, curved nitro bar with Perfect Nitro zone, race position (1st/6), lap counter (3 laps), live mini-map showing track + player + rivals, stunt/drift combo popups ("BARREL ROLL +500", "KNOCKDOWN!", "NEAR MISS!"), and race finish screen with podium times + "Race Again" / "Garage" buttons
- Modular Web Audio API synth engine (`src/audio/`): RPM-reactive engine sound tuned per car class, turbo/gear shift pops, tire screech on drift, nitro ignition whoosh, crash/knockdown impact, and nitro pickup chime (with mute toggle)
- Procedural textures (canvas-generated building windows, asphalt grain, road lines, billboards) so no external image/audio downloads are needed
- Target smooth 60 FPS with instanced meshes for city props/buildings and clean resource disposal when switching between Garage and Race
```
