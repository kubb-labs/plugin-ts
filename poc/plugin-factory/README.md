# Plugin factory proof of concept: zustand

Tests whether an agent can turn hand-written examples into a deterministic Kubb plugin.

## Flow

```text
plugins/zustand/PLUGIN.md ──> agent follows skills/kubb-plugin ──> packages/plugin-zustand
  (frontmatter + examples)                                               │
                                                                         │
examples/zustand <── kubb generate (no LLM, same output) <───────────────┘
        │
        └──> kubb-plugin.mjs verify PLUGIN.md: same hash twice, output == examples, tsc passes
```

## Files

| Path                          | Role                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `plugins/zustand/PLUGIN.md`   | The plugin definition: a skill of `kind: kubb-plugin`. Tools read its frontmatter.        |
| `plugins/zustand/examples/**` | Hand-written stores. The source of truth.                                                 |
| `skills/kubb-plugin/SKILL.md` | The steps the agent follows, each with a Verify gate.                                     |
| `kubb-plugin.mjs`             | The CLI: `validate` checks the frontmatter, `verify` runs its checks. Both take `--json`. |

The plugin lives in `packages/plugin-zustand` and the example project in `examples/zustand`.

## Run it

```sh
pnpm turbo run build --filter=@kubb/plugin-zustand
node poc/plugin-factory/kubb-plugin.mjs verify poc/plugin-factory/plugins/zustand/PLUGIN.md
```

## Result

- Two runs give the same hash.
- The output matches all three examples (GET with a path param, POST with a body, GET without params).
- `examples/zustand` typechecks, including `src/usage.ts`, which checks that the stores keep the client's types.
- One example per shape was enough to generate stores for all 20 operations.
- `validate` refuses a path that leaves the repository, and `verify` fails when an example changes.
