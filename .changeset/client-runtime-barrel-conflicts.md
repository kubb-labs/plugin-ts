---
'@kubb/plugin-client': patch
'@kubb/plugin-fetch': patch
'@kubb/plugin-axios': patch
'@kubb/plugin-ky': patch
---

Import `isResponseError` and `ResponseError` from the generated index without a bundler conflict.

```diff
- import { isResponseError } from './gen/.kubb/client'
+ import { isResponseError } from './gen'
```
