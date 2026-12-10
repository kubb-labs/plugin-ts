# Call operations

Use the generated TanStack Query hooks and factories in React: queries, mutations, infinite lists, and suspense.

## What each plugin generates

Each hook and its helpers live in one file, such as `src/gen/hooks/useGetPetById.ts`.

| Operation                                   | Exports                                                                                             |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Query (`GET`, `QUERY`)                      | `getPetByIdQueryKey`, `getPetByIdQueryOptions`, plus `useGetPetById` with `hooks`                   |
| Mutation (`POST`, `PUT`, `PATCH`, `DELETE`) | `updatePetMutationKey`, `updatePetMutationOptions`, plus `useUpdatePet` with `hooks`                |
| Infinite, with `infinite` and `hooks`       | `findPetsByTagsInfiniteQueryKey`, `findPetsByTagsInfiniteQueryOptions`, `useFindPetsByTagsInfinite` |
| Suspense, with `suspense` and `hooks`       | `useGetPetByIdSuspense`, plus `useFindPetsByTagsSuspenseInfinite` with `infinite`                   |
| Server-Sent Events or JSON Lines            | Nothing. Call the client function directly.                                                         |

## Call a hook

The examples set `hooks: true` and [`integerType: 'number'`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#integertype) on the adapter so `petId` is a `number`. Path keys keep their spec names unless you set [`pathParamsCasing`](https://kubb.dev/extensions/kubb-labs/adapter-oas/options#pathparamscasing).

::tabs

:::tabs-item{label="Query"}

The first argument takes the request groups: `path`, `query`, `headers`. The second takes TanStack Query options in `query`, with `query.client` for the `QueryClient`, and request config such as `baseURL` or `signal` in `client`. Infinite and suspense hooks take the same arguments.

```typescript
const { data, error } = useGetPetById(
  { path: { petId: 1 } },
  { query: { staleTime: 60_000 }, client: { baseURL: 'https://api.example.com/v1' } },
)
```

:::

:::tabs-item{label="Mutation"}

A mutation hook takes only the options object, with `mutation` and `client`. Pass the request groups to `mutate` or `mutateAsync`.

```typescript
const queryClient = useQueryClient()
const { mutate } = useDeletePet({ mutation: { onSuccess: () => queryClient.invalidateQueries() } })

mutate({ path: { petId: 1 } })
```

:::

::

[Infinite queries](https://kubb.dev/extensions/kubb-labs/plugin-react-query/guides/infinite-queries) covers the infinite config.

## Prefetch and invalidate

The factories work without `hooks`, outside a component:

```typescript
await queryClient.prefetchQuery(getPetByIdQueryOptions({ path: { petId: 1 } }))
queryClient.invalidateQueries({ queryKey: getPetByIdQueryKey({ path: { petId: 1 } }) })
```

[TanStack Query keys](https://kubb.dev/extensions/kubb-labs/plugin-react-query/guides/query-keys) shows the default keys. To share options across hooks, set [`customOptions`](https://kubb.dev/extensions/kubb-labs/plugin-react-query/options#customoptions).

## Handle errors

Each hook calls the client with `throwOnError: true`, so a failed request sets TanStack Query's `error`, typed from the spec's error responses. Set the base URL, auth, and interceptors on your client plugin.
