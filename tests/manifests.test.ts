import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { isRangeSubset } from 'verkit'
import { describe, expect, test } from 'vitest'

type PackageJSON = {
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
}
type Manifest = { name: string; runtimeDependencies?: Record<string, string> }

const packagesDir = new URL('../packages/', import.meta.url)

function readJSON<T>(url: URL): T {
  return JSON.parse(readFileSync(url, 'utf8')) as T
}

// One row per runtimeDependencies entry of every plugin manifest, with the plugin's peer range for it.
const rows = readdirSync(packagesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/kubb-extension.json`, packagesDir)))
  .flatMap(({ name: dir }) => {
    const manifest = readJSON<Manifest>(new URL(`${dir}/kubb-extension.json`, packagesDir))
    const pkg = readJSON<PackageJSON>(new URL(`${dir}/package.json`, packagesDir))

    return Object.entries(manifest.runtimeDependencies ?? {}).map(([name, range]) => ({
      plugin: manifest.name,
      name,
      range,
      peer: pkg.peerDependencies?.[name],
      optional: pkg.peerDependenciesMeta?.[name]?.optional,
    }))
  })

describe('runtimeDependencies in kubb-extension.json', () => {
  test('finds runtime dependencies in the plugin manifests', () => {
    expect(rows.length).toBeGreaterThan(0)
  })

  test.each(rows)('$plugin lists $name $range inside its optional peer range', ({ range, peer, optional }) => {
    expect(optional).toBe(true)
    expect(peer && isRangeSubset(range, peer)).toBe(true)
  })
})
