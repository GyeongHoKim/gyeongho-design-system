import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCommand } from '../components/command.js';
import { cssTextOf, paintsWithFullOpacity } from './css-rules.js';
import { cleanup, eventDetails, mount } from './fixture.js';

const ITEMS = [
  { value: 'new', label: 'New File', group: 'File', keywords: ['create'] },
  { value: 'open', label: 'Open File', group: 'File' },
  { value: 'settings', label: 'Settings', group: 'App' },
];

async function mountPalette(): Promise<GhCommand> {
  const el = await mount(new GhCommand());
  el.items = ITEMS;
  el.open = true;
  await el.updateComplete;
  return el;
}

function search(el: GhCommand): HTMLInputElement {
  return el.shadowRoot?.querySelector('.search') as HTMLInputElement;
}

describe('gh-command', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-command')).toBe(GhCommand);
  });

  it('moves focus to the search field when it opens', async () => {
    const el = await mountPalette();
    await el.updateComplete;
    expect(el.shadowRoot?.activeElement).toBe(search(el));
  });

  it('renders a combobox search and grouped options', async () => {
    const el = await mountPalette();
    expect(search(el).getAttribute('role')).toBe('combobox');
    expect(el.shadowRoot?.querySelectorAll('[role="option"]').length).toBe(3);
    expect(el.shadowRoot?.querySelectorAll('.group-label').length).toBe(2);
  });

  it('filters by label and keywords', async () => {
    const el = await mountPalette();
    const field = search(el);
    field.value = 'create';
    field.dispatchEvent(new Event('input'));
    await el.updateComplete;
    const options = el.shadowRoot?.querySelectorAll('[role="option"]');
    expect(options?.length).toBe(1);
    expect(options?.[0]?.textContent?.trim()).toBe('New File');
  });

  it('runs the highlighted command on Enter and requests close', async () => {
    const el = await mountPalette();
    const command = vi.fn();
    const close = vi.fn();
    el.addEventListener('command', command);
    el.addEventListener('close', close);
    const dialog = el.shadowRoot?.querySelector('dialog') as HTMLElement;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await el.updateComplete;
    expect(eventDetails<string>(command)[0]).toBe('open');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'leaves Enter to the IME with %o (GHD-134)',
    async (composing) => {
      const el = await mountPalette();
      const command = vi.fn();
      el.addEventListener('command', command);
      const enter = (init: KeyboardEventInit) =>
        search(el).dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }),
        );
      expect(enter(composing)).toBe(true);
      expect(command).not.toHaveBeenCalled();
      enter({});
      expect(command).toHaveBeenCalledOnce();
    },
  );

  it('shows the empty message when nothing matches', async () => {
    const el = await mountPalette();
    const field = search(el);
    field.value = 'zzzz';
    field.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('.empty')?.textContent).toContain('No results');
  });

  describe('placeholder colour (GHD-108)', () => {
    const css = cssTextOf(GhCommand.styles);

    it('paints `.search::placeholder` with --comp-command-input-placeholder', () => {
      expect(
        paintsWithFullOpacity(css, '.search::placeholder', '--comp-command-input-placeholder'),
      ).toBe(true);
    });
  });
});
