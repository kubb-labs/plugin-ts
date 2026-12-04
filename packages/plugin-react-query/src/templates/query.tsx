import { ast } from '@internals/ast'
import { HookFile, InfiniteQueryOptions, QueryKey, type QueryHookVariant, resolveHookVariants, resolveQueryHook } from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Query } from '../components/Query.tsx'
import { QueryOptions } from '../components/QueryOptions.tsx'
import type { PluginReactQuery } from '../types'
import { withQueryKeyPath } from '../withQueryKey.ts'

type QueryFlavor = { variant: QueryHookVariant; suspense: boolean; hookImport: string; observerImports: Array<string> }

// What each flavor imports from TanStack Query, by the `ctx.variant` that renders it. The plain query is `default`.
const PLAIN_QUERY: QueryFlavor = { variant: 'query', suspense: false, hookImport: 'useQuery', observerImports: ['QueryObserverOptions', 'UseQueryResult'] }

const QUERY_FLAVORS = new Map<string, QueryFlavor>([
  ['default', PLAIN_QUERY],
  [
    'suspenseQuery',
    { variant: 'suspenseQuery', suspense: true, hookImport: 'useSuspenseQuery', observerImports: ['UseSuspenseQueryOptions', 'UseSuspenseQueryResult'] },
  ],
  [
    'infiniteQuery',
    { variant: 'infiniteQuery', suspense: false, hookImport: 'useInfiniteQuery', observerImports: ['InfiniteQueryObserverOptions', 'UseInfiniteQueryResult'] },
  ],
  [
    'suspenseInfiniteQuery',
    {
      variant: 'suspenseInfiniteQuery',
      suspense: true,
      hookImport: 'useSuspenseInfiniteQuery',
      observerImports: ['UseSuspenseInfiniteQueryOptions', 'UseSuspenseInfiniteQueryResult'],
    },
  ],
])

/**
 * Built-in template for the query hooks. Emits one `useFoo` hook per GET and QUERY operation (configurable via
 * `query.methods`) plus the matching `fooQueryKey` / `fooQueryOptions` helpers. Each other flavor is a variant with
 * its own file: `suspenseQuery` (`useFooSuspense`), `infiniteQuery` (`useFooInfinite`) and `suspenseInfiniteQuery`.
 * The variant picks the resolver namespace (`resolver.query`, `resolver.suspenseQuery`, ...) and the TanStack hook.
 */
export const queryOperation = defineTemplate<PluginReactQuery>({
  kind: ast.node.kinds.operation,
  variants: {
    suspenseQuery: ({ node, options }) => resolveHookVariants(node, options).suspenseQuery,
    infiniteQuery: ({ node, options }) => resolveHookVariants(node, options).infiniteQuery,
    suspenseInfiniteQuery: ({ node, options }) => resolveHookVariants(node, options).suspenseInfiniteQuery,
  },
  render(node, ctx) {
    // A kit without variants sets no `ctx.variant`. A variant the config adds under its own name writes the plain query with that variant's options.
    const flavor = QUERY_FLAVORS.get(ctx.variant ?? 'default') ?? PLAIN_QUERY
    const resolved = resolveQueryHook(node, { variant: flavor.variant, resolver: ctx.resolver, options: ctx.options })
    if (!resolved) return null
    const { variant, suspense, hookImport, observerImports } = flavor
    const {
      hook,
      infinite: infiniteOptions,
      name: queryName,
      optionsName: queryOptionsName,
      keyName: queryKeyName,
      keyTypeName: queryKeyTypeName,
      importPath,
    } = resolved
    const { contractOp } = hook
    const { customOptions } = ctx.options

    return (
      <HookFile hook={hook} imports={customOptions && <File.Import names={[{ name: customOptions.name, space: 'value' }]} path={customOptions.importPath} />}>
        <QueryKey
          name={queryKeyName}
          typeName={queryKeyTypeName}
          node={node}
          tsResolver={hook.tsResolver}
          transformer={ctx.options.queryKey}
          variant={variant}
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
              tsResolver={hook.tsResolver}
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
              tsResolver={hook.tsResolver}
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
                { name: hookImport, space: 'value' },
                ...['QueryKey', 'QueryClient', ...observerImports].map((name) => ({ name, space: 'type' as const })),
              ]}
              path={importPath}
            />
            <File.Import names={[{ name: 'withQueryKey', space: 'value' }]} root={hook.file.path} path={withQueryKeyPath(ctx.config)} />
            <Query
              name={queryName}
              queryOptionsName={queryOptionsName}
              queryKeyName={queryKeyName}
              queryKeyTypeName={queryKeyTypeName}
              node={node}
              tsResolver={hook.tsResolver}
              customOptions={customOptions}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
              suspense={suspense}
              infinite={infiniteOptions}
            />
          </>
        )}
      </HookFile>
    )
  },
})
