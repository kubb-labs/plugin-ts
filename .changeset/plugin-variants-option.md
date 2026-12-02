---
'@kubb/plugin-ts': minor
'@kubb/plugin-zod': minor
'@kubb/plugin-valibot': minor
'@kubb/plugin-faker': minor
'@kubb/plugin-msw': minor
'@kubb/plugin-mcp': minor
'@kubb/plugin-cypress': minor
'@kubb/plugin-client': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
'@kubb/plugin-react-query': minor
'@kubb/plugin-vue-query': minor
'@kubb/plugin-swr': minor
---

Add the `variants` option. Each entry matches operations or schemas like `override`, and names extra variants the plugin writes for them, each with its own options.

```ts
pluginTs({
  variants: [{ type: 'tag', pattern: 'admin', variants: { legacy: { options: { output: { path: 'legacy' } } } } }],
})
```
