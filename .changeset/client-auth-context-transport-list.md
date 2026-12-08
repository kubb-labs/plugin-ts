---
'@kubb/plugin-client': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
---

- The `auth` callback gets the call as its second argument: the operation's URL template, the method, and the abort signal. A token refresh can now stop when the call does.
- `transport` takes a list. The transports run in order, each one's `next` is the transport after it, and the last one's is the client's own send.

```typescript
const api = createFetch({
  auth: async (_auth, { signal }) => (await tokens.get({ signal })).accessToken,
  transport: [timing, refreshOn401],
})
```
