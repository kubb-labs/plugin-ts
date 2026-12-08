# Use a custom transport

Replace the network send of the generated axios client with your own axios instance or function.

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
  options?: NativeOptions // AxiosRequestConfig
  stream?: boolean // the call streams the response, so do not buffer the body
  retry?: boolean // the client retries this call, so turn off the library's own retry
}

type TransportResult = { webResponse: Response; request: AxiosRequestConfig; response: AxiosResponse }
```

Return a `TransportResult` to set the native `request` and `response` that results and errors carry. See [Results from a plain `Response`](#results-from-a-plain-response).

## Send through your own axios instance

`createAxiosTransport(instance)` turns any axios instance into a transport, with its defaults, adapter, and interceptors:

```typescript
import axios from 'axios'
import { client, createAxiosTransport } from './gen/.kubb/client'

const instance = axios.create({ timeout: 10_000, headers: { 'X-Client': 'kubb' } })

instance.interceptors.response.use((response) => {
  console.info(`${response.config.method?.toUpperCase()} ${response.config.url} -> ${response.status}`)
  return response
})

client.setConfig({ transport: createAxiosTransport(instance) })
```

> [!NOTE]
> Kubb sets `url`, `method`, `headers`, `data`, `transformRequest`, `transformResponse`, `responseType`, and `validateStatus`, so leave those alone. For one call, pass `options` such as `{ timeout }` instead of a new instance.

## Wrap the default transport

`defaultTransport` sends through the instance `getAxiosInstance()` returns. Configure that instance, or wrap the transport to add tracing or timing:

```typescript
import { client, defaultTransport, getAxiosInstance } from './gen/.kubb/client'

getAxiosInstance().defaults.timeout = 10_000

client.setConfig({
  transport: (request) => withSpan(request, () => defaultTransport(request)),
})
```

## Send a call again with a new token

A transport gets the client's own send as `next`. The body is already encoded, so a transport can send the same request twice, such as after a refresh on a 401. The client's `retry` runs around it:

```typescript
import { createAxios, getHeader } from './gen/.kubb/client'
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

const api = createAxios({ transport: refreshOn401 })
```

`next` always resolves to a `TransportResult`, also when the send returns a plain `Response`. A stream body cannot be sent twice.

## Chain transports

Pass a list to run several transports in order. Each one's `next` is the transport after it, and the last one's is the client's own send:

```typescript
const api = createAxios({ transport: [timing, refreshOn401] })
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

A client from `createClient()` copies the shared `transport` at creation, so a later `client.setConfig({ transport })` does not reach it. Without a `transport`, it sends through `getAxiosInstance()`.

## Less common cases

### Results from a plain `Response`

When a transport returns a plain `Response`, results and errors carry it as `response`. Their `request` is a `Request` built from the resolved request without its body. When `Request` cannot parse the URL, such as a relative URL in Node.js, `request` is the resolved request itself. Return a `TransportResult` to set both.
