// Endustriyel PBR malzemeleri. Doku dosyasi yok: yuzey detayi nesne uzayinda hesaplanir.
import { Color, Data3DTexture, DoubleSide, FrontSide, LinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, Plane, RedFormat, RepeatWrapping, UnsignedByteType, type Material } from 'three';
import type { MatId } from '../spec/types.ts';

interface Def { c: number; m: number; r: number; /** Kabartma genligi, olcegi (1/mm). */ bump?: [number, number]; /** Firca izi siddeti. */ brush?: number; /** Torna izi: cizgiler eksen (x) cevresinde halkadir. Nesne normali 1'den kisa olan yuzeyde (freze, cekme cubuk) boyunadir. */ ring?: boolean; /** Leke/asinma. */ wear?: number; e?: number; ei?: number; op?: number; clear?: number; tr?: number }

const D: Record<MatId, Def> = {
  beyaz: { c: 0xd9dcd6, m: 0, r: 0.42, bump: [0.05, 0.55], wear: 0.04 },
  krem: { c: 0xd2d0c2, m: 0, r: 0.5, bump: [0.05, 0.5], wear: 0.08 },
  gri: { c: 0x747b81, m: 0.05, r: 0.5, bump: [0.05, 0.4], wear: 0.1 },
  aggri: { c: 0xb9bcb8, m: 0, r: 0.48, bump: [0.06, 0.5], wear: 0.05 },
  siyah: { c: 0x323539, m: 0.05, r: 0.5, bump: [0.08, 0.6], wear: 0.06 },
  siyahduz: { c: 0x0a0b0c, m: 0, r: 0.6 },
  dokum: { c: 0x1e2022, m: 0.12, r: 0.62, bump: [0.16, 0.2], wear: 0.14 },
  celik: { c: 0x8a8e93, m: 1, r: 0.36, brush: 0.12, wear: 0.06 },
  taslanmis: { c: 0xc3c7cb, m: 1, r: 0.2, brush: 0.1 },
  krom: { c: 0xe4e6e8, m: 1, r: 0.07 },
  paslanmaz: { c: 0xb4b7b8, m: 1, r: 0.33, brush: 0.2, wear: 0.08 },
  aluminyum: { c: 0xb9bdc2, m: 1, r: 0.42, brush: 0.14 },
  pirinc: { c: 0xd0a548, m: 1, r: 0.25, brush: 0.12 },
  bakir: { c: 0xc4764a, m: 1, r: 0.3 },
  oksit: { c: 0x1b1c1f, m: 0.85, r: 0.44 },
  cinko: { c: 0xb0b5b3, m: 1, r: 0.34, wear: 0.05 },
  plastik: { c: 0x141517, m: 0, r: 0.4 },
  kaucuk: { c: 0x101011, m: 0, r: 0.82, bump: [0.05, 0.8] },
  kirmizi: { c: 0xb3140f, m: 0, r: 0.35, clear: 0.4 },
  turuncu: { c: 0xe8471b, m: 0, r: 0.52 },
  sari: { c: 0xe9b911, m: 0, r: 0.42 },
  yesil: { c: 0x0b7a4a, m: 0, r: 0.6, bump: [0.05, 0.9] },
  mavi: { c: 0x1560b8, m: 0, r: 0.38 },
  lacivert: { c: 0x142a63, m: 0, r: 0.55 },
  cam: { c: 0x9fb4b4, m: 0, r: 0.05, op: 0.24, clear: 1 },
  seffaf: { c: 0xe8ecec, m: 0, r: 0.22, op: 0.42 },
  karbur: { c: 0xc89a2c, m: 0.9, r: 0.28 },
  pcb: { c: 0x0c4a2b, m: 0.1, r: 0.5 },
  isikkirmizi: { c: 0x4a0503, m: 0, r: 0.35, e: 0xff0c14, ei: 1.2 },
  isikyesil: { c: 0x06391a, m: 0, r: 0.35, e: 0x19ff68, ei: 2 },
  isikbeyaz: { c: 0xffffff, m: 0, r: 0.35, e: 0xf2f7ff, ei: 3 },
  sivi: { c: 0xe6ead8, m: 0, r: 0.12, op: 0.82, clear: 1 }, yagsari: { c: 0xc98a1c, m: 0, r: 0.15, op: 0.75, clear: 1 },
  led: { c: 0xffffff, m: 0, r: 0.35 },
  tusbeyaz: { c: 0xd8d9d4, m: 0, r: 0.45 }, tusturkuaz: { c: 0x1b93a6, m: 0, r: 0.45 }, tusgri: { c: 0x8f918f, m: 0, r: 0.5 },
  tusmavi: { c: 0x6db4dc, m: 0, r: 0.4 }, tusyesil: { c: 0x1f9a34, m: 0, r: 0.4 }, tusbej: { c: 0xd3ab63, m: 0, r: 0.42 },
  zemin: { c: 0x3d5059, m: 0, r: 0.62 },
};

/** Gurultu kafesi: 64^3 rastgele deger. Dogrusal suzme ile tek doku okumasi, piksel basina karma hesabindan cok daha ucuzdur. */
const lattice = (): Data3DTexture => { const n = 64, d = new Uint8Array(n * n * n); let s = 0x2f6e2b1; for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = s & 255; } const t = new Data3DTexture(d, n, n, n); t.format = RedFormat; t.type = UnsignedByteType; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const uNz = { value: lattice() };
const NOISE = /* glsl */`uniform highp sampler3D uNz;
float aN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return texture(uNz, (i+f+.5)*.015625).r; }`;

export const section = new Plane();
/** Paylasilan tekbicimler. */
export const U = { uCap: { value: 0 }, uTime: { value: 0 } };

/** Ornek rengi kodlamasi: r >= 8 ise hayalet (rontgen) parca; r - 10 = opaklik. */
export const GHOST = 10;

export const patch = (m: MeshStandardMaterial, d: Partial<Def>, id: string): void => {
  m.onBeforeCompile = s => {
    s.uniforms.uCap = U.uCap; s.uniforms.uNz = uNz;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj; varying vec3 vObjN; uniform float uCap; uniform mat3 normalMatrix;\nfloat aGhost = 0.;\n${NOISE}`)
      .replace('#include <color_fragment>', /* glsl */`
        #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
          vec3 aTint = vColor.rgb;
          if (aTint.r >= 8.) {
            aGhost = aTint.r - ${GHOST.toFixed(1)};
            float d = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
            vec3 gn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); float gf = 1. - abs(dot(gn, normalize(vViewPosition)));
            if (d > mix(aGhost * .4, .6, gf * gf * gf) * mix(smoothstep(.35, 1.9, length(vViewPosition)), 1., step(.25, aGhost))) discard;
            gl_FragColor = vec4(mix(vec3(.30,.40,.46), vec3(.62,.80,.90), gf), 1.); return;
            aTint = vec3(1.);
          }
          diffuseColor.rgb *= aTint;
        #endif
        ${d.wear ? `{ float w = aN(vObj*.011)*.6 + aN(vObj*.047)*.3 + aN(vObj*.21)*.1; diffuseColor.rgb *= 1. + ${(d.wear * 1.6).toFixed(3)}*(w-.5); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${d.wear ? `roughnessFactor = clamp(roughnessFactor + ${(d.wear * 0.9).toFixed(3)}*(aN(vObj*.03)-.5), .04, 1.);` : ''}
        ${d.brush ? `{ vec3 a = abs(${d.ring ? 'normalize(vObjN)' : 'vObjN'}); vec3 q = a.y > .6 ? vObj.xzy : (a.x > .6 ? vObj.zyx : vObj); float f = 1. - smoothstep(.4, 2.5, length(fwidth(vObj)) ); roughnessFactor = clamp(roughnessFactor + f*${d.brush.toFixed(3)}*(aN(${d.ring ? '(length(vObjN) > .8 ? vec3((a.x > .6 ? length(vObj.yz) : vObj.x)*5., 0., 0.) : vec3(q.x*.05, q.y*4., q.z*4.))' : 'vec3(q.x*.05, q.y*4., q.z*4.)'})-.5)*2., .05, 1.); }` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${d.bump ? `{ vec3 q = vObj*${d.bump[1].toFixed(3)}; float f = 1. - smoothstep(.25, 1.2, length(fwidth(q)));
          if (f > 0.) { float e=.35, n0=aN(q); vec3 g = vec3(aN(q+vec3(e,0,0))-n0, aN(q+vec3(0,e,0))-n0, aN(q+vec3(0,0,e))-n0)/e; normal = normalize(normal - f*${d.bump[0].toFixed(3)}*(normalMatrix*g)*.001); } }` : ''}`)
      .replace('#include <emissivemap_fragment>', id === 'apex-led' ? '{ float aG = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); if (aG > 1.01) { diffuseColor.rgb /= aG; totalEmissiveRadiance = diffuseColor.rgb * min(aG, 7.) * .3; diffuseColor.rgb *= .25; } }' : '#include <emissivemap_fragment>')
      .replace('#include <opaque_fragment>', /* glsl */`#include <opaque_fragment>
        if (uCap > .5 && !gl_FrontFacing) { float h = step(.5, fract((gl_FragCoord.x + gl_FragCoord.y)/9.)); gl_FragColor.rgb = diffuse*.55 + mix(vec3(.24,.05,.02), vec3(.62,.15,.05), h); }
        if (aGhost > 0.) { float fr = pow(1.-abs(dot(normal, normalize(vViewPosition))), 2.); gl_FragColor.rgb = mix(vec3(.10,.17,.22), vec3(.45,.75,.9), fr); }`);
  };
  m.customProgramCacheKey = () => id;
};

const cache = new Map<string, MeshStandardMaterial>(), extra = new Set<Material>();
/** Kesit duzlemine uyan ek malzeme (stok, etiket). */
export const follow = <T extends Material>(m: T): T => { extra.add(m); return m; };
export const mat = (id: MatId): MeshStandardMaterial => {
  let m = cache.get(id);
  if (m) return m;
  const d = D[id];
  const base = { color: d.c, metalness: d.m, roughness: d.r, side: FrontSide };
  m = d.clear || d.op ? new MeshPhysicalMaterial({ ...base, clearcoat: d.clear ?? 0, clearcoatRoughness: 0.12 }) : new MeshStandardMaterial(base);
  if (d.e) { m.emissive = new Color(d.e); m.emissiveIntensity = d.ei ?? 1; }
  if (d.op) { m.transparent = true; m.opacity = d.op; m.depthWrite = false; m.side = DoubleSide; }
  patch(m, d, `apex-${id}`);
  cache.set(id, m);
  return m;
};
export const matDef = (id: MatId): Def => D[id];

/** Kesit duzlemi acik/kapali. */
export const setSection = (on: boolean): void => {
  U.uCap.value = on ? 1 : 0;
  for (const m of extra) { m.clippingPlanes = on ? [section] : null; m.needsUpdate = true; }
  for (const [id, m] of cache) {
    const tr = !!D[id as MatId].op, side = on || tr ? DoubleSide : FrontSide, cp = on ? [section] : null;
    if (m.side !== side || !!m.clippingPlanes !== !!cp) { m.side = side; m.clippingPlanes = cp; m.needsUpdate = true; }
  }
};
export const eachMat = (f: (m: Material) => void): void => cache.forEach(f);

/** Asinmis mavi epoksi zemin; metre uzayinda gurultu. */
export const floorMat = (): MeshStandardMaterial => {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, envMapIntensity: 0.7 });
  m.onBeforeCompile = s => {
    s.uniforms.uNz = uNz;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj; float aW;\n${NOISE}`)
      .replace('#include <color_fragment>', `vec3 q = vObj; float a = aN(q*1.3)*.5 + aN(q*3.7+4.)*.3 + aN(q*11.)*.2, b = aN(q*2.1+9.)*.45 + aN(q*7.+2.)*.3 + aN(q*31.)*.25;
        aW = smoothstep(.56, .66, b); float sp = smoothstep(.70, .8, aN(q*46.)*.6 + aN(q*120.)*.4);
        diffuseColor.rgb = mix(vec3(.022,.043,.056), vec3(.05,.088,.106), a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.082,.08,.072), aW*.62); diffuseColor.rgb *= 1. - .3*sp;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.42 + .2*aN(q*5.), .86, aW);');
  };
  return m;
};
