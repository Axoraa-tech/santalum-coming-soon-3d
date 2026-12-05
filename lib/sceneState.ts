// Mutable state shared between the DOM (scroll, buttons) and the WebGL scene.
// Kept outside React so scroll updates never trigger re-renders.

export type Pose = {
  x: number;
  y: number;
  scale: number;
  tilt: number;
  /** optional vertical position on phones/portrait tablets, as a fraction of screen height from centre (+ is up) */
  my?: number;
};
export type Product = "bracelet" | "ring" | "earrings" | "box" | "none";
/** What the Sanskrit inscription does in a section: a halo round the bracelet, a border round the screen, or nothing. */
export type RingMode = "halo" | "frame" | "off";

/**
 * One stop on the scroll path. The piece rests in its pose while the scroll position is
 * between `from` and `to`, and travels to the next stop in the gap between stops.
 */
export type Anchor = { from: number; to: number; pose: Pose; product: Product; ring: RingMode; id: string };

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
  /** the bracelet on screen (CSS px), written by the scene for the inscription ring */
  screen: { x: 0, y: 0, r: 0, visible: 0 },
  /** 0 = halo, 1 = border, and how visible the inscription is (0..1); eased by the scene */
  ring: { frame: 0, show: 0 },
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
