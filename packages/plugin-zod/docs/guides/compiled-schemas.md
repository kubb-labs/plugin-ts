# Compile Zod schemas

Set `compile` to wrap generated schemas in `z.compile(...)` for faster validation, and see which schemas stay on the interpreter. Needs Zod 4.5 or later.

## Turn on compile

With `true`, a part that cannot be compiled falls back to the interpreter. With `{ strict: true }`, Zod throws for it instead, except in the [schemas that stay uncompiled](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/compiled-schemas#schemas-that-stay-uncompiled), which Kubb does not wrap.

::code-group

```typescript [kubb.config.ts]
import { pluginZod } from '@kubb/plugin-zod'

pluginZod({ compile: true })
```

```typescript [src/gen/zod/petSchema.ts]
export const petSchema = z.compile(
  z.object({
    id: z.int(),
    name: z.string(),
  }),
)
```

::

## Schemas that stay uncompiled

Kubb leaves these schemas without `z.compile(...)`:

- Schemas with circular references (`z.lazy`).
- Bare `$ref` response aliases. An alias that adds its own runtime metadata with `meta: 'schema'`, such as `petSchema.describe('A pet')`, is compiled.
- With `strict: true`, a `z.coerce` or `z.xor` schema, a union with such a member, and a schema that reaches a circular one through a `$ref`, so the module loads without a `ZodCompileUnsupportedError`.

## Coerced and int64 fields

`format: int64` schemas typed as `bigint`, the adapter default, are always coerced. Other schemas are coerced only when [`coercion`](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/coercion) covers them.

- An object or array with a coerced field is still compiled. Zod runs that field on its interpreter.
- To compile an `int64` schema, set [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter.

For every option value, see [`compile`](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#compile).
