---
'@kubb/plugin-ts': patch
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Print the referenced schema for an `additionalProperties` value that is a single-member `allOf`, instead of `unknown`.

```yaml
FlattenedMapSource:
  type: object
  additionalProperties:
    allOf:
      - $ref: '#/components/schemas/TargetOne'
```

now generates `{ [key: string]: TargetOne }` and `z.record(z.string(), targetOneSchema)`.
