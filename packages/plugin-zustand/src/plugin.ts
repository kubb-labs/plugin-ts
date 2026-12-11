import { addTemplate, defineExtension, Resolver, setResolver, useConfig } from '@kubb/kit'
import { resolveContractClient } from '@internals/client'
import { compatibility } from '../kubb-extension.json'
import { version } from '../package.json'
import { resolverZustand } from './resolvers/resolverZustand.ts'
import { storeOperation } from './templates/store.tsx'
import type { PluginZustand, ResolverZustand } from './types.ts'

export const pluginZustandName = 'plugin-zustand' satisfies PluginZustand['name']

/**
 * Generates one zustand store per OpenAPI operation. Each store calls the client from a client
 * plugin such as `@kubb/plugin-fetch` and keeps `data`, `error` and `status`.
 *
 * @example
 * ```ts
 * import { defineConfig } from 'kubb/config'
 * import { pluginTs } from '@kubb/plugin-ts'
 * import { pluginFetch } from '@kubb/plugin-fetch'
 * import { pluginZustand } from '@kubb/plugin-zustand'
 *
 * export default defineConfig({
 *   input: './petStore.yaml',
 *   output: { path: './src/gen' },
 *   plugins: [pluginTs(), pluginFetch(), pluginZustand({ output: { path: './stores' } })],
 * })
 * ```
 */
export const pluginZustand = defineExtension<PluginZustand>({
  kind: 'plugin',
  meta: { name: pluginZustandName, version, compatibility },
  setup(options) {
    const { output = { path: 'stores', barrel: { type: 'named' } }, group, exclude = [], include, override = [], client, resolver: userResolver } = options

    const resolver = userResolver ? Resolver.merge<ResolverZustand>(resolverZustand, ...[userResolver].flat()) : resolverZustand

    setResolver(resolver)
    addTemplate(storeOperation)

    return {
      output,
      client: resolveContractClient({ plugin: pluginZustandName, client, plugins: useConfig().plugins }),
      group: group ?? null,
      exclude,
      include,
      override,
      resolver,
    }
  },
})

export default pluginZustand
