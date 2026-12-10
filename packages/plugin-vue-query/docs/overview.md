# Vue Query

The Vue Query plugin generates TanStack Query `queryOptions` factories and cache keys from your OpenAPI spec, plus optional `useQuery` and `useMutation` composables with reactive parameters and infinite variants.

## Setup

- Add `@kubb/plugin-ts`, or `pluginZod({ inferred: 'codec' })` with `zod` v4.
- Add one client plugin: `@kubb/plugin-fetch`, `@kubb/plugin-axios`, `@kubb/plugin-ky`, or `@kubb/plugin-client`. Leave `sdk` unset on it so the composables can call its standalone functions.
- Install `@tanstack/vue-query` 5.41 or a later v5 release and `vue` 3.3 or later in the app.
- Set the base URL, auth, and `validator` on the client plugin.

## Options worth knowing

| Option     | What it does                                                              |
| ---------- | ------------------------------------------------------------------------- |
| `client`   | Picks the client plugin when several are registered.                      |
| `hooks`    | Adds `use*` composables, which `infinite` needs.                          |
| `infinite` | Infinite queries for operations with the `infinite.queryParam` parameter. |

## Example

This config generates composables that call the Fetch client:

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginVueQuery } from '@kubb/plugin-vue-query'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [pluginTs(), pluginFetch(), pluginVueQuery({ hooks: true })],
})
```

Next, [call operations](https://kubb.dev/extensions/kubb-labs/plugin-vue-query/guides/calling-operations).
