import { ast } from '@internals/ast'
import { resolveClientOperation } from '@internals/client'
import { namedFile } from '@internals/shared'
import { hookFileName, hookFileVariants, resolveHookVariants } from '@internals/tanstack-query'
import { defineTemplate, file, withContext } from '@kubb/kit'
import { File, Type } from '@kubb/renderer-jsx'
import type { PluginReactQuery } from '../types'

/**
 * Emits the `HookOptions` type used by `customOptions`. Enabled when
 * `pluginReactQuery({ customOptions: { ... } })`. The generated type lists
 * every hook keyed by name so user-supplied options stay in sync with the
 * generated hooks at compile time.
 */
export const hookOptionsOperations = defineTemplate<PluginReactQuery>({
  kind: ast.node.kinds.operations,
  render({ operations: nodes }, ctx) {
    const { output, customOptions, override, include, exclude, hooks, client } = ctx.options

    if (!customOptions || !hooks) return null

    const name = ctx.resolver.hook.optionsName()
    const resolvedFile = namedFile({ name })
    const hookOptionsFile = {
      ...resolvedFile,
      baseName: `${name}.ts` as const,
      path: resolvedFile.path.replace(/[^/\\]+\.ts$/, `${name}.ts`),
    }

    const optionsImports: Array<ast.ImportNode> = []
    const hookOptions: Record<string, string> = {}

    for (const node of nodes) {
      if (!ast.http.isOperation(node)) continue
      if (!resolveClientOperation({ node, pluginName: client.pluginName })) continue
      // The options the per-operation templates get: this plugin's `override`, `include` and `exclude` applied.
      const operationOptions = ctx.resolver.default.options(node, { options: ctx.options, exclude, include, override })
      if (!operationOptions) continue
      // The rule the per-operation templates use, so a per-operation `query: false` or `suspense: false` skips the same hooks here.
      const enabled = resolveHookVariants(node, operationOptions)

      for (const namespace of Object.keys(hookFileVariants) as Array<keyof typeof hookFileVariants>) {
        if (!enabled[namespace]) continue
        // The plain query and the mutation are the `default` output of their template. Every other hook is a variant a filter can leave out.
        const variant = namespace === 'query' || namespace === 'mutation' ? 'default' : namespace
        // The variant's own options decide whether its hook is written and where, as in the template that writes it.
        const variantOptions = ctx.resolver.default.options(node, { options: ctx.options, exclude, include, override, variant })
        if (!variantOptions || !resolveHookVariants(node, variantOptions)[namespace]) continue
        const ns = ctx.resolver[namespace]
        const optionsName = ns.optionsName(node)
        const hookName = ns.name(node)
        // Each hook's options live in that hook's own file.
        const name = hookFileName({ resolver: ctx.resolver, node, variant: hookFileVariants[namespace] })
        const { path } = withContext({ ...ctx, options: variantOptions }, () => file(node, { name }))
        optionsImports.push(ast.factory.createImport({ names: [{ name: optionsName, space: 'value' }], path }))
        hookOptions[hookName] = `Partial<ReturnType<typeof ${optionsName}>>`
      }
    }

    return (
      <File
        baseName={hookOptionsFile.baseName}
        path={hookOptionsFile.path}
        meta={hookOptionsFile.meta}
        banner={ctx.resolver.default.banner(ctx.meta, { output, config: ctx.config, file: { path: hookOptionsFile.path, baseName: hookOptionsFile.baseName } })}
        footer={ctx.resolver.default.footer(ctx.meta, { output, config: ctx.config, file: { path: hookOptionsFile.path, baseName: hookOptionsFile.baseName } })}
      >
        {optionsImports.map((imp) => (
          <File.Import key={imp.path} {...imp} root={hookOptionsFile.path} />
        ))}
        <Type export name={name}>
          {`{ ${Object.keys(hookOptions)
            .map((key) => `${JSON.stringify(key)}: ${hookOptions[key]}`)
            .join(', ')} }`}
        </Type>
      </File>
    )
  },
})
