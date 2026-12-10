# Options

Pass these options to `pluginTs()`. It also takes the shared [`group`](https://kubb.dev/docs/5.x/reference/plugin-options#group), [`include`](https://kubb.dev/docs/5.x/reference/plugin-options#include), [`exclude`](https://kubb.dev/docs/5.x/reference/plugin-options#exclude), [`override`](https://kubb.dev/docs/5.x/reference/plugin-options#override), and [`macros`](https://kubb.dev/docs/5.x/reference/plugin-options#macros) options with their shared defaults.

## Options overview

| Option                                                                    | Purpose                                                                              | Default                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------- |
| [`output`](https://kubb.dev/docs/5.x/reference/plugin-options#output)     | Where files are written.                                                             | `{ path: 'types', barrel: { type: 'named' } }` |
| [`enum.type`](#enumtype)                                                  | Representation of each enum.                                                         | `'asConst'`                                    |
| [`enum.constCasing`](#enumconstcasing)                                    | Casing of the `as const` object.                                                     | `'camelCase'`                                  |
| [`enum.typeSuffix`](#enumtypesuffix)                                      | Suffix of the companion type.                                                        | `'Key'`                                        |
| [`enum.keyCasing`](#enumkeycasing)                                        | Casing of enum keys.                                                                 | `'none'`                                       |
| [`syntaxType`](#syntaxtype)                                               | Type aliases or interfaces for object schemas.                                       | `'type'`                                       |
| [`optionalType`](#optionaltype)                                           | How optional properties are written.                                                 | `'questionToken'`                              |
| [`arrayType`](#arraytype)                                                 | `Type[]` or `Array<Type>`.                                                           | `'array'`                                      |
| [`operations`](#operations)                                               | Per-operation type files, or inline types in consumers.                              | `'inline'`                                     |
| [`printer`](#printer)                                                     | Replace the handler for a schema type.                                               | None                                           |
| [`resolver`](https://kubb.dev/docs/5.x/reference/plugin-options#resolver) | Customize generated names and file paths. See [resolver members](#resolver-members). | `resolverTs`                                   |

## Option details

### enum

How enums are generated and named. `constCasing` and `typeSuffix` apply only to `'asConst'`. `keyCasing` also applies to `'enum'` and `'constEnum'`.

|          |                                                                                       |
| -------- | ------------------------------------------------------------------------------------- |
| Type     | `{ type?, constCasing?, typeSuffix?, keyCasing? }`                                    |
| Required | `false`                                                                               |
| Default  | `{ type: 'asConst', constCasing: 'camelCase', typeSuffix: 'Key', keyCasing: 'none' }` |

#### enum.type

How enums are written.

|          |                                                                      |
| -------- | -------------------------------------------------------------------- |
| Type     | `'asConst' \| 'enum' \| 'constEnum' \| 'literal' \| 'inlineLiteral'` |
| Required | `false`                                                              |
| Default  | `'asConst'`                                                          |

| Value             | Writes                                                                                                                                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'asConst'`       | An `as const` object and a union type of its values. Bundlers drop the object when nothing uses it.                                                |
| `'enum'`          | A TypeScript `enum`, which emits runtime code.                                                                                                     |
| `'constEnum'`     | A `const enum`, inlined at compile time. With `--isolatedModules`, code cannot use it through a `.d.ts` file, such as a published package's types. |
| `'literal'`       | A named union type with no runtime value: `export type PetStatus = 'available' \| 'pending' \| 'sold'`.                                            |
| `'inlineLiteral'` | The `'literal'` union, inlined for an enum declared on a property. A component enum reached through a `$ref` keeps its named type.                 |

```typescript ['asConst' (default)]
export const petStatus = {
  available: 'available',
  // ...
} as const

export type PetStatusKey = (typeof petStatus)[keyof typeof petStatus]
```

#### enum.constCasing

`'camelCase'` names the const `petStatus`. `'pascalCase'` names it `PetStatus`, the same as the schema.

|          |                               |
| -------- | ----------------------------- |
| Type     | `'camelCase' \| 'pascalCase'` |
| Required | `false`                       |
| Default  | `'camelCase'`                 |

#### enum.typeSuffix

Suffix of the companion type, such as `PetStatusValue` with `'Value'`. The const name never changes. Set `''` with `constCasing: 'pascalCase'` to name both `PetStatus`.

|          |          |
| -------- | -------- |
| Type     | `string` |
| Required | `false`  |
| Default  | `'Key'`  |

#### enum.keyCasing

Casing of enum key names.

|          |                                                                                |
| -------- | ------------------------------------------------------------------------------ |
| Type     | `'none' \| 'camelCase' \| 'pascalCase' \| 'snakeCase' \| 'screamingSnakeCase'` |
| Required | `false`                                                                        |
| Default  | `'none'`                                                                       |

| Value                  | Key for `enum value`        |
| ---------------------- | --------------------------- |
| `'none'`               | The raw value from the spec |
| `'camelCase'`          | `enumValue`                 |
| `'pascalCase'`         | `EnumValue`                 |
| `'snakeCase'`          | `enum_value`                |
| `'screamingSnakeCase'` | `ENUM_VALUE`                |

### syntaxType

`'type'` writes `export type Pet = {…}`, and `'interface'` writes `export interface Pet {…}`, for consumers that need [declaration merging](https://www.totaltypescript.com/type-vs-interface-which-should-you-use).

|          |                         |
| -------- | ----------------------- |
| Type     | `'type' \| 'interface'` |
| Required | `false`                 |
| Default  | `'type'`                |

### optionalType

How optional properties are written.

|          |                                                                 |
| -------- | --------------------------------------------------------------- |
| Type     | `'questionToken' \| 'undefined' \| 'questionTokenAndUndefined'` |
| Required | `false`                                                         |
| Default  | `'questionToken'`                                               |

| Value                         | Writes                       | Meaning                                                   |
| ----------------------------- | ---------------------------- | --------------------------------------------------------- |
| `'questionToken'`             | `type?: string`              | The property may be missing.                              |
| `'undefined'`                 | `type: string \| undefined`  | The property must exist but may be `undefined`.           |
| `'questionTokenAndUndefined'` | `type?: string \| undefined` | Either. Use it with `"exactOptionalPropertyTypes": true`. |

### arrayType

`'array'` writes `tags: string[]`. `'generic'` writes `tags: Array<string>`, which reads better for complex elements.

|          |                        |
| -------- | ---------------------- |
| Type     | `'array' \| 'generic'` |
| Required | `false`                |
| Default  | `'array'`              |

### operations

Whether each operation gets a types file, with types such as `AddPetOptions` and `AddPetStatus200`.

|          |                        |
| -------- | ---------------------- |
| Type     | `'export' \| 'inline'` |
| Required | `false`                |
| Default  | `'inline'`             |

- `'export'` writes one file per operation with its aliases and aggregates, such as `export type AddPetStatus200 = Pet`.
- `'inline'` writes only the schema types. Consumers such as clients and MSW handlers print operation types inline, such as `Options<{ body: Order; path?: never; ... }>`. An enum declared inside an operation becomes a literal union. A single output file (`output: { path: 'types.ts' }`) still exports operation types.

### printer

Replaces the handler for a schema type such as `'integer'` or `'date'`. Each handler returns the TypeScript type as a string. `this.transform(node)` prints a nested node, and `this.options` holds the printer options. See the [printer guide](https://kubb.dev/docs/5.x/how-to/customize#printers).

|          |                              |
| -------- | ---------------------------- |
| Type     | `{ nodes?: PrinterTsNodes }` |
| Required | `false`                      |

> [!WARNING]
> Returning a TypeScript compiler node is deprecated. [Map schema types](https://kubb.dev/extensions/kubb-labs/plugin-ts/guides/customization#map-schema-types) shows a string handler.

## Resolver members

`resolver` takes one patch or an array of patches, merged over `resolverTs` from left to right. Next to the shared `name`, `file`, and `imports` [members](https://kubb.dev/docs/5.x/reference/plugin-options#resolver), `resolverTs` has these members. Each returns the name as a string. `node` is the `OperationNode`, `param` the `ParameterNode`, and `statusCode` the `StatusCode`. For `enum.keyName`, `node` is `{ name?: string | null }`.

| Member               | Arguments                 | Example name                 |
| -------------------- | ------------------------- | ---------------------------- |
| `param.name`         | `(node, param)`           | `'DeletePetPathPetId'`       |
| `param.path`         | `(node, param)`           | `'GetPetByIdPath'`           |
| `param.query`        | `(node, param)`           | `'FindPetsByStatusQuery'`    |
| `param.headers`      | `(node, param)`           | `'DeletePetHeaders'`         |
| `param.cookies`      | `(node, param)`           | `'GetCookiesCookies'`        |
| `response.status`    | `(node, statusCode)`      | `'ListPetsStatus200'`        |
| `response.headers`   | `(node, statusCode)`      | `'ListPetsStatus200Headers'` |
| `response.options`   | `(node)`                  | `'ListPetsOptions'`          |
| `response.responses` | `(node)`                  | `'ListPetsResponses'`        |
| `response.response`  | `(node)`                  | `'ListPetsResponse'`         |
| `response.body`      | `(node)`                  | `'CreatePetBody'`            |
| `enum.keyName`       | `(node, enumTypeSuffix?)` | `'PetStatusKey'`             |
