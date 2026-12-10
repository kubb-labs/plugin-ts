# Infer TypeScript types from Valibot schemas

Set `inferred` to export a type next to each Valibot schema, so you can skip `@kubb/plugin-ts`.

## Turn on inferred types

With `pluginValibot({ inferred: true })`, each schema gets a type named with the PascalCase schema name plus `SchemaType`:

```typescript [src/gen/valibot/petSchema.ts]
export const petSchema = v.object({ id: v.pipe(v.number(), v.integer()), name: v.string() })

export type PetSchemaType = v.InferOutput<typeof petSchema>
```

To rename the types, see [Prefix inferred types](https://kubb.dev/extensions/kubb-labs/plugin-valibot/guides/customization#prefix-inferred-types). A schema in a circular reference is annotated as `v.GenericSchema`, so its inferred type is `unknown`. Add `@kubb/plugin-ts` for the types of those schemas.

## Type codecs on each side

Kubb writes `v.InferInput<typeof schema>` for request schemas (bodies and params) and `v.InferOutput<typeof schema>` for every other schema. A request takes the caller's value, such as a `Date`, which the schema encodes, and a response returns the converted value. They differ only for a schema that converts, such as a `Date` field or a default.

When a schema prints differently per direction, Kubb also writes an `${name}InputSchema` for request bodies, `$ref`s included, typed as `SlotInputSchemaType = v.InferInput<typeof slotInputSchema>`. See [Encode custom types](https://kubb.dev/extensions/kubb-labs/plugin-valibot/guides/customization#encode-custom-types).

## Options and responses per operation

`inferred` also writes a `ResponsesSchema` per operation, such as `listPetsResponsesSchema = v.object({ '200': listPetsStatus200Schema })`, with its `ListPetsResponsesSchemaType`. An `OptionsSchema` per operation combines `body`, `path`, `query`, and `headers`.

## Type guards

Guards from [`typeGuards`](https://kubb.dev/extensions/kubb-labs/plugin-valibot/options#typeguards) narrow to `v.InferInput`, the value before the schema converts anything.
