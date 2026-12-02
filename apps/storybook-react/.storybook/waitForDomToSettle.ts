/**
 * Resolves once no node has been added to or removed from the story's DOM for
 * two animation frames in a row, or after `timeoutMs`.
 *
 * Sketch components draw their hand-drawn SVG only after they have measured
 * themselves (ResizeObserver / `onLayout`), a frame or more after the first
 * render. Run as a preview `afterEach`, which Storybook calls before the a11y
 * addon's `afterEach` (hooks run in reverse registration order), this lets the
 * axe check see the settled story instead of a race-dependent first frame
 * (GHD-106).
 *
 * Only `childList` changes count: the SVG arriving is a node insertion, while
 * JS-driven animations (react-native-web `Animated`) rewrite `style` every
 * frame and would otherwise keep the wait running until the timeout.
 */
export function waitForDomToSettle(root: Node = document.body, timeoutMs = 1000): Promise<void> {
  return new Promise((resolve) => {
    let changed = false;
    let quietFrames = 0;
    const observer = new MutationObserver(() => {
      changed = true;
    });
    observer.observe(root, { childList: true, subtree: true });
    const deadline = performance.now() + timeoutMs;
    const tick = (): void => {
      quietFrames = changed ? 0 : quietFrames + 1;
      changed = false;
      if (quietFrames >= 2 || performance.now() >= deadline) {
        observer.disconnect();
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
