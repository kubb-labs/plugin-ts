import { ast } from '@internals/ast'
import { casing, createResolver, withContext } from '@kubb/kit'
import type { PluginType, Resolver } from '@kubb/kit'
import { describe, expect, test } from 'vitest'
import { resolveImportLocation, resolverVariantResponse, writesDefaultVariant } from './resolver.ts'

const pet = ast.factory.createSchema({ type: 'object', name: 'Pet', properties: [] })
const getPet = ast.factory.createOperation({ operationId: 'getPet', method: 'GET', path: '/pet' })
const baseOptions = { output: { path: './types' }, group: { type: 'tag' as const } }

function inContext<TResult>({ variant, options, run }: { variant: string; options: object; run: () => TResult }): TResult {
  const ctx = { variant, options, plugin: { name: 'plugin-test', options: baseOptions }, resolver: createResolver({ pluginName: 'plugin-test' }) }
  return withContext(ctx as never, run)
}

describe('resolveImportLocation', () => {
  test('returns the output and group of the default variant itself', () => {
    const options = { output: { path: './models' }, group: null }

    expect(inContext({ variant: 'default', options, run: () => resolveImportLocation(pet) })).toStrictEqual({ output: options.output, group: undefined })
  })

  test('returns the base output and group for a variant that moves its own file', () => {
    const options = { ...baseOptions, output: { path: './legacy' } }

    expect(inContext({ variant: 'legacy', options, run: () => resolveImportLocation(pet) })).toStrictEqual({
      output: baseOptions.output,
      group: baseOptions.group,
    })
  })
})

describe('writesDefaultVariant', () => {
  test('is true when no filter removes the default variant', () => {
    expect(inContext({ variant: 'default', options: baseOptions, run: () => writesDefaultVariant(getPet) })).toBe(true)
  })

  test('is false when a variant filter excludes the default variant', () => {
    const options = { ...baseOptions, exclude: [{ type: 'variant', pattern: '^default$' }] }

    expect(inContext({ variant: 'default', options, run: () => writesDefaultVariant(getPet) })).toBe(false)
  })
})

describe('resolverVariantResponse', () => {
  test('appends the variant to the name without one', () => {
    const resolver = createResolver<PluginType<string, object, object, Resolver & typeof resolverVariantResponse>>({
      pluginName: 'plugin-test',
      name: (name) => casing.pascal(name),
      ...resolverVariantResponse,
    })
    const clip = ast.factory.createOperation({ operationId: 'getClip', method: 'GET', path: '/clip' })

    expect(resolver.response.status(clip, '200', { variant: 'json' })).toBe('GetClipStatus200Json')
    // A subtype that starts with a digit, such as `video/3gpp`, keeps its case.
    expect(resolver.response.status(clip, '200', { variant: '3gpp' })).toBe('GetClipStatus2003gpp')
    expect(resolver.response.body(clip, { variant: 'formData' })).toBe('GetClipBodyFormData')
    expect(resolver.response.body(clip)).toBe('GetClipBody')
  })
})
