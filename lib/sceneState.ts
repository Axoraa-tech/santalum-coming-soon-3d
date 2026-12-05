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
export type Product = "bracelet" | "necklace" | "ring" | "earrings" | "box" | "none";

export const sceneState = {
  /** 0 = red sanders heartwood, 1 = classic sandalwood (what the scene eases towards) */
  targetMix: 1,
  /** eased value, written by the scene each frame */
  mix: 1,
  /** where the object should sit for the current section */
  pose: { x: 2.1, y: 0, scale: 1, tilt: 0.35 } as Pose,
  /** which piece of jewellery is on show for the current section */
  product: "bracelet" as Product,
  /** overall page scroll progress 0..1 */
  progress: 0,
  /** scroll velocity, used for a subtle spin boost */
  velocity: 0,
  pointer: { x: 0, y: 0 },
  reducedMotion: false,
};

const listeners = new Set<(mix: number) => void>();

export function setWood(mix: number) {
  sceneState.targetMix = mix;
  listeners.forEach((fn) => fn(mix));
}

export function onWoodChange(fn: (mix: number) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
