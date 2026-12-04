import { ast } from '@internals/ast'
import { resolveClientOperation } from '@internals/client'
import { namedFile } from '@internals/shared'
import { hookFileName, hookFileVariants, resolveHookVariants } from '@internals/tanstack-query'
import { defineTemplate, file, withContext } from '@kubb/kit'
import type { TemplateContext } from '@kubb/kit'
import { File, Type } from '@kubb/renderer-jsx'
import type { PluginReactQuery } from '../types'

type HookEntry = { hookName: string; optionsName: string; path: string }

// Whether a `variants` entry adds `variant` for `node`. A fresh `options` object, since kit caches the result per options object and node.
function addsVariant({ node, variant, ctx }: { node: ast.OperationNode; variant: string; ctx: TemplateContext<PluginReactQuery> }): boolean {
  return (ctx.options.variants ?? []).some((entry) => entry.name === variant && ctx.resolver.default.options(node, { options: {}, include: [entry] }) !== null)
}

// The hooks one operation gets, each with the file its options helper lives in.
function resolveHookEntries(node: ast.OperationNode, ctx: TemplateContext<PluginReactQuery>): Array<HookEntry> {
  const { override, include, exclude, variants, client } = ctx.options
  if (!ast.http.isOperation(node) || !resolveClientOperation({ node, pluginName: client.pluginName })) return []
  // The operation's own options: this plugin's `override`, `include` and `exclude` applied. `null` when they leave it out.
  const nodeOptions = ctx.resolver.default.options(node, { options: ctx.options, exclude, include, override })
  if (!nodeOptions) return []
  const nodeHooks = resolveHookVariants(node, nodeOptions)

  return (Object.keys(hookFileVariants) as Array<keyof typeof hookFileVariants>).flatMap((namespace) => {
    // The plain query and the mutation are the `default` output of their template. Every other hook is a variant a filter can leave out.
    const variant = namespace === 'query' || namespace === 'mutation' ? 'default' : namespace
    // Like kit's visitor, the node's options decide whether a variant renders, unless a `variants` entry adds it.
    if (variant !== 'default' && !nodeHooks[namespace] && !addsVariant({ node, variant, ctx })) return []
    // The variant's own options decide whether the template writes its hook, and where.
    const options = ctx.resolver.default.options(node, { options: ctx.options, exclude, include, override, variants, variant })
    if (!options || !resolveHookVariants(node, options)[namespace]) return []
    const ns = ctx.resolver[namespace]
    // Each hook's options live in that hook's own file.
    const name = hookFileName({ resolver: ctx.resolver, node, variant: hookFileVariants[namespace] })
    const { path } = withContext({ ...ctx, options }, () => file(node, { name }))

    return [{ hookName: ns.name(node), optionsName: ns.optionsName(node), path }]
  })
}

/**
 * Emits the `HookOptions` type used by `customOptions`. Enabled when
 * `pluginReactQuery({ customOptions: { ... } })`. The generated type lists
 * every hook keyed by name so user-supplied options stay in sync with the
 * generated hooks at compile time.
 */
export const hookOptionsOperations = defineTemplate<PluginReactQuery>({
  kind: ast.node.kinds.operations,
  render({ operations: nodes }, ctx) {
    const { output, customOptions, hooks } = ctx.options

    if (!customOptions || !hooks) return null

    const name = ctx.resolver.hook.optionsName()
    const resolvedFile = namedFile({ name })
    const hookOptionsFile = {
      ...resolvedFile,
      baseName: `${name}.ts` as const,
      path: resolvedFile.path.replace(/[^/\\]+\.ts$/, `${name}.ts`),
    }

    const entries = nodes.flatMap((node) => resolveHookEntries(node, ctx))

    return (
      <File
        baseName={hookOptionsFile.baseName}
        path={hookOptionsFile.path}
        meta={hookOptionsFile.meta}
        banner={ctx.resolver.default.banner(ctx.meta, { output, config: ctx.config, file: { path: hookOptionsFile.path, baseName: hookOptionsFile.baseName } })}
        footer={ctx.resolver.default.footer(ctx.meta, { output, config: ctx.config, file: { path: hookOptionsFile.path, baseName: hookOptionsFile.baseName } })}
      >
        {entries.map(({ optionsName, path }) => (
          <File.Import key={path} names={[{ name: optionsName, space: 'value' }]} path={path} root={hookOptionsFile.path} />
        ))}
        <Type export name={name}>
          {`{ ${entries.map(({ hookName, optionsName }) => `${JSON.stringify(hookName)}: Partial<ReturnType<typeof ${optionsName}>>`).join(', ')} }`}
        </Type>
      </File>
    )
  },
})
