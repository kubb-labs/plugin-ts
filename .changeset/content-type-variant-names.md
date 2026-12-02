---
'@kubb/plugin-ts': minor
'@kubb/plugin-faker': minor
'@kubb/plugin-zod': minor
'@kubb/plugin-valibot': minor
---

Name the declaration of each content type through the resolver. `response.status` and `response.body` take `{ variant }`, such as `{ variant: 'formData' }`, so a `resolver` patch can rename these declarations and a name another declaration already uses gets a number.

The `@kubb/plugin-ts` and `@kubb/plugin-faker` names stay the same. In `@kubb/plugin-zod` and `@kubb/plugin-valibot`, the content type now comes before the `Schema` suffix, as in every other schema name:

```diff
- export const addPetBodySchemaJson = addPetRequestSchema
- export const addPetBodySchema = z.union([addPetBodySchemaJson, addPetBodySchemaXml])
+ export const addPetBodyJsonSchema = addPetRequestSchema
+ export const addPetBodySchema = z.union([addPetBodyJsonSchema, addPetBodyXmlSchema])
```
