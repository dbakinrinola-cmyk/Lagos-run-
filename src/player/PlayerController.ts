import { LANE_POSITIONS, Lane } from '../game/GameState';
import { Physics } from '../game/Physics';

export class PlayerController {
  public currentLane: Lane = Lane.MIDDLE;
  public targetX = 0;
  public x = 0;
  public y = 0;
  public velocityY = 0;

  public isGrounded = true;
  public isSliding = false;
  public slideTimer = 0;
  public stumbleTimer = 0;
  public isCrashed = false;

  private readonly slideDuration = 0.68;

  public reset(): void {
    this.currentLane = Lane.MIDDLE;
    this.targetX = LANE_POSITIONS[Lane.MIDDLE];
    this.x = 0;
    this.y = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.isCrashed = false;
  }

  public moveLeft(): boolean {
    if (this.isCrashed) return false;
    if (this.currentLane === Lane.LEFT) return false;
    this.currentLane = (this.currentLane - 1) as Lane;
    this.targetX = LANE_POSITIONS[this.currentLane];
    return true;
  }

  public moveRight(): boolean {
    if (this.isCrashed) return false;
    if (this.currentLane === Lane.RIGHT) return false;
    this.currentLane = (this.currentLane + 1) as Lane;
    this.targetX = LANE_POSITIONS[this.currentLane];
    return true;
  }

  public jump(superJump: boolean, jetpackActive: boolean): boolean {
    if (this.isCrashed || jetpackActive) return false;
    if (this.isGrounded) {
      this.isSliding = false;
      this.slideTimer = 0;
      this.isGrounded = false;
      this.velocityY = superJump ? Physics.SUPER_JUMP_VELOCITY : Physics.BASE_JUMP_VELOCITY;
      return true;
    }
    return false;
  }

  public slide(jetpackActive: boolean): boolean {
    if (this.isCrashed || jetpackActive) return false;
    // Fast-fall if in air, or ground slide
    if (!this.isGrounded) {
      this.velocityY = Math.min(this.velocityY, -24);
    }
    this.isSliding = true;
    this.slideTimer = this.slideDuration;
    return true;
  }

  public triggerStumble(): void {
    this.stumbleTimer = 0.55;
  }

  public triggerCrash(): void {
    this.isCrashed = true;
    this.isSliding = false;
  }

  public update(dt: number, jetpackActive: boolean): void {
    // Smooth horizontal lane change
    this.x = Physics.damp(this.x, this.targetX, 18, dt);

    if (this.stumbleTimer > 0) {
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    }

    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    if (jetpackActive) {
      this.isGrounded = false;
      this.isSliding = false;
      this.velocityY = 0;
      this.y = Physics.damp(this.y, Physics.JETPACK_ALTITUDE, 8, dt);
      return;
    }

    if (!this.isGrounded || this.y > 0) {
      this.velocityY += Physics.GRAVITY * dt;
      this.y += this.velocityY * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    }
  }
}
