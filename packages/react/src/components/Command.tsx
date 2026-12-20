import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useActiveOptionInView } from '../hooks/useActiveOptionInView.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { cssVars } from '../lib/cssVars.js';
import { highlightedRowStyle } from '../lib/forcedColors.js';
import { isComposing } from '../lib/isComposing.js';
import { MODAL_MAX_HEIGHT } from '../lib/modalSize.js';
import {
  PLACEHOLDER_ATTRIBUTES,
  PlaceholderStyle,
  placeholderColor,
  placeholderRuleRef,
} from '../lib/placeholder.js';
import { scrollToOption } from '../lib/scrollToOption.js';
import { toPx } from '../lib/units.js';
import { Icon } from './Icon.js';
import { Modal } from './Modal.js';

/** A single runnable command. */
export interface CommandItem {
  value: string;
  label: string;
  /** Extra terms matched by the filter (not shown). */
  keywords?: string[];
  disabled?: boolean;
}

/** A titled group of {@link CommandItem}s. */
export interface CommandGroup {
  heading: string;
  items: CommandItem[];
}

export interface CommandProps {
  /** The grouped commands. */
  groups: CommandGroup[];
  /** Called with the value of the chosen command. */
  onSelect?: (value: string) => void;
  /** Search input placeholder. */
  placeholder?: string;
  /** Shown when the query matches nothing. */
  emptyMessage?: string;
  /** Accessible label for the palette. */
  'aria-label'?: string;
  /** Focus the search input on mount. Defaults to `true`. */
  autoFocus?: boolean;
}

const command = tokens.comp.command;
const c = cssVars.comp.command;
const STROKE_WIDTH = toPx(tokens.sys.border.width.default);
const { fontSize, lineHeight } = tokens.sys.typography.body;
const OPTION_HEIGHT = `calc(${fontSize} * ${lineHeight} + 2 * ${tokens.sys.spacing.sm})`;

function matches(item: CommandItem, query: string): boolean {
  if (query === '') {
    return true;
  }
  const q = query.toLowerCase();
  return (
    item.label.toLowerCase().includes(q) ||
    (item.keywords ?? []).some((k) => k.toLowerCase().includes(q))
  );
}

/**
 * A hand-drawn command palette: a search input filtering a grouped
 * `role="listbox"`. DOM focus stays on the input (`role="combobox"`) while
 * `aria-activedescendant` drives a roving highlight over the visible commands.
 * ArrowUp/Down move the highlight, Enter runs the highlighted command. Colours
 * come from `@ghds/tokens` (`comp.command.*`). For a modal palette, use
 * {@link CommandDialog}.
 */
export function Command({
  groups,
  onSelect,
  placeholder = 'Type a command or search…',
  emptyMessage = 'No results found.',
  'aria-label': ariaLabel,
  autoFocus = true,
}: CommandProps) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // The flat list of visible (matching) commands, with their group headings.
  const visible = useMemo(() => {
    const out: { item: CommandItem; heading: string; optionId: string }[] = [];
    for (const [groupIndex, group] of groups.entries()) {
      for (const item of group.items) {
        if (matches(item, query)) {
          // The group is part of the id: a command can be in two, such as "Recent" and "All".
          const optionId = `${baseId}-option-${groupIndex}-${item.value}`;
          out.push({ item, heading: group.heading, optionId });
        }
      }
    }
    return out;
  }, [groups, query, baseId]);

  const enabledIndexes = useMemo(
    () =>
      visible
        .map((v, i) => ({ v, i }))
        .filter((x) => !x.v.item.disabled)
        .map((x) => x.i),
    [visible],
  );

  const showOption = (index: number) => {
    const optionId = visible[index]?.optionId;
    if (optionId !== undefined) {
      scrollToOption(listRef.current, optionId);
    }
  };

  // Typing or new commands start again from the first enabled row. Compared by content: a
  // parent often passes equal groups again, which must not move the highlight or the list.
  // Set during the render, so that the input never points to another row (GHD-131).
  const first = enabledIndexes[0] ?? 0;
  const rows = JSON.stringify([
    query,
    visible.map(({ item, heading, optionId }) => [optionId, heading, item.label, !!item.disabled]),
  ]);
  const [shownRows, setShownRows] = useState('');
  if (rows !== shownRows) {
    setShownRows(rows);
    setHighlight(first);
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a change of the rows scrolls here, see above
  useEffect(() => {
    showOption(first);
  }, [rows]);

  const activeOptionId = visible[highlight]?.optionId;
  useActiveOptionInView(listRef, true, activeOptionId);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const move = (direction: 1 | -1) => {
    if (enabledIndexes.length === 0) {
      return;
    }
    const pos = enabledIndexes.indexOf(highlight);
    const startPos = pos === -1 ? 0 : pos;
    const nextPos = (startPos + direction + enabledIndexes.length) % enabledIndexes.length;
    const next = enabledIndexes[nextPos];
    if (next !== undefined) {
      setHighlight(next);
      showOption(next);
    }
  };

  const run = (item: CommandItem) => {
    if (item.disabled) {
      return;
    }
    onSelect?.(item.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        move(-1);
        break;
      case 'Enter': {
        if (isComposing(event.nativeEvent)) {
          break;
        }
        event.preventDefault();
        const entry = visible[highlight];
        if (entry) {
          run(entry.item);
        }
        break;
      }
    }
  };

  const rootStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    width: '100%',
    // In a box with less room only the list shrinks, down to one command (GHD-136).
    minHeight: 0,
    background: c.bg,
    color: c.text.default,
    fontFamily: tokens.sys.typography.body.fontFamily,
  };

  const inputRowStyle: CSSProperties = {
    display: 'flex',
    flexShrink: 0,
    alignItems: 'center',
    gap: tokens.sys.spacing.sm,
    padding: `${tokens.sys.spacing.sm} ${tokens.sys.spacing.md}`,
    borderBottom: `${STROKE_WIDTH}px solid ${c.input.stroke}`,
    color: c.text.muted,
  };

  const inputStyle: CSSProperties = {
    flex: 1,
    minWidth: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: c.text.default,
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
    ...placeholderColor(c.input.placeholder),
  };

  // Track a running index so option ids line up with the flat `visible` list.
  let flatIndex = -1;

  const mergedInputRef = useMergedRefs(inputRef, placeholderRuleRef);

  return (
    <div style={rootStyle}>
      <PlaceholderStyle />
      <div style={inputRowStyle}>
        <Icon name="search" size="sm" />
        <input
          ref={mergedInputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel ?? 'Command'}
          aria-expanded="true"
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          style={inputStyle}
          {...PLACEHOLDER_ATTRIBUTES}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div
        ref={listRef}
        id={listboxId}
        role="listbox"
        // Browsers make a scrollable box a Tab stop; the arrow keys already scroll it.
        tabIndex={-1}
        // Keep focus on the input, which `tabIndex` would otherwise let a press take.
        onMouseDown={(e) => e.preventDefault()}
        aria-label={ariaLabel ?? 'Commands'}
        style={{
          minHeight: OPTION_HEIGHT,
          maxHeight: '20rem',
          overflowY: 'auto',
          padding: command.padding,
        }}
      >
        {visible.length === 0 ? (
          <div style={{ padding: tokens.sys.spacing.md, color: c.text.muted, textAlign: 'center' }}>
            {emptyMessage}
          </div>
        ) : (
          groups.map((group) => {
            const groupVisible = group.items.filter((item) => matches(item, query));
            if (groupVisible.length === 0) {
              return null;
            }
            return (
              // biome-ignore lint/a11y/useSemanticElements: this is a listbox option group; a <fieldset> would be invalid inside role="listbox"
              <div key={group.heading} role="group" aria-label={group.heading}>
                <div
                  style={{
                    padding: `${tokens.sys.spacing.xs} ${tokens.sys.spacing.sm}`,
                    color: c.text.muted,
                    fontSize: tokens.sys.typography.caption.fontSize,
                    fontWeight: tokens.sys.typography.label.fontWeight,
                  }}
                >
                  {group.heading}
                </div>
                {groupVisible.map((item) => {
                  flatIndex += 1;
                  const isHighlighted = flatIndex === highlight;
                  const optionStyle: CSSProperties = {
                    display: 'flex',
                    alignItems: 'center',
                    padding: `${tokens.sys.spacing.sm} ${tokens.sys.spacing.sm}`,
                    borderRadius: tokens.sys.radius.sm,
                    cursor: item.disabled ? 'not-allowed' : 'pointer',
                    color: c.text.default,
                    opacity: item.disabled ? 0.5 : 1,
                    background: isHighlighted && !item.disabled ? c.item.selected : 'transparent',
                    ...(isHighlighted && !item.disabled ? highlightedRowStyle : {}),
                  };
                  const rowIndex = flatIndex;
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard handling lives on the combobox input (aria-activedescendant); options are pointer targets
                    // biome-ignore lint/a11y/useFocusableInteractive: options are never focused — DOM focus stays on the input by design
                    <div
                      key={item.value}
                      id={visible[rowIndex]?.optionId}
                      role="option"
                      aria-selected={isHighlighted}
                      aria-disabled={item.disabled || undefined}
                      style={optionStyle}
                      onClick={() => run(item)}
                      // Not `onMouseEnter`: it also fires when the list scrolls under a
                      // pointer that is still (GHD-131).
                      onMouseMove={() => !item.disabled && setHighlight(rowIndex)}
                    >
                      {item.label}
                    </div>
                  );
                })}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export interface CommandDialogProps extends CommandProps {
  /** Accessible label for the dialog and the palette. The dialog defaults to `'Command palette'`. */
  'aria-label'?: string;
  /** Whether the palette is shown. */
  open: boolean;
  /** Called when the dialog requests to close (Escape, scrim click). */
  onClose: () => void;
}

// The room inside the panel of a `Modal`. In a low window the list shrinks to it and
// scrolls, instead of the whole dialog with the search field (GHD-136).
const dialogContentStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  maxHeight: `calc(${MODAL_MAX_HEIGHT} - 2 * ${tokens.comp.modal.panel.padding})`,
};

/**
 * A {@link Command} palette in a modal dialog. Reuses {@link Modal} for the
 * portal, scrim, focus trap, Escape-to-close and scroll lock. Selecting a
 * command does not auto-close — call `onClose` from your `onSelect` if desired.
 */
export function CommandDialog({ open, onClose, ...commandProps }: CommandDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-label={commandProps['aria-label']?.trim() || 'Command palette'}
    >
      <div style={dialogContentStyle}>
        <Command {...commandProps} />
      </div>
    </Modal>
  );
}
