---
'@kubb/plugin-react-query': patch
---

The query key type, such as `GetPetByIdQueryKey`, is now exported, as the mutation key type already is. With `hooks: false` nothing used the type, so `tsc` failed with TS6196 under `noUnusedLocals`.
