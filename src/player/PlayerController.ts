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
  public recoveryTimer = 0;
  public dodgeDir = 0;
  public dodgeTimer = 0;
  public isCrashed = false;

  // Input buffer window for ultra-responsive jump timing just before landing
  private jumpBufferTimer = 0;
  private bufferedSuperJump = false;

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
    this.recoveryTimer = 0;
    this.dodgeDir = 0;
    this.dodgeTimer = 0;
    this.isCrashed = false;
    this.jumpBufferTimer = 0;
    this.bufferedSuperJump = false;
  }

  public moveLeft(): boolean {
    if (this.isCrashed) return false;
    if (this.currentLane === Lane.LEFT) return false;
    this.currentLane = (this.currentLane - 1) as Lane;
    this.targetX = LANE_POSITIONS[this.currentLane];
    this.dodgeDir = -1;
    this.dodgeTimer = 0.28;
    return true;
  }

  public moveRight(): boolean {
    if (this.isCrashed) return false;
    if (this.currentLane === Lane.RIGHT) return false;
    this.currentLane = (this.currentLane + 1) as Lane;
    this.targetX = LANE_POSITIONS[this.currentLane];
    this.dodgeDir = 1;
    this.dodgeTimer = 0.28;
    return true;
  }

  public jump(superJump: boolean, jetpackActive: boolean): boolean {
    if (this.isCrashed || jetpackActive) return false;
    if (this.isGrounded) {
      this.isSliding = false;
      this.slideTimer = 0;
      this.isGrounded = false;
      this.jumpBufferTimer = 0;
      this.velocityY = superJump ? Physics.SUPER_JUMP_VELOCITY : Physics.BASE_JUMP_VELOCITY;
      return true;
    }
    // Buffer jump if swiped right before touching down
    this.jumpBufferTimer = 0.16;
    this.bufferedSuperJump = superJump;
    return false;
  }

  public slide(jetpackActive: boolean): boolean {
    if (this.isCrashed || jetpackActive) return false;
    this.jumpBufferTimer = 0;
    // Fast-fall if in air, or ground slide
    if (!this.isGrounded) {
      this.velocityY = Math.min(this.velocityY, -24);
    }
    this.isSliding = true;
    this.slideTimer = this.slideDuration;
    return true;
  }

  public triggerStumble(): void {
    this.stumbleTimer = 0.48;
    this.recoveryTimer = 0.45;
  }

  public triggerRecovery(): void {
    this.recoveryTimer = 0.42;
  }

  public applyLateralNudge(deltaX: number): void {
    this.x = Math.max(-2.95, Math.min(2.95, this.x + deltaX));
    this.dodgeDir = deltaX < 0 ? -1 : 1;
    this.dodgeTimer = 0.24;
  }

  public triggerCrash(): void {
    this.isCrashed = true;
    this.isSliding = false;
    this.jumpBufferTimer = 0;
    this.stumbleTimer = 0;
    this.recoveryTimer = 0;
  }

  public update(dt: number, jetpackActive: boolean): void {
    // Smooth horizontal lane change
    this.x = Physics.damp(this.x, this.targetX, 18, dt);

    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      if (this.dodgeTimer === 0) this.dodgeDir = 0;
    }

    if (this.stumbleTimer > 0) {
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    } else if (this.recoveryTimer > 0) {
      this.recoveryTimer = Math.max(0, this.recoveryTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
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
        if (this.jumpBufferTimer > 0) {
          this.jump(this.bufferedSuperJump, false);
        }
      }
    }
  }
}
