import type { GhostName, LevelDefinition } from "../data/level1";
import { PELLET_SCORE, POWER_PELLET_SCORE, TILE_SIZE } from "../data/gameRules";

export interface TilePosition {
  readonly x: number;
  readonly y: number;
}

export interface ParsedLevelData {
  readonly widthInTiles: number;
  readonly heightInTiles: number;
  readonly pacmanStart: TilePosition;
  readonly ghostStarts: Record<GhostName, TilePosition>;
}

export class LevelSystem {
  public readonly tileSize: number;
  public readonly layout: readonly string[];
  public readonly widthInTiles: number;
  public readonly heightInTiles: number;
  public readonly pacmanStart: TilePosition;
  public readonly ghostStarts: Record<GhostName, TilePosition>;

  private readonly wallTiles = new Set<string>();
  private readonly pellets = new Set<string>();
  private readonly powerPellets = new Set<string>();

  public constructor(definition: LevelDefinition, tileSize = TILE_SIZE) {
    this.tileSize = tileSize;
    this.layout = definition.layout;

    const parsed = this.parseLayout(definition.layout);
    this.widthInTiles = parsed.widthInTiles;
    this.heightInTiles = parsed.heightInTiles;
    this.pacmanStart = parsed.pacmanStart;
    this.ghostStarts = parsed.ghostStarts;
  }

  public get widthInPixels(): number {
    return this.widthInTiles * this.tileSize;
  }

  public get heightInPixels(): number {
    return this.heightInTiles * this.tileSize;
  }

  public isWall(tileX: number, tileY: number): boolean {
    if (tileY < 0 || tileY >= this.heightInTiles) {
      return true;
    }
    if (tileX < 0 || tileX >= this.widthInTiles) {
      return false;
    }
    return this.wallTiles.has(this.toKey(tileX, tileY));
  }

  public canMove(tileX: number, tileY: number, dx: number, dy: number): boolean {
    const nextX = tileX + dx;
    const nextY = tileY + dy;
    return !this.isWall(nextX, nextY);
  }

  public tileToWorld(tileX: number, tileY: number): TilePosition {
    return {
      x: tileX * this.tileSize + this.tileSize / 2,
      y: tileY * this.tileSize + this.tileSize / 2,
    };
  }

  public worldToTile(worldX: number, worldY: number): TilePosition {
    return {
      x: Math.floor(worldX / this.tileSize),
      y: Math.floor(worldY / this.tileSize),
    };
  }

  public wrapX(worldX: number): number {
    if (worldX < -this.tileSize / 2) {
      return this.widthInPixels - this.tileSize / 2;
    }
    if (worldX > this.widthInPixels - this.tileSize / 2) {
      return -this.tileSize / 2;
    }
    return worldX;
  }

  public collectPellet(tileX: number, tileY: number): {
    readonly score: number;
    readonly isPowerPellet: boolean;
  } | null {
    const key = this.toKey(tileX, tileY);
    if (this.powerPellets.has(key)) {
      this.powerPellets.delete(key);
      return { score: POWER_PELLET_SCORE, isPowerPellet: true };
    }
    if (this.pellets.has(key)) {
      this.pellets.delete(key);
      return { score: PELLET_SCORE, isPowerPellet: false };
    }
    return null;
  }

  public hasPellet(tileX: number, tileY: number): boolean {
    return this.pellets.has(this.toKey(tileX, tileY));
  }

  public hasPowerPellet(tileX: number, tileY: number): boolean {
    return this.powerPellets.has(this.toKey(tileX, tileY));
  }

  public get remainingPelletCount(): number {
    return this.pellets.size + this.powerPellets.size;
  }

  public getWallTiles(): TilePosition[] {
    return Array.from(this.wallTiles).map((key) => {
      const [x, y] = key.split(":").map((value) => Number(value));
      return { x, y };
    });
  }

  public getPelletTiles(): TilePosition[] {
    return Array.from(this.pellets).map((key) => {
      const [x, y] = key.split(":").map((value) => Number(value));
      return { x, y };
    });
  }

  public getPowerPelletTiles(): TilePosition[] {
    return Array.from(this.powerPellets).map((key) => {
      const [x, y] = key.split(":").map((value) => Number(value));
      return { x, y };
    });
  }

  private parseLayout(layout: readonly string[]): ParsedLevelData {
    const heightInTiles = layout.length;
    const widthInTiles = layout[0]?.length ?? 0;
    const ghostStarts: Partial<Record<GhostName, TilePosition>> = {};
    let pacmanStart: TilePosition | null = null;

    for (let y = 0; y < heightInTiles; y += 1) {
      const row = layout[y] ?? "";
      if (row.length !== widthInTiles) {
        throw new Error("All level rows must have the same length.");
      }
      for (let x = 0; x < widthInTiles; x += 1) {
        const cell = row[x];
        const key = this.toKey(x, y);

        if (cell === "#") {
          this.wallTiles.add(key);
          continue;
        }
        if (cell === ".") {
          this.pellets.add(key);
          continue;
        }
        if (cell === "o") {
          this.powerPellets.add(key);
          continue;
        }
        if (cell === "P") {
          pacmanStart = { x, y };
          continue;
        }
        if (cell === "B") {
          ghostStarts.blinky = { x, y };
          continue;
        }
        if (cell === "I") {
          ghostStarts.inky = { x, y };
          continue;
        }
        if (cell === "C") {
          ghostStarts.clyde = { x, y };
          continue;
        }
        if (cell === "K") {
          ghostStarts.pinky = { x, y };
        }
      }
    }

    if (!pacmanStart) {
      throw new Error("Level is missing Pac-Man start tile.");
    }

    if (!ghostStarts.blinky || !ghostStarts.pinky || !ghostStarts.inky || !ghostStarts.clyde) {
      throw new Error("Level is missing one or more ghost start tiles.");
    }

    return {
      widthInTiles,
      heightInTiles,
      pacmanStart,
      ghostStarts: ghostStarts as Record<GhostName, TilePosition>,
    };
  }

  private toKey(tileX: number, tileY: number): string {
    return `${tileX}:${tileY}`;
  }
}
