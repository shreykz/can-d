import * as THREE from "three"
import { Sky } from "three/addons/objects/Sky.js";

export function createWorld(scene) {
  const colliders = [];


    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2)
    sun.position.set(5,10,5)
    scene.add(sun)


    const groundGeometry = new THREE.PlaneGeometry(100, 100)
    groundGeometry.rotateX(-Math.PI / 2);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0xd8c39e,
        roughness: 0.9
    })

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.receiveShadow = true // Shadow

    scene.add(ground)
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

export function createTerrainPatch(scene) {

}
