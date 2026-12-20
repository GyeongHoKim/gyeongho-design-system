import type { ReactiveController, ReactiveControllerHost } from 'lit';

export interface HoverRevealOptions {
  /** Read on every pointer entry, so a changed `delay` property applies to the next hover. */
  delay: () => number;
  reveal: () => void;
  dismiss: () => void;
}

/**
 * Shows a popup when the pointer rests on `host` for `delay` ms or when focus
 * enters it, and hides it on pointer leave, blur or Escape. A pointer leaving
 * while focus is still inside does not hide it, so a keyboard user who also
 * moves the mouse keeps the popup.
 */
export class HoverRevealController implements ReactiveController {
  private focused = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly options: HoverRevealOptions,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    this.host.addEventListener('mouseenter', this.onEnter);
    this.host.addEventListener('mouseleave', this.onLeave);
    this.host.addEventListener('focusin', this.onFocus);
    this.host.addEventListener('focusout', this.onBlur);
    this.host.addEventListener('keydown', this.onKeydown);
  }

  hostDisconnected(): void {
    this.host.removeEventListener('mouseenter', this.onEnter);
    this.host.removeEventListener('mouseleave', this.onLeave);
    this.host.removeEventListener('focusin', this.onFocus);
    this.host.removeEventListener('focusout', this.onBlur);
    this.host.removeEventListener('keydown', this.onKeydown);
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private reveal(): void {
    this.clearTimer();
    this.options.reveal();
  }

  private dismiss(): void {
    this.clearTimer();
    this.options.dismiss();
  }

  private readonly onEnter = (): void => {
    this.clearTimer();
    this.timer = setTimeout(() => this.reveal(), this.options.delay());
  };

  private readonly onFocus = (): void => {
    this.focused = true;
    this.reveal();
  };

  private readonly onLeave = (): void => {
    if (!this.focused) {
      this.dismiss();
    }
  };

  private readonly onBlur = (): void => {
    this.focused = false;
    this.dismiss();
  };

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      this.dismiss();
    }
  };
}
