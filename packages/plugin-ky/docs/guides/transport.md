# Use a custom transport

Send the generated client through your own Ky instance, or replace the network send with your own function.

The client still builds the URL, serializes parameters, resolves auth, runs the `client.interceptors` handlers, and decodes the result.

## Write a transport function

A transport gets the resolved request and returns a web `Response` with its body unread:

```typescript
type Transport = (request: ResolvedRequest, next: Next) => Promise<Response | TransportResult>

// Sends through the client's own transport.
type Next = (request: ResolvedRequest) => Promise<TransportResult>

type ResolvedRequest = {
  url: string // built, with the query
  method: string
  headers: Record<string, string> // auth headers included
  body?: RequestBody // already encoded
  signal?: AbortSignal
  credentials?: RequestCredentials
  options?: NativeOptions // Ky options
  stream?: boolean // the call streams the response, so do not buffer the body
  retry?: boolean // the client retries this call, so turn off the library's own retry
}

type TransportResult = { webResponse: Response; request: Request; response: Response }
```

Return a `TransportResult` to set the native `request` and `response` that results and errors carry. See [Results from a plain `Response`](#results-from-a-plain-response).

## Use your own Ky instance

`createKyTransport` sends through a Ky instance and keeps its defaults and hooks:

```typescript
import ky from 'ky'
import { client, createKyTransport } from './gen/.kubb/client'

const instance = ky.create({ timeout: 5000, hooks: { beforeRequest: [({ request }) => request.headers.set('traceparent', currentTraceparent())] } })

client.setConfig({ transport: createKyTransport(instance) })
```

> [!NOTE]
> Leave `prefix`, `baseUrl`, `json`, and `searchParams` off the instance, and set the base URL with [`baseURL`](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/configure-requests#set-the-base-url). The transport sets `throwHttpErrors: false`. Your instance keeps Ky's `retry` default of 2, so pass `retry: 0` to `ky.create` to send each call once, as the default client does.

## Wrap the default transport

`defaultTransport` is the Ky send the client uses when no transport is set. Wrap it to add tracing, timing, or headers:

```typescript
import { client, defaultTransport } from './gen/.kubb/client'

client.setConfig({
  transport: (request) => withSpan(request, () => defaultTransport(request)),
})
```

## Send a call again with a new token

A transport gets the client's own send as `next`. The body is already encoded, so a transport can send the same request twice, such as after a refresh on a 401. The client's `retry` runs around it:

```typescript
import { createKy, getHeader } from './gen/.kubb/client'
import type { Transport } from './gen/.kubb/client'

const refreshOn401: Transport = async (request, next) => {
  const sent = await next(request)
  const used = getHeader(request.headers, 'Authorization')
  if (sent.webResponse.status !== 401 || !used) return sent

  void sent.webResponse.body?.cancel()
  // A call that failed at the same time may have refreshed already.
  if (used === `Bearer ${tokens.accessToken}`) await tokens.refresh()
  return next({ ...request, headers: { ...request.headers, Authorization: `Bearer ${tokens.accessToken}` } })
}

const api = createKy({ transport: refreshOn401 })
```

`next` always resolves to a `TransportResult`, also when the send returns a plain `Response`. A stream body cannot be sent twice.

## Chain transports

Pass a list to run several transports in order. Each one's `next` is the transport after it, and the last one's is the client's own send:

```typescript
const api = createKy({ transport: [timing, refreshOn401] })
```

A transport that does not call `next` ends the list, such as a mock in a test.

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

A client from `createClient()` copies the shared `transport` at creation, so a later `client.setConfig({ transport })` does not reach it. Without a `transport`, it sends with `ky`.

## Less common cases

### Results from a plain `Response`

The default transport and `createKyTransport` return a plain `Response`, so `request` on a result or an error lacks the headers that instance defaults or Ky hooks add.

When a transport returns a plain `Response`, results and errors carry it as `response`. Their `request` is a `Request` built from the resolved request without its body. When `Request` cannot parse the URL, such as a relative URL in Node.js, `request` is the resolved request itself. Return a `TransportResult` to set both.

### What Ky's timeout covers

Ky's `timeout` only waits for the response headers and never ends a started body or stream. To bound the whole call, pass `signal: AbortSignal.timeout(ms)`.
