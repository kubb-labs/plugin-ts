---
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Close a `prefixItems` tuple when `maxItems` matches its length, so the schema infers a closed tuple like the TypeScript type. Zod rejects extra items. Valibot removes them during parsing. The fix comes from `@kubb/adapter-oas`.

```diff
- export const coordinateSchema = z.tuple([z.number(), z.number()], z.unknown())
+ export const coordinateSchema = z.tuple([z.number(), z.number()])
```
