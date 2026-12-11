---
'@kubb/plugin-client': minor
---

A client made with `extend()` now follows its parent's config. It keeps only its own overrides and merges them over the parent's current config on each request, so a later `setConfig` on the parent, such as a `baseURL` or `auth` set at startup or after login, reaches the child. `getConfig()` on the child returns the merged config, and its `setConfig()` changes only the child. Use `createClient()` for a copy that does not follow the parent.
