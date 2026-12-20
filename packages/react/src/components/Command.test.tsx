import { tokens } from '@ghds/tokens';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useLayoutEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cssVars } from '../lib/cssVars.js';
import { scrollToOption } from '../lib/scrollToOption.js';
import { duplicateKeyWarnings } from '../test/keyWarnings.js';
import { expectPlaceholderRuleInstalled, placeholderColorOf } from '../test/placeholder.js';
import { Command, CommandDialog, type CommandGroup } from './Command.js';

// jsdom has no layout, so this file only checks when the list is asked to scroll.
vi.mock('../lib/scrollToOption.js', () => ({ scrollToOption: vi.fn() }));

const GROUPS: CommandGroup[] = [
  {
    heading: 'Suggestions',
    items: [
      { value: 'calendar', label: 'Calendar' },
      { value: 'search', label: 'Search emoji', keywords: ['icon'] },
    ],
  },
  {
    heading: 'Settings',
    items: [
      { value: 'profile', label: 'Profile' },
      { value: 'billing', label: 'Billing' },
    ],
  },
];

/** Adds the command that the input points to, after each render of this parent, to `log`. */
function CommitLog({
  groups,
  log,
}: {
  groups: CommandGroup[];
  log: (string | null | undefined)[];
}) {
  useLayoutEffect(() => {
    const id = screen.getByRole('combobox').getAttribute('aria-activedescendant');
    log.push(document.getElementById(id ?? '')?.textContent);
  });
  return <Command groups={groups} autoFocus={false} />;
}

describe('Command', () => {
  it('renders a combobox and grouped options', () => {
    render(<Command groups={GROUPS} autoFocus={false} aria-label="Command palette" />);
    expect(screen.getByRole('combobox', { name: 'Command palette' })).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(screen.getAllByRole('group')).toHaveLength(2);
  });

  it('filters options by the query (including keywords)', async () => {
    render(<Command groups={GROUPS} autoFocus={false} aria-label="Command palette" />);
    await userEvent.type(screen.getByRole('combobox'), 'icon');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Search emoji');
  });

  it.each([
    ['ignores spaces around the query', 'billing ', 'Billing'],
    ['matches a query that runs from the label into a keyword', 'emoji icon', 'Search emoji'],
  ])('%s', async (_title, query, label) => {
    render(<Command groups={GROUPS} autoFocus={false} aria-label="Command palette" />);
    await userEvent.type(screen.getByRole('combobox'), query);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([label]);
  });

  it('does not match a group heading', async () => {
    render(<Command groups={GROUPS} autoFocus={false} aria-label="Command palette" />);
    await userEvent.type(screen.getByRole('combobox'), 'settings');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('runs the highlighted command with Enter', async () => {
    const onSelect = vi.fn();
    render(
      <Command
        groups={GROUPS}
        onSelect={onSelect}
        autoFocus={false}
        aria-label="Command palette"
      />,
    );
    const input = screen.getByRole('combobox');
    input.focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledWith('search');
  });

  it('moves the highlight with the arrow keys, skipping disabled commands and wrapping', async () => {
    const groups: CommandGroup[] = [
      {
        heading: 'Suggestions',
        items: [
          { value: 'calendar', label: 'Calendar' },
          { value: 'search', label: 'Search emoji', disabled: true },
          { value: 'profile', label: 'Profile' },
        ],
      },
    ];
    render(<Command groups={groups} autoFocus={false} aria-label="Command palette" />);
    const input = screen.getByRole('combobox');
    const highlighted = () =>
      document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent;
    input.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('Profile');
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('Calendar');
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('Profile');
  });

  it('paints a disabled command with the disabled text colour', () => {
    const groups: CommandGroup[] = [
      {
        heading: 'Suggestions',
        items: [
          { value: 'calendar', label: 'Calendar' },
          { value: 'search', label: 'Search emoji', disabled: true },
        ],
      },
    ];
    render(<Command groups={groups} autoFocus={false} aria-label="Command palette" />);
    const disabled = screen.getByRole('option', { name: 'Search emoji' });
    expect(disabled.style.color).toBe(cssVars.sys.color.text.disabled);
    expect(disabled.style.opacity).toBe('');
    expect(screen.getByRole('option', { name: 'Calendar' }).style.color).toBe(
      cssVars.comp.command.text.default,
    );
  });

  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'leaves Enter to the IME with %o (GHD-134)',
    async (composing) => {
      const onSelect = vi.fn();
      render(<Command groups={GROUPS} onSelect={onSelect} aria-label="Command palette" />);
      const input = screen.getByRole('combobox');
      expect(fireEvent.keyDown(input, { key: 'Enter', ...composing })).toBe(true);
      expect(onSelect).not.toHaveBeenCalled();
      await userEvent.keyboard('{Enter}');
      expect(onSelect).toHaveBeenCalledExactlyOnceWith('calendar');
    },
  );

  it('keeps room for one command when a low window leaves none (GHD-136)', () => {
    render(<CommandDialog open onClose={() => {}} groups={GROUPS} aria-label="Command palette" />);
    const { fontSize, lineHeight } = tokens.sys.typography.body;
    const row = `calc(${fontSize} * ${lineHeight} + 2 * ${tokens.sys.spacing.sm})`;
    expect(screen.getByRole('listbox').style.minHeight).toBe(row);
  });

  it('keeps the CommandDialog open when Escape cancels a composition (GHD-134)', async () => {
    const onClose = vi.fn();
    render(<CommandDialog open onClose={onClose} groups={GROUPS} aria-label="Command palette" />);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape', isComposing: true });
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('runs the row the pointer moved over in a filtered list', async () => {
    const onSelect = vi.fn();
    render(<Command groups={GROUPS} onSelect={onSelect} autoFocus={false} />);
    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'l');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Calendar',
      'Profile',
      'Billing',
    ]);
    const billing = screen.getByRole('option', { name: 'Billing' });
    fireEvent.mouseMove(billing);
    expect(input).toHaveAttribute('aria-activedescendant', billing.id);
    expect(billing).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('billing');
  });

  it('keeps groups that share a heading apart, with no duplicate keys', async () => {
    const files = (value: string) => ({ heading: 'Files', items: [{ value, label: value }] });
    const warnings = await duplicateKeyWarnings(() => {
      const view = render(<Command groups={[files('a'), files('b')]} autoFocus={false} />);
      view.rerender(<Command groups={[files('b'), files('c')]} autoFocus={false} />);
    });
    const groups = screen.getAllByRole('group', { name: 'Files' });
    expect(groups.map((group) => within(group).getByRole('option').textContent)).toEqual([
      'b',
      'c',
    ]);
    expect(warnings).toEqual([]);
  });

  it('shows the empty message when nothing matches', async () => {
    render(
      <Command
        groups={GROUPS}
        autoFocus={false}
        emptyMessage="Nothing"
        aria-label="Command palette"
      />,
    );
    await userEvent.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });

  it('CommandDialog renders inside a modal dialog when open', () => {
    render(<CommandDialog open onClose={() => {}} groups={GROUPS} aria-label="Command palette" />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Command palette' })).toBeInTheDocument();
  });

  it('names the CommandDialog dialog after aria-label, or "Command palette" (GHD-138)', () => {
    const { rerender } = render(
      <CommandDialog open onClose={() => {}} groups={GROUPS} aria-label="Quick actions" />,
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Quick actions');
    rerender(<CommandDialog open onClose={() => {}} groups={GROUPS} />);
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Command palette');
  });

  it.each(['', '  '])('keeps the default dialog name when aria-label is %j (GHD-138)', (label) => {
    render(<CommandDialog open onClose={() => {}} groups={GROUPS} aria-label={label} />);
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Command palette');
  });

  describe('placeholder colour (GHD-108)', () => {
    it('paints the search placeholder with the command input placeholder token', () => {
      render(<Command groups={GROUPS} />);
      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('data-ghds-placeholder', '');
      expect(placeholderColorOf(input)).toBe(cssVars.comp.command.input.placeholder);
      expectPlaceholderRuleInstalled();
    });
  });

  describe('a list that scrolls (GHD-131)', () => {
    it('is not a Tab stop, and pressing it keeps focus on the input', () => {
      render(<Command groups={GROUPS} autoFocus={false} />);
      const list = screen.getByRole('listbox');
      expect(list).toHaveAttribute('tabindex', '-1');
      expect(fireEvent.mouseDown(list)).toBe(false);
    });

    it('keeps the highlight when the parent passes equal groups again, and resets it for new ones', async () => {
      const view = render(<Command groups={GROUPS} autoFocus={false} />);
      const input = screen.getByRole('combobox');
      const highlighted = (name: string) =>
        expect(input).toHaveAttribute(
          'aria-activedescendant',
          screen.getByRole('option', { name }).id,
        );
      await userEvent.type(input, '{ArrowDown}{ArrowDown}');
      highlighted('Profile');

      view.rerender(<Command groups={structuredClone(GROUPS)} autoFocus={false} />);
      highlighted('Profile');

      view.rerender(<Command groups={GROUPS.slice(1)} autoFocus={false} />);
      highlighted('Profile');
      await userEvent.type(input, '{ArrowDown}');
      view.rerender(<Command groups={GROUPS} autoFocus={false} />);
      highlighted('Calendar');
    });

    it('never points to another row while the commands change', async () => {
      const pointedTo: (string | null | undefined)[] = [];
      const view = render(<CommitLog groups={GROUPS} log={pointedTo} />);
      await userEvent.type(screen.getByRole('combobox'), '{ArrowDown}');
      view.rerender(<CommitLog groups={[...GROUPS].reverse()} log={pointedTo} />);
      expect(pointedTo).toEqual(['Calendar', 'Profile']);
    });

    it('starts at the first enabled command', () => {
      const [first, ...others] = GROUPS[0]?.items ?? [];
      const items = [{ ...first, disabled: true }, ...others] as CommandGroup['items'];
      render(<Command groups={[{ heading: 'Suggestions', items }]} autoFocus={false} />);
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name: 'Search emoji' }).id,
      );
    });

    it('points to the highlighted row when a command is in two groups', async () => {
      const recent = { heading: 'Recent', items: [{ value: 'billing', label: 'Billing' }] };
      render(<Command groups={[recent, ...GROUPS]} autoFocus={false} />);
      const input = screen.getByRole('combobox');
      const [first, second] = screen.getAllByRole('option', { name: 'Billing' });
      expect(first?.id).not.toBe(second?.id);
      expect(input).toHaveAttribute('aria-activedescendant', first?.id);
      await userEvent.type(input, '{ArrowUp}');
      expect(input).toHaveAttribute('aria-activedescendant', second?.id);
      expect(scrollToOption).toHaveBeenLastCalledWith(expect.any(HTMLElement), second?.id);
    });

    it('checks the scroll position when the same commands are grouped differently', () => {
      const view = render(<Command groups={GROUPS} autoFocus={false} />);
      vi.mocked(scrollToOption).mockClear();
      const all = { heading: 'All', items: GROUPS.flatMap(({ items }) => items) };
      view.rerender(<Command groups={[all]} autoFocus={false} />);
      expect(scrollToOption).toHaveBeenCalled();
    });

    it('checks the scroll position when the size of the list changes', async () => {
      const resize = new Map<Element, () => void>();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(private readonly callback: () => void) {}
          observe(element: Element) {
            resize.set(element, this.callback);
          }
          unobserve() {}
          disconnect() {}
        },
      );
      render(<Command groups={GROUPS} autoFocus={false} />);
      await userEvent.type(screen.getByRole('combobox'), '{ArrowDown}');
      vi.mocked(scrollToOption).mockClear();
      const list = screen.getByRole('listbox');
      resize.get(list)?.();
      expect(scrollToOption).toHaveBeenCalledWith(
        list,
        screen.getByRole('combobox').getAttribute('aria-activedescendant'),
      );
      vi.unstubAllGlobals();
    });

    it('moves the highlight only when the pointer moves, not when a row comes under it', () => {
      render(<Command groups={GROUPS} autoFocus={false} />);
      const input = screen.getByRole('combobox');
      const billing = screen.getByRole('option', { name: 'Billing' });
      fireEvent.mouseEnter(billing);
      expect(input).not.toHaveAttribute('aria-activedescendant', billing.id);
      fireEvent.mouseMove(billing);
      expect(input).toHaveAttribute('aria-activedescendant', billing.id);
    });
  });
});
