import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Calls `onOutside` when a pointer goes down anywhere outside `host`, while
 * listening. A popup calls `listen()` when it opens and `stop()` when it
 * closes; the controller also stops when the host leaves the document.
 *
 * The test reads `composedPath()` because a document listener sees a press
 * inside another shadow root retargeted to that root's host, so
 * `event.target` cannot tell a press on the popup from one beside it.
 */
export class OutsidePressController implements ReactiveController {
  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly onOutside: () => void,
  ) {
    host.addController(this);
  }

  listen(): void {
    document.addEventListener('pointerdown', this.onPointerDown);
  }

  stop(): void {
    document.removeEventListener('pointerdown', this.onPointerDown);
  }

  hostDisconnected(): void {
    this.stop();
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!event.composedPath().includes(this.host)) {
      this.onOutside();
    }
  };
}
