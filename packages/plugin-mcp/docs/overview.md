# MCP

The MCP plugin turns each operation in your OpenAPI spec into an MCP tool for AI assistants. Each tool validates input with `@kubb/plugin-zod` schemas and calls the operation's client function.

## Setup

- Add `@kubb/plugin-zod`, one client plugin (`@kubb/plugin-fetch`, `@kubb/plugin-axios`, `@kubb/plugin-ky`, or `@kubb/plugin-client`), and `@kubb/plugin-ts`, which `pluginZod({ inferred: 'codec' })` can replace. Leave `sdk` unset on the client plugin.
- Install `@modelcontextprotocol/server` v2 and `zod` 4.2 or later v4 in the server app. Add `axios` or `ky` for `@kubb/plugin-axios` or `@kubb/plugin-ky`.
- Install `tsx`, or let `npx tsx` in `.mcp.json` download it.

## Options worth knowing

| Option                                                                      | Default  | What it does                                                                        |
| --------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| [`client`](https://kubb.dev/extensions/kubb-labs/plugin-mcp/options#client) | Detected | Picks one of several registered client plugins.                                     |
| [`exclude`](https://kubb.dev/docs/5.x/reference/plugin-options#exclude)     | `[]`     | Skips operations an MCP client cannot call, such as one with a binary request body. |
| [`output.path`](https://kubb.dev/docs/5.x/reference/plugin-options#output)  | `'mcp'`  | Must name a folder for the server files.                                            |

[Streaming operations](https://kubb.dev/extensions/kubb-labs/plugin-mcp/guides/server#streaming-operations) get no tool.

## Example

Here the tools call the Petstore API through `@kubb/plugin-fetch`. Next to the handlers, the plugin writes:

- `server.ts`, which registers the tools and exports `startServer()`
- `start.ts`, which serves them over stdio
- `.mcp.json`, a client entry named after `info.title`

::code-group

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginZod } from '@kubb/plugin-zod'
import { pluginFetch } from '@kubb/plugin-fetch'
import { pluginMcp } from '@kubb/plugin-mcp'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [
    pluginTs(),
    pluginZod(),
    pluginFetch({ baseURL: 'https://petstore.swagger.io/v2' }),
    pluginMcp(),
  ],
})
```

```json [src/gen/mcp/.mcp.json]
{
  "mcpServers": {
    "Swagger Petstore": { "type": "stdio", "command": "npx", "args": ["tsx", "./src/gen/mcp/start.ts"] }
  }
}
```

::

Next, [run the server](https://kubb.dev/extensions/kubb-labs/plugin-mcp/guides/server) and connect an MCP client.
