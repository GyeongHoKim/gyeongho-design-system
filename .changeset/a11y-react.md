---
'@ghds/react': patch
---

Fix the accessibility violations the Storybook axe check now reports (GHD-106).
- ScrollArea, MessageScroller and the Carousel track are keyboard tab stops, so keyboard users can scroll them.
- The DatePicker placeholder uses the `comp.datePicker.placeholder` token instead of 60% opacity.
- Accordion, Chart, Drawer, NavigationMenu, Sidebar, Sheet and Tabs read sys colors through CSS variables, so their colors follow the dark theme.
- `SketchSurface` marks its host with `data-ghds-sketch-fill` while it paints a region fill (not for line-based fills such as hachure).
