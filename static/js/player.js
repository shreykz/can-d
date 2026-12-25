// Player.js
import * as THREE from 'three';

const IDLE_SRC = "/static/characters/player.png"
const WALK_SRC = "/static/characters/player-leg.png"
const speed = 3

export function createPlayer(scene) {
  const textureLoader = new THREE.TextureLoader();

  const texture = textureLoader.load(IDLE_SRC)
  texture.colorSpace = THREE.SRGBColorSpace;

  const walkTexture = textureLoader.load(WALK_SRC);
  walkTexture.colorSpace = THREE.SRGBColorSpace;


  const geometry = new THREE.PlaneGeometry(3.5, 5)
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    transparent: true
  })

  const playerMesh = new THREE.Mesh(geometry, material);
  scene.add(playerMesh)

  return playerMesh
}
