---
name: kubb-plugin
description: Turns hand-written example files into a deterministic Kubb plugin, defined by a PLUGIN.md file. Use when someone wants Kubb to generate code that looks like files they already wrote.
---

# Kubb plugin from examples

The agent writes the plugin once. Kubb then reruns it with the same output every time.
Every plugin is defined by `plugins/<name>/PLUGIN.md`, a skill of `kind: kubb-plugin`. Tools read its frontmatter; people and agents read its body.
Work through the states in order. Do not leave a state until its **Verify** passes.

## 1. Define

Write `plugins/<name>/PLUGIN.md`. The frontmatter holds what tools need:

| Key            | Meaning                                                                             |
| -------------- | ----------------------------------------------------------------------------------- |
| `kind`, `spec` | Always `kubb-plugin` and `1`.                                                       |
| `name`         | `plugin-<name>`.                                                                    |
| `package`      | Where the plugin code lives, such as `packages/plugin-zustand`.                     |
| `dependsOn`    | Plugins whose output the generated code imports.                                    |
| `project`      | The example project that runs the plugin.                                           |
| `output`       | The generated folder inside `project`.                                              |
| `examples`     | `operation`, `shape`, `file` (hand-written) and `generated` (path inside `output`). |
| `checks`       | Any of `deterministic`, `examples`, `typecheck`.                                    |

The body holds why the plugin exists and the rules the examples cannot show.

**Verify:** `node poc/plugin-factory/kubb-plugin.mjs validate plugins/<name>/PLUGIN.md` passes. It needs at least two examples of different shapes.

## 2. Search before build

Check, in order: installed plugins, official `@kubb/plugin-*` packages, an option on an existing plugin, then a new plugin.

**Verify:** the body of PLUGIN.md says why an existing plugin is not enough.

## 3. Map examples to the AST

For each example, write down which part comes from the operation node: names (`resolveClientOperation`), the import path of the client, the method and path, and params.
Everything else is fixed template text.

**Verify:** no value in the example is left without a source.

## 4. Build

Create the `package` from `plugin-swr` as a reference:
`defineExtension`, a resolver for names, and one `defineTemplate` for operations.
Never call an LLM or read the clock from plugin code.

**Verify:** `pnpm turbo run build --filter=@kubb/<name>` passes.

## 5. Verify

Run `node poc/plugin-factory/kubb-plugin.mjs verify plugins/<name>/PLUGIN.md --json`.

**Verify:** `ok` is `true`.

## 6. Sync

When an example changes, `verify` fails on that example. Rerun state 3 to 5. The examples stay the source of truth; the plugin follows them.
