# SWR

The SWR plugin generates a `useSWR` hook for each query and a `useSWRMutation` hook for each mutation in your OpenAPI spec, with their cache keys. It does not generate `useSWRInfinite` or suspense hooks.

## Setup

- Add `@kubb/plugin-ts`, or `pluginZod({ inferred: 'codec' })` with `zod` v4.
- Add one client plugin: `@kubb/plugin-fetch`, `@kubb/plugin-axios`, `@kubb/plugin-ky`, or `@kubb/plugin-client`. Leave `sdk` unset on it so the hooks can call its standalone functions.
- Install `swr` 2.2 or a later v2 release in the app.
- Set the base URL, auth, and `validator` on the client plugin.

## Options worth knowing

| Option              | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `client`            | Picks the client plugin when several are registered. |
| `query`, `mutation` | HTTP methods of each kind. `false` skips the kind.   |

## Example

This config generates hooks that call the Fetch client:

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginSwr } from '@kubb/plugin-swr'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [pluginTs(), pluginFetch(), pluginSwr()],
})
```

Next, [call operations](https://kubb.dev/extensions/kubb-labs/plugin-swr/guides/calling-operations).
