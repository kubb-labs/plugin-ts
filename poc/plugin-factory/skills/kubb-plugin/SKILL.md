---
name: kubb-plugin
description: Turns a brief and hand-written example files into a deterministic Kubb plugin. Use when someone wants Kubb to generate code that looks like files they already wrote.
---

# Kubb plugin from examples

The agent writes the plugin once. Kubb then reruns it with the same output every time.
Work through the states in order. Do not leave a state until its **Verify** passes.

## 1. Brief

Read or write `briefs/<date>-<slug>.md`. The first line is `<!-- kubb brief v1 -->`.
It names the goal, the spec, the plugins it depends on, the output path and the examples.

**Verify:** the brief lists at least two examples that differ in shape (for example a GET with params and a POST with a body).

## 2. Search before build

Check, in order: installed plugins, official `@kubb/plugin-*` packages, an option on an existing plugin, then a new plugin.

**Verify:** the brief records why an existing plugin is not enough.

## 3. Map examples to the AST

For each example, write down which part comes from the operation node: names (`resolveClientOperation`), the import path of the client, the method and path, and params.
Everything else is fixed template text.

**Verify:** no value in the example is left without a source.

## 4. Build

Create `packages/plugin-<name>` from `plugin-swr` as a reference:
`defineExtension` with `dependencies`, a resolver for file names, and one `defineTemplate` for operations.
Never call an LLM or read the clock from plugin code.

**Verify:** `pnpm turbo run build --filter=@kubb/plugin-<name>` passes.

## 5. Verify

Run `node poc/plugin-factory/verify.mjs`. It generates twice, compares hashes, and diffs the output against the examples.

**Verify:** the script exits 0 and the example project typechecks.

## 6. Sync

When an example changes, rerun state 3 to 5. The examples stay the source of truth; the plugin follows them.
