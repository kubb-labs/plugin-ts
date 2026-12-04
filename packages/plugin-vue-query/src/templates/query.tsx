import { ast } from '@internals/ast'
import {
  HookFile,
  InfiniteQueryOptions,
  maybeRefOrGetter,
  QueryKey,
  type QueryHookVariant,
  resolveHookVariants,
  resolveQueryHook,
} from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Query } from '../components/Query.tsx'
import { QueryOptions } from '../components/QueryOptions.tsx'
import type { PluginVueQuery } from '../types'

// The composable each built-in `ctx.variant` writes.
const QUERY_VARIANTS = new Map<string, QueryHookVariant>([
  ['default', 'query'],
  ['infiniteQuery', 'infiniteQuery'],
])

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
    // A kit without variants sets no `ctx.variant`. A variant the config adds under its own name writes the plain query with that variant's options.
    const variant = QUERY_VARIANTS.get(ctx.variant ?? 'default') ?? 'query'
    const resolved = resolveQueryHook(node, { variant, resolver: ctx.resolver, options: ctx.options })
    if (!resolved) return null
    const {
      hook,
      infinite: infiniteOptions,
      name: queryName,
      optionsName: queryOptionsName,
      keyName: queryKeyName,
      keyTypeName: queryKeyTypeName,
      importPath,
    } = resolved
    const { contractOp, tsResolver } = hook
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

        {resolved.hasHook && (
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
              infinite={infiniteOptions}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
            />
          </>
        )}
      </HookFile>
    )
  },
})
