---
'@ghds/react-native': minor
---

The `Toaster` is no longer modal, like the React and Web Components toasters (GHD-124). It rendered the toasts in a transparent react-native `Modal`, which covers the app. On the web, while a toast was shown, the focus moved to its Dismiss button and could not leave the toast, every click on the page hit the overlay, and screen readers ignored the page. On iOS and Android a `Modal` also takes the touches outside its content.

The toasts now sit in a region at the top or bottom edge that lets touches and clicks outside a toast through to the app, and the focus stays where it was. On the web the region is fixed to the viewport, above the page (`comp.toast.zIndex`). On iOS and Android it is positioned absolutely in the view that holds the `Toaster`.

**Migration**

- iOS and Android: mount the `Toaster` as the last child of the app's root view, so its region covers the screen. Mounted inside a smaller view, the toasts now show at that view's edge.
  - Before: `<Toaster />` anywhere in the tree
  - After: `<View style={{ flex: 1 }}>{app}<Toaster /></View>`
- A toast is now drawn under an open `Modal`, where before it showed above it.
