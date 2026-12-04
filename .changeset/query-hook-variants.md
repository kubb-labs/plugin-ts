---
'@kubb/plugin-react-query': minor
'@kubb/plugin-vue-query': minor
---

Write the suspense and infinite hooks as variants of the query template. A `variant` entry in `exclude`, `include`, or `override` now skips one kind of hook or gives it other options. The variants are `suspenseQuery`, `infiniteQuery`, and `suspenseInfiniteQuery` in `@kubb/plugin-react-query`, and `infiniteQuery` in `@kubb/plugin-vue-query`. The generated hooks and file names stay the same.

```ts
pluginReactQuery({
  hooks: true,
  suspense: {},
  infinite: { queryParam: 'page' },
  exclude: [{ type: 'variant', pattern: '^suspenseInfiniteQuery$' }],
})
```
