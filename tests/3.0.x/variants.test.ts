import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { adapterOas } from '@kubb/adapter-oas'
import { Hookable, createKubb } from '@kubb/core'
import { parserTs } from '@kubb/parser-ts'
import { pluginFaker } from '@kubb/plugin-faker'
import { pluginMsw } from '@kubb/plugin-msw'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginZod } from '@kubb/plugin-zod'
import { type Config, Diagnostics, fsStorage, type KubbHooks } from 'kubb/kit'
import { describe, expect, test } from 'vitest'

const dirname = path.dirname(fileURLToPath(import.meta.url))

async function generate({ plugins, check }: { plugins: Config['plugins']; check: (output: string) => Promise<void> }): Promise<void> {
  const output = await fs.mkdtemp(path.join(dirname, '.variants-'))
  try {
    const { diagnostics } = await createKubb(
      {
        root: dirname,
        input: '../../schemas/3.0.x/petStore.yaml',
        output: { path: output, barrel: false },
        adapter: adapterOas({ validate: false }),
        parsers: [parserTs()],
        reporters: [],
        storage: fsStorage(),
        plugins,
      } as Config,
      { hooks: new Hookable<KubbHooks>() },
    ).safeBuild()
    expect(Diagnostics.hasError(diagnostics)).toBe(false)
    await check(output)
  } finally {
    await fs.rm(output, { recursive: true, force: true })
  }
}

// The relative imports of every generated file that point at no file.
async function missingImports(output: string): Promise<Array<string>> {
  const files = (await fs.readdir(output, { recursive: true })).filter((file) => file.endsWith('.ts'))
  const missing: Array<string> = []
  for (const file of files) {
    const source = await fs.readFile(path.join(output, file), 'utf8')
    for (const [, specifier] of source.matchAll(/from ['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const target = path.resolve(output, path.dirname(file), specifier!)
      const found = await Promise.any([target, `${target}.ts`].map((candidate) => fs.access(candidate))).then(
        () => true,
        () => false,
      )
      if (!found) missing.push(`${file} -> ${specifier}`)
    }
  }
  return missing
}

describe('the variants option', () => {
  test('a variant in its own folder imports the schemas it references from where they are written', async () => {
    await generate({
      plugins: [
        pluginTs({
          output: { path: './types', barrel: false },
          variants: [{ type: 'schemaName', pattern: '^Pet$', name: 'legacy', options: { output: { path: './legacy', barrel: false } } }],
        }),
        pluginZod({
          output: { path: './zod', barrel: false },
          variants: [{ type: 'operationId', pattern: '^addPet$', name: 'alt', options: { output: { path: './alt', barrel: false } } }],
        }),
      ],
      check: async (output) => {
        const files = await fs.readdir(output, { recursive: true })

        expect(files).toContain(path.join('legacy', 'Pet.ts'))
        expect(files).toContain(path.join('alt', 'addPetSchema.ts'))
        expect(await missingImports(output)).toEqual([])
      },
    })
  })

  test('the msw handlers file leaves out a handler whose default variant a filter removes', async () => {
    await generate({
      plugins: [
        pluginTs({ output: { path: './types', barrel: false } }),
        pluginFaker({ output: { path: './mocks', barrel: false } }),
        pluginMsw({ output: { path: './msw', barrel: false }, handlers: true, exclude: [{ type: 'variant', pattern: '^default$' }] }),
      ],
      check: async (output) => {
        const handlers = await fs.readFile(path.join(output, 'msw', 'handlers.ts'), 'utf8')

        expect(handlers).not.toContain('Handler(')
        expect(await missingImports(output)).toEqual([])
      },
    })
  })
})
