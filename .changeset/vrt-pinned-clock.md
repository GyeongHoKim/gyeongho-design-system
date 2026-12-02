---
'storybook-react': patch
'@ghds/storybook-web-components': patch
'@ghds/storybook-react-native': patch
---

Pin the clock in visual-regression captures, and add Calendar and DatePicker stories to the web-components and React Native Storybooks (GHD-105). Calendar and DatePicker read today's date with `new Date()`, and stories passed `new Date()` as a value, so the visible month, the selection and the today highlight changed from day to day, and a capture near midnight could differ by runner time zone. Under automation (`navigator.webdriver`) each preview now starts the clock at 2026-01-15 12:00 local time. Time still moves forward from there, so timers and animations keep working, and manual dev keeps the real date. Each app runs the clock helper's unit tests in `pnpm test`.
