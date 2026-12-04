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
 *
 * `subtree` does not reach into shadow roots, and web components draw their
 * SVG inside one, so every open shadow root under `root` is observed too,
 * including those of elements added while waiting.
 */
export function waitForDomToSettle(root: Node = document.body, timeoutMs = 1000): Promise<void> {
  return new Promise((resolve) => {
    const options: MutationObserverInit = { childList: true, subtree: true };
    const observed = new WeakSet<ShadowRoot>();
    let changed = false;
    let quietFrames = 0;

    const observeShadowRoots = (node: Node): void => {
      const elements: Element[] = [];
      if (node instanceof Element) {
        elements.push(node);
      }
      if (node instanceof Element || node instanceof DocumentFragment) {
        elements.push(...node.querySelectorAll('*'));
      }
      for (const element of elements) {
        const shadow = element.shadowRoot;
        if (shadow && !observed.has(shadow)) {
          observed.add(shadow);
          observer.observe(shadow, options);
          observeShadowRoots(shadow);
        }
      }
    };

    const observer = new MutationObserver((records) => {
      changed = true;
      for (const record of records) {
        for (const node of record.addedNodes) {
          observeShadowRoots(node);
        }
      }
    });
    observer.observe(root, options);
    observeShadowRoots(root);

    let frame = 0;
    const finish = (): void => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      resolve();
    };
    // A timer, not a frame check: frames stop in a hidden tab or iframe, and the
    // wait must still end (and stop observing) on time.
    const timer = setTimeout(finish, timeoutMs);
    const tick = (): void => {
      quietFrames = changed ? 0 : quietFrames + 1;
      changed = false;
      if (quietFrames >= 2) {
        finish();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
}
