import * as THREE from 'three';

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export class Physics {
  public static readonly GRAVITY = -40.0;
  public static readonly BASE_JUMP_VELOCITY = 14.6;
  public static readonly SUPER_JUMP_VELOCITY = 20.2;
  public static readonly JETPACK_ALTITUDE = 5.4;

  public static intersects(a: AABB, b: AABB): boolean {
    return (
      a.minX <= b.maxX &&
      a.maxX >= b.minX &&
      a.minY <= b.maxY &&
      a.maxY >= b.minY &&
      a.minZ <= b.maxZ &&
      a.maxZ >= b.minZ
    );
  }

  public static damp(current: number, target: number, lambda: number, dt: number): number {
    return THREE.MathUtils.damp(current, target, lambda, dt);
  }
}
