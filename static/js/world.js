import * as THREE from "three"
import { Sky } from "three/addons/objects/Sky.js";

const PATCH_SIZE = 100;
const EDGE_THRESHOLD = 15;

export function createWorld(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2)
    sun.position.set(5,10,5)
  scene.add(sun)

  const patches = new Map();

  function placePatch(gridX, gridZ, listeners = {}) {
    const key = `${gridX},${gridZ}`;

    if (patches.has(key)) return patches.get(key);

    const patch = createTerrainPatch(scene, gridX, gridZ, listeners);

    patches.set(key, patch);

    return patch;
  }

  placePatch(0, 0); // Placing

  return {
    placePatch,
    checkPlayer(position) {
      const gridX = Math.floor(position.x / PATCH_SIZE + 0.5);
      const gridZ = Math.floor(position.z / PATCH_SIZE + 0.5);

      patches.get(`${gridX},${gridZ}`)?.checkEdges(position)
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


export function createTerrainPatch(scene, gridX = 0, gridZ = 0, listeners = {}) {
  const geometry = new THREE.PlaneGeometry(PATCH_SIZE, PATCH_SIZE);
  geometry.rotateX(-Math.PI / 2)

  const material = new THREE.MeshStandardMaterial({
    color: 0xd8c39e,
    roughness: 0.9,
  })

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(gridX * PATCH_SIZE, 0, gridZ * PATCH_SIZE);
  mesh.receiveShadow = true;
  scene.add(mesh);

  const activeEdges = new Set();

  function checkEdges(playerPosition) {
    const localX = playerPosition.x - mesh.position.x;

    const localZ = playerPosition.z - mesh.position.z;

    const nearEdges = {
      east: localX >= PATCH_SIZE / 2 - EDGE_THRESHOLD,
      west: localX <= -PATCH_SIZE / 2 + EDGE_THRESHOLD,
      south: localZ >= PATCH_SIZE / 2 - EDGE_THRESHOLD,
      north: localZ <= -PATCH_SIZE / 2 + EDGE_THRESHOLD
    } // Detect, tell us when player's at edges

    for (const [edge, isNear] of Object.entries(nearEdges)) {
      if (isNear && !activeEdges.has(edge)) {
        activeEdges.add(edge);
        console.log(`Player reached ${edge} edge on patch (${gridX}, ${gridZ})`);
        listeners[edge]?.({ edge, gridX, gridZ, mesh });
      } else if (!isNear) {
        activeEdges.delete(edge)
      }
    }
  }
  return {mesh, gridX, gridZ, checkEdges}
}
