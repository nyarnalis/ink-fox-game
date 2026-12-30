// =========================================================
// MAIN ENTRY POINT (CANVAS, FIXED-TIMESTEP LOOP & INPUT)
// =========================================================
import { state, FIXED_DT, VIEW_W, WORLD_H } from './config.js';
import { unlockAudio } from './audio.js';
import { initEmbers } from './vfx.js';
import { ROOMS, initWorldZero } from './rooms.js';
import { loadProgress, showBanner } from './enemies.js';
import { bindOverlayUI, toggleMiniMap, triggerContextualInteract, closeDialogue, closeShop } from './ui.js';
import {
  requestJumpPress, requestJumpRelease,
  requestAttackPress, requestDashPress,
  triggerHeal, triggerHurt, update
} from './player.js';
import { render } from './render.js';

const canvas = document.getElementById('stage-canvas');
const ctx = canvas.getContext('2d');

const appEl = document.getElementById('app');
let lastDpr = 0;

function syncCanvasSize(force = false) {
  const rect = appEl.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  if (!force && w === state.vw && h === state.vh && dpr === lastDpr) return false;
  state.vw = w;
  state.vh = h;
  lastDpr = dpr;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  return true;
}

function resize() {
  syncCanvasSize(true);
  render(ctx);
}

let physicsAccum = 0;
let healBtnEl = null;
let interactBtnEl = null;
let resetBtnEl = null;
function updateSecretCliffReveal(dt) {
  const secrets = state.secretZones || [];
  let goalMinLeft = 0;
  const fadeK = 1 - Math.exp(-6.5 * dt);
  for (const sz of secrets) {
    const unlocked = !!(sz.linkedBreakableId && state.brokenIds && state.brokenIds[sz.linkedBreakableId]);
    if (sz.coverKey) {
      const targetA = unlocked ? 0 : 1;
      if (sz.coverAlpha === undefined) sz.coverAlpha = targetA;
      sz.coverAlpha += (targetA - sz.coverAlpha) * fadeK;
      if (Math.abs(sz.coverAlpha - targetA) < 0.005) sz.coverAlpha = targetA;
    }
    if (sz.camLockLeft && !unlocked) {
      goalMinLeft = Math.max(goalMinLeft, sz.camLockLeft);
    }
  }
  if (state.camMinLeft === undefined) state.camMinLeft = goalMinLeft;
  state.camMinLeft += (goalMinLeft - state.camMinLeft) * (1 - Math.exp(-5.0 * dt));
  if (Math.abs(state.camMinLeft - goalMinLeft) < 0.5) state.camMinLeft = goalMinLeft;
  if (state.camMinLeft > 0.5) {
    const isPortrait = state.vh > state.vw;
    const baseScale = Math.max(state.vw / VIEW_W, state.vh / WORLD_H);
    const camScale = baseScale * (isPortrait ? 1.18 : 1.0);
    const halfViewW = Math.min(state.worldW / 2, (state.vw / camScale) / 2);
    const minCamX = Math.min(state.worldW - halfViewW, state.camMinLeft + halfViewW);
    if (state.camX < minCamX) state.camX = minCamX;
  }
}

function loop(now) {
  syncCanvasSize(false);
  const rawDt = Math.min(0.05, Math.max(0, (now - state.lastTime) / 1000));
  state.lastTime = now;
  physicsAccum += rawDt;
  let steps = 0;
  while (physicsAccum >= FIXED_DT && steps < 6) {
    update(FIXED_DT);
    updateSecretCliffReveal(FIXED_DT);
    physicsAccum -= FIXED_DT;
    steps++;
  }
  if (!healBtnEl) healBtnEl = document.getElementById('btn-heal');
  if (healBtnEl) {
    const canHeal = state.hero.ink >= 30 && state.hero.hp < state.hero.maxHp && state.hero.deathTimer <= 0;
    healBtnEl.classList.toggle('heal-ready', canHeal);
  }
  if (!interactBtnEl) interactBtnEl = document.getElementById('btn-interact');
  if (interactBtnEl) {
    interactBtnEl.classList.toggle('visible', !!state.nearInteract && !state.dialogue && !state.shopOpen && !state.mapOpen);
  }
  if (!resetBtnEl) resetBtnEl = document.getElementById('btn-reset-save');
  if (resetBtnEl) {
    resetBtnEl.classList.toggle('visible', !!state.mapOpen);
  }
  render(ctx);
  state.rafId = requestAnimationFrame(loop);
}

function bindEvents() {
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => {
    resize();
    setTimeout(resize, 120);
    setTimeout(resize, 350);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
  }
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resize()).observe(appEl);
  }
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('touchend', unlockAudio, { passive: true });
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('click', unlockAudio, { passive: true });

  // Keyboard support (desktop fallback)
  window.addEventListener('keydown', e => {
    unlockAudio();
    if (e.code === 'KeyM' || e.code === 'Tab') {
      e.preventDefault();
      toggleMiniMap();
      return;
    }
    if (e.code === 'Escape') {
      if (state.mapOpen) state.mapOpen = false;
      if (state.shopOpen) closeShop();
      if (state.dialogue) closeDialogue();
      return;
    }
    if ((e.code === 'KeyF' || e.code === 'Enter') && !e.repeat) {
      if (state.nearInteract || state.dialogue) {
        e.preventDefault();
        triggerContextualInteract();
        return;
      }
    }
    if (state.dialogue || state.shopOpen || state.mapOpen) return;
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      requestJumpPress();
    }
    if ((e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'KeyZ' || e.code === 'KeyX') && !e.repeat) {
      e.preventDefault();
      requestAttackPress();
    }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL' || e.code === 'KeyC') && !e.repeat) {
      e.preventDefault();
      requestDashPress();
    }
    if ((e.code === 'KeyH' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      triggerHeal();
    }
    if (e.code === 'KeyU' && !e.repeat) {
      e.preventDefault();
      triggerHurt(-state.hero.facing);
    }
    state.keys[e.code] = true;
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space') requestJumpRelease();
    state.keys[e.code] = false;
  });

  // 4-Direction Virtual Thumbstick
  const stickZone = document.getElementById('stick-zone');
  const stickKnob = document.getElementById('stick-knob');
  const arrUp = document.getElementById('arr-up');
  const arrDown = document.getElementById('arr-down');
  const arrLeft = document.getElementById('arr-left');
  const arrRight = document.getElementById('arr-right');
  const maxR = 42;

  function updateStickFromEvent(e) {
    const rect = stickZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let vx = e.clientX - cx;
    let vy = e.clientY - cy;
    const dist = Math.hypot(vx, vy);
    if (dist > maxR) {
      vx = (vx / dist) * maxR;
      vy = (vy / dist) * maxR;
    }
    state.stick.dx = vx / maxR;
    state.stick.dy = vy / maxR;
    stickKnob.style.transform = `translate(${vx.toFixed(1)}px, ${vy.toFixed(1)}px)`;
    arrLeft.classList.toggle('active', state.stick.dx < -0.24);
    arrRight.classList.toggle('active', state.stick.dx > 0.24);
    arrUp.classList.toggle('active', state.stick.dy < -0.42);
    arrDown.classList.toggle('active', state.stick.dy > 0.42);
  }

  function resetStick() {
    state.stick.active = false;
    state.stick.pointerId = null;
    state.stick.dx = 0;
    state.stick.dy = 0;
    stickZone.classList.remove('active');
    stickKnob.style.transform = 'translate(0px, 0px)';
    arrLeft.classList.remove('active');
    arrRight.classList.remove('active');
    arrUp.classList.remove('active');
    arrDown.classList.remove('active');
  }

  stickZone.addEventListener('pointerdown', e => {
    e.preventDefault();
    unlockAudio();
    state.stick.active = true;
    state.stick.pointerId = e.pointerId;
    stickZone.classList.add('active');
    try { stickZone.setPointerCapture(e.pointerId); } catch (_) {}
    updateStickFromEvent(e);
  });
  stickZone.addEventListener('pointermove', e => {
    if (!state.stick.active || e.pointerId !== state.stick.pointerId) return;
    e.preventDefault();
    updateStickFromEvent(e);
  });
  stickZone.addEventListener('pointerup', e => {
    if (e.pointerId === state.stick.pointerId) resetStick();
  });
  stickZone.addEventListener('pointercancel', e => {
    if (e.pointerId === state.stick.pointerId) resetStick();
  });

  // Attack Button
  const atkBtn = document.getElementById('btn-attack');
  atkBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    atkBtn.classList.add('active');
    requestAttackPress();
  });
  const atkUp = e => {
    e.preventDefault();
    atkBtn.classList.remove('active');
  };
  atkBtn.addEventListener('pointerup', atkUp);
  atkBtn.addEventListener('pointercancel', atkUp);
  atkBtn.addEventListener('pointerleave', atkUp);

  // Dash Button
  const dBtn = document.getElementById('btn-dash');
  dBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    dBtn.classList.add('active');
    requestDashPress();
  });
  const dUp = e => {
    e.preventDefault();
    dBtn.classList.remove('active');
  };
  dBtn.addEventListener('pointerup', dUp);
  dBtn.addEventListener('pointercancel', dUp);
  dBtn.addEventListener('pointerleave', dUp);

  // Jump Button
  const jBtn = document.getElementById('btn-jump');
  jBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    jBtn.classList.add('active');
    requestJumpPress();
  });
  const jUp = e => {
    e.preventDefault();
    jBtn.classList.remove('active');
    requestJumpRelease();
  };
  jBtn.addEventListener('pointerup', jUp);
  jBtn.addEventListener('pointercancel', jUp);
  jBtn.addEventListener('pointerleave', jUp);

  // Heal / Bind Button
  const healBtn = document.getElementById('btn-heal');
  if (healBtn) {
    healBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      unlockAudio();
      healBtn.classList.add('active');
      triggerHeal();
    });
    const hUp = e => {
      e.preventDefault();
      healBtn.classList.remove('active');
    };
    healBtn.addEventListener('pointerup', hUp);
    healBtn.addEventListener('pointercancel', hUp);
    healBtn.addEventListener('pointerleave', hUp);
  }

  // Contextual Interact Button (NPC / Shrine / Well)
  const iBtn = document.getElementById('btn-interact');
  if (iBtn) {
    iBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      unlockAudio();
      iBtn.classList.add('active');
      triggerContextualInteract();
    });
    const iUp = e => { e.preventDefault(); iBtn.classList.remove('active'); };
    iBtn.addEventListener('pointerup', iUp);
    iBtn.addEventListener('pointercancel', iUp);
    iBtn.addEventListener('pointerleave', iUp);
  }

  // Top-Right Mini-Map Button
  const mBtn = document.getElementById('btn-map');
  if (mBtn) {
    mBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      unlockAudio();
      mBtn.classList.add('active');
      toggleMiniMap();
    });
    const mUp = e => { e.preventDefault(); mBtn.classList.remove('active'); };
    mBtn.addEventListener('pointerup', mUp);
    mBtn.addEventListener('pointercancel', mUp);
    mBtn.addEventListener('pointerleave', mUp);
  }

  // Reset Save Button (shown inside Mini-Map overlay)
  const rBtn = document.getElementById('btn-reset-save');
  if (rBtn) {
    rBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      unlockAudio();
      resetSaveData();
      state.mapOpen = false;
      initWorldZero(0);
      showBanner('เริ่มเซฟใหม่แล้ว', 'FRESH SAVE', 2.2);
    });
  }
}

function resetSaveData() {
  try {
    localStorage.removeItem('ink_fox_bamboo_ravine_v1');
    localStorage.removeItem('ink_fox_sumi_washi_v2');
    localStorage.setItem('ink_fox_washi_reset_v2', '1');
  } catch (_) {}
  state.hasCrimsonSeal = false;
  state.gateUnlocked = false;
  state.bossGateUnlocked = false;
  state.bossDefeated = false;
  state.unlockedGates = {};
  state.brokenIds = {};
  state.collectedIds = {};
  state.benchRoomId = 0;
  state.benchX = 1260;
  state.benchY = 520;
  state.visitedRooms = [0];
  state.zoneTitleShown = false;
  state.upgrades = {
    brushOil: false,
    foxMask: false,
    magnetCharm: false,
    inkBell: false
  };
  state.hero.shards = 0;
  state.hero.maxHp = 5;
  state.hero.hp = 5;
  state.hero.ink = 36;
  state.hero.inkDisplay = 36;
}

canvas.addEventListener('pointerdown', (ev) => {
  unlockAudio();
  if (state.mapOpen) {
    state.mapOpen = false;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const px = ev.clientX - rect.left;
  const py = ev.clientY - rect.top;
  const isCompact = state.vw < 720;
  const hudX = isCompact ? 92 : 114;
  const hudY = isCompact ? 14 : 18;
  const vSize = isCompact ? 54 : 64;
  if (Math.hypot(px - (hudX + vSize / 2), py - (hudY + vSize / 2)) <= vSize * 0.65) {
    triggerHeal();
  }
});

function startGame() {
  const params = new URLSearchParams(window.location.search);
  let migrated = false;
  try {
    if (localStorage.getItem('ink_fox_washi_reset_v2') !== '1') {
      resetSaveData();
      migrated = true;
    }
  } catch (_) {}
  if (params.get('reset') === '1') {
    resetSaveData();
  } else if (!migrated) {
    loadProgress();
  }
  if (params.get('unlock') === '1') {
    state.unlockedGates.r3_r6_shortcut = true;
    state.unlockedGates.r7_sanctum_seal = true;
    state.visitedRooms = [0, 1, 2, 3, 4, 5, 6, 7];
  }
  const rParam = params.get('room');
  const roomIdx = (rParam !== null && rParam !== '' && Number.isFinite(Number(rParam)))
    ? Math.max(0, Math.min(ROOMS.length - 1, Math.floor(Number(rParam))))
    : 0;
  const xParam = params.get('x');
  const yParam = params.get('y');
  const customX = (xParam !== null && xParam !== '' && Number.isFinite(Number(xParam))) ? Number(xParam) : null;
  const customY = (yParam !== null && yParam !== '' && Number.isFinite(Number(yParam))) ? Number(yParam) : null;
  if (rParam !== null) state.zoneTitleShown = true;
  initWorldZero(roomIdx, customX, customY);
  initEmbers();
  bindEvents();
  bindOverlayUI();
  resize();
  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.lastTime = performance.now();
  state.rafId = requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', startGame);
} else {
  startGame();
}
