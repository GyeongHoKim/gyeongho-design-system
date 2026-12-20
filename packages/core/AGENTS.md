# @ghds/core — AGENTS.md

> Package-specific guide. See the [root `AGENTS.md`](../../AGENTS.md) for the
> project overview and the project-wide **Code Quality Gate**.

## Purpose

`@ghds/core` holds the component logic that `@ghds/react`, `@ghds/web-components`
and `@ghds/react-native` would otherwise each write for themselves: which pages a
pager lists, which characters a one-time-code field keeps, how a resize handle
splits space between two panels, where the arrow keys move in a list, and so on.
Each platform package lists it under `dependencies` and imports it by name.

It has **zero runtime dependencies** and imports nothing from the DOM, React,
Lit or React Native. A helper that needs any of them belongs in the platform
package.

## What belongs here

Put a helper here when all of these hold:

- Two or more platform packages need it, and they need the same behavior. A
  platform that behaves differently is first aligned with the others; this
  package never keeps one version per platform.
- It is a plain function or constant over numbers, strings and arrays.
- It holds no design value. Sizes, colours, durations of motion and other
  design values come from `@ghds/tokens`. The toast duration lives here because
  it is reading time, not motion.

Calendar date math is left in each platform for now, because the three grids are
built differently.

## Public API

Everything is exported from the package root (`src/index.ts`):

| Export | Used for |
| --- | --- |
| `paginationRange`, `PaginationItem` | Pages and ellipses a pager shows. Each platform's `pagination` entry re-exports `paginationRange`. |
| `sanitizeOtp`, `OtpMode` | Characters a one-time-code input keeps. |
| `initialPanelSizes`, `panelBounds`, `resizePair`, `PanelBounds`, `DEFAULT_PANEL_BOUNDS` | Resizable panel sizes, in percent of the group. |
| `enabledIndexes`, `firstEnabled`, `lastEnabled`, `stepWrapped`, `NotFound` | Arrow-key movement over the enabled items of a list. |
| `createTypeahead`, `findTypeaheadMatch`, `Typeahead` | Jumping to an option by typing its first letters. |
| `matchesCommandQuery`, `filterOptionsByLabel`, `Searchable` | Which commands a palette and which options a combobox show for the typed query. |
| `TOAST_DEFAULT_DURATION` | How long a toast stays when the caller sets no duration. |
| `toPx` | The number in a px token string, for code that needs a bare number. |

Renaming or removing an export breaks all three platform packages and needs a
changeset. `src/index.test.ts` lists every runtime export, so a change to the
list fails there first.

## Commands

```bash
pnpm --filter @ghds/core build
pnpm --filter @ghds/core test
pnpm --filter @ghds/core check
pnpm --filter @ghds/core check-types
```

## Testing

Every helper has a Vitest suite next to it (`src/*.test.ts`), run in Node with
no DOM. Test the helper here once. A platform package tests the component that
uses it, through roles, names and events, and does not repeat these cases.
