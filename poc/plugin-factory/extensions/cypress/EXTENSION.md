---
kind: plugin
name: plugin-cypress
export: pluginCypress
displayName: Cypress
description: Generates a typed cy.request() wrapper per OpenAPI operation, so your Cypress tests call the API through helpers and catch broken calls at compile time.
category: testing
icon:
  light: https://kubb.dev/feature/cypress.svg
tags:
  - cypress
  - e2e-testing
  - api-testing
  - test-generation
  - codegen
  - openapi
docs: https://kubb.dev/extensions/kubb-labs/plugin-cypress
maintainers:
  - name: Stijn Van Hulle
    github: stijnvanhulle
dependencies:
  - plugin-ts
compatibility:
  kubb: ">=5.27.1"
  node: ">=22.22"
options:
  - key: outputPath
    path:
      - output
      - path
    label: Output Path
    description: Output folder for generated files
    type: text
    default: cypress
  - key: barrel
    path:
      - output
      - barrel
    label: Barrel
    description: How index.ts barrel files are generated
    type: select
    default:
      type: named
    choices:
      - label: named
        value:
          type: named
      - label: named (nested)
        value:
          type: named
          nested: true
      - label: all
        value:
          type: all
      - label: all (nested)
        value:
          type: all
          nested: true
      - label: false (disabled)
        value: false
  - key: outputMode
    path:
      - output
      - mode
    label: Output Mode
    description: How the plugin consolidates its code into files. File mode writes everything into a single file, so the output path must include a file extension and cannot be grouped.
    type: select
    default: directory
    choices:
      - label: directory (one file per schema)
        value: directory
      - label: file (single file)
        value: file
  - key: group
    path:
      - group
    label: Group
    description: Group generated operations by OpenAPI tag or path
    type: select
    default: null
    choices:
      - label: none
        value: null
      - label: by tag
        value:
          type: tag
      - label: by path
        value:
          type: path
  - key: excludeTags
    path:
      - exclude
    label: Exclude Tags
    description: Comma-separated OpenAPI tags to exclude from generation
    type: list
    item:
      type: tag
      pattern: $item
  - key: includeTags
    path:
      - include
    label: Include Tags
    description: Comma-separated OpenAPI tags to include. Only operations with these tags are generated
    type: list
    item:
      type: tag
      pattern: $item
  - key: baseURL
    path:
      - baseURL
    label: Base URL
    description: Custom base URL for generated tests
    type: text
  - key: banner
    path:
      - output
      - banner
    label: Banner
    description: Text added at the top of every generated file
    type: text
  - key: footer
    path:
      - output
      - footer
    label: Footer
    description: Text added at the end of every generated file
    type: text
factory:
  spec: 1
  version: 5.5.1
  package: packages/plugin-cypress
  project: examples/cypress
  output: src/gen/cypress
  reference: plugin-fetch
  examples:
    - operation: getPetById
      shape: GET with a path param
      file: examples/petRequests/getPetById.ts
      generated: petRequests/getPetById.ts
    - operation: addPet
      shape: POST with a body
      file: examples/petRequests/addPet.ts
      generated: petRequests/addPet.ts
    - operation: getInventory
      shape: GET without params
      file: examples/storeRequests/getInventory.ts
      generated: storeRequests/getInventory.ts
    - operation: findPetsByStatus
      shape: GET with optional query params
      file: examples/petRequests/findPetsByStatus.ts
      generated: petRequests/findPetsByStatus.ts
    - operation: getSession
      shape: GET with cookie params
      file: examples/sessionRequests/getSession.ts
      generated: sessionRequests/getSession.ts
    - operation: getCertificate
      shape: GET with a placeholder the spec does not declare
      file: examples/orgRequests/getCertificate.ts
      generated: orgRequests/getCertificate.ts
  history:
    - version: 5.0.0
      prompt: One typed cy.request() helper per operation. Path params, query and body come from the plugin-ts types, the response is the typed body, and baseURL is prepended when set.
      examples:
        - petRequests/getPetById.ts
        - petRequests/addPet.ts
        - storeRequests/getInventory.ts
        - petRequests/findPetsByStatus.ts
    - version: 5.3.0
      prompt: Send cookie params as one Cookie header, and only when the call passes cookies, so Cypress keeps its own cookies otherwise. A form cookie with explode true sends one cookie per item.
      examples:
        - sessionRequests/getSession.ts
    - version: 5.5.1
      prompt: Keep a {placeholder} in the URL as written when the spec declares no path param for it.
      examples:
        - orgRequests/getCertificate.ts
  checks:
    - deterministic
    - examples
    - typecheck
---

# Cypress requests

## Why a new plugin

`plugin-fetch` returns a promise. A Cypress test chains commands, so each helper returns `Cypress.Chainable` from
`cy.request()`.

## Rules the examples do not show

- The last parameter is always `options: Partial<Cypress.RequestOptions> = {}`, spread last, so a test can override
  anything.
- `baseURL` is prepended to every URL when set. Without it the URL is the operation path, so Cypress resolves it
  against its own `baseUrl`.
- A body that is one number or has no schema type is cast to `Cypress.RequestBody`.
- Names are camelCase, like `plugin-fetch`. Files follow the `group` option.
- An OpenAPI 3.2 `style: cookie` param is sent without percent-encoding, and throws on a value it cannot send.
