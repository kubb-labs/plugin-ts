---
'@kubb/plugin-ts': patch
---

A discriminated union no longer collapses to `never` when the discriminator property is a shared enum and `enum.type` is `'enum'` or `'constEnum'`. The discriminant now names the enum member, such as `Cat & { petType: PetType.cat }`, and the file imports the enum.
