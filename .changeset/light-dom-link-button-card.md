---
"@ghds/web-components": minor
"@ghds/website": patch
---

`gh-button` and `gh-card` accept a light-DOM link, so the link is in the static HTML before any JavaScript runs. Crawlers that do not run JavaScript and visitors with JavaScript disabled now get a real link. (GHD-71)

- When a `gh-button`'s only child is an `<a href>`, that anchor is the control. The button renders no inner `<button>` or `<a>` and styles the slotted anchor to fill the button: `<gh-button variant="primary"><a href="/start/">Start</a></gh-button>`. While the button is `disabled`, the anchor gets `aria-disabled="true"` and clicks, middle-clicks and Enter are cancelled once the component has upgraded. Before JavaScript runs, the anchor keeps its `href` and navigates, so leave `href` off it in the HTML if it must never be followed. Like React `Button asChild`, the anchor stays in the tab order so assistive technology can still discover it, and its own `aria-disabled` is restored when the button is enabled again. The new read-only `linkMode` property reports whether the button is a link, and `gh-input` uses it to skip link buttons when it looks for the default button.
- When a `gh-card`'s only element child is an `<a href>`, the anchor covers the whole card. The surface padding moves onto the anchor, and the paper shows the focus ring while the anchor has keyboard focus. Like an `href` card and React `Card asChild`, a link card is interactive by nature: it lifts and changes stroke on hover, and lifts on keyboard focus (not on mouse focus). Any other element child, including a `slot="title"` heading, turns link mode off. The card's `label` becomes the anchor's `aria-label`, unless the anchor has its own.
- Anchors never nest: with a light-DOM anchor, `href` on the host is ignored.
- Both components switch in and out of link mode after render: when the anchor is added or removed, when it gains or loses `href`, and when another child (such as a card title) is added or removed.
- The `href` attribute still works and still renders the anchor in the shadow root.

The website's hero calls to action, home page link cards and language switcher now use light-DOM anchors.
