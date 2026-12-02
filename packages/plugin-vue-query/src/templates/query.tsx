import { ast } from '@internals/ast'
import { resolveClientOperation } from '@internals/client'
import { HookFile, QueryKey, resolveHookFile, resolveHookVariants } from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Query } from '../components/Query.tsx'
import { QueryOptions } from '../components/QueryOptions.tsx'
import { maybeRefOrGetter } from '@internals/tanstack-query'
import type { PluginVueQuery } from '../types'
import { infiniteQueryOperation } from './infiniteQuery.tsx'

/**
 * Built-in template for `useQuery` composables. Emits one `useFoo`
 * composable per GET and QUERY operation (configurable via `query.methods`) plus the
 * matching `fooQueryKey` / `fooQueryOptions` helpers. The `infiniteQuery` variant writes `useFooInfinite` to its own file.
 */
export const queryOperation = defineTemplate<PluginVueQuery>({
  kind: ast.node.kinds.operation,
  variants: {
    infiniteQuery: ({ node, options }) => resolveHookVariants(node, options).infiniteQuery,
  },
  render(node, ctx) {
    if (ctx.variant === 'infiniteQuery') return infiniteQueryOperation.render.call(ctx, node, ctx)
    // A variant the config adds has no composable.
    if (ctx.variant !== 'default') return null
    if (!ast.http.isOperation(node) || !resolveHookVariants(node, ctx.options).query) return null
    const { query, client, hooks } = ctx.options

    const importPath = query ? query.importPath : '@tanstack/vue-query'

    // The registered contract client plugin owns the `<op>` the composable imports and calls.
    const contractOp = resolveClientOperation({ node, pluginName: client.pluginName })
    if (!contractOp) return null

    const queryName = ctx.resolver.query.name(node)
    const queryOptionsName = ctx.resolver.query.optionsName(node)
    const queryKeyName = ctx.resolver.query.keyName(node)
    const queryKeyTypeName = ctx.resolver.query.keyTypeName(node)

    const hook = resolveHookFile(node, { contractOp, keyTypeName: queryKeyTypeName, returnType: ctx.options.returnType })
    const { tsResolver } = hook

    return (
      <HookFile
        hook={hook}
        imports={
          <>
            <File.Import
              names={[
                { name: 'toValue', space: 'value' },
                { name: 'MaybeRefOrGetter', space: 'type' },
              ]}
              path="vue"
            />
          </>
        }
      >
        <QueryKey
          name={queryKeyName}
          typeName={queryKeyTypeName}
          node={node}
          tsResolver={tsResolver}
          transformer={ctx.options.queryKey}
          variant="query"
          memberTypeWrapper={maybeRefOrGetter}
          exportType
        />

        <File.Import names={[{ name: 'queryOptions', space: 'value' }]} path={importPath} />

        <QueryOptions
          name={queryOptionsName}
          clientName={contractOp.name}
          queryKeyName={queryKeyName}
          node={node}
          tsResolver={tsResolver}
          clientReturnType={contractOp.returnType}
          returnType={hook.returnType}
          typedHeaders={hook.contractOp.typedHeaders}
        />

        {query && hooks && (
          <>
            <File.Import
              names={[
                { name: 'useQuery', space: 'value' },
                { name: 'QueryKey', space: 'type' },
                { name: 'QueryClient', space: 'type' },
                { name: 'UseQueryOptions', space: 'type' },
                { name: 'UseQueryReturnType', space: 'type' },
              ]}
              path={importPath}
            />
            <Query
              name={queryName}
              queryOptionsName={queryOptionsName}
              queryKeyName={queryKeyName}
              queryKeyTypeName={queryKeyTypeName}
              node={node}
              tsResolver={tsResolver}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
            />
          </>
        )}
      </HookFile>
    )
  },
})
