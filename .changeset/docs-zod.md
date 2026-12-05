---
'@kubb/plugin-zod': patch
---

Shorter docs pages, with corrected format mappings and coercion notes.

- Map `format: byte` to `z.base64()` in the format table. Only `binary` maps to `z.instanceof(Blob)`.
- Say that only `format: int64` fields typed as `bigint` always coerce.
