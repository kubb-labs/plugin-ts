# Customize generated schemas

Prefix inferred types, change Valibot calls, and encode custom request types through `pluginValibot()` in your [Valibot plugin configuration](https://kubb.dev/extensions/kubb-labs/plugin-valibot#example).

## Prefix inferred types

Turn on `inferred` and override `resolver.schema.typeName`, which receives the schema name, such as `Pet`:

```typescript [kubb.config.ts]
pluginValibot({
  inferred: true,
  resolver: { schema: { typeName: (name) => 'Api' + name } },
})
```

`PetSchemaType` becomes `ApiPet`, and the schema constant stays `petSchema`.

## Use numbers for int64 fields

Replace the `bigint` printer handler:

```typescript [kubb.config.ts]
pluginValibot({ printer: { nodes: { bigint: () => 'v.pipe(v.number(), v.integer())' } } })
```

The default `id` pipe, which converts to `bigint` with `v.toBigint()` and checks the `int64` range, becomes `v.pipe(v.number(), v.integer())`. To change the TypeScript type as well, set [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter.

## Remove descriptions

A schema's `title`, `description`, and `examples` print as `v.title()`, `v.description()`, and `v.metadata({ examples })`, and the description also as JSDoc above the schema const. Pass the [description-removal macro](https://kubb.dev/extensions/kubb-labs/plugin-ts/guides/customization#remove-descriptions) to `pluginValibot({ macros: [dropDescriptions] })` to drop the `v.description()` calls. A `$ref` to a described component keeps its `v.description()` call, because a macro does not visit a `$ref` target.

## Encode custom types

A printer handler that reads `this.options.direction` decodes response values and encodes request values. This example maps ISO times to `Temporal.PlainTime`.

::steps{level="3"}

### Write a direction-aware handler

Return one expression for `'encode'` (request bodies and parameters) and another for `'decode'` (responses).

```typescript [kubb.config.ts]
pluginValibot({
  inferred: true,
  printer: {
    nodes: {
      time() {
        return this.options.direction === 'encode'
          ? 'v.pipe(v.instance(Temporal.PlainTime), v.transform((value) => value.toString()))'
          : 'v.pipe(v.string(), v.isoTime(), v.transform((value) => Temporal.PlainTime.from(value)))'
      },
    },
  },
})
```

The formats `time`, `date`, and `date-time` use the `time`, `date`, and `datetime` handlers.

### Provide Temporal

The generated files use the global `Temporal`. Where the runtime has none, load a polyfill, such as `temporal-polyfill/global`, before the schemas run.

::
