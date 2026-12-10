# Options

Pass these options to `pluginClient()`. Shared options link to [Shared plugin options](https://kubb.dev/docs/5.x/reference/plugin-options).

## Options overview

| Option                                                                    | Purpose                                                             | Default                                          |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------ |
| [`importPath`](#importpath)                                               | Your client module.                                                 | Required                                         |
| [`returnType`](#returntype)                                               | What a generated function resolves to.                              | `'plain'`                                        |
| [`throwOnErrorDefault`](#throwonerrordefault)                             | `throwOnError` each call passes.                                    | `true`                                           |
| [`validator`](#validator)                                                 | Schemas passed to your client.                                      | `false`                                          |
| [`auth`](#auth)                                                           | How generated functions take `auth`.                                | `{ mode: 'optional' }`                           |
| [`output`](https://kubb.dev/docs/5.x/reference/plugin-options#output)     | Where files are written.                                            | `{ path: 'clients', barrel: { type: 'named' } }` |
| [`group`](https://kubb.dev/docs/5.x/reference/plugin-options#group)       | Split output by tag or path.                                        | None                                             |
| [`include`](https://kubb.dev/docs/5.x/reference/plugin-options#include)   | Keep only operations that match.                                    | None                                             |
| [`exclude`](https://kubb.dev/docs/5.x/reference/plugin-options#exclude)   | Skip operations that match.                                         | `[]`                                             |
| [`override`](https://kubb.dev/docs/5.x/reference/plugin-options#override) | Options per pattern, except `returnType` and `throwOnErrorDefault`. | `[]`                                             |
| [`resolver`](https://kubb.dev/docs/5.x/reference/plugin-options#resolver) | Generated names and paths.                                          | `resolverClient`                                 |
| [`macros`](https://kubb.dev/docs/5.x/reference/plugin-options#macros)     | Rewrite AST nodes.                                                  | `[]`, run after the built-in client macros       |

## Option details

### importPath

Type: `string`. Required. Your client module, written into every generated import as given. It must resolve from each generated file: a relative path, a package name, or an alias. [Write your client](https://kubb.dev/extensions/kubb-labs/plugin-client/guides/write-your-client#check-the-contract) lists the exports the module needs.

```typescript
pluginClient({ importPath: '../../../client' }) // from src/gen/clients/<tag>/ to src/client.ts. Without `group`: '../../client'
```

### returnType

Type: `'plain' | 'full' | 'data'`. Default: `'plain'`. What a generated function resolves to. Your module exports each value's helpers, or re-exports them from `@kubb/plugin-client/templates/core.ts`.

::field-group

:::field{name="'plain'"}
Default. Returns what your `client` returns.
:::

:::field{name="'full'"}
Adds `.unwrap()` to the result. Your module must export `withUnwrap`, `resolveThrowOnError`, and `Unwrappable`.
:::

:::field{name="'data'"}
The body when `throwOnError` is `true`, the full result when `false`. Your module must export `unwrapResult`, `resolveThrowOnError`, and `UnwrappedResult`.
:::

::

### throwOnErrorDefault

Type: `boolean`. Default: `true`. The `throwOnError` a generated function passes when the call sets none. Your client decides what it does.

### validator

Type: `false | 'zod' | 'valibot' | { request?; params?; response? }`. Default: `false`. Passes the schemas of `@kubb/plugin-zod` or `@kubb/plugin-valibot` to your client on `config.validator`, where your client [runs them](https://kubb.dev/extensions/kubb-labs/plugin-client/guides/validate-requests-and-responses).

::field-group

:::field{name="false"}
Default. Passes nothing.
:::

:::field{name="'zod'"}
The response and error schemas.
:::

:::field{name="'valibot'"}
As `'zod'`, with Valibot.
:::

:::field{name="{ request?, params?, response? }"}
Per slot, one library for all: `request` the body schema, `params` the path, query, header, and cookie schemas, `response` the response and error schemas. With `params`, an operation with header parameters also imports `toHeadersStandardSchema`.
:::

::

> [!IMPORTANT]
> Add `pluginZod()` for `'zod'` or `pluginValibot()` for `'valibot'` to `plugins`, or generation stops with an error.

### auth

Type: `{ mode?: 'optional' | 'required' }`. How generated functions take the `auth` option.

::field-group

:::field{name="mode: 'optional'"}
Default. `auth` is optional. Use it with the query plugins, which pass a partial config.
:::

:::field{name="mode: 'required'"}
`auth` is required when the operation needs a security scheme, so leaving it out fails at compile time. An operation without `security`, or one that allows `{}` (anonymous access), keeps it optional. Your `Options` type must have an `auth` key.
:::

::

```ts
await addPet({ body, auth: () => getToken() }) // with mode: 'required'
await addPet({ body }) // Type error: `auth` is missing
```
