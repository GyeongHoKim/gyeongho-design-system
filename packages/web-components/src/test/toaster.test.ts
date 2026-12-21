import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhToaster, ToastController, toast } from '../components/toaster.js';
import { cleanup, mount } from './fixture.js';

describe('gh-toaster', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    toast.clear();
    vi.useRealTimers();
    cleanup();
  });

  it('registers as a custom element', () => {
    expect(customElements.get('gh-toaster')).toBe(GhToaster);
  });

  it('stacks toasts added via show and renders gh-toast items', async () => {
    const el = await mount(new GhToaster());
    el.show({ heading: 'First', message: 'one' });
    el.show({ heading: 'Second', message: 'two' });
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(2);
  });

  it('auto-dismisses after the duration', async () => {
    const el = await mount(new GhToaster());
    el.show({ message: 'bye', duration: 3000 });
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
    vi.advanceTimersByTime(3000);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(0);
  });

  it('auto-dismisses after 5 seconds by default', async () => {
    const el = await mount(new GhToaster());
    el.show({ message: 'bye' });
    await el.updateComplete;
    vi.advanceTimersByTime(4999);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
    vi.advanceTimersByTime(1);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(0);
  });

  it('keeps a toast with duration 0 until it is dismissed', async () => {
    const el = await mount(new GhToaster());
    el.show({ message: 'stay', duration: 0 });
    vi.advanceTimersByTime(60000);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
  });

  it('restarts the timer when show() replaces a toast by id', async () => {
    const el = await mount(new GhToaster());
    const id = el.show({ message: 'first', duration: 3000 });
    vi.advanceTimersByTime(2000);
    el.show({ id, message: 'second', duration: 3000 });
    vi.advanceTimersByTime(2000);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('gh-toast')?.textContent).toBe('second');
    vi.advanceTimersByTime(1000);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(0);
  });

  it('fires dismiss once with the id of the toast that went away', async () => {
    const el = await mount(new GhToaster());
    const handler = vi.fn();
    el.addEventListener('dismiss', handler);
    const id = el.show({ message: 'bye', duration: 3000 });
    el.dismiss(id);
    vi.advanceTimersByTime(3000);
    expect(handler).toHaveBeenCalledTimes(1);
    expect((handler.mock.calls[0]?.[0] as CustomEvent<string>).detail).toBe(id);
  });

  it('clear() removes every toast and leaves no timer running', async () => {
    const el = await mount(new GhToaster());
    el.show({ message: 'one', duration: 3000 });
    el.show({ message: 'two', duration: 3000 });
    el.clear();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops its timers when it is removed from the page', async () => {
    const el = await mount(new GhToaster());
    const handler = vi.fn();
    el.addEventListener('dismiss', handler);
    el.show({ message: 'bye', duration: 3000 });
    el.remove();
    vi.advanceTimersByTime(3000);
    expect(handler).not.toHaveBeenCalled();
  });

  it('dismiss(id) removes a specific toast', async () => {
    const el = await mount(new GhToaster());
    const id = el.show({ message: 'keep', duration: 0 });
    el.show({ message: 'other', duration: 0 });
    await el.updateComplete;
    el.dismiss(id);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
  });

  it('reflects the position attribute', async () => {
    const el = await mount(new GhToaster());
    el.position = 'top-center';
    await el.updateComplete;
    expect(el.getAttribute('position')).toBe('top-center');
  });

  it('imperative toast() targets the active toaster with variant helpers', async () => {
    const el = await mount(new GhToaster());
    toast.success('Saved', { duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    expect(item?.getAttribute('variant')).toBe('success');
  });

  it('ToastController binds to a specific toaster', async () => {
    const el = await mount(new GhToaster());
    const controller = new ToastController(el);
    controller.show({ message: 'hi', duration: 0 });
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
  });
});

// Dismissing the toast that has the focus removes the focused button; the
// focus must go back to the page rather than to `body` (GHD-126).
describe('gh-toaster focus (GHD-126)', () => {
  afterEach(() => {
    toast.clear();
    cleanup();
  });

  /** The element that really has the focus, through shadow roots. */
  const deepActive = (): Element | null => {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement;
    }
    return active;
  };

  const setup = async () => {
    const save = document.createElement('button');
    save.textContent = 'Save';
    document.body.append(save);
    const el = await mount(new GhToaster());
    save.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    const close = item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close');
    if (!close) {
      throw new Error('no Dismiss button');
    }
    return { save, el, id, close };
  };

  it('leaves the focus where it was when a toast appears', async () => {
    const { save } = await setup();
    expect(deepActive()).toBe(save);
    save.remove();
  });

  it('returns the focus to the page when the focused toast is dismissed', async () => {
    const { save, el, close } = await setup();
    close.focus();
    expect(deepActive()).toBe(close);
    close.click();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('gh-toast')).toBeNull();
    expect(deepActive()).toBe(save);
    save.remove();
  });

  it('returns the focus to the page when the focused toast goes away by itself', async () => {
    const { save, el, id, close } = await setup();
    close.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(save);
    save.remove();
  });

  it('leaves the focus alone when focus already left the toasts', async () => {
    const { save, el, id, close } = await setup();
    const other = document.createElement('button');
    document.body.append(other);
    close.focus();
    other.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(other);
    save.remove();
    other.remove();
  });

  it('does not move the focus later after the user left the toast', async () => {
    const { save, el, close } = await setup();
    close.focus();
    close.blur();
    el.show({ message: 'Another', duration: 0 });
    await el.updateComplete;
    expect(deepActive()).toBe(document.body);
    save.remove();
  });

  it('returns the focus to the page when the focused one of two toasts is dismissed', async () => {
    const { save, el, id, close } = await setup();
    el.show({ message: 'Second', duration: 0 });
    await el.updateComplete;
    close.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelectorAll('gh-toast').length).toBe(1);
    expect(deepActive()).toBe(save);
    save.remove();
  });

  it('returns the focus to a control inside another shadow root', async () => {
    const host = document.createElement('div');
    const inner = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(inner);
    document.body.append(host);
    const el = await mount(new GhToaster());
    inner.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(inner);
    host.remove();
  });

  it('returns the focus to the second of two controls in one shadow root', async () => {
    const host = document.createElement('div');
    const first = document.createElement('button');
    const second = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(first, second);
    document.body.append(host);
    const el = await mount(new GhToaster());
    first.focus();
    second.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(second);
    host.remove();
  });

  it('returns the focus with a toaster that toast() mounts', async () => {
    const save = document.createElement('button');
    document.body.append(save);
    save.focus();
    const id = toast.success('Saved', { duration: 0 });
    const el = document.querySelector('gh-toaster') as GhToaster;
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    toast.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(save);
    save.remove();
    el.remove();
  });

  it('does not move the focus when the user leaves as a toast is added', async () => {
    const { save, el, close } = await setup();
    close.focus();
    el.show({ message: 'Another', duration: 0 });
    close.blur();
    await el.updateComplete;
    expect(deepActive()).toBe(document.body);
    save.remove();
  });

  it('keeps the focus on a toast that show() replaces by id', async () => {
    const { save, el, id, close } = await setup();
    el.show({ message: 'Second', duration: 0 });
    await el.updateComplete;
    close.focus();
    el.show({ id, message: 'Saved again', duration: 0 });
    await el.updateComplete;
    expect(deepActive()).toBe(close);
    save.remove();
  });

  it('returns the focus to a control in the same shadow root as the toaster', async () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    const el = new GhToaster();
    root.append(trigger, el);
    document.body.append(host);
    await el.updateComplete;
    trigger.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(root.activeElement).toBe(trigger);
    host.remove();
  });

  it('leaves the focus alone when a dismiss listener blurs the button', async () => {
    const { save, el, id, close } = await setup();
    el.addEventListener('dismiss', () => close.blur(), { once: true });
    close.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(document.body);
    save.remove();
  });

  it('returns the focus to a focusable SVG element', async () => {
    const { save, el, id, close } = await setup();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('tabindex', '0');
    document.body.append(svg);
    svg.focus();
    close.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(svg);
    save.remove();
    svg.remove();
  });

  it('returns the focus to a control in the same closed shadow root as the toaster', async () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    const trigger = document.createElement('button');
    const el = new GhToaster();
    root.append(trigger, el);
    document.body.append(host);
    await el.updateComplete;
    trigger.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(root.activeElement).toBe(trigger);
    host.remove();
  });

  it('returns the focus to a control in an outer shadow root', async () => {
    const outer = document.createElement('div');
    const outerRoot = outer.attachShadow({ mode: 'open' });
    const trigger = document.createElement('button');
    const inner = document.createElement('div');
    outerRoot.append(trigger, inner);
    const el = new GhToaster();
    inner.attachShadow({ mode: 'open' }).append(el);
    document.body.append(outer);
    await el.updateComplete;
    trigger.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(outerRoot.activeElement).toBe(trigger);
    outer.remove();
  });

  it('returns the focus after it moved from one toast to another', async () => {
    const { save, el, close } = await setup();
    const second = el.show({ message: 'Second', duration: 0 });
    await el.updateComplete;
    const items = el.shadowRoot?.querySelectorAll('gh-toast') ?? [];
    const last = items[items.length - 1];
    await last?.updateComplete;
    const secondClose = last?.shadowRoot?.querySelector<HTMLButtonElement>('button.close');
    close.focus();
    secondClose?.focus();
    expect(deepActive()).toBe(secondClose);
    el.dismiss(second);
    await el.updateComplete;
    expect(deepActive()).toBe(save);
    save.remove();
  });

  it('returns the focus inside an iframe the toaster was moved into', async () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const frameDoc = frame.contentDocument as Document;
    const trigger = frameDoc.createElement('button');
    const el = new GhToaster();
    frameDoc.body.append(trigger, el);
    await el.updateComplete;
    trigger.focus();
    const id = el.show({ message: 'Saved', duration: 0 });
    await el.updateComplete;
    const item = el.shadowRoot?.querySelector('gh-toast');
    await item?.updateComplete;
    item?.shadowRoot?.querySelector<HTMLButtonElement>('button.close')?.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(frameDoc.activeElement).toBe(trigger);
    frame.remove();
  });

  it('returns the focus after it entered through a focusable toaster host', async () => {
    const { save, el, id, close } = await setup();
    el.tabIndex = 0;
    el.focus();
    close.focus();
    el.dismiss(id);
    await el.updateComplete;
    expect(deepActive()).toBe(save);
    save.remove();
  });
});
