# Valibot schemas for OpenAPI formats

The Valibot call Kubb writes for each OpenAPI type, format, and keyword. Constraints such as `minLength` join the format's `v.pipe(...)`.

## Numbers

| OpenAPI                               | Valibot                                                                                             | Notes                                                             |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `integer`                             | `v.pipe(v.number(), v.integer())`                                                                   | `int8`, `int16`, `int32`, and their `uint` forms add range checks |
| `integer`, `format: int64` / `uint64` | `v.pipe(v.union([v.bigint(), v.number(), v.string()]), v.toBigint(), v.minValue(…), v.maxValue(…))` | Converts the JSON number or string, then checks the range         |
| `string`, `format: int32` / `int64`   | `v.pipe(v.string(), v.regex(/^-?\d+$/))`                                                            | An integer sent as a JSON string. A `pattern` in the spec wins.   |

`minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum`, and `multipleOf` print `v.minValue(n)`, `v.maxValue(n)`, `v.gtValue(n)`, `v.ltValue(n)`, and `v.multipleOf(n)`. With [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter, `format: int64` prints `v.pipe(v.number(), v.integer())`.

## Strings

| OpenAPI                                             | Valibot                                            |
| --------------------------------------------------- | -------------------------------------------------- |
| `format: uuid` / `email` / `ulid` / `ipv4` / `ipv6` | `v.pipe(v.string(), v.uuid())` and so on           |
| `format: uri`                                       | `v.pipe(v.string(), v.url())`                      |
| `format: byte`, `contentEncoding: base64`           | `v.pipe(v.string(), v.base64())`                   |
| `format: binary`                                    | `v.blob()`                                         |
| `minLength`, `maxLength`, `pattern`                 | `v.minLength(n)`, `v.maxLength(n)`, `v.regex(...)` |
| `enum`                                              | `v.picklist([...])`                                |

Other string formats print `v.string()`. [`regexType`](https://kubb.dev/extensions/kubb-labs/plugin-valibot/options#regextype) sets the `pattern` syntax. A one-value `enum` prints `v.literal(...)`, a boolean or mixed one a `v.union` of literals.

## Dates and times

With the adapter's default `dateType: 'string'`:

| Format      | Valibot                                | Notes                                                          |
| ----------- | -------------------------------------- | -------------------------------------------------------------- |
| `date`      | `v.pipe(v.string(), v.isoDate())`      |                                                                |
| `date-time` | `v.pipe(v.string(), v.isoTimestamp())` | Needs a `Z` or an offset                                       |
| `time`      | `v.string()`                           | Unchecked, as Valibot's time actions reject fractional seconds |

With `dateType: 'stringLocal'`, a date-time prints `v.string()`, as Valibot cannot check one without an offset.

### Date fields

With `dateType: 'date'`, these formats are a `Date` in code and a string on the wire. Response schemas decode them, and request schemas encode them:

| Format      | Response schema                                                            | Request schema                                                               |
| ----------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `date`      | `v.pipe(v.string(), v.isoDate(), v.transform((value) => new Date(value)))` | `v.pipe(v.date(), v.transform((value) => value.toISOString().slice(0, 10)))` |
| `date-time` | `v.pipe(v.string(), v.isoTimestamp(), v.transform(...))`                   | `v.pipe(v.date(), v.transform((value) => value.toISOString()))`              |
| `time`      | Parses onto `1970-01-01`, as UTC without an offset                         | Writes `HH:mm:ssZ`, with milliseconds when present                           |

Such a component schema has two versions: `petSchema` (responses) and `petInputSchema` (requests). With [`coercion`](https://kubb.dev/extensions/kubb-labs/plugin-valibot/options#coercion) for dates, the response schema prints `v.pipe(v.unknown(), v.toDate())`.

## Objects, arrays, and unions

| OpenAPI                          | Valibot                              | Notes                                                                     |
| -------------------------------- | ------------------------------------ | ------------------------------------------------------------------------- |
| `object`                         | `v.object(entries)`                  | Drops unknown keys                                                        |
| `additionalProperties: false`    | `v.strictObject(entries)`            | Rejects extra keys                                                        |
| `additionalProperties: true`     | `v.looseObject(entries)`             | Keeps extra keys                                                          |
| `additionalProperties: <schema>` | `v.record(v.string(), schema)`       | `v.objectWithRest(entries, schema)` next to `properties`                  |
| Optional property                | `v.optional(schema)`                 | `v.optional(schema, value)` with a `default`                              |
| `nullable: true`                 | `v.nullable(schema)`                 |                                                                           |
| `array`                          | `v.array(schema)`                    |                                                                           |
| `prefixItems`                    | `v.tuple([...])`                     | `v.tupleWithRest([...], schema)` with `items`                             |
| `anyOf`, `oneOf`                 | `v.union([...])`                     | `oneOf` object members are strict, like `v.strictObject`                  |
| `oneOf` with a `discriminator`   | `v.variant(key, [...])`              | `v.union` when a member is not a plain object                             |
| `allOf` of objects               | `v.object({ ...base.entries, ... })` | Other members print `v.intersect([...])`, or pipe actions for constraints |
| Circular `$ref`                  | `v.lazy(() => schema)`               |                                                                           |

## JSON Schema keywords

Each keyword prints a `v.check`:

| Keyword                                                                   | Check                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `if`/`then`/`else`, `dependentRequired`, `dependentSchemas`               | Checks the input before parsing, in `v.pipe(v.unknown(), v.check(...), schema)` |
| `minProperties`, `maxProperties`                                          | Counts input keys the same way                                                  |
| `propertyNames` beside `properties`                                       | Checks every key. A dictionary keeps `v.record(keySchema, schema)`.             |
| `patternProperties` beside `properties` and `additionalProperties: false` | Rejects an undeclared key that matches no pattern                               |
| `contains` with `minContains` and `maxContains`                           | Counts matching array items                                                     |
| `contentSchema` on a JSON string                                          | Parses the string and checks the result                                         |
| `uniqueItems`                                                             | Rejects duplicate array entries                                                 |

A schema with an input check is a `v.pipe`. It cannot be a `v.variant` member or merge into an `allOf` object, and a request body without its `readOnly` keys drops the checks. A circular request body, or a `$ref` member of a circular `allOf` with `readOnly` keys, prints inline without them.

To change a call, replace its [`printer`](https://kubb.dev/extensions/kubb-labs/plugin-valibot/options#printer) handler.
