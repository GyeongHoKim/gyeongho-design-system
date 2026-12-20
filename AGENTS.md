# AGENTS.md

> This is the **root** guide. It covers the project at a glance and the
> **Code Quality Gate** that applies to every package. Package-specific
> details live in each package's own `AGENTS.md` (see the table below).

## Project Overview

GHDS (GH Design System) is a cross-platform design system monorepo. It provides shared design tokens, React components, framework-agnostic web components, and React Native components. All three component libraries draw their hand-drawn outlines and icons from the same geometry engine and icon data.

**Monorepo structure:**

```
ghds/
├── packages/
│   ├── tokens/          # @ghds/tokens — single source of truth for all design values
│   ├── sketch-core/     # @ghds/sketch-core — hand-drawn geometry engine (shapes → SVG path data)
│   ├── icons/           # @ghds/icons — icon path data on a 24×24 grid, sketched at render time
│   ├── core/            # @ghds/core — component logic shared by the three component libraries
│   ├── react/           # @ghds/react — React component library
│   ├── web-components/  # @ghds/web-components — framework-agnostic web components
│   ├── react-native/    # @ghds/react-native — React Native component library
│   └── tsconfig/        # @ghds/tsconfig — shared TypeScript configs (private)
├── apps/                # Documentation and demo apps (Storybook)
├── turbo.json           # Turborepo pipeline config
├── pnpm-workspace.yaml  # pnpm workspace definition
└── .changeset/          # Changesets versioning configuration
```

**Tech stack:** pnpm (workspaces), Turborepo (build orchestration), Changesets (versioning).

---

## Package Guides

Each package has its own `AGENTS.md` with the conventions, commands, and patterns specific to it. Read the relevant one before working inside a package.

| Package | Guide | What it covers |
| --- | --- | --- |
| `@ghds/tokens` | [`packages/tokens/AGENTS.md`](packages/tokens/AGENTS.md) | 3-tier token architecture, naming, adding tokens, validation, Penpot export |
| `@ghds/sketch-core` | [`packages/sketch-core/AGENTS.md`](packages/sketch-core/AGENTS.md) | Geometry IR, determinism and seeding, public API, source layout |
| `@ghds/icons` | [`packages/icons/AGENTS.md`](packages/icons/AGENTS.md) | Icon path rules, adding an icon |
| `@ghds/core` | [`packages/core/AGENTS.md`](packages/core/AGENTS.md) | Shared component logic, the browser-only `/dom` subpath, what belongs there, public API |
| `@ghds/react` | [`packages/react/AGENTS.md`](packages/react/AGENTS.md) | React component authoring, testing, Storybook |
| `@ghds/web-components` | [`packages/web-components/AGENTS.md`](packages/web-components/AGENTS.md) | Lit components, custom element conventions |
| `@ghds/react-native` | [`packages/react-native/AGENTS.md`](packages/react-native/AGENTS.md) | RN component authoring, Metro/pnpm setup |
| `@ghds/tsconfig` | [`packages/tsconfig/AGENTS.md`](packages/tsconfig/AGENTS.md) | TypeScript presets and how a package extends one |

---

## Setup Commands

```bash
# Install all dependencies
pnpm install

# Build all packages (turborepo orchestrates dependency order)
pnpm build

# Run all tests
pnpm test

# Run linting across all packages
pnpm lint

# Run lint + formatting checks across all packages (what the Code Quality Gate requires)
pnpm check

# Type-check source and test files in every package (CI gate; run `pnpm build` first)
pnpm check-types

# Create a changeset (versioning)
pnpm changeset
```

Per-package build/dev/test commands live in each package's `AGENTS.md`.

---

## Code Quality Gate

These rules are **non-negotiable** and apply to every package. A change that
violates any of them is not ready to merge.

### 1. Tokens are the single source of truth

`@ghds/tokens` owns every design value in the system. **NEVER hardcode design values** (colors, spacing, typography, radii, shadows, durations, etc.) in any component. Always import from `@ghds/tokens`.

```typescript
// CORRECT
import { tokens } from '@ghds/tokens';
const bg = tokens.sys.color.bg.primary;

// WRONG — never do this
const bg = '#1a1a2e';
const padding = '16px';
```

### 2. Respect the token tier boundaries

Tokens flow `comp → sys → ref` and consumers must respect those boundaries:

- **Components** MUST only reference `sys` or `comp` tokens — never `ref` directly.
- `comp` tokens reference only `sys`; `sys` tokens reference only `ref`.
- No circular references; every alias must resolve.

The full tier model is documented in [`packages/tokens/AGENTS.md`](packages/tokens/AGENTS.md). If a token you need does not exist, add it at the correct tier (in a separate changeset) **before** building UI that consumes it.

### 3. TypeScript strict mode, no `any`

TypeScript strict mode is enforced across all packages. Never use `any` as a shortcut. All public props and APIs must have explicit types.

### 4. Tests, lint, formatting, and type checks must pass

`pnpm test`, `pnpm check`, and `pnpm check-types` must pass before a change is ready. `pnpm check-types` type-checks test files as well as source, so a test-only type error still fails CI. `pnpm check` (Biome) covers both lint rules and formatting in one command — running `pnpm lint` alone is not sufficient, since it skips the formatting check. Components must have the test coverage required by their package guide (unit + visual regression where applicable).

### 5. Accessibility

Color/background token pairings must meet WCAG 2.1 AA contrast minimums (4.5:1 normal text, 3:1 large text). This is validated in the tokens package.


## Additional Guidelines

- Keep `README.md` focused on human contributors (getting started, contributing). Keep agent-specific instructions in `AGENTS.md` files.
- When in doubt about a design value, check `@ghds/tokens` first. If the token does not exist, add it at the appropriate tier before building any UI.
