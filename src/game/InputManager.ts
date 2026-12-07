export type InputAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'slide'
  | 'special'
  | 'pause';

export class InputManager {
  private listeners = new Set<(action: InputAction) => void>();
  private activeTouchId: number | null = null;
  private touchStartX = 0;
  private touchStartY = 0;
  private swipeHandled = false;
  private lastTapTime = 0;

  private pointerDown = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerHandled = false;

  private readonly swipeThreshold = 18;
  private targetElement: HTMLElement | null = null;

  public attach(element: HTMLElement): void {
    this.detach();
    this.targetElement = element;
    element.style.touchAction = 'none';

    window.addEventListener('keydown', this.handleKeyDown);
    element.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    element.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    element.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    element.addEventListener('touchcancel', this.handleTouchCancel, { passive: true });
    element.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    if (this.targetElement) {
      this.targetElement.removeEventListener('touchstart', this.handleTouchStart);
      this.targetElement.removeEventListener('touchmove', this.handleTouchMove);
      this.targetElement.removeEventListener('touchend', this.handleTouchEnd);
      this.targetElement.removeEventListener('touchcancel', this.handleTouchCancel);
      this.targetElement.removeEventListener('mousedown', this.handleMouseDown);
      this.targetElement = null;
    }
  }

  public onAction(cb: (action: InputAction) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public trigger(action: InputAction): void {
    this.listeners.forEach((cb) => cb(action));
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.trigger('left');
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.trigger('right');
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        e.preventDefault();
        this.trigger('jump');
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.trigger('slide');
        break;
      case 'KeyE':
      case 'ShiftLeft':
      case 'ShiftRight':
        e.preventDefault();
        this.trigger('special');
        break;
      case 'Escape':
      case 'KeyP':
        e.preventDefault();
        this.trigger('pause');
        break;
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.activeTouchId !== null || e.changedTouches.length === 0) return;
    const t = e.changedTouches[0];
    this.activeTouchId = t.identifier;
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;
    this.swipeHandled = false;
  };

  private findActiveTouch(list: TouchList): Touch | null {
    if (this.activeTouchId === null) return null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === this.activeTouchId) {
        return list[i];
      }
    }
    return null;
  }

  private handleTouchMove = (e: TouchEvent): void => {
    const t = this.findActiveTouch(e.touches);
    if (!t || this.swipeHandled) return;
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;

    if (Math.abs(dx) < this.swipeThreshold && Math.abs(dy) < this.swipeThreshold) {
      return;
    }

    e.preventDefault();
    this.swipeHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.trigger(dx > 0 ? 'right' : 'left');
    } else {
      this.trigger(dy < 0 ? 'jump' : 'slide');
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    const ended = this.findActiveTouch(e.changedTouches);
    if (!ended) return;

    if (!this.swipeHandled) {
      const dx = ended.clientX - this.touchStartX;
      const dy = ended.clientY - this.touchStartY;
      if (Math.abs(dx) >= this.swipeThreshold || Math.abs(dy) >= this.swipeThreshold) {
        if (Math.abs(dx) > Math.abs(dy)) {
          this.trigger(dx > 0 ? 'right' : 'left');
        } else {
          this.trigger(dy < 0 ? 'jump' : 'slide');
        }
      } else {
        const now = performance.now();
        if (now - this.lastTapTime < 280) {
          this.trigger('special');
          this.lastTapTime = 0;
        } else {
          this.lastTapTime = now;
        }
      }
    }
    this.activeTouchId = null;
    this.swipeHandled = false;
  };

  private handleTouchCancel = (e: TouchEvent): void => {
    const cancelled = this.findActiveTouch(e.changedTouches);
    if (!cancelled) return;
    this.activeTouchId = null;
    this.swipeHandled = false;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0) return;
    this.pointerDown = true;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerHandled = false;
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.pointerDown || this.pointerHandled) return;
    const dx = e.clientX - this.pointerStartX;
    const dy = e.clientY - this.pointerStartY;
    if (Math.abs(dx) < this.swipeThreshold && Math.abs(dy) < this.swipeThreshold) return;
    this.pointerHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.trigger(dx > 0 ? 'right' : 'left');
    } else {
      this.trigger(dy < 0 ? 'jump' : 'slide');
    }
  };

  private handleMouseUp = (): void => {
    this.pointerDown = false;
    this.pointerHandled = false;
  };
}
