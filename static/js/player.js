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

export function applyOutline(mesh, thickness = 0.015, color=0xffffff) {
  const texture = mesh.material.map;
  if (!texture) return mesh;

  mesh.material.dispose();
  mesh.material = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: texture },
      uOutlineColor: { value: new THREE.Color(color) },
      uThickness: {value: thickness}
    },
    vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
    `,
    fragmentShader: `
          uniform sampler2D uMap;
          uniform vec3 uOutlineColor;
          uniform float uThickness;
          varying vec2 vUv;

          void main() {
            vec4 texColor = texture2D(uMap, vUv);

            float alpha = texColor.a;
            alpha = max(alpha, texture2D(uMap, vUv + vec2( uThickness,  0.0)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2(-uThickness,  0.0)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2( 0.0,  uThickness)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2( 0.0, -uThickness)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2( uThickness,  uThickness)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2(-uThickness,  uThickness)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2( uThickness, -uThickness)).a);
            alpha = max(alpha, texture2D(uMap, vUv + vec2(-uThickness, -uThickness)).a);

            if (alpha < 0.1) discard;

            vec3 finalColor = mix(uOutlineColor, texColor.rgb, texColor.a);
            gl_FragColor = vec4(finalColor, alpha);
          }
        `
  })
  mesh.setTexture = (newTexture) => {
    mesh.material.uniforms.uMap.value = newTexture; // Final texture set
  }

  return mesh;
}
