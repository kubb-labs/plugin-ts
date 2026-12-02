---
'@kubb/plugin-ts': minor
'@kubb/plugin-faker': minor
'@kubb/plugin-zod': minor
'@kubb/plugin-valibot': minor
---

Name the declaration of each content type through the resolver. `response.status` and `response.body` take `{ variant }`, such as `{ variant: 'formData' }`, so a `resolver` patch can rename these declarations and a name another declaration already uses gets a number. The generated names stay the same.

```ts
pluginTs({
  resolver: {
    response: {
      body(node, { variant } = {}) {
        return variant ? `${node.operationId}_${variant}_Body` : `${node.operationId}_Body`
      },
    },
  },
})
```
