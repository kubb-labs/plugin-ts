import type { ClientSelector, ResolvedContractClient } from '@internals/client'
import type { PluginOptions, ResolvedPluginOptions } from '@internals/shared/types'
import type { ast } from '@internals/ast'
import type { PluginType, Resolver, ResolverInput } from '@kubb/kit'

/**
 * Resolver for `@kubb/plugin-zustand`. Adds the names of the generated store.
 */
export type ResolverZustand = Resolver & {
  store: {
    /**
     * The store hook name.
     *
     * @example `resolver.store.name(node) // → 'useGetPetByIdStore'`
     */
    name(node: ast.OperationNode): string
    /**
     * The store state type name.
     *
     * @example `resolver.store.typeName(node) // → 'GetPetByIdStore'`
     */
    typeName(node: ast.OperationNode): string
    /**
     * The success data type name.
     *
     * @example `resolver.store.dataTypeName(node) // → 'GetPetByIdData'`
     */
    dataTypeName(node: ast.OperationNode): string
  }
}

export type PluginZustandOptions = PluginOptions<PluginZustandResolvedOptions> & {
  /**
   * Selects the client plugin the stores call. Auto-detected when one client plugin is registered.
   */
  client?: ClientSelector
  /**
   * Override naming conventions.
   */
  resolver?: ResolverInput<ResolverZustand>
}

export type PluginZustandResolvedOptions = ResolvedPluginOptions<PluginZustandResolvedOptions> & {
  client: ResolvedContractClient
  resolver: ResolverZustand
}

export type PluginZustand = PluginType<'plugin-zustand', PluginZustandOptions, PluginZustandResolvedOptions, ResolverZustand>

declare global {
  namespace Kubb {
    interface PluginRegistry {
      'plugin-zustand': PluginZustand
    }
  }
}
