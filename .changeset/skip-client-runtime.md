---
'@kubb/plugin-client': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-ky': minor
'@kubb/plugin-react-query': patch
'@kubb/plugin-vue-query': patch
'@kubb/plugin-swr': patch
'@kubb/plugin-mcp': patch
---

`pluginFetch`, `pluginAxios`, and `pluginKy` take `runtime: false`, which skips writing `.kubb/` when `importPath` provides the runtime. Several configs can then share one client without each writing its own copy. The spec's `servers` and `securitySchemes` go to `spec.ts` in the output folder.
