import * as THREE from "three";

// Initializing three Djs

document.addEventListener("alpine:init", () => {
	Alpine.data("gameData", () => ({
		logMode: true,
		isOpeningVisible: true,
		isHUDVisible: false,
		// Logs
		log(content) {
			if (!this.logMode) {
				return;
			}
			console.log(content);
		},

		init() {
			const canvas = this.$refs.scene;
			const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
			camera.position.z = 5; // Camera position

			this.log("Starting game..");
			// console.log(canvas);
		},
	}));
});
