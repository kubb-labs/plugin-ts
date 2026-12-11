---
# The extension manifest: the same keys as kubb-extension.json, which `manifest` writes from here.
kind: plugin
name: plugin-zustand
export: pluginZustand
displayName: Zustand (PoC)
description: Generates one zustand store per operation that calls the generated client.
category: framework
tags: [zustand, react, state, codegen, openapi]
maintainers:
  - name: Stijn Van Hulle
    github: stijnvanhulle
optionalDependencies: [plugin-ts]
requires: [types]
runtimeDependencies:
  zustand: ^5.0.0
compatibility:
  kubb: '>=5.27.1'
  node: '>=22.22'
role: consumer

# How the factory builds and checks it. Not part of kubb-extension.json.
factory:
  spec: 1
  package: packages/plugin-zustand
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
  checks: [deterministic, examples, typecheck]
---

# Zustand stores

## Why a new plugin

`plugin-swr` and `plugin-react-query` cache per hook call. A zustand store keeps one shared state per operation, outside React.

## Rules the examples do not show

- Name: `use<OperationId>Store`, with the types `<OperationId>Store` and `<OperationId>Data`.
- `run` takes the same arguments as the client and calls `.unwrap()`, so the client plugin must return its full result.
- `run` never throws. It stores the error and returns `undefined`.
