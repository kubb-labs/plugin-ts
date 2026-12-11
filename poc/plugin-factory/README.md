# Plugin factory proof of concept: zustand

Tests whether an agent can turn hand-written examples into a deterministic Kubb plugin.

## Flow

```text
extensions/zustand/EXTENSION.md
  kind: plugin ──────────> loads skills/kubb-plugin/SKILL.md
  manifest keys ─────────> kubb-plugin.mjs manifest ──> packages/plugin-zustand/kubb-extension.json
  factory.examples ──────> agent writes packages/plugin-zustand
                                         │
examples/zustand <── kubb generate (no LLM, same output)
        │
        └──> kubb-plugin.mjs verify: same hash twice, output == examples, tsc passes
```

## Files

| Path                              | Role                                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `extensions/zustand/EXTENSION.md` | The definition. The frontmatter is the extension manifest (`kind: plugin`) plus a `factory` block.                                                                   |
| `extensions/zustand/examples/**`  | Hand-written stores. The source of truth.                                                                                                                            |
| `skills/kubb-plugin/SKILL.md`     | The skill for `kind: plugin`: steps with a Verify gate each.                                                                                                         |
| `kubb-plugin.mjs`                 | The CLI. `validate` checks the frontmatter and names the skill for its `kind`. `manifest` writes `kubb-extension.json`. `verify` runs the checks. All take `--json`. |

The plugin lives in `packages/plugin-zustand` and the example project in `examples/zustand`.

## Run it

```sh
pnpm turbo run build --filter=@kubb/plugin-zustand
node poc/plugin-factory/kubb-plugin.mjs verify poc/plugin-factory/extensions/zustand/EXTENSION.md
```

## Result

- Two runs give the same hash.
- The output matches all three examples (GET with a path param, POST with a body, GET without params).
- `examples/zustand` typechecks, including `src/usage.ts`, which checks that the stores keep the client's types.
- One example per shape was enough to generate stores for all 20 operations.
- `validate` refuses a path that leaves the repository, an unknown `kind`, and a `kubb-extension.json` that differs from the frontmatter.
- `verify` fails when an example changes.
