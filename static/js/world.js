import * as THREE from "three"
import { Sky } from "three/addons/objects/Sky.js";
import {createTerrain} from "./terrain.js"

const PATCH_SIZE = 100;
const PATCH_RADIUS = 2;
const PLANTS = [
  { src: "/static/plants-transparent/cactus-01.png", height: 3.2, aspect: 287 / 316 },
  { src: "/static/plants-transparent/cactus-04-3d.png", height: 3.1, aspect: 201 / 295 },
  { src: "/static/plants-transparent/plant-03.png", height: 2.1, aspect: 110 / 158 },
  { src: "/static/plants-transparent/plant-15.png", height: 1.8, aspect: 72 / 106 },
  { src: "/static/plants-transparent/plant-16.png", height: 1.7, aspect: 144 / 177 },
  { src: "/static/plants-transparent/plant-20.png", height: 2.2, aspect: 58 / 102}
]

const plantTextures = new Map();
const plantGeometry = new THREE.PlaneGeometry(1, 1);

function randomForPatch(gridX, gridZ) {
  let state = (
    Math.imul(gridX + 4096, 73812300) ^ Math.imul(gridZ + 4096, 19066501)
  ) >>> 0; // Stateh
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294561931;
  }
}

function getPlantTexture(src) {
  if (!plantTextures.has(src)) {
    const texture = new THREE.TextureLoader().load(src);
    texture.colorSpace = THREE.SRGBColorSpace;
    plantTextures.set(src, texture);
  }
  return plantTextures.get(src);
}

export function createWorld(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2)
    sun.position.set(5,10,5)
  scene.add(sun)

  const patches = new Map();

  let lastGridX = null
  let lastGridZ = null;

  function placePatch(gridX, gridZ) {
    const key = `${gridX},${gridZ}`;

    if (patches.has(key)) return patches.get(key);

    const patch = createTerrainPatch(scene, gridX, gridZ);

    patches.set(key, patch);

    return patch;
  }

  placePatch(0, 0); // Placing

  function removePatch(key, patch) {
    scene.remove(patch.mesh);
    patch.mesh.geometry.dispose();
    patch.mesh.material.dispose();
    patches.delete(key);
  }

  return {
    placePatch,
    checkPlayer(position) {
      const gridX = Math.floor(position.x / PATCH_SIZE + 0.5);
      const gridZ = Math.floor(position.z / PATCH_SIZE + 0.5);

      for (let x = gridX - PATCH_RADIUS; x <= gridX + PATCH_RADIUS; x++) {
        for (let z = gridZ - PATCH_RADIUS; z <= gridZ + PATCH_RADIUS; z++) {
          placePatch(x, z);
        }
      }

      for (const [key, patch] of patches) {
        if (
          Math.abs(patch.gridX - gridX) > PATCH_RADIUS ||
          Math.abs(patch.gridZ - gridZ) > PATCH_RADIUS
        ) {
          removePatch(key, patch);
        }
      }
    },
    getHeightAt(x, z) {
      const gridX = Math.floor(x / PATCH_SIZE + 0.5);
      const gridZ = Math.floor(z / PATCH_SIZE + 0.5);

      const patch = placePatch(gridX, gridZ)
      return patch.terrain.getHeightAt(x,z)
    }
  }
}

export function createSky(scene) {
  const sky = new Sky();
  sky.scale.setScalar(1000);
  scene.add(sky) // Adding sky to scene

  const u = sky.material.uniforms;
  u.mieCoefficient.value = 0.005 // horizons scattering

  u.rayleigh.value = 2;

  u.sunPosition.value.set(1,0.15,0.6).normalize()

  return sky;
}


export function createTerrainPatch(scene, gridX = 0, gridZ = 0) {
  const terrain = createTerrain({ worldSize: PATCH_SIZE, offsetX: gridX * PATCH_SIZE, offsetZ: gridZ * PATCH_SIZE }) // Using external fun.
  const mesh = terrain.mesh;

  mesh.position.set(gridX * PATCH_SIZE, 0, gridZ * PATCH_SIZE)

  scene.add(mesh)
  return { mesh, terrain, gridX, gridZ, dispose: terrain.dispose };
}

function plantOasis() {

}

export function createVegetation() {

}
