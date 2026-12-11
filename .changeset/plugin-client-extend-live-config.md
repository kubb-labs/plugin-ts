---
'@kubb/plugin-client': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
---

A client made with `extend()` now follows its parent's config. It keeps only its own overrides and merges them over the parent's current config on each request. A `baseURL` or `auth` that the app sets on the parent later, at startup or after login, now reaches the child. `getConfig()` on the child returns the merged config, and the child's `setConfig()` changes only the child. An override set to `undefined`, in `extend()` or in the child's `setConfig()`, is left out, so the child inherits that key. The child's `getConfig()` returns a new object on each call, so change the child with `setConfig()`, not through that object. For every client, `setConfig()` now matches header names case-insensitively, and the later spelling wins. Use `createClient()` for a copy that does not follow the parent. Regenerate to get the new `.kubb/core.ts`.

```ts
export const uploads = client.extend({ validate: { response: false } })

client.setConfig({ baseURL: 'https://api.example.com', auth: () => getAccessToken() })

uploads.getConfig().baseURL // 'https://api.example.com'
```
