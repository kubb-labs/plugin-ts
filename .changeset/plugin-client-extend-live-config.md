---
'@kubb/plugin-client': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
---

`extend()` now follows the parent's config. The child keeps only its own overrides and merges them over the parent's current config on each request, so a `baseURL` or `auth` set on the parent later reaches the child. The child's `setConfig()` changes only the child, and a key set to `undefined` falls back to the parent. Use `createClient()` for a copy that does not follow the parent.

`setConfig()` now matches header names case-insensitively, and the later spelling wins. Regenerate to get the new `.kubb/core.ts`.

```ts
export const uploads = client.extend({ validate: { response: false } })

client.setConfig({ baseURL: 'https://api.example.com', auth: () => getAccessToken() })

uploads.getConfig().baseURL // 'https://api.example.com'
```
