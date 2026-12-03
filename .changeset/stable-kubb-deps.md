---
'@kubb/plugin-axios': patch
'@kubb/plugin-ts': patch
'@kubb/plugin-valibot': patch
'@kubb/plugin-zod': patch
---

Depend on Kubb `^5.30.1` instead of the `0.0.0-canary-20261202080329` canary. The previous release pinned `@kubb/ast`, `@kubb/kit`, `@kubb/renderer-jsx`, and `@kubb/parser-ts` to that canary, so installing it pulled canary builds next to a stable `kubb`.
