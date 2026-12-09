---
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Check the key of a single-member `oneOf` such as `oneOf: [{ required: [toString] }]` as an own key. Every object inherits `toString`, so the generated object schema accepted `{}`. An `allOf` that builds on such a `oneOf` now intersects it instead of extending it, so the check still runs.
