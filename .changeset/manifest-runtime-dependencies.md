---
'@kubb/plugin-axios': patch
'@kubb/plugin-ky': patch
'@kubb/plugin-mcp': patch
'@kubb/plugin-react-query': patch
'@kubb/plugin-swr': patch
'@kubb/plugin-valibot': patch
'@kubb/plugin-vue-query': patch
'@kubb/plugin-zod': patch
---

`kubb add` can install the library the generated code imports, such as `zod` for `@kubb/plugin-zod`, when the project lacks it.

- Each manifest lists that library under `runtimeDependencies`, with a range inside its peer dependency range.
- Needs a `kubb` release that reads `runtimeDependencies`. Older releases ignore the field.

```diff
  {
    "name": "plugin-zod",
+   "runtimeDependencies": { "zod": "^4.0.0" }
  }
```
