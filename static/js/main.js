import * as THREE from "three";
import { createWorld, createSky } from "./world.js";
import { createPlayer, applyOutline } from "./player.js";
// Initializing three Djs

document.addEventListener("alpine:init", () => {
  Alpine.data("gameData", () => ({
    keys: Alpine.raw({ KeyW: false, KeyA: false, KeyS: false, KeyD: false }), // Tracks for keyboard events (WASD+Spacebar)
		logMode: true,
		logs: [],
    isOpeningVisible: true,
    isIntroActive: false, // Game intro characters, objectives.
		isHUDVisible: false,
    isInstructionsVisible: false,
    isGamePlaying: false,
    gameOver: false,
    playerLife: 3,
		// Logs
		//
		//
		//
    introMaterial: {
      introAt: 0,
      continueButtonContent: "Continue",
      content: "",
      imgSrc: "",
		},
    camera: null,
    player: null,
    ground: null,
    speed: 6,
    cameraOffset: Alpine.raw(new THREE.Vector3(0, 0, 5)),
    dynamicOffset: Alpine.raw(new THREE.Vector3(0, 0, 0)),
    cameraLookTarget: Alpine.raw(new THREE.Vector3(0, 0, 0)),
    gameIntro: [
      { imgSrc: "", content: "", continueButtonContent: "Continue", isSkipVisible: true },
      { imgSrc: "", content: "", continueButtonContent: "Got it!", isSkipVisible: true },

    ], // Game Intro Script
		log(content) {
			if (!this.logMode) return;
			this.logs.push(content);
		},
		toggleInstructions() {
			this.isInstructionsVisible = !this.isInstructionsVisible
    },
    startGame() {
      //
      this.isOpeningVisible = false;
      this.isIntroActive = true;
    },
    wrapGameIntro()  {
      this.isGamePlaying = true;
      this.isOpeningVisible = false;
      this.isIntroActive = false;
      this.isHUDVisible = true
    },
    overGame() {
      this.isGamePlaying = false;
      this.isHUDVisible = false;
      this.gameOver = true;
    },
    moveForward(delta) {
      this.player.position.z -= this.speed * delta; // Pulls player moveForward
      this.dynamicOffset.z = 1.2;
    },
    moveBackward(delta) {
      this.player.position.z += this.speed * delta;
      this.dynamicOffset.z = -0.8; // Back same
    },
    moveRight(delta) {
      this.player.position.x += this.speed * delta;
      this.player.scale.x = -1;
      this.dynamicOffset.x = -1.5;
    },
    moveLeft(delta) {
      this.player.position.x -= this.speed * delta;
      this.player.scale.x = 1;
      this.dynamicOffset.x = 1.5;
    },
    jump() {

    },
    nextButtonIntro () {
      this.introMaterial.introAt += 1
    },
    continueIntroHit() {
      if (this.introMaterial.introAt === this.gameIntro.length - 1) {
        {/* console.log("End.")*/ }
        this.isIntroActive = false
        this.isGamePlaying = true
        this.isHUDVisible = true
      }
      this.introMaterial.introAt += 1
      this.updateIntro()
    },
    updateIntro() {
      if (this.introMaterial.introAt > this.gameIntro.length - 1) {
        return
      }
      this.introMaterial.content = this.gameIntro[this.introMaterial.introAt].content
      this.introMaterial.continueButtonContent = this.gameIntro[this.introMaterial.introAt].continueButtonContent
      this.introMaterial.imgSrc = this.gameIntro[this.introMaterial.introAt].imgSrc
    },
    checkGeneration() {
      // Checks when new terrain is to generated
      this.ground.checkPlayer(this.player.position);
      // Check for multiples
    },
    onKeyDown(e) {
      if (!this.isGamePlaying) return;
      if (e.code in this.keys) {
        this.keys[e.code] = true;
      } else if (e.code === "Space" && !e.repeat) {
        e.preventDefault()
      }
    },
    onKeyUp(e) {
      if (e.code in this.keys) {
        this.keys[e.code] = false;
      }
    },
    resetKeys() {
      this.keys.KeyW = this.keys.keyA = this.keys.KeyS = this.keys.keyD = false;
    },
    handleMovement(delta) {
      const actions = {
        KeyW: () => this.moveForward(delta),
        KeyS: () => this.moveBackward(delta),
        KeyA: () => this.moveLeft(delta),
        KeyD: () => this.moveRight(delta),
      }

      let isMoving = false;
      for (const code in actions) {
        if (this.keys[code]) {
          actions[code]()
          isMoving = true;
        };
      }

      this.player.updateAnimation(delta, isMoving);
    },
    init() {
      this.updateIntro()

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

			// console.log(canvas);
			//
			// On screen elements
      this.ground = Alpine.raw(createWorld(scene)) // Ground
      const sky = createSky(scene);

      // Player
      const player = applyOutline(createPlayer(scene));
      player.position.set(0, 2, 9) // Bringing a bit closer on z axis

      this.camera = Alpine.raw(camera);
      this.player = Alpine.raw(player);


      const clock = new THREE.Clock();
      const desiredPos = new THREE.Vector3();

      renderer.setAnimationLoop(() => {
        const delta = clock.getDelta();

        if (this.isGamePlaying) {
          this.handleMovement(delta);
          this.checkGeneration()
        }

        this.player.position.y = this.ground.getHeightAt(this.player.position.x, this.player.position.z) + 2.5;

        desiredPos.copy(this.player.position).add(this.cameraOffset)
        const smoothness = 1 - Math.exp(-5 * delta);
        this.camera.position.lerp(desiredPos, smoothness);
        this.cameraLookTarget.lerp(this.player.position, smoothness)
        this.camera.lookAt(this.cameraLookTarget)


        sky.position.copy(this.camera.position);
        renderer.render(scene, this.camera)
			});
    },
	}));
});
