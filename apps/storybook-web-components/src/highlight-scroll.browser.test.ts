/**
 * GHD-131: in a long list the highlighted option stays in view. DOM focus stays
 * on the control, so the browser does not scroll to the option by itself.
 * Scrolling and real pointer events need a browser, not jsdom.
 */
/// <reference types="@vitest/browser/providers/playwright" />
import '@ghds/tokens/css';
import '@ghds/web-components/combobox';
import '@ghds/web-components/command';
import '@ghds/web-components/select';
import { page, userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Host = HTMLElement & {
  options: { value: string; label: string }[];
  items: { value: string; label: string }[];
  value: string;
  open: boolean;
  updateComplete: Promise<boolean>;
};

const OPTIONS = Array.from({ length: 60 }, (_, i) => ({
  value: `o${i + 1}`,
  label: `Option ${i + 1}`,
}));

describe.each(['gh-select', 'gh-combobox', 'gh-command'])(
  'the highlighted option of a long %s list (GHD-131)',
  (tag) => {
    let host: Host;

    const root = (): ShadowRoot => host.shadowRoot as ShadowRoot;
    const control = (): HTMLElement => root().querySelector('[role="combobox"]') as HTMLElement;
    const list = (): HTMLElement => root().querySelector('[role="listbox"]') as HTMLElement;
    const highlighted = (): HTMLElement | null =>
      root().querySelector('[data-highlighted], .highlighted');

    /** Whether the highlighted option is wholly inside the visible part of the list. */
    const isInView = (): boolean => {
      const option = highlighted()?.getBoundingClientRect();
      const box = list().getBoundingClientRect();
      return !!option && option.height > 0 && option.top >= box.top && option.bottom <= box.bottom;
    };

    const highlightedNumber = (): number => Number(highlighted()?.textContent?.match(/\d+/)?.[0]);

    const expectInView = (label: string) =>
      vi.waitFor(() => {
        expect(highlighted()?.textContent?.trim()).toBe(label);
        expect(isInView()).toBe(true);
      });

    async function open(): Promise<void> {
      if (tag === 'gh-command') {
        host.open = true;
        await vi.waitFor(() => expect(root().activeElement).toBe(control()));
      } else {
        control().focus();
        if (control().getAttribute('aria-expanded') !== 'true') {
          await userEvent.keyboard('{ArrowDown}');
        }
      }
      await vi.waitFor(() => expect(list().scrollHeight).toBeGreaterThan(list().clientHeight));
    }

    beforeEach(async () => {
      await page.viewport(414, 600);
      // A page taller than the window, so a scroll of the page would show.
      document.body.innerHTML = `<${tag} aria-label="Options"></${tag}><div style="height: 2000px"></div>`;
      host = document.querySelector(tag) as Host;
      if (tag === 'gh-command') {
        host.items = OPTIONS;
      } else {
        host.options = OPTIONS;
      }
      await host.updateComplete;
    });

    afterEach(() => {
      document.body.replaceChildren();
      window.scrollTo(0, 0);
    });

    it('stays in view as the arrow keys move it, and the page does not scroll', async () => {
      await open();
      await userEvent.keyboard('{ArrowDown>40/}');
      await vi.waitFor(() => expect(highlightedNumber()).toBeGreaterThanOrEqual(40));
      await vi.waitFor(() => expect(isInView()).toBe(true));
      expect(list().scrollTop).toBeGreaterThan(0);
      await userEvent.keyboard('{ArrowUp>30/}');
      await vi.waitFor(() => expect(highlightedNumber()).toBeLessThanOrEqual(11));
      await vi.waitFor(() => expect(isInView()).toBe(true));
      expect(window.scrollY).toBe(0);
    });

    it('goes back to the top of the list when typing changes the matches', async () => {
      if (tag === 'gh-select') {
        return;
      }
      await open();
      await userEvent.keyboard('{ArrowDown>40/}');
      await vi.waitFor(() => expect(isInView()).toBe(true));
      await userEvent.keyboard('o');
      await expectInView('Option 1');
    });

    it('is not taken over by a pointer that does not move while the list scrolls', async () => {
      await open();
      await userEvent.hover(list());
      await vi.waitFor(() => expect(highlightedNumber()).toBeGreaterThan(0));
      const label = `Option ${highlightedNumber() + 30}`;
      await userEvent.keyboard('{ArrowDown>30/}');
      await expectInView(label);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await expectInView(label);
    });

    it('stays in view when its label changes while the list is open', async () => {
      await open();
      await userEvent.keyboard('{End}{ArrowDown>30/}');
      await vi.waitFor(() => expect(isInView()).toBe(true));
      const value = `o${highlightedNumber()}`;
      const longer = OPTIONS.map((option) =>
        option.value === value
          ? { value, label: `${option.label} ${'word '.repeat(60)}`.trim() }
          : option,
      );
      if (tag === 'gh-command') {
        host.items = longer;
      } else {
        host.options = longer;
      }
      await vi.waitFor(() => expect(highlighted()?.textContent).toContain('word'));
      await vi.waitFor(() => expect(isInView()).toBe(true));
    });

    it('stays in view when a narrower window wraps the options anew', async () => {
      const long = OPTIONS.map(({ value, label }) => ({
        value,
        label: `${label} ${'word '.repeat(8)}`,
      }));
      if (tag === 'gh-command') {
        host.items = long;
      } else {
        host.options = long;
      }
      await page.viewport(800, 600);
      await open();
      await userEvent.keyboard('{ArrowDown>30/}');
      await vi.waitFor(() => expect(isInView()).toBe(true));
      const label = highlighted()?.textContent?.trim();
      const { clientWidth } = list();
      await page.viewport(200, 600);
      await vi.waitFor(() => expect(list().clientWidth).toBeLessThan(clientWidth));
      await expectInView(label ?? '');
    });

    it('leaves the list out of the Tab order', async () => {
      await open();
      await userEvent.tab();
      expect(root().activeElement).not.toBe(list());
    });

    it('keeps focus on the control when the list is pressed', async () => {
      await open();
      const pressed = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        composed: true,
      });
      list().dispatchEvent(pressed);
      expect(pressed.defaultPrevented).toBe(true);
    });

    it('follows the pointer without scrolling the list', async () => {
      await open();
      list().scrollTop = 310;
      const box = list().getBoundingClientRect();
      const partlyHidden = [...list().querySelectorAll<HTMLElement>('[role="option"]')].find(
        (option) => option.getBoundingClientRect().bottom > box.bottom - 20,
      ) as HTMLElement;
      const before = list().scrollTop;
      const { left, top } = partlyHidden.getBoundingClientRect();
      const hit = new MouseEvent('mousemove', {
        bubbles: true,
        composed: true,
        clientX: left + 5,
        clientY: top + 2,
      });
      partlyHidden.dispatchEvent(hit);
      await vi.waitFor(() => expect(highlighted()).toBe(partlyHidden));
      expect(list().scrollTop).toBe(before);
    });
  },
);

describe.each(['gh-select', 'gh-combobox'])('opening a long %s list (GHD-131)', (tag) => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(['the arrow key', 'a click'])('scrolls to the selected option with %s', async (how) => {
    await page.viewport(414, 600);
    document.body.innerHTML = `<${tag} aria-label="Options"></${tag}>`;
    const host = document.querySelector(tag) as Host;
    host.options = OPTIONS;
    host.value = 'o50';
    await host.updateComplete;
    const control = host.shadowRoot?.querySelector('[role="combobox"]') as HTMLElement;
    if (how === 'a click') {
      await userEvent.click(control);
    } else {
      control.focus();
      await userEvent.keyboard('{Escape}{ArrowDown}');
    }
    const list = host.shadowRoot?.querySelector('[role="listbox"]') as HTMLElement;
    const selected = host.shadowRoot?.querySelector('[aria-selected="true"]') as HTMLElement;
    await vi.waitFor(() => {
      const option = selected.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      expect(option.height).toBeGreaterThan(0);
      expect(option.top).toBeGreaterThanOrEqual(box.top);
      expect(option.bottom).toBeLessThanOrEqual(Math.min(box.bottom, 600));
    });
  });
});

describe.each(['gh-select', 'gh-combobox'])('an open long %s list (GHD-131)', (tag) => {
  let host: Host;
  const query = (selector: string): HTMLElement =>
    host.shadowRoot?.querySelector(selector) as HTMLElement;

  const expectInView = (selector: string) =>
    vi.waitFor(() => {
      const option = query(selector).getBoundingClientRect();
      const box = query('[role="listbox"]').getBoundingClientRect();
      expect(option.height).toBeGreaterThan(0);
      expect(option.top).toBeGreaterThanOrEqual(box.top - 0.5);
      expect(option.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
    });

  async function render(style = ''): Promise<void> {
    await page.viewport(414, 600);
    document.body.innerHTML = `<div style="${style}"><${tag} aria-label="Options"></${tag}></div>`;
    host = document.querySelector(tag) as Host;
    host.options = OPTIONS;
    await host.updateComplete;
    query('[role="combobox"]').focus();
  }

  afterEach(async () => {
    document.body.replaceChildren();
    await page.viewport(414, 600);
  });

  it('keeps the highlighted option in view when the window gets shorter', async () => {
    await render();
    await userEvent.keyboard('{ArrowDown>15/}');
    await expectInView('[data-highlighted]');
    await page.viewport(414, 300);
    await vi.waitFor(() =>
      expect(query('[role="listbox"]').getBoundingClientRect().height).toBeLessThan(300),
    );
    await expectInView('[data-highlighted]');
  });

  it.each([0, 40])(
    'shows the selected option when it loads after the list opened with %i others',
    async (count) => {
      await render();
      host.options = OPTIONS.slice(0, count);
      host.value = 'o50';
      host.style.setProperty('display', 'block');
      await host.updateComplete;
      await userEvent.keyboard('{Escape}');
      (document.activeElement as HTMLElement).blur();
      await userEvent.click(query('[role="combobox"]'));
      await vi.waitFor(() =>
        expect(query('[role="combobox"]').getAttribute('aria-expanded')).toBe('true'),
      );
      await new Promise((resolve) => setTimeout(resolve, 100));
      host.options = OPTIONS;
      await expectInView('[aria-selected="true"]');
    },
  );

  it.each(['zoom: 0.8', 'transform: scale(0.8); transform-origin: 0 0'])(
    'keeps the highlighted option in view with %s around it',
    async (style) => {
      await render(style);
      await userEvent.keyboard('{ArrowDown>50/}');
      await expectInView('[data-highlighted]');
    },
  );
});

describe.each(['gh-select', 'gh-combobox', 'gh-command'])(
  'a long %s list whose options change while it is open (GHD-131)',
  (tag) => {
    afterEach(() => {
      document.body.replaceChildren();
    });

    it('follows the highlighted option, but leaves a list the user scrolled alone', async () => {
      await page.viewport(414, 600);
      document.body.innerHTML = `<${tag} aria-label="Options"></${tag}>`;
      const host = document.querySelector(tag) as Host;
      const key = tag === 'gh-command' ? 'items' : 'options';
      host[key] = OPTIONS;
      await host.updateComplete;
      const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
      const list = query('[role="listbox"]');
      if (tag === 'gh-command') {
        host.open = true;
        await vi.waitFor(() => expect(list.clientHeight).toBeGreaterThan(0));
      }
      query('[role="combobox"]').focus();
      await userEvent.keyboard('{ArrowDown>50/}');
      await vi.waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));

      const expectLeftAlone = async (): Promise<void> => {
        list.scrollTop = 300;
        host[key] = [...host[key]];
        await host.updateComplete;
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(list.scrollTop).toBe(300);
      };
      await expectLeftAlone();

      const active = query('[data-highlighted], .highlighted').textContent?.trim();
      const moved = OPTIONS.filter(({ label }) => label === active);
      host[key] = [...moved, ...OPTIONS.filter(({ label }) => label !== active)];
      await vi.waitFor(() => expect(list.scrollTop).toBe(0));

      await expectLeftAlone();
    });

    it('follows the highlighted option among others with the same label', async () => {
      await page.viewport(414, 600);
      document.body.innerHTML = `<${tag} aria-label="Options"></${tag}>`;
      const host = document.querySelector(tag) as Host;
      const key = tag === 'gh-command' ? 'items' : 'options';
      host[key] = OPTIONS.map(({ value }) => ({ value, label: 'Same' }));
      await host.updateComplete;
      const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
      const list = query('[role="listbox"]');
      if (tag === 'gh-command') {
        host.open = true;
        await vi.waitFor(() => expect(list.clientHeight).toBeGreaterThan(0));
      }
      query('[role="combobox"]').focus();
      await userEvent.keyboard('{ArrowDown>50/}');
      await vi.waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));
      host[key] = [...host[key]].reverse();
      await host.updateComplete;
      await vi.waitFor(() => {
        const option = query('[data-highlighted], .highlighted').getBoundingClientRect();
        const box = list.getBoundingClientRect();
        expect(option.top).toBeGreaterThanOrEqual(box.top);
        expect(option.bottom).toBeLessThanOrEqual(box.bottom);
      });
    });
  },
);

describe('opening gh-select again after leaving it without choosing (GHD-131)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('starts from the selected option, not from the last highlight', async () => {
    await page.viewport(414, 600);
    document.body.innerHTML = '<gh-select aria-label="Options"></gh-select>';
    const host = document.querySelector('gh-select') as unknown as Host;
    host.options = OPTIONS;
    host.value = 'o2';
    await host.updateComplete;
    const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
    const trigger = query('[role="combobox"]');
    await userEvent.click(trigger);
    await userEvent.keyboard('{End}{Escape}');
    await userEvent.click(trigger);
    await vi.waitFor(() => {
      const box = query('[role="listbox"]').getBoundingClientRect();
      const selected = query('[aria-selected="true"]').getBoundingClientRect();
      expect(selected.height).toBeGreaterThan(0);
      expect(selected.top).toBeGreaterThanOrEqual(box.top);
      expect(selected.bottom).toBeLessThanOrEqual(box.bottom);
    });
    expect(trigger.hasAttribute('aria-activedescendant')).toBe(false);
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() =>
      expect(query('[data-highlighted]')?.textContent?.trim()).toBe('Option 2'),
    );
  });

  it.each(['{Enter}', ' '])('closes with key "%s" and keeps the selected option', async (key) => {
    document.body.innerHTML = '<gh-select aria-label="Options"></gh-select>';
    const host = document.querySelector('gh-select') as unknown as Host;
    host.options = OPTIONS;
    await host.updateComplete;
    const trigger = host.shadowRoot?.querySelector('[role="combobox"]') as HTMLElement;
    await userEvent.click(trigger);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(host.value).toBe('o2');
    await userEvent.click(trigger);
    expect(host.open).toBe(true);
    await userEvent.keyboard(key);
    expect(host.open).toBe(false);
    expect(host.value).toBe('o2');
  });

  it('starts from the top when nothing is selected', async () => {
    await page.viewport(414, 600);
    document.body.innerHTML = '<gh-select aria-label="Options"></gh-select>';
    const host = document.querySelector('gh-select') as unknown as Host;
    host.options = OPTIONS;
    await host.updateComplete;
    const query = (selector: string) => host.shadowRoot?.querySelector(selector) as HTMLElement;
    const trigger = query('[role="combobox"]');
    await userEvent.click(trigger);
    await userEvent.keyboard('{End}');
    await vi.waitFor(() => expect(query('[role="listbox"]').scrollTop).toBeGreaterThan(0));
    await userEvent.keyboard('{Escape}');
    await userEvent.click(trigger);
    await vi.waitFor(() => {
      expect(query('[role="listbox"]').clientHeight).toBeGreaterThan(0);
      expect(query('[role="listbox"]').scrollTop).toBe(0);
    });
  });
});
