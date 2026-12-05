---
'@kubb/plugin-msw': minor
---

Add `handler.responseName(node, statusCode)` to `resolverMsw`. It names the helper that builds the response of one status code, such as `getPetHandlerResponse200`, so a `resolver` patch can rename it. The default names stay the same.

```ts
pluginMsw({
  resolver: {
    handler: {
      responseName(node, statusCode) {
        return `${node.operationId}Reply${statusCode}`
      },
    },
  },
})
```
