---
'@kubb/plugin-zod': minor
---

Add the `meta` option to choose where a schema's `title`, `description`, `deprecated` and `examples` print: as JSDoc (`'jsdoc'`), as Zod metadata (`'schema'`), both (`['jsdoc', 'schema']`) or not at all (`false`). Pass one placement for every field or an object per field.

The default is `'jsdoc'`: metadata prints once, as a JSDoc comment above the schema const and above each object property, instead of both a JSDoc comment and a `.describe()` call. `title` is now printed, and examples move from `.meta({ examples })` to `@example` lines.

With `'schema'`, a description on its own prints as `.describe('…')` and anything more as one `.meta({ title, description, deprecated, examples })` call. With `mini: true`, it prints `.check(z.describe(…))` or `.check(z.meta({ … }))`, which need Zod 4.1.13 or later. A `$ref` no longer repeats the referenced schema's title and description where it is used.

**Generated schemas no longer carry a description at runtime by default.** `schema.description`, `z.toJSONSchema()` and the tool input schemas of `@kubb/plugin-mcp` no longer see it. To keep runtime descriptions, set `meta: { description: ['jsdoc', 'schema'] }`, or `meta: ['jsdoc', 'schema']` for all metadata.
