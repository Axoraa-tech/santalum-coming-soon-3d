"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { sceneState } from "@/lib/sceneState";
import { createGoldMaterial, createSilkMaterial, createWoodMaterial, type WoodMaterial } from "./woodMaterial";

const damp = THREE.MathUtils.damp;

/** Soft studio lighting: a neutral room environment for reflections, plus warm key and rim lights. */
function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.7;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <directionalLight position={[4, 5, 6]} intensity={2.2} color="#ffe2bf" />
      <directionalLight position={[-6, 2, -4]} intensity={1.6} color="#ffd1a8" />
      <directionalLight position={[0, -4, 3]} intensity={0.25} color="#a0b4ff" />
    </>
  );
}

type Item = { kind: "bead" | "rondelle"; angle: number };

/**
 * A hand-turned sandalwood bracelet: 20 beads, three gold rondelles, and a gold
 * guru bead with a silk tassel. Beads are spaced by their real arc length so they sit
 * shoulder to shoulder, as on a strung bracelet.
 */
function Bracelet() {
  const group = useRef<THREE.Group>(null);
  const BEAD_R = 0.235;
  const ROND_W = 0.07;

  const { items, radius } = useMemo(() => {
    const seq: ("bead" | "rondelle")[] = [];
    for (let i = 0; i < 20; i++) {
      seq.push("bead");
      if (i === 5 || i === 12 || i === 19) seq.push("rondelle");
    }
    const len = (k: string) => (k === "bead" ? BEAD_R * 2 : ROND_W) + 0.012;
    const total = seq.reduce((s, k) => s + len(k), 0);
    let acc = 0;
    const out: Item[] = seq.map((k) => {
      const a = ((acc + len(k) / 2) / total) * Math.PI * 2 - Math.PI / 2;
      acc += len(k);
      return { kind: k, angle: a };
    });
    return { items: out, radius: total / (Math.PI * 2) };
  }, []);

  const beadGeo = useMemo(() => new THREE.SphereGeometry(BEAD_R, 96, 64), []);
  const rondGeo = useMemo(() => new THREE.TorusGeometry(0.1, 0.045, 32, 64), []);

  const woodMats = useMemo<WoodMaterial[]>(
    () =>
      items
        .filter((it) => it.kind === "bead")
        .map((_, i) =>
          createWoodMaterial({
            offset: new THREE.Vector3(Math.sin(i * 12.9) * 9, i * 3.7, Math.cos(i * 7.1) * 9),
            scale: 4.2,
          }),
        ),
    [items],
  );
  const gold = useMemo(() => createGoldMaterial(), []);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    woodMats.forEach((m) => (m.userData.uniforms.uMix.value = sceneState.mix));
    const speed = sceneState.reducedMotion ? 0 : 0.12 + Math.min(Math.abs(sceneState.velocity), 3) * 0.08;
    g.rotation.z -= dt * speed;
  });

  let b = 0;
  return (
    <group>
      <group ref={group}>
        {items.map((it, i) => {
          const x = Math.cos(it.angle) * radius;
          const y = Math.sin(it.angle) * radius;
          if (it.kind === "rondelle") {
            // hole axis follows the cord: torus Z → Y, then turn to the tangent
            return (
              <group key={i} position={[x, y, 0]} rotation={[0, 0, it.angle]}>
                <mesh geometry={rondGeo} material={gold} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]} />
              </group>
            );
          }
          // each bead's drill axis (Y) follows the cord, tangent to the circle
          return <mesh key={i} geometry={beadGeo} material={woodMats[b++]} position={[x, y, 0]} rotation={[0, 0, it.angle]} />;
        })}
      </group>
    </group>
  );
}

/** Single pendant: guru bead and silk tassel. Rendered separately so it hangs with gravity. */
function Tassel() {
  const gold = useMemo(() => createGoldMaterial(), []);
  const silk = useMemo(() => createSilkMaterial(), []);
  const silkRed = useMemo(() => new THREE.Color("#4a0f0c"), []);
  const silkClassic = useMemo(() => new THREE.Color("#8a5a1c"), []);
  useFrame(() => silk.color.lerpColors(silkRed, silkClassic, sceneState.mix));
  return (
    <group>
      <mesh material={gold}>
        <sphereGeometry args={[0.15, 64, 48]} />
      </mesh>
      <mesh material={gold} position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.8}>
        <torusGeometry args={[0.1, 0.045, 32, 64]} />
      </mesh>
      {/* gold cap wrapping the head of the tassel */}
      <mesh material={gold} position={[0, -0.32, 0]}>
        <cylinderGeometry args={[0.05, 0.065, 0.12, 48]} />
      </mesh>
      <TasselThreads material={silk} />
    </group>
  );
}

/** ~140 individual silk threads fanning out from the cap, each with a slight curl. */
function TasselThreads({ material }: { material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const COUNT = 140;
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.0065, 0.005, 0.78, 6, 8);
    g.translate(0, -0.39, 0); // pivot at the top
    // gentle outward curl toward the tips
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) + Math.pow(-y / 0.78, 2) * 0.03);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      const a = i * 2.399963; // golden angle
      const rr = 0.045 * Math.sqrt((i + 0.5) / COUNT);
      o.position.set(Math.cos(a) * rr, -0.37, Math.sin(a) * rr);
      const spread = 0.12 + (rr / 0.045) * 0.1 + Math.sin(i * 7.3) * 0.02;
      o.rotation.set(0, -a, 0);
      o.rotateZ(spread);
      o.scale.set(1, 0.88 + ((i * 37) % 11) / 60, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[geo, material, COUNT]} />;
}

/** Fine dust and rising aroma motes. */
function Motes({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
      seed[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uTime: { value: 0 }, uMix: { value: 0 }, uPixel: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uMix; uniform float uPixel;
        attribute float aSeed; varying float vA; varying float vSeed;
        void main(){
          vec3 p = position;
          float rise = mix(0.04, 0.22, uMix);
          p.y = mod(p.y + 3.5 + uTime * rise * (0.5 + aSeed), 7.0) - 3.5;
          p.x += sin(uTime * 0.3 + aSeed * 40.0 + p.y * mix(0.4, 1.1, uMix)) * mix(0.1, 0.35, uMix);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = mix(1.2, 2.2, uMix) * (0.4 + aSeed) * uPixel * (6.0 / -mv.z);
          vA = smoothstep(3.5, 2.0, abs(p.y)) * (0.25 + aSeed * 0.6);
          vSeed = aSeed;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uMix; varying float vA; varying float vSeed;
        void main(){
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          vec3 red = mix(vec3(0.8, 0.35, 0.22), vec3(0.95, 0.7, 0.5), vSeed);
          vec3 cls = mix(vec3(1.0, 0.9, 0.72), vec3(0.9, 0.75, 0.5), vSeed);
          gl_FragColor = vec4(mix(red, cls, uMix), a * vA * 0.35);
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
  return <points geometry={geometry} material={material} />;
}

function Piece() {
  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const tassel = useRef<THREE.Group>(null);
  const { viewport, size } = useThree();
  const mobile = size.width < 760;
  const intro = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const s = sceneState;
    s.mix = damp(s.mix, s.targetMix, 2.2, dt);
    intro.current = damp(intro.current, 1, 1.2, dt);

    const g = root.current;
    const t = tilt.current;
    if (!g || !t) return;

    const unit = viewport.width / 8;
    const tx = mobile ? 0 : s.pose.x * unit;
    const ty = mobile ? 1.12 + s.pose.y * 0.25 : s.pose.y;
    const sc = (mobile ? 0.36 : 0.66) * s.pose.scale * (0.7 + intro.current * 0.3);
    g.position.x = damp(g.position.x, tx, 2.2, dt);
    g.position.y = damp(g.position.y, ty + (1 - intro.current) * -0.8, 2.2, dt);
    g.scale.setScalar(damp(g.scale.x, sc, 2.2, dt));
    g.visible = g.scale.x > 0.01;

    const time = state.clock.elapsedTime;
    const still = s.reducedMotion;
    // the bracelet floats at an angle, turned toward the light
    t.rotation.x = damp(t.rotation.x, -1.0 + s.pose.tilt * 0.5 + s.pointer.y * 0.12 + (still ? 0 : Math.sin(time * 0.35) * 0.05), 2.5, dt);
    t.rotation.y = damp(t.rotation.y, 0.4 + s.pointer.x * 0.18 + s.progress * 1.0, 2.5, dt);
    t.rotation.z = damp(t.rotation.z, -0.2 + (still ? 0 : Math.sin(time * 0.27) * 0.04), 2.5, dt);

    // the tassel hangs from the front-lowest point of the ring and sways gently
    if (tassel.current) {
      t.updateMatrixWorld();
      tmp.set(0, -1.96, 0).applyMatrix4(t.matrix);
      tassel.current.position.copy(tmp);
      tassel.current.rotation.z = still ? 0 : Math.sin(time * 0.9) * 0.06 - s.velocity * 0.01;
      tassel.current.rotation.x = still ? 0 : Math.cos(time * 0.7) * 0.05;
    }
  });

  return (
    <group ref={root} position={[3, -1, 0]} scale={0.7}>
      <group ref={tilt}>
        <Bracelet />
      </group>
      <group ref={tassel}>
        <Tassel />
      </group>
    </group>
  );
}

function Rig() {
  const { camera } = useThree();
  useFrame((_, dt) => {
    camera.position.x = damp(camera.position.x, sceneState.pointer.x * 0.2, 2, dt);
    camera.position.y = damp(camera.position.y, sceneState.pointer.y * 0.15, 2, dt);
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
      dpr={[1, mobile ? 1.75 : 2]}
      camera={{ position: [0, 0, 7.2], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        onReady?.();
      }}
    >
      <Studio />
      <Rig />
      <Piece />
      <Motes count={mobile ? 180 : 420} />
    </Canvas>
  );
}
