# Mock API responses

Generate typed MSW handlers and register them in tests or a browser worker.

::steps{level="2"}

## Generate the handlers

Add `pluginTs` and `pluginMsw` to `kubb.config.ts`, then run `kubb generate`. Pick where the response body comes from:

:::tabs

::::tabs-item{label="Your test data"}

The default `parser: 'data'` returns the data you pass.

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginMsw } from '@kubb/plugin-msw'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [
    pluginTs(),
    pluginMsw({ output: { path: 'handlers', mode: 'directory' }, baseURL: 'http://localhost:3000', handlers: true }),
  ],
})
```

::::

::::tabs-item{label="Faker mock data"}

Add `pluginFaker` and set [`parser`](https://kubb.dev/extensions/kubb-labs/plugin-msw/options#parser) to `'faker'`. A handler called without data then returns generated values if the success response has a schema.

```typescript [kubb.config.ts]
import { defineConfig } from 'kubb/config'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginFaker } from '@kubb/plugin-faker'
import { pluginMsw } from '@kubb/plugin-msw'

export default defineConfig({
  input: './petStore.yaml',
  output: { path: './src/gen' },
  plugins: [
    pluginTs(),
    pluginFaker(),
    pluginMsw({
      output: { path: 'handlers', mode: 'directory' },
      baseURL: 'http://localhost:3000',
      parser: 'faker',
      handlers: true,
    }),
  ],
})
```

::::

:::

> [!TIP]
> For Node tests, set `baseURL` to the URL your client calls, so MSW matches absolute requests. In the browser, relative paths match the current origin.

## Register the handlers

With `handlers: true`, `handlers.ts` exports every handler as `handlers`.

:::code-group

```typescript [test-server.ts]
import { setupServer } from 'msw/node'
import { handlers } from './src/gen/handlers/handlers'

export const server = setupServer(...handlers)
```

```typescript [browser-worker.ts]
import { setupWorker } from 'msw/browser'
import { handlers } from './src/gen/handlers/handlers'

export const worker = setupWorker(...handlers)
```

:::

Call `server.listen()` in your test setup, or `await worker.start()` in your browser entry.

## Supply test data

Call a handler with a response body, or with a callback that returns a `Response`.

```typescript [test-server.ts]
import { setupServer } from 'msw/node'
import { getPetByIdHandler } from './src/gen/handlers/getPetByIdHandler'

export const server = setupServer(
  getPetByIdHandler({ name: 'Rex', photoUrls: [] }),
)
```

::

## Set the base URL at runtime

Kubb writes the `baseURL` option into the handlers at generation time. To pass the host at runtime, use `createHandlers`:

```typescript [test-server.ts]
import { setupServer } from 'msw/node'
import { createHandlers } from './src/gen/handlers/handlers'

export const server = setupServer(...createHandlers({ baseURL: getBaseURL() }))
```

Each handler also takes `{ baseURL }` as its second argument. Pass `undefined` first to keep the default response, such as to mock two services that share a path:

```typescript [test-server.ts]
export const server = setupServer(
  listPetsHandler(undefined, { baseURL: 'https://pets.example.com' }),
  listPetsHandler(undefined, { baseURL: 'https://staging.example.com' }),
)
```

For every option, see the [MSW options](https://kubb.dev/extensions/kubb-labs/plugin-msw/options).

## Less common cases

### Examples from the spec

With `parser: 'data'`, a handler called without `data` sends the success response's first example, if the spec has one.

- Kubb reads the example's `value`, else its `serializedValue`.
- A `serializedValue` is parsed for a JSON response and sent as is for a text response.
- Pass `null` to send a `null` body instead of the example.

The handler sends passed `data` as JSON through `new HttpResponse(JSON.stringify(data), ...)`. Two response types differ:

- A text response, such as `application/xml`, sends a string as is.
- A `text/event-stream` response frames `data` as one event, so `{ id: 1 }` goes out as `data: {"id":1}` followed by a blank line.

When the response holds an `int64`, `JSON.stringify` gets a replacer that writes a `bigint` as a JSON number. A `bigint` outside the safe integer range throws instead of losing precision.
