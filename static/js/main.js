import * as THREE from "three";
import { createWorld, createSky } from "./world.js";
import { createPlayer } from "./player.js";
// Initializing three Djs

document.addEventListener("alpine:init", () => {
	Alpine.data("gameData", () => ({
		logMode: true,
		isOpeningVisible: true,
		isHUDVisible: false,
    isInstructionsVisible: false,
    isGamePlaying: false,
    playerLife: 3,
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
    startGame() {

		},
    init() {
			const canvas = this.$refs.scene;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
			renderer.shadowMap.enabled = true

			// Camera position
			camera.position.set(0,4,12) // x,y,z Sets Angle.
			camera.lookAt(0,0,0)

			const w = canvas.clientWidth, h = canvas.clientHeight

			renderer.setSize(w,h,false)

			camera.aspect = w / h;

			camera.updateProjectionMatrix();

      renderer.setAnimationLoop(() => {
        sky.position.copy(camera.position);
        renderer.render(scene, camera)
			});

			this.log("Starting game..");
			// console.log(canvas);
			//
			// On screen elements
      createWorld(scene)
      const sky = createSky(scene);
      const player = createPlayer(scene);
      player.position.set(0, 2, 5) // Bringing a bit closer on z axis


    },
	}));
});
