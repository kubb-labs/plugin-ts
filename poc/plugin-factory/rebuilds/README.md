# Rebuilds

A rebuild tests the factory. An agent with no context rebuilds an official plugin from its EXTENSION.md, its examples
and the Studio skills, with the original source removed. The result is kept as a patch against the original, so the
real plugin stays in place.

## plugin-cypress

Input: `extensions/cypress/EXTENSION.md` at 5.5.1, its six examples, and the `kubb-extension` and `kubb-plugin`
skills. The agent could read other plugins and `internals/`, but not git history or any copy of the original.

| Check                                          | Result                         |
| ---------------------------------------------- | ------------------------------ |
| `verify`: deterministic, 6 examples, typecheck | All pass, on the first run     |
| Build, `tsc`, oxlint, oxfmt                    | Pass                           |
| Template tests                                 | 9 pass, one golden file each   |
| Source size, without tests                     | 321 lines; the original is 300 |

Apply it with `git apply poc/plugin-factory/rebuilds/plugin-cypress.patch` to compare.

What the skills missed, from the agent's report:

1. The reference table points at `plugin-cypress`, the plugin being rebuilt, and `factory.reference: plugin-fetch` has
   no template. `plugin-msw` was the useful reference.
2. The skills assume the Studio MCP tools. Without them, `kubb-plugin.mjs validate` and `manifest` do the same job.
3. `buildRequestParamsSignature` needs `{ isConfigurable: false }`, and a body with several content types becomes
   `Pick<XOptions, 'body'>`. Neither is written down.
4. Cookie rules live in `plugin-client`'s cookie serializer: `explode ?? style === 'cookie'`.
5. The AST helpers for "a number body or no schema type" (`ast.schema.is(..., 'untyped')`, `ast.ref.getSchema`) are
   not listed.
6. A URL that keeps an undeclared `{placeholder}` needs its own splitter; no helper does it.
7. Golden files match the examples only when the template test copies the example project's output and group
   options. The test harness is not described.
