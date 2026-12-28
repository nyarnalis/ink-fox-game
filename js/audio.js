// =========================================================
// ORGANIC SILKSONG-STYLE AUDIO ENGINE (NO SQUEAKY SYNTHS!)
// =========================================================
let audioCtx = null;
let windStarted = false;
let scoreStarted = false;
let iosUnlocked = false;
let silentAudioEl = null;

function makeNoiseBuffer(dur, decayPow = 1.6) {
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decayPow);
  }
  return buf;
}

export function startWindAmbience() {
  if (windStarted || !audioCtx) return;
  windStarted = true;
  try {
    const sr = audioCtx.sampleRate;
    const len = sr * 4;
    const buf = audioCtx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      d[i] = last * 2.4;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const flt = audioCtx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 260;
    flt.Q.value = 1.8;
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoG = audioCtx.createGain();
    lfoG.gain.value = 110;
    lfo.connect(lfoG).connect(flt.frequency);
    const g = audioCtx.createGain();
    g.gain.value = 0.055;
    src.connect(flt).connect(g).connect(audioCtx.destination);
    src.start();
    lfo.start();
  } catch (_) {}
}

export function startAmbientScore() {
  if (scoreStarted || !audioCtx) return;
  scoreStarted = true;
  try {
    // Sparse, haunting East Asian temple bell & pentatonic koto plucks (D-minor pentatonic)
    const scale = [146.83, 174.61, 220.0, 261.63, 293.66, 349.23, 440.0];
    let idx = 0;
    function scheduleNote() {
      if (!audioCtx || audioCtx.state !== 'running') {
        setTimeout(scheduleNote, 1800);
        return;
      }
      const now = audioCtx.currentTime;
      const freq = scale[(idx * 3 + Math.floor(Math.random() * 2)) % scale.length];
      idx++;
      const osc = audioCtx.createOscillator();
      const over = audioCtx.createOscillator();
      const flt = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      over.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      over.frequency.setValueAtTime(freq * 2.0, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(920, now);
      flt.frequency.exponentialRampToValueAtTime(240, now + 3.2);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.026, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      const og = audioCtx.createGain();
      og.gain.value = 0.14;
      osc.connect(flt);
      over.connect(og).connect(flt);
      flt.connect(g).connect(audioCtx.destination);
      osc.start(now); over.start(now);
      osc.stop(now + 3.5); over.stop(now + 3.5);
      setTimeout(scheduleNote, 2600 + Math.random() * 2600);
    }
    setTimeout(scheduleNote, 1400);
  } catch (_) {}
}

export function unlockAudio() {
  if (typeof navigator !== 'undefined' && navigator.audioSession) {
    try { navigator.audioSession.type = 'playback'; } catch (_) {}
  }
  if (!silentAudioEl) {
    try {
      silentAudioEl = document.createElement('audio');
      silentAudioEl.setAttribute('playsinline', '');
      silentAudioEl.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      silentAudioEl.volume = 0.01;
    } catch (_) {}
  }
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (!audioCtx) return;
  if (!iosUnlocked) {
    try {
      if (silentAudioEl) {
        const pr = silentAudioEl.play();
        if (pr && pr.catch) pr.catch(() => {});
      }
      const b = audioCtx.createBuffer(1, 1, 22050);
      const s = audioCtx.createBufferSource();
      s.buffer = b;
      s.connect(audioCtx.destination);
      s.start(0);
      iosUnlocked = true;
    } catch (_) {}
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().then(() => { startWindAmbience(); startAmbientScore(); }).catch(() => {});
  } else if (audioCtx.state === 'running') {
    startWindAmbience();
    startAmbientScore();
  }
}

// Organic footstep percussion (stone, wood, tile, wet ink)
export function playFootstep(mat = 'stone') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(mat === 'ink' ? 0.065 : 0.042, mat === 'tile' ? 2.2 : 1.4);
  const flt = audioCtx.createBiquadFilter();
  if (mat === 'tile') {
    flt.type = 'bandpass'; flt.frequency.value = 1420 + Math.random() * 220; flt.Q.value = 3.0;
  } else if (mat === 'wood') {
    flt.type = 'bandpass'; flt.frequency.value = 310 + Math.random() * 70; flt.Q.value = 2.2;
  } else if (mat === 'ink') {
    flt.type = 'bandpass'; flt.frequency.value = 780 + Math.random() * 180; flt.Q.value = 1.8;
  } else {
    flt.type = 'lowpass'; flt.frequency.value = 520 + Math.random() * 140;
  }
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(mat === 'tile' ? 0.11 : 0.095, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

export function playGrassCutSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.075, 2.0);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'highpass'; flt.frequency.value = 2200;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.085, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

export function playInkDripSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520 + Math.random() * 120, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
  g.gain.setValueAtTime(0.032, now);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.065);
}

export function playPogoSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.09, 2.0);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass'; flt.frequency.setValueAtTime(1600, now); flt.frequency.exponentialRampToValueAtTime(3200, now + 0.08); flt.Q.value = 2.6;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);

  const sub = audioCtx.createOscillator();
  const sg = audioCtx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(180, now);
  sub.frequency.exponentialRampToValueAtTime(340, now + 0.08);
  sg.gain.setValueAtTime(0.14, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  sub.connect(sg).connect(audioCtx.destination);
  sub.start(now); sub.stop(now + 0.1);
}

export function playSkidSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.11, 1.4);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass'; flt.frequency.value = 980; flt.Q.value = 1.6;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.09, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

// Soft cloak whoosh on jump (no synthetic squeak!)
export function playJumpSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.11, 1.5);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(420, now);
  flt.frequency.exponentialRampToValueAtTime(1150, now + 0.10);
  flt.Q.value = 1.4;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.12, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

export function playLandSfx(mat = 'stone') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const bass = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(mat === 'wood' ? 115 : 95, now);
  bass.frequency.exponentialRampToValueAtTime(38, now + 0.085);
  bg.gain.setValueAtTime(0.15, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  bass.connect(bg).connect(audioCtx.destination);
  bass.start(now); bass.stop(now + 0.095);
  playFootstep(mat);
}

export function playBumpSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const bass = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(125, now);
  bass.frequency.exponentialRampToValueAtTime(36, now + 0.14);
  bg.gain.setValueAtTime(0.24, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  bass.connect(bg).connect(audioCtx.destination);
  bass.start(now); bass.stop(now + 0.16);
}

// Crisp wet-brush calligraphy air-slice (zero synth whine!)
export function playInkSlashSfx(kind = 'fwd1') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const dur = kind === 'dive' ? 0.19 : (kind === 'up' ? 0.15 : 0.13);
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(dur, 1.5);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  const f0 = kind === 'dive' ? 2100 : (kind === 'up' ? 1650 : (kind === 'fwd2' ? 1480 : 1280));
  const f1 = kind === 'dive' ? 420 : 380;
  flt.frequency.setValueAtTime(f0, now);
  flt.frequency.exponentialRampToValueAtTime(f1, now + dur);
  flt.Q.value = 1.6;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.22, now + 0.014);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

export function playBreakSfx(kind = 'crate', broken = true) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const dur = broken ? 0.18 : 0.09;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(dur, 1.5);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.value = kind === 'jar' ? 1650 : 540;
  flt.Q.value = kind === 'jar' ? 1.8 : 1.1;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(broken ? 0.24 : 0.15, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);

  const bass = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(kind === 'jar' ? 160 : 125, now);
  bass.frequency.exponentialRampToValueAtTime(42, now + 0.11);
  bg.gain.setValueAtTime(broken ? 0.22 : 0.14, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  bass.connect(bg).connect(audioCtx.destination);
  bass.start(now); bass.stop(now + 0.13);
}

export function playDashSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.18, 1.4);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(1280, now);
  flt.frequency.exponentialRampToValueAtTime(320, now + 0.17);
  flt.Q.value = 1.2;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.20, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}

// Subtle breath / cloak / spiritual resonance (replaces squeaky synth voice!)
export function playFoxVoice(kind = 'atk1') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  if (kind === 'heal') {
    // Deep spiritual ink-bind resonance hum
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.9);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 1.1);
  } else if (kind === 'hurt' || kind === 'death') {
    const bass = audioCtx.createOscillator();
    const bg = audioCtx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(kind === 'death' ? 140 : 185, now);
    bass.frequency.exponentialRampToValueAtTime(32, now + (kind === 'death' ? 0.45 : 0.18));
    bg.gain.setValueAtTime(0.28, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'death' ? 0.48 : 0.20));
    bass.connect(bg).connect(audioCtx.destination);
    bass.start(now); bass.stop(now + (kind === 'death' ? 0.5 : 0.22));
  }
  // Attack/jump/dash rely on crisp organic brush/cloak whooshes (zero synthetic voice beep!)
}

// Heavy Silksong-style meaty hit & deep resonant kill explosion!
export function playEnemyHitSfx(isKill = false) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const bass = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(isKill ? 150 : 128, now);
  bass.frequency.exponentialRampToValueAtTime(isKill ? 28 : 42, now + (isKill ? 0.36 : 0.14));
  bg.gain.setValueAtTime(isKill ? 0.38 : 0.24, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.38 : 0.16));
  bass.connect(bg).connect(audioCtx.destination);
  bass.start(now); bass.stop(now + (isKill ? 0.40 : 0.17));

  const dur = isKill ? 0.30 : 0.12;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(dur, isKill ? 1.3 : 1.9);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(isKill ? 1150 : 1650, now);
  flt.frequency.exponentialRampToValueAtTime(isKill ? 240 : 560, now + dur);
  flt.Q.value = 1.0;
  const ng = audioCtx.createGain();
  ng.gain.setValueAtTime(isKill ? 0.32 : 0.20, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt).connect(ng).connect(audioCtx.destination);
  src.start(now);
}

// Crisp metallic blade-clash Parry SFX (Hollow Knight / Silksong!)
export function playParrySfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  [1320, 2180, 3120].forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.22);
    g.gain.setValueAtTime(i === 0 ? 0.18 : 0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.26);
  });
}

// Deep bronze temple bell resonance (unlocking underground boss gate!)
export function playTempleBellSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  [196, 392, 587.3, 987.8].forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    g.gain.setValueAtTime(i === 0 ? 0.24 : (0.10 / i), now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 2.2);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 2.3);
  });
}

export function playShardChime(step = 0) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const notes = [587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
  const freq = notes[step % notes.length];
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.11, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.30);
}

export function playWorldClankSfx(mat = 'wood') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.08, 2.0);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.value = mat === 'metal' || mat === 'lantern' ? 1900 : (mat === 'stone' ? 880 : 420);
  flt.Q.value = mat === 'metal' || mat === 'lantern' ? 4.5 : 2.2;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.20, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);

  const osc = audioCtx.createOscillator();
  const og = audioCtx.createGain();
  osc.type = mat === 'metal' || mat === 'lantern' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(mat === 'metal' || mat === 'lantern' ? 1240 : (mat === 'stone' ? 320 : 185), now);
  osc.frequency.exponentialRampToValueAtTime(mat === 'metal' || mat === 'lantern' ? 680 : 75, now + 0.11);
  og.gain.setValueAtTime(0.16, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(og).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.13);
}

export function playShardBounceSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  const f = 1520 + Math.random() * 420;
  osc.frequency.setValueAtTime(f, now);
  osc.frequency.exponentialRampToValueAtTime(f * 0.82, now + 0.055);
  g.gain.setValueAtTime(0.075, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.065);
}

export function playBossRoarSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.75, 1.1);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(420, now);
  flt.frequency.exponentialRampToValueAtTime(110, now + 0.72);
  flt.Q.value = 1.8;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.32, now + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);

  const sub = audioCtx.createOscillator();
  const sg = audioCtx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(92, now);
  sub.frequency.exponentialRampToValueAtTime(34, now + 0.70);
  sg.gain.setValueAtTime(0.30, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
  sub.connect(sg).connect(audioCtx.destination);
  sub.start(now); sub.stop(now + 0.75);
}

export function playShopBuySfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  [523.25, 659.25, 783.99].forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + idx * 0.06);
    g.gain.setValueAtTime(0.001, now + idx * 0.06);
    g.gain.linearRampToValueAtTime(0.11, now + idx * 0.06 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.30);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.32);
  });
}
