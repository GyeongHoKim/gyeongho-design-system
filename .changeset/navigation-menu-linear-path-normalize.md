---
"@ghds/web-components": patch
---

`gh-navigation-menu` now normalizes `current` and item `href` paths with a linear string scan instead of the `/[?#].*$/` and `/\/+$/` regexes, which backtracked quadratically on long runs of `#`, `?` or `/` (GHD-73). Matching behavior is unchanged.
