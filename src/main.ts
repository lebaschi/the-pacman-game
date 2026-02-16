import Phaser from "phaser";
import "./style.css";
import { gameConfig } from "./game/config";

const appElement = document.querySelector<HTMLDivElement>("#app");
if (!appElement) {
  throw new Error("Missing #app element for Phaser mount.");
}

appElement.innerHTML = `<div id="game-root" aria-label="Pac-Man game canvas"></div>`;

// Phaser will attach the canvas to #game-root.
new Phaser.Game({
  ...gameConfig,
  parent: "game-root",
});
