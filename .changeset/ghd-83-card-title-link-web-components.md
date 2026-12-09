---
'@ghds/web-components': minor
---

`gh-card` can name its link by the title alone (GHD-83). Put the `<a href>` in the `slot="title"` heading, as in `<gh-card><h3 slot="title"><a href="/docs/">Docs</a></h3><p>…</p></gh-card>`. The heading keeps the title styling, the link takes the title colour, and the link's area covers the whole card, so every point of the card follows it, new-tab clicks included. The card hovers, lifts and draws its focus ring as for a wrapping link, and the link is in the static HTML before JavaScript runs. A link that wraps the whole card, which is named by every word on it, still works. For the title link, the card adds a small stylesheet to the document, or to the shadow root it is rendered in, and marks the link with `data-ghds-card-link`. As the link covers the card, the card's other text cannot be selected, and another control in the card needs `position: relative` and a `z-index` to take its own clicks.
