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

`kubb add`, `kubb init`, and `kubb update` install the library the generated code imports, such as `zod` for `@kubb/plugin-zod`, when the project's `package.json` lacks it.

- Update `kubb` to get this. Older releases install nothing extra.

```diff
  "dependencies": {
+   "zod": "^4.0.0"
  }
```
