---
'@ghds/react-native': minor
---

The `Toaster` is no longer modal, like the React and Web Components toasters (GHD-124). It rendered the toasts in a transparent react-native `Modal`, which covers the app. On the web, while a toast was shown, the focus moved to its Dismiss button and could not leave the toast, every click on the page hit the overlay, and screen readers ignored the page. On iOS and Android a `Modal` also takes the touches outside its content.

The toasts now sit in a region at the top or bottom edge that lets touches and clicks outside a toast through to the app, and the focus stays where it was. On the web the region is fixed to the viewport, above the page (`comp.toast.zIndex`). On iOS and Android it is positioned absolutely in the view that holds the `Toaster`.

**Migration**

- Mount the `Toaster` as the last child of the app's root view; on iOS and Android, keep that view inside the safe-area insets. Before, the `Modal` covered the screen wherever the `Toaster` was mounted.
  - iOS and Android: mounted inside a smaller view, the toasts now show at that view's edge. The region does not add the safe-area insets itself; on Android the `Modal` kept clear of the system bars.
  - Web: mounted inside a `ScrollView` or another view with a transform, the region is fixed to that view instead of the browser viewport.
  - Before: `<Toaster />` anywhere in the tree
  - After, on iOS and Android: `<SafeAreaView style={{ flex: 1 }}><View style={{ flex: 1 }}>{app}<Toaster /></View></SafeAreaView>`, with the `SafeAreaView` of `react-native-safe-area-context`. The inner view matters: the region is positioned against the edge of its parent, so the `SafeAreaView`'s inset padding does not move it. On the web the region is fixed to the browser viewport whatever its parent's padding, and, like the React toaster, does not add `env(safe-area-inset-*)`.
- A toast is now drawn under an open `Modal`, where before it showed above it.
