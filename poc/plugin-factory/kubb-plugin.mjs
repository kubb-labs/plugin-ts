// Reads an EXTENSION.md file and runs its checks. The frontmatter is a Kubb extension manifest
// (the keys of kubb-extension.json) plus a `factory` block with the examples and checks.
//
//   node kubb-plugin.mjs validate <EXTENSION.md> [--json]   check the frontmatter, name the skill for its kind
//   node kubb-plugin.mjs manifest <EXTENSION.md> [--json]   write the package's kubb-extension.json
//   node kubb-plugin.mjs verify <EXTENSION.md> [--json]     run the checks in `factory.checks`:
// - deterministic: Kubb generates the same output twice
// - examples: each example matches its generated file
// - typecheck: the example project typechecks
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { isExtensionManifest, manifestProblems } from '@kubb/kit'
import { parse } from 'yaml'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const knownChecks = ['deterministic', 'examples', 'typecheck']
const skillsDir = path.join(repoRoot, 'poc/plugin-factory/skills')

/** The skill an agent loads for an extension kind: `plugin` → skills/kubb-plugin/SKILL.md. */
function skillFor(kind) {
  const file = path.join(skillsDir, `kubb-${kind}`, 'SKILL.md')
  return existsSync(file) ? path.relative(repoRoot, file) : null
}

/** Splits the frontmatter into the extension manifest and the factory block. */
function split(frontmatter) {
  const { factory, ...manifest } = frontmatter
  return { manifest, factory: factory ?? {} }
}

/** Resolves `relative` against `base` and refuses a path that leaves the repository. */
function inside(base, relative) {
  const resolved = path.resolve(base, relative)
  if (resolved !== repoRoot && !resolved.startsWith(repoRoot + path.sep)) throw new Error(`path leaves the repository: ${relative}`)
  return resolved
}

/** Reads EXTENSION.md and returns its manifest, factory block, skill and the problems found. */
function load(file) {
  const source = readFileSync(file, 'utf8')
  const match = source.match(/^---\n([\s\S]*?)\n---\n/)
  if (!match) return { manifest: null, factory: null, skill: null, errors: ['no frontmatter between --- lines'] }

  const { manifest, factory } = split(parse(match[1]) ?? {})
  const errors = []
  const dir = path.dirname(file)
  const need = (key, ok) => {
    if (!ok) errors.push(`\`${key}\` is missing or invalid`)
  }

  // The manifest half: Kubb's own checks, the same ones `kubb add` and the registry run.
  if (isExtensionManifest(manifest)) errors.push(...manifestProblems(manifest))
  else errors.push('the frontmatter is not a valid extension manifest (see kubb-extension.json)')
  const skill = manifest.kind ? skillFor(manifest.kind) : null
  if (manifest.kind && !skill) errors.push(`no skill for kind \`${manifest.kind}\` in poc/plugin-factory/skills/kubb-${manifest.kind}`)

  // The factory half.
  need('factory.spec', factory.spec === 1)
  need('factory.package', typeof factory.package === 'string')
  need('factory.project', typeof factory.project === 'string')
  need('factory.output', typeof factory.output === 'string')
  need('factory.checks', Array.isArray(factory.checks) && factory.checks.every((check) => knownChecks.includes(check)))
  need('factory.examples', Array.isArray(factory.examples) && factory.examples.length >= 2)

  const examples = Array.isArray(factory.examples) ? factory.examples : []
  for (const [i, example] of examples.entries()) {
    for (const key of ['operation', 'shape', 'file', 'generated']) {
      if (typeof example?.[key] !== 'string') errors.push(`factory.examples[${i}].${key} is missing`)
    }
    try {
      if (typeof example?.file === 'string' && !existsSync(inside(dir, example.file))) errors.push(`factory.examples[${i}].file not found: ${example.file}`)
    } catch (error) {
      errors.push(`factory.examples[${i}].file: ${error.message}`)
    }
  }
  const shapes = new Set(examples.map((example) => example?.shape))
  if (shapes.size < 2) errors.push('factory.examples need at least two different shapes')

  // Every path stays inside the repository. The folders may not exist yet: Build creates them, and `verify` needs them.
  const paths = [
    ['factory.package', factory.package],
    ['factory.project', factory.project],
    ['factory.output', factory.output, factory.project],
    ...examples.map((example, i) => [`factory.examples[${i}].generated`, example?.generated, factory.project, factory.output]),
  ]
  for (const [key, value, ...parents] of paths) {
    if (typeof value !== 'string' || parents.some((parent) => typeof parent !== 'string')) continue
    try {
      // Resolve each level against the one before, as `verify` does, so an absolute path is not read as a child.
      ;[...parents, value].reduce((base, part) => inside(base, part), repoRoot)
    } catch {
      errors.push(`\`${key}\` leaves the repository: ${value}`)
    }
  }

  // kubb-extension.json is written from the frontmatter, so once it exists it must not drift.
  const json = typeof factory.package === 'string' && !errors.length ? path.join(inside(repoRoot, factory.package), 'kubb-extension.json') : null
  // Compare parsed JSON, so formatting the file does not count as drift.
  if (json && existsSync(json) && JSON.stringify(JSON.parse(manifestJson(manifest))) !== JSON.stringify(JSON.parse(readFileSync(json, 'utf8'))))
    errors.push(`${path.relative(repoRoot, json)} differs from the frontmatter: run \`manifest\``)

  return { manifest, factory, skill, errors }
}

/** kubb-extension.json for a manifest, with the schema first. */
function manifestJson(manifest) {
  return JSON.stringify({ $schema: 'https://kubb.dev/schemas/kubb-extension.json', ...manifest }, null, 2) + '\n'
}

function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort()
}

function hashDir(dir) {
  const hash = createHash('sha256')
  for (const file of listFiles(dir))
    hash
      .update(file)
      .update('\0')
      .update(readFileSync(path.join(dir, file)))
      .update('\0')
  return hash.digest('hex')
}

// Drops the Kubb banner, sorts imports and collapses blank lines, so only the code itself is compared.
function normalize(source) {
  const lines = source.replace(/^\/\*\*\n ?\* Generated by Kubb[\s\S]*?\*\/\n/, '').split('\n')
  const imports = lines.filter((line) => line.startsWith('import ')).sort()
  const body = lines.filter((line) => !line.startsWith('import '))
  return [...imports, ...body]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function verify(file, factory) {
  const dir = path.dirname(file)
  for (const key of ['package', 'project']) {
    if (!existsSync(inside(repoRoot, factory[key]))) throw new Error(`\`factory.${key}\` not found: ${factory[key]}. Build it first.`)
  }
  // `load` checks the manifest for drift only once it exists, so a build is not verified until it has one.
  if (!existsSync(path.join(inside(repoRoot, factory.package), 'kubb-extension.json')))
    throw new Error(`${factory.package}/kubb-extension.json not found. Write it with \`node kubb-plugin.mjs manifest\` first.`)
  const project = inside(repoRoot, factory.project)
  const output = inside(project, factory.output)
  const run = (args) => execFileSync('pnpm', args, { cwd: project, stdio: 'pipe', env: { ...process.env, KUBB_DISABLE_TELEMETRY: '1' } })
  const results = []

  run(['generate'])
  if (factory.checks.includes('deterministic')) {
    const first = hashDir(output)
    run(['generate'])
    const second = hashDir(output)
    results.push({ check: 'deterministic', ok: first === second, detail: first.slice(0, 12) })
  }

  if (factory.checks.includes('examples')) {
    // The repository commits example output formatted with its own oxfmt config, so the generated files are formatted
    // the same way before they are compared. Formatting is deterministic, so this keeps the check repeatable.
    execFileSync('pnpm', ['exec', 'oxfmt', path.relative(repoRoot, output)], { cwd: repoRoot, stdio: 'pipe' })
    for (const example of factory.examples) {
      const generated = inside(output, example.generated)
      const expected = normalize(readFileSync(inside(dir, example.file), 'utf8'))
      const actual = existsSync(generated) ? normalize(readFileSync(generated, 'utf8')) : null
      results.push({
        check: 'examples',
        ok: actual === expected,
        detail: `${example.operation} (${example.shape})`,
        ...(actual !== expected && { expected, actual }),
      })
    }
  }

  if (factory.checks.includes('typecheck')) {
    try {
      run(['typecheck'])
      results.push({ check: 'typecheck', ok: true, detail: factory.project })
    } catch (error) {
      results.push({ check: 'typecheck', ok: false, detail: factory.project, output: error.stdout?.toString() })
    }
  }

  return results
}

const [command, target, ...flags] = process.argv.slice(2)
const json = flags.includes('--json')
if (!['validate', 'manifest', 'verify'].includes(command) || !target) {
  console.error('usage: node kubb-plugin.mjs <validate|manifest|verify> <EXTENSION.md> [--json]')
  process.exit(2)
}

const file = path.resolve(target)
let manifest = null
let factory = null
let skill = null
let errors = []
let results = []
try {
  ;({ manifest, factory, skill, errors } = load(file))

  // `manifest` may fix drift, so it only stops on the other problems.
  if (command === 'manifest') {
    errors = errors.filter((error) => !error.includes('differs from the frontmatter'))
    if (!errors.length) {
      mkdirSync(inside(repoRoot, factory.package), { recursive: true })
      writeFileSync(path.join(inside(repoRoot, factory.package), 'kubb-extension.json'), manifestJson(manifest))
    }
  }

  results = errors.length || command !== 'verify' ? [] : verify(file, factory)
} catch (error) {
  // A failed command, such as `pnpm generate`, still answers in the same shape.
  errors.push(error.message)
  const output = [error.stdout, error.stderr]
    .map((stream) => stream?.toString().trim())
    .filter(Boolean)
    .join('\n')
  if (output) results.push({ check: 'command', ok: false, detail: error.message.split('\n')[0], output })
}
const ok = errors.length === 0 && results.every((result) => result.ok)

if (json) {
  console.log(JSON.stringify({ ok, kind: manifest?.kind ?? null, name: manifest?.name ?? null, skill, errors, results }, null, 2))
} else {
  for (const error of errors) console.log(`FAIL frontmatter: ${error}`)
  if (!errors.length) console.log(`PASS frontmatter: ${manifest.kind} ${manifest.name}, skill ${skill}`)
  if (command === 'manifest' && !errors.length) console.log(`wrote ${factory.package}/kubb-extension.json`)
  for (const result of results) {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.check}: ${result.detail}`)
    if (result.expected !== undefined) console.log(`--- expected\n${result.expected}\n--- actual\n${result.actual ?? '(not generated)'}`)
    if (result.output) console.log(result.output)
  }
}
process.exit(ok ? 0 : 1)
