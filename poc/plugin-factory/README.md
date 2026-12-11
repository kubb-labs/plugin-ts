# Plugin factory proof of concept: zustand

Tests whether an agent can turn a brief and hand-written examples into a deterministic Kubb plugin.

## Flow

```text
brief + examples ──> agent follows skills/kubb-plugin ──> packages/plugin-zustand
                                                              │
examples/zustand <── kubb generate (no LLM, same output) <────┘
        │
        └──> verify.mjs: same hash twice, output == examples, tsc passes
```

## Files

| Path                                  | Role                                                         |
| ------------------------------------- | ------------------------------------------------------------ |
| `skills/kubb-plugin/SKILL.md`         | The steps the agent follows, each with a Verify gate.        |
| `briefs/2026-12-11-zustand-stores.md` | What to build, in a fixed format (`<!-- kubb brief v1 -->`). |
| `examples/stores/**`                  | Hand-written stores. The source of truth.                    |
| `verify.mjs`                          | The deterministic check.                                     |

The plugin lives in `packages/plugin-zustand` and the example project in `examples/zustand`.

## Run it

```sh
pnpm turbo run build --filter=@kubb/plugin-zustand
node poc/plugin-factory/verify.mjs
```

## Result

- Two runs give the same hash.
- The output matches all three examples (GET with a path param, POST with a body, GET without params).
- `examples/zustand` typechecks, including `src/usage.ts`, which checks that the stores keep the client's types.
- One example per shape was enough to generate stores for all 20 operations.
