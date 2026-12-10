---
'@kubb/plugin-react-query': patch
---

The query key type, such as `GetPetByIdQueryKey`, is now exported, as `@kubb/plugin-vue-query` already does. With `hooks: false` nothing used the type, so `tsc` failed with TS6196 under `noUnusedLocals`. You can now import the type from the generated file.
