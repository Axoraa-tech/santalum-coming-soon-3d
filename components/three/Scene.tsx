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
type Item = { kind: Kind; angle: number; order: number };

/** The mala's size in its own units (the inscription ring and the layout read it). */
export const MALA_RADIUS = 1.8;
/**
 * The "born of light" sequence, played as the mala travels into the Two Woods section:
 * the finished mala returns up a ray of light, a spark descends and runs round the circle laying
 * a gold thread, each bead streams down the ray glowing and cools into wood on the thread, and
 * the guru bead lands last as the knot is tied. Times in seconds from the start.
 */
const SEQ = { ret: 0, retLen: 1.0, desc: 1.0, draw: 1.45, drawLen: 3.6, fall: 0.6, cool: 1.0 };
const SEQ_TIE = SEQ.draw + SEQ.drawLen;
const SEQ_END = SEQ_TIE + 1.2;
/** Play again only if the visitor comes back to the section after this long. */
const SEQ_REPLAY_AFTER = 18;
/** Where the light comes from, relative to the piece: high, behind and to the left. */
const LIGHT_FROM = new THREE.Vector3(-1.6, 4.6, -3.2);
const easeOut3 = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn3 = (t: number) => t * t * t;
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
 * A wrist mala: 27 hand-turned sandalwood beads (a quarter of the 108-bead japa mala), gold
 * markers after the 9th and 18th, and a gold guru bead with a silk
 * tassel. Beads are spaced by their real arc length so they sit shoulder to shoulder.
 *
 * In the Two Woods section it is born of light: see SEQ. Everywhere else it rests, complete.
 */
export function Bracelet({ guruRef, tasselRef }: { guruRef: React.RefObject<THREE.Mesh | null>; tasselRef?: React.RefObject<THREE.Group | null> }) {
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Object3D | null)[]>([]);
  const seqRef = useRef({ start: -1, lastEnd: -1e9 });
  const beamRef = useRef<THREE.Mesh>(null);
  const BEADS = MALA_BEADS;
  const ROND_W = 0.05;
  const GURU_R = 0.13;
  const GAP = 0.006;

  const { items, BEAD_R } = useMemo(() => {
    // guru at the bottom, flanked by gold rondelles; a gold marker after every 27th bead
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
    // drop order: around the strand from just after the guru bead, the guru bead itself last
    const out: Item[] = seq.map((k, i) => {
      const a = ((acc + len(k) / 2) / total) * Math.PI * 2 - Math.PI / 2;
      acc += len(k);
      return { kind: k, angle: a, order: k === "guru" ? seq.length : i };
    });
    return { items: out, BEAD_R: beadR };
  }, []);

  const beadGeo = useMemo(() => new THREE.SphereGeometry(BEAD_R, 64, 48), [BEAD_R]);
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
  const lastOrder = items.length;
  // items sorted by when the spark reaches them
  const orderIndex = useMemo(() => items.map((_, i) => i).sort((p, q) => items[p].order - items[q].order), [items]);
  const { src, focusV, home, pos, spark, dir } = useMemo(
    () => ({ src: new THREE.Vector3(), focusV: new THREE.Vector3(), home: new THREE.Vector3(), pos: new THREE.Vector3(), spark: new THREE.Vector3(), dir: new THREE.Vector3() }),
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

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    woodMats.forEach((m) => (m.userData.uniforms.uMix.value = sceneState.mix));
    const t = state.clock.elapsedTime;
    // the strand rocks gently instead of spinning, so the guru bead and tassel stay at the bottom
    const rock = sceneState.reducedMotion ? 0 : Math.sin(t * 0.32) * 0.2 + THREE.MathUtils.clamp(sceneState.velocity, -3, 3) * 0.04;
    g.rotation.z = damp(g.rotation.z, rock, 1.6, dt);

    // ---- when to play: on the mala's way into the Two Woods section ----
    // Starting only once it had come to rest (section top at the top of the screen) meant the
    // visitor watched the finished mala scroll in and settle, and the beads only began after
    // they had read on. Now it starts on the way in: the finished mala returns to light while
    // it travels, and is born again as it arrives.
    const seq = seqRef.current;
    const st = sceneState.story;
    if (seq.start < 0 && !sceneState.reducedMotion && sceneState.anchors.length) {
      const anchors = sceneState.anchors;
      const loc = locate(anchors, sceneState.scroll);
      const sec = typeof document !== "undefined" ? document.getElementById("material") : null;
      const box = sec?.getBoundingClientRect();
      const vh = window.innerHeight;
      // resting in the section, or past the middle of the trip there (not on the way out of it),
      // with the section well up the screen and its pinned panel still filling it. The lead-in
      // (about a second and a half) covers the rest of the trip, so beads land as it arrives.
      const rest = loc.a === loc.b && anchors[loc.a]?.id === "material";
      const toward = rest || (loc.a !== loc.b && anchors[loc.b]?.id === "material" && loc.t >= 0.45);
      const here = toward && !!box && box.top <= vh * 0.8 && box.bottom >= vh * 0.98 && sceneState.screen.on > 0.6;
      if (here && t - seq.lastEnd > SEQ_REPLAY_AFTER) {
        seq.start = t;
        st.run += 1;
      }
    }
    const S = seq.start < 0 ? -1 : t - seq.start;
    if (S > SEQ_END) {
      seq.start = -1;
      seq.lastEnd = t;
    }
    const running = S >= 0 && S <= SEQ_END;
    const phase = !running ? "idle" : S < SEQ.retLen ? "return" : S < SEQ_TIE ? "draw" : "tie";
    // the singing bowl marks the story: a low, soft note as the mala returns to the light,
    // and a full ring as the knot is tied (silent unless the visitor has sound on)
    if (phase !== st.phase) {
      if (phase === "return") strike(0.4, 0.75, 1);
      else if (phase === "tie") strike(0.9, 1, 1);
    }
    st.phase = phase;
    st.weight = damp(st.weight, running ? 1 : 0, 1.6, dt);
    st.tie = running ? clamp01((S - SEQ_TIE + 0.4) / 1.2) : 0;

    // the light's source, in the strand's own (tilted) frame
    g.updateMatrixWorld();
    src.copy(LIGHT_FROM).add(focusV.set(sceneState.focus.x, sceneState.focus.y, sceneState.focus.z));
    g.worldToLocal(src);

    const n = items.length;
    const gpos = glowGeo.attributes.position.array as Float32Array;
    const gsize = glowGeo.attributes.aSize.array as Float32Array;
    const galpha = glowGeo.attributes.aAlpha.array as Float32Array;
    let landed = 0;
    items.forEach((it, i) => {
      const m = meshes.current[i];
      if (!m) return;
      home.set(Math.cos(it.angle) * MALA_RADIUS, Math.sin(it.angle) * MALA_RADIUS, 0);
      const k = it.order / lastOrder; // 0 .. 1 round the strand, guru bead last
      let scale = 1;
      let glow = 0;
      let visible = true;
      pos.copy(home);
      if (running) {
        if (S < SEQ.retLen) {
          // return: last bead first, each rises up the ray into the light
          const go = SEQ.ret + (1 - k) * (SEQ.retLen - 0.35);
          const p = clamp01((S - go) / 0.35);
          pos.lerpVectors(home, src, 0.45 * easeIn3(p));
          scale = 1 - 0.7 * p;
          glow = smoother(clamp01((S - go + 0.15) / 0.3));
          visible = p < 1;
        } else {
          // born of light: streams down the ray as the spark passes, cools into wood on the thread
          const born = SEQ.draw + k * SEQ.drawLen;
          const p = clamp01((S - born) / SEQ.fall);
          const e = easeOut3(p);
          pos.lerpVectors(home, src, 0.45 * (1 - e));
          scale = 0.35 + 0.65 * e;
          glow = S >= born ? 1 - smoother(clamp01((S - born) / SEQ.cool)) : 0;
          visible = S >= born;
          if (p >= 1 && it.kind === "bead") landed++;
        }
      } else if (it.kind === "bead") landed++;
      m.position.copy(pos);
      m.scale.setScalar(Math.max(0.0001, scale));
      m.visible = visible;
      gpos[i * 3] = pos.x;
      gpos[i * 3 + 1] = pos.y;
      gpos[i * 3 + 2] = pos.z + 0.02;
      gsize[i] = (it.kind === "guru" ? 0.42 : 0.24) * glow * scale;
      galpha[i] = visible ? glow * 0.6 : 0;
    });
    sceneState.mala.count = landed;
    sceneState.mala.started = running;
    sceneState.mala.done = !running || landed >= BEADS;

    // ---- the spark of light, its ray, and the thread it lays ----
    const drawing = running && S >= SEQ.desc && S < SEQ_TIE + 0.2;
    const head = clamp01((S - SEQ.draw) / SEQ.drawLen) * (n - 1);
    const hi = Math.min(n - 1, Math.floor(head));
    const order = orderIndex[hi];
    const a0 = items[orderIndex[0]].angle;
    const aSpark = drawing ? THREE.MathUtils.lerp(items[order].angle, items[orderIndex[Math.min(n - 1, hi + 1)]].angle, head - hi) : a0;
    st.spark = aSpark;
    home.set(Math.cos(aSpark) * MALA_RADIUS, Math.sin(aSpark) * MALA_RADIUS, 0);
    const descend = easeOut3(clamp01((S - SEQ.desc) / (SEQ.draw - SEQ.desc)));
    spark.lerpVectors(src, home, drawing ? descend : 1);
    const sparkOn = drawing ? 1 - smoother(clamp01((S - SEQ_TIE) / 0.2)) : 0;
    gpos[n * 3] = spark.x;
    gpos[n * 3 + 1] = spark.y;
    gpos[n * 3 + 2] = spark.z + 0.04;
    gsize[n] = 0.38 * sparkOn * (0.9 + 0.1 * Math.sin(t * 18));
    galpha[n] = sparkOn;
    glowGeo.attributes.position.needsUpdate = true;
    glowGeo.attributes.aSize.needsUpdate = true;
    glowGeo.attributes.aAlpha.needsUpdate = true;
    glowMat.uniforms.uScale.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)));

    const bm = beamRef.current;
    if (bm) {
      bm.visible = sparkOn > 0.01;
      if (bm.visible) {
        dir.copy(src).sub(spark);
        const len = dir.length();
        bm.position.copy(spark).addScaledVector(dir, 0.5);
        bm.quaternion.setFromUnitVectors(UP, dir.normalize());
        bm.scale.set(1, len, 1);
        beamMat.opacity = 0.5 * sparkOn * (0.85 + 0.15 * Math.sin(t * 9));
      }
    }
    threadMat.uniforms.uStart.value = a0;
    threadMat.uniforms.uArc.value = running ? (S < SEQ.draw ? 0 : ((aSpark - a0 + Math.PI * 4) % (Math.PI * 2)) || (S > SEQ_TIE ? Math.PI * 2 : 0)) : 0;
    threadMat.uniforms.uAlpha.value = running && S >= SEQ.draw ? 0.9 * (1 - smoother(clamp01((S - SEQ_TIE - 0.6) / 0.6))) : 0;

    // the tassel appears once the guru bead has landed
    if (tasselRef?.current) {
      const gp = !running ? 1 : S < SEQ.retLen ? 1 - clamp01(S / 0.3) : clamp01((S - SEQ_TIE + 0.1) / 0.6);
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
          if (it.kind === "guru") {
            return (
              <group key={i} ref={setRef} position={[x, y, 0]}>
                <mesh ref={guruRef} geometry={guruGeo} material={gold} rotation={[0, 0, it.angle]} />
              </group>
            );
          }
          if (it.kind === "rondelle") {
            // hole axis follows the cord: torus Z → Y, then turn to the tangent
            return (
              <group key={i} ref={setRef} position={[x, y, 0]} rotation={[0, 0, it.angle]}>
                <mesh geometry={rondGeo} material={gold} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]} />
              </group>
            );
          }
          // each bead's drill axis (Y) follows the cord, tangent to the circle
          const mat = woodMats[b++ % woodMats.length];
          return <mesh key={i} ref={setRef} geometry={beadGeo} material={mat} position={[x, y, 0]} rotation={[0, 0, it.angle]} />;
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
    s.mix = damp(s.mix, s.targetMix, 2.4, dt);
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
    const tx = THREE.MathUtils.lerp(pa.x, pb.x, e);
    const ty = THREE.MathUtils.lerp(pa.y, pb.y, e) - Math.sin(Math.PI * e) * Math.min(Math.abs(dx) * 0.1, 0.45);
    const tsc = THREE.MathUtils.lerp(pa.sc, pb.sc, e) * (1 - Math.sin(Math.PI * e) * (across ? 0.12 : 0.04));
    const turn = A.product === B.product && across ? e * Math.PI * 2 * Math.sign(dx) : 0;
    const tiltTarget = THREE.MathUtils.lerp(pa.tilt, pb.tilt, e);

    // hand-over between products: the outgoing one leaves in the first half, the next arrives in the second
    for (const k of keys) {
      let target = 0;
      if (A.product === B.product) target = A.product === k ? 1 : 0;
      else {
        if (A.product === k) target = 1 - band(raw, 0.02, 0.56);
        if (B.product === k) target = band(raw, 0.38, 0.95);
      }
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
    t.rotation.y = damp(t.rotation.y, 0.38 + s.pointer.x * 0.16 + (still ? 0 : Math.sin(time * 0.22) * 0.22), 3, dt);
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
      a.cool = 2;
    } else if (fps > 58 && a.dpr < max) {
      a.dpr = Math.min(max, a.dpr + 0.25);
      setDpr(a.dpr);
      a.cool = 4;
    }
  });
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
    const A = SHOTS[s.anchors[a]?.id] ?? SHOTS.hero;
    const B = SHOTS[s.anchors[b]?.id] ?? A;
    const e = smoother(clamp01(t));
    const amp = compact ? 0.6 : 1;
    let yaw = THREE.MathUtils.lerp(A.yaw, B.yaw, e) * amp;
    let pitch = THREE.MathUtils.lerp(A.pitch, B.pitch, e);
    let dist = THREE.MathUtils.lerp(A.dist, B.dist, e) + (compact ? 0.6 : 0);
    // the born-of-light sequence: push in low, orbit with the spark round the strand, pull back for the knot
    const sw = s.story.weight;
    if (sw > 0.001) {
      yaw += sw * Math.sin(s.story.spark) * 0.42 * amp;
      pitch += sw * (-0.08 + Math.cos(s.story.spark) * 0.05);
      dist += sw * (-1.15 + s.story.tie * 0.9) * (compact ? 0.7 : 1);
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
    cam.rotateZ(s.story.weight * Math.sin(s.story.spark) * 0.03);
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
    </Canvas>
  );
}
