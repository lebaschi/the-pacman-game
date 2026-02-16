export interface ThemeSpriteManifest {
  readonly pacman: string;
  readonly ghost: string;
  readonly ghostFrightened: string;
  readonly wall: string;
  readonly pellet: string;
  readonly powerPellet: string;
}

export interface ThemeAudioManifest {
  readonly intro?: string;
  readonly eatPellet?: string;
  readonly eatGhost?: string;
  readonly loseLife?: string;
}

export interface ThemeManifest {
  readonly id: string;
  readonly name: string;
  readonly backgroundColor: number;
  readonly uiTextColor: string;
  readonly sprites: ThemeSpriteManifest;
  readonly audio: ThemeAudioManifest;
}

export const themeManifest: ThemeManifest = {
  id: "classic",
  name: "Classic",
  backgroundColor: 0x050711,
  uiTextColor: "#f5f0a5",
  sprites: {
    pacman: "/themes/classic/sprites/pacman.svg",
    ghost: "/themes/classic/sprites/ghost.svg",
    ghostFrightened: "/themes/classic/sprites/ghost-frightened.svg",
    wall: "/themes/classic/sprites/wall.svg",
    pellet: "/themes/classic/sprites/pellet.svg",
    powerPellet: "/themes/classic/sprites/power-pellet.svg",
  },
  audio: {},
};
