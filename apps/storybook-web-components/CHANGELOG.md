# @ghds/storybook-web-components

## 0.0.27

### Patch Changes

- Updated dependencies [45d950d]
- Updated dependencies [29633e0]
- Updated dependencies [a3bf12a]
- Updated dependencies [138342d]
- Updated dependencies [0fb8ad1]
- Updated dependencies [f3f7eab]
- Updated dependencies [2a1409a]
- Updated dependencies [b1442a2]
- Updated dependencies [4ac539b]
- Updated dependencies [4676063]
- Updated dependencies [11b7c6c]
- Updated dependencies [f21147c]
- Updated dependencies [47b3758]
- Updated dependencies [29ac5fb]
- Updated dependencies [1832a85]
- Updated dependencies [2918219]
- Updated dependencies [1addd63]
  - @ghds/web-components@0.17.0
  - @ghds/tokens@0.20.0

## 0.0.26

### Patch Changes

- Updated dependencies [f9f8bad]
- Updated dependencies [cfccc3f]
- Updated dependencies [19356a6]
- Updated dependencies [5e22a0a]
- Updated dependencies [f27a1dd]
- Updated dependencies [c083431]
- Updated dependencies [3b7c7e6]
- Updated dependencies [3316df1]
- Updated dependencies [b19a5aa]
- Updated dependencies [2d2162d]
- Updated dependencies [6fc93bb]
  - @ghds/tokens@0.19.0
  - @ghds/web-components@0.16.0

## 0.0.25

### Patch Changes

- Updated dependencies [103c6ff]
- Updated dependencies [98faf80]
- Updated dependencies [8c5ec2f]
- Updated dependencies [5331e08]
- Updated dependencies [6ab3069]
- Updated dependencies [1b98c62]
- Updated dependencies [ff897e1]
- Updated dependencies [3ee8f18]
- Updated dependencies [cddbee8]
- Updated dependencies [c381b0e]
- Updated dependencies [a72d34e]
- Updated dependencies [4933c77]
- Updated dependencies [50e46f5]
- Updated dependencies [6b216d8]
- Updated dependencies [689e90b]
- Updated dependencies [13c1f28]
- Updated dependencies [2f824e8]
- Updated dependencies [98f683d]
- Updated dependencies [4c42993]
- Updated dependencies [30a42bc]
- Updated dependencies [98b992d]
  - @ghds/web-components@0.15.0
  - @ghds/tokens@0.18.0

## 0.0.24

### Patch Changes

- Updated dependencies [1cc5989]
- Updated dependencies [cddd9cb]
  - @ghds/web-components@0.14.3
  - @ghds/tokens@0.17.0

## 0.0.23

### Patch Changes

- d0480f1: Make axe violations fail `pnpm test:storybook` (GHD-106). Each `vitest.setup.ts` passed the preview annotations before the a11y addon's. Composed annotations keep the last value, so the addon's `a11y.test: 'todo'` overrode the preview's `'error'`, and violations were only reported as warnings. The addon annotations now come first, as the addon-a11y docs show, and the setup throws if `a11y.test` does not resolve to `'error'`. Each preview also waits for the story's DOM to settle before the axe check, because measured sketch SVGs arrive a frame or more after the first render. axe-core 4.12 sorts a React sketch fill behind the page background, so it measures text on a fill against the page. For text drawn directly on a region (solid) sketch fill, the React preview measures the contrast against the fill itself and lets that decide axe's color-contrast result. `@ghds/tokens` also validates every default pairing. Content with its own background inside a filled host is still measured by axe.
- Updated dependencies [9c9260a]
- Updated dependencies [0bc92fa]
  - @ghds/tokens@0.16.0
  - @ghds/web-components@0.14.2

## 0.0.22

### Patch Changes

- 42dc0f0: Pin the clock in visual-regression captures, and add Calendar and DatePicker stories to the web-components and React Native Storybooks (GHD-105). Calendar and DatePicker read today's date with `new Date()`, and stories passed `new Date()` as a value, so the visible month, the selection and the today highlight changed from day to day, and a capture near midnight could differ by runner time zone. Under automation (`navigator.webdriver`) each preview now starts the clock at 2026-01-15 12:00 local time. Time still moves forward from there, so timers and animations keep working, and manual dev keeps the real date. Each app runs the clock helper's unit tests in `pnpm test`.
- Updated dependencies [f93c789]
- Updated dependencies [5e82af9]
- Updated dependencies [5127aac]
  - @ghds/web-components@0.14.1
  - @ghds/tokens@0.15.0

## 0.0.21

### Patch Changes

- Updated dependencies [a64412b]
- Updated dependencies [e901948]
- Updated dependencies [0d04531]
- Updated dependencies [0129908]
- Updated dependencies [ba6ad96]
- Updated dependencies [12b705b]
- Updated dependencies [fbba34b]
- Updated dependencies [873057a]
  - @ghds/web-components@0.14.0
  - @ghds/tokens@0.14.1

## 0.0.20

### Patch Changes

- Updated dependencies [13f9579]
- Updated dependencies [880859e]
- Updated dependencies [a0b4995]
- Updated dependencies [9f5a7a4]
- Updated dependencies [ec2a4d3]
  - @ghds/web-components@0.13.2

## 0.0.19

### Patch Changes

- Updated dependencies [6c1bb17]
  - @ghds/web-components@0.13.1

## 0.0.18

### Patch Changes

- Updated dependencies [5ca3dfb]
- Updated dependencies [cafe23f]
- Updated dependencies [757a223]
- Updated dependencies [d41bf89]
- Updated dependencies [d41bf89]
- Updated dependencies [cc5c813]
- Updated dependencies [79e9d67]
- Updated dependencies [af438a6]
- Updated dependencies [0f7af1b]
- Updated dependencies [4ec5c53]
- Updated dependencies [7c09319]
- Updated dependencies [ea550ec]
- Updated dependencies [3a7e450]
- Updated dependencies [d20f108]
- Updated dependencies [784ecf8]
- Updated dependencies [6df46e1]
- Updated dependencies [e226ae8]
  - @ghds/tokens@0.14.0
  - @ghds/web-components@0.13.0
  - @ghds/icons@0.2.0

## 0.0.17

### Patch Changes

- Updated dependencies [01568b1]
- Updated dependencies [cb3aa2d]
- Updated dependencies [857d720]
- Updated dependencies [d5d6b04]
  - @ghds/tokens@0.13.0
  - @ghds/web-components@0.12.0

## 0.0.16

### Patch Changes

- Updated dependencies [76a586b]
  - @ghds/tokens@0.12.1
  - @ghds/web-components@0.11.2

## 0.0.15

### Patch Changes

- Updated dependencies [700860c]
  - @ghds/tokens@0.12.0
  - @ghds/web-components@0.11.1

## 0.0.14

### Patch Changes

- Updated dependencies [883cc94]
- Updated dependencies [9574a3c]
  - @ghds/web-components@0.11.0

## 0.0.13

### Patch Changes

- Updated dependencies [a44abd9]
- Updated dependencies [46d80a2]
- Updated dependencies [93ff3be]
- Updated dependencies [e954117]
  - @ghds/tokens@0.11.0
  - @ghds/web-components@0.10.0

## 0.0.12

### Patch Changes

- Updated dependencies [3d608b5]
- Updated dependencies [237ebd8]
  - @ghds/tokens@0.10.0
  - @ghds/web-components@0.9.1

## 0.0.11

### Patch Changes

- Updated dependencies [ae0ab87]
- Updated dependencies [4caa4bd]
  - @ghds/tokens@0.9.0
  - @ghds/web-components@0.9.0

## 0.0.10

### Patch Changes

- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
  - @ghds/tokens@0.8.0
  - @ghds/web-components@0.8.0

## 0.0.9

### Patch Changes

- Updated dependencies [44bcef4]
  - @ghds/tokens@0.7.0
  - @ghds/web-components@0.7.0

## 0.0.8

### Patch Changes

- Updated dependencies [d5f9994]
  - @ghds/tokens@0.6.0
  - @ghds/web-components@0.6.0

## 0.0.7

### Patch Changes

- Updated dependencies [abed772]
  - @ghds/tokens@0.5.0
  - @ghds/web-components@0.5.0

## 0.0.6

### Patch Changes

- Updated dependencies [498063b]
  - @ghds/tokens@0.4.0
  - @ghds/web-components@0.4.0

## 0.0.5

### Patch Changes

- Updated dependencies [3afb01f]
  - @ghds/tokens@0.3.0
  - @ghds/web-components@0.3.0

## 0.0.4

### Patch Changes

- Updated dependencies [e127779]
  - @ghds/web-components@0.2.0

## 0.0.3

### Patch Changes

- Updated dependencies [a81d243]
  - @ghds/tokens@0.2.0
  - @ghds/web-components@0.1.2

## 0.0.2

### Patch Changes

- Updated dependencies [75195a7]
  - @ghds/web-components@0.1.1

## 0.0.1

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [008f148]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/tokens@0.1.0
  - @ghds/web-components@0.1.0
