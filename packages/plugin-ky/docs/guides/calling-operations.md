# Call operations

Call a generated function, read its typed result, and set per-call options.

## Call an operation

Pass each request part the operation declares under its own key: `path`, `query`, `headers`, `cookies`, or `body`. An operation without required parameters takes no argument:

```typescript
const { data } = await getPetById({ path: { petId: 1 } }) // the parsed pet

await updatePet({ path: { petId: 1 }, headers: { 'X-Request-ID': 'r-1' }, body: { name: 'Rex' } })
await getStatus()
```

The examples set [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype). With the default `bigint`, an `int64` id takes `1n`. For the shared keys and `pathParamsCasing`, see [Call operations](https://kubb.dev/extensions/kubb-labs/plugin-client/guides/calling-operations) in `@kubb/plugin-client`. A `matrix` path parameter keeps its spec name.

## Read the result

A call resolves to a `RequestResult`, a union narrowed by `status`:

```typescript
type RequestResult = {
  status: number
  data: TData // success body, undefined on an error
  error: TError // error body, undefined on a success
  contentType: string | undefined // without parameters
  headers: Headers // `get` suggests the declared names
  request: Request // rebuilt from the resolved request
  response: Response // native
}
```

With the default `throwOnError: true`, a resolved call is a success. With several success statuses, check `result.status === 200` before reading `data`.

## Unwrap the success body

`.unwrap()` resolves to the success body. On a non-2xx response it throws a `ResponseError`, or with `throwOnError: false` rejects with the error body:

```typescript
const pet = await getPetById({ path: { petId: 1 } }).unwrap()
```

For the body from every call, set [`returnType: 'data'`](https://kubb.dev/extensions/kubb-labs/plugin-ky/options#returntype) on the plugin.

## Set the content type

For an operation with several content types, a `contentType` string or `request` sets `Content-Type`, and `response` sets `Accept`:

```typescript
await uploadAvatar({ path: { petId: 1 }, body: avatarBlob, contentType: 'image/png' })
await getPet({ path: { petId: 1 }, contentType: { request: 'application/json', response: 'application/xml' } })
```

## Pass native Ky options

Pass `options` for [Ky options](https://github.com/sindresorhus/ky#options) such as `timeout` and `hooks`, or `fetch` settings such as `cache`. `client.setConfig({ options })` sets shared defaults, and per-call options win. Kubb sets the method, headers, body, and signal, and sets `throwHttpErrors: false` to read the status itself. `options` does not take `json`, `prefix`, or `searchParams`, so pass `body`, `baseURL`, and `query` on the call.

The client sets Ky's `retry` to `0`, so each call is sent once unless you set the client's [`retry`](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/configure-requests#retry-a-failed-call). Ky's `timeout` keeps its default of 10 seconds to get the response headers, and `false` turns it off.

## Build a URL without sending

`client.getUrl` builds the URL a request would use, with the same base URL and serialization:

```typescript
const url = client.getUrl({ url: '/pets/{petId}', path: { petId: 1 }, query: { fields: 'name' } })
// https://petstore.swagger.io/v2/pets/1?fields=name
```

## Less common cases

### Retry with the Ky option

The client's `retry` also retries an error status, and turns Ky's `retry` off for that call. Ky's own `retry` retries only a network error, for the methods in `retry.methods`, which leaves out `POST` and `PATCH`. To retry a status such as `503` with Ky, return `ky.retry()` from an `afterResponse` hook, and stop at the limit so the call gets the last response:

```typescript
client.setConfig({
  options: {
    retry: { limit: 2 },
    hooks: {
      afterResponse: [({ response, retryCount, options }) => (response.status === 503 && retryCount < options.retry.limit ? ky.retry() : undefined)],
    },
  },
})
```

> [!WARNING]
> `ky.retry()` skips Ky's `retry.methods` check, so this hook also resends a `POST`. Check `request.method` in the hook when that is not safe.

### TRACE operations

Kubb generates a call for a `trace` operation, but Ky sends through `fetch`, which rejects the `TRACE` method. Use `@kubb/plugin-axios` or a [custom transport](https://kubb.dev/extensions/kubb-labs/plugin-ky/guides/transport) for it.
