import * as THREE from "three";

document.addEventListener("alpine:init", () => {
	Alpine.data("gameData", () => ({
		init() {
			const canvas = this.$refs.scene;
			console.log("Starting game..");
			console.log(canvas);
		},
	}));
});
