# AGENTS.md — Ink Fox (Silksong-Style 2D Action Platformer)

## Project Overview
A 2D East Asian ink-wash Metroidvania/action-platformer inspired by *Hollow Knight: Silksong*, designed primarily for **iPhone landscape play** (with touch controls + keyboard support).

## Hard Visual & Design Constraints (DO NOT VIOLATE)
1. **Art Style**: Flat 0° orthographic 2D side-view East Asian ghost village swallowed by glossy pitch-black ink corruption, pale desaturated ink-wash palette, bold black 2D ink outlines.
2. **Protagonist Consistency**:
   - White fox mask with small crimson diamond on forehead, black shadowy limbs.
   - **ONE single solid smooth crimson-red cloak** ending in ONE clean pointed tip (never split or tattered).
   - **Rigid straight giant calligraphy ink-brush weapon** (dark shaft, diamond pommel, crescent metal ferrule, white-and-black bristle tip).
3. **Sprite-Only UI & VFX**:
   - NEVER draw placeholder geometric circles, boxes, or emoji for HUD, touch buttons, or combat VFX.
   - Keep all UI, HUD, and Sumi-e calligraphy combat VFX using the sprite assets under `assets/ui/` and `assets/vfx/`.
4. **Minimal Game-Only UI**:
   - Zero debug panels, sliders, or dev overlays on screen.
   - Top-left Silksong-style HUD: tappable Ink Vessel (Bind/Heal) + 5 White Fox Masks + Spirit Shard counter.
   - Bottom-left 4-way virtual thumbstick; bottom-right Dash / Attack / Jump medallions.

## Current Architecture
- `index.html` — Playable game entry point (ready to split into `js/` ES modules as systems grow).
- `assets/sprites/` — 16 calibrated WebP protagonist animation sheets (`idle`, `run`, `turn`, `skid`, `jump`, `flip` 8-frame 360° somersault, `atkFwd1`, `atkFwd2`, `atkUp`, `atkDive`, `dash`, `dashGround`, `heal`, `hurt`, `wallSlide`, `death`).
- `assets/rooms/` — 4 interconnected 2K HiDPI rooms:
  1. `ชานเมืองร้าง` (Abandoned Outskirts, `worldW = 4024`)
  2. `ตรอกบ้านร้าง` (Abandoned Alley, `worldW = 3210`)
  3. `ลานบ่อน้ำกลางหมู่บ้าน` (Village Well Courtyard Hub, `worldW = 1680`, Fox Shrine lantern + sealed Torii ink-barrier + open well shaft down)
  4. `โถงบ่อน้ำใต้ดิน` (Sunken Ink Cistern, `worldW = 1680`, subterranean cavern + rope shaft back up to Room 3)
- `assets/vfx/` — Sumi-e calligraphy ink slash, hit star, pogo ring, dive lance, ink droplets, dust, splinters, ceramic shards.
- `assets/ui/` — Touch controls & Silksong-style HUD sprites.

## Next Recommended Milestones
1. Refactor `index.html` into clean ES modules (`js/config.js`, `js/player.js`, `js/rooms.js`, `js/vfx.js`, `js/audio.js`, `js/main.js`).
2. Add the first ink-corrupted enemy + hit/hurt/knockback/death combat loop (protagonist `hurt` & `death` animations are already wired).
3. Add a Room 4 collectible relic/seal that shatters the sealed Torii ink-barrier in Room 3.
4. Add a minimal ink-brush mini-map and `localStorage` save checkpoints at the Room 3 Fox Shrine.
