import {
  autoUpdate,
  flip,
  offset,
  shift,
  size as sizeMiddleware,
  useFloating,
} from '@floating-ui/react-dom';
import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useActiveOptionInView } from '../hooks/useActiveOptionInView.js';
import { useClickOutside } from '../hooks/useClickOutside.js';
import { useFieldId } from '../hooks/useFieldId.js';
import { useForcedColors } from '../hooks/useForcedColors.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import {
  highlightedRowStyle,
  highlightedSelectedRowStyle,
  onFillStyle,
} from '../lib/forcedColors.js';
import { isComposing } from '../lib/isComposing.js';
import {
  PLACEHOLDER_ATTRIBUTES,
  PlaceholderStyle,
  placeholderColor,
  placeholderRuleRef,
} from '../lib/placeholder.js';
import { scrollToOption } from '../lib/scrollToOption.js';
import { SKETCH_INSET, SKETCH_STROKE_WIDTH } from '../lib/sketchStroke.js';
import { toPx } from '../lib/units.js';
import { Label } from './Label.js';
import { SketchSurface, sketchHostStyle } from './SketchSurface.js';

/** One selectable option in a {@link Combobox}. */
export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  /** The options to filter and choose from. */
  options: ComboboxOption[];
  /** Controlled selected value. */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  /** Called with the selected option value. */
  onValueChange?: (value: string) => void;
  /** Visible label, associated to the input. */
  label?: string;
  /** Placeholder shown when the input is empty. */
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  /** Text shown when no option matches the query. */
  emptyMessage?: string;
}

const combobox = tokens.comp.combobox;
const c = cssVars.comp.combobox;

function resolveStroke(focused: boolean, disabled: boolean): string {
  if (disabled) {
    return c.stroke.disabled;
  }
  return focused ? c.stroke.focus : c.stroke.default;
}

function filterOptions(options: ComboboxOption[], query: string): ComboboxOption[] {
  const q = query.toLowerCase();
  return options.filter((o) => o.label.toLowerCase().includes(q));
}

/**
 * A hand-drawn searchable combobox (WAI-ARIA editable combobox + listbox). A
 * real `<input role="combobox">` filters a `role="listbox"` of options; DOM
 * focus stays on the input while `aria-activedescendant` drives a roving
 * highlight. ArrowUp/Down move the highlight, Enter selects, Escape closes.
 * Positioned with `@floating-ui/react-dom`; colours and sketch parameters come
 * from `@ghds/tokens` (`comp.combobox.*`).
 */
export function Combobox({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  placeholder,
  disabled = false,
  id,
  emptyMessage = 'No results',
}: ComboboxProps) {
  const comboId = useFieldId(id);
  const listboxId = `${comboId}-listbox`;
  const getOptionId = useCallback(
    (optionValue: string) => `${comboId}-option-${optionValue}`,
    [comboId],
  );

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue ?? '');
  const currentValue = isControlled ? value : internalValue;

  const selectedOption = options.find((o) => o.value === currentValue);
  // What the user typed since the list last closed. Without a search the full option
  // list shows, and the field shows the selected label. That label is never stored, so
  // it follows `value` and `options` (GHD-133).
  const [search, setSearch] = useState<string>();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  // The option the user moved to. Tracked by value, so it survives a change of `options`.
  const [activeValue, setActiveValue] = useState<string>();

  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => (search === undefined ? options : filterOptions(options, search)),
    [options, search],
  );

  const { refs, floatingStyles } = useFloating({
    open,
    placement: 'bottom-start',
    strategy: 'fixed',
    whileElementsMounted: open ? autoUpdate : undefined,
    middleware: [
      offset(toPx(tokens.sys.spacing.xs)),
      flip(),
      shift({ padding: toPx(tokens.sys.spacing.sm) }),
      sizeMiddleware({
        padding: toPx(tokens.sys.spacing.sm),
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            minWidth: `${rects.reference.width}px`,
            maxHeight: `${availableHeight}px`,
          });
        },
      }),
    ],
  });

  const {
    ref: sketchRef,
    drawable,
    size,
  } = useSketch<HTMLDivElement>({
    fillStyle: 'solid',
    roughness: combobox.sketch.roughness,
    bowing: combobox.sketch.bowing,
    inset: SKETCH_INSET,
  });

  // Close without choosing, and drop the search so the selected label shows again.
  const dismiss = useCallback(() => {
    setOpen(false);
    setSearch(undefined);
  }, []);

  const outsideRefs = useMemo(() => [wrapperRef, panelRef], []);
  useClickOutside(outsideRefs, open, dismiss);

  // A combobox disabled while open closes, so its options cannot be chosen.
  useEffect(() => {
    if (disabled) {
      dismiss();
    }
  }, [disabled, dismiss]);

  const forcedColors = useForcedColors();
  const enabledFiltered = filtered.filter((o) => !o.disabled);
  const highlightedOption =
    enabledFiltered.find((o) => o.value === activeValue) ?? enabledFiltered[0];

  // Start at the selected option, so Enter keeps it (GHD-128).
  const openList = () => {
    if (open) {
      return;
    }
    setActiveValue(currentValue);
    setOpen(true);
  };

  const commit = (option: ComboboxOption) => {
    if (disabled || option.disabled) {
      return;
    }
    if (!isControlled) {
      setInternalValue(option.value);
    }
    onValueChange?.(option.value);
    dismiss();
  };

  const moveHighlight = (direction: 1 | -1) => {
    const position = enabledFiltered.findIndex((o) => o.value === highlightedOption?.value);
    const next = Math.min(Math.max(position + direction, 0), enabledFiltered.length - 1);
    const option = enabledFiltered[next];
    if (option) {
      setActiveValue(option.value);
      scrollToOption(panelRef.current, getOptionId(option.value));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) {
          openList();
        } else {
          moveHighlight(1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (open) {
          moveHighlight(-1);
        }
        break;
      case 'Enter': {
        if (open && !isComposing(event.nativeEvent)) {
          event.preventDefault();
          if (highlightedOption) {
            commit(highlightedOption);
          }
        }
        break;
      }
      case 'Escape':
        if (open && !isComposing(event.nativeEvent)) {
          event.preventDefault();
          dismiss();
        }
        break;
    }
  };

  const highlightedValue = highlightedOption?.value;

  const activeOptionId = highlightedValue !== undefined ? getOptionId(highlightedValue) : undefined;
  useActiveOptionInView(panelRef, open, activeOptionId);

  // Typing or new options change the rows, so the highlighted one can be anywhere in
  // the list. Compared by content: a parent often passes an equal array again.
  const rows = JSON.stringify(filtered.map((o) => [o.value, o.label, !!o.disabled]));
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a change of the rows scrolls here; a highlight moved by the pointer must not (GHD-131)
  useEffect(() => {
    if (open && activeOptionId !== undefined) {
      scrollToOption(panelRef.current, activeOptionId);
    }
  }, [search, rows]);

  const fieldStyle: CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    gap: tokens.sys.spacing.xs,
    fontFamily: tokens.sys.typography.body.fontFamily,
  };

  const inputWrapStyle: CSSProperties = {
    ...sketchHostStyle,
    display: 'inline-flex',
    alignItems: 'center',
    boxSizing: 'border-box',
    minWidth: combobox.field.minWidth,
  };

  const inputStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    margin: 0,
    padding: `${combobox.padding.vertical} ${combobox.padding.horizontal}`,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: disabled ? c.text.disabled : c.text.value,
    cursor: disabled ? 'not-allowed' : 'text',
    ...placeholderColor(disabled ? c.text.disabled : c.text.placeholder),
    fontFamily: tokens.sys.typography.body.fontFamily,
    fontSize: tokens.sys.typography.body.fontSize,
    lineHeight: String(tokens.sys.typography.body.lineHeight),
  };

  const panelStyle: CSSProperties = {
    ...floatingStyles,
    display: open ? 'flex' : 'none',
    flexDirection: 'column',
    gap: tokens.sys.spacing.xs,
    zIndex: tokens.sys.zIndex.dropdown,
    boxSizing: 'border-box',
    padding: tokens.sys.spacing.xs,
    background: c.listbox.bg,
    border: `${SKETCH_STROKE_WIDTH}px solid ${c.stroke.default}`,
    borderRadius: combobox.radius,
    overflowY: 'auto',
  };

  const inputWrapRef = useMergedRefs(refs.setReference, sketchRef, wrapperRef);
  const mergedInputRef = useMergedRefs(inputRef, placeholderRuleRef);
  const floatingRef = useMergedRefs(panelRef, refs.setFloating);

  return (
    <div style={fieldStyle}>
      <PlaceholderStyle />
      {label !== undefined && <Label htmlFor={comboId}>{label}</Label>}
      <div ref={inputWrapRef} style={inputWrapStyle}>
        <SketchSurface
          drawable={drawable}
          width={size.width}
          height={size.height}
          strokeColor={resolveStroke(focused, disabled)}
          strokeWidth={SKETCH_STROKE_WIDTH}
          fillColor={disabled ? c.bg.disabled : c.bg.default}
          fillRendering="fill"
        />
        <input
          ref={mergedInputRef}
          id={comboId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={open ? activeOptionId : undefined}
          disabled={disabled}
          placeholder={placeholder}
          value={search ?? selectedOption?.label ?? ''}
          style={inputStyle}
          {...PLACEHOLDER_ATTRIBUTES}
          onChange={(e) => {
            setSearch(e.target.value);
            setOpen(true);
            setActiveValue(undefined);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            // Focus moved on, so the list must not stay open behind it. When only the
            // window loses focus, the input stays the active element and the search stays.
            if (open && document.activeElement !== inputRef.current) {
              dismiss();
            }
          }}
          onClick={openList}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div
        ref={floatingRef}
        id={listboxId}
        role="listbox"
        aria-label={label}
        // Browsers make a scrollable box a Tab stop, so Tab would land on the closing list.
        tabIndex={-1}
        style={panelStyle}
        onMouseDown={(e) => {
          // Keep focus on the input: a blur closes the panel, before a click on an
          // option selects it or a press on the scrollbar scrolls.
          e.preventDefault();
        }}
      >
        {filtered.length === 0 ? (
          <div style={{ padding: combobox.padding.vertical, color: c.text.empty }}>
            {emptyMessage}
          </div>
        ) : (
          filtered.map((option) => {
            const selected = option.value === currentValue;
            const highlighted = option.value === highlightedValue;
            const optionStyle: CSSProperties = {
              padding: `${combobox.padding.vertical} ${combobox.padding.horizontal}`,
              borderRadius: combobox.radius,
              cursor: option.disabled ? 'not-allowed' : 'pointer',
              color: option.disabled
                ? c.option.text.disabled
                : selected
                  ? c.option.text.selected
                  : c.text.value,
              background: selected
                ? c.option.bg.selected
                : highlighted
                  ? c.option.bg.hover
                  : 'transparent',
              ...(selected && !option.disabled ? onFillStyle : {}),
              ...(highlighted
                ? selected && forcedColors
                  ? highlightedSelectedRowStyle
                  : highlightedRowStyle
                : {}),
            };
            return (
              // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard handling lives on the input (aria-activedescendant); options are pointer targets only
              // biome-ignore lint/a11y/useFocusableInteractive: options are never focused — DOM focus stays on the combobox input by design
              <div
                key={option.value}
                id={getOptionId(option.value)}
                role="option"
                aria-selected={selected}
                aria-disabled={option.disabled || undefined}
                style={optionStyle}
                onClick={() => commit(option)}
                // Not `onMouseEnter`: it also fires when the list scrolls under a pointer
                // that is still, and would take the highlight from the arrow keys (GHD-131).
                onMouseMove={() => {
                  if (!option.disabled) {
                    setActiveValue(option.value);
                  }
                }}
              >
                {option.label}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
