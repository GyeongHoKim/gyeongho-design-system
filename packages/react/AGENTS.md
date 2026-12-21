# @ghds/react — AGENTS.md

> Package-specific guide. See the [root `AGENTS.md`](../../AGENTS.md) for the
> project overview and the project-wide **Code Quality Gate**.

React component library for GHDS. All components consume design values from `@ghds/tokens` — never hardcode design values (see the root Code Quality Gate).

- `src/components/` holds only public components, one file per subpath export, and their tests. Code the
  components share lives beside it: `useSketch`, `useInlineSketch` and `SketchSurface` in `src/sketch/`, other
  hooks in `src/hooks/`, helpers in `src/lib/` (Card's paper and fastener in `src/lib/card/`), and test
  helpers in `src/test/`.
- Logic that touches no DOM and that the other platforms need too, such as `paginationRange`, the
  resizable panel math, roving and typeahead, comes from `@ghds/core`. DOM helpers that the web
  components use too, such as `isComposing`, `scrollToOption` and the Marker line boxes, come from
  `@ghds/core/dom`. Import them from there instead of adding a copy to `src/lib/`.
- Each component has a co-located test file (`ComponentName.test.tsx`).
- Storybook stories live in `apps/storybook-react/stories/` (not colocated with `src/`) — same convention as `@ghds/react-native` and `@ghds/web-components`. Import the component from `@ghds/react`, not a relative path.
- **No barrel export.** There is no `src/index.ts` and no `"."` entry in `package.json`'s `exports` — every component is its own subpath, kebab-case, matching the component's file name (`Button.tsx` → `@ghds/react/button`, `AlertDialog.tsx` → `@ghds/react/alert-dialog`). Adding a new component means adding a new `tsdown.config.ts` entry + a new `exports` map entry, not touching a shared barrel file.
- Use TypeScript strict mode. All props must have explicit types.

---

## Commands

```bash
# Dev server (hot reload)
cd packages/react && pnpm dev

# Build
pnpm build --filter @ghds/react

# Test
pnpm turbo run test --filter @ghds/react

# Lint
pnpm lint --filter @ghds/react

# Storybook (lives under apps/)
cd apps/storybook-react && pnpm dev
```

---

## Creating Components

Import tokens and reference `sys` or `comp` tier values. Never hardcode.

```typescript
import { tokens } from '@ghds/tokens';
import { styled } from 'styled-components'; // or CSS Modules, Tailwind, etc.

const Button = styled.button`
  background-color: ${tokens.sys.color.bg.primary};
  color: ${tokens.sys.color.text.onPrimary};
  padding: ${tokens.sys.spacing.component.md} ${tokens.sys.spacing.component.lg};
  border-radius: ${tokens.sys.radius.md};
  font-family: ${tokens.sys.typography.family.primary};
  font-size: ${tokens.sys.typography.size.md};

  &:hover {
    background-color: ${tokens.sys.color.bg.primary.hover};
  }
`;
```

Before starting work on a component, confirm the required tokens exist in `@ghds/tokens`. If they are missing, add them in a separate changeset before the component changeset.

### High contrast mode (forced colors)

The tokens already follow the user's palette there (see `packages/tokens/AGENTS.md`). Four things are
left to a component, all in `src/lib/forcedColors.ts`:

- A label on an accent fill (`Highlight`) needs `onFillStyle`. Without it the browser draws the label on a
  plate in the page colour, where it cannot be seen.
- A row that only its background marks as highlighted or selected needs `highlightedRowStyle`, because the browser
  removes the background. On a row that can take focus itself, put it on a layer inside the row, as `Item`
  does: an inline outline replaces the focus ring. A listbox option row, as in `Select` and `Combobox`, takes
  `optionRowStateStyle` instead, which also handles a row that is both selected and highlighted.
- A surface that only its fill and shadow set apart, such as paper, needs `paperEdgeStyle`, because the browser
  removes both. Put it on a layer inside the surface, as `Card` does, so the surface keeps its focus ring.
- A state that only the danger outline shows needs `invalidStrokeDasharray`, because every outline has the
  same colour there.

Add a case to `apps/storybook-react/stories/components.forced-colors.test.tsx`. It runs in Chromium with forced colors on, as part of
`pnpm test:storybook`.

### Server-rendered HTML

A sketch needs a measured box, so server-rendered HTML has no hand-drawn fill until React hydrates. A label
that can be read only on that fill (such as white on the primary colour) would be invisible. Give its
`SketchSurface` a `placeholderRadius`: it paints a plain box in the fill colour until the sketch replaces it.

Add a case to `apps/storybook-react/stories/components.server-html.test.tsx`. It also runs as part of
`pnpm test:storybook`, in normal and in high contrast mode.

---

## Testing

### Unit and Integration Tests

```bash
pnpm turbo run test --filter @ghds/react
```

### Visual Regression Tests (Storybook)

Visual regression tests live in Storybook and capture component screenshots for comparison.

```bash
pnpm test:storybook
```

- Each component must have visual regression stories covering all states (default, hover, focus, active, disabled, loading, error).
- Test across light and dark color schemes.
- Test at multiple viewport sizes for responsive components.
