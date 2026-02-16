import Phaser from "phaser";
import { ASSET_KEYS, SCENE_KEYS } from "../constants";
import { themeManifest } from "../data/themeManifest";

export class PreloadScene extends Phaser.Scene {
  public constructor() {
    super(SCENE_KEYS.preload);
  }

  public preload(): void {
    this.load.image(ASSET_KEYS.pacman, themeManifest.sprites.pacman);
    this.load.image(ASSET_KEYS.ghost, themeManifest.sprites.ghost);
    this.load.image(ASSET_KEYS.ghostFrightened, themeManifest.sprites.ghostFrightened);
    this.load.image(ASSET_KEYS.wall, themeManifest.sprites.wall);
    this.load.image(ASSET_KEYS.pellet, themeManifest.sprites.pellet);
    this.load.image(ASSET_KEYS.powerPellet, themeManifest.sprites.powerPellet);
  }

  public create(): void {
    this.scene.start(SCENE_KEYS.game);
    this.scene.start(SCENE_KEYS.ui);
  }
}
