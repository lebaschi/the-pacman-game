# Pac-Man Game (Bun + Phaser + TypeScript)

Browser-based Pac-Man MVP with classic core gameplay and a theme-friendly asset layout.

## Run Locally

1. Install dependencies:

   ```bash
   bun install
   ```

2. Start dev server:

   ```bash
   bun run dev
   ```

3. Build for production:

   ```bash
   bun run build
   ```

4. Preview production build:

   ```bash
   bun run preview
   ```

## Controls

- Move: arrow keys or `WASD`
- Restart after game-over / victory: `Space`

## Gameplay Included

- Maze navigation with wall collision and horizontal tunnel wrap
- Dots and power pellets with scoring
- Four ghosts with chase/scatter/frightened/eaten behavior
- Lives, game-over, and victory states
- HUD with score and lives

## Theme / Asset Swapping

Theme assets live under `public/themes/classic/`.

- Sprite paths are declared in:
  - `src/game/data/themeManifest.ts`
  - `public/themes/classic/manifest.json`

