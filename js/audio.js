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
export function unlockAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().then(() => { startWindAmbience(); startAmbientScore(); }).catch(() => {});
  } else if (audioCtx && audioCtx.state === 'running') {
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
