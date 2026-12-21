# @ghds/website

## 0.1.15

### Patch Changes

- Updated dependencies [cde5ca0]
- Updated dependencies [b0b3f5a]
- Updated dependencies [fca27b4]
- Updated dependencies [dd467cb]
- Updated dependencies [45d950d]
- Updated dependencies [29633e0]
- Updated dependencies [a3bf12a]
- Updated dependencies [138342d]
- Updated dependencies [0fb8ad1]
- Updated dependencies [b198a32]
- Updated dependencies [da8bed5]
- Updated dependencies [a8fa64c]
- Updated dependencies [eb446f5]
- Updated dependencies [ec49f27]
- Updated dependencies [486cf68]
- Updated dependencies [d282603]
- Updated dependencies [1529779]
- Updated dependencies [6e5d732]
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
  - @ghds/react@0.15.1
  - @ghds/web-components@0.17.0
  - @ghds/tokens@0.20.0

## 0.1.14

### Patch Changes

- cfccc3f: Document high contrast mode on the en and ko accessibility pages (GHD-137).
- 19356a6: Document how to name a Modal without a title on the en and ko pages (GHD-138).
- Updated dependencies [cfccc3f]
- Updated dependencies [f9f8bad]
- Updated dependencies [cfccc3f]
- Updated dependencies [19356a6]
- Updated dependencies [19356a6]
- Updated dependencies [5e22a0a]
- Updated dependencies [f27a1dd]
- Updated dependencies [06b2f9f]
- Updated dependencies [4252690]
- Updated dependencies [c083431]
- Updated dependencies [bddaac9]
- Updated dependencies [3b7c7e6]
- Updated dependencies [4cdefe3]
- Updated dependencies [3316df1]
- Updated dependencies [b19a5aa]
- Updated dependencies [264e873]
- Updated dependencies [2d2162d]
- Updated dependencies [6fc93bb]
  - @ghds/react@0.15.0
  - @ghds/tokens@0.19.0
  - @ghds/web-components@0.16.0

## 0.1.13

### Patch Changes

- 103c6ff: Document how to name Progress bars and Resizable handles on the en and ko pages, and name the handles in the demos (GHD-107).
- 98faf80: Update the Web Components accessibility notes on the en and ko FormField pages (GHD-109).
- 6ab3069: Document how `disabled` on `gh-input-group` reaches the slotted input on the en and ko pages (GHD-111).
- 4c42993: The home page cards name their links by the card title alone (GHD-83), and the Card page documents title links.
- 0c120ed: Korean component pages show Korean column headers in the props, state and keyboard tables, Korean state values ("구현됨" / "구현되지 않음") and Korean Do / Don't labels (GHD-90). English pages are unchanged.
- 98b992d: Document the Alert dismiss label on the en and ko Alert pages; the ko code examples pass a Korean label (GHD-92).
- Updated dependencies [103c6ff]
- Updated dependencies [103c6ff]
- Updated dependencies [98faf80]
- Updated dependencies [31d564f]
- Updated dependencies [8c5ec2f]
- Updated dependencies [5331e08]
- Updated dependencies [6ab3069]
- Updated dependencies [1b98c62]
- Updated dependencies [ff897e1]
- Updated dependencies [3ee8f18]
- Updated dependencies [3ee8f18]
- Updated dependencies [cddbee8]
- Updated dependencies [c381b0e]
- Updated dependencies [a72d34e]
- Updated dependencies [8651bbe]
- Updated dependencies [4933c77]
- Updated dependencies [50e46f5]
- Updated dependencies [6b216d8]
- Updated dependencies [6b216d8]
- Updated dependencies [689e90b]
- Updated dependencies [13c1f28]
- Updated dependencies [2f824e8]
- Updated dependencies [98f683d]
- Updated dependencies [4c42993]
- Updated dependencies [4c42993]
- Updated dependencies [30a42bc]
- Updated dependencies [30a42bc]
- Updated dependencies [98b992d]
- Updated dependencies [98b992d]
  - @ghds/react@0.14.0
  - @ghds/web-components@0.15.0
  - @ghds/tokens@0.18.0

## 0.1.12

### Patch Changes

- Updated dependencies [1cc5989]
- Updated dependencies [cddd9cb]
- Updated dependencies [8a445bc]
  - @ghds/react@0.13.3
  - @ghds/web-components@0.14.3
  - @ghds/tokens@0.17.0

## 0.1.11

### Patch Changes

- Updated dependencies [2305102]
- Updated dependencies [9c9260a]
- Updated dependencies [0bc92fa]
  - @ghds/react@0.13.2
  - @ghds/tokens@0.16.0
  - @ghds/web-components@0.14.2

## 0.1.10

### Patch Changes

- f93c789: Checkbox: an indeterminate box now uses the checked palette, as native checkboxes do (GHD-97). The fill and outline were picked from `checked` alone, so an indeterminate box that was not checked drew its white minus mark (`comp.checkbox.mark`) on the white unchecked fill (1:1) in the light theme and looked unchecked.

  `Checkbox` (React and React Native) and `gh-checkbox` now fill an indeterminate box with `comp.checkbox.bg.checked.*` (default, hover and disabled) and outline it with `comp.checkbox.stroke.checked`. The mark keeps at least 3:1 against that fill in both themes, which the token contrast validation checks. `gh-checkbox` also paints the inside of its box with that fill in every state, as React does; it used to draw only a thin line in the fill colour and leave the box transparent, so the mark sat on the page behind it. The value a press or click emits is unchanged: it is still the toggled `checked` value. The website Checkbox page describes the indeterminate fill.

- 5e82af9: Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The token changes (`comp.switch.thumb.color.default` re-pointed, new `comp.switch.thumb.color.checked`) ship separately as an `@ghds/tokens` minor.

  `Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.

  `gh-switch` now fills its track with the track colour instead of drawing only a thin outline in it, so the thumb sits on `comp.switch.bg.on` / `comp.switch.bg.off` as it does in React and React Native, not on the page behind the switch.

- Updated dependencies [f93c789]
- Updated dependencies [5e82af9]
- Updated dependencies [5127aac]
  - @ghds/react@0.13.1
  - @ghds/web-components@0.14.1
  - @ghds/tokens@0.15.0

## 0.1.9

### Patch Changes

- c14433a: Add the "코드 예시" section to every Korean component page that has a "Code examples" section in English, placed between Props API and the live demo, with Korean code comments. Stray snippets after the Korean live demos are folded into the new section.
- 3cb6613: Stop doc pages from scrolling sideways on a 375px phone screen (GHD-69). Every table (token tables, props/state/keyboard tables, and Markdown tables in MDX) now sits in its own focusable horizontal scroll container, exposed as a named region for screen readers, the theme playground snippet scrolls inside its box, and long inline code in prose can wrap.
- 0129908: `gh-button` and `gh-card` accept a light-DOM link, so the link is in the static HTML before any JavaScript runs. Crawlers that do not run JavaScript and visitors with JavaScript disabled now get a real link. (GHD-71)

  - When a `gh-button`'s only child is an `<a href>`, that anchor is the control. The button renders no inner `<button>` or `<a>` and styles the slotted anchor to fill the button: `<gh-button variant="primary"><a href="/start/">Start</a></gh-button>`. While the button is `disabled`, the anchor gets `aria-disabled="true"` and clicks, middle-clicks and Enter are cancelled once the component has upgraded. Before JavaScript runs, the anchor keeps its `href` and navigates, so leave `href` off it in the HTML if it must never be followed. Like React `Button asChild`, the anchor stays in the tab order so assistive technology can still discover it, and its own `aria-disabled` is restored when the button is enabled again. The new read-only `linkMode` property reports whether the button is a link, and `gh-input` uses it to skip link buttons when it looks for the default button.
  - When a `gh-card`'s only element child is an `<a href>`, the anchor covers the whole card. The surface padding moves onto the anchor, and the paper shows the focus ring while the anchor has keyboard focus. Like an `href` card and React `Card asChild`, a link card is interactive by nature: it lifts and changes stroke on hover, and lifts on keyboard focus (not on mouse focus). Any other element child, including a `slot="title"` heading, turns link mode off. The card's `label` becomes the anchor's `aria-label`, unless the anchor has its own.
  - Anchors never nest: when any child is an `<a href>`, even next to other content, `href` on the host is ignored and neither component renders its own `<a>` (or, for `gh-button`, `<button>`) around it. Only a sole-child anchor fills the button or card. A disabled `gh-button` marks and blocks that anchor either way.
  - Both components switch in and out of link mode after render: when the anchor is added or removed, when it gains or loses `href`, when another child (such as a card title) is added or removed, and when they are reattached after any of these changed while detached. A card that enters link mode while its anchor has keyboard focus moves the focus ring onto the paper at once.
  - A tilted `sticky` or `lined` link card (light-DOM anchor or `href`) now lifts on keyboard focus, as it does on hover; the resting tilt used to override the lift.
  - The `href` attribute still works and still renders the anchor in the shadow root.

  The website's hero calls to action, home page link cards and language switcher now use light-DOM anchors. Home page cards are no longer stretched to the grid row, so the area that lifts on hover is exactly the area that follows the link.

- 12b705b: The site layout normalizes the current path and header link hrefs with a linear trailing-slash scan instead of the `/\/+$/` regex, which backtracked quadratically on long runs of `/` (GHD-73).
- Updated dependencies [a64412b]
- Updated dependencies [e901948]
- Updated dependencies [0d04531]
- Updated dependencies [0129908]
- Updated dependencies [ba6ad96]
- Updated dependencies [12b705b]
- Updated dependencies [fbba34b]
- Updated dependencies [873057a]
  - @ghds/react@0.13.0
  - @ghds/web-components@0.14.0
  - @ghds/tokens@0.14.1

## 0.1.8

### Patch Changes

- Updated dependencies [13f9579]
- Updated dependencies [880859e]
- Updated dependencies [a0b4995]
- Updated dependencies [9f5a7a4]
- Updated dependencies [ec2a4d3]
  - @ghds/web-components@0.13.2
  - @ghds/react@0.12.2

## 0.1.7

### Patch Changes

- Updated dependencies [6c1bb17]
  - @ghds/web-components@0.13.1
  - @ghds/react@0.12.1

## 0.1.6

### Patch Changes

- Updated dependencies [6ab729e]
- Updated dependencies [d0fff31]
- Updated dependencies [5ca3dfb]
- Updated dependencies [cafe23f]
- Updated dependencies [0cc64ad]
- Updated dependencies [757a223]
- Updated dependencies [e822797]
- Updated dependencies [d41bf89]
- Updated dependencies [d41bf89]
- Updated dependencies [cc5c813]
- Updated dependencies [79e9d67]
- Updated dependencies [af438a6]
- Updated dependencies [0f7af1b]
- Updated dependencies [7c09319]
- Updated dependencies [17acaa6]
- Updated dependencies [ea550ec]
- Updated dependencies [3a7e450]
- Updated dependencies [d20f108]
- Updated dependencies [d86ea8b]
- Updated dependencies [784ecf8]
- Updated dependencies [6df46e1]
- Updated dependencies [e226ae8]
  - @ghds/react@0.12.0
  - @ghds/tokens@0.14.0
  - @ghds/web-components@0.13.0

## 0.1.5

### Patch Changes

- Updated dependencies [01568b1]
- Updated dependencies [cb3aa2d]
- Updated dependencies [857d720]
- Updated dependencies [d5d6b04]
  - @ghds/tokens@0.13.0
  - @ghds/react@0.11.0
  - @ghds/web-components@0.12.0

## 0.1.4

### Patch Changes

- Updated dependencies [76a586b]
  - @ghds/tokens@0.12.1
  - @ghds/react@0.10.2
  - @ghds/web-components@0.11.2

## 0.1.3

### Patch Changes

- Updated dependencies [700860c]
  - @ghds/tokens@0.12.0
  - @ghds/react@0.10.1
  - @ghds/web-components@0.11.1

## 0.1.2

### Patch Changes

- Updated dependencies [883cc94]
- Updated dependencies [9574a3c]
  - @ghds/web-components@0.11.0

## 0.1.1

### Patch Changes

- Updated dependencies [a44abd9]
- Updated dependencies [46d80a2]
- Updated dependencies [93ff3be]
- Updated dependencies [e954117]
  - @ghds/tokens@0.11.0
  - @ghds/react@0.10.0
  - @ghds/web-components@0.10.0

## 0.1.0

### Minor Changes

- ad5e17c: Add Korean/English internationalization with full content parity.

  - Astro i18n config: `en` (default) + `ko` locales, `prefixDefaultLocale` routing
  - UI string dictionary for nav, theme toggle, footer (en/ko)
  - Locale-aware `withBase` path helper (auto-detects active locale)
  - Localized nav labels and summaries
  - Language switcher (EN ↔ KO) in the site header
  - Dynamic `<html lang>` and locale-aware theme toggle labels
  - All 41 pages moved to `src/pages/en/` with adjusted import paths
  - All 41 pages translated to Korean in `src/pages/ko/` (해요체 tone)
  - Root redirect to `/en/`

### Patch Changes

- Updated dependencies [3d608b5]
- Updated dependencies [237ebd8]
  - @ghds/tokens@0.10.0
  - @ghds/react@0.9.1
  - @ghds/web-components@0.9.1

## 0.0.12

### Patch Changes

- Updated dependencies [3d65d0f]
- Updated dependencies [ae0ab87]
- Updated dependencies [4caa4bd]
  - @ghds/react@0.9.0
  - @ghds/tokens@0.9.0
  - @ghds/web-components@0.9.0

## 0.0.11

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
  - @ghds/web-components@0.8.0

## 0.0.10

### Patch Changes

- Updated dependencies [44bcef4]
  - @ghds/tokens@0.7.0
  - @ghds/react@0.7.0
  - @ghds/web-components@0.7.0

## 0.0.9

### Patch Changes

- Updated dependencies [d5f9994]
  - @ghds/tokens@0.6.0
  - @ghds/react@0.6.0
  - @ghds/web-components@0.6.0

## 0.0.8

### Patch Changes

- Updated dependencies [abed772]
  - @ghds/tokens@0.5.0
  - @ghds/react@0.5.0
  - @ghds/web-components@0.5.0

## 0.0.7

### Patch Changes

- Updated dependencies [498063b]
  - @ghds/tokens@0.4.0
  - @ghds/react@0.4.0
  - @ghds/web-components@0.4.0

## 0.0.6

### Patch Changes

- Updated dependencies [3afb01f]
  - @ghds/tokens@0.3.0
  - @ghds/react@0.3.0
  - @ghds/web-components@0.3.0

## 0.0.5

### Patch Changes

- Updated dependencies [e127779]
  - @ghds/web-components@0.2.0

## 0.0.4

### Patch Changes

- Updated dependencies [a81d243]
  - @ghds/tokens@0.2.0
  - @ghds/react@0.2.0
  - @ghds/web-components@0.1.2

## 0.0.3

### Patch Changes

- Updated dependencies [75195a7]
  - @ghds/react@0.1.2
  - @ghds/web-components@0.1.1

## 0.0.2

### Patch Changes

- Updated dependencies [b84efba]
  - @ghds/react@0.1.1

## 0.0.1

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [008f148]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/react@0.1.0
  - @ghds/tokens@0.1.0
  - @ghds/web-components@0.1.0
