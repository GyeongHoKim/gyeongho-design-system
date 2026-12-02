import { afterEach, describe, expect, it } from 'vitest';
import { GhNativeSelect } from '../components/native-select.js';
import { cleanup, mount, setSize } from './fixture.js';

async function mountSelect(props: Partial<GhNativeSelect> = {}): Promise<GhNativeSelect> {
  const el = new GhNativeSelect();
  el.innerHTML = `<select>
    <option value="a">Alpha</option>
    <option value="b">Bravo</option>
  </select>`;
  Object.assign(el, props);
  await mount(el);
  // Let the slotchange handler run.
  await el.updateComplete;
  return el;
}

describe('gh-native-select', () => {
  afterEach(cleanup);

  it('registers as a custom element', () => {
    expect(customElements.get('gh-native-select')).toBe(GhNativeSelect);
  });

  it('renders the slotted native select inside the control', async () => {
    const el = await mountSelect();
    expect(el.shadowRoot?.querySelector('.control slot')).not.toBeNull();
    expect(el.querySelector('select')).not.toBeNull();
  });

  it('renders a trailing chevron icon', async () => {
    const el = await mountSelect();
    const chevron = el.shadowRoot?.querySelector('gh-icon.chevron');
    expect(chevron?.getAttribute('name')).toBe('chevron-down');
  });

  it('renders a label and names the slotted select with it (GHD-106)', async () => {
    const el = await mountSelect({ label: 'Country' });
    const label = el.shadowRoot?.querySelector('.label');
    expect(label?.textContent).toContain('Country');
    const select = el.querySelector('select');
    // An id reference cannot cross from the light DOM into the shadow root, so the
    // name is set directly and the visible label is hidden from the a11y tree.
    expect(select?.getAttribute('aria-label')).toBe('Country');
    expect(select?.hasAttribute('aria-labelledby')).toBe(false);
    expect(label?.getAttribute('aria-hidden')).toBe('true');
  });

  it('follows label changes and removals', async () => {
    const el = await mountSelect({ label: 'Country' });
    const select = el.querySelector('select');
    el.label = 'Region';
    await el.updateComplete;
    expect(select?.getAttribute('aria-label')).toBe('Region');
    el.label = undefined;
    await el.updateComplete;
    expect(select?.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps an aria-label the consumer set on the select', async () => {
    const el = new GhNativeSelect();
    el.innerHTML = '<select aria-label="Country"><option>Alpha</option></select>';
    await mount(el);
    await el.updateComplete;
    const select = el.querySelector('select');
    expect(select?.getAttribute('aria-label')).toBe('Country');
    el.disabled = true;
    await el.updateComplete;
    expect(select?.getAttribute('aria-label')).toBe('Country');
  });

  it('removes only the aria-label it set when the label is cleared', async () => {
    const el = await mountSelect({ label: 'Region' });
    const select = el.querySelector('select');
    el.label = undefined;
    await el.updateComplete;
    expect(select?.hasAttribute('aria-label')).toBe(false);
    select?.setAttribute('aria-label', 'Area');
    el.invalid = true;
    await el.updateComplete;
    expect(select?.getAttribute('aria-label')).toBe('Area');
  });

  it('hands its label over when the select moves to another wrapper', async () => {
    const first = await mountSelect({ label: 'Shipping country' });
    const second = new GhNativeSelect();
    second.label = 'Billing country';
    await mount(second);
    const select = first.querySelector('select') as HTMLSelectElement;
    second.appendChild(select);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await second.updateComplete;
    expect(select.getAttribute('aria-label')).toBe('Billing country');
  });

  it('reflects disabled/invalid and propagates them to the slotted select', async () => {
    const el = await mountSelect({ disabled: true, invalid: true });
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(el.hasAttribute('invalid')).toBe(true);
    const select = el.querySelector('select');
    expect(select?.disabled).toBe(true);
    expect(select?.getAttribute('aria-invalid')).toBe('true');
  });

  it('draws the sketch border box once measured', async () => {
    const el = await mountSelect();
    await setSize(el, 200, 40);
    expect(el.shadowRoot?.querySelectorAll('path.sketch-stroke').length ?? 0).toBeGreaterThan(0);
  });
});
