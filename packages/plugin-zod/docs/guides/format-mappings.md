# Zod validators for OpenAPI formats

The Zod v4 call Kubb writes for each OpenAPI type, format, and keyword.

With [`mini: true`](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#mini), chained checks move into `.check(...)`, such as `.check(z.minimum(…), z.maximum(…))` for `.min(…).max(…)`, and a pipe becomes `z.pipe(...)`.

## Integers

| Type and format                                          | Zod                                 | Notes                                                                                                              |
| -------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `integer`                                                | `z.int()`                           | Coerced with [`coercion.numbers`](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/coercion#coerce-numbers) |
| `integer`, `format: int32` / `uint32`                    | `z.int32()` / `z.uint32()`          |                                                                                                                    |
| `integer`, `format: int8` / `int16` / `uint8` / `uint16` | `z.int().min(…).max(…)`             | No Zod schema exists, so it prints bounds                                                                          |
| `integer`, `format: int64` / `uint64`                    | `z.coerce.bigint().pipe(z.int64())` | Converts the JSON number, then `z.int64()` or `z.uint64()` checks the range                                        |
| `string`, `format: int32` / `int64`                      | `z.string().regex(/^-?\d+$/)`       | An integer sent as a JSON string. `uint64` uses `/^\d+$/`. A `pattern` in the spec wins.                           |

With [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter, `format: int64` prints `z.int()`.

## Strings

| Type and format                                                                        | Zod                                  | Notes                                                                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| `format: email` / `hostname` / `ipv4` / `ipv6` / `base64url` / `jwt` / `ulid` / `iban` | Same-named call, such as `z.email()` |                                                                                        |
| `format: uuid`                                                                         | `z.uuid()` or `z.guid()`             | Set by [`guidType`](https://kubb.dev/extensions/kubb-labs/plugin-zod/options#guidtype) |
| `format: uri` / `url`                                                                  | `z.url()`                            |                                                                                        |
| `format: byte` / `base64`                                                              | `z.base64()`                         |                                                                                        |
| `contentEncoding: base64` / `base64url`                                                | `z.base64()` / `z.base64url()`       | Other encodings stay `z.string()`                                                      |
| `format: binary`                                                                       | `z.instanceof(Blob)`                 |                                                                                        |
| `format: duration`                                                                     | `z.iso.duration()`                   |                                                                                        |
| JSON `contentMediaType` with `contentSchema`                                           | `z.string().refine(...)`             | Stays a string that must parse as JSON matching `contentSchema`                        |

[`coercion.strings`](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/coercion#coerce-strings) swaps some of these for `z.coerce.string()`.

## Dates and times

With the adapter's default `dateType: 'string'`:

| Format      | Zod                |
| ----------- | ------------------ |
| `date`      | `z.iso.date()`     |
| `date-time` | `z.iso.datetime()` |
| `time`      | `z.iso.time()`     |

## Objects

| `additionalProperties` | Zod                            | Notes                    |
| ---------------------- | ------------------------------ | ------------------------ |
| `<schema>`             | `z.record(z.string(), schema)` | Without fixed properties |
| `true`                 | `z.looseObject(shape)`         | Allows extra keys        |
| `false`                | `z.strictObject(shape)`        | Rejects extra keys       |

## JSON Schema keywords

These keywords print a `z.refine` check in both APIs:

| Keyword                                                     | Check                                                                        |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `if`/`then`/`else`, `dependentRequired`, `dependentSchemas` | Checks the input before parsing, in `z.pipe(z.unknown().check(...), schema)` |
| `minProperties`, `maxProperties`                            | Counts input keys before parsing, in the same pipe                           |
| `propertyNames` beside `properties`                         | Checks every input key. A dictionary keeps `z.record(keySchema, schema)`.    |
| `contains` with `minContains` and `maxContains`             | Counts matching array items                                                  |
| `uniqueItems`                                               | Rejects duplicate array entries                                              |

To change a call, replace its printer handler, as [Customize generated schemas](https://kubb.dev/extensions/kubb-labs/plugin-zod/guides/customization) shows.
