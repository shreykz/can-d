import * as THREE from "three"
import { Sky } from "three/addons/objects/Sky.js";
import {createTerrain} from "./terrain.js"

const PATCH_SIZE = 100;
const PATCH_RADIUS = 2;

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
