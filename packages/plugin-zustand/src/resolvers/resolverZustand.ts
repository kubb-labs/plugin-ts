import { resolveOperationName } from '@internals/shared'
import { casing, createResolver, operationKey } from '@kubb/kit'
import type { PluginZustand } from '../types.ts'

/**
 * Default resolver for `@kubb/plugin-zustand`.
 *
 * @example
 * ```ts
 * resolverZustand.store.name(node)         // 'useGetPetByIdStore'
 * resolverZustand.store.typeName(node)     // 'GetPetByIdStore'
 * resolverZustand.store.dataTypeName(node) // 'GetPetByIdData'
 * ```
 */
export const resolverZustand = createResolver<PluginZustand>({
  pluginName: 'plugin-zustand',
  name: resolveOperationName,
  store: {
    name(node) {
      const name = `use${casing.capitalize(this.name(node.operationId))}Store`
      return this.resolveName({ key: operationKey(node, 'store', 'name'), name })
    },
    typeName(node) {
      const name = `${casing.capitalize(this.name(node.operationId))}Store`
      return this.resolveName({ key: operationKey(node, 'store', 'typeName'), name })
    },
    dataTypeName(node) {
      const name = `${casing.capitalize(this.name(node.operationId))}Data`
      return this.resolveName({ key: operationKey(node, 'store', 'dataTypeName'), name })
    },
  },
})
