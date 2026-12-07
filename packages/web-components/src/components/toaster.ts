import { css, html, LitElement } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import type { GhToastVariant } from './toast.js';
import './toast.js';

/** Where a `gh-toaster` anchors its stack. */
export type GhToasterPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/** Options accepted when raising a toast. */
export interface ToastOptions {
  /** Bold title line. */
  heading?: string;
  /** Body text. */
  message?: string;
  /** Severity / colour role. */
  variant?: GhToastVariant;
  /** Auto-dismiss after this many ms; `0` to persist. Defaults to 5000. */
  duration?: number;
  /** Provide to control/replace an existing toast id. */
  id?: string;
}

/** A live toast record held by a `gh-toaster`. */
export interface ToastRecord extends ToastOptions {
  id: string;
}

const DEFAULT_DURATION = 5000;
let toastSeq = 0;

/** The most recently connected toaster — the default target for `toast()`. */
let activeToaster: GhToaster | undefined;

/**
 * `<gh-toaster>` — the fixed viewport region that stacks `<gh-toast>` items.
 *
 * Add toasts imperatively with {@link show} (or the exported {@link toast}
 * helper) and remove them with {@link dismiss}. Auto-dismiss timing is owned
 * here (each `gh-toast` is rendered with `duration=0`). The `position`
 * attribute anchors the stack; enter animation is skipped under
 * `prefers-reduced-motion`. Token-driven (`comp.toast.*`).
 */
@customElement('gh-toaster')
export class GhToaster extends LitElement {
  static override styles = css`
    :host {
      position: fixed;
      z-index: var(--comp-toast-zIndex);
      display: flex;
      flex-direction: column;
      gap: var(--sys-spacing-sm);
      box-sizing: border-box;
      max-width: 100vw;
      padding: var(--sys-spacing-lg);
      pointer-events: none;
    }

    :host([position='top-left']) {
      inset: 0 auto auto 0;
      align-items: flex-start;
    }
    :host([position='top-center']) {
      inset: 0 0 auto 0;
      align-items: center;
    }
    :host([position='top-right']) {
      inset: 0 0 auto auto;
      align-items: flex-end;
    }
    :host([position='bottom-left']) {
      inset: auto auto 0 0;
      align-items: flex-start;
      flex-direction: column-reverse;
    }
    :host([position='bottom-center']) {
      inset: auto 0 0 0;
      align-items: center;
      flex-direction: column-reverse;
    }
    :host([position='bottom-right']) {
      inset: auto 0 0 auto;
      align-items: flex-end;
      flex-direction: column-reverse;
    }

    .item {
      pointer-events: auto;
      animation: gh-toast-in var(--sys-animation-duration-fast) var(--sys-animation-easing-standard);
    }

    @keyframes gh-toast-in {
      from {
        opacity: 0;
        transform: translateY(var(--sys-spacing-sm));
      }
      to {
        opacity: 1;
        transform: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .item {
        animation: none;
      }
    }
  `;

  /** Stack anchor position. */
  @property({ type: String, reflect: true }) position: GhToasterPosition = 'bottom-right';

  @state() private toasts: ToastRecord[] = [];

  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly internals: ElementInternals = this.attachInternals();
  /** Where the focus came from when it entered the toasts. */
  private returnFocusTo: FocusableElement | null = null;
  /** The element in the toasts that has (or last had) the focus. */
  private focusedNode: FocusableElement | null = null;
  /** Whether {@link focusedNode} had the focus just before the current update. */
  private focusedBeforeUpdate = false;
  /** Set while the toaster gives the focus back to a toast it moved. */
  private refocusing = false;
  /** The shadow roots this toaster sits in, innermost first, then its document. */
  private observedRoots: (ShadowRoot | Document)[] = [];

  /**
   * The element outside this toaster that lost the focus last. A focus event's
   * `relatedTarget` is retargeted to the host of another shadow root, so the
   * element is read from the composed path of the `focusout` that comes just
   * before the focus enters the toasts. A move inside one shadow root stops at
   * that root, so every shadow root the toaster sits in is watched as well as
   * the document.
   */
  private lastBlurred: FocusableElement | null = null;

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
    if (event.composedPath()[0] === this) {
      this.onFocusIn(event);
    }
  };

  /** Whether `node` is this toaster or inside it, its shadow tree included. */
  private isOwnNode(node: EventTarget | null): boolean {
    let current: Node | null = isNode(node) ? node : null;
    while (current) {
      if (current === this) {
        return true;
      }
      current = isShadowRoot(current) ? current.host : current.parentNode;
    }
    return false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.internals.role = 'region';
    this.internals.ariaLabel = 'Notifications';
    activeToaster = this;
    // On the shadow root: a move between two toasts is retargeted to this host
    // on both sides, so it never reaches the host itself.
    this.renderRoot.addEventListener('focusin', this.onFocusIn as EventListener);
    // And on the host, for the focus landing on the host itself (a tabindex).
    this.addEventListener('focusin', this.onHostFocusIn);
    // The shadow roots it sits in, then its own document (an iframe's, when
    // it was moved into one).
    this.observedRoots = [];
    let root = this.getRootNode();
    while (isShadowRoot(root)) {
      this.observedRoots.push(root);
      root = root.host.getRootNode();
    }
    this.observedRoots.push(this.ownerDocument);
    for (const target of this.observedRoots) {
      target.addEventListener('focusout', this.onRootFocusOut, true);
    }
  }

  override disconnectedCallback(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    if (activeToaster === this) {
      activeToaster = undefined;
    }
    this.renderRoot.removeEventListener('focusin', this.onFocusIn as EventListener);
    this.removeEventListener('focusin', this.onHostFocusIn);
    for (const root of this.observedRoots) {
      root.removeEventListener('focusout', this.onRootFocusOut, true);
    }
    this.observedRoots = [];
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    super.willUpdate(changed);
    if (changed.has('toasts')) {
      // Read from this toaster's own shadow root: the document cannot see past
      // a closed shadow root the toaster may sit in.
      this.focusedBeforeUpdate =
        this.focusedNode !== null && deepActiveElement(this.renderRoot) === this.focusedNode;
    }
  }

  /**
   * When the toast that has the focus goes away, its removed Dismiss button
   * takes the focus with it to `body`; send it back to where it came from
   * (GHD-126). A toast replaced by id moves to the end of the stack, and the
   * move drops the focus too; give it back to the moved button. Only when that
   * button had the focus as the update began, so a blur before it (the user
   * leaving, or a `dismiss` listener) is left alone. Like React's Toaster, a
   * toast never takes the focus itself.
   */
  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    const node = this.focusedNode;
    if (!changed.has('toasts') || node === null) {
      return;
    }
    const hadFocus = this.focusedBeforeUpdate;
    this.focusedBeforeUpdate = false;
    if (node.isConnected) {
      if (hadFocus && focusLost(this.ownerDocument)) {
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
    if (hadFocus && focusLost(this.ownerDocument) && target?.isConnected) {
      target.focus();
    }
  }

  /** Raise a toast; returns its id. Reusing an id replaces that toast. */
  show(options: ToastOptions): string {
    const id = options.id ?? `gh-toast-${++toastSeq}`;
    const record: ToastRecord = { duration: DEFAULT_DURATION, variant: 'info', ...options, id };
    const existing = this.timers.get(id);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(id);
    }
    this.toasts = [...this.toasts.filter((t) => t.id !== id), record];
    const duration = record.duration ?? DEFAULT_DURATION;
    if (duration > 0) {
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), duration),
      );
    }
    return id;
  }

  /** Remove a toast by id. */
  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    if (this.toasts.some((t) => t.id === id)) {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.dispatchEvent(new CustomEvent('dismiss', { detail: id, bubbles: true, composed: true }));
    }
  }

  /** Remove all toasts. */
  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.toasts = [];
  }

  protected override render(): unknown {
    // Keyed, so dismissing a toast removes its own row (and a focused button in
    // it) rather than reusing the row for the next toast.
    return html`${repeat(
      this.toasts,
      (t) => t.id,
      (t) => html`<div class="item">
        <gh-toast
          .open=${true}
          .variant=${t.variant ?? 'info'}
          .heading=${t.heading ?? ''}
          .duration=${0}
          @close=${() => this.dismiss(t.id)}
          >${t.message ?? ''}</gh-toast
        >
      </div>`,
    )}`;
  }
}

/** An element that can take the focus: an HTML element, or an SVG one such as a link. */
type FocusableElement = HTMLElement | SVGElement;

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

/** Resolve (or lazily create) the active toaster. */
function ensureToaster(): GhToaster {
  if (activeToaster?.isConnected) {
    return activeToaster;
  }
  const toaster = document.createElement('gh-toaster') as GhToaster;
  document.body.appendChild(toaster);
  return toaster;
}

/** The imperative toast API bound to the active `gh-toaster`. */
export interface ToastApi {
  (options: ToastOptions): string;
  info(message: string, options?: Omit<ToastOptions, 'variant' | 'message'>): string;
  success(message: string, options?: Omit<ToastOptions, 'variant' | 'message'>): string;
  warning(message: string, options?: Omit<ToastOptions, 'variant' | 'message'>): string;
  danger(message: string, options?: Omit<ToastOptions, 'variant' | 'message'>): string;
  dismiss(id: string): void;
  clear(): void;
}

const base = (options: ToastOptions): string => ensureToaster().show(options);
const withVariant =
  (variant: GhToastVariant) =>
  (message: string, options: Omit<ToastOptions, 'variant' | 'message'> = {}): string =>
    ensureToaster().show({ ...options, message, variant });

/**
 * Imperative toast controller. `toast(opts)` (or `toast.success('Saved')`)
 * appends to the active `<gh-toaster>`, creating one on `document.body` if none
 * is mounted. Returns the toast id; dismiss with `toast.dismiss(id)`.
 */
export const toast: ToastApi = Object.assign(base, {
  info: withVariant('info'),
  success: withVariant('success'),
  warning: withVariant('warning'),
  danger: withVariant('danger'),
  dismiss: (id: string): void => activeToaster?.dismiss(id),
  clear: (): void => activeToaster?.clear(),
});

/** Bind an imperative controller to a specific toaster instance. */
export class ToastController {
  constructor(private readonly toaster: GhToaster) {}
  show(options: ToastOptions): string {
    return this.toaster.show(options);
  }
  dismiss(id: string): void {
    this.toaster.dismiss(id);
  }
  clear(): void {
    this.toaster.clear();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gh-toaster': GhToaster;
  }
}
