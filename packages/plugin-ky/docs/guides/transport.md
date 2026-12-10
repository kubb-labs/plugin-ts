# Use a custom transport

Send the generated Ky client through your own Ky instance or function. The client still builds the request, runs the interceptors, and decodes the result.

## Write a transport function

A transport gets the resolved request and returns a web `Response` with its body unread:

```typescript
type Transport = (request: ResolvedRequest) => Promise<Response | TransportResult>

type ResolvedRequest = {
  url: string // with the query
  method: string
  headers: Record<string, string> // auth headers included
  body?: RequestBody // already encoded
  signal?: AbortSignal
  credentials?: RequestCredentials
  options?: NativeOptions // Ky options
  stream?: boolean // do not buffer the body
  retry?: boolean // the client retries, so turn off the library's retry
}

type TransportResult = { webResponse: Response; request: Request; response: Response }
```

A `TransportResult` sets the `request` and `response` that results and errors carry. For a plain `Response`, `request` is built from the resolved request without its body, or is the resolved request itself when `Request` cannot parse the URL, such as a relative one in Node.js. It lacks the headers that instance defaults or Ky hooks add.

## Send through your own Ky instance

`createKyTransport` sends through a Ky instance and keeps its defaults and hooks:

```typescript
import ky from 'ky'
import { client, createKyTransport } from './gen/.kubb/client'

client.setConfig({ transport: createKyTransport(ky.create({ retry: 0, timeout: 5000, hooks: { beforeRequest: [addTraceparent] } })) })
```

The transport sets `throwHttpErrors: false`. Leave `prefix`, `baseUrl`, `json`, and `searchParams` off the instance, and set the base URL with [`baseURL`](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/configure-requests#set-the-base-url). Pass `retry: 0`, or the instance keeps Ky's default of 2 retries. Ky's `timeout` only covers the response headers, so bound the whole call with `signal: AbortSignal.timeout(ms)`.

## Wrap the default transport

Wrap `defaultTransport`, the Ky send, to add tracing or headers:

```typescript
client.setConfig({ transport: (request) => withSpan(request, () => defaultTransport(request)) })
```

## Mock the network in tests

Pass a client with a fixed `Response` to the call or to a query plugin:

```typescript
const testClient = createClient({ transport: async () => Response.json({ id: 1, name: 'Fluffy' }) })

const { data } = await getPetById({ path: { petId: 1 }, client: testClient }) // { id: 1, name: 'Fluffy' }
```

## Where to set it

| Scope             | How                               |
| ----------------- | --------------------------------- |
| Every call        | `client.setConfig({ transport })` |
| A separate client | `createClient({ transport })`     |
| One call          | `transport` on the call           |

`createClient()` copies the shared `transport` at creation, so a later `setConfig` does not reach it. Without a `transport`, a client sends through `defaultTransport`, which wraps `ky.create({ retry: 0 })`.
