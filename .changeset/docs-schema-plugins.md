---
'@kubb/plugin-ts': patch
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
'@kubb/plugin-faker': patch
'@kubb/plugin-msw': patch
'@kubb/plugin-cypress': patch
'@kubb/plugin-redoc': patch
---

Shorter docs pages, with corrected format mappings for Zod and Valibot.

- Map `format: byte` to `z.base64()` in the Zod format table. Only `binary` maps to `z.instanceof(Blob)`.
- Say that the Valibot plugin writes `v.title()`, `v.description()`, and `v.metadata({ examples })`.
- Say that `format: int64` coerces only when the adapter types it as `bigint`.
