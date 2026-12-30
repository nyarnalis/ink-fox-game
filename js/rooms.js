// =========================================================
// ZONE 0: "หุบเขาป่าไผ่หมอกหมึก" (MISTY BAMBOO RAVINE)
// Clean-Slate Hand-Painted 5-Layer Panoramic Room Architecture
// =========================================================
import {
  state, VIEW_W, WORLD_H, GROUND_Y
} from './config.js';
import { createEnemy } from './enemies.js';

// ---- 2D COLLISION & SURFACE HELPERS ----
export function getGroundYAt(x, segsOrRefY = null) {
  const segs = Array.isArray(segsOrRefY) ? segsOrRefY : state.groundSegments;
  const refY = typeof segsOrRefY === 'number' ? segsOrRefY : null;
  if (segs && segs.length > 0) {
    let best = null;
    let bestDist = Infinity;
    for (const seg of segs) {
      if (x >= seg.x0 && x <= seg.x1) {
        if (refY === null) return seg.y;
        const d = Math.abs(seg.y - refY);
        if (d < bestDist) { bestDist = d; best = seg; }
      }
    }
    if (best) return best.y;
    best = segs[0];
    bestDist = Infinity;
    for (const seg of segs) {
      const cx = x < seg.x0 ? seg.x0 : (x > seg.x1 ? seg.x1 : x);
      const d = Math.abs(x - cx) + (refY !== null ? Math.abs(seg.y - refY) * 0.25 : 0);
      if (d < bestDist) { bestDist = d; best = seg; }
    }
    return best.y;
  }
  return GROUND_Y;
}

export function isOnSolidGround(x, y) {
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 12) return true;
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 12 && x <= sb.x1 + 12 && Math.abs(y - sb.y0) <= 12) return true;
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 12 && x <= br.x1 + 12 && Math.abs(y - br.y) <= 12) return true;
      }
    }
  }
  return false;
}

export function isInWaterPool(x, y) {
  if (!state.waterPools || state.waterPools.length === 0) return null;
  for (const wp of state.waterPools) {
    if (x >= wp.x0 && x <= wp.x1 && y >= wp.surfaceY - 4 && y <= wp.y + 32) return wp;
  }
  return null;
}

export function isInInkPuddle(x, y) {
  if (Math.abs(y - getGroundYAt(x, y)) > 14) return false;
  for (const ip of state.inkPuddles) {
    if (x >= ip.x0 && x <= ip.x1) return true;
  }
  return false;
}

export function getSurfaceMaterial(x, y) {
  if (isInWaterPool(x, y)) return 'water';
  if (isInInkPuddle(x, y)) return 'ink';
  if (state.props) {
    for (const pr of state.props) {
      if (!pr.broken && pr.climbable && Math.abs(y - (pr.y - pr.h + 4)) <= 12 && Math.abs(x - pr.x) <= pr.w * 0.55) {
        return 'wood';
      }
    }
  }
  for (const p of state.platforms) {
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && Math.abs(y - p.y) <= 12) return p.mat || 'stone';
  }
  return 'stone';
}

export function findSurfaceBelow(x, prevY, currY) {
  let best = null;
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && prevY <= seg.y + 12 && currY >= seg.y) {
      if (best === null || seg.y < best) best = seg.y;
    }
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && prevY <= sb.y0 + 12 && currY >= sb.y0) {
        if (best === null || sb.y0 < best) best = sb.y0;
      }
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && prevY <= br.y + 12 && currY >= br.y) {
          if (best === null || br.y < best) best = br.y;
        }
      }
    }
  }
  if (!state.hero || state.hero.dropThroughTimer <= 0) {
    for (const p of state.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && prevY <= p.y + 12 && currY >= p.y) {
        if (best === null || p.y < best) best = p.y;
      }
    }
    if (state.props) {
      for (const pr of state.props) {
        if (pr.broken || !pr.climbable) continue;
        const topY = pr.y - pr.h + 4;
        if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && prevY <= topY + 12 && currY >= topY) {
          if (best === null || topY < best) best = topY;
        }
      }
    }
  }
  return best;
}

export function hasSupportAt(x, y) {
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && Math.abs(y - seg.y) <= 12) return true;
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && Math.abs(y - sb.y0) <= 12) return true;
    }
  }
  if (state.breakables) {
    for (const br of state.breakables) {
      if (br.kind === 'crackedFloor' && !br.broken) {
        if (x >= br.x0 - 10 && x <= br.x1 + 10 && Math.abs(y - br.y) <= 12) return true;
      }
    }
  }
  if (!state.hero || state.hero.dropThroughTimer <= 0) {
    for (const p of state.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && Math.abs(y - p.y) <= 12) return true;
    }
    if (state.props) {
      for (const pr of state.props) {
        if (pr.broken || !pr.climbable) continue;
        const topY = pr.y - pr.h + 4;
        if (x >= pr.x - pr.w * 0.5 && x <= pr.x + pr.w * 0.5 && Math.abs(y - topY) <= 12) return true;
      }
    }
  }
  return false;
}

export function findShadowY(x, y) {
  let best = null;
  for (const seg of state.groundSegments) {
    if (x >= seg.x0 - 12 && x <= seg.x1 + 12 && seg.y >= y - 4) {
      if (best === null || seg.y < best) best = seg.y;
    }
  }
  if (state.solidBlocks) {
    for (const sb of state.solidBlocks) {
      if (x >= sb.x0 - 10 && x <= sb.x1 + 10 && sb.y0 >= y - 4) {
        if (best === null || sb.y0 < best) best = sb.y0;
      }
    }
  }
  for (const p of state.platforms) {
    if (x >= p.x - 10 && x <= p.x + p.w + 10 && p.y >= y - 4) {
      if (best === null || p.y < best) best = p.y;
    }
  }
  return best;
}

function makeGrass(xs, segs, seed = 0) {
  return xs.map((gx, i) => ({
    x: gx,
    y: getGroundYAt(gx, segs) + 2,
    h: 14 + (((i + seed) * 17) % 14),
    blades: 3 + ((i + seed) % 3),
    angle: 0,
    angVel: 0,
    phase: (i + seed) * 1.37,
    cut: false
  }));
}

// =========================================================
// ROOM 1: ปากทางหุบเขาป่าไผ่ (MISTY BAMBOO RAVINE — GROTTO ENTRANCE)
// Hand-Painted 5-Layer Panoramic Scene (3120 x 720)
// Left: 3-Stage Cracked Rock Wall hiding Kitsune Fox Secret Alcove
// Right: 2-Stage Slashable Bamboo Thicket guarding Tunnel -> R2
// =========================================================
const R1_SEGS = [
  { x0: 0, x1: 3120, y: 544 }
];

// =========================================================
// ROOM 2: สะพานโทริอิ & เหวไผ่แหลม (TORII BRIDGE & SPIKE CHASM)
// Hand-Painted 5-Layer Panoramic Scene (2480 x 720)
// Narrow Mossy Cave Tunnel -> Vaulted Torii Stone Bridge -> Water & Bamboo Spike Chasm
// =========================================================
const R2_SEGS = [
  { x0: 0,    x1: 1465, y: 468 },
  { x0: 1465, x1: 2060, y: 602 },
  { x0: 2060, x1: 2480, y: 468 }
];

export const ROOMS = [
  {
    id: 0,
    name: 'หุบเขาป่าไผ่หมอกหมึก',
    sub: 'MISTY BAMBOO RAVINE',
    roomLabel: 'ปากทางหุบเขา',
    worldW: 3120,
    worldH: 720,
    useSilksongEnv: true,
    farKey:     'r1_far',
    midKey:     'r1_mid',
    terrainKey: 'r1_terrain',
    fgKey:      'r1_fg',
    spawnX: 1160,
    spawnY: 544,
    mapRect: { x: 0.8, y: 3.6, w: 2.6, h: 1.1, label: 'R1 ปากทาง' },

    // Pixel-exact invisible collisions aligned directly to assets/scenes/r1_terrain.webp!
    groundSegments: R1_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 600,  y0: -120, y1: 280 },
      { x0: 600,  x1: 1120, y0: -120, y1: 140 },
      { x0: 2480, x1: 2790, y0: -120, y1: 140 },
      { x0: 2790, x1: 3200, y0: -120, y1: 310 }
    ],
    solidBlocks: [
      // Outer left wall behind secret Kitsune Fox statue
      { x0: -80,  x1: 92,   y0: -120, y1: 760 }
    ],
    platforms: [
      // Exact pixel coordinates measured from r1_terrain.webp floating mossy ledges (+560 offset)
      { x: 1256, y: 310, w: 338, mat: 'stone' },
      { x: 1979, y: 377, w: 236, mat: 'stone' },
      { x: 2461, y: 262, w: 242, mat: 'stone' }
    ],

    // Live flickering warm lantern flames + mystical jade shrine glow inside Kitsune alcove
    lights: [
      { x: 300,  y: 418, coreR: 14, haloR: 130, jade: true },
      { x: 1094, y: 440, coreR: 16, haloR: 118 },
      { x: 2519, y: 479, coreR: 22, haloR: 152 }
    ],
    godRays: [
      { x: 1240, w: 170, tilt: 76, a: 0.22, rgb: '190, 236, 222' },
      { x: 1800, w: 190, tilt: 82, a: 0.20, rgb: '176, 228, 214' },
      { x: 2400, w: 180, tilt: 70, a: 0.24, rgb: '216, 240, 220' }
    ],

    // Interactive living world elements
    inkPuddles: [{ x0: 1640, x1: 1770 }],
    props: [],
    grass: makeGrass([210, 420, 880, 1020, 1230, 1380, 1530, 1840, 2040, 2250, 2400, 2620, 2810], R1_SEGS, 3),
    inkEmitters: [],
    talismans: [],
    microProps: [],
    npcs: [],
    portals: [
      // Right cave tunnel exit into R2 (unblocked once r1_exit_bamboo is slashed!)
      { dir: 'right', x0: 3045, x1: 3140, y0: 290, y1: 580, targetRoom: 1, targetX: 168, targetY: 468, enterFacing: 1 }
    ],
    breakables: [
      // Left: 3-stage cracked mossy rock wall tucked BEHIND left cave archway (fills arch floor-to-ceiling!)
      { id: 'r1_secret_rock', kind: 'stoneWall', behindTerrain: true, x: 618, y: 572, w: 128, drawW: 198, h: 294, hp: 3, maxHp: 3 },
      // Right: 2-stage dark moody slashable bamboo thicket tucked BEHIND right cave archway!
      { id: 'r1_exit_bamboo', kind: 'vineBarrier', style: 'bamboo', behindTerrain: true, x: 2960, y: 572, w: 132, drawW: 238, h: 288, hp: 2, maxHp: 2 }
    ],
    gates: [],
    levers: [],
    pogoNodes: [],
    waterPools: [],
    secretZones: [
      { x0: 0, x1: 598, y0: 140, y1: 600, linkedBreakableId: 'r1_secret_rock' }
    ],
    pickups: [
      { id: 'r1_kitsune_charm', kind: 'magnetCharm', x: 302, y: 544, name: 'เครื่องรางจิ้งจอกหยก', sub: 'ดูดเศษหยกหมึกเข้าหาตัวโดยอัตโนมัติ' }
    ],
    hazardPits: [],
    worldTargets: [
      { id: 'r1_wt_cage',    x: 1000, y: 544, w: 72, h: 160, mat: 'metal' },
      { id: 'r1_wt_lantern', x: 1094, y: 544, w: 34, h: 130, mat: 'lantern' },
      { id: 'r1_wt_torii',   x: 2390, y: 544, w: 96, h: 210, mat: 'stone' }
    ],
    enemies: [
      createEnemy('r1_e1', 1800, 544, 1520, 2060, -1, 'inkHusk'),
      createEnemy('r1_e2', 2320, 544, 2080, 2600, -1, 'inkCrawler'),
      createEnemy('r1_e3', 1770, 285, 1480, 2080, -1, 'lanternWisp')
    ]
  },
  {
    id: 1,
    name: 'สะพานโทริอิ & เหวไผ่แหลม',
    sub: 'TORII BRIDGE & SPIKE CHASM',
    roomLabel: 'สะพานโทริอิ',
    worldW: 2480,
    worldH: 720,
    useSilksongEnv: true,
    farKey:     'r2_far',
    midKey:     'r2_mid',
    terrainKey: 'r2_terrain',
    fgKey:      'r1_fg',
    fgDrawH:    96,
    spawnX: 168,
    spawnY: 468,
    mapRect: { x: 3.7, y: 3.6, w: 2.6, h: 1.1, label: 'R2 สะพานโทริอิ' },

    groundSegments: R2_SEGS,
    ceilingBlocks: [
      { x0: -60,  x1: 560,  y0: -120, y1: 280 },
      { x0: 560,  x1: 920,  y0: -120, y1: 145 },
      { x0: 1850, x1: 2120, y0: -120, y1: 145 },
      { x0: 2120, x1: 2560, y0: -120, y1: 280 }
    ],
    solidBlocks: [
      // East exit tunnel boundary (opens into R3 Shrine Hub in next batch!)
      { x0: 2400, x1: 2560, y0: -120, y1: 760 }
    ],
    platforms: [
      // Exact pixel coordinates measured from native r2_terrain.webp floating mossy islands!
      { x: 1538, y: 382, w: 226, mat: 'stone' },
      { x: 1824, y: 272, w: 220, mat: 'stone' }
    ],

    // Live warm flames matched pixel-exact to BOTH recessed cave wall lanterns!
    lights: [
      { x: 318,  y: 376, coreR: 18, haloR: 148 },
      { x: 2303, y: 391, coreR: 18, haloR: 148 }
    ],
    godRays: [
      { x: 960,  w: 210, tilt: 68, a: 0.22, rgb: '172, 232, 222' },
      { x: 1640, w: 220, tilt: 74, a: 0.20, rgb: '188, 240, 226' }
    ],

    inkPuddles: [],
    props: [],
    grass: makeGrass([220, 410, 560, 1210, 2150, 2260], R2_SEGS, 9),
    inkEmitters: [],
    talismans: [],
    microProps: [],
    npcs: [],
    portals: [
      // Return west through narrow tunnel back to R1 right archway
      { dir: 'left', x0: -20, x1: 68, y0: 260, y1: 500, targetRoom: 0, targetX: 2940, targetY: 544, enterFacing: -1 }
    ],
    breakables: [
      // Dark moody bamboo barricade tucked at the far east exit mouth toward R3
      { id: 'r2_east_bamboo', kind: 'vineBarrier', style: 'bamboo', behindTerrain: false, x: 2430, y: 478, w: 110, drawW: 196, h: 236, hp: 2, maxHp: 2 }
    ],
    gates: [],
    levers: [],
    // Pogo-able sharpened bamboo spike tips across the sunken mossy water chasm!
    pogoNodes: [
      { id: 'r2_spk_1', x: 1545, y: 534, kind: 'bambooSpike' },
      { id: 'r2_spk_2', x: 1650, y: 534, kind: 'bambooSpike' },
      { id: 'r2_spk_3', x: 1755, y: 534, kind: 'bambooSpike' },
      { id: 'r2_spk_4', x: 1860, y: 534, kind: 'bambooSpike' },
      { id: 'r2_spk_5', x: 1965, y: 534, kind: 'bambooSpike' }
    ],
    waterPools: [
      // Shimmering emerald-ink water tucked cleanly BEHIND double-arched Torii stone bridge piers
      { x0: 710,  x1: 1160, surfaceY: 610, y: 695, behindTerrain: true, decorative: true },
      // Interactive shallow emerald-ink water tucked cleanly BEHIND sloping mossy chasm cliffs!
      { x0: 1410, x1: 2110, surfaceY: 562, y: 650, behindTerrain: true }
    ],
    secretZones: [],
    pickups: [
      { id: 'r2_brush_oil', kind: 'brushOil', x: 1934, y: 272, name: 'น้ำมันพู่กันหมึกโบราณ', sub: 'คมพู่กันแข็งแกร่งขึ้น (+1 ดาเมจ)' }
    ],
    hazardPits: [
      { x0: 1475, x1: 2045, y: 552, style: 'bambooSpikes', behindTerrain: true, drawBaseY: 620, drawH: 116 }
    ],
    worldTargets: [
      { id: 'r2_wt_torii', x: 705, y: 468, w: 88, h: 175, mat: 'stone' }
    ],
    enemies: [
      createEnemy('r2_e1', 1020, 468, 790,  1260, -1, 'inkHusk'),
      createEnemy('r2_e2', 1730, 338, 1490, 2000, -1, 'lanternWisp'),
      createEnemy('r2_e3', 2210, 468, 2090, 2340, -1, 'inkCrawler')
    ]
  }
];

export function currentRoom() {
  return ROOMS[state.roomId] || ROOMS[0];
}

function hydrateRoom(rm) {
  state.roomId = rm.id;
  state.worldW = rm.worldW;
  state.worldH = rm.worldH || WORLD_H;
  state.arenaRight = state.worldW - 76;
  state.groundSegments = rm.groundSegments ? rm.groundSegments.map(s => ({ ...s })) : [{ x0: 0, x1: rm.worldW, y: GROUND_Y }];
  state.ceilingBlocks = rm.ceilingBlocks ? rm.ceilingBlocks.map(c => ({ ...c })) : [];
  state.solidBlocks = rm.solidBlocks ? rm.solidBlocks.map(b => ({ ...b })) : [];
  state.portals = rm.portals ? rm.portals.map(p => ({ ...p })) : [];
  state.platforms = rm.platforms ? rm.platforms.map(p => ({ ...p })) : [];
  state.inkPuddles = rm.inkPuddles ? rm.inkPuddles.map(ip => ({ ...ip })) : [];
  state.props = rm.props ? rm.props.map(pr => ({ ...pr })) : [];
  state.grass = rm.grass ? rm.grass.map(g => ({ ...g })) : [];
  state.inkEmitters = rm.inkEmitters ? rm.inkEmitters.map(e => ({ ...e })) : [];
  state.talismans = rm.talismans ? rm.talismans.map(t => ({ ...t })) : [];
  state.microProps = rm.microProps ? rm.microProps.map(m => ({ ...m })) : [];
  state.breakables = (rm.breakables || []).map(br => ({
    ...br,
    broken: !!state.brokenIds[br.id],
    hitTimer: 0,
    shake: 0
  }));
  state.gates = (rm.gates || []).map(gt => {
    const isOpen = !!state.unlockedGates[gt.id];
    return { ...gt, open: isOpen, openFrac: isOpen ? 1 : 0 };
  });
  state.levers = (rm.levers || []).map(lv => ({
    ...lv,
    activated: !!state.unlockedGates[lv.unlocks],
    hitTimer: 0,
    swing: 0
  }));
  state.pogoNodes = (rm.pogoNodes || []).map(pn => ({ ...pn, pulse: 0 }));
  state.waterPools = (rm.waterPools || []).map(wp => ({ ...wp }));
  state.secretZones = (rm.secretZones || []).map(sz => ({ ...sz, alpha: 0.96 }));
  state.pickups = (rm.pickups || []).map(pk => ({
    ...pk,
    collected: !!state.collectedIds[pk.id]
  }));
  state.hazardPits = (rm.hazardPits || []).map(hp => ({ ...hp }));
  state.enemies = rm.enemies || [];
  state.enemyProjectiles = [];
  state.boss = (rm.boss && !state.bossDefeated) ? rm.boss : null;
  state.titleName = rm.name;
  state.titleSub = rm.sub;
  if (!state.visitedRooms.includes(rm.id)) state.visitedRooms.push(rm.id);
}

function snapCamera(hx, hy, lookX = 0) {
  const isPortrait = state.vh > state.vw;
  const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
  const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
  const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
  const halfViewH = Math.min(state.worldH / 2, (state.vh / camScale) / 2);
  state.camX = Math.max(halfViewW, Math.min(state.worldW - halfViewW, hx + lookX));
  const rawCamY = state.worldH <= WORLD_H + 16 && !isPortrait ? state.worldH / 2 : (hy - 78);
  state.camY = Math.max(halfViewH, Math.min(state.worldH - halfViewH, rawCamY));
}

export function initWorldZero(startRoomId = 0, customX = null, customY = null) {
  const rm = ROOMS[startRoomId] || ROOMS[0];
  hydrateRoom(rm);
  const sx = customX !== null ? customX : (rm.spawnX ?? 600);
  const sy = customY !== null ? customY : (rm.spawnY ?? getGroundYAt(sx, rm.spawnY));
  state.hero.x = sx;
  state.hero.y = sy;
  state.hero.safeX = sx;
  state.hero.safeY = sy;
  state.hero.vx = 0;
  state.hero.vy = 0;
  state.hero.onGround = true;
  state.hero.anim = 'idle';
  state.hero.frame = 0;
  state.portalCooldown = 0.25;
  snapCamera(sx, sy, 65);
  state.titleCardTimer = state.zoneTitleShown ? 0 : 3.6;
  state.zoneTitleShown = true;
}

export function switchRoom(targetId, portalSpec) {
  const rm = ROOMS[targetId] || ROOMS[0];
  hydrateRoom(rm);
  state.titleCardTimer = 0;

  state.debris = [];
  state.dust = [];
  state.vfx = [];
  state.slashes = [];
  state.inkDrops = [];
  state.inkDrips = [];
  state.ripples = [];
  state.footprints = [];
  state.leafBits = [];
  state.afterimages = [];
  state.inkOrbs = [];
  state.shards = [];

  const h = state.hero;
  if (portalSpec && typeof portalSpec === 'object') {
    h.x = portalSpec.targetX ?? (rm.spawnX ?? 600);
    h.y = portalSpec.targetY ?? getGroundYAt(h.x);
    h.facing = portalSpec.enterFacing ?? h.facing;
    h.targetFacing = h.facing;
    h.vx = h.facing * 200;
    h.vy = 0;
    h.onGround = Math.abs(h.y - getGroundYAt(h.x, h.y)) <= 18;
    if (h.onGround) { h.y = getGroundYAt(h.x, h.y); h.anim = 'run'; }
    else { h.anim = 'jump'; h.jumpPhase = 'fall'; }
    h.frame = 0;
    h.safeX = h.x;
    h.safeY = h.onGround ? h.y : getGroundYAt(h.x, h.y);
  } else {
    h.x = portalSpec === 'left' ? 280 : (state.worldW - 280);
    h.y = getGroundYAt(h.x);
    h.safeX = h.x;
    h.safeY = h.y;
    h.facing = portalSpec === 'left' ? 1 : -1;
    h.targetFacing = h.facing;
    h.vx = h.facing * 200;
    h.vy = 0;
    h.onGround = true;
    h.anim = 'run';
    h.frame = 0;
  }

  h.frameTimer = 0;
  h.diveActive = false;
  h.diveSlamTimer = 0;
  h.dashTimer = 0;
  h.attackTimer = 0;
  h.attackType = null;
  h.wallSlideDir = 0;
  h.dropThroughTimer = 0;
  h.flipTimer = 0;
  h.flipUsedThisFall = false;
  h.airPeakY = h.y;
  state.portalCooldown = 0.34;
  snapCamera(h.x, h.y, h.facing * 56);
}

export function startRoomTransition(targetRoom, portalSpec) {
  if (state.transition) return;
  state.transition = {
    phase: 'out',
    timer: 0,
    dur: 0.20,
    targetRoom,
    portalSpec
  };
}
