---
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
'@kubb/plugin-client': patch
---

Add `createFetch`, `createAxios`, and `createKy` to the generated `.kubb/client.ts`. Each returns a client that starts from the spec's config and takes nothing from the shared `client`, where `createClient` copies the shared config.

```ts
import { createFetch } from './gen/.kubb/client'

const api = createFetch({ baseURL: 'https://petstore.swagger.io/v2' })
await getPetById({ path: { petId: 1 }, client: api })
```

The runtime in `.kubb/core.ts` now keeps a client's config and interceptors in a class. `createClient` and `createClientCore` return the same callable client as before, so generated operations and custom clients need no change.
