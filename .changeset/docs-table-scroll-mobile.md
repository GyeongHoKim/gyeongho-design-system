---
"@ghds/website": patch
---

Stop doc pages from scrolling sideways on a 375px phone screen (GHD-69). Every table (token tables, props/state/keyboard tables, and Markdown tables in MDX) now sits in its own focusable horizontal scroll container, exposed as a named region for screen readers, the theme playground snippet scrolls inside its box, and long inline code in prose can wrap.
