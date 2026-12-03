---
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Keep `oneOf` members that only list `required` keys open. Such a member checks which keys are present, not the shape of the value, so the strict member rejected every other key. A `not` over "some field set, but not exactly one", which protobuf converters write for a oneof of more than four fields, then rejected valid values such as `{ id: 'x', a: 'y' }`. A value must still have the keys of exactly one member: plugin-zod checks the keys in a `refine`, and plugin-valibot uses its `'xor'` check.

```yaml
oneOf:
  - required: [a]
  - required: [b]
```

```diff
- z.union([z.strictObject({ a: z.unknown() }), z.strictObject({ b: z.unknown() })])
+ z.union([z.looseObject({ a: z.unknown() }), z.looseObject({ b: z.unknown() })]).refine((value) => [['a'], ['b']].filter((keys) => keys.every((key) => key in value)).length === 1, { message: "Value must match exactly one schema" })
```
