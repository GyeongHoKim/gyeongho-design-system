import type { LitElement, ReactiveController } from 'lit';

/** An element that can take the focus: an HTML element, or an SVG one such as a link. */
type FocusableElement = HTMLElement | SVGElement;

/**
 * Gives the focus back to the page when the toast that has it goes away
 * (GHD-126). Removing the focused Dismiss button drops the focus on `body`, so
 * this sends it back to where it was before it entered the toasts. A toast
 * replaced by id moves to the end of the stack and the move drops the focus
 * too, so that button gets it back. Like React's Toaster, a toast never takes
 * the focus itself.
 *
 * The host calls {@link snapshot} from `willUpdate` and {@link restore} from
 * `updated`, both only when its toasts changed. A controller's own update
 * hooks cannot see which properties changed, so the host owns that check.
 */
export class ToastFocusReturn implements ReactiveController {
  /** Where the focus came from when it entered the toasts. */
  private returnFocusTo: FocusableElement | null = null;
  /** The element in the toasts that has (or last had) the focus. */
  private focusedNode: FocusableElement | null = null;
  /** Whether {@link focusedNode} had the focus just before the current update. */
  private focusedBeforeUpdate = false;
  /** Set while the focus goes back to a toast that moved. */
  private refocusing = false;
  /** The shadow roots the host sits in, innermost first, then its document. */
  private observedRoots: (ShadowRoot | Document)[] = [];

  /**
   * The element outside the host that lost the focus last. A focus event's
   * `relatedTarget` is retargeted to the host of another shadow root, so the
   * element is read from the composed path of the `focusout` that comes just
   * before the focus enters the toasts. A move inside one shadow root stops at
   * that root, so every shadow root the host sits in is watched as well as the
   * document.
   */
  private lastBlurred: FocusableElement | null = null;

  constructor(private readonly host: LitElement) {
    host.addController(this);
  }

  hostConnected(): void {
    // On the shadow root: a move between two toasts is retargeted to the host
    // on both sides, so it never reaches the host itself.
    this.host.renderRoot.addEventListener('focusin', this.onFocusIn as EventListener);
    // And on the host, for the focus landing on the host itself (a tabindex).
    this.host.addEventListener('focusin', this.onHostFocusIn);
    // The shadow roots it sits in, then its own document (an iframe's, when
    // it was moved into one).
    this.observedRoots = [];
    let root = this.host.getRootNode();
    while (isShadowRoot(root)) {
      this.observedRoots.push(root);
      root = root.host.getRootNode();
    }
    this.observedRoots.push(this.host.ownerDocument);
    for (const target of this.observedRoots) {
      target.addEventListener('focusout', this.onRootFocusOut, true);
    }
  }

  hostDisconnected(): void {
    this.host.renderRoot.removeEventListener('focusin', this.onFocusIn as EventListener);
    this.host.removeEventListener('focusin', this.onHostFocusIn);
    for (const root of this.observedRoots) {
      root.removeEventListener('focusout', this.onRootFocusOut, true);
    }
    this.observedRoots = [];
  }

  /** Records whether a toast has the focus before the toasts re-render. */
  snapshot(): void {
    // Read from the host's own shadow root: the document cannot see past a
    // closed shadow root the host may sit in.
    this.focusedBeforeUpdate =
      this.focusedNode !== null && deepActiveElement(this.host.renderRoot) === this.focusedNode;
  }

  /**
   * Puts the focus back after the toasts re-rendered. Only when the toast had
   * the focus as the update began, so a blur before it (the user leaving, or a
   * `dismiss` listener) is left alone.
   */
  restore(): void {
    const node = this.focusedNode;
    if (node === null) {
      return;
    }
    const hadFocus = this.focusedBeforeUpdate;
    this.focusedBeforeUpdate = false;
    const doc = this.host.ownerDocument;
    if (node.isConnected) {
      if (hadFocus && focusLost(doc)) {
        this.refocusing = true;
        try {
          node.focus();
        } finally {
          this.refocusing = false;
        }
      }
      return;
    }
    const target = this.returnFocusTo;
    this.focusedNode = null;
    this.returnFocusTo = null;
    if (hadFocus && focusLost(doc) && target?.isConnected) {
      target.focus();
    }
  }

  private readonly onRootFocusOut = (event: Event): void => {
    const node = event.composedPath()[0];
    if (isFocusable(node) && !this.isOwnNode(node)) {
      this.lastBlurred = node;
    }
  };

  private readonly onFocusIn = (event: FocusEvent): void => {
    // Giving the focus back to a moved toast comes from `body`; keep the origin.
    if (!this.refocusing && !this.isOwnNode(event.relatedTarget)) {
      this.returnFocusTo = event.relatedTarget === null ? null : this.lastBlurred;
    }
    const node = event.composedPath()[0];
    this.focusedNode = isFocusable(node) ? node : null;
  };

  private readonly onHostFocusIn = (event: FocusEvent): void => {
    if (event.composedPath()[0] === this.host) {
      this.onFocusIn(event);
    }
  };

  /** Whether `node` is the host or inside it, its shadow tree included. */
  private isOwnNode(node: EventTarget | null): boolean {
    let current: Node | null = isNode(node) ? node : null;
    while (current) {
      if (current === this.host) {
        return true;
      }
      current = isShadowRoot(current) ? current.host : current.parentNode;
    }
    return false;
  }
}

// The checks below read node types rather than use `instanceof`, which fails
// for a node from another window (a toaster moved into an iframe).

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && 'nodeType' in value;
}

function isShadowRoot(node: Node): node is ShadowRoot {
  return node.nodeType === Node.DOCUMENT_FRAGMENT_NODE && 'host' in node;
}

function isFocusable(node: unknown): node is FocusableElement {
  return (
    isNode(node) &&
    node.nodeType === Node.ELEMENT_NODE &&
    typeof (node as Partial<FocusableElement>).focus === 'function'
  );
}

/** The element that really has the focus in `root`, through open shadow roots. */
function deepActiveElement(root: Node): Element | null {
  let active =
    'activeElement' in root ? (root as unknown as DocumentOrShadowRoot).activeElement : null;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/** Whether the focus is lost: on nothing, on `body`, or on an element no longer in the document. */
function focusLost(doc: Document): boolean {
  const active = deepActiveElement(doc);
  return active === null || active === doc.body || !active.isConnected;
}
