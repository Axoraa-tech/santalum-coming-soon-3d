// Mutable state shared between the DOM (scroll, buttons) and the WebGL scene.
// Kept outside React so scroll updates never trigger re-renders.

export type Pose = {
  x: number;
  y: number;
  scale: number;
  tilt: number;
  /** optional vertical position on phones/portrait tablets, as a fraction of screen height from centre (+ is up) */
  my?: number;
  /** optional scale on phones/portrait tablets, used instead of `scale` there */
  ms?: number;
};
/** Beads on the wrist mala: 27, a traditional quarter of the 108-bead japa mala. */
export const MALA_BEADS = 27;

export type Product = "bracelet" | "ring" | "earrings" | "box" | "none";

/**
 * One stop on the scroll path. The piece rests in its pose while the scroll position is
 * between `from` and `to`, and travels to the next stop in the gap between stops.
 */
export type Anchor = { from: number; to: number; pose: Pose; product: Product; id: string };

export const sceneState = {
  /** 0 = red sanders wood, 1 = classic sandalwood (what the scene eases towards) */
  targetMix: 1,
  /** eased value, written by the scene each frame */
  mix: 1,
  /** scroll stops, measured from the page (see Experience) */
  anchors: [] as Anchor[],
  /** current scroll position in px */
  scroll: 0,
  /** overall page scroll progress 0..1 */
  progress: 0,
  /** scroll velocity, used for a subtle spin boost */
  velocity: 0,
  pointer: { x: 0, y: 0 },
  reducedMotion: false,
  /** where the piece is in the world, written by the scene each frame; the camera frames it */
  focus: { x: 2.1, y: -4, z: 0 },
  /** the piece on screen (CSS px): centre, radius, and whether one is showing; used to soften it behind text */
  screen: { x: 0, y: 0, r: 0, on: 0 },
  /** the wrist mala being threaded (written by the scene): beads landed so far, whether it has begun, whether it is complete */
  mala: { count: 0, started: false, done: false },
  /**
   * The "born of light" threading sequence, played once as the mala first rises into view
   * (written by the scene): phase is what is happening, spark is how far round the light has run
   * (0..2π), weight eases the camera's choreography in and out, tie rises as the knot is tied, and
   * hold (0..1) keeps the mala in its intro place while it plays, with the text veiled beneath it.
   */
  story: { phase: "unborn" as "unborn" | "draw" | "tie" | "done", spark: 0, weight: 0, tie: 0, hold: 0 },
};

type WoodOptions = { origin?: { x: number; y: number }; source?: "user" | "auto" | "scroll" };
const listeners = new Set<(mix: number, opts: WoodOptions) => void>();

export function setWood(mix: number, opts: WoodOptions = {}) {
  sceneState.targetMix = mix;
  listeners.forEach((fn) => fn(mix, opts));
}

export function onWoodChange(fn: (mix: number, opts: WoodOptions) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * The one-time automatic preview of the other wood, for the switch's countdown: which wood comes
 * next, when (a performance.now() time) and how long the count runs. null when nothing is due.
 */
export type WoodPreview = { to: "white" | "red"; back: boolean; at: number; ms: number } | null;
const previewListeners = new Set<(p: WoodPreview) => void>();
let preview: WoodPreview = null;

export function setPreview(p: WoodPreview) {
  preview = p;
  previewListeners.forEach((fn) => fn(p));
}

export function onPreview(fn: (p: WoodPreview) => void) {
  previewListeners.add(fn);
  fn(preview);
  return () => {
    previewListeners.delete(fn);
  };
}

/** Scroll position → stop index and travel progress (0 while resting at a stop). */
export function locate(anchors: Anchor[], s: number) {
  if (!anchors.length) return { a: 0, b: 0, t: 0 };
  if (s <= anchors[0].to) return { a: 0, b: 0, t: 0 };
  for (let i = 0; i < anchors.length - 1; i++) {
    const A = anchors[i];
    const B = anchors[i + 1];
    if (s >= A.from && s <= A.to) return { a: i, b: i, t: 0 };
    if (s > A.to && s < B.from) return { a: i, b: i + 1, t: (s - A.to) / Math.max(1, B.from - A.to) };
  }
  const last = anchors.length - 1;
  return { a: last, b: last, t: 0 };
}
