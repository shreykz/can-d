import * as THREE from "three"

export function createWorld(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2)
    sun.position.set(5,10,5)
    scene.add(sun)


    const groundGeometry = new THREE.PlaneGeometry(100, 100)
    groundGeometry.rotateX(-Math.PI / 2);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x3a8d40,
        roughness: 0.8
    })

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.receiveShadow = true

    scene.add(ground)
}