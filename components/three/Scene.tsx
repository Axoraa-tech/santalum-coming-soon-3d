"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sceneState } from "@/lib/sceneState";
import { createGoldMaterial, createWoodMaterial } from "./woodMaterial";

const damp = THREE.MathUtils.damp;

/** A turned billet of heartwood: a cylinder with softened, hand-finished edges. */
function useBilletGeometry() {
  return useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const R = 1;
    const H = 1.25;
    const bevel = 0.09;
    pts.push(new THREE.Vector2(0, -H));
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      pts.push(new THREE.Vector2(R - bevel + Math.sin(a) * bevel, -H + bevel - Math.cos(a) * bevel));
    }
    // a faint waist, as if turned on a lathe
    for (let i = 1; i < 24; i++) {
      const t = i / 24;
      const y = -H + bevel + t * (2 * H - 2 * bevel);
      pts.push(new THREE.Vector2(R - Math.sin(t * Math.PI) * 0.035, y));
    }
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      pts.push(new THREE.Vector2(R - bevel + Math.cos(a) * bevel, H - bevel + Math.sin(a) * bevel));
    }
    pts.push(new THREE.Vector2(0, H));
    const g = new THREE.LatheGeometry(pts, 160);
    g.computeVertexNormals();
    return g;
  }, []);
}

/** Twenty-one beads — a quiet nod to a mala and to a numbered edition. */
function Beads({ count = 21 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(0.15, 40, 28), []);
  const spacer = useMemo(() => new THREE.SphereGeometry(0.075, 32, 20), []);
  const gold = useMemo(() => createGoldMaterial(), []);
  const mats = useMemo(
    () =>
      Array.from({ length: count }, (_, i) =>
        createWoodMaterial({
          offset: new THREE.Vector3(Math.sin(i * 12.9) * 3, i * 0.73, Math.cos(i * 7.1) * 3),
          scale: 2.2,
          rings: 6,
        }),
      ),
    [count],
  );

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const speed = sceneState.reducedMotion ? 0 : 0.12 + Math.min(Math.abs(sceneState.velocity), 3) * 0.08;
    g.rotation.y += dt * speed;
    mats.forEach((m) => (m.uniforms.uMix.value = sceneState.mix));
    gold.uniforms.uMix.value = sceneState.mix;
    g.children.forEach((c, i) => {
      c.position.y = Math.sin(state.clock.elapsedTime * 0.8 + i * 0.6) * 0.05;
    });
  });

  return (
    <group ref={group} rotation={[0.42, 0, -0.18]}>
      {mats.map((m, i) => {
        const a = (i / count) * Math.PI * 2;
        const b = ((i + 0.5) / count) * Math.PI * 2;
        return (
          <group key={i}>
            <mesh geometry={geo} material={m} position={[Math.cos(a) * 1.85, 0, Math.sin(a) * 1.85]} />
            {/* a gold spacer after every seventh bead, like a mala's marker beads */}
            {i % 7 === 6 && <mesh geometry={spacer} material={gold} position={[Math.cos(b) * 1.85, 0, Math.sin(b) * 1.85]} />}
          </group>
        );
      })}
    </group>
  );
}

/** Particles: crimson pigment dust for red; rising, drifting aroma motes for white. */
function Motes({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 5;
      seed[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uMix: { value: 0 }, uPixel: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uMix; uniform float uPixel;
        attribute float aSeed; varying float vA; varying float vSeed;
        void main(){
          vec3 p = position;
          float rise = mix(0.05, 0.32, uMix);
          p.y = mod(p.y + 3.5 + uTime * rise * (0.5 + aSeed), 7.0) - 3.5;
          p.x += sin(uTime * 0.3 + aSeed * 40.0 + p.y * mix(0.4, 1.2, uMix)) * mix(0.12, 0.45, uMix);
          p.z += cos(uTime * 0.25 + aSeed * 20.0) * 0.15;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float size = mix(1.6, 3.2, uMix) * (0.4 + aSeed);
          gl_PointSize = size * uPixel * (6.0 / -mv.z);
          vA = smoothstep(3.5, 2.2, abs(p.y)) * (0.35 + aSeed * 0.65);
          vSeed = aSeed;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uMix; varying float vA; varying float vSeed;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          vec3 red = mix(vec3(0.75, 0.2, 0.12), vec3(0.85, 0.55, 0.35), vSeed);
          vec3 white = mix(vec3(0.96, 0.88, 0.7), vec3(0.85, 0.7, 0.45), vSeed);
          gl_FragColor = vec4(mix(red, white, uMix), a * vA * mix(0.55, 0.4, uMix));
        }`,
    });
    return { geometry: g, material: m };
  }, [count]);

  const { gl } = useThree();
  useFrame((state) => {
    material.uniforms.uTime.value = sceneState.reducedMotion ? 0 : state.clock.elapsedTime;
    material.uniforms.uMix.value = sceneState.mix;
    material.uniforms.uPixel.value = gl.getPixelRatio() * 2.0;
  });
  return <points ref={ref} geometry={geometry} material={material} />;
}

function Heartwood() {
  const root = useRef<THREE.Group>(null);
  const billet = useRef<THREE.Mesh>(null);
  const geo = useBilletGeometry();
  const mat = useMemo(() => createWoodMaterial({ rings: 7.5 }), []);
  const gold = useMemo(() => createGoldMaterial(), []);
  const band = useMemo(() => new THREE.TorusGeometry(1.0, 0.035, 24, 160), []);
  const { viewport, size } = useThree();
  const mobile = size.width < 760;
  const intro = useRef(0);

  useFrame((state, dt) => {
    const s = sceneState;
    s.mix = damp(s.mix, s.targetMix, 2.4, dt);
    mat.uniforms.uMix.value = s.mix;
    gold.uniforms.uMix.value = s.mix;
    intro.current = damp(intro.current, 1, 1.4, dt);

    const g = root.current;
    const b = billet.current;
    if (!g || !b) return;

    // section pose (desktop poses are expressed in viewport-relative units)
    const unit = viewport.width / 8;
    const tx = mobile ? 0 : s.pose.x * unit;
    const ty = mobile ? 1.3 + s.pose.y * 0.3 : s.pose.y;
    const sc = (mobile ? 0.46 : 0.78) * s.pose.scale * (0.6 + intro.current * 0.4);
    g.position.x = damp(g.position.x, tx, 2.2, dt);
    g.position.y = damp(g.position.y, ty + (1 - intro.current) * -1.2, 2.2, dt);
    const cur = g.scale.x;
    g.scale.setScalar(damp(cur, sc, 2.2, dt));
    g.visible = g.scale.x > 0.01;

    const t = state.clock.elapsedTime;
    const still = s.reducedMotion;
    // spin + scroll influence + pointer parallax
    if (!still) b.rotation.y += dt * (0.18 + Math.min(Math.abs(s.velocity), 4) * 0.15);
    g.rotation.x = damp(g.rotation.x, s.pose.tilt + s.pointer.y * 0.12 + (still ? 0 : Math.sin(t * 0.4) * 0.04), 3, dt);
    g.rotation.z = damp(g.rotation.z, -0.28 + s.pointer.x * 0.1 + s.progress * 0.5, 3, dt);
  });

  return (
    <group ref={root} position={[3, -1, 0]} scale={0.6}>
      <mesh ref={billet} geometry={geo} material={mat}>
        {/* brass inlay bands, as on the keepsake boxes */}
        <mesh geometry={band} material={gold} position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.985, 0.985, 1]} />
        <mesh geometry={band} material={gold} position={[0, -0.72, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.985, 0.985, 1]} />
      </mesh>
      <Beads />
    </group>
  );
}

function Rig() {
  const { camera } = useThree();
  useFrame((_, dt) => {
    camera.position.x = damp(camera.position.x, sceneState.pointer.x * 0.25, 2, dt);
    camera.position.y = damp(camera.position.y, sceneState.pointer.y * 0.18, 2, dt);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const mobile = typeof window !== "undefined" && window.innerWidth < 760;
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      sceneState.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <Canvas
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ position: [0, 0, 7.2], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => onReady?.()}
    >
      <Rig />
      <Heartwood />
      <Motes count={mobile ? 260 : 700} />
    </Canvas>
  );
}
