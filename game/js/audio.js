// Tiny WebAudio synth: every sound is generated, no audio files, no network.
let context = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, seconds, type = "sine", volume = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start); osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, volume = 0.12, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 900;
  const gain = ctx.createGain(); gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

export const sounds = {
  cardPlay() { noiseBurst(0.14, 0.08); tone(520, 0.12, "triangle", 0.08, 760); },
  hit() { noiseBurst(0.16, 0.16); tone(140, 0.18, "square", 0.10, 70); },
  hurt() { tone(220, 0.22, "sawtooth", 0.10, 110); },
  block() { tone(340, 0.14, "triangle", 0.12, 300); tone(680, 0.10, "sine", 0.07); },
  poison() { tone(900, 0.2, "sine", 0.08, 420); },
  heal() { tone(660, 0.16, "sine", 0.10); tone(880, 0.2, "sine", 0.10, null, 0.1); },
  coin() { tone(1180, 0.09, "square", 0.06); tone(1560, 0.14, "square", 0.06, null, 0.07); },
  draw() { noiseBurst(0.07, 0.045); },
  turn() { tone(440, 0.12, "triangle", 0.09); tone(587, 0.14, "triangle", 0.09, null, 0.09); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, "triangle", 0.13, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.12, null, i * 0.17)); },
  click() { tone(700, 0.06, "triangle", 0.06); },
};
