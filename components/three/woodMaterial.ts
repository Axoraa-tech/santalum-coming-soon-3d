import * as THREE from "three";

// A solid (volumetric) wood shader: growth rings and fibres are computed from the
// object-space position, so cut faces show real end-grain and nothing looks "wrapped".
// uMix blends from red sandalwood (0) to white sandalwood (1).

const noise = /* glsl */ `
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
`;

const vertexShader = /* glsl */ `
uniform vec3 uOffset;
uniform float uScale;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
void main(){
  vObj = position * uScale + uOffset;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragmentShader = /* glsl */ `
uniform float uMix;
uniform float uTime;
uniform float uSapwood;   // radius where sapwood starts (object units), <=0 disables
uniform float uRings;
uniform float uFade;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
${noise}

// Red sandalwood — deep oxblood heartwood, near-black rings, pale sapwood
const vec3 R_HEART = vec3(0.36, 0.06, 0.038);
const vec3 R_RING  = vec3(0.14, 0.02, 0.016);
const vec3 R_SAP   = vec3(0.78, 0.60, 0.42);
// White sandalwood — pale golden heartwood, honey rings, cream sapwood
const vec3 W_HEART = vec3(0.80, 0.62, 0.38);
const vec3 W_RING  = vec3(0.56, 0.38, 0.19);
const vec3 W_SAP   = vec3(0.93, 0.86, 0.71);

void main(){
  vec3 p = vObj;
  float warp = snoise(p * vec3(1.1, 0.18, 1.1)) * 0.3 + snoise(p * vec3(2.6, 0.6, 2.6)) * 0.06;
  float r = length(p.xz) + warp;

  // growth rings
  float rings = fract(r * uRings);
  float ringLine = smoothstep(0.0, 0.18, rings) * smoothstep(1.0, 0.55, rings);
  ringLine = 1.0 - ringLine;
  // longitudinal fibres
  float fibre = snoise(vec3(p.x * 55.0, p.y * 1.6, p.z * 55.0)) * 0.5 + 0.5;
  float fleck = smoothstep(0.62, 0.95, snoise(p * vec3(18.0, 3.0, 18.0)) * 0.5 + 0.5);
  float tone = snoise(p * 0.6) * 0.5 + 0.5;

  vec3 heart = mix(R_HEART, W_HEART, uMix);
  vec3 ring  = mix(R_RING,  W_RING,  uMix);
  vec3 sap   = mix(R_SAP,   W_SAP,   uMix);

  vec3 col = heart * (0.82 + tone * 0.32);
  col = mix(col, ring, ringLine * 0.75);
  col *= 0.88 + fibre * 0.2;
  col = mix(col, ring, fleck * 0.25);
  if (uSapwood > 0.0) {
    float s = smoothstep(uSapwood - 0.05, uSapwood + 0.06, length(p.xz) + warp * 0.4);
    col = mix(col, sap * (0.9 + fibre * 0.12), s);
  }

  // lighting: warm key, cool-ish fill, rim — satin, oil-finished surface
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L1 = normalize(vec3(0.6, 0.9, 0.8));
  vec3 L2 = normalize(vec3(-0.8, -0.2, 0.4));
  float d1 = max(dot(N, L1), 0.0);
  float d2 = max(dot(N, L2), 0.0);
  vec3 H = normalize(L1 + V);
  float spec = pow(max(dot(N, H), 0.0), 48.0) * (0.22 + fibre * 0.12);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  vec3 lit = col * (0.28 + d1 * vec3(1.05, 0.95, 0.82) + d2 * vec3(0.22, 0.2, 0.2));
  lit += spec * vec3(1.0, 0.86, 0.66);
  lit += fres * mix(vec3(0.75, 0.32, 0.18), vec3(0.95, 0.8, 0.55), uMix) * 0.35;

  // gentle tone map + gamma
  lit = lit / (lit + vec3(0.85)) * 1.55;
  lit = pow(lit, vec3(1.0 / 2.2));
  gl_FragColor = vec4(lit, uFade);
}
`;

export function createWoodMaterial(opts: { offset?: THREE.Vector3; scale?: number; sapwood?: number; rings?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: {
      uMix: { value: 0 },
      uTime: { value: 0 },
      uOffset: { value: opts.offset ?? new THREE.Vector3() },
      uScale: { value: opts.scale ?? 1 },
      uSapwood: { value: opts.sapwood ?? -1 },
      uRings: { value: opts.rings ?? 9 },
      uFade: { value: 1 },
    },
  });
}

/** Polished gold / brass for jewellery findings: spacer beads and the inlay band. */
export function createGoldMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uMix: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vW;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uMix; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        vec3 L = normalize(vec3(0.6, 0.9, 0.8));
        vec3 base = mix(vec3(0.78, 0.5, 0.17), vec3(0.85, 0.6, 0.25), uMix);
        float d = max(dot(N, L), 0.0);
        vec3 R = reflect(-V, N);
        // fake studio environment: bright top, dark floor, a soft horizon band
        float env = smoothstep(-0.2, 0.9, R.y) * 0.9 + exp(-pow(R.y * 4.0, 2.0)) * 0.5;
        float spec = pow(max(dot(reflect(-L, N), V), 0.0), 60.0);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);
        vec3 col = base * (0.1 + d * 0.45 + env * 0.55) + spec * vec3(1.0, 0.85, 0.55) + fres * base * 0.3;
        col = col / (col + vec3(0.9)) * 1.7;
        gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
      }`,
  });
}
