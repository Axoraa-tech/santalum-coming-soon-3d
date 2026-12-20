"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { locate, MALA_BEADS, sceneState, type Pose, type Product } from "@/lib/sceneState";
import { strike } from "@/lib/bowl";
import { createGoldMaterial, createSilkMaterial, createWoodMaterial, woodMaterials, type WoodMaterial } from "./woodMaterial";
import { Earrings, KeepsakeBox, Ring } from "./Products";
import { Inscriptions } from "./Inscriptions";

const damp = THREE.MathUtils.damp;
const UP = new THREE.Vector3(0, 1, 0);

/** Base camera: the layout is designed for this lens and distance. */
const BASE_Z = 7.2;
const BASE_FOV = 32;

/** Soft studio lighting: a neutral room environment for reflections, plus warm key and rim lights. */
export function Studio() {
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
/** angle: place on the circle; k: 0..1, when the spark reaches it (the guru bead last) */
type Item = { kind: Kind; angle: number; k: number };

/** The mala's size in its own units (the inscription ring and the layout read it). */
export const MALA_RADIUS = 1.8;
/**
 * "Born of light", played once, as the mala first rises into view after the hero.
 * A spark comes down from the light and runs once round the circle, laying a gold thread. The beads
 * follow it in a steady stream: each leaves the light small and glowing, curves down to the cord,
 * slows as it slides on along the cord, and cools into wood. The guru bead lands last and the knot
 * is tied. Times in seconds; `lag` is how far each bead lands behind the spark.
 */
const SEQ = { desc: 0.8, draw: 0.75, drawLen: 2.9, lag: 0.25, fly: 1.0, cool: 0.9 };
const SEQ_TIE = SEQ.draw + SEQ.drawLen + SEQ.lag;
const SEQ_END = SEQ_TIE + 1.25;
/** How much faster the sequence finishes if the visitor has already scrolled past Two Woods. */
const SEQ_RUSH = 4;
/** Where the light comes from, relative to the piece: high, behind and to the left. */
const LIGHT_FROM = new THREE.Vector3(-1.6, 4.6, -3.2);
const easeOut3 = (t: number) => 1 - Math.pow(1 - t, 3);
/** a bead's flight: leaves the light briskly, then slows all the way to rest (no stop-start) */
const flight = (t: number) => 0.62 * easeOut3(t) + 0.38 * smoother(t);
const GLOW_VERT = /* glsl */ `
  attribute float aSize; attribute float aAlpha; uniform float uScale; varying float vA;
  void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z; vA = aAlpha; }`;
const GLOW_FRAG = /* glsl */ `
  uniform vec3 uColor; varying float vA;
  void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(smoothstep(1.0, 0.0, d), 2.2) * vA;
    if (a < 0.003) discard; gl_FragColor = vec4(uColor, a); }`;
/** A gold thread round the circle, shown only up to the angle the spark has reached. */
const THREAD_VERT = /* glsl */ `varying vec2 vXY; void main(){ vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const THREAD_FRAG = /* glsl */ `
  uniform float uStart; uniform float uArc; uniform float uAlpha; uniform vec3 uColor; varying vec2 vXY;
  void main(){ float a = atan(vXY.y, vXY.x) - uStart; a = mod(a, 6.28318530718);
    if (a > uArc || uAlpha < 0.003) discard; gl_FragColor = vec4(uColor, uAlpha); }`;

/**
 * Runs the sequence's clock from the scroll, once per visit, and writes sceneState.story:
 * it starts as the mala rises into the intro, holds the mala there while it plays (the page veils
 * the text that scrolls up under it), finishes quickly if the visitor has already scrolled past Two
 * Woods, and starts over if they go back up into the hero before it is done.
 */
function useStoryClock() {
  const clock = useRef({ S: -1, done: false });
  return (dt: number) => {
    const st = sceneState.story;
    const c = clock.current;
    const anchors = sceneState.anchors;
    if (c.done || sceneState.reducedMotion || !anchors.length) {
      c.done = c.done || sceneState.reducedMotion;
      st.hold = damp(st.hold, 0, 2.4, dt);
      return c.done ? SEQ_END + 1 : -1;
    }
    const intro = anchors.findIndex((a) => a.id === "intro");
    const material = anchors.findIndex((a) => a.id === "material");
    // where the scroll is, in stops: 1.5 is half-way from stop 1 to stop 2
    const loc = locate(anchors, sceneState.scroll);
    const pos = loc.a + (loc.a !== loc.b ? loc.t : 0);
    // past Two Woods, or already scrolling on from the intro: the mala is not held in place any
    // longer (that read as the page being stuck); the rest of the threading plays quickly on the move
    const past = (material >= 0 && pos > material) || (intro >= 0 && pos > intro + 0.15);
    if (c.S < 0) {
      // the mala is most of the way up (or the visitor arrived further down the page)
      if (intro < 0 || pos >= intro - 0.3) c.S = 0;
    } else if (pos < intro - 0.8 && st.hold < 0.05) {
      // back up in the hero with the mala out of sight: play it again from the start next time
      c.S = -1;
    } else {
      c.S += dt * (past ? SEQ_RUSH : 1);
      if (c.S > SEQ_END) c.done = true;
    }
    const playing = c.S >= 0 && !c.done;
    st.hold = damp(st.hold, playing && !past && pos >= intro - 0.45 ? 1 : 0, 2.4, dt);
    return c.done ? SEQ_END + 1 : c.S;
  };
}

/**
 * A wrist mala: 27 hand-turned sandalwood beads (a quarter of the 108-bead japa mala), gold
 * markers after the 9th and 18th, and a gold guru bead with a silk
 * tassel. Beads are spaced by their real arc length so they sit shoulder to shoulder.
 *
 * The first time it comes into view it is born of light: see SEQ. After that it rests, complete.
 */
export function Bracelet({ guruRef, tasselRef }: { guruRef: React.RefObject<THREE.Mesh | null>; tasselRef?: React.RefObject<THREE.Group | null> }) {
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Object3D | null)[]>([]);
  const beamRef = useRef<THREE.Mesh>(null);
  const storyClock = useStoryClock();
  const BEADS = MALA_BEADS;
  const ROND_W = 0.05;
  const GURU_R = 0.13;
  const GAP = 0.006;

  const { items, BEAD_R, a0 } = useMemo(() => {
    // guru at the bottom, flanked by gold rondelles; a gold marker after every 9th bead
    const seq: Kind[] = ["guru", "rondelle"];
    for (let i = 1; i <= BEADS; i++) {
      seq.push("bead");
      if (i % 9 === 0 && i < BEADS) seq.push("rondelle");
    }
    seq.push("rondelle");
    const fixed = seq.reduce((s, k) => s + (k === "guru" ? GURU_R * 2 + GAP : k === "rondelle" ? ROND_W + GAP : 0), 0);
    const per = (Math.PI * 2 * MALA_RADIUS - fixed) / BEADS;
    const beadR = (per - GAP) / 2;
    const len = (k: Kind) => (k === "bead" ? beadR * 2 : k === "guru" ? GURU_R * 2 : ROND_W) + GAP;
    const total = seq.reduce((s, k) => s + len(k), 0);
    let acc = 0;
    const angles = seq.map((k) => {
      const a = ((acc + len(k) / 2) / total) * Math.PI * 2 - Math.PI / 2;
      acc += len(k);
      return a;
    });
    // the spark starts just past the guru bead and runs once round, so the guru bead is reached last
    const start = angles[1] - 0.02;
    const TAU = Math.PI * 2;
    const out: Item[] = seq.map((k, i) => ({ kind: k, angle: angles[i], k: (((angles[i] - start) % TAU) + TAU) % TAU / TAU }));
    return { items: out, BEAD_R: beadR, a0: start };
  }, []);

  // ~108 small beads: 32×24 segments looks the same at their size and costs a quarter of 64×48
  const beadGeo = useMemo(() => new THREE.SphereGeometry(BEAD_R, 32, 24), [BEAD_R]);
  const rondGeo = useMemo(() => new THREE.TorusGeometry(0.07, 0.03, 16, 40), []);
  const guruGeo = useMemo(() => new THREE.SphereGeometry(GURU_R, 64, 48), []);

  // a handful of grain variations shared round the strand
  const woodMats = useMemo<WoodMaterial[]>(
    () =>
      Array.from({ length: 9 }, (_, i) =>
        createWoodMaterial({
          offset: new THREE.Vector3(Math.sin(i * 12.9) * 9, i * 3.7, Math.cos(i * 7.1) * 9),
          scale: 4.2 * (0.235 / BEAD_R) * 0.7,
        }),
      ),
    [BEAD_R],
  );
  const gold = useMemo(() => createGoldMaterial(), []);
  const v = useMemo(
    () => ({
      src: new THREE.Vector3(),
      focus: new THREE.Vector3(),
      mouth: new THREE.Vector3(),
      home: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      c1: new THREE.Vector3(),
      c2: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      spark: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
    }),
    [],
  );
  // a glow per bead plus one for the spark
  const glowGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((items.length + 1) * 3), 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(items.length + 1), 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(items.length + 1), 1));
    return g;
  }, [items]);
  const glowMat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 }, uColor: { value: new THREE.Color("#f3c77e") } } }),
    [],
  );
  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  const threadGeo = useMemo(() => new THREE.TorusGeometry(MALA_RADIUS, 0.007, 6, 360), []);
  const threadMat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: THREAD_VERT, fragmentShader: THREAD_FRAG, transparent: true, depthWrite: false, uniforms: { uStart: { value: 0 }, uArc: { value: 0 }, uAlpha: { value: 0 }, uColor: { value: new THREE.Color("#a8783a") } } }),
    [],
  );

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    woodMats.forEach((m) => (m.userData.uniforms.uMix.value = sceneState.mix));
    const t = state.clock.elapsedTime;
    // the strand rocks gently instead of spinning, so the guru bead and tassel stay at the bottom
    const rock = sceneState.reducedMotion ? 0 : Math.sin(t * 0.32) * 0.2 + THREE.MathUtils.clamp(sceneState.velocity, -3, 3) * 0.04;
    g.rotation.z = damp(g.rotation.z, rock, 1.6, dt);

    const S = storyClock(dt);
    const st = sceneState.story;
    const unborn = S < 0;
    const running = S >= 0 && S <= SEQ_END;
    const phase = unborn ? "unborn" : !running ? "done" : S < SEQ_TIE ? "draw" : "tie";
    // the singing bowl marks the story: a soft note as the light comes down, a full ring as the
    // knot is tied (silent unless the visitor has sound on)
    if (phase !== st.phase) {
      if (phase === "draw") strike(0.4, 0.75, 1);
      else if (phase === "tie") strike(0.9, 1, 1);
    }
    st.phase = phase;
    st.weight = damp(st.weight, running ? 1 : 0, 1.4, dt);
    st.tie = running ? smoother(clamp01((S - SEQ_TIE + 0.4) / 1.2)) : 0;

    // the light's source, in the strand's own (tilted) frame; beads leave the light at the mouth,
    // a point on the ray a little beyond the circle
    g.updateMatrixWorld();
    v.src.copy(LIGHT_FROM).add(v.focus.set(sceneState.focus.x, sceneState.focus.y, sceneState.focus.z));
    g.worldToLocal(v.src);
    v.mouth.copy(v.src).normalize().multiplyScalar(MALA_RADIUS * 2.1);

    const n = items.length;
    const gpos = glowGeo.attributes.position.array as Float32Array;
    const gsize = glowGeo.attributes.aSize.array as Float32Array;
    const galpha = glowGeo.attributes.aAlpha.array as Float32Array;
    let landed = 0;
    items.forEach((it, i) => {
      const m = meshes.current[i];
      if (!m) return;
      const ca = Math.cos(it.angle);
      const sa = Math.sin(it.angle);
      v.home.set(ca * MALA_RADIUS, sa * MALA_RADIUS, 0);
      let scale = 1;
      let glow = 0;
      let spin = 0;
      let visible = !unborn;
      v.pos.copy(v.home);
      if (running) {
        const land = SEQ.draw + it.k * SEQ.drawLen + SEQ.lag;
        const launch = land - SEQ.fly;
        const f = clamp01((S - launch) / SEQ.fly);
        visible = S >= launch;
        if (f < 1) {
          // a curve from the mouth to the cord: out toward the viewer, then in along the cord from
          // behind, so each bead slides on after the spark instead of dropping straight down
          v.tan.set(-sa, ca, 0);
          v.c1.lerpVectors(v.mouth, v.home, 0.35).z += 0.7;
          v.c2.copy(v.home).addScaledVector(v.tan, -0.6).z += 0.2;
          const u = flight(f);
          const iu = 1 - u;
          v.pos
            .copy(v.mouth)
            .multiplyScalar(iu * iu * iu)
            .addScaledVector(v.c1, 3 * iu * iu * u)
            .addScaledVector(v.c2, 3 * iu * u * u)
            .addScaledVector(v.home, u * u * u);
          scale = 0.3 + 0.7 * smoother(clamp01(f / 0.7));
          // it turns on its cord as it travels, and is still by the time it lands
          spin = (1 - easeOut3(f)) * 5;
        } else if (it.kind === "bead") landed++;
        glow = visible ? 1 - smoother(clamp01((S - launch) / (SEQ.fly + SEQ.cool))) : 0;
      } else if (!unborn && it.kind === "bead") landed++;
      m.position.copy(v.pos);
      m.rotation.y = spin;
      m.scale.setScalar(Math.max(0.0001, scale));
      m.visible = visible;
      gpos[i * 3] = v.pos.x;
      gpos[i * 3 + 1] = v.pos.y;
      gpos[i * 3 + 2] = v.pos.z + 0.02;
      gsize[i] = (it.kind === "guru" ? 0.42 : 0.26) * glow * scale;
      galpha[i] = visible ? glow * 0.6 : 0;
    });
    sceneState.mala.count = landed;
    sceneState.mala.started = !unborn;
    sceneState.mala.done = !running && !unborn;

    // ---- the spark: down from the light to the start, then once round the circle ----
    const sparkOn = running ? smoother(clamp01(S / 0.35)) * (1 - smoother(clamp01((S - SEQ.draw - SEQ.drawLen) / 0.35))) : 0;
    const p = clamp01((S - SEQ.draw) / SEQ.drawLen);
    const aSpark = a0 + p * Math.PI * 2;
    st.spark = p * Math.PI * 2;
    v.tmp.set(Math.cos(aSpark) * MALA_RADIUS, Math.sin(aSpark) * MALA_RADIUS, 0);
    // the descent eases in and out, along a slight curve
    const dsc = smoother(clamp01(S / SEQ.desc));
    v.spark.lerpVectors(v.src, v.tmp, dsc);
    v.spark.z += Math.sin(Math.PI * dsc) * 0.6;
    gpos[n * 3] = v.spark.x;
    gpos[n * 3 + 1] = v.spark.y;
    gpos[n * 3 + 2] = v.spark.z + 0.04;
    gsize[n] = 0.38 * sparkOn * (0.94 + 0.06 * Math.sin(t * 6));
    galpha[n] = sparkOn;
    glowGeo.attributes.position.needsUpdate = true;
    glowGeo.attributes.aSize.needsUpdate = true;
    glowGeo.attributes.aAlpha.needsUpdate = true;
    glowMat.uniforms.uScale.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)));

    // the ray of light, from its source to the spark
    const bm = beamRef.current;
    if (bm) {
      bm.visible = sparkOn > 0.01;
      if (bm.visible) {
        v.dir.copy(v.src).sub(v.spark);
        const len = v.dir.length();
        bm.position.copy(v.spark).addScaledVector(v.dir, 0.5);
        bm.quaternion.setFromUnitVectors(UP, v.dir.normalize());
        bm.scale.set(1, len, 1);
        beamMat.opacity = 0.32 * sparkOn * (0.9 + 0.1 * Math.sin(t * 4));
      }
    }
    // the gold thread the spark lays; it fades once the beads cover it
    threadMat.uniforms.uStart.value = a0;
    threadMat.uniforms.uArc.value = running ? p * Math.PI * 2 : 0;
    threadMat.uniforms.uAlpha.value = running && S >= SEQ.draw ? 0.9 * (1 - smoother(clamp01((S - SEQ_TIE - 0.4) / 0.8))) : 0;

    // the tassel unfurls once the guru bead has landed
    if (tasselRef?.current) {
      const gp = unborn ? 0 : !running ? 1 : clamp01((S - SEQ_TIE + 0.05) / 0.8);
      tasselRef.current.scale.setScalar(Math.max(0.0001, easeOut3(gp)) * 0.8);
      tasselRef.current.visible = gp > 0.001;
    }
  });

  let b = 0;
  return (
    <group>
      <group ref={group}>
        <mesh geometry={threadGeo} material={threadMat} renderOrder={1} />
        <points geometry={glowGeo} material={glowMat} frustumCulled={false} renderOrder={3} />
        <mesh ref={beamRef} material={beamMat} visible={false} renderOrder={2}>
          <cylinderGeometry args={[0.012, 0.03, 1, 12, 1, true]} />
        </mesh>
        {items.map((it, i) => {
          const x = Math.cos(it.angle) * MALA_RADIUS;
          const y = Math.sin(it.angle) * MALA_RADIUS;
          const setRef = (el: THREE.Object3D | null) => {
            meshes.current[i] = el;
          };
          // Rotation order ZYX: turned to the cord's direction (z) after any spin on the cord (y).
          if (it.kind === "guru") {
            return (
              <group key={i} ref={setRef} position={[x, y, 0]} rotation={[0, 0, it.angle, "ZYX"]}>
                <mesh ref={guruRef} geometry={guruGeo} material={gold} />
              </group>
            );
          }
          if (it.kind === "rondelle") {
            // hole axis follows the cord: torus Z → Y, then turn to the tangent
            return (
              <group key={i} ref={setRef} position={[x, y, 0]} rotation={[0, 0, it.angle, "ZYX"]}>
                <mesh geometry={rondGeo} material={gold} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]} />
              </group>
            );
          }
          // each bead's drill axis (Y) follows the cord, tangent to the circle
          const mat = woodMats[b++ % woodMats.length];
          return <mesh key={i} ref={setRef} geometry={beadGeo} material={mat} position={[x, y, 0]} rotation={[0, 0, it.angle, "ZYX"]} />;
        })}
      </group>
    </group>
  );
}

/** Silk tassel hanging from the guru bead. Its origin is the guru bead's centre; it is kept upright by gravity. */
export function Tassel() {
  const gold = useMemo(() => createGoldMaterial(), []);
  const silk = useMemo(() => createSilkMaterial(), []);
  const silkRed = useMemo(() => new THREE.Color("#4a0f0c"), []);
  const silkClassic = useMemo(() => new THREE.Color("#4e2c0f"), []);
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
          gl_PointSize = mix(2.0, 3.0, uMix) * (0.5 + aSeed) * uPixel * (6.0 / -mv.z);
          vA = smoothstep(3.5, 2.0, abs(p.y)) * (0.5 + aSeed * 0.5);
          vSeed = aSeed;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uMix; varying float vA; varying float vSeed;
        void main(){
          // each mote is a tiny shaded bead: a crisp round edge, lit from the upper left with a glint
          vec2 q = (gl_PointCoord - 0.5) * 2.0;
          float r = length(q);
          float a = 1.0 - smoothstep(0.82, 1.0, r);
          float nz = sqrt(max(1.0 - r * r, 0.0));
          float lit = clamp(dot(vec3(q.x, -q.y, nz), normalize(vec3(-0.5, 0.6, 0.65))), 0.0, 1.0);
          float glint = pow(max(1.0 - length(q - vec2(-0.32, -0.32)) * 2.2, 0.0), 2.0);
          // deeper, warmer wood tones so they stand out on the beige page
          vec3 red = mix(vec3(0.5, 0.13, 0.07), vec3(0.66, 0.26, 0.14), vSeed);
          vec3 cls = mix(vec3(0.66, 0.42, 0.16), vec3(0.5, 0.3, 0.12), vSeed);
          vec3 c = mix(red, cls, uMix) * (0.55 + 0.6 * lit) + glint * 0.55;
          gl_FragColor = vec4(c, a * vA * 0.9);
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

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const band = (t: number, a: number, b: number) => smoother(clamp01((t - a) / (b - a)));
const keys: Exclude<Product, "none">[] = ["bracelet", "ring", "earrings", "box"];
/** roughly how far each piece reaches from its centre, in the piece's own units */
const RADIUS: Record<Exclude<Product, "none">, number> = { bracelet: MALA_RADIUS + 0.15, ring: 1.45, earrings: 1.55, box: 1.6 };

/**
 * The piece on show. Everything is driven by the scroll position, not by time: between two
 * sections the piece travels with the scroll along a gentle arc, turning once as it crosses
 * the screen, and products hand over mid-way (one sinks away, the next rises in). While a
 * section is being read the piece rests, breathing very slightly.
 */
function Piece() {
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const tassel = useRef<THREE.Group>(null);
  const guru = useRef<THREE.Mesh>(null);
  const swing = useRef({ x: 0, z: 0, vx: 0, vz: 0, prev: new THREE.Vector3(), init: false });
  const { size, camera } = useThree();
  // Layout is measured from the base camera, so the piece keeps its place beside the text.
  const viewport = useMemo(() => {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * BASE_Z;
    return { width: h * (size.width / size.height), height: h };
  }, [size.width, size.height]);
  // same rule as the CSS "compact" layout: phones, and tablets held in portrait
  const mobile = size.width < 760 || (size.width <= 1100 && size.height > size.width);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector3(), []);
  const edge = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);

  const wraps = useRef<Record<string, THREE.Group | null>>({});
  const presence = useRef<Record<string, number>>({ bracelet: 1, ring: 0, earrings: 0, box: 0 });
  const boxPresence = useRef(0);
  const braceletPresence = useCallback(() => presence.current.bracelet, []);
  const started = useRef(false);

  /** A section's pose in world units for the current screen. */
  const place = useCallback(
    (p: Pose) => {
      const unit = viewport.width / 8;
      const x = mobile ? 0 : p.x * unit;
      const y = mobile ? (p.my !== undefined ? viewport.height * p.my : viewport.height * 0.27 + p.y * 0.25) : p.y;
      const shortLand = size.height < 560 && size.width > size.height;
      const hide = shortLand && Math.abs(p.x) < 0.5 ? 0 : 1;
      const fit = mobile ? 1 : Math.min(1, viewport.width / 6.6);
      const compact = 0.36 * THREE.MathUtils.clamp(Math.min(viewport.width / 1.91, viewport.height / 4.13), 0.85, 1.7);
      const sc = (mobile ? compact * (p.ms ?? p.scale) : 0.66 * fit * p.scale) * hide;
      return { x, y, sc, tilt: p.tilt };
    },
    [viewport, mobile, size.width, size.height],
  );

  useFrame((state, delta) => {
    const s = sceneState;
    const dt = Math.min(delta, 0.05);
    // about the page's own 0.9 s colour change, so the mala turns with the page, not after it
    s.mix = damp(s.mix, s.targetMix, 4.2, dt);
    woodMaterials.forEach((m) => (m.userData.uniforms.uMix.value = s.mix));

    const g = root.current;
    const sp = spin.current;
    const t = tilt.current;
    if (!g || !sp || !t) return;
    const anchors = s.anchors;
    if (!anchors.length) {
      g.visible = false;
      return;
    }
    const { a, b, t: raw } = locate(anchors, s.scroll);
    const A = anchors[a];
    const B = anchors[b];
    const e = smoother(clamp01(raw));
    const pa = place(A.pose);
    const pb = place(B.pose);

    // travel: an arc that dips a little when crossing sideways, and one turn about the vertical
    const dx = pb.x - pa.x;
    const across = Math.abs(dx) > viewport.width * 0.2;
    let tx = THREE.MathUtils.lerp(pa.x, pb.x, e);
    let ty = THREE.MathUtils.lerp(pa.y, pb.y, e) - Math.sin(Math.PI * e) * Math.min(Math.abs(dx) * 0.1, 0.45);
    // (two stops in the same place, as the intro and Two Woods are on phones: no dip at all)
    const samePlace = Math.abs(dx) + Math.abs(pb.y - pa.y) + Math.abs(pb.sc - pa.sc) < 1e-4;
    let tsc = THREE.MathUtils.lerp(pa.sc, pb.sc, e) * (1 - Math.sin(Math.PI * e) * (across ? 0.12 : samePlace ? 0 : 0.04));
    let turn = A.product === B.product && across ? e * Math.PI * 2 * Math.sign(dx) : 0;
    let tiltTarget = THREE.MathUtils.lerp(pa.tilt, pb.tilt, e);

    // while the mala is being threaded it keeps its intro place, whatever the scroll does; the
    // text scrolls on beneath it, and it rejoins the scroll once the knot is tied
    const hold = s.story.hold;
    const intro = hold > 0.0005 ? anchors.find((x) => x.id === "intro") : undefined;
    if (intro) {
      const pi = place(intro.pose);
      tx = THREE.MathUtils.lerp(tx, pi.x, hold);
      ty = THREE.MathUtils.lerp(ty, pi.y, hold);
      tsc = THREE.MathUtils.lerp(tsc, pi.sc, hold);
      tiltTarget = THREE.MathUtils.lerp(tiltTarget, pi.tilt, hold);
      turn *= 1 - hold;
    }

    // hand-over between products: the outgoing one leaves in the first half, the next arrives in the second
    for (const k of keys) {
      let target = 0;
      if (A.product === B.product) target = A.product === k ? 1 : 0;
      else {
        if (A.product === k) target = 1 - band(raw, 0.02, 0.56);
        if (B.product === k) target = band(raw, 0.38, 0.95);
      }
      if (intro) target = THREE.MathUtils.lerp(target, k === "bracelet" ? 1 : 0, hold);
      presence.current[k] = damp(presence.current[k], target, started.current ? 9 : 100, dt);
      const p = presence.current[k];
      const w = wraps.current[k];
      if (!w) continue;
      // solid all the way: the piece grows in from (or shrinks away into) a point while turning,
      // so nothing ever goes see-through
      const pe = smoother(p);
      const incoming = B.product === k && A.product !== k;
      w.scale.setScalar(Math.max(0.0001, pe));
      w.position.y = (1 - pe) * (incoming ? -0.7 : 0.5);
      w.rotation.y = (1 - pe) * (incoming ? -1.4 : 1.4);
      w.visible = p > 0.004;
    }
    boxPresence.current = presence.current.box;

    // follow the scroll closely; Lenis already smooths the input
    const rate = started.current ? 7 : 100;
    started.current = true;
    g.position.x = damp(g.position.x, tx, rate, dt);
    g.position.y = damp(g.position.y, ty, rate, dt);
    g.scale.setScalar(Math.max(0.0001, damp(g.scale.x, tsc, rate, dt)));
    g.visible = g.scale.x > 0.01;
    s.focus.x = g.position.x;
    s.focus.y = g.position.y;
    s.focus.z = g.position.z;

    const time = state.clock.elapsedTime;
    const still = s.reducedMotion;
    sp.rotation.y = damp(sp.rotation.y, turn, rate, dt);
    // a three-quarter view, breathing very slightly at rest; the pointer leans it toward you
    const breathe = still ? 0 : Math.sin(time * 0.6) * 0.03;
    t.rotation.x = damp(t.rotation.x, -0.95 + tiltTarget * 0.5 + s.pointer.y * 0.1 + breathe, 3, dt);
    // the slow sway is smaller on phones, where the piece is small and sits close to text
    const sway = still ? 0 : mobile ? 0.07 : 0.22;
    t.rotation.y = damp(t.rotation.y, 0.38 + s.pointer.x * 0.16 + Math.sin(time * 0.22) * sway, 3, dt);
    t.rotation.z = damp(t.rotation.z, -0.18 + THREE.MathUtils.clamp(s.velocity, -4, 4) * 0.012, 3, dt);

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
      const ax = (tmp.x - sw.prev.x) / step;
      const az = (tmp.z - sw.prev.z) / step;
      sw.prev.copy(tmp);
      const k = 30,
        c = 5.5;
      sw.vz += (-k * sw.z - c * sw.vz - ax * 0.35) * step;
      sw.vx += (-k * sw.x - c * sw.vx + az * 0.35) * step;
      sw.z = THREE.MathUtils.clamp(sw.z + sw.vz * step, -0.3, 0.3);
      sw.x = THREE.MathUtils.clamp(sw.x + sw.vx * step, -0.3, 0.3);
      const idle = still ? 0 : Math.sin(time * 1.1) * 0.025;
      tassel.current.rotation.set(sw.x, 0, sw.z + idle);
    }

    // where the piece is on screen, so the page can soften it while it sits behind text
    let wsum = 0;
    let rsum = 0;
    for (const k of keys) {
      wsum += presence.current[k];
      rsum += presence.current[k] * RADIUS[k];
    }
    camera.updateMatrixWorld();
    g.getWorldPosition(tmp);
    ndc.copy(tmp).project(camera);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    edge.copy(tmp).addScaledVector(right, (wsum > 0 ? rsum / wsum : 1.6) * g.scale.x).project(camera);
    s.screen.x = ((ndc.x + 1) / 2) * size.width;
    s.screen.y = ((1 - ndc.y) / 2) * size.height;
    s.screen.r = Math.abs(edge.x - ndc.x) * 0.5 * size.width;
    s.screen.on = g.visible ? Math.min(1, wsum) : 0;
  });

  return (
    <group ref={root} position={[0, -4, 0]} scale={0.66}>
      <group ref={spin}>
        <group ref={(el) => { wraps.current.bracelet = el; }}>
          <group ref={tilt}>
            <Bracelet guruRef={guru} tasselRef={tassel} />
            {/* Sanskrit verses on sandalwood: one ring of words round the bracelet, in its own plane */}
            <Inscriptions presence={braceletPresence} />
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
      a.cool = 6; // every change reallocates the canvas (a hitch): don't bounce
    } else if (fps > 58 && a.dpr < max) {
      a.dpr = Math.min(max, a.dpr + 0.25);
      setDpr(a.dpr);
      a.cool = 12;
    }
  });
  return null;
}

/**
 * Compiles every material in the scene once, hidden pieces too, while the loader is still up.
 * three.js otherwise builds a piece's shaders the first time it is shown, which stalls a frame
 * mid-scroll (the band and the keepsake box). Hidden objects are shown for the compile only: the
 * frame loop sets their visibility again before anything is drawn.
 */
function Precompile() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const id = window.setTimeout(() => {
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      const done = gl.compileAsync(scene, camera);
      hidden.forEach((o) => (o.visible = false));
      done.catch(() => {});
    }, 400);
    return () => window.clearTimeout(id);
  }, [gl, scene, camera]);
  return null;
}

type Shot = { yaw: number; pitch: number; dist: number };

/** Camera angle per section (yaw: + from the right; pitch: + from above). Blended with the scroll. */
const SHOTS: Record<string, Shot> = {
  hero: { yaw: 0, pitch: 0.04, dist: 7.6 },
  intro: { yaw: -0.2, pitch: 0.06, dist: 7.0 },
  material: { yaw: 0, pitch: 0.02, dist: 7.2 },
  scriptures: { yaw: 0.16, pitch: -0.06, dist: 7.2 },
  collections: { yaw: 0.08, pitch: 0.04, dist: 7.0 },
  matter: { yaw: 0, pitch: 0.04, dist: 7.4 },
  craft: { yaw: -0.16, pitch: 0.1, dist: 6.9 },
  keepsake: { yaw: -0.1, pitch: 0.2, dist: 7.1 },
  heritage: { yaw: 0, pitch: 0, dist: 7.8 },
  circle: { yaw: 0.12, pitch: 0.04, dist: 7.4 },
};

/**
 * A steady camera: it eases between each section's angle in step with the scroll, floats very
 * slightly, and uses lens shift so the piece stays exactly where the layout puts it.
 */
function CameraDirector() {
  const { camera, size } = useThree();
  const cur = useRef({ yaw: 0, pitch: 0.04, dist: 7.6, ready: false });
  useFrame((state, delta) => {
    const s = sceneState;
    const cam = camera as THREE.PerspectiveCamera;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const still = s.reducedMotion;
    const compact = size.width < 760 || (size.width <= 1100 && size.height > size.width);
    const { a, b, t } = locate(s.anchors, s.scroll);
    const shotOf = (i: number) => SHOTS[s.anchors[i]?.shot ?? s.anchors[i]?.id];
    const A = shotOf(a) ?? SHOTS.hero;
    const B = shotOf(b) ?? A;
    const e = smoother(clamp01(t));
    const amp = compact ? 0.6 : 1;
    // while the mala is held in its intro place, so is the camera's angle on it
    const h = s.story.hold;
    const I = SHOTS.intro;
    let yaw = THREE.MathUtils.lerp(THREE.MathUtils.lerp(A.yaw, B.yaw, e), I.yaw, h) * amp;
    let pitch = THREE.MathUtils.lerp(THREE.MathUtils.lerp(A.pitch, B.pitch, e), I.pitch, h);
    let dist = THREE.MathUtils.lerp(THREE.MathUtils.lerp(A.dist, B.dist, e), I.dist, h) + (compact ? 0.6 : 0);
    // the born-of-light sequence: a slow push in, drifting with the spark as it runs round the
    // strand, easing back out for the knot. Small moves: the beads carry the motion.
    const sw = s.story.weight;
    if (sw > 0.001) {
      yaw += sw * Math.sin(s.story.spark) * 0.14 * amp;
      pitch += sw * (-0.05 + Math.cos(s.story.spark) * 0.025);
      dist += sw * (-0.6 + s.story.tie * 0.45) * (compact ? 0.35 : 0.3);
    }
    if (!still) {
      yaw += Math.sin(time * 0.21) * 0.02 + s.pointer.x * 0.035;
      pitch += Math.sin(time * 0.17) * 0.012 + s.pointer.y * 0.02;
      dist += Math.min(Math.abs(s.velocity), 3) * 0.03;
    }
    const c = cur.current;
    if (!c.ready) Object.assign(c, { yaw, pitch, dist, ready: true });
    c.yaw = damp(c.yaw, yaw, 3, dt);
    c.pitch = damp(c.pitch, pitch, 3, dt);
    c.dist = damp(c.dist, dist, 3, dt);

    const f = s.focus;
    const cp = Math.cos(c.pitch);
    cam.position.set(f.x + Math.sin(c.yaw) * cp * c.dist, f.y + Math.sin(c.pitch) * c.dist, f.z + Math.cos(c.yaw) * cp * c.dist);
    cam.lookAt(f.x, f.y, f.z);
    cam.rotateZ(s.story.weight * Math.sin(s.story.spark) * 0.01);
    cam.fov = BASE_FOV;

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

export default function Scene({ onReady }: { onReady?: () => void }) {
  const mobile = typeof window !== "undefined" && (window.innerWidth < 760 || (window.innerWidth <= 1100 && window.innerHeight > window.innerWidth));
  // above 1.5 the extra pixels (with MSAA on) cost far more than they show
  const maxDpr = 1.5;
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      // only a mouse or pen leans the piece: a finger scrolling the page would tip it about
      if (e.pointerType === "touch") return;
      sceneState.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <Canvas
      dpr={[0.75, maxDpr]}
      camera={{ position: [0, 0, BASE_Z], fov: BASE_FOV }}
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
      <Motes count={mobile ? 160 : 380} />
      <Precompile />
    </Canvas>
  );
}
