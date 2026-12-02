"use client";

// The other pieces in the collection. Each uses the same physically based sandalwood
// (so Red ↔ Classic switches everywhere at once) with gold findings.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sceneState } from "@/lib/sceneState";
import { createGoldMaterial, createVelvetMaterial, createWoodMaterial } from "./woodMaterial";

const damp = THREE.MathUtils.damp;

function useIdle() {
  return (t: number, amp: number, speed = 1) => (sceneState.reducedMotion ? 0 : Math.sin(t * speed) * amp);
}

/* ---------------------------------------------------------------- Necklace */

/** A carved sandalwood drop pendant on a fine gold chain, with small beads either side. */
export function Necklace() {
  const ref = useRef<THREE.Group>(null);
  const idle = useIdle();
  const gold = useMemo(() => createGoldMaterial(), []);
  const wood = useMemo(() => createWoodMaterial({ scale: 2.3, offset: new THREE.Vector3(3, 11, -4) }), []);
  const beadWood = useMemo(() => createWoodMaterial({ scale: 6, offset: new THREE.Vector3(-8, 2, 5) }), []);

  const pendant = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const H = 1.35;
    for (let i = 0; i <= 48; i++) {
      const t = i / 48; // 0 bottom → 1 top
      const r = 0.48 * Math.pow(Math.sin(Math.PI * t), 0.85) * (1 - 0.62 * t) + 0.001;
      pts.push(new THREE.Vector2(r, t * H - H / 2));
    }
    const g = new THREE.LatheGeometry(pts, 96);
    g.computeVertexNormals();
    return g;
  }, []);

  const { chain, beads } = useMemo(() => {
    const top = 0.72;
    const side = (dir: number) =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, top + 0.1, 0),
        new THREE.Vector3(dir * 0.3, top + 0.55, -0.04),
        new THREE.Vector3(dir * 0.78, top + 1.5, -0.12),
        new THREE.Vector3(dir * 1.1, top + 2.7, -0.2),
        new THREE.Vector3(dir * 1.25, top + 4.0, -0.25),
      ]);
    const curves = [side(-1), side(1)];
    const chain = curves.map((c) => new THREE.TubeGeometry(c, 160, 0.016, 10, false));
    const beads: THREE.Vector3[] = [];
    curves.forEach((c) => [0.12, 0.2, 0.28, 0.36].forEach((u) => beads.push(c.getPointAt(u))));
    return { chain, beads };
  }, []);

  const beadGeo = useMemo(() => new THREE.SphereGeometry(0.075, 40, 28), []);

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.rotation.y = damp(g.rotation.y, -0.35 + sceneState.pointer.x * 0.3 + idle(t, 0.25, 0.4), 2, dt);
    g.rotation.z = idle(t, 0.04, 0.9);
    g.rotation.x = damp(g.rotation.x, 0.1 + sceneState.pointer.y * 0.08, 2, dt);
  });

  return (
    <group ref={ref} position={[0, -0.6, 0]} scale={1.25}>
      <mesh geometry={pendant} material={wood} scale={[1, 1, 0.5]} />
      {/* gold cap and bail */}
      <mesh material={gold} position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.035, 0.07, 0.1, 32]} />
      </mesh>
      <mesh material={gold} position={[0, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.07, 0.018, 16, 48]} />
      </mesh>
      {chain.map((geo, i) => (
        <mesh key={i} geometry={geo} material={gold} />
      ))}
      {beads.map((p, i) => (
        <mesh key={i} geometry={beadGeo} material={beadWood} position={p} />
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------- Ring */

/** A comfort-fit sandalwood band with a gold inlay and a polished gold liner. */
export function Ring() {
  const ref = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const idle = useIdle();
  const gold = useMemo(() => createGoldMaterial(), []);
  const wood = useMemo(() => createWoodMaterial({ scale: 3.2, offset: new THREE.Vector3(5, -3, 2) }), []);
  const liner = useMemo(() => {
    const m = createGoldMaterial();
    m.side = THREE.DoubleSide;
    return m;
  }, []);

  const band = useMemo(() => {
    const inner = 0.62;
    const outer = 0.82;
    const half = 0.27;
    const pts: THREE.Vector2[] = [];
    // outer domed face, bottom → top
    for (let i = 0; i <= 24; i++) {
      const y = -half + (i / 24) * half * 2;
      const dome = Math.cos((y / half) * (Math.PI / 2)) * 0.035;
      pts.push(new THREE.Vector2(outer - 0.035 + dome, y));
    }
    // inner face, top → bottom (hidden behind the gold liner)
    pts.push(new THREE.Vector2(inner, half));
    pts.push(new THREE.Vector2(inner, -half));
    pts.push(pts[0].clone());
    const g = new THREE.LatheGeometry(pts, 160);
    g.computeVertexNormals();
    return g;
  }, []);

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g || !spin.current) return;
    const t = state.clock.elapsedTime;
    if (!sceneState.reducedMotion) spin.current.rotation.y += dt * 0.35;
    g.rotation.x = damp(g.rotation.x, 1.05 + sceneState.pointer.y * 0.12 + idle(t, 0.06, 0.5), 2, dt);
    g.rotation.z = damp(g.rotation.z, -0.35 + sceneState.pointer.x * 0.15, 2, dt);
  });

  return (
    <group ref={ref} scale={1.65}>
      <group ref={spin}>
        <mesh geometry={band} material={wood} />
        {/* inlay runs around the band (torus laid in the ring's plane) */}
        <mesh material={gold} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.822, 0.022, 20, 160]} />
        </mesh>
        {/* polished gold liner, seen from inside the ring */}
        <mesh material={liner}>
          <cylinderGeometry args={[0.615, 0.615, 0.54, 128, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- Earrings */

function Earring({ phase, gold, wood }: { phase: number; gold: THREE.Material; wood: THREE.Material }) {
  const ref = useRef<THREE.Group>(null);
  const hook = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.5, 0),
      new THREE.Vector3(0, 0.82, 0),
      new THREE.Vector3(0.08, 1.06, 0),
      new THREE.Vector3(0.26, 1.1, 0),
      new THREE.Vector3(0.36, 0.95, 0),
      new THREE.Vector3(0.34, 0.74, 0),
    ]);
    return new THREE.TubeGeometry(c, 80, 0.014, 10, false);
  }, []);
  useFrame((state) => {
    if (!ref.current || sceneState.reducedMotion) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 1.3 + phase) * 0.07;
    ref.current.rotation.y = Math.sin(t * 0.6 + phase) * 0.5;
  });
  return (
    // pivot at the hook so the drop swings like a real earring
    <group ref={ref} position={[0, 1.0, 0]}>
      <group position={[0, -1.0, 0]}>
        <mesh geometry={hook} material={gold} />
        <mesh material={gold} position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.045, 24, 16]} />
        </mesh>
        <mesh material={gold} position={[0, 0.43, 0]}>
          <cylinderGeometry args={[0.04, 0.11, 0.08, 32]} />
        </mesh>
        <mesh material={wood} position={[0, 0.05, 0]} scale={[1, 1.45, 1]}>
          <sphereGeometry args={[0.24, 64, 48]} />
        </mesh>
        <mesh material={gold} position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.035, 20, 14]} />
        </mesh>
      </group>
    </group>
  );
}

/** A pair of sandalwood drop earrings on gold hooks. */
export function Earrings() {
  const ref = useRef<THREE.Group>(null);
  const gold = useMemo(() => createGoldMaterial(), []);
  const woodA = useMemo(() => createWoodMaterial({ scale: 3.6, offset: new THREE.Vector3(1, 4, 7) }), []);
  const woodB = useMemo(() => createWoodMaterial({ scale: 3.6, offset: new THREE.Vector3(-6, 9, 2) }), []);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = damp(g.rotation.y, -0.25 + sceneState.pointer.x * 0.35, 2, dt);
    g.rotation.x = damp(g.rotation.x, 0.08 + sceneState.pointer.y * 0.1, 2, dt);
  });
  return (
    <group ref={ref} scale={1.55} position={[0, -0.35, 0]}>
      <group position={[-0.5, 0, 0.1]}>
        <Earring phase={0} gold={gold} wood={woodA} />
      </group>
      <group position={[0.5, 0.12, -0.1]}>
        <Earring phase={1.7} gold={gold} wood={woodB} />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- Keepsake box */

/**
 * The sandalwood keepsake box from the packaging concept: velvet lining, brass hinges and
 * inlay. The lid opens when the box comes into view to reveal beads resting inside.
 */
export function KeepsakeBox({ presence }: { presence: React.RefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const gold = useMemo(() => createGoldMaterial(), []);
  const velvet = useMemo(() => createVelvetMaterial(), []);
  const wood = useMemo(() => createWoodMaterial({ scale: 1.7, offset: new THREE.Vector3(2, 6, 3) }), []);
  const lidWood = useMemo(() => createWoodMaterial({ scale: 1.7, offset: new THREE.Vector3(2, 6.4, 3.6) }), []);
  const beadWood = useMemo(() => createWoodMaterial({ scale: 5, offset: new THREE.Vector3(4, 1, -2) }), []);

  // geometry is built with its long side on local Y so the grain runs along the box
  const W = 2.0;
  const H = 0.72;
  const D = 1.35;
  const LH = 0.24;
  const baseGeo = useMemo(() => new RoundedBoxGeometry(H, W, D, 4, 0.05), []);
  const lidGeo = useMemo(() => new RoundedBoxGeometry(LH, W, D, 4, 0.05), []);
  const beadGeo = useMemo(() => new THREE.SphereGeometry(0.1, 32, 24), []);
  const beads = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI * 0.9 + Math.PI * 0.05;
        return new THREE.Vector3(Math.cos(a) * 0.55, H / 2 + 0.1, Math.sin(a) * 0.32 - 0.05);
      }),
    [],
  );

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g || !lid.current) return;
    const t = state.clock.elapsedTime;
    const open = (presence.current ?? 0) > 0.6 ? 1.15 + (sceneState.reducedMotion ? 0 : Math.sin(t * 0.6) * 0.05) : 0;
    lid.current.rotation.x = damp(lid.current.rotation.x, -open, 2.2, dt);
    g.rotation.y = damp(g.rotation.y, -0.55 + sceneState.pointer.x * 0.3, 2, dt);
    g.rotation.x = damp(g.rotation.x, 0.42 + sceneState.pointer.y * 0.08, 2, dt);
  });

  return (
    <group ref={ref} scale={1.15} position={[0, -0.25, 0]}>
      <mesh geometry={baseGeo} material={wood} rotation={[0, 0, Math.PI / 2]} />
      {/* velvet lining */}
      <mesh material={velvet} position={[0, H / 2 + 0.004, 0]}>
        <boxGeometry args={[W - 0.16, 0.01, D - 0.16]} />
      </mesh>
      {/* beads resting inside */}
      {beads.map((p, i) => (
        <mesh key={i} geometry={beadGeo} material={beadWood} position={p} />
      ))}
      {/* brass hinges */}
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} material={gold} position={[x, H / 2, -D / 2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.22, 20]} />
        </mesh>
      ))}
      {/* lid hinged at the back edge */}
      <group ref={lid} position={[0, H / 2, -D / 2]}>
        <group position={[0, LH / 2 + 0.005, D / 2]}>
          <mesh geometry={lidGeo} material={lidWood} rotation={[0, 0, Math.PI / 2]} />
          <mesh material={velvet} position={[0, -LH / 2 - 0.004, 0]}>
            <boxGeometry args={[W - 0.16, 0.01, D - 0.16]} />
          </mesh>
          {/* brass inlay band and seal on the lid */}
          <mesh material={gold} position={[0, LH / 2 + 0.003, 0]}>
            <boxGeometry args={[W - 0.02, 0.008, 0.05]} />
          </mesh>
          <mesh material={gold} position={[0, LH / 2 + 0.008, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.014, 48]} />
          </mesh>
        </group>
      </group>
      {/* front clasp */}
      <mesh material={gold} position={[0, H / 2 - 0.06, D / 2 + 0.01]}>
        <boxGeometry args={[0.16, 0.12, 0.02]} />
      </mesh>
    </group>
  );
}
