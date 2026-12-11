---
'@kubb/plugin-ts': patch
---

Print template literal keys for prefix `patternProperties` when `additionalProperties` is `false`, such as `` [key: `x-${string}`] ``. Several prefixes become a union. Without `additionalProperties: false` the key stays `string`. Add a `@contentSchema` JSDoc line to a string that holds JSON, encoded or not. Remove the empty `@description` above `Format:`.
