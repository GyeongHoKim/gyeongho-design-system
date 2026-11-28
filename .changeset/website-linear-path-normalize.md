---
"@ghds/website": patch
---

The site layout normalizes the current path and header link hrefs with a linear trailing-slash scan instead of the `/\/+$/` regex, which backtracked quadratically on long runs of `/` (GHD-73).
