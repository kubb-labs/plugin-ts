---
'@kubb/plugin-zod': patch
---

Narrow the `is*` and `assert*` type guards to `z.input<typeof schema>` instead of the output type. `validate` checks the value before defaults and transforms run, so a guard that passed could promise a field the value does not have. Call `parse` to get the output type.
