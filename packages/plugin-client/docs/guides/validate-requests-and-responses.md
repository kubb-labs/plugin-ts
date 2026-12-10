# Validate requests and responses

Pass Zod schemas from `@kubb/plugin-zod` to your client and run them there. For Valibot, use `pluginValibot()` and `'valibot'` instead.

::steps{level="2"}

## Pass the schemas

Set [`validator`](https://kubb.dev/extensions/kubb-labs/plugin-client/options#validator) and add `pluginZod()`, or generation stops with an error.

```typescript
plugins: [pluginTs(), pluginZod(), pluginClient({ importPath: '../../../client', validator: 'zod' })]
```

| `validator`                      | Keys on `config.validator`            |
| -------------------------------- | ------------------------------------- |
| `'zod'` or `{ response: 'zod' }` | `response`, `error`                   |
| `{ request: 'zod' }`             | `request`                             |
| `{ params: 'zod' }`              | `path`, `query`, `headers`, `cookies` |

A per-call `validator` merges over the generated one per key, so `{ request }` keeps the generated response schema. A per-call `error` replaces the whole error map.

## Run them in your client

Run each schema with `~standard.validate`, the [Standard Schema](https://standardschema.dev) method Zod implements:

```typescript [src/client.ts]
type Result = { value: unknown; issues?: undefined } | { issues: ReadonlyArray<unknown> }
type Schema = { '~standard': { validate: (value: unknown) => Result | Promise<Result> } }

export type RequestConfig = {
  // ...
  validator?: { request?: Schema; response?: Schema; error?: Schema | Record<string, Schema> }
}

// inside client(), after reading the body
const result = await config.validator?.response?.['~standard'].validate(body)
if (result && 'issues' in result && result.issues) throw new Error('Response validation failed')
const validatedBody = result && 'value' in result ? result.value : body // return as `data`, so transforms apply
```

`error` is keyed by status, such as `{ 404: schema, '5xx': schema, default: schema }`. Try the exact status, then its range, then `default`, and skip validation when none matches.

## Validate params

With `validator: { params: 'zod' }`:

1. Add `path`, `query`, `headers`, and `cookies` to `validator` on `RequestConfig`.
2. Run each on `config.path`, `config.query`, `config.headers`, or `config.cookies` before you build the URL and headers.
3. Send the values they return. The path and query schemas strip keys the spec does not declare.
4. Export `toHeadersStandardSchema`, copied from `@kubb/plugin-client/templates/standardSchema.ts`.

> [!WARNING]
> A `toHeadersStandardSchema` that returns the schema unchanged strips undeclared headers, such as an `Authorization` header your client adds. The template keeps them and matches declared headers in any casing.

::
