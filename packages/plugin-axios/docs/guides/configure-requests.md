# Configure requests

Set the base URL, auth, headers, interceptors, and retries on the generated Axios client, for every call or for one.

## Where settings apply

Generated functions send through the shared `client` from `.kubb/client.ts`, unless a call passes its own:

| Scope               | How                         | Effect                                                                                                                                                      |
| ------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every call          | `client.setConfig({ ... })` | Merges into the shared config. `headers`, `mediaTypes`, and `serializer` merge per key. Header names match case-insensitively, and the later spelling wins. |
| A separate client   | `createClient({ ... })`     | Copies the shared config, without its interceptors.                                                                                                         |
| A standalone client | `createAxios({ ... })`      | Starts from `.kubb/config.ts` only, with its own axios instance, not `getAxiosInstance()`.                                                                  |
| A child client      | `client.extend({ ... })`    | Follows the shared config and runs the parent's interceptors first.                                                                                         |
| One call            | The same key on the call    | Wins over the client.                                                                                                                                       |

The client takes `baseURL`, `headers`, `auth`, `credentials`, `options`, `transport`, `serializer`, `mediaTypes`, `validate`, `onValidationError`, and `retry`. `headers` is a record, an array of pairs, or a `Headers` instance:

```typescript
client.setConfig({ baseURL: import.meta.env.VITE_API_URL, headers: { 'X-Client': 'web' } })

const tenant = createClient({ baseURL: 'https://tenant.example.com', auth: () => tenantToken })
await getPetById({ path: { petId: 1 }, client: tenant })
```

A child client keeps only its own settings and reads the rest from the parent on each call. A child made at module load still gets the base URL and auth that the app sets later. Its own `setConfig` changes only the child:

```typescript
export const uploads = client.extend({ validate: { response: false } })

// Later, at app startup or after login
client.setConfig({ baseURL: 'https://api.example.com', auth: () => getAccessToken() })

uploads.getConfig().baseURL // 'https://api.example.com'
uploads.setConfig({ headers: { 'X-Upload': '1' } }) // client keeps its own headers
```

## Set the base URL

A call uses the first base URL it finds. The spec's top-level `servers` URL is never used, even with the `server` option of `adapterOas`.

| Order | Source                                                                                                                 |
| ----- | ---------------------------------------------------------------------------------------------------------------------- |
| 1     | `baseURL` on the call.                                                                                                 |
| 2     | The operation's own `servers`, then its path's `servers`. See [Which server a call picks](#which-server-a-call-picks). |
| 3     | The client passed as `client`.                                                                                         |
| 4     | `client.setConfig({ baseURL })`, or a [named server](#named-servers).                                                  |
| 5     | The plugin's [`baseURL`](https://kubb.dev/extensions/kubb-labs/plugin-axios/options#baseurl) option.                   |

## Authenticate requests

Set `auth` to a token, or to a sync or async function that gets each [security scheme](https://spec.openapis.org/oas/v3.1.0#security-scheme-object) of the call and returns its token, or `undefined` to skip it.

```typescript
client.setConfig({ auth: (auth) => (auth.type === 'apiKey' ? apiKey : getToken()) })
```

| Scheme in the spec | `auth` gets                              | The token goes to                                                    |
| ------------------ | ---------------------------------------- | -------------------------------------------------------------------- |
| `http` bearer      | `{ type: 'http', scheme: 'bearer' }`     | `Authorization: Bearer <token>`                                      |
| `http` basic       | `{ type: 'http', scheme: 'basic' }`      | `Authorization: Basic <base64>`. Return the raw `username:password`. |
| `apiKey` in header | `{ type: 'apiKey', name, in: 'header' }` | the header `name`                                                    |
| `apiKey` in query  | `{ type: 'apiKey', name, in: 'query' }`  | the query parameter `name`                                           |
| `apiKey` in cookie | `{ type: 'apiKey', name, in: 'cookie' }` | the `Cookie` header                                                  |
| `oauth2`           | `{ type: 'oauth2', scopes, flows }`      | `Authorization: Bearer <token>`                                      |
| `openIdConnect`    | `{ type: 'openIdConnect', scopes, url }` | `Authorization: Bearer <token>`                                      |

For a credential that no security scheme describes, such as a request signature, add a request interceptor.

## Add interceptors

`client.interceptors` has three stacks. Each handler gets the previous handler's value and returns the next, or nothing to keep it:

| Stack      | Runs                                                      | Gets and returns                                                                                                         |
| ---------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `request`  | Before the send.                                          | The [`ResolvedRequest`](https://kubb.dev/extensions/kubb-labs/plugin-axios/guides/transport#write-a-transport-function). |
| `response` | After decoding, before the status check and validator.    | A `DecodedResponse`: `data`, `status`, `statusText`, `headers`, `contentType`, `request`, and `response`.                |
| `error`    | On any failure, including aborts and a `ValidationError`. | The error, or another error to throw.                                                                                    |

```typescript
client.interceptors.request.use((request) => {
  request.headers['X-Request-ID'] = crypto.randomUUID()
  return request
})

client.interceptors.error.use((error) => {
  if (ResponseError.is(error) && error.status === 404) return new NotFoundError(error.message)
})
```

Handlers run in registration order, and `use` returns an id for `eject(id)` and `update(id, handler)`.

With `throwOnError: false`, a non-2xx response resolves, so no error handler runs for it.

### Native axios interceptors

For the native `InternalAxiosRequestConfig`, `AxiosResponse`, or `AxiosError`, register on `getAxiosInstance()`:

```typescript
getAxiosInstance().interceptors.request.use((config) => {
  config.headers.set('traceparent', currentTraceparent())
  return config
})
```

Native request interceptors run after the `client.interceptors.request` handlers, in reverse order of registration, as axios runs them. Native response interceptors see the raw bytes, before Kubb decodes them. An instance you pass to `createAxiosTransport` keeps its own interceptors.

## Retry a failed call

Retries are off by default. Set `retry` on the client or a call, where it merges per field. A number sets `limit`, and `false` sends the call once:

```typescript
client.setConfig({ retry: { limit: 3, delay: (retryCount) => 1000 * retryCount } })

await createOrder({ body, retry: { methods: ['POST'] } })
await chargeCard({ body, retry: false })
```

| Option        | What it does                                                                                                | Default                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `limit`       | How many times the call is sent again.                                                                      | `2`                                                |
| `methods`     | The methods that are safe to send twice.                                                                    | `GET`, `HEAD`, `OPTIONS`, `PUT`, `DELETE`, `TRACE` |
| `statusCodes` | The statuses that are retried.                                                                              | `408`, `429`, `500`, `502`, `503`, `504`           |
| `delay`       | `(retryCount) => milliseconds` to wait. `retryCount` starts at 1.                                           | Exponential from 300 ms with jitter, up to 30 s    |
| `shouldRetry` | `({ request, response, error, retryCount })` returns `true`, `false`, or `undefined` for the default check. | The status and error check                         |
| `onRetry`     | Runs before each wait, with the same context plus `delay`.                                                  | None                                               |

The client retries a status in `statusCodes` and any transport error, including its `timeout`. These rules hold even when `shouldRetry` returns `true`:

- `POST` and `PATCH` are retried only when `methods` names them.
- A stream request body is never retried.
- A `Retry-After` header sets the wait. When it asks for more than a minute, the call is not retried.
- An aborted `signal` stops the wait and the retries.
- Request interceptors and `auth` run once, so every retry sends the same headers.

A stream call uses `retry` to [reopen the stream](https://kubb.dev/extensions/kubb-labs/plugin-axios/guides/server-sent-events#stop-abort-and-resume).

## Less common cases

### Which server a call picks

For an operation or path with its own `servers`, the [`server.index`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#server) of `adapterOas` picks the entry, else the first. Kubb skips a relative URL such as `/v2`, or one with `{variable}` placeholders, and falls through to the next source.

### Named servers

When an OpenAPI 3.2 server has a `name`, `.kubb/client.ts` exports its URL in `servers`, so `client.setConfig({ baseURL: servers.staging })` picks the one named `staging`.

### Several security schemes

With several security requirements, the runtime sends the first one whose schemes all get a token. A header or query key you set yourself wins over the token. An `oauth2` scheme also passes `metadataUrl` to `auth` when the spec has one.

`.kubb/client.ts` exports the spec's schemes by name as `securitySchemes`, and each generated call points at its own, such as `security: [{ ...securitySchemes.petstore_auth, scopes: ['write:pets'] }]`.

### Mutual TLS

`securitySchemes` leaves out `mutualTLS`, a client certificate on the connection. The browser picks it itself. In Node.js, give an axios instance the certificate:

```typescript
import { Agent } from 'node:https'

const instance = axios.create({ httpsAgent: new Agent({ cert: readFileSync('client.crt'), key: readFileSync('client.key') }) })
client.setConfig({ transport: createAxiosTransport(instance) })
```

### Credentials with axios

`credentials` maps to axios's `withCredentials`: in the browser, only `'include'` sends cookies on a cross-origin call. The axios fetch adapter takes the value as is, and in the browser `'omit'` switches the call to it, because XHR cannot leave out same-origin cookies. An `options.adapter` on the call is always kept. An adapter on `getAxiosInstance()` is kept unless it equals axios's default adapter list, and a kept XHR adapter cannot leave out same-origin cookies for `'omit'`.
