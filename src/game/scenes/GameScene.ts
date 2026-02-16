import Phaser from "phaser";
import { ASSET_KEYS, SCENE_KEYS } from "../constants";
import { Ghost } from "../entities/Ghost";
import { Pacman, type Direction } from "../entities/Pacman";
import { level1, type GhostName } from "../data/level1";
import {
  FRIGHTENED_DURATION_MS,
  GHOST_EATEN_BASE_SCORE,
  GHOST_EATEN_SPEED,
  GHOST_FRIGHTENED_SPEED,
  GHOST_SPEED,
  LIFE_LOST_PAUSE_MS,
  MODE_CYCLE,
  PACMAN_COLLISION_RADIUS,
  PACMAN_SPEED,
  TILE_SIZE,
} from "../data/gameRules";
import { themeManifest } from "../data/themeManifest";
import { CollisionSystem } from "../systems/CollisionSystem";
import { LevelSystem } from "../systems/LevelSystem";
import { StateSystem } from "../systems/StateSystem";

interface GhostSpec {
  readonly tint: number;
  readonly scatterTarget: { x: number; y: number };
}

export class GameScene extends Phaser.Scene {
  private levelSystem!: LevelSystem;
  private stateSystem!: StateSystem;
  private pacman!: Pacman;
  private ghosts: Ghost[] = [];
  private ghostSpecs: Record<GhostName, GhostSpec> = {
    blinky: { tint: 0xff3f3f, scatterTarget: { x: 18, y: 0 } },
    pinky: { tint: 0xff80d5, scatterTarget: { x: 0, y: 0 } },
    inky: { tint: 0x58f2ff, scatterTarget: { x: 18, y: 18 } },
    clyde: { tint: 0xffb347, scatterTarget: { x: 0, y: 18 } },
  };

  private pelletSprites = new Map<string, Phaser.GameObjects.Image>();
  private powerPelletSprites = new Map<string, Phaser.GameObjects.Image>();

  private cursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: {
    readonly W: Phaser.Input.Keyboard.Key;
    readonly A: Phaser.Input.Keyboard.Key;
    readonly S: Phaser.Input.Keyboard.Key;
    readonly D: Phaser.Input.Keyboard.Key;
  };
  private restartKey!: Phaser.Input.Keyboard.Key;

  private pauseUntilMs = 0;
  private frightenedUntilMs = 0;
  private roundStartMs = 0;
  private cycleDurationMs = MODE_CYCLE.reduce((sum, item) => sum + item.durationMs, 0);

  public constructor() {
    super(SCENE_KEYS.game);
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(themeManifest.backgroundColor);
    this.levelSystem = new LevelSystem(level1, TILE_SIZE);
    this.stateSystem = new StateSystem(3);
    this.stateSystem.syncRegistry(this.registry);

    this.createInput();
    this.drawMaze();
    this.spawnActors();

    this.roundStartMs = this.time.now;
    this.pauseUntilMs = 0;
    this.stateSystem.pauseRound();
    this.stateSystem.syncRegistry(this.registry);
  }

  public update(_: number, delta: number): void {
    const now = this.time.now;
    const deltaSeconds = delta / 1000;
    const spacePressed = Phaser.Input.Keyboard.JustDown(this.restartKey);

    if (spacePressed && this.canRestart()) {
      this.scene.restart();
      return;
    }

    if (this.stateSystem.runState === "paused") {
      if (now >= this.pauseUntilMs && spacePressed) {
        this.stateSystem.startRound();
        this.roundStartMs = now;
        this.stateSystem.syncRegistry(this.registry);
      } else {
        return;
      }
    }

    if (this.stateSystem.runState !== "playing") {
      return;
    }

    this.applyInput();

    this.pacman.update(deltaSeconds, this.levelSystem);

    const pacmanTile = this.levelSystem.worldToTile(this.pacman.x, this.pacman.y);
    const baseMode = this.resolveBaseMode(now);
    const frightened = now < this.frightenedUntilMs;

    for (const ghost of this.ghosts) {
      ghost.update({
        deltaSeconds,
        levelSystem: this.levelSystem,
        pacmanTile,
        pacmanDirection: this.pacman.direction,
        globalMode: baseMode,
        frightened,
        random: () => Math.random(),
      });
      this.updateGhostVisual(ghost);
    }

    this.tryCollectPellet(pacmanTile.x, pacmanTile.y);
    this.tryResolveGhostCollisions();
  }

  private canRestart(): boolean {
    return this.stateSystem.runState === "victory" || this.stateSystem.runState === "game-over";
  }

  private createInput(): void {
    this.cursorKeys = this.input.keyboard!.createCursorKeys();
    this.wasdKeys = this.input.keyboard!.addKeys("W,A,S,D") as {
      readonly W: Phaser.Input.Keyboard.Key;
      readonly A: Phaser.Input.Keyboard.Key;
      readonly S: Phaser.Input.Keyboard.Key;
      readonly D: Phaser.Input.Keyboard.Key;
    };
    this.restartKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  private applyInput(): void {
    const requestedDirection = this.resolveInputDirection();
    if (requestedDirection !== "none") {
      this.pacman.queueDirection(requestedDirection);
    }
  }

  private resolveInputDirection(): Direction {
    if (this.cursorKeys.left.isDown || this.wasdKeys.A.isDown) {
      return "left";
    }
    if (this.cursorKeys.right.isDown || this.wasdKeys.D.isDown) {
      return "right";
    }
    if (this.cursorKeys.up.isDown || this.wasdKeys.W.isDown) {
      return "up";
    }
    if (this.cursorKeys.down.isDown || this.wasdKeys.S.isDown) {
      return "down";
    }
    return "none";
  }

  private drawMaze(): void {
    for (const tile of this.levelSystem.getWallTiles()) {
      const world = this.levelSystem.tileToWorld(tile.x, tile.y);
      this.add
        .image(world.x, world.y, ASSET_KEYS.wall)
        .setDisplaySize(TILE_SIZE, TILE_SIZE)
        .setDepth(10);
    }

    for (const tile of this.levelSystem.getPelletTiles()) {
      const world = this.levelSystem.tileToWorld(tile.x, tile.y);
      const sprite = this.add
        .image(world.x, world.y, ASSET_KEYS.pellet)
        .setDisplaySize(TILE_SIZE * 0.26, TILE_SIZE * 0.26)
        .setDepth(20);
      this.pelletSprites.set(this.toKey(tile.x, tile.y), sprite);
    }

    for (const tile of this.levelSystem.getPowerPelletTiles()) {
      const world = this.levelSystem.tileToWorld(tile.x, tile.y);
      const sprite = this.add
        .image(world.x, world.y, ASSET_KEYS.powerPellet)
        .setDisplaySize(TILE_SIZE * 0.52, TILE_SIZE * 0.52)
        .setDepth(20);
      this.powerPelletSprites.set(this.toKey(tile.x, tile.y), sprite);
    }
  }

  private spawnActors(): void {
    const pacmanStart = this.levelSystem.tileToWorld(
      this.levelSystem.pacmanStart.x,
      this.levelSystem.pacmanStart.y,
    );
    this.pacman = new Pacman(
      this,
      pacmanStart.x,
      pacmanStart.y,
      ASSET_KEYS.pacman,
      TILE_SIZE,
      PACMAN_SPEED,
    );
    this.pacman.setDisplaySize(TILE_SIZE * 0.9, TILE_SIZE * 0.9);
    this.pacman.setDepth(40);
    this.add.existing(this.pacman);

    const ghostOrder: GhostName[] = ["blinky", "pinky", "inky", "clyde"];
    this.ghosts = ghostOrder.map((ghostName) => {
      const tile = this.levelSystem.ghostStarts[ghostName];
      const world = this.levelSystem.tileToWorld(tile.x, tile.y);
      const spec = this.ghostSpecs[ghostName];
      const ghost = new Ghost(
        this,
        ghostName,
        tile,
        world.x,
        world.y,
        ASSET_KEYS.ghost,
        TILE_SIZE,
        {
          base: GHOST_SPEED,
          frightened: GHOST_FRIGHTENED_SPEED,
          eaten: GHOST_EATEN_SPEED,
        },
        spec.scatterTarget,
      );

      ghost.setDisplaySize(TILE_SIZE * 0.9, TILE_SIZE * 0.9);
      ghost.setDepth(35);
      ghost.setTint(spec.tint);
      this.add.existing(ghost);
      return ghost;
    });
  }

  private tryCollectPellet(tileX: number, tileY: number): void {
    const pelletResult = this.levelSystem.collectPellet(tileX, tileY);
    if (!pelletResult) {
      return;
    }

    this.stateSystem.addScore(pelletResult.score);
    this.stateSystem.syncRegistry(this.registry);

    const key = this.toKey(tileX, tileY);
    if (pelletResult.isPowerPellet) {
      this.powerPelletSprites.get(key)?.destroy();
      this.powerPelletSprites.delete(key);
      this.frightenedUntilMs = this.time.now + FRIGHTENED_DURATION_MS;
      this.stateSystem.ghostChainCount = 0;
    } else {
      this.pelletSprites.get(key)?.destroy();
      this.pelletSprites.delete(key);
    }

    if (this.levelSystem.remainingPelletCount === 0) {
      this.stateSystem.win();
      this.stateSystem.syncRegistry(this.registry);
    }
  }

  private tryResolveGhostCollisions(): void {
    for (const ghost of this.ghosts) {
      const collided = CollisionSystem.intersectsCircle(this.pacman, ghost, PACMAN_COLLISION_RADIUS);
      if (!collided) {
        continue;
      }

      if (ghost.mode === "frightened") {
        ghost.setEatenMode();
        this.stateSystem.ghostChainCount += 1;
        const chainMultiplier = 2 ** (this.stateSystem.ghostChainCount - 1);
        this.stateSystem.addScore(GHOST_EATEN_BASE_SCORE * chainMultiplier);
        this.stateSystem.syncRegistry(this.registry);
        continue;
      }

      if (ghost.mode !== "eaten") {
        this.handlePacmanDeath();
        return;
      }
    }
  }

  private handlePacmanDeath(): void {
    const hasLivesRemaining = this.stateSystem.loseLife();
    this.stateSystem.syncRegistry(this.registry);

    if (!hasLivesRemaining) {
      this.stateSystem.setGameOver();
      this.stateSystem.syncRegistry(this.registry);
      return;
    }

    this.resetActorPositions();
    this.pauseUntilMs = this.time.now + LIFE_LOST_PAUSE_MS;
  }

  private resetActorPositions(): void {
    const pacmanStart = this.levelSystem.tileToWorld(
      this.levelSystem.pacmanStart.x,
      this.levelSystem.pacmanStart.y,
    );
    this.pacman.resetAt(pacmanStart.x, pacmanStart.y);

    for (const ghost of this.ghosts) {
      const start = this.levelSystem.tileToWorld(ghost.startTile.x, ghost.startTile.y);
      ghost.resetAt(start.x, start.y);
      this.updateGhostVisual(ghost);
    }

    this.frightenedUntilMs = 0;
    this.stateSystem.ghostChainCount = 0;
  }

  private resolveBaseMode(nowMs: number): "scatter" | "chase" {
    const elapsed = (nowMs - this.roundStartMs) % this.cycleDurationMs;
    let running = 0;
    for (const item of MODE_CYCLE) {
      running += item.durationMs;
      if (elapsed < running) {
        return item.mode;
      }
    }
    return "chase";
  }

  private updateGhostVisual(ghost: Ghost): void {
    ghost.setVisualState(ASSET_KEYS.ghost, ASSET_KEYS.ghostFrightened);

    if (ghost.mode === "frightened") {
      ghost.clearTint();
      return;
    }
    if (ghost.mode === "eaten") {
      ghost.setTint(0x9bd3ff);
      return;
    }
    const modeTint = this.ghostSpecs[ghost.ghostName]?.tint ?? 0xffffff;
    ghost.setTint(modeTint);
  }

  private toKey(tileX: number, tileY: number): string {
    return `${tileX}:${tileY}`;
  }
}
