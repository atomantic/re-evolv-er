// The Natural look: a more lifelike skin for every age, still drawn with a
// light ink line so it stays a little cartoonish. The toon look stays the
// default; this one swaps the toon materials for lit, textured ones (all
// procedural: no image files), turns on real sun shadows, adds caustics under
// water, and grades the picture per age.

import * as THREE from 'three';

// Surface kinds the natural shader knows. Each material gets one.
export const SURF = { water: 0, plain: 0, mottle: 1, sand: 2, silt: 3, mud: 4, litter: 5, grass: 6, scales: 7, fur: 8, skin: 9, chitin: 10, membrane: 11, bark: 12, rock: 13, leaf: 14, coral: 15, metal: 16 };

// How each surface reflects: roughness, and how strong the pattern and its bump are.
export const SURF_LOOK = {
  plain: { rough: 0.8, amt: 0.0, bump: 0.0, scale: 1 },
  water: { rough: 0.08, amt: 0.0, bump: 0.0, scale: 1 },
  mottle: { rough: 0.85, amt: 0.12, bump: 0.25, scale: 1.4 },
  sand: { rough: 0.95, amt: 0.1, bump: 0.6, scale: 1.0 },
  silt: { rough: 0.9, amt: 0.16, bump: 0.35, scale: 0.8 },
  mud: { rough: 0.6, amt: 0.1, bump: 0.35, scale: 1.9 },
  litter: { rough: 0.9, amt: 0.16, bump: 0.5, scale: 3.6 },
  grass: { rough: 0.95, amt: 0.15, bump: 0.3, scale: 2.2 },
  scales: { rough: 0.35, amt: 0.14, bump: 0.5, scale: 9 },
  fur: { rough: 1.0, amt: 0.2, bump: 0.55, scale: 14 },
  skin: { rough: 0.6, amt: 0.08, bump: 0.15, scale: 6 },
  chitin: { rough: 0.3, amt: 0.12, bump: 0.3, scale: 5 },
  membrane: { rough: 0.2, amt: 0.1, bump: 0.2, scale: 3 },
  bark: { rough: 0.95, amt: 0.25, bump: 0.8, scale: 2.2 },
  rock: { rough: 0.85, amt: 0.22, bump: 0.6, scale: 1.1 },
  leaf: { rough: 0.6, amt: 0.14, bump: 0.25, scale: 2.5 },
  coral: { rough: 0.8, amt: 0.25, bump: 0.7, scale: 5 },
  metal: { rough: 0.35, amt: 0.12, bump: 0.4, scale: 0.9 },
};

// Which surface each creature model wears.
export const MODEL_SURF = {
  cell: 'membrane', bacterium: 'membrane', jelly: 'membrane',
  fish: 'scales', raker: 'chitin', trilobite: 'chitin', nautilus: 'chitin', arthropod: 'chitin', millipede: 'chitin', beetle: 'chitin',
  quad: 'fur', theropod: 'scales', ape: 'fur', human: 'skin', bird: 'fur',
  cyborg: 'metal', drone: 'metal', robot: 'metal', construct: 'metal', mind: 'membrane', swarm: 'membrane',
};

// Which surface each kind of scenery wears (by the obstacle's kind or look).
export const SCENE_SURF = {
  rock: 'rock', boulder: 'rock', stone: 'rock', reef: 'coral', coral: 'coral', vent: 'rock', wall: 'rock', outcrop: 'rock', cliff: 'rock', cave: 'rock', flint: 'rock',
  tree: 'bark', trunk: 'bark', log: 'bark', acacia: 'bark', burning: 'bark', fern: 'leaf', kelp: 'leaf', leaves: 'leaf', bush: 'leaf', grass: 'grass',
  tower: 'metal', stall: 'metal', crate: 'metal', furnace: 'metal', mast: 'metal', bulkhead: 'metal', pillar: 'metal', mirrorwall: 'metal', monolith: 'rock', spire: 'metal',
};

// Per age: the natural palette (merged over the toon one), the ground's
// surface and colour patches, and the grade.
export const SKINS = {
  pool: {
    name: 'warm shallows',
    pal: { sky: 0x4a7a5a, fog: 0x4f7c5e, near: 4, far: 52, ground: 0x5a5a3a, ground2: 0x6e6a44, hemi: [0xd8f0c8, 0x3a4a2a, 1.6], sun: [0xfff0c0, 2.6], ink: 0x0e1a12, water: 0x9ad8a8 },
    ground: 'silt', patches: [[0x3a4a2a, 0.11, 0.62], [0x7a6a48, 0.05, 0.58], [0x2a5a3a, 0.2, 0.7]],
    caustic: 0.55, sky2: 0x183a28,
    grade: { sat: 0.95, contrast: 1.06, tint: [1.0, 1.03, 0.94], outline: 0.32, bloom: 0.7, exposure: 0.1, vignette: 0.34 },
  },
  reef: {
    name: 'sunlit reef',
    pal: { sky: 0x1e7fa8, fog: 0x1f86ad, near: 6, far: 64, ground: 0xd8c8a0, ground2: 0xc4b088, hemi: [0xc8f0ff, 0x2a6a7a, 1.3], sun: [0xfff8e0, 2.4], ink: 0x0a2230, water: 0x9ae4ff },
    ground: 'sand', patches: [[0x8a9a60, 0.09, 0.66], [0xeadcb4, 0.04, 0.55]],
    caustic: 1.0, sky2: 0x0a3a5a,
    grade: { sat: 1.08, contrast: 1.08, tint: [0.94, 1.01, 1.05], outline: 0.3, bloom: 0.5, exposure: -0.05, vignette: 0.3 },
  },
  shore: {
    name: 'grey Devonian coast',
    pal: { sky: 0xb8c8cc, fog: 0xbcc8c8, near: 20, far: 130, ground: 0x7a6e58, ground2: 0x5e6440, hemi: [0xeef4f4, 0x5a5446, 1.4], sun: [0xfff0dc, 2.6], ink: 0x16140e, water: 0x245a66 },
    ground: 'mud', patches: [[0x4a5a30, 0.08, 0.6], [0x8a7a5e, 0.05, 0.56], [0x3a3a2c, 0.14, 0.72]],
    caustic: 0, sky2: 0x7a9aac,
    grade: { sat: 0.88, contrast: 1.08, tint: [0.98, 1.0, 1.02], outline: 0.3, bloom: 0.5, exposure: 0.05, vignette: 0.3 },
  },
  night: {
    name: 'moonlit fern forest',
    pal: { sky: 0x18264a, fog: 0x1c2a4c, near: 10, far: 66, ground: 0x5a6a50, ground2: 0x4a5a40, hemi: [0xa8bcff, 0x3a4a36, 3.0], sun: [0xc0d0ff, 3.4], ink: 0x05070c },
    ground: 'litter', patches: [[0x6a5a40, 0.1, 0.58], [0x3e5e44, 0.16, 0.64]],
    caustic: 0, sky2: 0x050a1c,
    grade: { sat: 0.85, contrast: 1.04, tint: [0.94, 0.98, 1.08], outline: 0.34, bloom: 1.0, exposure: 0.55, vignette: 0.38 },
  },
  canopy: {
    name: 'dappled forest',
    pal: { sky: 0xc4dcc0, fog: 0x9ab896, near: 12, far: 100, ground: 0x4a4a28, ground2: 0x5e4a2a, hemi: [0xf0ffe0, 0x2a3218, 1.4], sun: [0xfff0c8, 3.2], ink: 0x10140a },
    ground: 'litter', patches: [[0x3a5a22, 0.12, 0.6], [0x6a5430, 0.06, 0.55]],
    caustic: 0, sky2: 0x6a9ac0,
    grade: { sat: 1.0, contrast: 1.08, tint: [1.0, 1.02, 0.95], outline: 0.32, bloom: 0.6, exposure: 0.05, vignette: 0.32 },
  },
  savanna: {
    name: 'golden savanna',
    pal: { sky: 0xf2c48a, fog: 0xe6b88a, near: 26, far: 150, ground: 0xb8a060, ground2: 0x9a8448, hemi: [0xfff0d8, 0x5a4428, 1.3], sun: [0xffd0a0, 3.0], ink: 0x1c1008, dusk: { sky: 0x4a3050, fog: 0x3a2c48, hemi: 0x7a6aa0, sun: 0xff8050 } },
    ground: 'grass', patches: [[0x8a5a34, 0.07, 0.62], [0xc8b878, 0.05, 0.55], [0x6a6a38, 0.12, 0.68]],
    caustic: 0, sky2: 0x5a7ab8,
    grade: { sat: 1.02, contrast: 1.08, tint: [1.04, 1.0, 0.94], outline: 0.32, bloom: 0.8, exposure: 0.05, vignette: 0.34 },
  },
  city: {
    name: 'wet neon undercity',
    pal: { sky: 0x1a1a30, fog: 0x22203c, near: 12, far: 84, ground: 0x4c4a56, ground2: 0x3a3844, hemi: [0xbcb4e8, 0x3a3444, 2.8], sun: [0xb0c8ff, 2.4], ink: 0x05050a },
    ground: 'mud', patches: [[0x26263a, 0.12, 0.58], [0x5e5862, 0.06, 0.6]],
    caustic: 0, sky2: 0x08081a,
    grade: { sat: 1.05, contrast: 1.08, tint: [1.0, 0.98, 1.04], outline: 0.32, bloom: 1.0, exposure: 0.42, vignette: 0.38 },
  },
  lattice: {
    name: 'cold light of the lattice',
    pal: { sky: 0x05162a, fog: 0x082038, near: 14, far: 86, ground: 0x2e5a7a, ground2: 0x264a68, hemi: [0xb8e8ff, 0x24485e, 3.2], sun: [0xd8f4ff, 2.6], ink: 0x02070e },
    ground: 'metal', patches: [[0x3a7290, 0.08, 0.6]],
    caustic: 0, sky2: 0x02060e,
    grade: { sat: 1.0, contrast: 1.08, tint: [0.96, 1.0, 1.05], outline: 0.32, bloom: 0.9, exposure: 0.45, vignette: 0.36 },
  },
  chorus: {
    name: 'starlight on old mirrors',
    pal: { sky: 0x0a0718, fog: 0x1c1436, near: 22, far: 120, ground: 0x4a3c60, ground2: 0x3a2e54, hemi: [0xffe4cc, 0x3a2c58, 2.0], sun: [0xffdca8, 3.0], ink: 0x06040c },
    ground: 'sand', patches: [[0x6a5a78, 0.06, 0.58], [0x2c2244, 0.12, 0.62]],
    caustic: 0, sky2: 0x03020a,
    grade: { sat: 1.05, contrast: 1.08, tint: [1.03, 0.99, 1.02], outline: 0.32, bloom: 1.0, exposure: 0.25, vignette: 0.36 },
  },
};

export const TOON_GRADE = { sat: 1, contrast: 1, tint: [1, 1, 1], outline: 0.85, bloom: 0.9, exposure: 0, vignette: 0.32, grain: 0.016 };

// ------------------------------------------------------------------ the shader

const NOISE = /* glsl */ `
  uniform float uSurfKind, uSurfScale, uSurfAmt, uSurfBump, uNatTime, uCaustic, uCausticTop;
  varying vec3 vNatWorld;
  varying vec3 vNatObj;
  float nHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float nNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(nHash(i), nHash(i + vec3(1,0,0)), f.x), mix(nHash(i + vec3(0,1,0)), nHash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(nHash(i + vec3(0,0,1)), nHash(i + vec3(1,0,1)), f.x), mix(nHash(i + vec3(0,1,1)), nHash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float nFbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * nNoise(p); p *= 2.03; a *= 0.5; } return s; }
  // distance to the nearest cell centre, the edge distance, and that cell's id
  vec3 nCells(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0, id = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(x, y, z);
      vec3 o = vec3(nHash(i + g), nHash(i + g + 17.1), nHash(i + g + 31.7));
      float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; id = nHash(i + g + 5.3); } else if (d < d2) d2 = d;
    }
    return vec3(d1, d2 - d1, id);
  }
  // height (x) and colour shift (y) of the surface at p
  vec2 natSurface(vec3 p, float kind) {
    if (kind < 0.5) return vec2(0.0);
    if (kind < 1.5) { float n = nFbm(p); return vec2(n, n - 0.5); }                                   // mottle
    if (kind < 2.5) {                                                                                    // sand: ripples
      float w = nFbm(p * 0.6) * 4.0;
      float r = sin(p.x * 3.2 + p.z * 1.1 + w);
      float n = nNoise(p * 6.0);
      return vec2(r * 0.5 + n * 0.25, r * 0.15 + (n - 0.5) * 0.6);
    }
    if (kind < 3.5) { float n = nFbm(p * 0.8); float s = nNoise(p * 7.0); return vec2(n + s * 0.2, (n - 0.5) * 1.2 + (s - 0.5) * 0.3); } // silt
    if (kind < 4.5) {                                                                                    // mud: cracked
      vec3 c = nCells(p * 0.9 + nFbm(p) * 0.3);
      float crack = smoothstep(0.0, 0.035, c.y);
      float n = nFbm(p * 2.0);
      return vec2(crack * 0.6 + n * 0.4, (crack - 1.0) * 0.6 + (c.z - 0.5) * 0.3 + (n - 0.5) * 0.5);
    }
    if (kind < 5.5) {                                                                                    // leaf litter
      vec3 c = nCells(p * 1.2);
      float leaf = 1.0 - smoothstep(0.25, 0.6, c.x);
      return vec2(leaf * 0.7 + nNoise(p * 5.0) * 0.3, (c.z - 0.5) * 1.6 + (leaf - 0.5) * 0.4);
    }
    if (kind < 6.5) {                                                                                    // dry grass: streaks
      vec3 q = vec3(p.x * 4.0, p.y, p.z * 0.7);
      float s = nNoise(q * 3.0), n = nFbm(p * 0.7);
      return vec2(s * 0.7 + n * 0.3, (s - 0.5) * 0.8 + (n - 0.5) * 0.9);
    }
    if (kind < 7.5) {                                                                                    // scales
      vec3 c = nCells(p);
      float sc = smoothstep(0.0, 0.12, c.y);
      return vec2(sc, (sc - 0.7) * 0.6 + (c.z - 0.5) * 0.3);
    }
    if (kind < 8.5) {                                                                                    // fur: fine strands
      vec3 q = vec3(p.x * 0.35, p.y * 3.0, p.z * 0.35);
      float s = nNoise(q * 2.0) * 0.6 + nNoise(p * 4.0) * 0.4;
      return vec2(s, (s - 0.5) * 1.0 + (nFbm(p * 0.15) - 0.5) * 0.6);
    }
    if (kind < 9.5) { float n = nFbm(p); float pore = nNoise(p * 8.0); return vec2(n * 0.6 + pore * 0.4, (n - 0.5) * 0.5); } // skin
    if (kind < 10.5) { vec3 c = nCells(p * 0.6); float plate = smoothstep(0.0, 0.05, c.y); float n = nNoise(p * 3.0); return vec2(plate * 0.6 + n * 0.4, (plate - 0.8) * 0.5 + (n - 0.5) * 0.4); } // chitin
    if (kind < 11.5) { float n = nFbm(p + uNatTime * 0.2); return vec2(n, (n - 0.5) * 0.8); }       // membrane
    if (kind < 12.5) {                                                                                   // bark: vertical grooves
      float g = sin(atan(p.x, p.z) * 14.0 + nFbm(p * vec3(1.0, 0.25, 1.0)) * 6.0);
      float n = nNoise(p * 4.0);
      return vec2(g * 0.5 + n * 0.3, g * 0.25 + (n - 0.5) * 0.4);
    }
    if (kind < 13.5) { float n = nFbm(p); vec3 c = nCells(p * 0.7); float cr = smoothstep(0.0, 0.06, c.y); return vec2(n * 0.7 + cr * 0.3, (n - 0.5) * 1.0 + (cr - 1.0) * 0.5); } // rock
    if (kind < 14.5) { float v = abs(sin(p.x * 6.0 + p.z * 2.0)); float n = nNoise(p * 3.0); return vec2(v * 0.3 + n * 0.5, (n - 0.5) * 0.8 - (1.0 - smoothstep(0.0, 0.15, v)) * 0.3); } // leaf: veins
    if (kind < 15.5) { vec3 c = nCells(p); float pit = smoothstep(0.1, 0.4, c.x); return vec2(pit, (pit - 0.5) * 0.7 + (c.z - 0.5) * 0.3); } // coral: polyps
    vec3 q = abs(fract(p + vec3(0.37, 0.21, 0.43)) - 0.5);                                              // metal: panels, brushed
    float seam = smoothstep(0.0, 0.03, 0.5 - max(q.x, max(q.y, q.z)));
    float br = nNoise(p * vec3(3.0, 22.0, 3.0));
    return vec2(seam * 0.7 + br * 0.15, (seam - 1.0) * 0.7 + (br - 0.5) * 0.35);
  }
  float natCaustic(vec2 p, float t) {
    vec2 q = mod(p * 0.5, 6.28318) - 250.0;
    vec2 i = q; float c = 1.0;
    for (int n = 0; n < 4; n++) {
      float tt = t * (1.0 - (3.5 / float(n + 1)));
      i = q + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
      c += 1.0 / length(vec2(q.x / (sin(i.x + tt) / 0.005), q.y / (cos(i.y + tt) / 0.005)));
    }
    c /= 4.0;
    c = 1.17 - pow(c, 1.4);
    return pow(abs(c), 8.0);
  }
`;

// Patch a MeshStandardMaterial into the natural look. `u` holds the uniforms
// shared by every material (time, caustics); `surf` is this material's own.
export function naturalize(m, shared, surf) {
  const look = SURF_LOOK[surf] || SURF_LOOK.mottle;
  const own = {
    uSurfKind: { value: SURF[surf] ?? 1 },
    uSurfScale: { value: look.scale },
    uSurfAmt: { value: look.amt },
    uSurfBump: { value: look.bump },
  };
  m.userData.surf = own;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    Object.assign(sh.uniforms, own, { uNatTime: shared.uNatTime, uCaustic: shared.uCaustic, uCausticTop: shared.uCausticTop });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vNatWorld;
        varying vec3 vNatObj;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vNatWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vNatObj = transformed * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 natP = vNatObj * uSurfScale;
        float natFar = 1.0 - smoothstep(25.0, 70.0, length(vViewPosition));
        vec2 natS = natSurface(natP, uSurfKind);
        diffuseColor.rgb *= 1.0 + natS.y * uSurfAmt * 2.0;
        // a little light let through at the rim: wet, alive
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.0));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (natS.x - 0.5) * 0.25, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uSurfBump > 0.0 && natFar > 0.0) {
          float natH = natS.x * uSurfBump * natFar * 0.06;
          vec2 dHdxy = vec2(dFdx(natH), dFdy(natH));
          vec3 vSx = dFdx(-vViewPosition), vSy = dFdy(-vViewPosition);
          vec3 R1 = cross(vSy, normal), R2 = cross(normal, vSx);
          float fDet = dot(vSx, R1) * faceDirection;
          vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
          normal = normalize(abs(fDet) * normal - vGrad);
        }`)
      .replace('#include <opaque_fragment>', `
        if (uCaustic > 0.0) {
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          float up = clamp(wn.y * 1.2, 0.0, 1.0);
          float depthK = clamp(1.0 - (uCausticTop - vNatWorld.y) / 30.0, 0.3, 1.0);
          outgoingLight += diffuseColor.rgb * natCaustic(vNatWorld.xz, uNatTime * 0.6) * uCaustic * up * depthK * 1.6;
        }
        #include <opaque_fragment>`);
  };
  const key = m.customProgramCacheKey?.() || '';
  m.customProgramCacheKey = () => `nat-${key}`;
  m.roughness = look.rough;
  m.metalness = 0;
  if (surf === 'membrane') { m.roughness = 0.25; }
  return m;
}

// The pieces of a palette the natural skin replaces.
export function skinPalette(base, id) {
  const s = SKINS[id];
  if (!s) return base;
  return { ...base, ...s.pal, dusk: s.pal.dusk || base.dusk };
}

export const natUniforms = () => ({ uNatTime: { value: 0 }, uCaustic: { value: 0 }, uCausticTop: { value: 10 } });

export const SKIN_KEY = 're-evolver-skin-v1';
export const _c = new THREE.Color();
