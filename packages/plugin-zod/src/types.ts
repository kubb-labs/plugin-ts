import type { ast } from '@internals/ast'
import type { ParamNames, PluginOptions, ResolvedPluginOptions, SchemaNames, SchemaResponseNames } from '@internals/shared/types'
import type { PluginType, Resolver, ResolverInput } from '@kubb/kit'
import type { PrinterZodFactory, PrinterZodNodes } from './printers/printerZod.ts'
import type { PrinterZodMiniFactory, PrinterZodMiniNodes } from './printers/printerZodMini.ts'
import type { CoercionOptions, TypeGuardsOptions } from '@internals/shared/types'

/**
 * Resolver for Zod that provides naming methods for schema types.
 *
 * The top-level `name` resolves a camelCase schema function name with a `Schema` suffix
 * (`listPetsSchema`), and `file` casts generated file names the same way. Composite naming lives in
 * the `schema`, `param`, and `response` namespaces.
 */
export type ResolverZod = Resolver & {
  /**
   * Names derived from a component schema: its inferred types and the request (input) direction
   * variant, where a date-bearing component encodes `Date` back to a wire `string`.
   *
   * @example Input schema names
   * `resolver.schema.inputName('order') // → 'orderInputSchema'`
   */
  schema: SchemaNames
  /**
   * Names for an operation's parameters: an individual parameter and the grouped path, query, and
   * header schemas.
   *
   * @example Path parameter names
   * `resolver.param.path(node, param) // → 'deletePetPathSchema'`
   */
  param: ParamNames
  /**
   * Names for an operation's responses: per-status schemas, the request body, and the combined,
   * union, and error names.
   *
   * @example Response status names
   * `resolver.response.status(node, '200') // → 'listPetsStatus200Schema'`
   */
  response: SchemaResponseNames
}

export type CompileOptions = {
  /**
   * Throw an error if any part of the schema cannot be compiled into flat JavaScript,
   * preventing silent fallback to the standard interpreter. A schema Zod refuses to
   * compile, such as a coerced scalar or a `z.xor`, is left uncompiled.
   *
   * @default false
   */
  strict?: boolean
}

/**
 * Where the generated Zod schemas are written and how they are exported, plus the optional
 * `group` strategy. The `group` option organizes `output.mode: 'directory'` output into per-tag or per-path subdirectories.
 *
 * @default { path: 'zod', barrel: { type: 'named' } }
 */
export type PluginZodOptions = PluginOptions<PluginZodResolvedOptions> & {
  /**
   * Module specifier used in the `import { z } from '...'` statement.
   * Use `'zod/mini'` for the tree-shakeable bundle.
   *
   * @default mini ? 'zod/mini' : 'zod'
   */
  importPath?: 'zod' | 'zod/mini' | (string & {})
  /**
   * Export a type alias next to every generated schema, so the Zod schema acts as the single source of truth.
   * - `true`: the alias is `z.infer<typeof schema>`.
   * - `'codec'`: request and params schemas use `z.input`, response and error schemas use `z.output`, so a
   *   codec types both sides with its domain value. Clients and query hooks then take their types from here.
   * - `'direction'`: deprecated alias of `'codec'`.
   */
  inferred?: boolean | 'codec' | 'direction'
  /**
   * Wrap schemas in `z.coerce` so input is coerced before validation. Useful for
   * form data and query params where everything arrives as a string.
   * - `true` coerces strings, numbers, and dates.
   * - Object form picks per-primitive coercion.
   *
   * `dates` applies to fields typed as `Date` (adapter `dateType: 'date'`): they
   * validate with `z.coerce.date()` instead of the string-to-Date codec. Fields
   * kept as ISO strings (`z.iso.date()`, `z.iso.datetime()`) are never coerced,
   * and neither are `format: time` fields, since `new Date()` cannot parse a bare
   * `HH:mm:ss` value.
   *
   * `bigint` fields (`format: int64`) always coerce, regardless of this option:
   * `JSON.parse` hands back a `number`, which a plain `z.bigint()` rejects.
   *
   * @default false
   * @see https://zod.dev/?id=coercion-for-primitives
   */
  coercion?: CoercionOptions
  /**
   * Validator for `format: uuid` properties.
   * - `'uuid'`: `z.uuid()`. Standard RFC 4122.
   * - `'guid'`: `z.guid()`. Accepts Microsoft-style GUIDs.
   *
   * @default 'uuid'
   */
  guidType?: 'uuid' | 'guid'
  /**
   * Output form for an OpenAPI `pattern` inside `.regex(...)`.
   * - `'literal'`: a regex literal, `.regex(/^[a-z]+$/)`.
   * - `'constructor'`: the `RegExp` constructor, `.regex(new RegExp("^[a-z]+$"))`.
   *
   * @default 'literal'
   */
  regexType?: 'literal' | 'constructor'
  /**
   * How a `oneOf` is validated, unless it prints as `z.discriminatedUnion(...)`.
   * - `'union'`: `z.union([...])` with strict object members, which also rejects extra keys the spec allows.
   * - `'xor'`: `z.xor([...])`, which passes only when exactly one member matches. Needs Zod v4.2.0 or above.
   *
   * @default 'union'
   */
  oneOfType?: 'union' | 'xor'
  /**
   * Wrap generated schemas with `z.compile(...)` to enable Zod's hyperoptimized
   * fast-path validation logic.
   *
   * Set to `true` or pass `{ strict: true }` to enforce that schemas compile into
   * flat JavaScript without silently degrading to the standard interpreter.
   *
   * @default false
   * @note Only compatible with Zod v4.5.0 or above.
   * @see https://zod.dev/blog/introducing-z-compile
   */
  compile?: boolean | CompileOptions
  /**
   * Switch to Zod Mini's functional API for better tree-shaking. Also defaults
   * `importPath` to `'zod/mini'`.
   *
   * @default false
   * @beta
   */
  mini?: boolean
  /**
   * Override how schema and operation names are built. Methods you omit fall back
   * to the default `resolverZod`.
   */
  resolver?: ResolverInput<ResolverZod>
  /**
   * Generate TypeScript type guards (`is*`) and assertion functions (`assert*`) for schemas
   * using Zod v4's native `validate` API.
   * - `true`: Generates both `is*` type guards and `assert*` assertion functions.
   * - `{ is?: boolean; assert?: boolean }`: Selectively enable type guards or assertions.
   *
   * @default false
   * @note Only compatible with Zod v4.6.0 or above.
   * @see https://zod.dev
   */
  typeGuards?: TypeGuardsOptions
  /**
   * Replace the Zod handler for a specific schema type (`'integer'`, `'date'`, ...).
   * When `mini: true`, overrides target the Zod Mini printer instead.
   *
   * A handler that returns a different expression per `this.options.direction` declares a two-way
   * conversion, such as a `time` field carried as an ISO string but modeled as a
   * `Temporal.PlainTime`. The generator then emits an `${name}InputSchema` variant for request
   * bodies to resolve to, `$ref` included. Ignore `direction` and only the printed output changes.
   */
  printer?: {
    nodes?: PrinterZodNodes | PrinterZodMiniNodes
  }
  /**
   * Macros applied to each schema or operation node before printing.
   */
  macros?: Array<ast.Macro>
}

export type PluginZodResolvedOptions = ResolvedPluginOptions<PluginZodResolvedOptions> & {
  inferred: boolean | 'codec'
  importPath: NonNullable<PluginZodOptions['importPath']>
  coercion: NonNullable<PluginZodOptions['coercion']>
  guidType: NonNullable<PluginZodOptions['guidType']>
  regexType: NonNullable<PluginZodOptions['regexType']>
  oneOfType: NonNullable<PluginZodOptions['oneOfType']>
  compile: NonNullable<PluginZodOptions['compile']>
  mini: NonNullable<PluginZodOptions['mini']>
  typeGuards: NonNullable<PluginZodOptions['typeGuards']>
  printer: PluginZodOptions['printer']
}

export type PluginZod = PluginType<
  'plugin-zod',
  PluginZodOptions,
  PluginZodResolvedOptions,
  ResolverZod,
  ast.Printer<PrinterZodFactory> | ast.Printer<PrinterZodMiniFactory>
>

declare global {
  namespace Kubb {
    interface PluginRegistry {
      'plugin-zod': PluginZod
    }
    interface MemoRegistry {
      'plugin-zod:typeName': string
      'plugin-zod:type': string
    }
  }
}
