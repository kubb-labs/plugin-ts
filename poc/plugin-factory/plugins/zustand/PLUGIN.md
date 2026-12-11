---
kind: kubb-plugin
spec: 1
name: plugin-zustand
description: One zustand store per operation that calls the generated client and keeps data, error and status.
package: packages/plugin-zustand
dependsOn:
  - plugin-ts
  - plugin-fetch
project: examples/zustand
output: src/gen/stores
examples:
  - operation: getPetById
    shape: GET with a path param
    file: examples/stores/pet/useGetPetByIdStore.ts
    generated: pet/useGetPetByIdStore.ts
  - operation: addPet
    shape: POST with a body
    file: examples/stores/pet/useAddPetStore.ts
    generated: pet/useAddPetStore.ts
  - operation: getInventory
    shape: GET without params
    file: examples/stores/store/useGetInventoryStore.ts
    generated: store/useGetInventoryStore.ts
checks:
  - deterministic
  - examples
  - typecheck
---

# Zustand stores

## Why a new plugin

`plugin-swr` and `plugin-react-query` cache per hook call. A zustand store keeps one shared state per operation, outside React.

## Rules the examples do not show

- Name: `use<OperationId>Store`, with the types `<OperationId>Store` and `<OperationId>Data`.
- `run` takes the same arguments as the client and calls `.unwrap()`, so the client plugin must return its full result.
- `run` never throws. It stores the error and returns `undefined`.
