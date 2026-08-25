# AETHER — Launch Experience

An immersive product launch site for **AETHER ONE**, a fictional personal energy device. Built as a single-page experience around a real-time 3D product: a procedurally modeled titanium energy cell with a glowing Arc Core, choreographed camera work, and a scroll-driven exploded view.

## Stack

- **Vite + TypeScript** — build tooling
- **Three.js** — WebGL rendering, procedural device geometry, bloom post-processing
- **Vanilla CSS** — design system (no framework)
- **Self-hosted fonts** via Fontsource (Space Grotesk, Inter, IBM Plex Mono)

No runtime dependencies beyond `three`. All 3D geometry is generated in code — no external assets.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
```

## Build

```bash
npm run build      # typechecks + production bundle in dist/
npm run preview    # serves the production build
```

## Experience map

| Section | What happens in 3D |
| --- | --- |
| Hero | Device floats right of the headline, idle rotation, pointer parallax |
| 01 Design | Camera orbits; device travels left, close material study |
| 02 Capabilities | Device parks behind the feature cards |
| 03 The Arc Core | Scroll-driven **exploded view** with projected part labels and a live disassembly readout |
| 04 Specifications | Device docks at the right edge, dimmed |
| Manifesto | Device glows at full brightness behind the story lines |
| Reserve | Finale pose, maximum core glow |

Pointer interaction: drag anywhere on empty space to spin the device (with inertia), hover it to excite the core. On touch devices, vertical swiping scrolls normally while horizontal drags rotate; parallax is disabled.

## Testing utilities (dev only)

```bash
node scripts/shoot.mjs           # full-page desktop screenshots (headless)
node scripts/shoot-mobile.mjs    # mobile screenshots + menu test
node scripts/interactions.mjs    # modal / drag / download interaction checks
```

Requires a local Chrome or Edge install (used via puppeteer-core).
