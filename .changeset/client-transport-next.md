---
'@kubb/plugin-client': minor
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
---

A client is now easier to extend from your own code, such as to get a new token on a 401 and send the call again.

- A `transport` gets the client's own send as its second argument, `next`. It always resolves to a `TransportResult`, so one transport works with `createFetch`, `createAxios`, and `createKy`.
- `interceptors` in the client config takes the `request`, `response`, and `error` handlers in order. They run before the handlers added with `use()`, and `createClient` copies them.
- `baseURL` and each value in `headers` can be a function. The client calls it on every request, and a header function may be async.

```typescript
const api = createFetch({
  baseURL: () => session.apiUrl,
  headers: { 'X-Tenant': () => session.tenant },
  transport: async (request, next) => {
    const sent = await next(request)
    if (sent.webResponse.status !== 401) return sent
    await tokens.refresh()
    return next({ ...request, headers: { ...request.headers, Authorization: `Bearer ${tokens.accessToken}` } })
  },
})
```

`defaultTransport`, `createAxiosTransport`, and `createKyTransport` are now typed as the new `Send`, a transport without `next`. Code that passes a function typed `Transport` as `defaultTransport` to `createClientCore` types it as `Send` instead.
