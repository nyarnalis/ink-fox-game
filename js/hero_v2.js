// =========================================================
// INK FOX V2 SPRITE PACK LOADER & SILKSONG-GRADE RENDERER
// Driven strictly by assets/sprites/hero_v2/manifest.json
// Supports all 5 anchor_types:
//   - feet_bottom_center (default)
//   - head_top_center    (slash_down)
//   - body_center        (double_jump, death)
//   - right_wall_center  (wall_cling)
//   - ledge_corner       (ledge_mantle)
// =========================================================

const V2_BASE = './assets/sprites/hero_v2/';
const V2_VER = '?v=20';

// Unified world-px-per-source-px scale across ALL 17 sheets:
// idle standing character is 377 src px (y=35..412) -> 377 * 0.315 = 118.8 world px tall!
export const HERO_V2_SCALE = 0.315;
export const HERO_V2_HEIGHT = 118;     // world px from feet to ear tips
export const HERO_V2_HALF_H = 59;      // world px from feet to body center
export const HERO_V2_WALL_HALF_W = 18; // hero collision half-width (matches HW = 18 in player.js)

const MANIFEST_SPECS = {
  idle: {
    sheet: 'idle/idle_sheet.webp',
    frames: 8, cw: 440, ch: 440, cols: 4, rows: 2,
    ax: 220.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [240, 150, 220, 110, 130, 110, 160, 200],
    loop: true
  },
  run: {
    sheet: 'run/run_sheet.webp',
    frames: 6, cw: 440, ch: 440, cols: 3, rows: 2,
    ax: 258.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [85, 85, 85, 85, 85, 85],
    loop: true
  },
  run_stop: {
    sheet: 'run_stop/run_stop_sheet.webp',
    frames: 4, cw: 560, ch: 440, cols: 2, rows: 2,
    ax: 300.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [55, 55, 65, 85],
    loop: false
  },
  turn: {
    sheet: 'turn/turn_sheet.webp',
    frames: 4, cw: 720, ch: 440, cols: 2, rows: 2,
    ax: 360.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [55, 50, 55, 65],
    loop: false,
    directionFlow: 'right_to_left'
  },
  jump_fall: {
    sheet: 'jump_fall/jump_fall_sheet.webp',
    frames: 8, cw: 480, ch: 440, cols: 4, rows: 2,
    ax: 250.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [55, 70, 85, 100, 85, 85, 65, 95],
    loop: false
  },
  double_jump: {
    sheet: 'double_jump/double_jump_sheet.webp',
    frames: 6, cw: 640, ch: 500, cols: 3, rows: 2,
    ax: 320.0, ay: 250.0, anchorType: 'body_center',
    durations: [50, 50, 50, 55, 70, 90],
    loop: false
  },
  dash: {
    sheet: 'dash/dash_sheet.webp',
    frames: 5, cw: 760, ch: 440, cols: 5, rows: 1,
    ax: 560.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [55, 50, 50, 65, 85],
    loop: false
  },
  wall_cling: {
    sheet: 'wall_cling/wall_cling_sheet.webp',
    frames: 4, cw: 560, ch: 460, cols: 2, rows: 2,
    ax: 480.0, ay: 230.0, anchorType: 'right_wall_center',
    durations: [70, 95, 95, 85],
    loop: false
  },
  ledge_mantle: {
    sheet: 'ledge_mantle/ledge_mantle_sheet.webp',
    frames: 6, cw: 720, ch: 560, cols: 3, rows: 2,
    ax: 320.0, ay: 400.0, anchorType: 'ledge_corner',
    durations: [60, 55, 55, 65, 60, 80],
    loop: false
  },
  slash_forward: {
    sheet: 'slash_forward/slash_forward_sheet.webp',
    frames: 4, cw: 880, ch: 440, cols: 2, rows: 2,
    ax: 445.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [55, 50, 75, 90],
    loop: false
  },
  slash_forward_run: {
    sheet: 'slash_forward_run/slash_forward_run_sheet.webp',
    frames: 6, cw: 680, ch: 440, cols: 3, rows: 2,
    ax: 365.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [80, 75, 80, 80, 80, 80],
    loop: false
  },
  slash_up: {
    sheet: 'slash_up/slash_up_sheet.webp',
    frames: 4, cw: 880, ch: 480, cols: 2, rows: 2,
    ax: 445.0, ay: 452.0, anchorType: 'feet_bottom_center',
    durations: [55, 50, 75, 90],
    loop: false
  },
  slash_down: {
    sheet: 'slash_down/slash_down_sheet.webp',
    frames: 6, cw: 760, ch: 500, cols: 3, rows: 2,
    ax: 385.0, ay: 68.0, anchorType: 'head_top_center',
    durations: [55, 50, 65, 70, 80, 90],
    loop: false
  },
  heal_bind: {
    sheet: 'heal_bind/heal_bind_sheet.webp',
    frames: 6, cw: 640, ch: 460, cols: 3, rows: 2,
    ax: 320.0, ay: 420.0, anchorType: 'feet_bottom_center',
    durations: [110, 140, 140, 100, 170, 120],
    loop: false
  },
  hurt: {
    sheet: 'hurt/hurt_sheet.webp',
    frames: 4, cw: 560, ch: 460, cols: 2, rows: 2,
    ax: 280.0, ay: 412.0, anchorType: 'feet_bottom_center',
    durations: [70, 80, 95, 90],
    loop: false
  },
  death: {
    sheet: 'death/death_sheet.webp',
    frames: 8, cw: 640, ch: 560, cols: 4, rows: 2,
    ax: 320.0, ay: 280.0, anchorType: 'body_center',
    durations: [160, 160, 110, 110, 80, 90, 110, 220],
    loop: false
  },
  death_ground: {
    sheet: 'death_ground/death_ground_sheet.webp',
    frames: 6, cw: 560, ch: 480, cols: 3, rows: 2,
    ax: 280.0, ay: 442.0, anchorType: 'feet_bottom_center',
    durations: [150, 140, 140, 150, 160, 320],
    loop: false
  }
};

export const heroV2 = {};
for (const [key, spec] of Object.entries(MANIFEST_SPECS)) {
  const totalMs = spec.durations.reduce((a, b) => a + b, 0);
  const img = new Image();
  const entry = { ...spec, totalMs, img, ready: false };
  img.onload = () => { entry.ready = true; };
  img.src = V2_BASE + spec.sheet + V2_VER;
  heroV2[key] = entry;
}

// Sync with manifest.json at runtime too (so any future tweak to manifest.json is auto-picked-up!)
if (typeof fetch !== 'undefined') {
  fetch(V2_BASE + 'manifest.json' + V2_VER)
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (!data || !data.animations) return;
      for (const [key, anim] of Object.entries(data.animations)) {
        const entry = heroV2[key];
        if (!entry) continue;
        if (Array.isArray(anim.frame_size) && anim.frame_size.length === 2) {
          entry.cw = anim.frame_size[0];
          entry.ch = anim.frame_size[1];
        }
        if (Array.isArray(anim.grid) && anim.grid.length === 2) {
          entry.cols = anim.grid[0];
          entry.rows = anim.grid[1];
        }
        if (anim.anchor) {
          entry.ax = Number(anim.anchor.x);
          entry.ay = Number(anim.anchor.y);
        }
        if (anim.anchor_type) entry.anchorType = anim.anchor_type;
        if (typeof anim.frames === 'number') entry.frames = anim.frames;
        if (Array.isArray(anim.default_durations_ms) && anim.default_durations_ms.length > 0) {
          entry.durations = anim.default_durations_ms;
          entry.totalMs = anim.default_durations_ms.reduce((a, b) => a + b, 0);
        }
      }
    })
    .catch(() => {});
}

// Sample 0-indexed frame from a manifest spec's default_durations_ms curve
export function sampleSpecFrame(spec, elapsedMs) {
  if (!spec || !spec.durations || spec.durations.length === 0) return 0;
  let t = Math.max(0, elapsedMs);
  if (spec.loop && spec.totalMs > 0) {
    t = t % spec.totalMs;
  }
  let acc = 0;
  for (let i = 0; i < spec.durations.length; i++) {
    acc += spec.durations[i];
    if (t < acc) return i;
  }
  return spec.frames - 1;
}

// Resolve exact (specKey, frameIdx, flipX, worldAnchorX, worldAnchorY) for current hero state
export function resolveHeroV2Pose(h, state) {
  let key = 'idle';
  let frame = 0;
  let flipX = h.facing;

  // 1. Death (grounded kneeling dissolve vs. universal body_center 360° ink burst)
  if (h.deathTimer > 0) {
    const elapsedMs = Math.max(0, (h.deathDuration - h.deathTimer) * 1000);
    if (h.deathOnGround && heroV2.death_ground.ready) {
      key = 'death_ground';
      frame = sampleSpecFrame(heroV2.death_ground, elapsedMs);
    } else {
      key = 'death';
      frame = sampleSpecFrame(heroV2.death, elapsedMs);
    }
  }
  // 2. Silksong Bind Heal (~1.37s: F1 gather -> F2-F3 channel loop -> F4 flash -> F5 burst -> F6 recover)
  else if (h.healTimer > 0) {
    key = 'heal_bind';
    const elapsedMs = Math.max(0, (h.healDuration - h.healTimer) * 1000);
    const totalMs = h.healDuration * 1000;
    const remMs = h.healTimer * 1000;
    if (elapsedMs < 110) {
      frame = 0;
    } else if (remMs > 390) {
      // Loop F2-F3 (indices 1, 2) at 140ms each during ink channeling
      frame = 1 + (Math.floor((elapsedMs - 110) / 140) % 2);
    } else if (remMs > 290) {
      frame = 3; // F4: bind_peak_flash (100ms)
    } else if (remMs > 120) {
      frame = 4; // F5: heal_burst_release (170ms)
    } else {
      frame = 5; // F6: calm_recover (120ms)
    }
  }
  // 3. Ledge Mantle (anchored strictly to exact ledge_corner!)
  else if (h.ledgeMantleTimer > 0) {
    key = 'ledge_mantle';
    const elapsedMs = Math.max(0, (h.ledgeMantleDuration - h.ledgeMantleTimer) * 1000);
    frame = sampleSpecFrame(heroV2.ledge_mantle, elapsedMs);
    flipX = h.ledgeDir || h.facing;
  }
  // 4. Hurt recoil
  else if (h.hurtTimer > 0) {
    key = 'hurt';
    const elapsedMs = Math.max(0, (h.hurtDuration - h.hurtTimer) * 1000);
    frame = sampleSpecFrame(heroV2.hurt, elapsedMs);
  }
  // 5. Dash (F1 launch -> F2-F3 streak loop -> F4-F5 brake)
  else if (h.dashTimer > 0) {
    key = 'dash';
    const elapsedMs = Math.max(0, (h.dashDuration - h.dashTimer) * 1000);
    const remMs = h.dashTimer * 1000;
    if (elapsedMs < 48) {
      frame = 0;
    } else if (remMs > 105) {
      frame = 1 + (Math.floor((elapsedMs - 48) / 50) % 2);
    } else if (remMs > 55) {
      frame = 3;
    } else {
      frame = 4;
    }
    flipX = h.dashDir || h.facing;
  }
  // 6. Attacks (slash_up, slash_down [head_top_center], slash_forward_run, slash_forward)
  else if (h.attackTimer > 0 && h.attackDuration > 0) {
    const elapsedMs = Math.max(0, (h.attackDuration - h.attackTimer) * 1000);
    if (h.attackType === 'up') {
      key = 'slash_up';
      frame = sampleSpecFrame(heroV2.slash_up, elapsedMs);
    } else if (h.attackType === 'down' || h.attackType === 'dive') {
      key = 'slash_down';
      frame = sampleSpecFrame(heroV2.slash_down, elapsedMs);
    } else if (h.attackType === 'fwdRun') {
      key = 'slash_forward_run';
      frame = sampleSpecFrame(heroV2.slash_forward_run, elapsedMs);
    } else {
      key = 'slash_forward';
      frame = sampleSpecFrame(heroV2.slash_forward, elapsedMs);
    }
  }
  // 7. Wall Cling / Slide (right_wall_center anchor! F1 catch -> F2-F3 slide loop)
  else if (!h.onGround && h.wallSlideDir !== 0) {
    key = 'wall_cling';
    const clingMs = (h.wallClingElapsed || 0) * 1000;
    if (clingMs < 70) {
      frame = 0;
    } else {
      frame = 1 + (Math.floor((clingMs - 70) / 95) % 2);
    }
    flipX = h.wallSlideDir;
  }
  // 8. Wall-Jump Push-Off (brief 85ms snap of wall_cling F4 right on launch!)
  else if (!h.onGround && h.wallJumpPushTimer > 0) {
    key = 'wall_cling';
    frame = 3; // F4: wall_jump_push_off
    flipX = -(h.facing); // Pushing away from the wall we were just on
  }
  // 9. Double Jump Somersault (body_center anchor!)
  else if (!h.onGround && h.flipTimer > 0) {
    key = 'double_jump';
    const elapsedMs = Math.max(0, (h.flipDuration - h.flipTimer) * 1000);
    frame = sampleSpecFrame(heroV2.double_jump, elapsedMs);
  }
  // 10. Airborne Jump & Fall (velocity-driven 6 airborne poses of jump_fall)
  else if (!h.onGround) {
    key = 'jump_fall';
    if ((h.jumpTakeoffTimer || 0) > 0) {
      frame = 0; // F1: takeoff_squat
    } else if (h.vy < -430) {
      frame = 1; // F2: launch
    } else if (h.vy < -130) {
      frame = 2; // F3: ascent
    } else if (h.vy <= 135) {
      frame = 3; // F4: apex poise
    } else if (h.vy <= 390) {
      frame = 4; // F5: fall_start
    } else {
      frame = 5; // F6: fast_fall
    }
  }
  // 11. Grounded Landing Squash & Recover (jump_fall F7 -> F8)
  else if (h.anim === 'land') {
    key = 'jump_fall';
    frame = (h.landElapsed || 0) < 0.065 ? 6 : 7;
  }
  // 12. Grounded Turn (direction_flow = "right_to_left" -> flipX = -h.targetFacing!)
  else if (h.anim === 'turn' || h.anim === 'skid') {
    key = 'turn';
    frame = Math.max(0, Math.min(3, h.frame));
    flipX = -(h.targetFacing || h.facing);
  }
  // 13. Grounded Run Stop / Skid-to-Idle (run_stop F1..F4)
  else if (h.anim === 'stop' || h.anim === 'bump') {
    key = 'run_stop';
    frame = Math.max(0, Math.min(3, h.frame));
  }
  // 14. Grounded Run (6-frame smooth loop)
  else if (h.anim === 'run') {
    key = 'run';
    frame = Math.max(0, Math.min(5, h.frame % 6));
  }
  // 15. Idle (8-frame breathing & blinking loop with manifest durations!)
  else {
    key = 'idle';
    frame = sampleSpecFrame(heroV2.idle, (h.idleElapsed || state.elapsed) * 1000);
  }

  const spec = heroV2[key] || heroV2.idle;

  // Compute exact world anchor point based on manifest anchor_type!
  let wx = h.x;
  let wy = h.y;
  if (spec.anchorType === 'head_top_center') {
    wx = h.x;
    wy = h.y - HERO_V2_HEIGHT;
  } else if (spec.anchorType === 'body_center') {
    wx = h.x;
    wy = h.y - HERO_V2_HALF_H;
  } else if (spec.anchorType === 'right_wall_center') {
    const wDir = h.wallSlideDir !== 0 ? h.wallSlideDir : -(h.facing);
    wx = h.x + wDir * HERO_V2_WALL_HALF_W;
    wy = h.y - HERO_V2_HALF_H;
  } else if (spec.anchorType === 'ledge_corner') {
    wx = h.ledgeCornerX ?? h.x;
    wy = h.ledgeCornerY ?? h.y;
  }

  return { key, spec, frame, flipX, wx, wy };
}

export function drawHeroV2Afterimages(ctx, state) {
  const s = HERO_V2_SCALE;
  for (const af of state.afterimages) {
    const spec = heroV2[af.animKey || 'dash'] || heroV2.dash;
    if (!spec || !spec.ready) continue;
    const f = Math.max(0, Math.min(spec.frames - 1, af.frame ?? 1));
    const col = f % spec.cols;
    const row = Math.floor(f / spec.cols);
    const dW = spec.cw * s;
    const dH = spec.ch * s;
    const wx = af.wx ?? af.x;
    const wy = af.wy ?? (spec.anchorType === 'body_center' ? af.y - HERO_V2_HALF_H : (spec.anchorType === 'head_top_center' ? af.y - HERO_V2_HEIGHT : af.y));
    ctx.save();
    ctx.globalAlpha = Math.max(0, (af.life / af.maxLife) * 0.34);
    ctx.translate(wx, wy);
    ctx.scale(af.facing || 1, 1);
    ctx.filter = 'brightness(0.18) contrast(1.4)';
    ctx.drawImage(
      spec.img,
      col * spec.cw, row * spec.ch, spec.cw, spec.ch,
      -spec.ax * s, -spec.ay * s, dW, dH
    );
    ctx.restore();
  }
}

export function drawHeroV2(ctx, h, state) {
  const pose = resolveHeroV2Pose(h, state);
  const { spec, frame, flipX, wx, wy } = pose;
  if (!spec || !spec.ready) return false;

  const s = HERO_V2_SCALE;
  const col = frame % spec.cols;
  const row = Math.floor(frame / spec.cols);
  const dW = spec.cw * s;
  const dH = spec.ch * s;

  // Keep squash/stretch strictly clean on feet-anchored poses; neutral (1,1) on exact wall/ledge/center poses
  const useSquash = spec.anchorType === 'feet_bottom_center' && h.deathTimer <= 0 && h.healTimer <= 0;
  const sx = useSquash ? (h.squashX || 1) : 1;
  const sy = useSquash ? (h.squashY || 1) : 1;

  ctx.save();
  if (h.invulnTimer > 0 && h.hurtTimer <= 0 && h.deathTimer <= 0) {
    ctx.globalAlpha = Math.floor(state.elapsed * 18) % 2 === 0 ? 0.50 : 0.96;
  }
  // Brief crisp white hit-flash on hurt frame 0 (matching manifest.json hurt note!)
  if (h.hurtTimer > 0 && h.hurtDuration - h.hurtTimer < 0.085) {
    ctx.filter = 'brightness(2.35)';
  }
  // Subtle crimson spirit glow during heal_bind peak flash (F4) & burst (F5)
  if (pose.key === 'heal_bind' && (frame === 3 || frame === 4)) {
    ctx.filter = 'drop-shadow(0 0 10px rgba(220, 46, 52, 0.72))';
  }

  ctx.translate(wx, wy);
  ctx.scale(flipX * sx, sy);
  ctx.drawImage(
    spec.img,
    col * spec.cw, row * spec.ch, spec.cw, spec.ch,
    -spec.ax * s, -spec.ay * s, dW, dH
  );
  ctx.restore();
  return true;
}
