import { ast } from '@internals/ast'
import { resolveClientOperation, resolveOperationTypes } from '@internals/client'
import {
  getDefaultPageParamsWarning,
  HookFile,
  hookFileVariants,
  InfiniteQueryOptions,
  maybeRefOrGetter,
  QueryKey,
  resolveHookFile,
  resolveHookVariants,
  resolvePageParamType,
} from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Query } from '../components/Query.tsx'
import { QueryOptions } from '../components/QueryOptions.tsx'
import type { PluginVueQuery } from '../types'

// The composable each `ctx.variant` writes. A variant the config adds has none.
const QUERY_VARIANTS: Record<string, 'query' | 'infiniteQuery'> = { default: 'query', infiniteQuery: 'infiniteQuery' }

/**
 * Built-in template for the query composables. Emits one `useFoo`
 * composable per GET and QUERY operation (configurable via `query.methods`) plus the
 * matching `fooQueryKey` / `fooQueryOptions` helpers. The `infiniteQuery` variant writes `useFooInfinite` to its own
 * file, wiring the configured cursor path into TanStack Query's cursor-based pagination.
 */
export const queryOperation = defineTemplate<PluginVueQuery>({
  kind: ast.node.kinds.operation,
  variants: {
    infiniteQuery: ({ node, options }) => resolveHookVariants(node, options).infiniteQuery,
  },
  render(node, ctx) {
    const variant = Object.hasOwn(QUERY_VARIANTS, ctx.variant) ? QUERY_VARIANTS[ctx.variant] : undefined
    if (!variant || !ast.http.isOperation(node) || !resolveHookVariants(node, ctx.options)[variant]) return null
    const { query, infinite, client, hooks } = ctx.options

    const infiniteOptions = variant === 'infiniteQuery' && infinite ? infinite : null
    if (infiniteOptions) {
      const pageParamsWarning = getDefaultPageParamsWarning(node, infiniteOptions)
      if (pageParamsWarning) ctx.warn(pageParamsWarning)
    }

    const importPath = query ? query.importPath : '@tanstack/vue-query'

    // The registered contract client plugin owns the `<op>` the composable imports and calls.
    const contractOp = resolveClientOperation({ node, pluginName: client.pluginName })
    if (!contractOp) return null

    const variantResolver = ctx.resolver[variant]
    const queryName = variantResolver.name(node)
    const queryOptionsName = variantResolver.optionsName(node)
    const queryKeyName = variantResolver.keyName(node)
    const queryKeyTypeName = variantResolver.keyTypeName(node)

    const hook = resolveHookFile(node, {
      variant: hookFileVariants[variant],
      contractOp,
      returnType: ctx.options.returnType,
      keyTypeName: queryKeyTypeName,
      extraTypeNames: infiniteOptions
        ? [
            resolvePageParamType(node, {
              resolver: resolveOperationTypes().resolver,
              initialPageParam: infiniteOptions.initialPageParam,
              queryParam: infiniteOptions.queryParam,
            }).queryParamsTypeName,
          ]
        : [],
    })
    const { tsResolver } = hook
    const infix = infiniteOptions ? 'Infinite' : ''

    return (
      <HookFile
        hook={hook}
        imports={
          <File.Import
            names={[
              { name: 'toValue', space: 'value' },
              { name: 'MaybeRefOrGetter', space: 'type' },
            ]}
            path="vue"
          />
        }
      >
        <QueryKey
          name={queryKeyName}
          typeName={queryKeyTypeName}
          node={node}
          tsResolver={tsResolver}
          transformer={ctx.options.queryKey}
          variant={variant}
          memberTypeWrapper={maybeRefOrGetter}
          exportType
        />

        {infiniteOptions ? (
          <>
            <File.Import
              names={[
                { name: 'infiniteQueryOptions', space: 'value' },
                { name: 'InfiniteData', space: 'type' },
              ]}
              path={importPath}
            />
            <InfiniteQueryOptions
              name={queryOptionsName}
              clientName={contractOp.name}
              queryKeyName={queryKeyName}
              node={node}
              tsResolver={tsResolver}
              cursorParam={infiniteOptions.cursorParam}
              nextParam={infiniteOptions.nextParam}
              previousParam={infiniteOptions.previousParam}
              getNextPageParam={infiniteOptions.getNextPageParam}
              getPreviousPageParam={infiniteOptions.getPreviousPageParam}
              initialPageParam={infiniteOptions.initialPageParam}
              hasExplicitInitialPageParam={infiniteOptions.hasExplicitInitialPageParam}
              queryParam={infiniteOptions.queryParam}
              clientReturnType={contractOp.returnType}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
              queryKeyType="QueryKey"
              memberTypeWrapper={maybeRefOrGetter}
              unwrapName={(name) => `toValue(${name})`}
            />
          </>
        ) : (
          <>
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
          </>
        )}

        {(infiniteOptions || (query && hooks)) && (
          <>
            <File.Import
              names={[
                { name: `use${infix}Query`, space: 'value' },
                { name: 'QueryKey', space: 'type' },
                { name: 'QueryClient', space: 'type' },
                { name: `Use${infix}QueryOptions`, space: 'type' },
                { name: `Use${infix}QueryReturnType`, space: 'type' },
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
              infinite={infiniteOptions ?? undefined}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
            />
          </>
        )}
      </HookFile>
    )
  },
})
