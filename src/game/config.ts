import Phaser from "phaser";
import type { Types } from "phaser";
import { level1 } from "./data/level1";
import { TILE_SIZE } from "./data/gameRules";
import { BootScene } from "./scenes/BootScene";
import { GameScene } from "./scenes/GameScene";
import { PreloadScene } from "./scenes/PreloadScene";
import { UIScene } from "./scenes/UIScene";

const widthInTiles = level1.layout[0]?.length ?? 19;
const heightInTiles = level1.layout.length;

export const gameConfig: Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: widthInTiles * TILE_SIZE,
  height: heightInTiles * TILE_SIZE,
  backgroundColor: "#050711",
  pixelArt: true,
  scene: [BootScene, PreloadScene, GameScene, UIScene],
};
