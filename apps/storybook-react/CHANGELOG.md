# storybook-react

## 0.0.26

### Patch Changes

- Updated dependencies [cde5ca0]
- Updated dependencies [b0b3f5a]
- Updated dependencies [fca27b4]
- Updated dependencies [dd467cb]
- Updated dependencies [29633e0]
- Updated dependencies [138342d]
- Updated dependencies [b198a32]
- Updated dependencies [da8bed5]
- Updated dependencies [a8fa64c]
- Updated dependencies [eb446f5]
- Updated dependencies [ec49f27]
- Updated dependencies [486cf68]
- Updated dependencies [d282603]
- Updated dependencies [1529779]
- Updated dependencies [6e5d732]
  - @ghds/react@0.15.1
  - @ghds/tokens@0.20.0

## 0.0.25

### Patch Changes

- Updated dependencies [cfccc3f]
- Updated dependencies [f9f8bad]
- Updated dependencies [19356a6]
- Updated dependencies [06b2f9f]
- Updated dependencies [4252690]
- Updated dependencies [bddaac9]
- Updated dependencies [4cdefe3]
- Updated dependencies [3316df1]
- Updated dependencies [264e873]
  - @ghds/react@0.15.0
  - @ghds/tokens@0.19.0

## 0.0.24

### Patch Changes

- Updated dependencies [103c6ff]
- Updated dependencies [31d564f]
- Updated dependencies [5331e08]
- Updated dependencies [3ee8f18]
- Updated dependencies [c381b0e]
- Updated dependencies [8651bbe]
- Updated dependencies [6b216d8]
- Updated dependencies [689e90b]
- Updated dependencies [13c1f28]
- Updated dependencies [98f683d]
- Updated dependencies [4c42993]
- Updated dependencies [30a42bc]
- Updated dependencies [98b992d]
  - @ghds/react@0.14.0
  - @ghds/tokens@0.18.0

## 0.0.23

### Patch Changes

- 99e3f19: Measure placeholder contrast in the React Storybook (GHD-108). axe-core never measures a placeholder, and the sketch-fill contrast check measured the field's value color even when the field was empty. For an empty `<input>` or `<textarea>` drawn on a sketch fill, the check now measures the `::placeholder` color and opacity against the fill, and picks the 4.5:1 or 3:1 threshold from the placeholder's own font size and weight. It also reads colors computed as `color(srgb …)`, which Firefox's default placeholder and Chromium's `color-mix()` results use, clipping out-of-range channels as the display does. A placeholder color it cannot convert fails, because axe never measures placeholders. An empty `placeholder` attribute paints no hint, so the value color is measured instead.
- Updated dependencies [1cc5989]
- Updated dependencies [cddd9cb]
- Updated dependencies [8a445bc]
  - @ghds/react@0.13.3
  - @ghds/tokens@0.17.0

## 0.0.22

### Patch Changes

- d0480f1: Make axe violations fail `pnpm test:storybook` (GHD-106). Each `vitest.setup.ts` passed the preview annotations before the a11y addon's. Composed annotations keep the last value, so the addon's `a11y.test: 'todo'` overrode the preview's `'error'`, and violations were only reported as warnings. The addon annotations now come first, as the addon-a11y docs show, and the setup throws if `a11y.test` does not resolve to `'error'`. Each preview also waits for the story's DOM to settle before the axe check, because measured sketch SVGs arrive a frame or more after the first render. axe-core 4.12 sorts a React sketch fill behind the page background, so it measures text on a fill against the page. For text drawn directly on a region (solid) sketch fill, the React preview measures the contrast against the fill itself and lets that decide axe's color-contrast result. `@ghds/tokens` also validates every default pairing. Content with its own background inside a filled host is still measured by axe.
- Updated dependencies [2305102]
- Updated dependencies [9c9260a]
  - @ghds/react@0.13.2
  - @ghds/tokens@0.16.0

## 0.0.21

### Patch Changes

- 42dc0f0: Pin the clock in visual-regression captures, and add Calendar and DatePicker stories to the web-components and React Native Storybooks (GHD-105). Calendar and DatePicker read today's date with `new Date()`, and stories passed `new Date()` as a value, so the visible month, the selection and the today highlight changed from day to day, and a capture near midnight could differ by runner time zone. Under automation (`navigator.webdriver`) each preview now starts the clock at 2026-01-15 12:00 local time. Time still moves forward from there, so timers and animations keep working, and manual dev keeps the real date. Each app runs the clock helper's unit tests in `pnpm test`.
- Updated dependencies [f93c789]
- Updated dependencies [5e82af9]
- Updated dependencies [5127aac]
  - @ghds/react@0.13.1
  - @ghds/tokens@0.15.0

## 0.0.20

### Patch Changes

- Updated dependencies [a64412b]
- Updated dependencies [e901948]
- Updated dependencies [ba6ad96]
- Updated dependencies [fbba34b]
- Updated dependencies [873057a]
  - @ghds/react@0.13.0
  - @ghds/tokens@0.14.1

## 0.0.19

### Patch Changes

- Updated dependencies [ec2a4d3]
  - @ghds/react@0.12.2

## 0.0.18

### Patch Changes

- Updated dependencies [6c1bb17]
  - @ghds/react@0.12.1

## 0.0.17

### Patch Changes

- Updated dependencies [6ab729e]
- Updated dependencies [d0fff31]
- Updated dependencies [5ca3dfb]
- Updated dependencies [0cc64ad]
- Updated dependencies [757a223]
- Updated dependencies [e822797]
- Updated dependencies [d41bf89]
- Updated dependencies [d41bf89]
- Updated dependencies [4ec5c53]
- Updated dependencies [7c09319]
- Updated dependencies [17acaa6]
- Updated dependencies [ea550ec]
- Updated dependencies [d20f108]
- Updated dependencies [d86ea8b]
- Updated dependencies [784ecf8]
- Updated dependencies [e226ae8]
  - @ghds/react@0.12.0
  - @ghds/tokens@0.14.0
  - @ghds/icons@0.2.0

## 0.0.16

### Patch Changes

- Updated dependencies [01568b1]
- Updated dependencies [cb3aa2d]
- Updated dependencies [857d720]
- Updated dependencies [d5d6b04]
  - @ghds/tokens@0.13.0
  - @ghds/react@0.11.0

## 0.0.15

### Patch Changes

- Updated dependencies [76a586b]
  - @ghds/tokens@0.12.1
  - @ghds/react@0.10.2

## 0.0.14

### Patch Changes

- Updated dependencies [700860c]
  - @ghds/tokens@0.12.0
  - @ghds/react@0.10.1

## 0.0.13

### Patch Changes

- Updated dependencies [a44abd9]
- Updated dependencies [46d80a2]
- Updated dependencies [93ff3be]
- Updated dependencies [e954117]
  - @ghds/tokens@0.11.0
  - @ghds/react@0.10.0

## 0.0.12

### Patch Changes

- Updated dependencies [3d608b5]
- Updated dependencies [237ebd8]
  - @ghds/tokens@0.10.0
  - @ghds/react@0.9.1

## 0.0.11

### Patch Changes

- Updated dependencies [3d65d0f]
- Updated dependencies [ae0ab87]
  - @ghds/react@0.9.0
  - @ghds/tokens@0.9.0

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
  - @ghds/react@0.8.0

## 0.0.9

### Patch Changes

- Updated dependencies [44bcef4]
  - @ghds/tokens@0.7.0
  - @ghds/react@0.7.0

## 0.0.8

### Patch Changes

- Updated dependencies [d5f9994]
  - @ghds/tokens@0.6.0
  - @ghds/react@0.6.0

## 0.0.7

### Patch Changes

- Updated dependencies [abed772]
  - @ghds/tokens@0.5.0
  - @ghds/react@0.5.0

## 0.0.6

### Patch Changes

- Updated dependencies [498063b]
  - @ghds/tokens@0.4.0
  - @ghds/react@0.4.0

## 0.0.5

### Patch Changes

- Updated dependencies [3afb01f]
  - @ghds/tokens@0.3.0
  - @ghds/react@0.3.0

## 0.0.4

### Patch Changes

- Updated dependencies [a81d243]
  - @ghds/tokens@0.2.0
  - @ghds/react@0.2.0

## 0.0.3

### Patch Changes

- Updated dependencies [75195a7]
  - @ghds/react@0.1.2

## 0.0.2

### Patch Changes

- Updated dependencies [b84efba]
  - @ghds/react@0.1.1

## 0.0.1

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/react@0.1.0
  - @ghds/tokens@0.1.0
