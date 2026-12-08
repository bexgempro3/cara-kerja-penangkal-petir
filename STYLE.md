# Tactile Storm-Diorama PBR — Style Bible

> A living, weather-reactive architectural cutaway diorama crafted in real-world tactile materials—matte terracotta, lime plaster, and four-strata geological earth—contrasted against brushed copper hardware and luminous plasma-blue/coral electrostatic physics.
> References (visual grammar only): physical museum architectural cutaways, studio miniature storm photography, high-contrast scientific editorial motion design.

## 1. Essence, and what it is not
- **Core Premise:** Grounded, physically weighted architecture meets crisp, luminous electrostatic visualization—making invisible electrical fields and high-voltage paths unmistakably legible inside a believable living world.
- **One-Glance Traits:**
  - Vertical architectural cutaway plinth showing sky/clouds, building interior/exterior, and 4-layer subterranean soil in one cohesive world.
  - Matte-textured natural surfaces (terracotta, plaster, soil) paired with high-reflectance brushed copper (`#D67B45`).
  - Dramatic lighting evolution from humid pre-storm afternoon to dark electrical storm to golden post-rain clearing.
  - Additive plasma discharges (`#38D9FF` negative, `#FF784F` positive, `#FFFFFF` return stroke) that cast real dynamic illumination onto wet roof tiles.
- **What it is NOT:**
  - NOT a glowing neon sci-fi wireframe or dark-void floating diagram.
  - NOT flat-shaded low-poly cartoon blobs or glossy plastic toys.
  - NOT noisy post-processed bloom soup that obscures text or surface grain.

## 2. Materials & rendering
- **Medium & Render Pipeline:** Three.js WebGL2 (`THREE.WebGLRenderer({ antialias: true })`, `SRGBColorSpace`, `ACESFilmicToneMapping`, `PCFSoftShadowMap` 2048px on tight frustum, `bias = -0.0004`, `normalBias = 0.025`) layered beneath a transparent 2D HTML5 Canvas HUD for crisp typography, leader-lines, and subtitles.
- **Scale & Form Construction:** Metric scale (`1 unit = 1m`). Micro-beveled edges via `RoundedBoxGeometry`, `LatheGeometry` for turned copper finials, `TubeGeometry` along `CatmullRomCurve3` for cables/branches, `InstancedMesh` for foliage, rain streaks, and charge particles.
- **Surface Finish & Textures:** 512–1024px multi-octave procedural `<canvas>` PBR maps (`map` + `roughnessMap` + `bumpMap`). Matte plaster (`roughness: 0.85–0.92`), terracotta tiles (`roughness: 0.72` dry -> `0.28` wet), brushed copper (`metalness: 0.88, roughness: 0.24`), geological soil strata (`roughness: 0.90–0.96`). Darkened contact grounding under eaves, plinth edges, and foundations.
- **Lighting & Shadows:** Single primary directional key sun/moonlight casting soft shadows + cool sky/warm ground `HemisphereLight` + subtle `PMREMGenerator.fromScene()` studio/sky IBL so copper catches crisp highlights without washing out shadows + transient `PointLight` flashes synced to lightning discharges.
- **Effects in This Medium:** Multi-layered volumetric-feel cloud clusters with internal sheet-lightning emissive pulses, instanced angled rain streaks, additive billboard charge particles (`-` cyan / `+` coral), fractal 3D lightning splines with core + outer corona halo, and expanding radial dissipation rings inside cutaway soil.

## 3. Colour logic
- **Color Relationships:** Architecture, foliage, and earth remain warm-neutral and muted so brushed copper and electrical plasma immediately command attention. Cyan (`#38D9FF`) is strictly reserved for negative charges / stepped leaders; coral (`#FF784F`) is strictly reserved for positive induced charges / upward streamers; warm amber (`#FFBE6B`) marks safe interior shelter lighting.
- **Palette:**

| Role | Hex | Usage & Coverage |
| :--- | :--- | :--- |
| Primary Background / Sky | `#B9CAD8` -> `#1B2636` -> `#DCE7F0` | Pre-storm sky -> storm peak -> golden clearing (`FogExp2` matched) |
| Shadow / Dark Anchor | `#131A24` | Storm cloud undersides, contact shadows, deep soil shadow |
| Midtone / Structure | `#DDD3C4` / `#A85338` | Lime plaster walls & terracotta roof tiles |
| Hero Subject | `#D67B45` | Brushed copper finial, ridge saddle, down-conductor, grounding rod |
| Focal Accent / Light | `#38D9FF` / `#FF784F` / `#93AEFF` | Negative charge (`-`), positive charge (`+`), return stroke halo |
| Typography / Caption | `#F4F7FB` on `#0E141E` (soft halo) | Floating clean captions & thin leader-line callouts |

## 4. Type & subtitles
- **Self-Hosted Fonts:** `Plus Jakarta Sans` (display titles & callout labels) and `JetBrains Mono` (technical readings & polarity tags) loaded via `@fontsource` / `assets/fonts/`.
- **Medium-Native Treatment:** Clean floating subtitle text in the lower safe band with soft drop-shadow (never full-width dark bars); technical callouts rendered as crisp `1.5px` leader lines from exact 3D world anchors to a small terminal dot and concise uppercase label clear of hero geometry.

## 5. Motion quality
- **Cadence & Weight:** Smooth 24fps physical inertia using critically damped springs and `smoothstep`. Heavy structures (house, plinth, copper rods) stay planted; trees bend with wind gusts; lightning advances in crisp stepped bursts followed by micro-second return-stroke snap and `0.5s` luminous decay.
- **Contrast Between Layers:** Fast erratic electrical arcs contrast against steady falling rain, slow-rolling clouds, and deliberate, measured camera cranes.

## 6. Camera grammar
- **Lenses & Framing:** Vertical `9:16` (`720x1280`) composition filling top sky, middle structure, and bottom earth strata. Wide establishing (`26mm`), natural cutaway (`35–42mm`), macro finial/pit (`65–85mm`).
- **Movement Vocabulary:** Motivated vertical cranes tracking the downward path of current from sky to earth, locked tripod holds during peak impact anticipation, and subtle damped micro-shake (`<= 0.08m`) at the moment of return stroke.

## 7. Sound palette
- **Foley & Material Texture:** Real CC0 wind, heavy rain, distant thunder, sharp lightning crack, and electric arc recordings paired with Python DSP sub-bass shockwaves, modal copper-rod resonance, stepped-leader spark transients, and deep subterranean earth dissipation rumble.
- **Space, Voice & Silence:** Natural outdoor air (`room(size=0.45, mix=0.22, damp=0.55)`) shifting to muffled subterranean resonance underground; calm, authoritative documentary narration (`Charon`); one deliberate `0.65s` rain/wind hush right before the lightning connection.

## 8. Native moves
- **Weather-State Lighting Morph:** Continuous interpolation of sky dome, fog density, directional light angle/color, and roof wetness (`roughness`) across acts.
- **3D-to-2D Projected Callouts:** Real-time projection of 3D hero anchor coordinates (`tip`, `conductor`, `pit`, `rod`) onto the 2D HUD canvas for zero-drift leader-line annotations.
- **Architectural Cutaway Contrast:** Simultaneously framing the glowing high-voltage conductor outside the wall and the undisturbed warm lamp inside the cutaway room.
- **Subterranean X-Ray Plinth:** Seamless vertical camera dive below `y = 0` directly into four-strata soil to visualize radial charge neutralization.

## 9. Pitfalls of this medium
- **Z-Fighting on Cutaway / Wall Planes** -> Separate coplanar details (trim, window frames, conductor clamps, soil layer edges) by `>= 0.01m` and use `polygonOffset` where needed.
- **Clipping Down-Conductor Through Roof Eave or Wall** -> Offset conductor `0.10m` outside wall face (`x = 3.18` vs wall `x = 3.08`) with ceramic standoff clamps bridging the gap.
- **Flat Washed-Out Ambient Lighting** -> Keep hemisphere fill restrained (`0.35–0.55`) relative to directional key (`1.4–2.6`) so shadowed faces retain depth.
- **Dead Empty Sky/Ground in 9:16** -> Populate top band with multi-puff storm clouds, middle band with house + swaying trees + horizon hills, bottom band with 4-layer geological cutaway plinth.
- **Noisy Specular / AO Flicker** -> Avoid post-processing bloom/SSAO passes; use direct MSAA WebGL2 + clean procedural canvas roughness maps and baked contact shadows.
