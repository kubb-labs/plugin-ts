import { ast } from '@internals/ast'
import { describe, expect, test } from 'vitest'
import { mutationKeyTransformer, queryKeyTransformer } from '@internals/tanstack-query'
import { resolverReactQuery } from '../resolvers/resolverReactQuery.ts'
import type { PluginReactQuery } from '../types.ts'
import { hookOptionsOperations } from './hookOptions.tsx'
import { resolverClient } from '@kubb/plugin-client'
import type { ClientResolvedOptions } from '@kubb/plugin-client'
import { createMockedAdapter, createMockedPlugin, createMultiPluginDriver, renderTemplate, testConfig } from '#mocks'

function createOptions(overrides: Partial<PluginReactQuery['resolvedOptions']> = {}): PluginReactQuery['resolvedOptions'] {
  return {
    client: { kind: 'contract', pluginName: 'plugin-axios' },
    queryKey: queryKeyTransformer,
    mutationKey: mutationKeyTransformer,
    query: { importPath: '@tanstack/react-query', methods: ['GET'] },
    mutation: { methods: ['POST', 'PUT', 'PATCH', 'DELETE'], importPath: '@tanstack/react-query' },
    suspense: false,
    infinite: false,
    customOptions: { importPath: './useOptions', name: 'useMyHookOptions' },
    hooks: true,
    exclude: [],
    include: undefined,
    override: [],
    output: { path: '.', mode: 'directory' },
    group: null,
    resolver: resolverReactQuery,
    ...overrides,
  }
}

const operationNodes = [
  ast.factory.createOperation({ operationId: 'getPetById', method: 'GET', path: '/pet/{petId}', tags: ['pet'], responses: [] }),
  ast.factory.createOperation({ operationId: 'deletePet', method: 'DELETE', path: '/pet/{petId}', tags: ['pet'], responses: [] }),
]

async function renderHookOptionsFiles(options: PluginReactQuery['resolvedOptions'], clientOptions: Partial<ClientResolvedOptions> = {}) {
  const plugin = createMockedPlugin<PluginReactQuery>({ name: 'plugin-react-query', options, resolver: resolverReactQuery })
  const axiosPlugin = createMockedPlugin({
    name: 'plugin-axios',
    options: { output: { path: './clients', mode: 'directory' }, group: null, ...clientOptions } as ClientResolvedOptions,
    resolver: resolverClient,
  })
  const driver = createMultiPluginDriver('hookOptions', { 'plugin-axios': axiosPlugin })

  await renderTemplate(hookOptionsOperations, operationNodes, {
    config: testConfig,
    adapter: createMockedAdapter(),
    driver,
    plugin,
    options,
    resolver: resolverReactQuery,
  })

  return driver.fileManager.files
}

async function renderHookOptionsSource(options: PluginReactQuery['resolvedOptions'], clientOptions: Partial<ClientResolvedOptions> = {}) {
  const files = await renderHookOptionsFiles(options, clientOptions)
  return files.flatMap((file) => file.sources.flatMap((source) => ast.node.getText(source.nodes ?? []))).join('\n')
}

describe('hookOptionsGenerator operations', () => {
  test('lists the query and mutation hooks', async () => {
    const source = await renderHookOptionsSource(createOptions())

    expect(source).toContain('"useGetPetById": Partial<ReturnType<typeof getPetByIdQueryOptions>>')
    expect(source).toContain('"useDeletePet": Partial<ReturnType<typeof deletePetMutationOptions>>')
  })

  test('skips an operation whose override sets query: false', async () => {
    const source = await renderHookOptionsSource(createOptions({ override: [{ type: 'operationId', pattern: 'getPetById', options: { query: false } }] }))

    expect(source).not.toContain('useGetPetById')
    expect(source).toContain('"useDeletePet"')
  })

  test('lists the suspense hook only for the operations that get one', async () => {
    const source = await renderHookOptionsSource(
      createOptions({ suspense: {}, override: [{ type: 'operationId', pattern: 'getPetById', options: { suspense: false } }] }),
    )
    const overridden = await renderHookOptionsSource(createOptions({ override: [{ type: 'operationId', pattern: 'getPetById', options: { suspense: {} } }] }))

    expect(source).toContain('"useGetPetById"')
    expect(source).not.toContain('useGetPetByIdSuspense')
    expect(overridden).toContain('"useGetPetByIdSuspense": Partial<ReturnType<typeof getPetByIdSuspenseQueryOptions>>')
  })

  test('skips a hook whose variant a filter leaves out', async () => {
    const source = await renderHookOptionsSource(createOptions({ suspense: {}, exclude: [{ type: 'variant', pattern: '^suspenseQuery$' }] }))
    const withoutDefault = await renderHookOptionsSource(createOptions({ suspense: {}, exclude: [{ type: 'variant', pattern: '^default$' }] }))

    expect(source).toContain('"useGetPetById"')
    expect(source).not.toContain('Suspense')
    expect(withoutDefault).toContain('"useGetPetByIdSuspense"')
    expect(withoutDefault).not.toContain('"useGetPetById"')
    expect(withoutDefault).not.toContain('"useDeletePet"')
  })

  test('follows a variant override that turns a hook off or moves its file', async () => {
    const off = await renderHookOptionsSource(
      createOptions({ suspense: {}, override: [{ type: 'variant', pattern: '^suspenseQuery$', options: { suspense: false } }] }),
    )
    const moved = await renderHookOptionsFiles(
      createOptions({
        suspense: {},
        override: [{ type: 'variant', pattern: '^suspenseQuery$', options: { output: { path: 'suspense', mode: 'directory' } } }],
      }),
    )
    const importPaths = moved.flatMap((file) => file.imports.map((item) => item.path))

    expect(off).toContain('"useGetPetById"')
    expect(off).not.toContain('Suspense')
    expect(importPaths.filter((path) => path.includes('Suspense'))).toEqual([expect.stringContaining('/suspense/useGetPetByIdSuspense')])
    expect(importPaths.filter((path) => !path.includes('Suspense'))).not.toContainEqual(expect.stringContaining('/suspense/'))
  })

  test('lists a hook that the variants option adds for one operation', async () => {
    const files = await renderHookOptionsFiles(
      createOptions({
        variants: [
          {
            type: 'operationId',
            pattern: 'getPetById',
            name: 'suspenseQuery',
            options: { suspense: {}, output: { path: 'suspense', mode: 'directory' } },
          },
        ],
      }),
    )
    const source = files.flatMap((file) => file.sources.flatMap((item) => ast.node.getText(item.nodes ?? []))).join('\n')
    const importPaths = files.flatMap((file) => file.imports.map((item) => item.path))

    expect(source).toContain('"useGetPetByIdSuspense": Partial<ReturnType<typeof getPetByIdSuspenseQueryOptions>>')
    expect(importPaths).toContainEqual(expect.stringContaining('/suspense/useGetPetByIdSuspense'))
  })

  test('skips an operation the client plugin excludes', async () => {
    const source = await renderHookOptionsSource(createOptions(), { exclude: [{ type: 'operationId', pattern: 'getPetById' }] })

    expect(source).not.toContain('useGetPetById')
    expect(source).toContain('"useDeletePet"')
  })
})
