import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhCommand } from '../components/command.js';
import { cssTextOf, paintsWithFullOpacity } from './css-rules.js';
import { cleanup, eventDetails, mount, press } from './fixture.js';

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

  it.each([
    ['ignores spaces around the query', 'create ', ['New File']],
    ['matches a query that runs from the label into a keyword', 'file create', ['New File']],
    ['does not match a group heading', 'app', []],
  ])('%s', async (_title, query, labels) => {
    const el = await mountPalette();
    const field = search(el);
    field.value = query;
    field.dispatchEvent(new Event('input'));
    await el.updateComplete;
    const options = [...(el.shadowRoot?.querySelectorAll('[role="option"]') ?? [])];
    expect(options.map((option) => option.textContent?.trim())).toEqual(labels);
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

  it('skips a disabled command with the arrow keys and wraps at both ends', async () => {
    const el = await mount(new GhCommand());
    el.items = [
      { value: 'new', label: 'New File' },
      { value: 'open', label: 'Open File', disabled: true },
      { value: 'settings', label: 'Settings' },
    ];
    el.open = true;
    await el.updateComplete;
    const highlighted = async (key: string): Promise<string | undefined> => {
      press(search(el), key);
      await el.updateComplete;
      return el.shadowRoot?.querySelector('[aria-selected="true"]')?.textContent?.trim();
    };
    expect(await highlighted('ArrowDown')).toBe('Settings');
    expect(await highlighted('ArrowDown')).toBe('New File');
    expect(await highlighted('ArrowUp')).toBe('Settings');
  });

  it('leaves the highlight alone when every match is disabled', async () => {
    const el = await mount(new GhCommand());
    el.items = [{ value: 'new', label: 'New File', disabled: true }];
    el.open = true;
    await el.updateComplete;
    press(search(el), 'ArrowDown');
    await el.updateComplete;
    expect(search(el).hasAttribute('aria-activedescendant')).toBe(false);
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
