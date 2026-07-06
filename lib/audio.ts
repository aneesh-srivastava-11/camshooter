// Audio system: procedural gun sounds via Web Audio API
// Generates powerful, punchy gunshot and impact sounds without external files

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let volume = 0.7;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMasterGain(): GainNode {
  getAudioContext();
  return masterGain!;
}

export function setVolume(v: number): void {
  volume = Math.max(0, Math.min(1, v));
  if (masterGain) {
    masterGain.gain.value = volume;
  }
}

export function getVolume(): number {
  return volume;
}

// Generate white noise buffer
function createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

// GUNSHOT: layered synthesis — low thump + mid crack + noise burst
export function playGunshot(): void {
  const ctx = getAudioContext();
  const master = getMasterGain();
  const now = ctx.currentTime;

  // Layer 1: Low-frequency thump (body of the shot)
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(150, now);
  osc1.frequency.exponentialRampToValueAtTime(30, now + 0.15);
  gain1.gain.setValueAtTime(0.8, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc1.connect(gain1);
  gain1.connect(master);
  osc1.start(now);
  osc1.stop(now + 0.2);

  // Layer 2: Mid-frequency crack (snap)
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "sawtooth";
  osc2.frequency.setValueAtTime(800, now);
  osc2.frequency.exponentialRampToValueAtTime(100, now + 0.08);
  gain2.gain.setValueAtTime(0.4, now);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  osc2.connect(gain2);
  gain2.connect(master);
  osc2.start(now);
  osc2.stop(now + 0.1);

  // Layer 3: Noise burst (explosion texture)
  const noiseBuffer = createNoiseBuffer(ctx, 0.15);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.6, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  // Bandpass filter for more realistic noise
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2000;
  filter.Q.value = 0.8;
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(now);
  noise.stop(now + 0.15);

  // Layer 4: Distortion/click for impact
  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = "square";
  osc3.frequency.setValueAtTime(2000, now);
  osc3.frequency.exponentialRampToValueAtTime(200, now + 0.03);
  gain3.gain.setValueAtTime(0.3, now);
  gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  osc3.connect(gain3);
  gain3.connect(master);
  osc3.start(now);
  osc3.stop(now + 0.04);
}

// HIT CONFIRMATION: satisfying metallic ping + crunch
export function playHit(): void {
  const ctx = getAudioContext();
  const master = getMasterGain();
  const now = ctx.currentTime;

  // Metallic ping
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1200, now);
  osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + 0.2);

  // Impact crunch
  const noiseBuffer = createNoiseBuffer(ctx, 0.08);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.25, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 3000;
  noise.connect(hp);
  hp.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(now);
  noise.stop(now + 0.08);
}

// MISS: subtle woosh
export function playMiss(): void {
  const ctx = getAudioContext();
  const master = getMasterGain();
  const now = ctx.currentTime;

  const noiseBuffer = createNoiseBuffer(ctx, 0.1);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(4000, now);
  bp.frequency.exponentialRampToValueAtTime(1000, now + 0.1);
  bp.Q.value = 1.5;
  noise.connect(bp);
  bp.connect(gain);
  gain.connect(master);
  noise.start(now);
  noise.stop(now + 0.1);
}

// COMBO: ascending tones for streak milestones
export function playCombo(streakLevel: number): void {
  const ctx = getAudioContext();
  const master = getMasterGain();
  const now = ctx.currentTime;

  const baseFreq = 400 + streakLevel * 100;
  const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const noteStart = now + i * 0.06;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(0.2, noteStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.15);
    osc.connect(gain);
    gain.connect(master);
    osc.start(noteStart);
    osc.stop(noteStart + 0.15);
  });
}

// GAME OVER: descending dramatic sting
export function playGameOver(): void {
  const ctx = getAudioContext();
  const master = getMasterGain();
  const now = ctx.currentTime;

  const notes = [600, 500, 350, 200];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const noteStart = now + i * 0.2;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(0.25, noteStart + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.4);
    osc.connect(gain);
    gain.connect(master);
    osc.start(noteStart);
    osc.stop(noteStart + 0.4);
  });
}

export function resumeAudioContext(): void {
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}
