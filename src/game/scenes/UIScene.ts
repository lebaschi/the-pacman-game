import Phaser from "phaser";
import { SCENE_KEYS } from "../constants";

export class UIScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private stateText!: Phaser.GameObjects.Text;
  private hudPanel!: Phaser.GameObjects.Rectangle;

  public constructor() {
    super(SCENE_KEYS.ui);
  }

  public create(): void {
    const width = this.scale.width;
    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontSize: "14px",
      color: "#d9e8ff",
      fontFamily: 'Orbitron, "Segoe UI", Tahoma, sans-serif',
      stroke: "#14224a",
      strokeThickness: 2,
      shadow: {
        offsetX: 0,
        offsetY: 0,
        color: "#3d74ff",
        blur: 8,
        fill: false,
        stroke: false,
      },
    };

    this.hudPanel = this.add
      .rectangle(width / 2, 16, width, 32, 0x08122a, 0.88)
      .setDepth(995)
      .setScrollFactor(0);
    this.hudPanel.setStrokeStyle(1, 0x2f5ed1, 0.9);

    this.scoreText = this.add
      .text(12, 8, "SCORE 0000", textStyle)
      .setDepth(1000)
      .setScrollFactor(0);

    this.livesText = this.add
      .text(width - 12, 8, "LIVES 3", textStyle)
      .setOrigin(1, 0)
      .setDepth(1000)
      .setScrollFactor(0);

    this.stateText = this.add
      .text(width / 2, 8, "SPACE TO START", textStyle)
      .setOrigin(0.5, 0)
      .setDepth(1000)
      .setScrollFactor(0);

    this.registry.events.on("changedata-score", this.onScoreChanged, this);
    this.registry.events.on("changedata-lives", this.onLivesChanged, this);
    this.registry.events.on("changedata-runState", this.onRunStateChanged, this);
  }

  public shutdown(): void {
    this.registry.events.off("changedata-score", this.onScoreChanged, this);
    this.registry.events.off("changedata-lives", this.onLivesChanged, this);
    this.registry.events.off("changedata-runState", this.onRunStateChanged, this);
  }

  private onScoreChanged(_: Phaser.Data.DataManager, value: number): void {
    this.scoreText.setText(`SCORE ${value.toString().padStart(4, "0")}`);
  }

  private onLivesChanged(_: Phaser.Data.DataManager, value: number): void {
    this.livesText.setText(`LIVES ${value}`);
  }

  private onRunStateChanged(_: Phaser.Data.DataManager, value: string): void {
    if (value === "victory") {
      this.stateText.setText("VICTORY  SPACE TO RESTART");
      return;
    }
    if (value === "game-over") {
      this.stateText.setText("GAME OVER  SPACE TO RESTART");
      return;
    }
    if (value === "paused") {
      this.stateText.setText("SPACE TO START");
      return;
    }
    this.stateText.setText("ARROWS OR WASD");
  }
}
