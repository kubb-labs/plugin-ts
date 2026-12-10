# Call operations

Use the generated `useSWR` and `useSWRMutation` hooks, and skip or freeze a request.

## What each plugin generates

Each hook and its helpers live in one file, such as `src/gen/hooks/useGetPetById.ts`.

| Operation                                   | Exports                                                         |
| ------------------------------------------- | --------------------------------------------------------------- |
| Query (`GET`, `QUERY`)                      | `getPetByIdQueryKey`, `getPetByIdQueryOptions`, `useGetPetById` |
| Mutation (`POST`, `PUT`, `PATCH`, `DELETE`) | `updatePetMutationKey`, `useUpdatePet`                          |
| Server-Sent Events or JSON Lines            | Nothing. Call the client function directly.                     |

## Call a hook

The examples set [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter so `petId` is a `number`. Path keys keep their spec names unless you set [`pathParamsCasing`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#pathparamscasing).

::tabs

:::tabs-item{label="Query"}

The first argument takes the request groups: `path`, `query`, `headers`. The second takes SWR options (`SWRConfiguration`) in `query`, request config such as `baseURL` in `client`, and the Kubb options `shouldFetch` and `immutable`. `immutable: true` sets `revalidateIfStale`, `revalidateOnFocus`, and `revalidateOnReconnect` to `false`, though options in `query` still win.

```typescript
const { data, error } = useGetPetById({ path: { petId: 1 } }, { query: { refreshInterval: 30_000 } })
```

:::

:::tabs-item{label="Mutation"}

A mutation hook takes only the options object, with `mutation`, `client`, and `shouldFetch`. Pass the request groups to `trigger`. To revalidate an entry, pass its `queryKey` helper to SWR's `mutate`, as [SWR keys](https://kubb.dev/extensions/kubb-labs/plugin-swr/guides/query-keys) explains.

```typescript
const { trigger } = useAddPet({ mutation: { onSuccess: () => mutate(findPetsByStatusQueryKey({ query: { status: 'available' } })) } })

await trigger({ body: { name: 'Fluffy', photoUrls: [] } })
```

:::

::

## Skip requests until ready

`shouldFetch: false` gives SWR a `null` key, so SWR waits until it is `true`. On a mutation hook, it makes `trigger` throw a missing-key error.

```typescript
useGetPetById({ path: { petId: petId ?? 0 } }, { shouldFetch: petId != null })
```

## Handle errors

Each hook calls the client with `throwOnError: true`, so a failed request sets SWR's `error`, typed from the spec's error responses. Set the base URL, auth, and interceptors on your client plugin.
