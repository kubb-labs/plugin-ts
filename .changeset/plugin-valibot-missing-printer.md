---
'@kubb/plugin-valibot': patch
---

The Valibot templates now throw a clear error that names the plugin when the plugin has no printer, instead of failing on `undefined`. This prepares for the Kubb version in which `ctx.printer` can be `undefined`. The generated code is the same.
