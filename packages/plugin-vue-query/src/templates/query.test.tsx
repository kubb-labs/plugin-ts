/** biome-ignore-all lint/suspicious/noTemplateCurlyInString: for test case */

import { ast } from '@internals/ast'
import type { PluginTs } from '@kubb/plugin-ts'
import { resolverTs } from '@kubb/plugin-ts'
import { resolverClient } from '@kubb/plugin-client'
import { describe, expect, test, vi } from 'vitest'
import { createMockedAdapter, createMockedPlugin, createMultiPluginDriver, matchFiles, renderTemplate, testConfig } from '#mocks'
import { mutationKeyTransformer } from '@internals/tanstack-query'
import { queryKeyTransformer, resolveInfiniteConfig } from '@internals/tanstack-query'
import type { KeyTransformer } from '@internals/tanstack-query'
import { resolverVueQuery } from '../resolvers/resolverVueQuery.ts'
import type { PluginVueQuery } from '../types.ts'
import { mutationOperation } from './mutation.tsx'
import { queryOperation } from './query.tsx'

const defaultOptions: PluginVueQuery['resolvedOptions'] = {
  client: { kind: 'contract', pluginName: 'plugin-axios' },
  queryKey: queryKeyTransformer,
  mutationKey: mutationKeyTransformer,
  query: {
    importPath: '@tanstack/vue-query',
    methods: ['GET'],
  },
  mutation: {
    methods: ['POST'],
    importPath: '@tanstack/vue-query',
  },
  infinite: false,
  output: { path: '.', mode: 'directory' },
  group: null,
  exclude: [],
  include: undefined,
  override: [],
  hooks: true,
  resolver: resolverVueQuery,
}

const mockedTsPlugin = createMockedPlugin<PluginTs>({
  name: 'plugin-ts',
  options: { output: { path: '.', mode: 'directory' }, group: null } as PluginTs['resolvedOptions'],
  resolver: resolverTs,
})

const mockedAxiosPlugin = createMockedPlugin({
  name: 'plugin-axios',
  options: { output: { path: './clients', mode: 'directory' }, group: null } as PluginTs['resolvedOptions'],
  resolver: resolverClient,
})

const plugins = { 'plugin-ts': mockedTsPlugin, 'plugin-axios': mockedAxiosPlugin }

const findByTagsNode = ast.factory.createOperation({
  operationId: 'findPetsByTags',
  method: 'GET',
  path: '/pet/findByTags',
  tags: ['pet'],
  parameters: [
    ast.factory.createParameter({
      name: 'tags',
      in: 'query',
      schema: ast.factory.createSchema({ type: 'array', items: [ast.factory.createSchema({ type: 'string' })] }),
      required: true,
    }),
    ast.factory.createParameter({ name: 'status', in: 'query', schema: ast.factory.createSchema({ type: 'string' }) }),
  ],
  responses: [
    ast.factory.createResponse({
      statusCode: '200',
      schema: ast.factory.createSchema({ type: 'object', properties: [] }),
      description: 'successful operation',
    }),
  ],
})

describe('queryGenerator operation', () => {
  const testData = [
    { name: 'findByTags', node: findByTagsNode, options: {} },
    {
      name: 'headersInQueryKey',
      node: ast.factory.createOperation({
        ...findByTagsNode,
        parameters: [
          ...findByTagsNode.parameters,
          ast.factory.createParameter({ name: 'X-Locale', in: 'header', required: true, schema: ast.factory.createSchema({ type: 'string' }) }),
        ],
      }),
      options: { queryKey: (props) => [...queryKeyTransformer(props), '...(headers ? [headers] : [])'] },
    },
  ] as const satisfies Array<{
    name: string
    node: ast.OperationNode
    options: Partial<PluginVueQuery['resolvedOptions']>
    baseURL?: string
  }>

  test.each(testData)('$name', async (props) => {
    const options: PluginVueQuery['resolvedOptions'] = {
      ...defaultOptions,
      ...props.options,
    }
    const plugin = createMockedPlugin<PluginVueQuery>({ name: 'plugin-vue-query', options, resolver: resolverVueQuery })
    const driver = createMultiPluginDriver(props.name, plugins)

    await renderTemplate(queryOperation, props.node, {
      config: testConfig,
      adapter: createMockedAdapter(),
      driver,
      plugin,
      options,
      resolver: resolverVueQuery,
    })

    await matchFiles(driver.fileManager.files, props.name)
  })
})

describe('queryGenerator queryKey', () => {
  test('passes the query variant to a custom queryKey', async () => {
    const queryKey = vi.fn<KeyTransformer>(queryKeyTransformer)
    const options: PluginVueQuery['resolvedOptions'] = { ...defaultOptions, queryKey }
    const plugin = createMockedPlugin<PluginVueQuery>({ name: 'plugin-vue-query', options, resolver: resolverVueQuery })
    const driver = createMultiPluginDriver('customQueryKey', plugins)

    await renderTemplate(queryOperation, findByTagsNode, {
      config: testConfig,
      adapter: createMockedAdapter(),
      driver,
      plugin,
      options,
      resolver: resolverVueQuery,
    })

    expect(queryKey.mock.calls.map(([props]) => props.variant)).toEqual(['query'])
  })

  test.each([
    { title: 'the infinite composable as the infiniteQuery variant', variant: 'infiniteQuery', infinite: true, files: ['useFindPetsByTagsInfinite.ts'] },
    { title: 'nothing for the infiniteQuery variant without infinite', variant: 'infiniteQuery', infinite: false, files: [] },
    { title: 'the plain query for a variant the config adds', variant: 'error', infinite: true, files: ['useFindPetsByTags.ts'] },
  ])('renders $title', async ({ variant, infinite, files }) => {
    const options: PluginVueQuery['resolvedOptions'] = {
      ...defaultOptions,
      hooks: true,
      infinite: infinite ? resolveInfiniteConfig({ queryParam: 'status' }) : false,
    }
    const plugin = createMockedPlugin<PluginVueQuery>({ name: 'plugin-vue-query', options, resolver: resolverVueQuery })
    const driver = createMultiPluginDriver('variants', plugins)

    await renderTemplate(queryOperation, findByTagsNode, {
      variant,
      config: testConfig,
      adapter: createMockedAdapter(),
      driver,
      plugin,
      options,
      resolver: resolverVueQuery,
    })

    expect(driver.fileManager.files.map((file) => file.baseName)).toEqual(files)
  })
})

describe('mutationGenerator variants', () => {
  test('writes the mutation composable for a variant the config adds under the name suspenseQuery', async () => {
    const addPetNode = ast.factory.createOperation({ operationId: 'addPet', method: 'POST', path: '/pet', tags: ['pet'], responses: [] })
    const plugin = createMockedPlugin<PluginVueQuery>({ name: 'plugin-vue-query', options: defaultOptions, resolver: resolverVueQuery })
    const driver = createMultiPluginDriver('suspenseQueryMutation', plugins)

    await renderTemplate(mutationOperation, addPetNode, {
      variant: 'suspenseQuery',
      config: testConfig,
      adapter: createMockedAdapter(),
      driver,
      plugin,
      options: defaultOptions,
      resolver: resolverVueQuery,
    })

    expect(driver.fileManager.files.map((file) => file.baseName)).toEqual(['useAddPet.ts'])
  })
})
