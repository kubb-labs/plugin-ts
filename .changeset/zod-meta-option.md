---
'@kubb/plugin-zod': minor
---

Add the `meta` option to choose where a schema's `title`, `description`, `deprecated` and `examples` print: as JSDoc (`'jsdoc'`), as Zod metadata (`'schema'`), both (`['jsdoc', 'schema']`) or not at all (`'none'`). Pass one placement for every field or an object per field.

The default prints a description once, as `.describe()`, instead of both a JSDoc comment and a `.describe()` call. A schema with more metadata gets one `.meta({ title, description, deprecated, examples })` call instead of `.describe(…).meta({ examples })`, and `title` is printed. `deprecated` stays a JSDoc tag, now on object properties too. With `mini: true`, the metadata prints as `.check(z.describe(…))` or `.check(z.meta({ … }))`, which need Zod 4.2 or later; pass `meta: 'jsdoc'` to keep older Zod versions working.
