# @ghds/web-components — AGENTS.md

> Package-specific guide. See the [root `AGENTS.md`](../../AGENTS.md) for the
> project overview and the project-wide **Code Quality Gate**.

Framework-agnostic web components for GHDS, authored with [Lit](https://lit.dev/). All components consume design values from `@ghds/tokens` — never hardcode design values (see the root Code Quality Gate).

- Components live in `src/components/`.
- Use Lit for component authoring.
- Each component exports a custom element registered with a `gh-` prefix (e.g., `<gh-button>`).
- **No barrel export.** There is no `src/index.ts` and no `"."` entry in `package.json`'s `exports` — every component is its own subpath, matching its kebab-case filename/tag name (`button.ts` / `<gh-button>` → `@ghds/web-components/button`). Consumers import exactly the elements they render, e.g. `import '@ghds/web-components/button';` — never a blanket `import '@ghds/web-components';`. Adding a new component means adding a new `tsdown.config.ts` entry + a new `exports` map entry, not touching a shared barrel file.
- Use TypeScript strict mode. All public properties must have explicit types.

---

## Commands

```bash
# Build
pnpm build --filter @ghds/web-components

# Test
pnpm turbo run test --filter @ghds/web-components

# Lint
pnpm lint --filter @ghds/web-components
```

---

## Creating Components

Web components consume the same tokens as the rest of the system. Use CSS custom properties or the tokens package directly, referencing `sys` or `comp` tier values only.

```typescript
import { LitElement, html, css } from 'lit';
import { tokens } from '@ghds/tokens';

class GhButton extends LitElement {
  static styles = css`
    :host {
      --bg: ${tokens.sys.color.bg.primary};
      background-color: var(--bg);
    }
  `;
}
```

Before starting work on a component, confirm the required tokens exist in `@ghds/tokens`. If they are missing, add them in a separate changeset before the component changeset.

Logic that does not touch the DOM and that the React or React Native package needs too, such as
`paginationRange`, `sanitizeOtp`, the resizable panel math and `toPx`, lives in `@ghds/core`. DOM
helpers that the React package uses too, such as `isComposing`, `scrollToOption` and the gh-marker
line boxes, live in `@ghds/core/dom`. Import them from there instead of copying them into `src/`.

### Boolean toggle state — `ElementInternals.states`

Form-associated components with genuine boolean toggle state (`gh-checkbox`, `gh-radio`,
`gh-switch`) expose it two ways: a reflected boolean attribute (`checked`, `indeterminate`) for
simple attribute-selector styling, **and** `internals.states` (`CustomStateSet`) for the
spec-correct `:state(checked)`/`:state(indeterminate)` CSS pseudo-class hook consumers can style
by without depending on the reflected attribute. Set a state with `setCustomState` from
`src/custom-state.ts`, which skips engines that have no `states`.

### Form controls — `FormControlBase`

A form control whose inner element takes the host's `aria-label` and `aria-description` extends
`FormControlBase` (`src/form-control.ts`) instead of `SketchyBase`. It re-renders when either
attribute changes, and the subclass binds them onto its inner control in `render()`. Add a row to
`src/test/form-control-contract.test.ts` for a new control.

`FormControlBase` builds on `FormAssociatedBase`, which makes the element form-associated,
attaches `internals` and provides `form` and `formDisabledCallback`. `gh-toggle` extends
`FormAssociatedBase` directly because it forwards no host ARIA. `gh-button` keeps its own form code
because it forwards a different list.

The subclass declares its own `disabled` property. `formDisabledCallback` sets the separate
`formDisabled` state, which follows the browser: it is true for the control's own `disabled` or a
disabled `<fieldset>` around it. The callback never writes `disabled`, because a control with that
attribute stays disabled and the browser would not call back to enable it when the fieldset is
enabled. Read `isDisabled` to block input and to bind the inner control's `disabled`, and style the
disabled look with `:host(:disabled)`, which matches for either reason.

A group whose `disabled` should reach the controls slotted into it, as `gh-input-group`,
`gh-checkbox-group` and `gh-radio-group` do, creates a `SlottedDisabledController`
(`src/slotted-disabled.ts`) with a selector for those controls. A `<fieldset disabled>` in the
shadow root does not reach slotted elements.

### Popups — `anchorPanel` and `OutsidePressController`

A panel that hangs below its trigger and follows it while the page scrolls is placed with
`anchorPanel` from `src/floating.ts`. Pass `matchReferenceWidth` for a listbox under a field, and
`onPositioned` when the panel redraws its sketch after a move. Tooltip, hover card and context menu
are placed once with other placements and call `computePosition` themselves.

A popup that closes on a press outside it creates an `OutsidePressController`
(`src/outside-press.ts`), calls `listen()` when it opens and `stop()` when it closes. The controller
also stops when the host leaves the document. The popup still owns its open state, its autoUpdate
cleanup and where focus goes on close.

A popup closes when it leaves the document, firing no event and moving no focus, because nothing
starts its listener or positioning again when it comes back. An open method that awaits
`updateComplete` returns after the await unless the popup is still open and connected, or it would
anchor a panel that nobody stops. `src/test/popup-reconnect.test.ts` checks both; add a row there
for a new popup.

A popup that opens on hover or focus, such as `gh-tooltip` or `gh-hover-card`, creates a
`HoverRevealController` (`src/hover-reveal.ts`) with its `delay`, `reveal` and `dismiss`. The
controller owns the hover timer and the pointer, focus and Escape listeners on the host.

### Menus and lists — `@ghds/core`

A menu or list that moves its highlight with the arrow keys gets the next index from
`enabledIndexes` and `stepWrapped`, which skip disabled items and wrap. Menus pass `'fromEnds'`, so
an arrow key pressed with no active item lands on the first or last item. A list that
jumps to an option as the user types keeps a `createTypeahead(500)` and looks the result up with
`findTypeaheadMatch`. Each component still handles Escape, Tab and Enter itself.

### Navigation links — `src/current-path.ts`

A navigation component that marks the current page compares paths with `isExactCurrent`, which
decides the link's `aria-current="page"`, and `containsCurrent`, which tells whether a group or
trigger holds that page. Both ignore the query, hash and trailing slashes, and a hash- or
query-only href never matches.

### Dialogs — `SketchyDialog`

A panel on a native modal `<dialog>` that closes on Escape and on a backdrop click extends
`SketchyDialog` (`src/dialog.ts`), as `gh-modal`, `gh-sheet` and `gh-drawer` do. It owns `open`,
`heading`, `label`, `closeOnScrimClick` and the `close` event. The subclass keeps its styles,
sketch tokens and `render()`, which binds `onCancel`, `onDialogClick` and `renderTitle()`. A dialog
with other events, such as `gh-alert-dialog` or `gh-command`, stays on `SketchyBase` and calls
`syncModalDialog` from `updated()`. Add a row to `src/test/dialog-contract.test.ts` for a new
`SketchyDialog`.

### High contrast mode (forced colors)

The tokens already follow the user's palette there (see `packages/tokens/AGENTS.md`). Four things are
left to a component, all in `src/forced-colors.ts`:

- A label on an accent fill (`Highlight`) needs `onFill`. Without it the browser draws the label on a
  plate in the page colour, where it cannot be seen.
- A row that only its background marks as highlighted or selected needs `highlightedRow`, because the browser
  removes the background.
- A surface that only its fill and shadow set apart, such as paper, needs `paperEdge`, because the browser
  removes both. Put it on a layer inside the surface, as `gh-card` does, so the surface keeps its focus ring.
- A state that only the danger outline shows needs `invalidStroke`, because every outline has the
  same colour there.

Add a case to `apps/storybook-web-components/src/components.forced-colors.test.ts`. It runs in Chromium with forced colors on, as part of
`pnpm test:storybook`.

---

## Testing

- Each component must have tests covering all interactive states (default, hover, focus, active, disabled).
- Verify the custom element registers and renders in a DOM environment.
- Test across light and dark color schemes.
