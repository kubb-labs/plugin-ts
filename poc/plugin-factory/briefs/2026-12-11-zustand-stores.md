<!-- kubb brief v1 -->

# Zustand stores

## Goal

One zustand store per operation. A store calls the generated fetch client and keeps `data`, `error` and `status`.

## Inputs

- Spec: `examples/swr/petStore.yaml` (any OpenAPI 3 spec works).
- Depends on: `plugin-ts` (types) and `plugin-fetch` (clients).

## Output

- One file per operation: `stores/<tag>/use<OperationId>Store.ts`.
- Exports `<OperationId>Data`, `<OperationId>Store` and `use<OperationId>Store`.

## Examples (source of truth)

- `examples/stores/pet/useGetPetByIdStore.ts` (GET with a path param)
- `examples/stores/pet/useAddPetStore.ts` (POST with a body)
- `examples/stores/store/useGetInventoryStore.ts` (GET without params)

## Done when

- Kubb output matches every example after formatting.
- Two runs give the same hash.
- `examples/zustand` typechecks.
