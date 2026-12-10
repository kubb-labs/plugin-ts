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

`pluginFetch`, `pluginAxios`, and `pluginKy` no longer write `.kubb/` when `importPath` is set, so configs that share one client module do not each write a copy. Set `runtime: true` on the config whose `.kubb/` your module re-exports. The spec's `servers` and `securitySchemes` go to `spec.ts` in the output folder.
