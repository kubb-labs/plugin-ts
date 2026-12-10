# React Query

The React Query plugin generates TanStack Query `queryOptions` and `mutationOptions` factories and cache keys from your OpenAPI spec, plus optional `useQuery` and `useMutation` hooks with suspense and infinite variants.

## Setup

- Add `@kubb/plugin-ts`, or `pluginZod({ inferred: 'codec' })` with `zod` v4.
- Add one client plugin: `@kubb/plugin-fetch`, `@kubb/plugin-axios`, `@kubb/plugin-ky`, or `@kubb/plugin-client`. Leave `sdk` unset on it so the hooks can call its standalone functions.
- Install `@tanstack/react-query` 5.82 or a later v5 release in the app.
- Set the base URL, auth, and `validator` on the client plugin.

## Options worth knowing

| Option          | What it does                                                               |
| --------------- | -------------------------------------------------------------------------- |
| `client`        | Picks the client plugin when several are registered.                       |
| `hooks`         | Adds `use*` hooks, which `infinite`, `suspense`, and `customOptions` need. |
| `infinite`      | Infinite queries for operations with the `infinite.queryParam` parameter.  |
| `suspense`      | `{}` adds `useSuspenseQuery` hooks.                                        |
| `customOptions` | Shares options across hooks through your function.                         |

## Example

This config generates hooks that call the Fetch client:

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginReactQuery } from '@kubb/plugin-react-query'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [pluginTs(), pluginFetch(), pluginReactQuery({ hooks: true })],
})
```

Next, [call operations](https://kubb.dev/extensions/kubb-labs/plugin-react-query/guides/calling-operations).
