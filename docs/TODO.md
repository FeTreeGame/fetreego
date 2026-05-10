# FeTreeGO — TODO

## Phase 1 (Current)

- [x] Horizontal infinite scroll (2-layer wrap)
- [x] Stamp collection with hash verification
- [x] Constellation line drawing on completion
- [x] Constellation artwork placeholder (stroke-dasharray animation)
- [x] Collection handbook (overlay, constellation preview, stamp detail)
- [x] Viewport lerp + drag inertia
- [x] Scale-to-fit constellation jump
- [x] Mouse particles + star twinkle
- [x] Toggle controls (grid, particles, lerp)
- [x] Timestamp logging for stamp collection
- [x] Constellation bounding box visualization + click-to-jump
- [x] Cinematic reveal (letterbox + focus) on constellation completion
- [x] Modular code structure

## Phase 2 (Planned)

- [ ] Mobile pinch zoom
- [ ] Image hint system (stamp clue with visual reference)
- [ ] Custom constellation creation (user-defined)
  - [ ] Disclaimer/terms step before publish (UGC liability notice)
- [ ] Constellation artwork per constellation (replace placeholders)
- [ ] Particle theming system
- [ ] Server-side verification (Supabase)
- [ ] Adventure journal integration with FeTreeOS
- [ ] Bounding box interaction mode expansion (enter/exit)
- [ ] Sound design

## UGC Policy (Custom Constellation)

User-generated constellations require a disclaimer step before publishing:
- Content responsibility belongs to the creator
- Prohibited: copyrighted images, offensive content, personal information
- Platform reserves the right to remove violating content
- Implementation: modal confirmation with checkbox before submission

## Known Issues

- Large panX values accumulate during long drag sessions (normalized on drag end)
- Constellation artwork path lengths must match stroke-dasharray value (5000)
