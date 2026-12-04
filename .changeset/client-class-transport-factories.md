---
'@kubb/plugin-fetch': minor
'@kubb/plugin-axios': minor
'@kubb/plugin-ky': minor
'@kubb/plugin-client': patch
---

Add `createFetch`, `createAxios`, and `createKy` to the generated `.kubb/client.ts`. Each returns a client that starts from `.kubb/config.ts` and takes nothing from the shared `client`. `createClient` copies the shared config instead.

```ts
import { createFetch } from './gen/.kubb/client'
import { getPetById } from './gen/clients/getPetById'

const api = createFetch({ baseURL: 'https://petstore.swagger.io/v2' })
await getPetById({ path: { petId: 1 }, client: api })
```

`.kubb/core.ts` changes on the next generate. `createClient` and `createClientCore` return the same callable client as before, so generated operations and custom clients need no change.
