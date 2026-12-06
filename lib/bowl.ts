/**
 * A Tibetan singing bowl, synthesised with Web Audio (no audio files to load).
 * A struck bowl is a handful of inharmonic partials, each a pair of slightly detuned sines
 * that beat slowly and decay over many seconds, heard through a soft room. Under it a very
 * quiet drone keeps the space alive between strikes, and the bowl rings again now and then.
 *
 * Browsers only allow sound after a tap, click or key press, so nothing plays until then
 * (see SoundToggle). Everything here is a no-op until sound is on.
 */

type Bowl = {
  ctx: AudioContext;
  out: GainNode;
  room: ConvolverNode;
  timer: number;
};

let bowl: Bowl | null = null;
let enabled = false;
let lastStrike = -1e9;
const listeners = new Set<(on: boolean) => void>();

// Partial ratios measured from real bowls, with relative level and decay (s).
const PARTIALS: [number, number, number][] = [
  [1, 1, 11],
  [2.76, 0.55, 8],
  [5.22, 0.28, 5],
  [8.43, 0.12, 3],
  [12.3, 0.05, 1.8],
];

/** Gain the bowl rings at once sound is on. */
const LEVEL = 0.9;

function roomImpulse(ctx: AudioContext, seconds = 4.5) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  return buf;
}

function create(): Bowl | null {
  const AC: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);

  const room = ctx.createConvolver();
  room.buffer = roomImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  room.connect(wet).connect(out);

  // Drone: low sines a fifth and an octave apart, each breathing very slowly.
  const drone = ctx.createGain();
  drone.gain.value = 0.018;
  drone.connect(out);
  drone.connect(room);
  for (const [f, detune] of [
    [110, 0],
    [165, 3],
    [220, -4],
  ]) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.value = f === 110 ? 1 : 0.35;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05 + Math.random() * 0.05;
    const depth = ctx.createGain();
    depth.gain.value = 0.25;
    lfo.connect(depth).connect(g.gain);
    o.connect(g).connect(drone);
    o.start();
    lfo.start();
  }
  return { ctx, out, room, timer: 0 };
}

/**
 * Strike the bowl. `force` 0..1 sets loudness; `pitch` shifts the base note (1 = G3).
 * Strikes closer together than `gap` seconds are dropped, so events never pile up.
 */
export function strike(force = 0.8, pitch = 1, gap = 0.6) {
  if (!enabled || !bowl) return;
  const { ctx, out, room } = bowl;
  const now = ctx.currentTime;
  if (now - lastStrike < gap) return;
  lastStrike = now;
  const base = 196 * pitch; // G3: warm, not shrill
  const strikeGain = ctx.createGain();
  strikeGain.gain.value = 0.16 * force;
  strikeGain.connect(out);
  strikeGain.connect(room);

  for (const [ratio, level, decay] of PARTIALS) {
    for (const beat of [-0.6, 0.7]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = base * ratio + beat * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(level * 0.5, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      o.connect(g).connect(strikeGain);
      o.start(now);
      o.stop(now + decay + 0.1);
    }
  }
  // The soft felt of the mallet: a short filtered tap.
  const n = ctx.createBufferSource();
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  n.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  const ng = ctx.createGain();
  ng.gain.value = 0.25 * force;
  n.connect(lp).connect(ng).connect(strikeGain);
  n.start(now);
}

/** Now and then the bowl rings softly on its own, so the page breathes between moments. */
function schedule() {
  if (!bowl) return;
  window.clearTimeout(bowl.timer);
  bowl.timer = window.setTimeout(() => {
    if (!document.hidden) strike(0.45, Math.random() > 0.5 ? 1 : 0.75, 6);
    schedule();
  }, 14000 + Math.random() * 8000);
}

/** Turn sound on or off. Turning it on must happen inside a tap, click or key press. */
export function setSound(on: boolean) {
  if (on === enabled) return;
  if (on) {
    bowl ??= create();
    if (!bowl) return; // no Web Audio here
    enabled = true;
    const { ctx, out } = bowl;
    void ctx.resume();
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(document.hidden ? 0 : LEVEL, ctx.currentTime, 0.6);
    strike(0.7);
    schedule();
  } else {
    enabled = false;
    if (bowl) {
      const { ctx, out } = bowl;
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      window.clearTimeout(bowl.timer);
    }
  }
  listeners.forEach((l) => l(enabled));
}

/** Fade out while the tab is hidden, and back in when it returns. */
export function onVisibility() {
  if (!bowl || !enabled) return;
  const { ctx, out } = bowl;
  if (!document.hidden) void ctx.resume();
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(document.hidden ? 0 : LEVEL, ctx.currentTime, document.hidden ? 0.2 : 0.6);
}

export const soundOn = () => enabled;

export function onSound(l: (on: boolean) => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
