# Use a custom transport

Replace the network send of the generated Axios client with your own axios instance or function. The client still builds the request, runs the interceptors, and decodes the result.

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
  options?: NativeOptions // AxiosRequestConfig
  stream?: boolean // do not buffer the body
  retry?: boolean // the client retries, so turn off the library's retry
}

type TransportResult = { webResponse: Response; request: AxiosRequestConfig; response: AxiosResponse }
```

A `TransportResult` sets the native `request` and `response` that results and errors carry. For a plain `Response`, `request` is the resolved request, rebuilt as a `Request` without its body when the URL parses.

## Send through your own axios instance

`createAxiosTransport(instance)` sends through an axios instance, with its defaults, adapter, and interceptors:

```typescript
import axios from 'axios'
import { client, createAxiosTransport } from './gen/.kubb/client'

const instance = axios.create({ timeout: 10_000 })
instance.interceptors.request.use((config) => config)

client.setConfig({ transport: createAxiosTransport(instance) })
```

> [!IMPORTANT]
> Kubb sets `url`, `method`, `headers`, `data`, `transformRequest`, `transformResponse`, `responseType`, and `validateStatus`, so leave those alone. For one call, pass `options` such as `{ timeout }` instead of a new instance.

## Wrap the default transport

`defaultTransport` sends through `getAxiosInstance()`. Configure that instance, such as `getAxiosInstance().defaults.timeout = 10_000`, or wrap the transport:

```typescript
client.setConfig({ transport: (request) => withSpan(request, () => defaultTransport(request)) })
```

## Mock the network in tests

Pass a client that returns a fixed `Response` to the call or a query plugin:

```typescript
const testClient = createClient({ transport: async () => Response.json({ id: 1, name: 'Fluffy' }) })

const { data } = await getPetById({ path: { petId: 1 }, client: testClient })
```

## Where to set it

| Scope             | How                               |
| ----------------- | --------------------------------- |
| Every call        | `client.setConfig({ transport })` |
| A separate client | `createClient({ transport })`     |
| One call          | `transport` on the call           |

`createClient()` copies the shared `transport` at creation, so a later `setConfig` does not reach it.
