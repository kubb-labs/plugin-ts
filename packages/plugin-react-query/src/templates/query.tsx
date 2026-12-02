import { ast } from '@internals/ast'
import { resolveClientOperation, resolveOperationTypes } from '@internals/client'
import {
  getDefaultPageParamsWarning,
  HookFile,
  hookFileVariants,
  InfiniteQueryOptions,
  QueryKey,
  resolveHookFile,
  resolveHookVariants,
  resolvePageParamType,
} from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import type { TemplateContext } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Query } from '../components/Query.tsx'
import { QueryOptions } from '../components/QueryOptions.tsx'
import type { PluginReactQuery } from '../types'
import { withQueryKeyPath } from '../withQueryKey.ts'

type QueryTemplateVariant = 'query' | 'suspenseQuery' | 'infiniteQuery' | 'suspenseInfiniteQuery'

type QueryFlavor = { variant: QueryTemplateVariant; suspense: boolean; infinite: boolean; hookImport: string; observerImports: Array<string> }

// What each flavor imports from TanStack Query, by the `ctx.variant` that renders it. The plain query is `default`.
const QUERY_FLAVORS: Record<string, QueryFlavor> = {
  default: { variant: 'query', suspense: false, infinite: false, hookImport: 'useQuery', observerImports: ['QueryObserverOptions', 'UseQueryResult'] },
  suspenseQuery: {
    variant: 'suspenseQuery',
    suspense: true,
    infinite: false,
    hookImport: 'useSuspenseQuery',
    observerImports: ['UseSuspenseQueryOptions', 'UseSuspenseQueryResult'],
  },
  infiniteQuery: {
    variant: 'infiniteQuery',
    suspense: false,
    infinite: true,
    hookImport: 'useInfiniteQuery',
    observerImports: ['InfiniteQueryObserverOptions', 'UseInfiniteQueryResult'],
  },
  suspenseInfiniteQuery: {
    variant: 'suspenseInfiniteQuery',
    suspense: true,
    infinite: true,
    hookImport: 'useSuspenseInfiniteQuery',
    observerImports: ['UseSuspenseInfiniteQueryOptions', 'UseSuspenseInfiniteQueryResult'],
  },
}

// The flavor a render call writes. A variant the config adds has no hook, and neither has an operation without this flavor.
function resolveFlavor(node: ast.OperationNode, ctx: TemplateContext<PluginReactQuery>): QueryFlavor | null {
  const flavor = Object.hasOwn(QUERY_FLAVORS, ctx.variant) ? QUERY_FLAVORS[ctx.variant] : undefined
  return flavor && resolveHookVariants(node, ctx.options)[flavor.variant] ? flavor : null
}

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
    const flavor = resolveFlavor(node, ctx)
    if (!flavor || !ast.http.isOperation(node)) return null
    const { variant, suspense, infinite, hookImport, observerImports } = flavor
    const { query, infinite: infiniteConfig, client, customOptions, hooks } = ctx.options

    const infiniteOptions = infinite && infiniteConfig && typeof infiniteConfig === 'object' ? infiniteConfig : null
    if (infinite && !infiniteOptions) return null

    // The suspense infinite template skips the warning: the infinite one already emits it for this operation.
    if (variant === 'infiniteQuery' && infiniteOptions) {
      const pageParamsWarning = getDefaultPageParamsWarning(node, infiniteOptions)
      if (pageParamsWarning) ctx.warn(pageParamsWarning)
    }

    const contractOp = resolveClientOperation({ node, pluginName: client.pluginName })
    if (!contractOp) return null

    const importPath = query ? query.importPath : '@tanstack/react-query'
    const variantResolver = ctx.resolver[variant]
    const queryName = variantResolver.name(node)
    const queryOptionsName = variantResolver.optionsName(node)
    const queryKeyName = variantResolver.keyName(node)
    const queryKeyTypeName = variantResolver.keyTypeName(node)
    const tsResolver = resolveOperationTypes().resolver

    const hook = resolveHookFile(node, {
      variant: hookFileVariants[variant],
      contractOp,
      returnType: ctx.options.returnType,
      keyTypeName: queryKeyTypeName,
      extraTypeNames: infiniteOptions
        ? [
            resolvePageParamType(node, { resolver: tsResolver, initialPageParam: infiniteOptions.initialPageParam, queryParam: infiniteOptions.queryParam })
              .queryParamsTypeName,
          ]
        : [],
    })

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

        {(variant !== 'query' || (query && hooks)) && (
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
              infinite={infiniteOptions ? { initialPageParam: infiniteOptions.initialPageParam, queryParam: infiniteOptions.queryParam } : undefined}
            />
          </>
        )}
      </HookFile>
    )
  },
})
