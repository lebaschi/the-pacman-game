import Phaser from "phaser";

export type RunState = "playing" | "paused" | "victory" | "game-over";

export class StateSystem {
  public score = 0;
  public lives: number;
  public runState: RunState = "playing";
  public ghostChainCount = 0;

  public constructor(initialLives: number) {
    this.lives = initialLives;
  }

  public startRound(): void {
    this.runState = "playing";
    this.ghostChainCount = 0;
  }

  public pauseRound(): void {
    this.runState = "paused";
  }

  public addScore(value: number): void {
    this.score += value;
  }

  public loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives === 0) {
      this.runState = "game-over";
      return false;
    }
    this.runState = "paused";
    return true;
  }

  public win(): void {
    this.runState = "victory";
  }

  public setGameOver(): void {
    this.runState = "game-over";
  }

  public syncRegistry(registry: Phaser.Data.DataManager): void {
    registry.set("score", this.score);
    registry.set("lives", this.lives);
    registry.set("runState", this.runState);
  }
}
