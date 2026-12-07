---
'@ghds/react-native': patch
---

Fix the duplicate key warning React logged for seven `Icon`s: search, user, info, heart, eye, sun and moon (GHD-118). Each closes a subpath with a `Z` at the point where it already ends, and the sketch draws that zero-length segment twice with the same path data. `Icon` built each path's key from its data, so the two keys were the same. It now keys the paths by their position, as the React `Icon` does. The icons look the same.
