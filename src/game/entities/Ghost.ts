import Phaser from "phaser";
import {
  DIRECTION_VECTORS,
  type Direction,
} from "./Pacman";
import type { GhostName } from "../data/level1";
import type { LevelSystem, TilePosition } from "../systems/LevelSystem";

export type GhostMode = "scatter" | "chase" | "frightened" | "eaten";

const OPPOSITE_DIRECTION: Record<Exclude<Direction, "none">, Exclude<Direction, "none">> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export interface GhostUpdateContext {
  readonly deltaSeconds: number;
  readonly levelSystem: LevelSystem;
  readonly pacmanTile: TilePosition;
  readonly pacmanDirection: Direction;
  readonly globalMode: "scatter" | "chase";
  readonly frightened: boolean;
  readonly random: () => number;
}

export class Ghost extends Phaser.GameObjects.Sprite {
  public readonly ghostName: GhostName;
  public readonly startTile: TilePosition;
  public direction: Direction = "left";
  public mode: GhostMode = "scatter";

  private readonly baseSpeed: number;
  private readonly frightenedSpeed: number;
  private readonly eatenSpeed: number;
  private readonly scatterTarget: TilePosition;
  private readonly centerThreshold: number;

  public constructor(
    scene: Phaser.Scene,
    ghostName: GhostName,
    startTile: TilePosition,
    worldX: number,
    worldY: number,
    texture: string,
    _tileSize: number,
    speedConfig: {
      readonly base: number;
      readonly frightened: number;
      readonly eaten: number;
    },
    scatterTarget: TilePosition,
  ) {
    super(scene, worldX, worldY, texture);
    this.ghostName = ghostName;
    this.startTile = startTile;
    // Keep a tiny epsilon for floating-point drift; center snap is otherwise based on per-frame travel.
    this.centerThreshold = 0.1;
    this.baseSpeed = speedConfig.base;
    this.frightenedSpeed = speedConfig.frightened;
    this.eatenSpeed = speedConfig.eaten;
    this.scatterTarget = scatterTarget;
  }

  public resetAt(worldX: number, worldY: number): void {
    this.x = worldX;
    this.y = worldY;
    this.direction = "left";
    this.mode = "scatter";
  }

  public setModeFromGlobal(globalMode: "scatter" | "chase", frightened: boolean): void {
    if (this.mode === "eaten") {
      return;
    }
    this.mode = frightened ? "frightened" : globalMode;
  }

  public setEatenMode(): void {
    this.mode = "eaten";
  }

  public update(updateContext: GhostUpdateContext): void {
    const {
      deltaSeconds,
      levelSystem,
      pacmanTile,
      pacmanDirection,
      globalMode,
      frightened,
      random,
    } = updateContext;

    this.setModeFromGlobal(globalMode, frightened);

    const tile = levelSystem.worldToTile(this.x, this.y);
    const center = levelSystem.tileToWorld(tile.x, tile.y);
    const currentSpeed = this.getCurrentSpeed();
    const dxToCenter = Math.abs(this.x - center.x);
    const dyToCenter = Math.abs(this.y - center.y);
    const snapDistance = currentSpeed * deltaSeconds;
    const centered =
      (dxToCenter <= this.centerThreshold && dyToCenter <= this.centerThreshold) ||
      (dxToCenter <= snapDistance && dyToCenter <= snapDistance);

    if (centered) {
      this.x = center.x;
      this.y = center.y;
      const directions = this.getPossibleDirections(tile.x, tile.y, levelSystem);
      if (directions.length > 0) {
        this.direction = this.pickDirection(
          directions,
          tile,
          pacmanTile,
          pacmanDirection,
          random,
        );
      }

      if (this.mode === "eaten" && tile.x === this.startTile.x && tile.y === this.startTile.y) {
        this.mode = globalMode;
      }
    }

    if (this.direction !== "none") {
      const vector = DIRECTION_VECTORS[this.direction];
      this.x += vector.x * currentSpeed * deltaSeconds;
      this.y += vector.y * currentSpeed * deltaSeconds;
      this.x = levelSystem.wrapX(this.x);
    }
  }

  private getCurrentSpeed(): number {
    if (this.mode === "frightened") {
      return this.frightenedSpeed;
    }
    if (this.mode === "eaten") {
      return this.eatenSpeed;
    }
    return this.baseSpeed;
  }

  private getPossibleDirections(
    tileX: number,
    tileY: number,
    levelSystem: LevelSystem,
  ): Exclude<Direction, "none">[] {
    const allDirections = Object.keys(DIRECTION_VECTORS) as Exclude<Direction, "none">[];
    const validDirections = allDirections.filter((direction) => {
      const vector = DIRECTION_VECTORS[direction];
      return levelSystem.canMove(tileX, tileY, vector.x, vector.y);
    });

    if (this.direction === "none") {
      return validDirections;
    }

    const opposite = OPPOSITE_DIRECTION[this.direction];
    const withoutReverse = validDirections.filter((value) => value !== opposite);
    return withoutReverse.length > 0 ? withoutReverse : validDirections;
  }

  private pickDirection(
    options: Exclude<Direction, "none">[],
    currentTile: TilePosition,
    pacmanTile: TilePosition,
    pacmanDirection: Direction,
    random: () => number,
  ): Exclude<Direction, "none"> {
    if (this.mode === "frightened") {
      const randomIndex = Math.floor(random() * options.length);
      return options[randomIndex]!;
    }

    const target = this.resolveTarget(currentTile, pacmanTile, pacmanDirection);
    let chosenDirection = options[0]!;
    let smallestDistance = Number.POSITIVE_INFINITY;

    for (const direction of options) {
      const vector = DIRECTION_VECTORS[direction];
      const nextX = currentTile.x + vector.x;
      const nextY = currentTile.y + vector.y;
      const distance = Phaser.Math.Distance.Between(nextX, nextY, target.x, target.y);
      if (distance < smallestDistance) {
        smallestDistance = distance;
        chosenDirection = direction;
      }
    }

    return chosenDirection;
  }

  private resolveTarget(
    currentTile: TilePosition,
    pacmanTile: TilePosition,
    pacmanDirection: Direction,
  ): TilePosition {
    if (this.mode === "eaten") {
      return this.startTile;
    }
    if (this.mode === "scatter") {
      return this.scatterTarget;
    }
    if (this.ghostName === "blinky") {
      return pacmanTile;
    }
    if (this.ghostName === "pinky") {
      const vector = pacmanDirection === "none" ? DIRECTION_VECTORS.left : DIRECTION_VECTORS[pacmanDirection];
      return {
        x: pacmanTile.x + vector.x * 4,
        y: pacmanTile.y + vector.y * 4,
      };
    }
    if (this.ghostName === "inky") {
      const vector = pacmanDirection === "none" ? DIRECTION_VECTORS.right : DIRECTION_VECTORS[pacmanDirection];
      return {
        x: pacmanTile.x + vector.x * 2 + 2,
        y: pacmanTile.y + vector.y * 2 - 2,
      };
    }

    const clydeDistance = Phaser.Math.Distance.Between(
      currentTile.x,
      currentTile.y,
      pacmanTile.x,
      pacmanTile.y,
    );
    if (clydeDistance > 8) {
      return pacmanTile;
    }
    return this.scatterTarget;
  }

  public setVisualState(ghostTexture: string, frightenedTexture: string): void {
    if (this.mode === "frightened") {
      this.setTexture(frightenedTexture);
      this.clearTint();
      return;
    }
    this.setTexture(ghostTexture);
  }
}
