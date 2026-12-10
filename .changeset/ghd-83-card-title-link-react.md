---
'@ghds/react': minor
---

New `CardLink` export from `@ghds/react/card`: a card link named by its title alone (GHD-83), like a `gh-card` whose title holds its link. Put it in the card's heading, as in `<Card><h3><CardLink href="/docs">Docs</CardLink></h3><p>…</p></Card>`. Its area covers the whole card, so every point of the card follows the link, new-tab clicks included, and the card hovers, lifts and draws its focus ring as an `asChild` card does. `asChild`, which names the link by every word on the card, still works. As the link covers the card, the card's other text cannot be selected, and another control in the card needs `position: relative` and a `z-index` to take its own clicks.
