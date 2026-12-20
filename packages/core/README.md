# @ghds/core

Platform-agnostic component logic for the GH Design System. `@ghds/react`,
`@ghds/web-components` and `@ghds/react-native` all build on it, so a pager,
an OTP field or a resizable split behaves the same on every platform. Zero
runtime dependencies. The root entry uses no DOM; the browser-only helpers that
React and the web components share are in `@ghds/core/dom`.

## Install

```bash
pnpm add @ghds/core
```

You only need it directly to build your own component on the same logic. The
GHDS component packages install it for you.

## Example

```ts
import { paginationRange } from '@ghds/core';

paginationRange(10, 5); // [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]
```

See [`AGENTS.md`](./AGENTS.md) for the full list of exports.
