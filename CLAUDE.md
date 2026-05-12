# FeTreeGO

Stamp map exploration prototype. Vanilla JS + Vite.

## Architecture

Interactive SVG map with horizontal infinite scroll (2-layer wrap), stamp collection via hash verification, constellation system.

| File | Role |
|------|------|
| `src/main.js` | Composition layer — imports, event binding, init |
| `src/state.js` | Shared state — camera, interaction, toggles, collected map, focus, hashAnswer |
| `src/map.js` | Map creation, dot rendering, constellation build, transform |
| `src/camera.js` | Viewport control — drag inertia, lerp jump, zoom, alignment presets, viewport save/restore |
| `src/panel.js` | Focus panel — constellation name, hint, stamp list, exit button, cinematic reveal |
| `src/collection.js` | Handbook overlay — constellation list, stamp detail drill-down |
| `src/stamps.js` | Stamp/constellation data definitions + `getConstellationBBox()` utility |
| `src/particles.js` | Mouse particle canvas overlay |
| `src/controls.js` | Toggle buttons (debug, constellation art, particles, lerp, BGM) |
| `src/sound.js` | SFX engine — registry-based, supports procedural + file assets |
| `src/bgm.js` | BGM engine — procedural ZzFXM-style renderer + reverb + ping-pong delay |
| `src/debug.js` | Debug overlays — grid, wrap boundary, bbox outlines, center uniqueness; toggled via # button |
| `src/style.css` | All styles |
| `tools/hash.html` | SHA-256 hash generator for stamp answers |

## Key Patterns

- **Horizontal wrap**: 2 map layers (primary + dup), renderX via modulo, panX normalized on drag end
- **Dup layer**: `pointer-events: none` except `.stamp-dot` and `.constellation-bbox`
- **Stamp dots**: 4-pointed star shape (two overlapping diamonds); done = gold/yellow fill, undone = grey fill; hit area remains transparent r=20 circle; hover/click disabled outside focus mode; hover scale 1.4, selected scale 1.6; direct click = bounce (1.6→1.2→1.6), panel list click = instant 1.6; `selectStamp`/`deselectStamp` for selection, `hoverStamp`/`unhoverStamp` for panel hover (preserves active selection); focus entry = bounce-shrink (1.4→1.6→1.0); done stamps use warm glow, undone use cold (blue) glow
- **Constellation complete**: `checkConstellation` detects, `buildConstellation` draws (decoupled for cinematic timing)
- **Cinematic sequence**: align+letterbox simultaneous → draw after align → letterbox out+re-align simultaneous
- **Cinematic lock**: `cinematic.active` blocks all input during reveal sequence
- **Constellation lines**: Dual-layer glow (wide dim + narrow bright core), cool-toned
- **Constellation art**: SVG glow filter (feGaussianBlur+feMerge), CSS blur+fadeIn, breathing animation after reveal; ✦ button toggles with fade; z-order: behind lines (art → lines → dots); opacity centralized via CSS vars `--art-opacity` / `--art-opacity-breathe-max`
- **Constellation bbox**: 4:3 fixed ratio via `getConstellationBBox()` (stamps.js), shared by camera jump + SVG rect + debug; proximity broadphase uses circumscribed circle × 1.3 (shows faint stroke); hover enter/leave tracked via point-in-rect in `updateBBoxProximity` (not mouseenter/leave — avoids re-trigger from overlapping stamp dots); hover shows solid stroke + stamp/line glow (mouse-side copy only at wrap boundary) + reverb chime; click locks hover glow until re-entry; TODO: debounce bbox hover SFX after stamp hover; TODO: consider line-based hover detection instead of bbox (needs accuracy discussion)
- **Stars**: Seeded SVG circles inside map (300, seed=42), synced with drag/zoom/wrap, twinkle animation
- **Answer verification**: Client-side SHA-256 hash comparison
- **Storage**: `localStorage` key `fetreego-collected` — `Map<stampId, unixTimestamp>`
- **Grid**: Single `<path>` element (not individual lines) for DOM efficiency
- **Particles**: Swap-and-pop compaction, early return when empty
- **Click vs drag**: pointerdown records target, pointerup checks Manhattan distance ≤10px
- **Zoom**: Viewport-center based (not focal-point), minScale = viewportWidth / MAP_W, wheel max scale = 2
- **Focus mode**: bbox click enters focus — `focus.constellation` set, `focus-active` on body, other elements fade out (`focus-dimmed`), drag/wheel disabled, viewport saved+restored on exit; constellation line glow maintained during focus; bbox hidden during focus + cinematic (`hideBBoxes`/`showBBoxes`); focus panel (right 35%, 3:4 ratio) with fade in/out: name (10%) + hint + stamp list (wrap with borders) + exit button (10%); X button inside panel exits focus; panel list hover = stamp dot hover (consistent); stamp interaction only available in focus mode; initial viewport = center-aligned on first constellation
- **Viewport alignment**: Region-based presets in `ALIGN` table (`center`, `leftFit`); `leftFit` reserves right 35% for focus panel; scale fits bbox within available region
- **Viewport save/restore**: `saveViewport` stores map-space anchor coordinate; `restoreViewport` uses circular distance for nearest-copy lerp
- **Debug toggle**: `#` button controls grid + bbox outlines + center points + proximity circumscribed circles + wrap boundary + focus panel bounds as a single group; SVG `overflow: visible` for border-crossing circles; `debug-visible` class on body for HTML element debug outlines
- **Jump**: Shortest-path wrap — circular distance in map space, left-biased tiebreaker; bbox click uses getBoundingClientRect for copy detection (must run before enterFocus hides bbox)
- **Transform callbacks**: `onTransform(cb)` registers per-frame hooks (used by debug)
- **SFX**: Registry pattern — `playSFX(key)` single interface, all sine-based; bbox hover silent, bbox click G6→C7 two-tone (panelOpen style); mouseDown/mouseUp on empty space + bbox (not stamp/panel); panel reopen (stamp switch) skips panelClose SFX
- **BGM**: Offline-rendered AudioBuffer loop, FX chain: source → gain → ping-pong delay → feedback reverb → destination
- **BGM channels**: `activeChannels` array controls which layers render (pad/arp/bass/chime)

## Deployment

- **Repo**: `FeTreeGame/fetreego` (public)
- **Hosting**: GitHub Pages via Actions (`.github/workflows/deploy.yml`)
- **URL**: https://fetreegame.github.io/fetreego/
- **Base path**: `vite.config.js` sets `base: '/fetreego/'`
- **Asset paths**: Use `import.meta.env.BASE_URL + 'path'` for public assets (not `/path`), otherwise GitHub Pages subdir breaks images
- **FeTreeOS integration**: Embedded as iframe app in `fetreeos` (`apps.ts` → `type: 'iframe'`)

## Conventions

- Korean clue text, English code
- No framework dependencies — vanilla JS + Vite only
- Modular: one concern per file, shared state via imports
- SVG namespace elements created with `createElementNS`

## Commands

```bash
npm run dev      # dev server (localhost:5173)
npm run build    # production build → dist/
npm run preview  # preview production build
```

## Debug

- `1`: Reset all stamps (clear progress + remove constellation visuals)
- `2`: Complete all stamps (no cinematic, builds constellations instantly)
- `3`: Fill focused constellation stamps (focus mode only, triggers cinematic on completion)
