// AI generated file.

/**
 * terrain.js - procedural sand dunes for a three.js scene.
 *
 * No dependencies except three.js. No build step. No noise library: the noise
 * is in this file.
 *
 * Drop it in next to your scene file and use it like this:
 *
 *   import { createTerrain } from './terrain.js';
 *
 *   const terrain = createTerrain();          // or createTerrain({ seed: 7 })
 *   scene.add(terrain.mesh);
 *
 *   // once, next to your player: the plane is 5 tall, so its centre sits 2.5 up
 *   const PLAYER_LIFT = 2.5;
 *
 *   // every frame, before rendering
 *   player.position.y = terrain.getHeightAt(player.position.x, player.position.z) + PLAYER_LIFT;
 *
 * The dunes are reproducible: the same seed always builds the same terrain.
 * Tweak the numbers in TERRAIN_PARAMS below, or pass the same keys to
 * createTerrain({ ... }) for a one-off variant.
 *
 * The mesh covers worldSize x worldSize centred on the mesh position, so keep
 * the player inside +/- worldSize / 2. getHeightAt() answers outside that box
 * too, so nothing breaks if he steps off the edge.
 */

import * as THREE from 'three';

export const TERRAIN_PARAMS = {
  seed: 1337,        // any integer; same seed = same dunes every load
  worldSize: 400,    // width and depth of the mesh in world units
  segments: 256,     // grid resolution; 256 = 66k verts, drop to 128 if it is slow
  duneHeight: 14,    // peak-to-trough height in world units
  frequency: 0.016,  // dune density: bigger number = smaller, more frequent dunes
  windAngle: 0.35,   // radians; rotates the main ridge direction
};

// ---------------------------------------------------------------- small math

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (t) => t * t * (3 - 2 * t);

// Seeded PRNG, so the permutation table (and therefore the terrain) is reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- noise

// 2D gradient (Perlin) noise on a seeded permutation table, plus fBm on top of it.
function makeNoise2D(seed) {
  const rand = mulberry32(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  const perm = new Uint16Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const mix = (a, b, t) => a + t * (b - a);

  function grad(hash, x, y) {
    switch (hash & 7) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      case 3: return -x - y;
      case 4: return x;
      case 5: return -x;
      case 6: return y;
      default: return -y;
    }
  }

  function perlin(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const X = xi & 255;
    const Y = yi & 255;
    const xf = x - xi;
    const yf = y - yi;
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    const x1 = mix(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = mix(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return mix(x1, x2, v); // roughly -1 .. 1
  }

  // Fractal sum. octaves 2-4 is the useful range here.
  function fbm(x, y, octaves = 3, lacunarity = 2.0, gain = 0.5) {
    let amp = 1;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * perlin(x * freq, y * freq);
      norm += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / norm;
  }

  return { perlin, fbm };
}

// ---------------------------------------------------------------- terrain

export function createTerrain(options = {}) {
  const P = { ...TERRAIN_PARAMS, ...options };
  const { fbm } = makeNoise2D(P.seed);

  // One set of dunes. The profile is a sawtooth with a gentle windward side and
  // a straight steep lee face, which is what makes sand read as dunes rather
  // than hills. The phase is warped with noise so the ridges wander, bend and
  // pinch out instead of running as parallel stripes.
  function duneProfile(t, rise) {
    if (t < rise) {
      const s = t / rise;
      return s * s * (3 - 2 * s); // windward: eased rise into the crest
    }
    return 1 - (t - rise) / (1 - rise); // lee: straight slip face, corner at the crest
  }

  function duneSet(u, v, spacingScale, rise, amount) {
    const warp = fbm(u * 0.35 + 4.2, v * 0.35 - 8.9, 2) * 0.85;
    const phase = v * spacingScale + warp;
    const t = phase - Math.floor(phase);
    return amount * duneProfile(t, rise);
  }

  // The dune field, normalised to 0..1-ish. The mesh is built from it and
  // getHeightAt() reads it, so the two can never disagree.
  function fieldAt(x, z) {
    const f = P.frequency;
    const nx = x * f;
    const nz = z * f;

    // Wind frame: u runs across the wind, v along it. Crest lines run across
    // the wind, so the dune profile is a function of v.
    const ca = Math.cos(P.windAngle);
    const sa = Math.sin(P.windAngle);
    const u = nx * ca + nz * sa;
    const v = -nx * sa + nz * ca;

    // Main dune field, one dune per 1/frequency world units.
    const main = duneSet(u, v, 1.0, 0.75, 1.0);

    // A second, smaller set crossing at an angle: fills the troughs so the
    // field is not one clean direction of ridges.
    const a2 = P.windAngle + 1.15;
    const c2 = Math.cos(a2);
    const s2 = Math.sin(a2);
    const u2 = nx * c2 + nz * s2;
    const v2 = -nx * s2 + nz * c2;
    const cross = duneSet(u2, v2, 1.7, 0.7, 0.36);

    // Screen-blend: adds the cross dunes in the low ground, leaves the main
    // crests where they are.
    const ridge = main + (1 - main) * cross;

    // Amplitude envelope: tall ridges in places, open sand flats in others.
    const env = 0.35 + 0.65 * clamp01(0.5 + 0.5 * fbm(nx * 0.13 + 41.2, nz * 0.13 + 27.9, 2));

    // Broad swell underneath, so the ground is never dead flat.
    const swell = clamp01(0.5 + 0.5 * fbm(nx * 0.07 - 3.1, nz * 0.07 + 5.9, 3));

    return clamp01(0.12 * swell + 0.88 * ridge * env);
  }

  // Scale the field so its tallest crest is exactly duneHeight, otherwise
  // duneHeight is only a ceiling and the numbers he tweaks mean nothing.
  let peak = 0;
  const probes = 129;
  const probeSpan = P.worldSize * 1.4;
  for (let j = 0; j < probes; j++) {
    for (let i = 0; i < probes; i++) {
      const v = fieldAt(
        -probeSpan / 2 + (probeSpan * i) / (probes - 1),
        -probeSpan / 2 + (probeSpan * j) / (probes - 1),
      );
      if (v > peak) peak = v;
    }
  }
  const scale = peak > 1e-6 ? P.duneHeight / peak : P.duneHeight;

  function heightAtLocal(x, z) {
    return fieldAt(x + (P.offsetX ?? 0), z + (P.offsetZ ?? 0)) * scale;
  }

  // ------------------------------------------------------------ the mesh

  const geometry = new THREE.PlaneGeometry(P.worldSize, P.worldSize, P.segments, P.segments);
  geometry.rotateX(-Math.PI / 2); // lay it flat: local X stays X, local Y becomes -Z

  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heightAtLocal(pos.getX(i), pos.getZ(i)));
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals(); // correct normals from the displaced grid

  // ------------------------------------------------------------ vertex colours

  const cTrough = new THREE.Color('#7d5c39'); // shaded sand low down
  const cMid = new THREE.Color('#c3a173');    // open sand
  const cCrest = new THREE.Color('#f4e4c1');  // sunlit crest
  const cSlip = new THREE.Color('#8a6a43');   // steep slip face, darker

  const colors = new Float32Array(pos.count * 3);
  const nrm = geometry.attributes.normal;
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = pos.getY(i);

    // Height ramp: trough -> mid -> crest.
    const t = smoothstep(clamp01(h / P.duneHeight));
    if (t < 0.5) tmp.copy(cTrough).lerp(cMid, t * 2);
    else tmp.copy(cMid).lerp(cCrest, (t - 0.5) * 2);

    // Slope: steep faces go darker, the way a slip face sits in its own shadow.
    const slope = clamp01((1 - nrm.getY(i)) / 0.45);
    tmp.lerp(cSlip, slope * 0.65);

    // A little mottling so large areas are not one flat tone.
    const grain = 0.94 + 0.12 * clamp01(0.5 + 0.5 * fbm(x * 0.12, z * 0.12, 2));
    colors[i * 3] = Math.min(1, tmp.r * grain);
    colors[i * 3 + 1] = Math.min(1, tmp.g * grain);
    colors[i * 3 + 2] = Math.min(1, tmp.b * grain);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'terrain';
  mesh.receiveShadow = true; // shadows from the sun land on the sand
  mesh.castShadow = false;   // set true if you want the dunes to shadow themselves (costs a shadow pass)

  // ------------------------------------------------------------ public API

  // World-space height at (x, z), using the same function the mesh was built from.
  // Works outside the mesh bounds too, so it is safe at the edges of the world.
  function getHeightAt(x, z) {
    return heightAtLocal(x - mesh.position.x, z - mesh.position.z) + mesh.position.y;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return { mesh, params: P, getHeightAt, dispose };
}

export default createTerrain;
