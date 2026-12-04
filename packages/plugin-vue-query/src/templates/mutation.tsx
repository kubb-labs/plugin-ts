import { ast } from '@internals/ast'
import { requestGroupOrder } from '@internals/shared'
import { HookFile, MutationKey, defineMutationTemplate } from '@internals/tanstack-query'
import { File } from '@kubb/renderer-jsx'
import { Mutation } from '../components/Mutation.tsx'
import type { PluginVueQuery } from '../types'
import { queryOperation } from './query.tsx'

/**
 * Built-in template for `useMutation` composables. Emits one
 * `useFoo` composable per POST/PUT/DELETE operation (configurable
 * via `mutation.methods`) plus the matching `fooMutationKey` helper.
 */
export const mutationOperation = defineMutationTemplate<PluginVueQuery>({
  queryVariants: Object.keys(queryOperation.variants ?? {}),
  render(node, ctx, { hook, importPath, hasHook }) {
    const mutationHookName = ctx.resolver.mutation.name(node)
    const mutationKeyName = ctx.resolver.mutation.keyName(node)

    // The contract body unwraps each request group with `toValue()`, so it needs the runtime import.
    const groups = ast.http.getRequestGroups(node)
    const hasRequestGroups = requestGroupOrder.some((key) => groups[key])

    return (
      <HookFile
        hook={hook}
        imports={
          <>
            <File.Import
              names={[...(hasRequestGroups ? [{ name: 'toValue', space: 'value' as const }] : []), { name: 'MaybeRefOrGetter', space: 'type' }]}
              path="vue"
            />
          </>
        }
      >
        <MutationKey name={mutationKeyName} node={node} transformer={ctx.options.mutationKey} />

        {hasHook && (
          <>
            <File.Import
              names={[
                { name: 'useMutation', space: 'value' },
                { name: 'MutationObserverOptions', space: 'type' },
                { name: 'QueryClient', space: 'type' },
              ]}
              path={importPath}
            />
            <Mutation
              name={mutationHookName}
              clientName={hook.contractOp.name}
              node={node}
              tsResolver={hook.tsResolver}
              mutationKeyName={mutationKeyName}
              clientReturnType={hook.contractOp.returnType}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
            />
          </>
        )}
      </HookFile>
    )
  },
})
