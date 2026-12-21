---
'@ghds/react': patch
---

`Spinner`, `Skeleton`, `Progress` and the `Toaster` enter motion follow the reduced motion setting while they are on screen. Turning it on stops a running spinner, pulse or sweep and drops the toast transition, and turning it off brings them back. They used to read the setting only when they started.
