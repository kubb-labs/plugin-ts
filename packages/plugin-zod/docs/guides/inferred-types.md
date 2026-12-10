# Infer TypeScript types from Zod schemas

Set `inferred` to export a type next to each Zod schema, so you can skip `@kubb/plugin-ts`.

## Turn on inferred types

With `pluginZod({ inferred: true })`, each schema gets a `z.infer` type named with the PascalCase schema name plus `SchemaType`:

```typescript [src/gen/zod/petSchema.ts]
export const petSchema = z.object({ id: z.int(), name: z.string() })

export type PetSchemaType = z.infer<typeof petSchema>
```

To rename the types, see [Prefix inferred types](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/customization#prefix-inferred-types).

## Type codecs on each side

With `inferred: 'codec'`, Kubb writes `z.input<typeof schema>` for request schemas (bodies and params) and `z.output<typeof schema>` for response schemas. A request takes the domain value, such as a `Date`, and a response returns the decoded value. Clients and query hooks take their operation types from these instead of `@kubb/plugin-ts`. `'direction'` is the deprecated name for `'codec'`.

> [!WARNING]
> With `'codec'`, set `validator: { request: 'zod', params: 'zod' }` in [`@kubb/plugin-fetch`](https://kubb.dev/extensions/kubb-labs/plugin-fetch/options#validator) or [`@kubb/plugin-axios`](https://kubb.dev/extensions/kubb-labs/plugin-axios/options#validator), or the client sends the domain value unencoded.

When a [printer](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#printer) handler returns a different expression per `this.options.direction`, Kubb also writes an `${name}InputSchema` for request bodies, `$ref`s included, typed as `SlotInputSchemaType = z.input<typeof slotInputSchema>`. See [Encode custom types](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/customization#encode-custom-types).

## Response types per status code

`inferred` also writes a `ResponsesSchema` per operation, such as `listPetsResponsesSchema = z.object({ '200': listPetsStatus200Schema })`, with its `ListPetsResponsesSchemaType`. [`@kubb/plugin-fetch`](https://kubb.dev/extensions/kubb-labs/plugin-fetch) and [`@kubb/plugin-axios`](https://kubb.dev/extensions/kubb-labs/plugin-axios) key their `RequestResult` on it when `@kubb/plugin-ts` is absent.

## Type guards

Guards from [`typeGuards`](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#typeguards) (Zod 4.6 or later) narrow to `z.input`, the value before defaults and transforms run. Call `parse` for the output type, such as `PetSchemaType`. With [`mini: true`](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#mini), the guards call `z.validate` and `z.parse`.
