import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhAlert, type GhAlertVariant } from '../components/alert.js';
import { cleanup, mount } from './fixture.js';

describe('gh-alert', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-alert')).toBe(GhAlert);
  });

  it('renders the heading and slotted body with a status role', async () => {
    const el = await mount(new GhAlert());
    el.variant = 'success';
    el.heading = 'Saved';
    el.textContent = 'All good';
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.title')?.textContent).toBe('Saved');
    // biome-ignore lint/suspicious/noExplicitAny: reading ElementInternals in test
    expect((el as any).internals.role).toBe('status');
  });

  it('uses the assertive alert role for danger', async () => {
    const el = await mount(new GhAlert());
    el.variant = 'danger';
    await el.updateComplete;
    // biome-ignore lint/suspicious/noExplicitAny: reading ElementInternals in test
    expect((el as any).internals.role).toBe('alert');
  });

  it('dispatches dismiss from the close button when dismissible', async () => {
    const el = await mount(new GhAlert());
    el.dismissible = true;
    await el.updateComplete;
    const handler = vi.fn();
    el.addEventListener('dismiss', handler);
    el.shadowRoot?.querySelector<HTMLButtonElement>('.close')?.click();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('names the close button "Dismiss" by default', async () => {
    const el = await mount(new GhAlert());
    el.dismissible = true;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.close')?.getAttribute('aria-label')).toBe('Dismiss');
  });

  it('localizes the close button through the dismiss-label attribute', async () => {
    const el = new GhAlert();
    el.setAttribute('dismissible', '');
    el.setAttribute('dismiss-label', '닫기');
    await mount(el);
    expect(el.dismissLabel).toBe('닫기');
    expect(el.shadowRoot?.querySelector('.close')?.getAttribute('aria-label')).toBe('닫기');
  });

  it.each(['', ' \n '])('keeps the Dismiss name when dismiss-label is %j', async (label) => {
    const el = new GhAlert();
    el.setAttribute('dismissible', '');
    el.setAttribute('dismiss-label', label);
    await mount(el);
    expect(el.shadowRoot?.querySelector('.close')?.getAttribute('aria-label')).toBe('Dismiss');
  });

  it.each<[GhAlertVariant, string]>([
    ['info', 'Info'],
    ['success', 'Success'],
    ['warning', 'Warning'],
    ['danger', 'Error'],
  ])('labels the %s variant icon "%s" without a heading', async (variant, label) => {
    const el = await mount(new GhAlert());
    el.variant = variant;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('gh-icon')?.getAttribute('label')).toBe(label);
  });

  it('localizes the variant label through the variant-label attribute', async () => {
    const el = new GhAlert();
    el.setAttribute('variant', 'success');
    el.setAttribute('variant-label', '성공');
    await mount(el);
    expect(el.variantLabel).toBe('성공');
    expect(el.shadowRoot?.querySelector('gh-icon')?.getAttribute('label')).toBe('성공');
  });

  it('keeps the icon decorative when variant-label is empty', async () => {
    const el = new GhAlert();
    el.setAttribute('variant', 'danger');
    el.setAttribute('variant-label', '');
    await mount(el);
    expect(el.shadowRoot?.querySelector('gh-icon')?.hasAttribute('label')).toBe(false);
  });
});
