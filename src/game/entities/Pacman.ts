import Phaser from "phaser";
import type { LevelSystem } from "../systems/LevelSystem";

export type Direction = "up" | "down" | "left" | "right" | "none";

export const DIRECTION_VECTORS: Record<Exclude<Direction, "none">, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export class Pacman extends Phaser.GameObjects.Sprite {
  public direction: Direction = "left";
  private queuedDirection: Direction = "left";
  private readonly speed: number;
  private readonly centerThreshold: number;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    _tileSize: number,
    speed: number,
  ) {
    super(scene, x, y, texture);
    this.speed = speed;
    // Keep a tiny epsilon for floating-point drift; center snap is otherwise based on per-frame travel.
    this.centerThreshold = 0.1;
  }

  public queueDirection(direction: Direction): void {
    if (direction === "none") {
      return;
    }
    this.queuedDirection = direction;
  }

  public resetAt(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.direction = "left";
    this.queuedDirection = "left";
    this.setRotation(Math.PI);
  }

  public update(deltaSeconds: number, levelSystem: LevelSystem): void {
    const tile = levelSystem.worldToTile(this.x, this.y);
    const center = levelSystem.tileToWorld(tile.x, tile.y);
    const dxToCenter = Math.abs(this.x - center.x);
    const dyToCenter = Math.abs(this.y - center.y);
    const snapDistance = this.speed * deltaSeconds;
    const isCentered =
      (dxToCenter <= this.centerThreshold && dyToCenter <= this.centerThreshold) ||
      (dxToCenter <= snapDistance && dyToCenter <= snapDistance);

    if (isCentered) {
      this.x = center.x;
      this.y = center.y;

      if (this.canMoveInDirection(this.queuedDirection, tile.x, tile.y, levelSystem)) {
        this.direction = this.queuedDirection;
      }
      if (!this.canMoveInDirection(this.direction, tile.x, tile.y, levelSystem)) {
        this.direction = "none";
      }
    }

    if (this.direction !== "none") {
      const vector = DIRECTION_VECTORS[this.direction];
      this.x += vector.x * this.speed * deltaSeconds;
      this.y += vector.y * this.speed * deltaSeconds;
      this.x = levelSystem.wrapX(this.x);
      this.applyRotation();
    }
  }

  private canMoveInDirection(
    direction: Direction,
    tileX: number,
    tileY: number,
    levelSystem: LevelSystem,
  ): boolean {
    if (direction === "none") {
      return false;
    }
    const vector = DIRECTION_VECTORS[direction];
    return levelSystem.canMove(tileX, tileY, vector.x, vector.y);
  }

  private applyRotation(): void {
    switch (this.direction) {
      case "right":
        this.setRotation(0);
        break;
      case "down":
        this.setRotation(Math.PI / 2);
        break;
      case "left":
        this.setRotation(Math.PI);
        break;
      case "up":
        this.setRotation((3 * Math.PI) / 2);
        break;
      case "none":
        break;
      default:
        break;
    }
  }
}
