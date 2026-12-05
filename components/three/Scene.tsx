"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sceneState } from "@/lib/sceneState";
import { createGoldMaterial, createWoodMaterial, woodMaterials } from "./woodMaterial";
import { slots, type Cutout } from "@/lib/gallery";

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

type Kind = "bead" | "rondelle" | "guru";
type Item = { kind: Kind; angle: number };


/* ------------------------------------------------------------------ Photo frames */

const PHOTO_W = 2.4;
const PHOTO_H = 3.0;

/**
 * The client's photograph in a floating sandalwood frame with a gold lip. The photo cross-fades
 * between its Classic and Red Sanders image with the wood switch, and a soft light sheen moves
 * across it with the pointer, so it reads as a real object rather than a flat picture.
 */
function PhotoFrame({ classic, red, frameWood, gold }: { classic: THREE.Texture; red: THREE.Texture; frameWood: THREE.Material; gold: THREE.Material }) {
  const frameGeo = useMemo(() => new RoundedBoxGeometry(PHOTO_W + 0.36, PHOTO_H + 0.36, 0.16, 4, 0.06), []);
  const photo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        toneMapped: false,
        uniforms: {
          uClassic: { value: classic },
          uRed: { value: red },
          uMix: { value: 1 },
          uLight: { value: new THREE.Vector2(0.3, 0.7) },
          uTime: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uClassic; uniform sampler2D uRed; uniform float uMix; uniform vec2 uLight; uniform float uTime;
          varying vec2 vUv;
          void main(){
            vec3 c = texture2D(uClassic, vUv).rgb;
            vec3 r = texture2D(uRed, vUv).rgb;
            vec3 col = mix(r, c, smoothstep(0.0, 1.0, uMix));
            // gentle vignette, like a print under museum light
            vec2 d = vUv - 0.5;
            col *= 1.0 - dot(d, d) * 0.28;
            // a touch of lift and contrast so the wood reads warm under the dark page
            col = clamp((col - 0.5) * 1.06 + 0.5, 0.0, 1.0) * 1.1;
            // soft glass sheen that follows the pointer
            float band = dot(vUv - uLight, normalize(vec2(1.0, -0.7)));
            col += exp(-band * band * 60.0) * 0.07;
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [classic, red],
  );

  useFrame((state) => {
    photo.uniforms.uMix.value = sceneState.mix;
    photo.uniforms.uLight.value.set(0.5 + sceneState.pointer.x * 0.6, 0.5 + sceneState.pointer.y * 0.6);
    photo.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      {/* soft shadow behind the frame */}
      <mesh position={[0.18, -0.25, -0.6]}>
        <planeGeometry args={[PHOTO_W + 1.6, PHOTO_H + 1.6]} />
        <meshBasicMaterial transparent depthWrite={false} opacity={0.55} map={shadowTexture()} />
      </mesh>
      <mesh geometry={frameGeo} material={frameWood} />
      <mesh material={gold} position={[0, 0, 0.081]}>
        <planeGeometry args={[PHOTO_W + 0.07, PHOTO_H + 0.07]} />
      </mesh>
      <mesh material={photo} position={[0, 0, 0.083]}>
        <planeGeometry args={[PHOTO_W, PHOTO_H]} />
      </mesh>
    </group>
  );
}

/**
 * A cut-out product (transparent PNG/WebP) turned into a shallow 3D relief: the depth map pushes
 * the surface forward (real geometry, so tilting shows parallax), the lighting follows the pointer
 * so polished beads catch moving highlights, and a soft shadow falls behind it. No frame.
 */
function CutoutRelief({ cutout }: { cutout: Cutout }) {
  const { gl } = useThree();
  const H = 4.1; // no frame, so a little larger than the framed photos
  const W = H * cutout.aspect;
  const { color, depth } = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const color = loader.load(cutout.src);
    color.colorSpace = THREE.SRGBColorSpace;
    color.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const depth = loader.load(cutout.depth);
    depth.colorSpace = THREE.NoColorSpace;
    return { color, depth };
  }, [cutout, gl]);
  const geo = useMemo(() => new THREE.PlaneGeometry(W, H, 180, Math.round(180 / cutout.aspect)), [W, cutout.aspect]);

  const relief = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        toneMapped: false,
        uniforms: {
          uMap: { value: color },
          uDepth: { value: depth },
          uDisp: { value: 0.42 },
          uLight: { value: new THREE.Vector3(0.4, 0.6, 1) },
          uTexel: { value: new THREE.Vector2(1 / 1009, 1 / 1400) },
        },
        vertexShader: /* glsl */ `
          uniform sampler2D uDepth; uniform float uDisp;
          varying vec2 vUv;
          void main(){
            vUv = uv;
            vec3 p = position;
            p.z += texture2D(uDepth, uv).r * uDisp;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; uniform sampler2D uDepth; uniform vec3 uLight; uniform vec2 uTexel;
          varying vec2 vUv;
          float h(vec2 o){ return texture2D(uDepth, vUv + o).r; }
          void main(){
            vec4 tex = texture2D(uMap, vUv);
            if (tex.a < 0.02) discard;
            // surface normal from the depth map
            float dx = h(vec2(uTexel.x * 2.0, 0.0)) - h(vec2(-uTexel.x * 2.0, 0.0));
            float dy = h(vec2(0.0, uTexel.y * 2.0)) - h(vec2(0.0, -uTexel.y * 2.0));
            vec3 n = normalize(vec3(-dx * 9.0, -dy * 9.0, 1.0));
            vec3 L = normalize(uLight);
            float diff = 0.72 + 0.4 * max(dot(n, L), 0.0);
            vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
            float spec = pow(max(dot(n, H), 0.0), 38.0) * 0.32;
            float d = h(vec2(0.0));
            vec3 col = tex.rgb * diff * mix(0.78, 1.04, d) + spec * vec3(1.0, 0.9, 0.75);
            gl_FragColor = vec4(col, tex.a);
            #include <colorspace_fragment>
          }`,
      }),
    [color, depth],
  );

  const shadow = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: color } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; varying vec2 vUv;
          void main(){
            float a = 0.0;
            for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++)
              a += texture2D(uMap, vUv + vec2(float(i), float(j)) * 0.012).a;
            gl_FragColor = vec4(0.0, 0.0, 0.0, a / 25.0 * 0.55);
          }`,
      }),
    [color],
  );

  useFrame(() => {
    relief.uniforms.uLight.value.set(0.35 + sceneState.pointer.x * 0.9, 0.55 + sceneState.pointer.y * 0.9, 1.0);
  });

  return (
    <group>
      <mesh material={shadow} position={[0.2, -0.28, -0.55]} scale={1.04}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh geometry={geo} material={relief} />
    </group>
  );
}

let _shadow: THREE.Texture | null = null;
function shadowTexture() {
  if (_shadow) return _shadow;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.85)");
  grd.addColorStop(0.55, "rgba(0,0,0,0.35)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  _shadow = new THREE.CanvasTexture(c);
  return _shadow;
}

function useTextures() {
  const { gl } = useThree();
  return useMemo(() => {
    const loader = new THREE.TextureLoader();
    const cache = new Map<string, THREE.Texture>();
    const get = (url: string) => {
      if (!cache.has(url)) {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        cache.set(url, t);
      }
      return cache.get(url)!;
    };
    return Object.fromEntries(
      Object.entries(slots).map(([k, s]) => [k, { classic: get(s.classic), red: get(s.red ?? s.classic) }]),
    ) as Record<string, { classic: THREE.Texture; red: THREE.Texture }>;
  }, [gl]);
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
  const { viewport, size } = useThree();
  // same rule as the CSS "compact" layout: phones, and tablets held in portrait
  const mobile = size.width < 760 || (size.width <= 1100 && size.height > size.width);
  const intro = useRef(0);
  const textures = useTextures();
  const frameWood = useMemo(() => createWoodMaterial({ scale: 1.6, offset: new THREE.Vector3(3, 7, -2) }), []);
  const gold = useMemo(() => createGoldMaterial(), []);
  const keys = useMemo(() => Object.keys(slots), []);
  const wraps = useRef<Record<string, THREE.Group | null>>({});
  const presence = useRef<Record<string, number>>(Object.fromEntries(keys.map((k) => [k, k === "hero" ? 1 : 0])));

  useFrame((state, dt) => {
    const s = sceneState;
    s.mix = damp(s.mix, s.targetMix, 2.2, dt);
    woodMaterials.forEach((m) => (m.userData.uniforms.uMix.value = s.mix));
    intro.current = damp(intro.current, 1, 1.2, dt);

    // one frame on show at a time: the outgoing photo turns away, then the next turns in
    const othersOut = (k: string) => keys.every((o) => o === k || presence.current[o] < 0.35);
    for (const k of keys) {
      const w = wraps.current[k];
      if (!w) continue;
      const target = s.product === k ? 1 : 0;
      const rate = target ? (othersOut(k) ? 3.4 : 0) : 5;
      const p = (presence.current[k] = damp(presence.current[k], target, rate, dt));
      const e = 1 - Math.pow(1 - p, 3);
      w.scale.setScalar(Math.max(0.0001, 0.85 + e * 0.15) * (p > 0.01 ? 1 : 0.0001));
      w.rotation.y = (1 - e) * (target ? -1.5 : 1.5);
      w.position.z = (1 - e) * -1.2;
      w.visible = p > 0.01;
    }

    const g = root.current;
    if (!g) return;
    const unit = viewport.width / 8;
    const tx = mobile ? 0 : s.pose.x * unit;
    const ty = mobile ? (s.pose.my !== undefined ? viewport.height * s.pose.my : viewport.height * 0.27 + s.pose.y * 0.25) : s.pose.y;
    const shortLand = size.height < 560 && size.width > size.height;
    const hideHere = shortLand && Math.abs(s.pose.x) < 0.5 ? 0 : 1;
    const fit = mobile ? 1 : Math.min(1, viewport.width / 6.6);
    const compactScale = 0.4 * THREE.MathUtils.clamp(Math.min(viewport.width / 1.91, viewport.height / 4.13), 0.85, 1.7);
    const sc = (mobile ? compactScale : 0.62 * fit) * s.pose.scale * hideHere * (0.7 + intro.current * 0.3);
    g.position.x = damp(g.position.x, tx, 2.2, dt);
    g.position.y = damp(g.position.y, ty + (1 - intro.current) * -0.8, 2.2, dt);
    g.scale.setScalar(Math.max(0.0001, damp(g.scale.x, sc, 2.2, dt)));
    g.visible = g.scale.x > 0.01;

    // float, and turn gently toward the pointer and the text
    const t = state.clock.elapsedTime;
    const still = s.reducedMotion;
    const face = mobile ? 0 : -Math.sign(s.pose.x) * 0.22;
    g.rotation.y = damp(g.rotation.y, face + s.pointer.x * 0.22 + (still ? 0 : Math.sin(t * 0.3) * 0.05), 2.4, dt);
    g.rotation.x = damp(g.rotation.x, -s.pointer.y * 0.12 + (still ? 0 : Math.sin(t * 0.4) * 0.03), 2.4, dt);
    g.rotation.z = damp(g.rotation.z, still ? 0 : Math.sin(t * 0.25) * 0.015, 2.4, dt);
    if (!still) g.position.y += Math.sin(t * 0.8) * 0.0015;
  });

  return (
    <group ref={root} position={[3, -1, 0]} scale={0.7}>
      {keys.map((k) => (
        <group key={k} ref={(el) => { wraps.current[k] = el; }} visible={k === "hero"}>
          {slots[k].cutout ? (
            <CutoutRelief cutout={slots[k].cutout!} />
          ) : (
            <PhotoFrame classic={textures[k].classic} red={textures[k].red} frameWood={frameWood} gold={gold} />
          )}
        </group>
      ))}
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
        gl.toneMappingExposure = 1.05;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        onReady?.();
      }}
    >
      <AdaptiveQuality max={maxDpr} />
      <Studio />
      <Rig />
      <Piece />
      <Motes count={mobile ? 180 : 420} />
    </Canvas>
  );
}
