import { tokens } from '@ghds/tokens';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toPx } from '../lib/units.js';
import { expectPanelAt, stubBox, stubViewport, TRIGGER_BOX } from '../test/floating.js';
import { NavMenu, type NavMenuItem } from './NavMenu.js';

const ITEMS: NavMenuItem[] = [
  { href: '/design-style/', label: 'Design Style' },
  { href: '/foundations/', label: 'Foundations' },
  { href: '/principles/', label: 'Design Principles' },
  { href: '/ux-writing/', label: 'UX Writing' },
];

const MENU_ROLES = '[role="menu"], [role="menuitem"], [role="menubar"], [aria-haspopup="menu"]';

function renderNavMenu() {
  const utils = render(
    <>
      <NavMenu label="Design" items={ITEMS} />
      <a href="#after">After</a>
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Design' });
  return { ...utils, trigger };
}

describe('NavMenu', () => {
  it('renders a collapsed disclosure trigger controlling the panel', () => {
    const { trigger } = renderNavMenu();
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    const panelId = trigger.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId ?? '')).not.toBeNull();
    expect(trigger).not.toHaveAttribute('aria-haspopup');
    // Closed: the links are hidden from the accessibility tree.
    expect(screen.queryByRole('link', { name: 'Foundations' })).toBeNull();
  });

  it('opens on click and closes on a second click', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list')).toBeVisible();
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders every item as a real <a href> inside a plain list', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    const list = screen.getByRole('list');
    const listItems = screen.getAllByRole('listitem');
    expect(listItems).toHaveLength(4);
    ITEMS.forEach((item, i) => {
      const link = screen.getByRole('link', { name: item.label });
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', item.href);
      expect(link).not.toHaveAttribute('tabindex');
      expect(listItems[i]).toContainElement(link);
    });
    expect(list.tagName).toBe('UL');
  });

  it('never renders role="menu" or role="menuitem"', async () => {
    const { container, trigger } = renderNavMenu();
    expect(container.querySelectorAll(MENU_ROLES)).toHaveLength(0);
    await userEvent.click(trigger);
    expect(container.querySelectorAll(MENU_ROLES)).toHaveLength(0);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
  });

  it('closes on Escape from a link and returns focus to the trigger', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    act(() => screen.getByRole('link', { name: 'Foundations' }).focus());
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape from the trigger', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('stops Escape at the open panel so an enclosing container stays open', async () => {
    const onParentKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: test-only Escape listener
      <div onKeyDown={onParentKeyDown}>
        <NavMenu label="Design" items={ITEMS} />
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'Design' });
    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    act(() => screen.getByRole('link', { name: 'Foundations' }).focus());
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(onParentKeyDown).not.toHaveBeenCalled();
  });

  it('closes on an outside click', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    await userEvent.click(document.body);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays open on a pointerdown inside the panel', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    fireEvent.pointerDown(screen.getByRole('list'));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('ArrowDown on the trigger opens and focuses the first link', async () => {
    const { trigger } = renderNavMenu();
    act(() => trigger.focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Design Style' })).toHaveFocus();
  });

  it('ArrowUp on the trigger opens and focuses the last link', async () => {
    const { trigger } = renderNavMenu();
    act(() => trigger.focus());
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('link', { name: 'UX Writing' })).toHaveFocus();
  });

  it('Arrow / Home / End move focus between links (wrapping)', async () => {
    const { trigger } = renderNavMenu();
    act(() => trigger.focus());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'Foundations' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('link', { name: 'UX Writing' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'Design Style' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('link', { name: 'UX Writing' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('link', { name: 'Design Style' })).toHaveFocus();
  });

  it('keeps entries that share an href (or href and label) distinct, with no duplicate keys', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <NavMenu
          label="Design"
          items={[
            { href: '#', label: 'First' },
            { href: '#', label: 'Second' },
            { href: '#', label: 'Third' },
            { href: '#', label: 'Third' },
          ]}
        />,
      );
      const trigger = screen.getByRole('button', { name: 'Design' });
      act(() => trigger.focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('link', { name: 'First' })).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('link', { name: 'Second' })).toHaveFocus();
      await userEvent.keyboard('{End}');
      const thirds = screen.getAllByRole('link', { name: 'Third' });
      expect(thirds).toHaveLength(2);
      expect(thirds[1]).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(thirds[0]).toHaveFocus();
      const keyWarnings = errorSpy.mock.calls.filter((args) =>
        args.some((arg) => typeof arg === 'string' && arg.includes('same key')),
      );
      expect(keyWarnings).toHaveLength(0);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('Tab moves through the links natively and closes once focus leaves', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Design Style' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Foundations' })).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'UX Writing' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'After' })).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('clicking a link navigates natively and closes the panel', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    const link = screen.getByRole('link', { name: 'Design Principles' });
    let prevented: boolean | undefined;
    const listener = (event: MouseEvent) => {
      prevented = event.defaultPrevented;
      event.preventDefault(); // keep jsdom from navigating
    };
    window.addEventListener('click', listener);
    await userEvent.click(link);
    window.removeEventListener('click', listener);
    expect(prevented).toBe(false);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('highlights a link on hover with the comp.menu highlight colour', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    const link = screen.getByRole('link', { name: 'Foundations' });
    const before = link.style.background;
    await userEvent.hover(link);
    expect(link.style.background).not.toBe(before);
    expect(link.style.background).toContain('--comp-menu-item-bg-highlighted');
    await userEvent.unhover(link);
    expect(link.style.background).toBe(before);
  });

  it('marks the exact current link with aria-current="page" and underlines the trigger', async () => {
    render(<NavMenu label="Design" items={ITEMS} current="/foundations" />);
    const trigger = screen.getByRole('button', { name: 'Design' });
    await userEvent.click(trigger);
    expect(screen.getByRole('link', { name: 'Foundations' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Design Style' })).not.toHaveAttribute('aria-current');
    expect(screen.getByText('Design')).toHaveStyle({ textDecoration: 'underline' });
  });

  it('marks only the trigger when the current path is below a link', async () => {
    render(<NavMenu label="Design" items={ITEMS} current="/foundations/motion/?tab=1#top" />);
    await userEvent.click(screen.getByRole('button', { name: 'Design' }));
    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('aria-current');
    }
    expect(screen.getByText('Design')).toHaveStyle({ textDecoration: 'underline' });
  });

  it('marks nothing when current matches no link', async () => {
    render(<NavMenu label="Design" items={ITEMS} current="/foundations-extra/" />);
    await userEvent.click(screen.getByRole('button', { name: 'Design' }));
    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('aria-current');
    }
    expect(screen.getByText('Design')).not.toHaveStyle({ textDecoration: 'underline' });
  });

  it('never marks hash- or query-only hrefs as current on the home page', async () => {
    const items: NavMenuItem[] = [
      { href: '#', label: 'Placeholder' },
      { href: '#section', label: 'Section' },
      { href: '?tab=x', label: 'Tab' },
    ];
    render(<NavMenu label="Design" items={items} current="/" />);
    await userEvent.click(screen.getByRole('button', { name: 'Design' }));
    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('aria-current');
    }
    expect(screen.getByText('Design')).not.toHaveStyle({ textDecoration: 'underline' });
  });

  it('sizes the panel from the comp.menu.panel.minWidth token', () => {
    const { trigger } = renderNavMenu();
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel?.style.minWidth).toBe(tokens.comp.menu.panel.minWidth);
  });

  it('pads the trigger, panel and list with the comp.menu tokens', async () => {
    const { trigger } = renderNavMenu();
    await userEvent.click(trigger);
    const { trigger: triggerTokens, panel } = tokens.comp.menu;
    expect(trigger.style.padding).toBe(
      `${triggerTokens.padding.vertical} ${triggerTokens.padding.horizontal}`,
    );
    const panelEl = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panelEl?.style.padding).toBe(panel.padding);
    expect(panelEl?.style.borderRadius).toBe(panel.radius);
    expect(panelEl?.style.zIndex).toBe(String(panel.zIndex));
    expect(screen.getByRole('list').style.gap).toBe(panel.gap);
  });

  it('forwards its ref to the trigger button', () => {
    let node: HTMLButtonElement | null = null;
    render(
      <NavMenu
        ref={(el) => {
          node = el;
        }}
        label="Design"
        items={ITEMS}
      />,
    );
    expect(node).toBe(screen.getByRole('button', { name: 'Design' }));
  });

  describe('placement', () => {
    beforeEach(stubViewport);
    afterEach(() => vi.restoreAllMocks());

    it('opens the panel below the trigger, comp.menu.panel.offset away', async () => {
      const { trigger } = renderNavMenu();
      stubBox(trigger, TRIGGER_BOX);
      await userEvent.click(trigger);
      const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
      if (!panel) throw new Error('the trigger controls no panel');
      const { x, y, height } = TRIGGER_BOX;
      await expectPanelAt(panel, x, y + height + toPx(tokens.comp.menu.panel.offset));
    });
  });
});
