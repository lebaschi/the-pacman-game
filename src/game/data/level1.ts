export type GhostName = "blinky" | "pinky" | "inky" | "clyde";

export interface LevelDefinition {
  readonly id: string;
  readonly name: string;
  readonly layout: readonly string[];
}

export const level1: LevelDefinition = {
  id: "level-1",
  name: "Classic Starter Maze",
  layout: [
    "###################",
    "#o.......#.......o#",
    "#.###.##.#.##.###.#",
    "#.#.....#.#.....#.#",
    "#.#.###.#.#.###.#.#",
    "#.....#.....#.....#",
    "###.#.#######.#.###",
    "#...#...BIC...#...#",
    "#.#####.###.#####.#",
    "   .......P....... ",
    "#.#####.###.#####.#",
    "#...#...K.....#...#",
    "###.#.#######.#.###",
    "#.....#.....#.....#",
    "#.#.###.#.#.###.#.#",
    "#.#.....#.#.....#.#",
    "#.###.##.#.##.###.#",
    "#o.......#.......o#",
    "###################",
  ],
};
