import * as THREE from "three";

// Physically based sandalwood. Built on MeshPhysicalMaterial (real lighting, studio
// reflections, an oiled clear-coat) with a solid procedural grain injected into the shader:
// the pattern comes from object-space position, so turned beads show continuous grain with
// no UV seams. uMix blends Red Sanders heartwood (0) → Classic Sandalwood (1).

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<3;i++){ s+=a*snoise(p); p*=2.03; a*=0.5; } return s; }
`;

// Grain runs along Y, the drill axis of a turned bead, so stripes flow pole to pole.
const WOOD_FN = /* glsl */ `
uniform float uMix;
uniform vec3 uOffset;
uniform float uScale;
varying vec3 vObjPos;

// colour in .rgb, relief height (fibres / pores) in .a
vec4 sandalwood(vec3 q){
  vec3 p = q * uScale + uOffset;
  // interlocked ribbon figure: slow wavy bands across the grain
  float wave = snoise(vec3(p.x * 0.35, p.y * 0.12, p.z * 0.35)) * 1.6;
  float band = sin((p.x * 0.9 + p.z * 0.6) * 3.2 + wave * 2.4) * 0.5 + 0.5;
  // fine, soft growth rings
  float r = length(p.xz) + fbm(p * vec3(0.5, 0.08, 0.5)) * 0.9;
  float rings = smoothstep(0.35, 1.0, abs(sin(r * 7.0)));
  // long thin fibres along Y
  float fib = fbm(vec3(p.x * 12.0, p.y * 0.5, p.z * 12.0)) * 0.5 + 0.5;
  float fineFib = snoise(vec3(p.x * 34.0, p.y * 1.2, p.z * 34.0)) * 0.5 + 0.5;
  // pores: tiny dark flecks
  float pore = smoothstep(0.78, 0.95, snoise(vec3(p.x * 30.0, p.y * 2.5, p.z * 30.0)));
  float drift = snoise(p * 0.18 + 7.0) * 0.5 + 0.5;

  // Red Sanders heartwood: deep oxblood to near-black maroon, lighter ribbon stripes
  vec3 rDark  = vec3(0.045, 0.006, 0.005);
  vec3 rMid   = vec3(0.12, 0.016, 0.01);
  vec3 rLight = vec3(0.24, 0.04, 0.02);
  // Classic Sandalwood: pale honey to golden tan, very even
  vec3 cDark  = vec3(0.08, 0.032, 0.006);
  vec3 cMid   = vec3(0.15, 0.068, 0.014);
  vec3 cLight = vec3(0.22, 0.11, 0.028);

  float figure = mix(band * 0.85 + rings * 0.3, band * 0.45 + rings * 0.25, uMix);
  vec3 red = mix(mix(rDark, rMid, drift), rLight, figure * 0.65);
  vec3 cls = mix(mix(cDark, cMid, 0.5 + drift * 0.5), cLight, figure * 0.5);
  vec3 col = mix(red, cls, uMix);
  col *= 0.72 + fib * 0.4 + fineFib * 0.12;
  col *= 1.0 - pore * mix(0.35, 0.2, uMix);
  float h = fib * 0.5 + fineFib * 0.2 - pore * 0.4;
  return vec4(col, h);
}

vec3 perturbBy(vec3 surfPos, vec3 surfNorm, float h, float strength, bool front){
  vec3 dx = dFdx(surfPos); vec3 dy = dFdy(surfPos);
  vec3 r1 = cross(dy, surfNorm); vec3 r2 = cross(surfNorm, dx);
  float det = dot(dx, r1);
  det *= (float(front) * 2.0 - 1.0);
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * strength;
  return normalize(abs(det) * surfNorm - grad);
}
`;

export type WoodMaterial = THREE.MeshPhysicalMaterial & {
  userData: { uniforms: { uMix: { value: number }; uOffset: { value: THREE.Vector3 }; uScale: { value: number } } };
};

/** Every wood material created, so the scene can switch Red ↔ Classic on all of them at once. */
export const woodMaterials = new Set<WoodMaterial>();

export function createWoodMaterial(opts: { offset?: THREE.Vector3; scale?: number } = {}): WoodMaterial {
  const uniforms = {
    uMix: { value: 0 },
    uOffset: { value: opts.offset ?? new THREE.Vector3() },
    uScale: { value: opts.scale ?? 1 },
  };
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.7, // hand-rubbed oil finish
    clearcoatRoughness: 0.18,
    sheen: 0.25,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0.6, 0.35, 0.25),
    envMapIntensity: 0.9,
  }) as WoodMaterial;
  m.userData.uniforms = uniforms;

  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObjPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjPos = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE}\n${WOOD_FN}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec4 wood = sandalwood(vObjPos);
         diffuseColor.rgb = wood.rgb;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(roughnessFactor + (0.5 - wood.a) * 0.18 + uMix * 0.08, 0.2, 0.9);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
         normal = perturbBy(-vViewPosition, normal, wood.a, 0.0035, gl_FrontFacing);`,
      );
  };
  m.customProgramCacheKey = () => "sandalwood-v2";
  woodMaterials.add(m);
  return m;
}

/** Polished yellow-gold findings (rondelles, guru bead). */
export function createGoldMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#e0ad5e"),
    metalness: 1,
    roughness: 0.16,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
    envMapIntensity: 2.4,
  });
}

/** Silk tassel. */
export function createSilkMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#5a1410"),
    roughness: 0.55,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color("#d58a6a"),
    side: THREE.DoubleSide,
  });
}

/** Deep velvet for box linings. */
export function createVelvetMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#3a0b0a"),
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color("#b0504a"),
  });
}
