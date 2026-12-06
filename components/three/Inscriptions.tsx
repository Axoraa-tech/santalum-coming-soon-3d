"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { sceneState } from "@/lib/sceneState";

/**
 * Classical Sanskrit lines about sandalwood, set as two faint rings of Devanagari that turn
 * slowly in opposite directions behind the 3D piece, like a halo of inscriptions. They live
 * inside the piece's group, so they travel and scale with it through every section. No deities.
 */
const LINES = {
  // "Sandalwood is cool in the world; the moon is cooler still than sandalwood."
  cool: "चन्दनं शीतलं लोके चन्दनादपि चन्द्रमाः",
  // "Cooler than both the moon and sandalwood is the company of the good."
  company: "चन्द्रचन्दनयोर्मध्ये शीतला साधुसङ्गतिः",
  // "Rubbed again and again, sandalwood remains fragrant."
  rubbed: "घृष्टं घृष्टं पुनरपि पुनश्चन्दनं चारुगन्धम्",
  // "Gandhasāra": the essence of fragrance, a classical name for sandalwood.
  essence: "गन्धसारः",
  // "Malayaja": born of the Malaya hills.
  malaya: "मलयजम्",
  red: "रक्तचन्दनम्", // red sandalwood (red sanders)
  white: "श्वेतचन्दनम्", // white (classic) sandalwood
};

// One ring of words just outside the beads (the 108-bead mala's radius is 1.8 in its own units).
const RINGS = [
  { r: 2.4, band: 0.36, speed: -0.06, text: [LINES.cool, LINES.essence, LINES.company, LINES.white, LINES.rubbed, LINES.malaya] },
];

// drawn in white and tinted by the material, so the ring follows the wood on screen
const INK = "#ffffff";
const OPACITY = 0.6;
const TINT_CLASSIC = new THREE.Color("#8a5a26");
const TINT_RED = new THREE.Color("#93281b");
const FONT = '"Tiro Devanagari Sanskrit", "Noto Serif Devanagari", serif';

/** A flat ring facing the viewer (XY plane); the texture runs around it, letters upright outward. */
function ringGeometry(r: number, band: number, segments = 256) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // Reads left to right across the top of the ring.
    const u = 1 - i / segments;
    pos.push(c * (r - band / 2), s * (r - band / 2), 0, c * (r + band / 2), s * (r + band / 2), 0);
    uv.push(u, 0, u, 1);
    if (i < segments) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); // faces the camera (+z)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

async function ringTexture(r: number, band: number, parts: string[]) {
  const W = 8192;
  const H = Math.max(48, Math.round(W / ((Math.PI * 2 * r) / band)));
  let px = Math.round(H * 0.6);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const setFont = async () => {
    const font = `400 ${px}px ${FONT}`;
    try {
      await document.fonts.load(font, "चन्दनम्");
    } catch {
      /* fall back to whatever the system has */
    }
    ctx.font = font;
  };
  await setFont();
  // The verses fill the whole circle once, evenly spaced, with a ॥ between each line.
  const minGap = px * 1.6;
  let widths = parts.map((t) => ctx.measureText(t).width);
  let total = widths.reduce((x, y) => x + y, 0);
  if (total + minGap * parts.length > W) {
    px = Math.floor(px * (W / (total + minGap * parts.length)) * 0.98);
    await setFont();
    widths = parts.map((t) => ctx.measureText(t).width);
    total = widths.reduce((x, y) => x + y, 0);
  }
  const gap = (W - total) / parts.length;
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  let x = gap / 2;
  parts.forEach((t, i) => {
    ctx.fillText(t, x, H * 0.55);
    x += widths[i];
    ctx.textAlign = "center";
    ctx.fillText("॥", x + gap / 2, H * 0.55);
    ctx.textAlign = "left";
    x += gap;
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

type Ring = { geo: THREE.BufferGeometry; tex: THREE.CanvasTexture; speed: number };

export function Inscriptions({ presence }: { presence: () => number }) {
  const group = useRef<THREE.Group>(null);
  const [rings, setRings] = useState<Ring[] | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all(
      RINGS.map(async (f) => ({ geo: ringGeometry(f.r, f.band), tex: await ringTexture(f.r, f.band, f.text), speed: f.speed })),
    ).then((r) => {
      if (alive) setRings(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(
    () => () =>
      rings?.forEach((r) => {
        r.geo.dispose();
        r.tex.dispose();
      }),
    [rings],
  );

  useFrame((state, delta) => {
    const g = group.current;
    if (!g || !rings) return;
    // Round pieces only: the halo spins in and grows as the bracelet or band arrives,
    // and spins away as it leaves.
    const v = presence();
    g.visible = v > 0.01;
    if (!g.visible) return;
    const ease = 1 - Math.pow(1 - v, 3);
    g.scale.setScalar(0.8 + 0.2 * ease);
    const fade = Math.min(1, state.clock.elapsedTime / 3);
    g.children.forEach((m, i) => {
      const spinUp = (1 - ease) * 1.6 * Math.sign(rings[i].speed);
      if (!sceneState.reducedMotion) m.rotation.z += delta * (rings[i].speed + spinUp);
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = OPACITY * fade * ease;
      mat.color.lerpColors(TINT_RED, TINT_CLASSIC, sceneState.mix);
    });
  });

  if (!rings) return null;
  return (
    <group ref={group}>
      {rings.map((r, i) => (
        <mesh key={i} geometry={r.geo} renderOrder={-1}>
          <meshBasicMaterial map={r.tex} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
