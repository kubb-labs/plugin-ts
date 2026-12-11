# Configure requests

Set the base URL, auth, headers, interceptors, and retries on the generated Ky client, for every call or for one.

## Where settings apply

Generated functions send through the shared `client` from `.kubb/client.ts`, unless a call passes its own:

| Scope               | How                         | Effect                                                                                                                                                      |
| ------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every call          | `client.setConfig({ ... })` | Merges into the shared config. `headers`, `mediaTypes`, and `serializer` merge per key. Header names match case-insensitively, and the later spelling wins. |
| A separate client   | `createClient({ ... })`     | Copies the shared config, without its interceptors.                                                                                                         |
| A standalone client | `createKy({ ... })`         | Starts from `.kubb/config.ts` only, and sends through Ky.                                                                                                   |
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
| 4     | `client.setConfig({ baseURL })`.                                                                                       |
| 5     | The plugin's [`baseURL`](https://kubb.dev/extensions/kubb-labs/plugin-ky/options#baseurl) option.                      |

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

| Stack      | Runs                                                      | Gets and returns                                                                                                      |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `request`  | Before the send.                                          | The [`ResolvedRequest`](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/transport#write-a-transport-function). |
| `response` | After decoding, before the status check and validator.    | A `DecodedResponse`: `data`, `status`, `statusText`, `headers`, `contentType`, `request`, and `response`.             |
| `error`    | On any failure, including aborts and a `ValidationError`. | The error, or another error to throw.                                                                                 |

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

### Native Ky hooks

For the native `Request` and `Response`, pass [Ky hooks](https://github.com/sindresorhus/ky#hooks) in `options`, such as `client.setConfig({ options: { hooks: { beforeRequest: [addTraceparent] } } })`:

- `beforeRequest` hooks run after the `client.interceptors.request` handlers.
- `afterResponse` hooks see the raw response, before Kubb decodes it and before the response interceptors.
- `hooks` in a call's `options` replace the client's `hooks` instead of merging.
- An instance passed to `createKyTransport` runs its own hooks before the ones in `options`.

## Retry a failed call

Retries are off by default. Set `retry` on the client or a call, where it merges per field. A number sets `limit`, and `false` sends the call once. With `retry` on, Ky's own retry is off for that call:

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

The client retries a status in `statusCodes` and any transport error, including Ky's `timeout`. These rules hold even when `shouldRetry` returns `true`:

- `POST` and `PATCH` are retried only when `methods` names them.
- A stream request body is never retried.
- A `Retry-After` header sets the wait. When it asks for more than a minute, the call is not retried.
- An aborted `signal` stops the wait and the retries.
- Request interceptors and `auth` run once, so every retry sends the same headers.

A stream call uses `retry` to [reopen the stream](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/server-sent-events#stop-abort-and-resume).

## Less common cases

### Which server a call picks

For an operation or path with its own `servers`, the [`server.index`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#server) of `adapterOas` picks the entry, else the first. Kubb skips a relative URL such as `/v2`, or one with `{variable}` placeholders, and falls through to the next source.

### Named servers

When an OpenAPI 3.2 server has a `name`, `.kubb/client.ts` exports its URL in `servers`, so `client.setConfig({ baseURL: servers.staging })` picks the one named `staging`.

### Several security schemes

With several security requirements, the runtime sends the first one whose schemes all get a token. A header or query key you set yourself wins over the token. An `oauth2` scheme also passes `metadataUrl` to `auth` when the spec has one.

`.kubb/client.ts` exports the spec's schemes by name as `securitySchemes`, and each generated call points at its own, such as `security: [{ ...securitySchemes.petstore_auth, scopes: ['write:pets'] }]`.

### Mutual TLS

`securitySchemes` leaves out `mutualTLS`, a client certificate on the connection. In Node.js, send through an undici `Agent` that holds the certificate, with a [custom transport](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/transport). The browser picks the certificate itself.
