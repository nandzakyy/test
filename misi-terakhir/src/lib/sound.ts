import { useStore } from "./store";

let ctx: AudioContext | undefined;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !useStore.getState().sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noise(at: number, dur: number, freq: number, to: number, gain: number, type: BiquadFilterType = "bandpass") {
  const c = audio();
  if (!c) return;
  const buf = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  const t = c.currentTime + at;
  src.buffer = buf;
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

function tone(at: number, dur: number, freq: number, gain: number, type: OscillatorType = "sine", to = freq) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** All effects are synthesised, so there are no audio files to download. */
export const sfx = {
  flick: () => noise(0, 0.05, 3000, 1500, 0.12),
  stamp: () => { tone(0, 0.16, 130, 0.5, "sine", 50); noise(0, 0.07, 900, 200, 0.3); },
  tear: () => { for (let i = 0; i < 9; i++) noise(i * 0.045, 0.09, 2400 + i * 350, 5200, 0.22, "highpass"); },
  drawer: () => { noise(0, 0.4, 180, 420, 0.4); tone(0.36, 0.1, 95, 0.4, "triangle", 60); },
  wrong: () => { tone(0, 0.14, 180, 0.16, "triangle", 150); tone(0.16, 0.2, 140, 0.16, "triangle", 110); },
  right: () => [523, 659, 784].forEach((f, i) => tone(i * 0.09, 0.45, f, 0.14, "triangle")),
  shutter: () => { noise(0, 0.03, 4000, 2000, 0.3); noise(0.08, 0.04, 2500, 1200, 0.25); },
  drumroll: (secs: number) => {
    for (let t = 0; t < secs; t += 0.05) noise(t, 0.06, 320, 160, 0.05 + (t / secs) * 0.2, "lowpass");
  },
  fanfare: () => {
    [392, 523, 659, 784].forEach((f, i) => tone(i * 0.13, i === 3 ? 1.3 : 0.3, f, 0.13, "sawtooth"));
    noise(0.4, 1.6, 7000, 3000, 0.1, "highpass");
  },
  bell: (n = 1) => {
    for (let i = 0; i < n; i++) [220, 554, 880].forEach((f, k) => tone(i * 1.3, 2.6, f, 0.2 / (k + 1)));
  },
};
