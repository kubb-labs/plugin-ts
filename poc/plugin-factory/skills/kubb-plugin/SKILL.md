---
name: kubb-plugin
description: Turns hand-written example files into a deterministic Kubb plugin, defined by an EXTENSION.md file with `kind: plugin`. Use when someone wants Kubb to generate code that looks like files they already wrote.
---

# Kubb plugin from examples

The agent writes the plugin once. Kubb then reruns it with the same output every time.
Every extension is defined by `extensions/<name>/EXTENSION.md`. Its `kind` picks the skill: `plugin` loads this one, `adapter` and `parser` load `kubb-adapter` and `kubb-parser`.
Work through the states in order. Do not leave a state until its **Verify** passes.

## 1. Define

Write `extensions/<name>/EXTENSION.md`. The frontmatter has two halves:

- **The extension manifest:** the keys of `kubb-extension.json` (`kind`, `name`, `export`, `displayName`, `description`, `requires`, `runtimeDependencies`, `compatibility`, `role` and the rest). Kubb's own `isExtensionManifest` and `manifestProblems` check it.
- **`factory`:** how the factory builds and checks the extension.

| `factory` key | Meaning                                                                             |
| ------------- | ----------------------------------------------------------------------------------- |
| `spec`        | Always `1`.                                                                         |
| `package`     | Where the extension code lives, such as `packages/plugin-zustand`.                  |
| `project`     | The example project that runs it.                                                   |
| `output`      | The generated folder inside `project`.                                              |
| `examples`    | `operation`, `shape`, `file` (hand-written) and `generated` (path inside `output`). |
| `checks`      | Any of `deterministic`, `examples`, `typecheck`.                                    |

The body holds why the extension exists and the rules the examples cannot show.

**Verify:** `node poc/plugin-factory/kubb-plugin.mjs validate extensions/<name>/EXTENSION.md` passes. It needs at least two examples of different shapes.

## 2. Search before build

Check, in order: installed plugins, official `@kubb/plugin-*` packages, an option on an existing plugin, then a new plugin.

**Verify:** the body of EXTENSION.md says why an existing plugin is not enough.

## 3. Map examples to the AST

For each example, write down which part comes from the operation node: names (`resolveClientOperation`), the import path of the client, the method and path, and params.
Everything else is fixed template text.

**Verify:** no value in the example is left without a source.

## 4. Build

Create the `package` from `plugin-swr` as a reference, then run `kubb-plugin.mjs manifest` to write its `kubb-extension.json` from the frontmatter:
`defineExtension`, a resolver for names, and one `defineTemplate` for operations.
Never call an LLM or read the clock from plugin code.

**Verify:** `pnpm turbo run build --filter=@kubb/<name>` passes.

## 5. Verify

Run `node poc/plugin-factory/kubb-plugin.mjs verify extensions/<name>/EXTENSION.md --json`.

**Verify:** `ok` is `true`.

## 6. Sync

When an example changes, `verify` fails on that example. Rerun state 3 to 5. The examples stay the source of truth; the plugin follows them.
