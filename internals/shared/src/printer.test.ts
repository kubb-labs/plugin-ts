import { Diagnostics } from '@kubb/kit'
import { describe, expect, test } from 'vitest'
import { requirePrinter } from './printer.ts'

describe('requirePrinter', () => {
  test('returns the printer the plugin registered', () => {
    const printer = { print: () => 'string' }

    expect(requirePrinter({ printer, plugin: { name: 'plugin-mock' } })).toBe(printer)
  })

  test('throws a diagnostic naming the plugin when it has no printer', () => {
    const run = () => requirePrinter({ printer: undefined, plugin: { name: 'plugin-mock' } })

    expect(run).toThrow(Diagnostics.Error)
    expect(run).toThrow('Plugin "plugin-mock" has no printer')
  })
})
