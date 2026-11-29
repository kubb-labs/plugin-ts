---
'@kubb/plugin-faker': patch
'@kubb/plugin-ts': patch
'@kubb/plugin-valibot': patch
'@kubb/plugin-zod': patch
---

When a plugin has no printer, its templates now throw an error that names the plugin. The generated code is the same.
