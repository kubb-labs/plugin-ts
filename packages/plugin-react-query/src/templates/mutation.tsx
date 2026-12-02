import { ast } from '@internals/ast'
import { HookFile, MutationKey, resolveMutationHook } from '@internals/tanstack-query'
import { defineTemplate } from '@kubb/kit'
import { File } from '@kubb/renderer-jsx'
import { Mutation } from '../components/Mutation.tsx'
import { MutationOptions } from '../components/MutationOptions.tsx'
import type { PluginReactQuery } from '../types'

/**
 * Built-in template for `useMutation` hooks. Emits one `useFoo` hook
 * per POST/PUT/DELETE operation (configurable via `mutation.methods`) plus
 * the matching `fooMutationKey` / `fooMutationOptions` helpers.
 */
export const mutationOperation = defineTemplate<PluginReactQuery>({
  kind: ast.node.kinds.operation,
  render(node, ctx) {
    const hook = resolveMutationHook(node, { variant: ctx.variant, options: ctx.options })
    if (!hook) return null
    const { mutation, customOptions, hooks } = ctx.options

    const importPath = mutation ? mutation.importPath : '@tanstack/react-query'

    const mutationHookName = ctx.resolver.mutation.name(node)
    const mutationOptionsName = ctx.resolver.mutation.optionsName(node)
    const mutationKeyName = ctx.resolver.mutation.keyName(node)

    const { tsResolver } = hook

    return (
      <HookFile hook={hook} imports={customOptions && <File.Import names={[{ name: customOptions.name, space: 'value' }]} path={customOptions.importPath} />}>
        <MutationKey name={mutationKeyName} node={node} transformer={ctx.options.mutationKey} />

        <File.Import names={[{ name: 'mutationOptions', space: 'value' }]} path={importPath} />

        <MutationOptions
          name={mutationOptionsName}
          clientName={hook.contractOp.name}
          mutationKeyName={mutationKeyName}
          node={node}
          tsResolver={tsResolver}
          clientReturnType={hook.contractOp.returnType}
          returnType={hook.returnType}
          typedHeaders={hook.contractOp.typedHeaders}
        />

        {mutation && hooks && (
          <>
            <File.Import
              names={[
                { name: 'useMutation', space: 'value' },
                { name: 'UseMutationOptions', space: 'type' },
                { name: 'UseMutationResult', space: 'type' },
                { name: 'QueryClient', space: 'type' },
              ]}
              path={importPath}
            />
            <Mutation
              name={mutationHookName}
              mutationOptionsName={mutationOptionsName}
              mutationKeyName={mutationKeyName}
              node={node}
              tsResolver={tsResolver}
              customOptions={customOptions}
              returnType={hook.returnType}
              typedHeaders={hook.contractOp.typedHeaders}
            />
          </>
        )}
      </HookFile>
    )
  },
})
