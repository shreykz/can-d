import * as THREE from "three";
import { createWorld } from "./world.js";
// Initializing three Djs

document.addEventListener("alpine:init", () => {
	Alpine.data("gameData", () => ({
		logMode: true,
		isOpeningVisible: true,
		isHUDVisible: false,
		isInstructionsVisible: false,
		// Logs
		log(content) {
			if (!this.logMode) {
				return;
			}
			console.log(content);
		},
		toggleInstructions() {
			this.isInstructionsVisible = !this.isInstructionsVisible
		},

		init() {
			const canvas = this.$refs.scene;
			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
			renderer.shadowMap.enabled = true

			// Camera position
			camera.position.set(0,6,12)
			camera.lookAt(0,0,0)

			const w = canvas.clientWidth, h = canvas.clientHeight

			renderer.setSize(w,h,false)

			camera.aspect = w / h;

			camera.updateProjectionMatrix();

			renderer.setAnimationLoop(() => renderer.render(scene, camera));

			this.log("Starting game..");
			// console.log(canvas);
			createWorld(scene)
		},
	}));
});
