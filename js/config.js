// =========================================================
// ASSETS, CONSTANTS & SHARED GAME STATE
// =========================================================

export const env = {
  far:    { img: new Image(), ready: false, w: 1520, h: 720 },
  mid:    { img: new Image(), ready: false, w: 1540, h: 720 },
  street:  { img: new Image(), ready: false, w: 4024, h: 720 },
  street2: { img: new Image(), ready: false, w: 3210, h: 720 },
  street3: { img: new Image(), ready: false, w: 1680, h: 720 },
  street4: { img: new Image(), ready: false, w: 1680, h: 720 },
  street5: { img: new Image(), ready: false, w: 1680, h: 720 },
  fg:     { img: new Image(), ready: false, w: 1024, h: 235 },
  fgTop:  { img: new Image(), ready: false, w: 1560, h: 224 },
  crate:  { img: new Image(), ready: false, w: 138,  h: 150 },
  jar:    { img: new Image(), ready: false, w: 81,   h: 150 },
  sign:   { img: new Image(), ready: false, w: 95,   h: 150 },
  barrel: { img: new Image(), ready: false, w: 139,  h: 150 },
  hudVessel:   { img: new Image(), ready: false, w: 184, h: 184 },
  hudFoxFull:  { img: new Image(), ready: false, w: 120, h: 120 },
  hudFoxEmpty: { img: new Image(), ready: false, w: 120, h: 120 },
  fxSlashArc:  { img: new Image(), ready: false, w: 280, h: 169 },
  fxHitStar:   { img: new Image(), ready: false, w: 240, h: 178 },
  fxPogoRing:  { img: new Image(), ready: false, w: 240, h: 97  },
  fxDiveLance: { img: new Image(), ready: false, w: 240, h: 131 },
  fxInkSplash: { img: new Image(), ready: false, w: 160, h: 152 },
  fxShard:     { img: new Image(), ready: false, w: 75,  h: 120 },
  fxDustPuff:  { img: new Image(), ready: false, w: 140, h: 133 },
  fxWood:        { img: new Image(), ready: false, w: 105, h: 110 },
  fxCeramic:     { img: new Image(), ready: false, w: 107, h: 110 },
  relicSeal:     { img: new Image(), ready: false, w: 220, h: 220 },
  titleOrnament: { img: new Image(), ready: false, w: 640, h: 88  },
  npcShrineKeeper: { img: new Image(), ready: false, w: 300, h: 300 },
  npcPilgrim:      { img: new Image(), ready: false, w: 280, h: 280 },
  uiDialogueFrame: { img: new Image(), ready: false, w: 920, h: 360 },
  itemBrushOil:    { img: new Image(), ready: false, w: 160, h: 160 },
  itemFoxMask:     { img: new Image(), ready: false, w: 160, h: 160 },
  itemMagnetCharm: { img: new Image(), ready: false, w: 160, h: 160 },
  itemInkBell:     { img: new Image(), ready: false, w: 160, h: 160 }
};
Object.keys(env).forEach(k => { env[k].img.onload = () => { env[k].ready = true; }; });
env.far.img.src    = "./assets/rooms/z1_v2_far.webp";
env.mid.img.src    = "./assets/rooms/z1_v2_mid.webp";
env.street.img.src  = "./assets/rooms/z1_v2_street.webp";
env.street2.img.src = "./assets/rooms/z1_r2_street.webp";
env.street3.img.src = "./assets/rooms/z1_r3_street.webp";
env.street4.img.src = "./assets/rooms/z1_r4_street.webp";
env.street5.img.src = "./assets/rooms/z1_r5_boss.webp";
env.fg.img.src     = "./assets/rooms/env_fg_grass.webp";
env.fgTop.img.src  = "./assets/rooms/z1_v2_fg_top.webp";
env.crate.img.src  = "./assets/rooms/z1_v2_prop_crate.webp";
env.jar.img.src    = "./assets/rooms/z1_v2_prop_jar.webp";
env.sign.img.src   = "./assets/rooms/z1_v2_prop_sign.webp";
env.barrel.img.src      = "./assets/rooms/z1_v2_prop_barrel.webp";
env.hudVessel.img.src   = "./assets/ui/hud_vessel.webp";
env.hudFoxFull.img.src  = "./assets/ui/hud_fox_full.webp";
env.hudFoxEmpty.img.src = "./assets/ui/hud_fox_empty.webp";
env.fxSlashArc.img.src  = "./assets/vfx/fx_slash_arc.webp";
env.fxHitStar.img.src   = "./assets/vfx/fx_hit_star.webp";
env.fxPogoRing.img.src  = "./assets/vfx/fx_pogo_ring.webp";
env.fxDiveLance.img.src = "./assets/vfx/fx_dive_lance.webp";
env.fxInkSplash.img.src = "./assets/vfx/fx_ink_splash.webp";
env.fxShard.img.src     = "./assets/vfx/fx_shard.webp";
env.fxDustPuff.img.src  = "./assets/vfx/fx_dust_puff.webp";
env.fxWood.img.src        = "./assets/vfx/fx_wood_splinter.webp";
env.fxCeramic.img.src     = "./assets/vfx/fx_ceramic_shard.webp";
env.relicSeal.img.src     = "./assets/rooms/z1_relic_seal.webp";
env.titleOrnament.img.src = "./assets/ui/ui_title_ornament.webp";
env.npcShrineKeeper.img.src = "./assets/sprites/npc_shrine_keeper.webp";
env.npcPilgrim.img.src      = "./assets/sprites/npc_pilgrim.webp";
env.uiDialogueFrame.img.src = "./assets/ui/ui_dialogue_frame.webp";
env.itemBrushOil.img.src    = "./assets/ui/item_brush_oil.webp";
env.itemFoxMask.img.src     = "./assets/ui/item_fox_mask.webp";
env.itemMagnetCharm.img.src = "./assets/ui/item_magnet_charm.webp";
env.itemInkBell.img.src     = "./assets/ui/item_ink_bell.webp";

export const sheets = {
  idle: { img: new Image(), ready: false, cols: 6, frames: 36, cw: 247, ch: 280, anchorX: 0.481, footPad: 8 },
  run:  { img: new Image(), ready: false, cols: 6, frames: 20, cw: 280, ch: 280, anchorX: 0.544, footPad: 14 },
  turn: { img: new Image(), ready: false, cols: 4, frames: 12, cw: 320, ch: 280, anchorX: 0.500, footPad: 8 },
  skid: { img: new Image(), ready: false, cols: 4, frames: 16, cw: 380, ch: 280, anchorX: 0.500, footPad: 8 },
  jump: {
    img: new Image(), ready: false, cols: 8, frames: 32, cw: 320, ch: 280, anchorX: 0.500, footPad: 8,
    frameScale: [1.006, 1.014, 1.031, 1.048, 1.066, 1.085, 1.103, 1.119, 1.137, 1.149, 1.157, 1.157, 1.156, 1.155, 1.154, 1.153, 1.152, 1.151, 1.15, 1.149, 1.148, 1.143, 1.135, 1.107, 1.079, 1.053, 1.048, 1.048, 1.04, 1.021, 1.0, 1.0]
  },
  atkFwd1: { img: new Image(), ready: false, cols: 4, frames: 16, cw: 460, ch: 310, anchorX: 0.500, footPad: 12 },
  atkFwd2: { img: new Image(), ready: false, cols: 4, frames: 16, cw: 460, ch: 310, anchorX: 0.500, footPad: 12 },
  atkUp:   { img: new Image(), ready: false, cols: 4, frames: 16, cw: 460, ch: 340, anchorX: 0.500, footPad: 15 },
  atkDive: { img: new Image(), ready: false, cols: 4, frames: 12, cw: 460, ch: 320, anchorX: 0.500, footPad: 15 },
  dash:       { img: new Image(), ready: false, cols: 4, frames: 12, cw: 520, ch: 300, anchorX: 0.680, footPad: 14 },
  dashGround: { img: new Image(), ready: false, cols: 4, frames: 16, cw: 520, ch: 330, anchorX: 0.680, footPad: 14 },
  heal:       { img: new Image(), ready: false, cols: 4, frames: 16, cw: 300, ch: 260, anchorX: 0.500, footPad: 24 },
  hurt:       { img: new Image(), ready: false, cols: 4, frames: 12, cw: 280, ch: 260, anchorX: 0.500, footPad: 26 },
  wallSlide:  { img: new Image(), ready: false, cols: 4, frames: 8,  cw: 290, ch: 260, anchorX: 0.620, footPad: 6 },
  death:      { img: new Image(), ready: false, cols: 4, frames: 16, cw: 340, ch: 260, anchorX: 0.500, footPad: 32 },
  flip:       { img: new Image(), ready: false, cols: 4, frames: 8,  cw: 300, ch: 300, anchorX: 0.500, footPad: 15 },
  inkHusk:       { img: new Image(), ready: false, cols: 2, frames: 4, cw: 320, ch: 320, anchorX: 0.500, footPad: 10 },
  lanternWisp:   { img: new Image(), ready: false, cols: 2, frames: 4, cw: 300, ch: 300, anchorX: 0.500, footPad: 0  },
  inkCrawler:    { img: new Image(), ready: false, cols: 2, frames: 4, cw: 320, ch: 260, anchorX: 0.500, footPad: 10 },
  drownedWarden: { img: new Image(), ready: false, cols: 2, frames: 4, cw: 420, ch: 420, anchorX: 0.500, footPad: 10 }
};

sheets.idle.img.onload = () => { sheets.idle.ready = true; };
sheets.idle.img.src = "./assets/sprites/fox_idle_v2_grid.webp";

sheets.run.img.onload = () => { sheets.run.ready = true; };
sheets.run.img.src = "./assets/sprites/fox_run_v2_grid.webp";

sheets.turn.img.onload = () => { sheets.turn.ready = true; };
sheets.turn.img.src = "./assets/sprites/fox_turn_v2_grid.webp";

sheets.skid.img.onload = () => { sheets.skid.ready = true; };
sheets.skid.img.src = "./assets/sprites/fox_skid_v2_grid.webp";

sheets.jump.img.onload = () => { sheets.jump.ready = true; };
sheets.jump.img.src = "./assets/sprites/fox_jump_32f_grid.webp";

sheets.atkFwd1.img.onload = () => { sheets.atkFwd1.ready = true; };
sheets.atkFwd1.img.src = "./assets/sprites/fox_atk_fwd1_v3.webp";

sheets.atkFwd2.img.onload = () => { sheets.atkFwd2.ready = true; };
sheets.atkFwd2.img.src = "./assets/sprites/fox_atk_fwd2_v3.webp";

sheets.atkUp.img.onload = () => { sheets.atkUp.ready = true; };
sheets.atkUp.img.src = "./assets/sprites/fox_atk_up_v2.webp";

sheets.atkDive.img.onload = () => { sheets.atkDive.ready = true; };
sheets.atkDive.img.src = "./assets/sprites/fox_atk_dive_v2.webp";

sheets.dash.img.onload = () => { sheets.dash.ready = true; };
sheets.dash.img.src = "./assets/sprites/fox_dash_v1.webp";
sheets.dashGround.img.onload = () => { sheets.dashGround.ready = true; };
sheets.dashGround.img.src = "./assets/sprites/fox_dash_ground_v2.webp";
sheets.heal.img.onload = () => { sheets.heal.ready = true; };
sheets.heal.img.src = "./assets/sprites/fox_heal_grid.webp";
sheets.hurt.img.onload = () => { sheets.hurt.ready = true; };
sheets.hurt.img.src = "./assets/sprites/fox_hurt_grid.webp";
sheets.wallSlide.img.onload = () => { sheets.wallSlide.ready = true; };
sheets.wallSlide.img.src = "./assets/sprites/fox_wallSlide_grid.webp";
sheets.death.img.onload = () => { sheets.death.ready = true; };
sheets.death.img.src = "./assets/sprites/fox_death_grid.webp";
sheets.flip.img.onload = () => { sheets.flip.ready = true; };
sheets.flip.img.src = "./assets/sprites/fox_flip_8f_grid.webp";
sheets.inkHusk.img.onload = () => { sheets.inkHusk.ready = true; };
sheets.inkHusk.img.src = "./assets/sprites/enemy_ink_husk_grid.webp";
sheets.lanternWisp.img.onload = () => { sheets.lanternWisp.ready = true; };
sheets.lanternWisp.img.src = "./assets/sprites/enemy_lantern_wisp_grid.webp";
sheets.inkCrawler.img.onload = () => { sheets.inkCrawler.ready = true; };
sheets.inkCrawler.img.src = "./assets/sprites/enemy_ink_crawler_grid.webp";
sheets.drownedWarden.img.onload = () => { sheets.drownedWarden.ready = true; };
sheets.drownedWarden.img.src = "./assets/sprites/boss_drowned_warden_grid.webp";

export const VIEW_W = 1280;
export const WORLD_H = 720;
export const ARENA_LEFT = 76;
export const GROUND_Y = 546;
export const HERO_BASE_H = 136;
export const WATER_Y = 9999; // No lake in Zone 1

// Unified 120Hz Fixed-Timestep Physics Constants (identical feel on 60Hz & 120Hz ProMotion!)
export const FIXED_DT = 1 / 120;
export const MAX_RUN = 400;
export const GROUND_ACCEL = 4200;
export const GROUND_DECEL = 4600;
export const AIR_ACCEL = 3000;
export const AIR_DECEL = 2400;
export const GRAV_RISE = 1720;
export const GRAV_APEX = 1140;
export const GRAV_FALL = 2350;
export const JUMP_VEL = -730;
export function moveToward(cur, target, maxDelta) {
  if (Math.abs(target - cur) <= maxDelta) return target;
  return cur + Math.sign(target - cur) * maxDelta;
}

export const INITIAL_PLATFORMS = [
  // Segment 1: Archway Gate (pixel-aligned to crossbeam & eave)
  { x: 322,  y: 338, w: 236, mat: 'wood'  },
  { x: 272,  y: 282, w: 340, mat: 'tile'  },
  // Segment 2: Climbable Abandoned Cottage (pixel-exact stone steps -> eave -> ridge)
  { x: 1982, y: 528, w: 58,  mat: 'stone' },
  { x: 2032, y: 502, w: 62,  mat: 'stone' },
  { x: 2048, y: 346, w: 448, mat: 'tile'  },
  { x: 2115, y: 238, w: 310, mat: 'tile'  },
  // Segment 3: Climbable 2-Story Village House (pixel-exact steps -> stacked crates -> eave -> balcony floor -> roof)
  { x: 2896, y: 524, w: 56,  mat: 'stone' },
  { x: 2950, y: 486, w: 58,  mat: 'wood'  },
  { x: 2966, y: 462, w: 42,  mat: 'wood'  },
  { x: 2960, y: 394, w: 440, mat: 'tile'  },
  { x: 3018, y: 348, w: 322, mat: 'wood'  },
  { x: 3006, y: 234, w: 354, mat: 'tile'  }
];

export const INITIAL_INK_PUDDLES = [
  { x0: 290,  x1: 645  },
  { x0: 965,  x1: 1125 },
  { x0: 1685, x1: 1855 },
  { x0: 2290, x1: 2450 },
  { x0: 2960, x1: 3060 },
  { x0: 3220, x1: 3365 }
];

export const state = {
  worldW: 4024,
  arenaRight: 4024 - 76,
  groundSegments: [{ x0: 0, x1: 4024, y: GROUND_Y }],
  platforms: INITIAL_PLATFORMS,
  inkPuddles: INITIAL_INK_PUDDLES,
  vw: 1280,
  vh: 720,
  rafId: null,
  lastTime: 0,
  elapsed: 0,
  roomId: 0,
  titleName: 'ชานเมืองร้าง',
  titleSub: 'ABANDONED OUTSKIRTS',
  transition: null, // { phase: 'out'|'in', timer, dur, targetRoom, enterSide }
  camX: 640,
  titleCardShown: true,
  titleCardTimer: 3.4,
  hitstopTimer: 0,
  respawnFlash: 0,
  impactFlash: 0,
  impactFlashKill: false,
  shakeTime: 0,
  shakeMag: 0,
  keys: {},
  stick: { active: false, pointerId: null, dx: 0, dy: 0 },
  debris: [],
  props: [
    { id: 1,  type: 'crate',  x: 242,  y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 2,  type: 'jar',    x: 682,  y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 3,  type: 'sign',   x: 1188, y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 4,  type: 'barrel', x: 1472, y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 5,  type: 'jar',    x: 1852, y: GROUND_Y, w: 36, h: 58, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 6,  type: 'jar',    x: 2060, y: 502,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 7,  type: 'crate',  x: 2642, y: GROUND_Y, w: 62, h: 66, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false },
    { id: 8,  type: 'jar',    x: 2708, y: GROUND_Y, w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 9,  type: 'jar',    x: 3180, y: 348,      w: 34, h: 54, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 10, type: 'sign',   x: 3655, y: GROUND_Y, w: 54, h: 86, hp: 1, maxHp: 1, climbable: false, hitTimer: 0, shake: 0, broken: false },
    { id: 11, type: 'barrel', x: 3812, y: GROUND_Y, w: 64, h: 68, hp: 2, maxHp: 2, climbable: true,  hitTimer: 0, shake: 0, broken: false }
  ],
  grass: [
    142, 168, 288, 566, 594, 725, 818, 845, 960, 1085, 1112,
    1292, 1326, 1528, 1612, 1640, 1785, 1922, 1948,
    2492, 2524, 2588, 2762, 2794, 2848, 3418, 3448, 3580, 3612, 3748, 3892, 3922
  ].map((gx, i) => ({
    x: gx,
    y: GROUND_Y + 1,
    h: 15 + ((i * 19) % 21),
    blades: 3 + (i % 4),
    angle: 0,
    angVel: 0,
    phase: i * 1.37,
    cut: false
  })),
  inkOrbs: [],
  leafBits: [],
  footprints: [],
  ripples: [],
  inkEmitters: [
    { x: 2322, y: 344, groundY: GROUND_Y, timer: 0.9,  period: 2.3, swell: 0 },
    { x: 3205, y: 246, groundY: 392,      timer: 1.4,  period: 2.8, swell: 0 },
    { x: 3008, y: 396, groundY: GROUND_Y, timer: 0.4,  period: 2.6, swell: 0 },
    { x: 3285, y: 396, groundY: GROUND_Y, timer: 1.9,  period: 3.1, swell: 0 },
    { x: 3538, y: 332, groundY: GROUND_Y, timer: 0.7,  period: 2.2, swell: 0 },
    { x: 3632, y: 358, groundY: GROUND_Y, timer: 1.6,  period: 2.9, swell: 0 }
  ],
  inkDrips: [],
  talismans: [
    { x: 408,  y: 352, len: 34, w: 12, angle: 0, angVel: 0, phase: 0.4 },
    { x: 1678, y: 346, len: 42, w: 14, angle: 0, angVel: 0, phase: 1.9, isLantern: true },
    { x: 3148, y: 316, len: 32, w: 11, angle: 0, angVel: 0, phase: 3.1 }
  ],
  hero: {
    x: 438,
    y: GROUND_Y,
    safeX: 438,
    dropThroughTimer: 0,
    inkSteps: 0,
    hp: 5,
    maxHp: 5,
    ink: 36,
    inkDisplay: 36,
    inkPulse: 0,
    shards: 0,
    shardPulse: 0,
    attackHitIds: new Set(),
    safeY: GROUND_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    coyoteTimer: 0,
    jumpBuffer: 0,
    jumpHeld: false,
    facing: 1,
    targetFacing: 1,
    anim: 'idle', // 'idle' | 'run' | 'turn' | 'skid' | 'stop' | 'bump' | 'jump' | 'land'
    frame: 0,
    frameTimer: 0,
    recentRunDir: 0,
    recentRunTimer: 0,
    jumpPhase: 'rise',
    fallDir: 1,
    // Combat & Sumi-e Attack State
    attackTimer: 0,
    attackDuration: 0,
    attackCooldown: 0,
    attackBuffer: 0,
    attackType: null, // 'fwd1' | 'fwd2' | 'up' | 'dive'
    comboStep: 0,
    comboResetTimer: 0,
    diveActive: false,
    diveTrailTimer: 0,
    diveSlamTimer: 0,
    // Ground + Air Dash State
    dashTimer: 0,
    dashDuration: 0.25,
    dashCooldown: 0,
    dashBuffer: 0,
    dashDir: 1,
    dashIsGround: false,
    airDashUsed: false,
    healTimer: 0,
    healDuration: 1.28,
    healPending: false,
    hurtTimer: 0,
    hurtDuration: 0.36,
    invulnTimer: 0,
    deathTimer: 0,
    deathDuration: 1.05,
    wallSlideDir: 0,
    wallJumpLockTimer: 0,
    flipTimer: 0,
    flipDuration: 0.38,
    flipUsedThisFall: false,
    airPeakY: GROUND_Y,
    squashX: 1,
    squashY: 1
  },
  camLookAhead: 24,
  camRunTimer: 0,
  camRunDir: 0,
  enemies: [],
  enemyProjectiles: [],
  boss: null,
  bossDefeated: false,
  bossGateUnlocked: false,
  zoneTitleShown: false,
  microProps: [],
  visitedRooms: [0],
  mapOpen: false,
  dialogue: null,
  shopOpen: false,
  nearInteract: null,
  upgrades: {
    brushOil: false,
    foxMask: false,
    magnetCharm: false,
    inkBell: false
  },
  hasCrimsonSeal: false,
  gateUnlocked: false,
  bannerTitle: '',
  bannerSub: '',
  bannerTimer: 0,
  bannerMax: 3.6,
  slashes: [],
  inkDrops: [],
  afterimages: [],
  dust: [],
  vfx: [],
  shards: [],
  embers: []
};
