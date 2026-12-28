// =========================================================
// SOUND EFFECTS & AMBIENT SCORE (Web Audio API)
// =========================================================

let audioCtx = null;
let windStarted = false;
export function startWindAmbience() {
  if (windStarted || !audioCtx) return;
  windStarted = true;
  try {
    const sr = audioCtx.sampleRate;
    const buf = audioCtx.createBuffer(1, sr * 3, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.03 * w) / 1.03;
      data[i] = last * 3.0;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 310;
    bp.Q.value = 2.6;
    // Slow LFO modulating wind pitch & swell
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 115;
    lfo.connect(lfoGain).connect(bp.frequency);
    const gain = audioCtx.createGain();
    gain.gain.value = 0.026;
    src.connect(bp).connect(gain).connect(audioCtx.destination);
    src.start();
    lfo.start();
  } catch (e) {}
}
let scoreStarted = false;
export function startAmbientScore() {
  if (scoreStarted || !audioCtx) return;
  scoreStarted = true;
  try {
    // Soft haunting D-minor pentatonic drone (D3 + A3)
    const master = audioCtx.createGain();
    master.gain.value = 0.015;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const lfo = audioCtx.createOscillator();
    const lfoG = audioCtx.createGain();
    lfo.frequency.value = 0.08;
    lfoG.gain.value = 0.006;
    lfo.connect(lfoG).connect(master.gain);

    [146.83, 220.0].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = audioCtx.createGain();
      g.gain.value = idx === 0 ? 0.65 : 0.35;
      osc.connect(g).connect(lp);
      osc.start();
    });
    lp.connect(master).connect(audioCtx.destination);
    lfo.start();

    // Sparse plucked guzheng / mist-bell pentatonic notes
    const scale = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33];
    let lastIdx = 0;
    function scheduleNote() {
      if (!audioCtx || audioCtx.state !== 'running') {
        setTimeout(scheduleNote, 2000);
        return;
      }
      try {
        const now = audioCtx.currentTime;
        let idx = Math.floor(Math.random() * scale.length);
        if (idx === lastIdx) idx = (idx + 1) % scale.length;
        lastIdx = idx;
        const freq = scale[idx];

        const osc = audioCtx.createOscillator();
        const over = audioCtx.createOscillator();
        const flt = audioCtx.createBiquadFilter();
        const envG = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        over.type = 'sine';
        over.frequency.setValueAtTime(freq * 2, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1600, now);
        flt.frequency.exponentialRampToValueAtTime(340, now + 2.4);

        envG.gain.setValueAtTime(0.0001, now);
        envG.gain.linearRampToValueAtTime(0.032, now + 0.025);
        envG.gain.exponentialRampToValueAtTime(0.0008, now + 2.7);

        const overG = audioCtx.createGain();
        overG.gain.value = 0.28;
        osc.connect(flt);
        over.connect(overG).connect(flt);
        flt.connect(envG).connect(audioCtx.destination);
        osc.start(now);
        over.start(now);
        osc.stop(now + 2.8);
        over.stop(now + 2.8);
      } catch (e) {}
      setTimeout(scheduleNote, 2900 + Math.random() * 2800);
    }
    setTimeout(scheduleNote, 1200);
  } catch (e) {}
}
export function playShardChime(step = 0) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const notes = [587.33, 698.46, 783.99, 880.00, 1046.50, 1174.66];
  const freq = notes[step % notes.length];
  const osc = audioCtx.createOscillator();
  const over = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  over.type = 'triangle';
  over.frequency.setValueAtTime(freq * 1.5, now);
  const og = audioCtx.createGain();
  og.gain.value = 0.22;
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.09, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
  osc.connect(g);
  over.connect(og).connect(g);
  g.connect(audioCtx.destination);
  osc.start(now); over.start(now);
  osc.stop(now + 0.36); over.stop(now + 0.36);
}
let iosUnlocked = false;
let silentAudioEl = null;
export function unlockAudio() {
  // iOS 17+ Safari: switch audioSession to 'playback' so game sound works even when hardware Silent switch is ON!
  if (typeof navigator !== 'undefined' && navigator.audioSession) {
    try { navigator.audioSession.type = 'playback'; } catch (_) {}
  }
  if (!silentAudioEl) {
    try {
      silentAudioEl = document.createElement('audio');
      silentAudioEl.setAttribute('playsinline', '');
      // 1-frame silent WAV data URI to wake up iOS media audio channel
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
export function playFootstep(mat = 'stone') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const len = Math.floor(audioCtx.sampleRate * (mat === 'ink' ? 0.065 : 0.045));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, mat === 'tile' ? 1.8 : 1.1);
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  if (mat === 'tile') {
    flt.type = 'bandpass'; flt.frequency.value = 1480 + Math.random() * 240; flt.Q.value = 3.2;
  } else if (mat === 'wood') {
    flt.type = 'bandpass'; flt.frequency.value = 360 + Math.random() * 90; flt.Q.value = 2.0;
  } else if (mat === 'ink') {
    flt.type = 'bandpass'; flt.frequency.value = 920 + Math.random() * 220; flt.Q.value = 1.6;
  } else {
    flt.type = 'lowpass'; flt.frequency.value = 540 + Math.random() * 180;
  }
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(mat === 'tile' ? 0.075 : 0.06, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + (mat === 'ink' ? 0.065 : 0.045));
  src.connect(flt).connect(g).connect(audioCtx.destination);
  src.start(now);
}
export function playGrassCutSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const len = Math.floor(audioCtx.sampleRate * 0.07);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.055, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  src.connect(hp).connect(g).connect(audioCtx.destination);
  src.start(now);
}
export function playInkDripSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340 + Math.random() * 80, now);
  osc.frequency.exponentialRampToValueAtTime(760 + Math.random() * 120, now + 0.045);
  g.gain.setValueAtTime(0.025, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.055);
}
export function playPogoSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
  g.gain.setValueAtTime(0.13, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.12);
}
export function playSkidSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const len = Math.floor(audioCtx.sampleRate * 0.11);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.value = 1150;
  flt.Q.value = 1.4;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.08, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.11);
  src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
  src.start();
}
export function playJumpSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
  g.gain.setValueAtTime(0.07, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.1);
}
export function playLandSfx(mat = 'stone') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = mat === 'wood' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(mat === 'tile' ? 280 : mat === 'wood' ? 175 : 145, now);
  osc.frequency.exponentialRampToValueAtTime(mat === 'tile' ? 115 : 52, now + 0.075);
  g.gain.setValueAtTime(0.11, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.085);
  playFootstep(mat);
}
export function playBumpSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(115, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
  g.gain.setValueAtTime(0.13, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.13);
  playSkidSfx();
}
export function playInkSlashSfx(kind) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  // Crisp wet-brush ink swipe (filtered noise sweep + tonal snap)
  const dur = kind === 'dive' ? 0.18 : 0.13;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  const fStart = kind === 'up' ? 1400 : kind === 'dive' ? 1850 : kind === 'fwd2' ? 1280 : 1050;
  const fEnd = kind === 'dive' ? 420 : 2800;
  flt.frequency.setValueAtTime(fStart, now);
  flt.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
  flt.Q.value = 1.8;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.16, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
  src.start(now);

  // Subtle calligraphy blade ring
  const osc = audioCtx.createOscillator();
  const og = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(kind === 'up' ? 520 : kind === 'dive' ? 380 : 440, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
  og.gain.setValueAtTime(0.06, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
  osc.connect(og); og.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.09);
}
export function playBreakSfx(kind, broken) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const dur = broken ? 0.19 : 0.08;
  const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = Math.pow(1 - i / data.length, kind === 'jar' ? 1.5 : 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buf;
  const filt = audioCtx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(kind === 'jar' ? 2400 : 780, now);
  filt.Q.setValueAtTime(kind === 'jar' ? 2.4 : 1.1, now);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(broken ? 0.24 : 0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(filt).connect(gain).connect(audioCtx.destination);
  noise.start(now);

  const osc = audioCtx.createOscillator();
  const og = audioCtx.createGain();
  osc.type = kind === 'jar' ? 'triangle' : 'square';
  osc.frequency.setValueAtTime(kind === 'jar' ? 920 : 190, now);
  osc.frequency.exponentialRampToValueAtTime(kind === 'jar' ? 240 : 58, now + (broken ? 0.14 : 0.07));
  og.gain.setValueAtTime(broken ? 0.14 : 0.09, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + (broken ? 0.14 : 0.07));
  osc.connect(og).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + (broken ? 0.15 : 0.08));
}

export function playDashSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const dur = 0.19;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * Math.pow(1 - t, 0.55);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(1600, now);
  flt.frequency.exponentialRampToValueAtTime(380, now + dur);
  flt.Q.value = 1.2;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
  src.start(now);
}

// Protagonist Fox-Warrior stylized vocal cues (Hornet/Silksong-inspired crisp breathy kiai)
export function playFoxVoice(kind = 'atk1') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const jitter = 0.96 + Math.random() * 0.08;

  // Formant-filtered voice oscillator + breath noise
  const osc = audioCtx.createOscillator();
  const sub = audioCtx.createOscillator();
  const formant = audioCtx.createBiquadFilter();
  const g = audioCtx.createGain();
  formant.type = 'bandpass';
  formant.Q.value = 3.2;

  let dur = 0.12;
  if (kind === 'atk1' || kind === 'atk2' || kind === 'up') {
    if (Math.random() > 0.72) return; // Organic frequency like Silksong (not every single swing)
    const base = (kind === 'up' ? 680 : (kind === 'atk2' ? 610 : 545)) * jitter;
    dur = 0.11;
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.88, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.035);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + dur);
    sub.frequency.setValueAtTime(base * 0.5, now);
    formant.frequency.setValueAtTime(1450 * jitter, now);
    formant.frequency.exponentialRampToValueAtTime(980, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'dive') {
    const base = 740 * jitter;
    dur = 0.18;
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(base * 1.05, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + dur);
    sub.frequency.setValueAtTime(base * 0.5, now);
    formant.frequency.setValueAtTime(1720 * jitter, now);
    formant.frequency.exponentialRampToValueAtTime(860, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.105, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'dash') {
    const base = 520 * jitter;
    dur = 0.095;
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + dur);
    sub.frequency.setValueAtTime(base * 0.5, now);
    formant.frequency.setValueAtTime(1350, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'jump') {
    if (Math.random() > 0.55) return;
    const base = 590 * jitter;
    dur = 0.085;
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + dur);
    sub.frequency.setValueAtTime(base * 0.5, now);
    formant.frequency.setValueAtTime(1500, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'hurt') {
    const base = 690 * jitter;
    dur = 0.20;
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(base * 1.15, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.48, now + dur);
    sub.frequency.setValueAtTime(base * 0.45, now);
    formant.frequency.setValueAtTime(1600, now);
    formant.frequency.exponentialRampToValueAtTime(620, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.115, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'death') {
    const base = 520 * jitter;
    dur = 0.48;
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + dur);
    sub.frequency.setValueAtTime(base * 0.5, now);
    sub.frequency.exponentialRampToValueAtTime(95, now + dur);
    formant.frequency.setValueAtTime(1100, now);
    formant.frequency.exponentialRampToValueAtTime(340, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  } else if (kind === 'heal') {
    const base = 440;
    dur = 0.42;
    osc.type = 'sine';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + dur);
    sub.frequency.setValueAtTime(base * 1.5, now);
    formant.frequency.setValueAtTime(1200, now);
    formant.Q.value = 1.6;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  }

  const subG = audioCtx.createGain();
  subG.gain.value = 0.35;
  osc.connect(formant);
  sub.connect(subG).connect(formant);
  formant.connect(g).connect(audioCtx.destination);
  osc.start(now); sub.start(now);
  osc.stop(now + dur + 0.02); sub.stop(now + dur + 0.02);
}

// Heavy Silksong-style enemy hit crack & deep resonant kill explosion!
export function playEnemyHitSfx(isKill = false) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;

  // 1. Sub-bass body impact thump
  const bass = audioCtx.createOscillator();
  const bg = audioCtx.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(isKill ? 145 : 120, now);
  bass.frequency.exponentialRampToValueAtTime(isKill ? 32 : 44, now + (isKill ? 0.32 : 0.14));
  bg.gain.setValueAtTime(isKill ? 0.32 : 0.20, now);
  bg.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.34 : 0.15));
  bass.connect(bg).connect(audioCtx.destination);
  bass.start(now);
  bass.stop(now + (isKill ? 0.36 : 0.16));

  // 2. Crisp blade-strike transient noise + wet ink burst
  const dur = isKill ? 0.28 : 0.12;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, isKill ? 1.4 : 2.0);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(isKill ? 1350 : 1850, now);
  flt.frequency.exponentialRampToValueAtTime(isKill ? 280 : 620, now + dur);
  flt.Q.value = 1.1;
  const ng = audioCtx.createGain();
  ng.gain.setValueAtTime(isKill ? 0.28 : 0.18, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(flt).connect(ng).connect(audioCtx.destination);
  src.start(now);

  // 3. Kill harmonic ring-out (dark porcelain shatter accent)
  if (isKill) {
    const ring = audioCtx.createOscillator();
    const rg = audioCtx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(420, now);
    ring.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    rg.gain.setValueAtTime(0.11, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    ring.connect(rg).connect(audioCtx.destination);
    ring.start(now);
    ring.stop(now + 0.28);
  }
}

// Tactile world architecture clank (slashing wooden pillars, stone shrines, metal lanterns)
export function playWorldClankSfx(mat = 'wood') {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  if (mat === 'metal' || mat === 'lantern') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180 + Math.random() * 180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  } else if (mat === 'stone') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
  } else {
    // Hollow wood thud
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 + Math.random() * 50, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.10);
    g.gain.setValueAtTime(0.20, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  }
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

// Delicate jade/metal clink when Spirit Shards bounce on stone/wood
export function playShardBounceSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sine';
  const f = 1450 + Math.random() * 480;
  osc.frequency.setValueAtTime(f, now);
  osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.06);
  g.gain.setValueAtTime(0.065, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(g).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

// Mini-boss menacing ink roar
export function playBossRoarSfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc2.type = 'triangle';
  osc.frequency.setValueAtTime(135, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.65);
  osc2.frequency.setValueAtTime(210, now);
  osc2.frequency.exponentialRampToValueAtTime(68, now + 0.65);
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'lowpass';
  flt.frequency.setValueAtTime(720, now);
  flt.frequency.exponentialRampToValueAtTime(180, now + 0.65);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.24, now + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
  osc.connect(flt); osc2.connect(flt);
  flt.connect(g).connect(audioCtx.destination);
  osc.start(now); osc2.start(now);
  osc.stop(now + 0.75); osc2.stop(now + 0.75);
}

// Shop purchase bell chime
export function playShopBuySfx() {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.055);
    g.gain.setValueAtTime(0.001, now + idx * 0.055);
    g.gain.linearRampToValueAtTime(0.11, now + idx * 0.055 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.32);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.34);
  });
}
