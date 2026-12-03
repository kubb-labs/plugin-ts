import { adapterOas } from '@kubb/adapter-oas'
import { describe, expect, test } from 'vitest'
import * as z from 'zod'
import * as mini from 'zod/mini'
import { printerZod } from './printerZod.ts'
import { printerZodMini } from './printerZodMini.ts'

const fields = ['a', 'b', 'c', 'd', 'e']
const present = (...keys: Array<string>) => ({ required: keys })
const closedObject = (not: unknown) => ({
  type: 'object',
  additionalProperties: false,
  properties: Object.fromEntries(['id', ...fields].map((name) => [name, { type: 'string' }])),
  not,
})
// "At most one field is set", as protobuf-to-OpenAPI converters write it for a oneof of more than four fields.
const someButNotOne = { allOf: [{ anyOf: fields.map((name) => present(name)) }, { not: { oneOf: fields.map((name) => present(name)) } }] }

const document = {
  openapi: '3.1.0',
  info: { title: 'presence', version: '1' },
  paths: {},
  components: {
    schemas: {
      AtMostOne: closedObject(someButNotOne),
      ExactlyOne: closedObject({ anyOf: [someButNotOne, { not: { anyOf: fields.map((name) => present(name)) } }] }),
      AtMostOnePair: closedObject({ anyOf: [present('a', 'b'), present('a', 'c'), present('b', 'c')] }),
      OneOfKeys: { oneOf: [present('a'), present('b', 'c')] },
      OneOfObjects: {
        oneOf: [
          { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] },
          { type: 'object', properties: { b: { type: 'string' } }, required: ['b'] },
        ],
      },
    },
  },
}

describe.each([
  { name: 'Zod', createPrinter: printerZod, runtime: z, check: ".refine((value) => [['a'], ['b', 'c']].filter(" },
  { name: 'Zod Mini', createPrinter: printerZodMini, runtime: mini, check: ".check(z.refine((value) => [['a'], ['b', 'c']].filter(" },
])('$name oneOf of members that only require keys', async ({ createPrinter, runtime, check }) => {
  const { node: root } = await adapterOas({ validate: false }).parse({ type: 'data', data: JSON.stringify(document) })
  const print = (name: string, options: { oneOfType?: 'union' | 'xor' } = {}) => createPrinter(options).print(root.schemas.find((node) => node.name === name)!)
  const evaluate = (code: string | null): z.ZodType => new Function('z', `return ${code}`)(runtime)

  test.each([
    { input: { id: '1' }, valid: true },
    { input: { id: '1', a: 'x' }, valid: true },
    { input: { a: 'x' }, valid: true },
    { input: { id: '1', a: 'x', b: 'y' }, valid: false },
    { input: { a: 'x', b: 'y', c: 'z', d: 'w', e: 'v' }, valid: false },
  ])('checks at most one of five fields for $input', ({ input, valid }) => {
    expect(evaluate(print('AtMostOne')).safeParse(input).success).toBe(valid)
  })

  test.each([
    { input: { id: '1' }, valid: false },
    { input: { id: '1', a: 'x' }, valid: true },
    { input: { id: '1', a: 'x', b: 'y' }, valid: false },
  ])('checks exactly one of five fields for $input', ({ input, valid }) => {
    expect(evaluate(print('ExactlyOne')).safeParse(input).success).toBe(valid)
  })

  test.each([
    { input: { id: '1' }, valid: true },
    { input: { id: '1', a: 'x' }, valid: true },
    { input: { id: '1', a: 'x', c: 'y' }, valid: false },
  ])('checks at most one of three fields, written as forbidden pairs, for $input', ({ input, valid }) => {
    expect(evaluate(print('AtMostOnePair')).safeParse(input).success).toBe(valid)
  })

  test('keeps the members open and checks that exactly one member finds its keys', () => {
    const code = print('OneOfKeys')
    const schema = evaluate(code)

    expect(code).toContain(check)
    expect(schema.parse({ a: 1, other: 2 })).toEqual({ a: 1, other: 2 })
    expect(schema.safeParse({ b: 1, c: 2 }).success).toBe(true)
    expect(schema.safeParse({ b: 1 }).success).toBe(false)
    expect(schema.safeParse({ a: 1, b: 2, c: 3 }).success).toBe(false)
    expect(schema.safeParse({}).success).toBe(false)
    expect(schema.safeParse('a').success).toBe(false)
  })

  test("prints the members as declared under oneOfType 'xor'", () => {
    const code = print('OneOfKeys', { oneOfType: 'xor' })

    expect(code).toMatch(/^z\.xor\(\[\s+z\.object\(/)
    expect(evaluate(code).safeParse({ a: 1, other: 2 }).success).toBe(true)
    expect(evaluate(code).safeParse({ a: 1, b: 2, c: 3 }).success).toBe(false)
  })

  test('keeps members that declare their properties strict', () => {
    const schema = evaluate(print('OneOfObjects'))

    expect(schema.safeParse({ a: 'x' }).success).toBe(true)
    expect(schema.safeParse({ a: 'x', other: 1 }).success).toBe(false)
  })
})
