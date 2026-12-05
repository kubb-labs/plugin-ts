# Use a custom transport

Replace the network send of the generated fetch client with another HTTP library or your own function.

The client still builds the URL, serializes parameters, resolves auth, runs the `client.interceptors` handlers, and decodes the result.

## Write a transport function

A transport gets the resolved request and returns a web `Response` with its body unread:

```typescript
type Transport = (request: ResolvedRequest) => Promise<Response | TransportResult>

type ResolvedRequest = {
  url: string // built, with the query
  method: string
  headers: Record<string, string> // auth headers included
  body?: RequestBody // already encoded
  signal?: AbortSignal
  credentials?: RequestCredentials
  options?: NativeOptions // RequestInit plus Next.js's `next`
  stream?: boolean // the call streams the response, so do not buffer the body
  retry?: boolean // the client retries this call, so turn off the library's own retry
}

type TransportResult = { webResponse: Response; request: Request; response: Response }
```

Return a `TransportResult` to set the native `request` and `response` that results and errors carry. See [Results from a plain `Response`](#results-from-a-plain-response).

## Send with another library

For Ky with its retries and hooks, use [`@kubb/plugin-ky`](https://kubb.dev/extensions/kubb-labs/plugin-ky) instead. A library that returns a `Response`, such as [ky](https://github.com/sindresorhus/ky), needs only the send. `toRequestInit(request)` gives the `RequestInit` that `fetch` and ky take:

```typescript
import ky from 'ky'
import { client, toRequestInit } from './gen/.kubb/client'

client.setConfig({
  transport: (request) => ky(request.url, { ...toRequestInit(request), throwHttpErrors: false, retry: 0, timeout: false }),
})
```

> [!NOTE]
> The library must not throw or retry on an error status, and must return the body unread. Turn off ky's `timeout` and bound the call with `signal: AbortSignal.timeout(ms)`. See [Why ky needs these settings](#why-ky-needs-these-settings).

## Wrap the default transport

`defaultTransport` is the `fetch` send the client uses when no transport is set. Wrap it to add tracing, timing, or headers:

```typescript
import { client, defaultTransport } from './gen/.kubb/client'

client.setConfig({
  transport: (request) => withSpan(request, () => defaultTransport(request)),
})
```

## Mock the network in tests

Return a fixed `Response` from a separate client, and pass it to the call or to a query plugin:

```typescript
import { createClient } from './gen/.kubb/client'
import { getPetById } from './gen/clients/getPetById'

const testClient = createClient({ transport: async () => Response.json({ id: 1, name: 'Fluffy' }) })

const { data } = await getPetById({ path: { petId: 1 }, client: testClient })
//      ^ { id: 1, name: 'Fluffy' }
```

## Where to set it

| Scope             | How                               |
| ----------------- | --------------------------------- |
| Every call        | `client.setConfig({ transport })` |
| A separate client | `createClient({ transport })`     |
| One call          | `transport` on the call           |

A client from `createClient()` copies the shared `transport` at creation, so a later `client.setConfig({ transport })` does not reach it. Without a `transport`, it sends with the global `fetch`.

## Less common cases

### Results from a plain `Response`

When a transport returns a plain `Response`, results and errors carry it as `response`. Their `request` is a `Request` built from the resolved request without its body. When `Request` cannot parse the URL, such as a relative URL in Node.js, `request` is the resolved request itself. Return a `TransportResult` to set both.

### Why ky needs these settings

When you [send with ky](#send-with-another-library), or another library that returns a `Response`:

- The client splits success from error itself, so the library must leave an error status alone.
- ky's `timeout` only waits for the response headers and never ends a started body or stream, so only a `signal` bounds the whole call.
