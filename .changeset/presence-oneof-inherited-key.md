---
'@kubb/plugin-zod': patch
'@kubb/plugin-valibot': patch
---

Check the keys of a key-only `oneOf` member or `if`, `then` and `else` as own keys. An inherited key such as `toString` made `oneOf: [{ required: [toString] }]` accept `{}`.
