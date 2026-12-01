---
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Close a `prefixItems` tuple when `maxItems` matches its length, so the schema rejects extra items like the TypeScript type.

```diff
- export const coordinateSchema = z.tuple([z.number(), z.number()], z.unknown())
+ export const coordinateSchema = z.tuple([z.number(), z.number()])
```
