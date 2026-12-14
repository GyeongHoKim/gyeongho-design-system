import { css, html, nothing, type TemplateResult } from 'lit';
import { highlightedRow, onFill } from './forced-colors.js';

export interface GhSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** The `id` a listbox option row gets, shared with the trigger's `aria-activedescendant`. */
export function getSelectOptionId(hostId: string, value: string): string {
  return `${hostId}-option-${value}`;
}

/** Styles of the rows {@link renderSelectOptions} renders, for the shadow root that renders them. */
export const selectOptionStyles = css`
  .options {
    display: flex;
    flex-direction: column;
    gap: var(--comp-select-panel-gap);
    /* The listbox scrolls, not the panel, so the outline stays around it (GHD-129). */
    min-height: 0;
    overflow-y: auto;
  }

  .option {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    padding: var(--comp-select-option-padding-vertical) var(--comp-select-option-padding-horizontal);
    border-radius: var(--comp-select-option-radius);
    cursor: pointer;
    color: var(--comp-select-option-text-default);
    background: var(--comp-select-option-bg-default);
    font-family: var(--sys-typography-body-fontFamily);
    font-size: var(--sys-typography-body-fontSize);
  }

  .option[data-highlighted] {
    background: var(--comp-select-option-bg-highlighted);
    ${highlightedRow}
  }

  .option[data-selected] {
    color: var(--comp-select-option-text-selected);
    background: var(--comp-select-option-bg-selected);
    ${onFill}
  }

  .option[data-selected][data-highlighted] {
    background: var(--comp-select-option-bg-selectedHover);
  }

  /* The accent fill keeps its own colours here, so the ring takes the label colour (GHD-137). */
  @media (forced-colors: active) {
    .option[data-selected][data-highlighted] {
      outline-color: currentColor;
      outline-offset: calc(-2 * var(--sys-border-width-default));
    }
  }

  .option[data-disabled] {
    color: var(--comp-select-option-text-disabled);
    background: var(--comp-select-option-bg-default);
    cursor: not-allowed;
    forced-color-adjust: auto;
    outline: none;
  }
`;

/** Tells the owner of the list, from the row itself, so a listener on any ancestor hears it. */
function notify(event: Event, type: string, option: GhSelectOption): void {
  if (option.disabled) {
    return;
  }
  event.currentTarget?.dispatchEvent(
    new CustomEvent(type, { detail: { value: option.value }, bubbles: true, composed: true }),
  );
}

/** The options to render, and the state each row shows. */
interface SelectOptionList {
  options: GhSelectOption[];
  value: string;
  highlightedValue: string;
  /** Id prefix of the rows, see {@link getSelectOptionId}. */
  hostId: string;
}

/**
 * The option rows of a listbox, shared by `gh-select`, `gh-combobox` and a
 * `gh-select-listbox` used on its own. A chosen row fires `option-select`, a
 * row under the pointer `option-highlight`.
 */
export function renderSelectOptions(list: SelectOptionList): TemplateResult[] {
  return list.options.map((option) => {
    const isSelected = option.value === list.value;
    const isHighlighted = option.value === list.highlightedValue;
    return html`<div
      id=${getSelectOptionId(list.hostId, option.value)}
      class="option"
      role="option"
      aria-selected=${isSelected}
      aria-disabled=${option.disabled ? 'true' : nothing}
      data-selected=${isSelected ? '' : nothing}
      data-highlighted=${isHighlighted ? '' : nothing}
      data-disabled=${option.disabled ? '' : nothing}
      @click=${(event: Event) => notify(event, 'option-select', option)}
      @mousemove=${(event: Event) => {
        // Not `mouseenter`: it also fires when the list scrolls under a pointer that
        // is still, and would take the highlight from the arrow keys (GHD-131).
        if (!isHighlighted) {
          notify(event, 'option-highlight', option);
        }
      }}
    >
      ${option.label}
    </div>`;
  });
}

/** Cancels the press that would focus the listbox, so focus stays on the trigger or input. */
function keepFocusOnControl(event: Event): void {
  event.preventDefault();
}

/**
 * The listbox `gh-select` and `gh-combobox` slot into `<gh-select-listbox>`. It
 * must sit in the same shadow root as the control that names it (GHD-127).
 *
 * The listbox is itself the scroll area: a focusable box between a listbox and
 * its options would break the two apart. Browsers make a box that scrolls a Tab
 * stop, which `tabindex="-1"` prevents.
 */
export function renderSelectListbox(
  list: SelectOptionList & {
    id: string;
    label: string | null;
    onSelect: (event: Event) => void;
    onHighlight: (event: Event) => void;
  },
): TemplateResult {
  return html`<div
    slot="listbox"
    id=${list.id}
    class="options"
    role="listbox"
    tabindex="-1"
    aria-label=${list.label || nothing}
    @mousedown=${keepFocusOnControl}
    @option-select=${list.onSelect}
    @option-highlight=${list.onHighlight}
  >
    ${renderSelectOptions(list)}
  </div>`;
}
