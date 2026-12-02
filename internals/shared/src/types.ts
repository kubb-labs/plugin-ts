import type { ast } from '@internals/ast'
import type { Exclude, Group, Include, Output, OutputOptions, Override } from '@kubb/kit'

/**
 * The options every plugin accepts: `output`, `group`, and the `exclude`, `include`, and `override` filters.
 * `TResolvedOptions` is the options object an `override` entry can set.
 */
export type PluginOptions<TResolvedOptions> = OutputOptions & {
  /**
   * Skip operations matching at least one entry in the list.
   */
  exclude?: Array<Exclude>
  /**
   * Restrict generation to operations matching at least one entry in the list.
   */
  include?: Array<Include>
  /**
   * Apply a different options object to operations matching a pattern.
   */
  override?: Array<Override<TResolvedOptions>>
}

/**
 * The common options after a plugin applies its defaults.
 */
export interface ResolvedPluginOptions<TResolvedOptions> {
  output: Output
  exclude: Array<Exclude>
  include: Array<Include> | undefined
  override: Array<Override<TResolvedOptions>>
  group: Group | null
}

/** Which side of a codec a printer writes: `encode` for a request the caller sends, `decode` for a response it reads. */
export type Direction = 'encode' | 'decode'

/** Coerces input before validation: `true` for every primitive, or one flag per kind. */
export type CoercionOptions = boolean | { dates?: boolean; strings?: boolean; numbers?: boolean }

/** Generates `is<Name>` and `assert<Name>` guards: `true` for both, or one flag per guard. */
export type TypeGuardsOptions = boolean | { is?: boolean; assert?: boolean }

/** Names one variant of a body or response, such as `json` for one of its content types. */
export type VariantNameOptions = { variant?: string }

/** The `param` namespace of a plugin resolver: the name of one parameter, and of the operation's grouped parameters by location. */
export type ParamNames = {
  name(node: ast.OperationNode, param: ast.ParameterNode): string
  path(node: ast.OperationNode, param: ast.ParameterNode): string
  query(node: ast.OperationNode, param: ast.ParameterNode): string
  headers(node: ast.OperationNode, param: ast.ParameterNode): string
  cookies(node: ast.OperationNode, param: ast.ParameterNode): string
}

/** The `response` names every plugin resolver has for an operation's request body and responses. */
export type ResponseNames = {
  /** The name of the response with this status code. With `variant`, the name of one of its content types. */
  status(node: ast.OperationNode, statusCode: ast.StatusCode, options?: VariantNameOptions): string
  /** The name of the request body. With `variant`, the name of one of its content types. */
  body(node: ast.OperationNode, options?: VariantNameOptions): string
  /** The name of the union of all responses. */
  response(node: ast.OperationNode): string
  /** The name of the record of all responses, keyed by status code. */
  responses(node: ast.OperationNode): string
}

/** The `schema` namespace of a validator plugin resolver, such as `@kubb/plugin-zod`: names derived from a component schema. */
export type SchemaNames = {
  /** The inferred type name of a component schema. */
  typeName(name: string): string
  /** The inferred type name of an operation schema, which already ends in `Schema`. */
  type(name: string): string
  /** The name of the request variant of a component schema, which encodes where the schema decodes. */
  inputName(name: string): string
  /** The inferred type name of the request variant. */
  inputTypeName(name: string): string
  /** The name of the type guard of a component schema. */
  isName(name: string): string
  /** The name of the assertion function of a component schema. */
  assertName(name: string): string
}

/** The `response` namespace of a validator plugin resolver, such as `@kubb/plugin-zod`. */
export type SchemaResponseNames = ResponseNames & {
  /** The name of the headers a response declares. The schema holds the spec's names and types, so it does not parse a fetch `Headers` object. */
  headers(node: ast.OperationNode, statusCode: ast.StatusCode): string
  /** The name of the union of the error (non-2xx) responses. Generated clients validate the error body against it. */
  error(node: ast.OperationNode): string
  /** The inferred type name of an operation's combined `{ body, path, query, headers }` object. Generated only with `inferred: true`. */
  options(node: ast.OperationNode): string
}
