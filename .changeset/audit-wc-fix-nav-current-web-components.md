---
'@ghds/web-components': patch
---

`gh-navigation-menu` no longer marks a link whose `href` is only a hash or query (`#`, `#section`, `?tab=x`) as the current page on the home path. It now matches the current page the same way `gh-nav-menu` and React's `NavMenu` do.

Removing the `current` attribute from `gh-nav-menu` no longer throws while rendering. Both menus now clear the highlight instead.
