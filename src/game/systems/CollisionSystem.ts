export interface PointLike {
  readonly x: number;
  readonly y: number;
}

export class CollisionSystem {
  public static intersectsCircle(a: PointLike, b: PointLike, radius: number): boolean {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy <= radius * radius;
  }
}
