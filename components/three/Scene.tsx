"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { sceneState } from "@/lib/sceneState";
import { createGoldMaterial, createSilkMaterial, createWoodMaterial, woodMaterials, type WoodMaterial } from "./woodMaterial";
import { Earrings, KeepsakeBox, Ring } from "./Products";
import { Inscriptions } from "./Inscriptions";
import type { Product } from "@/lib/sceneState";

const damp = THREE.MathUtils.damp;

/** Base camera: the layout is designed for this lens and distance. */
const BASE_Z = 7.2;
const BASE_FOV = 32;

/** Soft studio lighting: a neutral room environment for reflections, plus warm key and rim lights. */
function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <directionalLight position={[4, 5, 6]} intensity={2.9} color="#ffe2bf" />
      <directionalLight position={[-6, 2, -4]} intensity={1.6} color="#ffd1a8" />
      {/* warm rim from behind: carves the piece out of the beige page */}
      <directionalLight position={[-2, 4, -7]} intensity={2.6} color="#ffcf9a" />
      <directionalLight position={[0, -4, 3]} intensity={0.25} color="#a0b4ff" />
    </>
  );
}

type Kind = "bead" | "rondelle" | "guru";
type Item = { kind: Kind; angle: number };

/**
 * A hand-turned sandalwood bracelet: 20 beads, three gold rondelles, and a gold
 * guru bead with a silk tassel. Beads are spaced by their real arc length so they sit
 * shoulder to shoulder, as on a strung bracelet.
 */
function Bracelet({ guruRef }: { guruRef: React.RefObject<THREE.Mesh | null> }) {
  const group = useRef<THREE.Group>(null);
  const BEAD_R = 0.235;
  const ROND_W = 0.07;
  const GURU_R = 0.17;

  const { items, radius } = useMemo(() => {
    // the guru bead sits at the bottom of the strand, flanked by gold rondelles
    const seq: Kind[] = ["guru", "rondelle"];
    for (let i = 0; i < 20; i++) {
      seq.push("bead");
      if (i === 9) seq.push("rondelle");
    }
    seq.push("rondelle");
    const len = (k: Kind) => (k === "bead" ? BEAD_R * 2 : k === "guru" ? GURU_R * 2 : ROND_W) + 0.012;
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
  const guruGeo = useMemo(() => new THREE.SphereGeometry(GURU_R, 64, 48), []);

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

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    woodMats.forEach((m) => (m.userData.uniforms.uMix.value = sceneState.mix));
    // the strand rocks gently instead of spinning, so the guru bead and tassel stay at the bottom
    const t = state.clock.elapsedTime;
    const rock = sceneState.reducedMotion ? 0 : Math.sin(t * 0.32) * 0.28 + THREE.MathUtils.clamp(sceneState.velocity, -3, 3) * 0.05;
    g.rotation.z = damp(g.rotation.z, rock, 1.6, dt);
  });

  let b = 0;
  return (
    <group>
      <group ref={group}>
        {items.map((it, i) => {
          const x = Math.cos(it.angle) * radius;
          const y = Math.sin(it.angle) * radius;
          if (it.kind === "guru") {
            return <mesh key={i} ref={guruRef} geometry={guruGeo} material={gold} position={[x, y, 0]} rotation={[0, 0, it.angle]} />;
          }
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

/** Silk tassel hanging from the guru bead. Its origin is the guru bead's centre; it is kept upright by gravity. */
function Tassel() {
  const gold = useMemo(() => createGoldMaterial(), []);
  const silk = useMemo(() => createSilkMaterial(), []);
  const silkRed = useMemo(() => new THREE.Color("#4a0f0c"), []);
  const silkClassic = useMemo(() => new THREE.Color("#8a5a1c"), []);
  useFrame(() => silk.color.lerpColors(silkRed, silkClassic, sceneState.mix));
  return (
    <group position={[0, -0.03, 0]}>
      {/* short gold cord-bead joining the guru bead to the tassel */}
      <mesh material={gold} position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.08, 16]} />
      </mesh>
      <mesh material={gold} position={[0, -0.22, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.8}>
        <torusGeometry args={[0.1, 0.045, 32, 64]} />
      </mesh>
      {/* gold cap wrapping the head of the tassel */}
      <mesh material={gold} position={[0, -0.33, 0]}>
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
      blending: THREE.NormalBlending,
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
          // sepia dust that reads on the beige page
          vec3 red = mix(vec3(0.45, 0.16, 0.09), vec3(0.6, 0.3, 0.18), vSeed);
          vec3 cls = mix(vec3(0.55, 0.38, 0.18), vec3(0.42, 0.28, 0.14), vSeed);
          gl_FragColor = vec4(mix(red, cls, uMix), a * vA * 0.45);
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
  const guru = useRef<THREE.Mesh>(null);
  const swing = useRef({ x: 0, z: 0, vx: 0, vz: 0, prev: new THREE.Vector3(), init: false });
  const { size } = useThree();
  // Layout is measured from the base camera, not the moving one, so the piece keeps its place
  // beside the text however the camera moves.
  const viewport = useMemo(() => {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * BASE_Z;
    return { width: h * (size.width / size.height), height: h };
  }, [size.width, size.height]);
  // same rule as the CSS "compact" layout: phones, and tablets held in portrait
  const mobile = size.width < 760 || (size.width <= 1100 && size.height > size.width);
  const intro = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  // one wrapper per product; `presence` eases 0 → 1 as a product becomes the one on show
  const keys: Exclude<Product, "none">[] = ["bracelet", "ring", "earrings", "box"];
  const wraps = useRef<Record<string, THREE.Group | null>>({});
  const presence = useRef<Record<string, number>>({ bracelet: 1, ring: 0, earrings: 0, box: 0 });
  const boxPresence = useRef(0);
  const roundPresence = useCallback(() => Math.max(presence.current.bracelet, presence.current.ring), []);
  const anyPresence = useCallback(() => Math.max(...Object.values(presence.current)), []);

  useFrame((state, dt) => {
    const s = sceneState;
    s.mix = damp(s.mix, s.targetMix, 2.2, dt);
    woodMaterials.forEach((m) => (m.userData.uniforms.uMix.value = s.mix));
    intro.current = damp(intro.current, 1, 1.2, dt);

    // swap products: the outgoing piece shrinks and turns away, the incoming one turns in
    for (const k of keys) {
      const w = wraps.current[k];
      if (!w) continue;
      const target = s.product === k ? 1 : 0;
      // leave first, then arrive: incoming waits until the others have mostly gone
      const othersOut = keys.every((o) => o === k || presence.current[o] < 0.35);
      const rate = target ? (othersOut ? 3.2 : 0) : 4.5;
      const p = (presence.current[k] = damp(presence.current[k], target, rate, dt));
      const e = 1 - Math.pow(1 - p, 3);
      w.scale.setScalar(Math.max(e, 0.0001));
      w.rotation.y = (1 - e) * (target ? -1.6 : 1.6);
      w.visible = p > 0.01;
    }
    boxPresence.current = presence.current.box;

    const g = root.current;
    const t = tilt.current;
    if (!g || !t) return;

    const unit = viewport.width / 8;
    const tx = mobile ? 0 : s.pose.x * unit;
    // stacked layout: the piece sits in the top part of the screen, above the text
    const ty = mobile ? (s.pose.my !== undefined ? viewport.height * s.pose.my : viewport.height * 0.27 + s.pose.y * 0.25) : s.pose.y;
    // short landscape phones: pieces meant to sit centred behind text step aside instead
    const shortLand = size.height < 560 && size.width > size.height;
    const hideHere = shortLand && Math.abs(s.pose.x) < 0.5 ? 0 : 1;
    // keep the bracelet in proportion on narrow or portrait screens
    const fit = mobile ? 1 : Math.min(1, viewport.width / 6.6);
    // on phones/tablets scale with the screen (a 390px phone is the reference)
    const compactScale = 0.36 * THREE.MathUtils.clamp(Math.min(viewport.width / 1.91, viewport.height / 4.13), 0.85, 1.7);
    const sc = (mobile ? compactScale : 0.66 * fit) * s.pose.scale * hideHere * (0.7 + intro.current * 0.3);
    g.position.x = damp(g.position.x, tx, 2.2, dt);
    g.position.y = damp(g.position.y, ty + (1 - intro.current) * -0.8, 2.2, dt);
    s.focus.x = g.position.x;
    s.focus.y = g.position.y;
    s.focus.z = g.position.z;
    g.scale.setScalar(damp(g.scale.x, sc, 2.2, dt));
    g.visible = g.scale.x > 0.01;

    const time = state.clock.elapsedTime;
    const still = s.reducedMotion;
    // the bracelet floats at an angle, turned toward the light
    t.rotation.x = damp(t.rotation.x, -1.0 + s.pose.tilt * 0.5 + s.pointer.y * 0.12 + (still ? 0 : Math.sin(time * 0.35) * 0.05), 2.5, dt);
    // turns gently with the scroll but always stays facing the viewer
    t.rotation.y = damp(t.rotation.y, 0.4 + s.pointer.x * 0.18 + Math.sin(s.progress * Math.PI * 4) * 0.35, 2.5, dt);
    t.rotation.z = damp(t.rotation.z, -0.2 + (still ? 0 : Math.sin(time * 0.27) * 0.04), 2.5, dt);

    // the tassel is pinned to the guru bead and hangs under gravity like a pendulum
    const bw = wraps.current.bracelet;
    if (tassel.current && guru.current && bw && bw.visible) {
      bw.updateMatrixWorld(true);
      guru.current.getWorldPosition(tmp);
      bw.worldToLocal(tmp);
      tassel.current.position.copy(tmp);

      const sw = swing.current;
      if (!sw.init) {
        sw.prev.copy(tmp);
        sw.init = true;
      }
      const step = Math.max(dt, 1 / 240);
      // the tassel trails behind the moving pivot (drag); a spring pulls it back to vertical
      const ax = (tmp.x - sw.prev.x) / step;
      const az = (tmp.z - sw.prev.z) / step;
      sw.prev.copy(tmp);
      const k = 30, c = 5.5;
      sw.vz += (-k * sw.z - c * sw.vz - ax * 0.35) * step;
      sw.vx += (-k * sw.x - c * sw.vx + az * 0.35) * step;
      sw.z = THREE.MathUtils.clamp(sw.z + sw.vz * step, -0.3, 0.3);
      sw.x = THREE.MathUtils.clamp(sw.x + sw.vx * step, -0.3, 0.3);
      const idle = still ? 0 : Math.sin(time * 1.1) * 0.025;
      tassel.current.rotation.set(sw.x, 0, sw.z + idle);
    }
  });

  return (
    <group ref={root} position={[3, -1, 0]} scale={0.7}>
      <Backdrop presence={anyPresence} />
      {/* Sanskrit verses on sandalwood: a turning halo for the round pieces (bracelet, band) only */}
      <Inscriptions presence={roundPresence} />
      <group ref={(el) => { wraps.current.bracelet = el; }}>
        <group ref={tilt}>
          <Bracelet guruRef={guru} />
        </group>
        <group ref={tassel}>
          <Tassel />
        </group>
      </group>
      <group ref={(el) => { wraps.current.ring = el; }} visible={false}>
        <Ring />
      </group>
      <group ref={(el) => { wraps.current.earrings = el; }} visible={false}>
        <Earrings />
      </group>
      <group ref={(el) => { wraps.current.box = el; }} visible={false}>
        <KeepsakeBox presence={boxPresence} />
      </group>
    </group>
  );
}

/**
 * Keeps the frame rate smooth: measures real frame times and steps the render
 * resolution down when a device struggles, and back up when it has headroom.
 */
function AdaptiveQuality({ max }: { max: number }) {
  const { setDpr } = useThree();
  const acc = useRef({ t: 0, n: 0, dpr: Math.min(max, typeof window !== "undefined" ? window.devicePixelRatio : 1), cool: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    a.t += dt;
    a.n += 1;
    if (a.t < 1.2) return;
    const fps = a.n / a.t;
    a.t = 0;
    a.n = 0;
    if (a.cool > 0) {
      a.cool -= 1;
      return;
    }
    if (fps < 48 && a.dpr > 0.75) {
      a.dpr = Math.max(0.75, a.dpr - 0.25);
      setDpr(a.dpr);
      a.cool = 2;
    } else if (fps > 58 && a.dpr < max) {
      a.dpr = Math.min(max, a.dpr + 0.25);
      setDpr(a.dpr);
      a.cool = 4;
    }
  });
  return null;
}

type Move = "push" | "pull" | "arcL" | "arcR" | "rise" | "crane" | "none";
type Shot = { yaw: number; pitch: number; dist: number; fov: number; roll: number; move: Move; orbit?: number };

/**
 * The shot list, section by section, as a cinematographer would plan it. Angles are around
 * the piece (yaw: + from the right; pitch: + from above), dist is the dolly distance, fov the
 * lens. Each section opens with a move (push in, pull back, arc, rise, crane) that settles.
 */
const SHOTS: Record<string, Shot> = {
  hero: { yaw: 0.18, pitch: 0.04, dist: 7.0, fov: 32, roll: -0.01, move: "push" }, // establishing, slow push in
  intro: { yaw: -0.42, pitch: 0.08, dist: 5.7, fov: 30, roll: 0.015, move: "arcL" }, // close detail from the left
  faiths: { yaw: 0.22, pitch: -0.22, dist: 6.5, fov: 32, roll: 0.02, move: "rise" }, // reverent low angle
  manifesto: { yaw: 0.45, pitch: 0.06, dist: 6.8, fov: 32, roll: -0.015, move: "arcR" }, // lateral track
  principles: { yaw: -0.28, pitch: 0.12, dist: 5.7, fov: 29, roll: 0.01, move: "push" }, // macro on the band
  collections: { yaw: 0.1, pitch: 0.05, dist: 6.0, fov: 30, roll: 0, move: "arcL", orbit: 0.5 }, // slow orbit
  philosophy: { yaw: 0, pitch: 0.02, dist: 8.0, fov: 33, roll: 0, move: "pull" }, // pull back, reveal
  making: { yaw: 0.15, pitch: 0.48, dist: 7.4, fov: 32, roll: 0, move: "crane" }, // overhead crane
  packaging: { yaw: -0.18, pitch: 0.3, dist: 6.3, fov: 30, roll: 0.01, move: "push" }, // push into the open box
  provenance: { yaw: 0.34, pitch: 0.14, dist: 5.9, fov: 30, roll: -0.02, move: "arcR" }, // inspect
  heritage: { yaw: 0, pitch: 0, dist: 8.2, fov: 32, roll: 0, move: "pull" }, // wide, logo moment
  founder: { yaw: -0.22, pitch: 0.04, dist: 5.4, fov: 28, roll: 0.012, move: "push" }, // portrait close
  circle: { yaw: 0.24, pitch: 0.06, dist: 7.9, fov: 32, roll: 0, move: "pull", orbit: 0.25 }, // final pull back
};

/**
 * A stabilised camera (like a gimbal): it orbits and dollies around the piece for each
 * section's shot, eases into every move, floats very slightly, and uses lens shift so the
 * piece stays exactly where the layout puts it beside the text.
 */
function CameraDirector() {
  const { camera, size } = useThree();
  const cur = useRef({ yaw: 0.18, pitch: 0.04, dist: 9.4, fov: 32, roll: 0, ready: false });
  useFrame((state, delta) => {
    const s = sceneState;
    const cam = camera as THREE.PerspectiveCamera;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const still = s.reducedMotion;
    const compact = size.width < 760 || (size.width <= 1100 && size.height > size.width);
    const shot = SHOTS[s.shot] ?? SHOTS.hero;
    const age = performance.now() / 1000 - s.shotAt;
    // the opening move of a shot: strong at first, settling over ~2.4 s
    const e = still ? 0 : 1 - THREE.MathUtils.smoothstep(age, 0, 2.4);
    const amp = compact ? 0.6 : 1;

    let yaw = shot.yaw * amp;
    let pitch = shot.pitch;
    let dist = shot.dist + (compact ? 0.6 : 0);
    let roll = shot.roll;
    if (shot.move === "push") dist += 1.9 * e;
    if (shot.move === "pull") dist -= 1.3 * e;
    if (shot.move === "arcL") yaw -= 0.6 * e * amp;
    if (shot.move === "arcR") yaw += 0.6 * e * amp;
    if (shot.move === "rise") pitch -= 0.3 * e;
    if (shot.move === "crane") pitch -= 0.45 * e;
    if (!still) {
      if (shot.orbit) yaw += Math.sin(t * 0.22) * shot.orbit * amp;
      // handheld float on a gimbal: tiny, slow, never shaky
      yaw += Math.sin(t * 0.31) * 0.018 + s.pointer.x * 0.07;
      pitch += Math.sin(t * 0.23) * 0.014 + s.pointer.y * 0.045;
      roll += Math.sin(t * 0.19) * 0.005;
      // a fast scroll eases the lens back a touch, like an operator keeping up
      dist += Math.min(Math.abs(s.velocity), 3) * 0.08;
    }

    const c = cur.current;
    if (!c.ready) Object.assign(c, { yaw, pitch, dist: dist + (still ? 0 : 2.4), fov: shot.fov, roll, ready: true });
    c.yaw = damp(c.yaw, yaw, 1.9, dt);
    c.pitch = damp(c.pitch, pitch, 1.9, dt);
    c.dist = damp(c.dist, dist, 1.5, dt);
    c.fov = damp(c.fov, shot.fov, 1.5, dt);
    c.roll = damp(c.roll, roll, 1.6, dt);

    const f = s.focus;
    const cp = Math.cos(c.pitch);
    cam.position.set(f.x + Math.sin(c.yaw) * cp * c.dist, f.y + Math.sin(c.pitch) * c.dist, f.z + Math.cos(c.yaw) * cp * c.dist);
    cam.lookAt(f.x, f.y, f.z);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;

    // Lens shift: put the piece where the base camera shows it, its place in the layout.
    const tanH = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
    const aspect = size.width / size.height;
    const nx = f.x / (tanH * aspect * BASE_Z);
    const ny = f.y / (tanH * BASE_Z);
    cam.setViewOffset(size.width, size.height, (-nx * size.width) / 2, (ny * size.height) / 2, size.width, size.height);
    cam.updateProjectionMatrix();
  });
  return null;
}

/** A soft sepia pool of shadow behind the piece, so it stands out from the beige page. */
function Backdrop({ presence }: { presence: () => number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(92, 52, 30, 0.55)");
    r.addColorStop(0.45, "rgba(92, 52, 30, 0.22)");
    r.addColorStop(1, "rgba(92, 52, 30, 0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    (m.material as THREE.MeshBasicMaterial).opacity = 0.32 * presence();
  });
  return (
    <mesh ref={mesh} position={[0, -0.1, -1.4]} renderOrder={-2}>
      <planeGeometry args={[7.5, 7.5]} />
      <meshBasicMaterial map={tex} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const mobile = typeof window !== "undefined" && (window.innerWidth < 760 || (window.innerWidth <= 1100 && window.innerHeight > window.innerWidth));
  const maxDpr = mobile ? 1.75 : 2;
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
      dpr={[0.75, maxDpr]}
      camera={{ position: [0, 0, 7.2], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        onReady?.();
      }}
    >
      <AdaptiveQuality max={maxDpr} />
      <Studio />
      <CameraDirector />
      <Piece />
      <Motes count={mobile ? 180 : 420} />
    </Canvas>
  );
}
