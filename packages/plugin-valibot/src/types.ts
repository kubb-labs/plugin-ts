import type { ast } from '@internals/ast'
import type { ParamNames, ResolvedPluginOptions, SchemaNames, SchemaResponseNames } from '@internals/shared/types'
import type { Exclude, Include, OutputOptions, Override, PluginType, Resolver, ResolverInput } from '@kubb/kit'
import type { PrinterValibotFactory, PrinterValibotNodes } from './printers/printerValibot.ts'
import type { CoercionOptions, TypeGuardsOptions } from '@internals/shared/types'

/**
 * The names the plugin gives to generated schemas and their inferred types.
 */
export type ResolverValibot = Resolver & {
  /** Names derived from a component schema, such as `resolver.schema.inputName('pet') // 'petInputSchema'`. */
  schema: SchemaNames
  param: ParamNames
  response: SchemaResponseNames
}

export type PluginValibotOptions = OutputOptions & {
  /**
   * Skip any operation, tag, path, or schema that matches one of these patterns.
   */
  exclude?: Array<Exclude>
  /**
   * Generate only the operations, tags, paths, or schemas that match one of these patterns.
   */
  include?: Array<Include>
  /**
   * Apply different plugin options to the operations or schemas that match a pattern.
   */
  override?: Array<Override<PluginValibotResolvedOptions>>
  /**
   * Module specifier the generated files import `v` from.
   *
   * @default 'valibot'
   */
  importPath?: string
  /**
   * Export a type alias next to every schema: `v.InferInput` for a request schema, which is the
   * value the caller passes, and `v.InferOutput` for every other schema.
   */
  inferred?: boolean
  /**
   * Convert input before validation with `v.toString()`, `v.toNumber()`, and `v.toDate()`.
   * Pass an object to turn it on per type.
   *
   * @default false
   */
  coercion?: CoercionOptions
  /**
   * Generate an `is*` type guard and an `assert*` function for every component schema.
   *
   * @default false
   */
  typeGuards?: TypeGuardsOptions
  /**
   * Output form for an OpenAPI `pattern` inside `v.regex(...)`: a regex literal (`'literal'`) or
   * the `RegExp` constructor (`'constructor'`).
   *
   * @default 'literal'
   */
  regexType?: 'literal' | 'constructor'
  /**
   * How a `oneOf` is validated, unless it prints as `v.variant(...)`.
   * - `'union'`: `v.union([...])` with strict object members, which also rejects extra keys the spec allows.
   * - `'xor'`: `v.union([...])` behind a check that passes only when exactly one member matches.
   *
   * @default 'union'
   */
  oneOfType?: 'union' | 'xor'
  /**
   * Override the names the plugin gives to schemas, types, and files.
   */
  resolver?: ResolverInput<ResolverValibot>
  /**
   * Replace the printed output of a schema node type.
   *
   * @example
   * ```ts
   * pluginValibot({
   *   printer: {
   *     nodes: {
   *       date() {
   *         return 'v.pipe(v.string(), v.isoDate(), v.transform((value) => new Date(value)))'
   *       },
   *     },
   *   },
   * })
   * ```
   */
  printer?: {
    nodes?: PrinterValibotNodes
  }
  /**
   * AST macros applied to each schema or operation node before it is printed.
   */
  macros?: Array<ast.Macro>
}

export type PluginValibotResolvedOptions = ResolvedPluginOptions<PluginValibotResolvedOptions> & {
  importPath: NonNullable<PluginValibotOptions['importPath']>
  inferred: NonNullable<PluginValibotOptions['inferred']>
  regexType: NonNullable<PluginValibotOptions['regexType']>
  oneOfType: NonNullable<PluginValibotOptions['oneOfType']>
  coercion: NonNullable<PluginValibotOptions['coercion']>
  typeGuards: NonNullable<PluginValibotOptions['typeGuards']>
  printer: PluginValibotOptions['printer']
}

export type PluginValibot = PluginType<
  'plugin-valibot',
  PluginValibotOptions,
  PluginValibotResolvedOptions,
  ResolverValibot,
  ast.Printer<PrinterValibotFactory>
>

declare global {
  namespace Kubb {
    interface PluginRegistry {
      'plugin-valibot': PluginValibot
    }
    interface MemoRegistry {
      'plugin-valibot:typeName': string
      'plugin-valibot:type': string
    }
  }
}
