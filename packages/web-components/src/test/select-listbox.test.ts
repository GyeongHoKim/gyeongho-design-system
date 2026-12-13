import { afterEach, describe, expect, it, vi } from 'vitest';
import { GhSelectListbox, getSelectOptionId } from '../components/select-listbox.js';
import { cleanup, mount } from './fixture.js';

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', disabled: true },
];

describe('gh-select-listbox', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-select-listbox')).toBe(GhSelectListbox);
  });

  it('reflects `open` as a host attribute (drives the `:host([open])` visibility rule)', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.hostId = 'gh-select-1';
    await mount(el);
    expect(el.hasAttribute('open')).toBe(false);
    el.open = true;
    await el.updateComplete;
    expect(el.hasAttribute('open')).toBe(true);
  });

  it('renders one row per option with matching ids', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.hostId = 'gh-select-1';
    await mount(el);
    const rows = el.shadowRoot?.querySelectorAll('[role="option"]');
    expect(rows).toHaveLength(2);
    expect(
      el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'apple')}`),
    ).not.toBeNull();
  });

  it('marks the selected and disabled rows via aria attributes', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.hostId = 'gh-select-1';
    el.value = 'apple';
    await mount(el);
    const apple = el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'apple')}`);
    const banana = el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'banana')}`);
    expect(apple?.getAttribute('aria-selected')).toBe('true');
    expect(banana?.getAttribute('aria-disabled')).toBe('true');
  });

  it('dispatches option-select only for enabled options', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.hostId = 'gh-select-1';
    await mount(el);

    let selected: string | undefined;
    el.addEventListener('option-select', (event) => {
      selected = (event as CustomEvent<{ value: string }>).detail.value;
    });

    (
      el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'banana')}`) as HTMLElement
    ).click();
    expect(selected).toBeUndefined();

    (
      el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'apple')}`) as HTMLElement
    ).click();
    expect(selected).toBe('apple');
  });

  it('dispatches option-highlight when the pointer moves over an enabled option', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.hostId = 'gh-select-1';
    await mount(el);

    let highlighted: string | undefined;
    el.addEventListener('option-highlight', (event) => {
      highlighted = (event as CustomEvent<{ value: string }>).detail.value;
    });

    (
      el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'banana')}`) as HTMLElement
    ).dispatchEvent(new Event('mousemove', { bubbles: true }));
    expect(highlighted).toBeUndefined();

    (
      el.shadowRoot?.querySelector(`#${getSelectOptionId('gh-select-1', 'apple')}`) as HTMLElement
    ).dispatchEvent(new Event('mousemove', { bubbles: true }));
    expect(highlighted).toBe('apple');
  });

  it("exposes a named listbox role as host attributes, the options' composed parent (GHD-106)", async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.listboxLabel = 'Fruit';
    await mount(el);
    expect(el.getAttribute('role')).toBe('listbox');
    expect(el.getAttribute('aria-label')).toBe('Fruit');
    el.listboxLabel = '';
    await el.updateComplete;
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps an aria-label the consumer set when listboxLabel is empty', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.setAttribute('aria-label', 'Fruit');
    await mount(el);
    expect(el.getAttribute('aria-label')).toBe('Fruit');
    el.setAttribute('aria-label', 'Produce');
    el.highlightedValue = OPTIONS[0]?.value ?? '';
    await el.updateComplete;
    expect(el.getAttribute('aria-label')).toBe('Produce');
  });

  it('is only the box around a listbox its owner slots in (GHD-127)', async () => {
    const el = new GhSelectListbox();
    el.options = OPTIONS;
    el.listboxLabel = 'Fruit';
    await mount(el);
    expect(el.getAttribute('role')).toBe('listbox');

    const listbox = document.createElement('div');
    listbox.slot = 'listbox';
    listbox.setAttribute('role', 'listbox');
    el.append(listbox);
    await vi.waitFor(() => expect(el.hasAttribute('role')).toBe(false));
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(el.shadowRoot?.querySelectorAll('[role="option"]')).toHaveLength(0);

    listbox.remove();
    await vi.waitFor(() => expect(el.getAttribute('role')).toBe('listbox'));
    expect(el.getAttribute('aria-label')).toBe('Fruit');
    expect(el.shadowRoot?.querySelectorAll('[role="option"]')).toHaveLength(2);
  });
});
