import { ast } from '@internals/ast'
import { getResponseHeadersTypeNames, resolveClientOperation, resolveOperationTypes } from '@internals/client'
import { resolveOperationTypeNames } from '@internals/shared'
import { code, defineTemplate, Diagnostics, type FileTarget, type PluginType, type Resolver, type TemplateContext, useKubb } from '@kubb/kit'
import type { ResolverTs } from '@kubb/plugin-ts'
import { File } from '@kubb/renderer-jsx'
import { type HookFileVariant, hookFileName, hookFileVariants } from '../resolver.ts'
import type { InfiniteConfig, KeyVariant } from '../types.ts'
import { getDefaultPageParamsWarning, type ResolveHookVariantsOptions, resolveHookVariants, resolvePageParamType } from '../utils.ts'
import type { KubbReactNode } from '@kubb/renderer-jsx'
import type { ClientOperation, ReturnTypeOption } from '@internals/client'

export type ResolveHookFileOptions = {
  /** The hook's variant, which names its file through `hookFileName`. */
  variant?: HookFileVariant
  contractOp: ClientOperation
  /**
   * The `<Key>` type alias declared in this file, left out of the imported type names.
   */
  keyTypeName?: string
  /**
   * Type names imported right after the response options type.
   */
  extraTypeNames?: Array<string | null | undefined>
  returnType?: ReturnTypeOption
}

export type ResolvedHookFile = {
  file: FileTarget
  tsResolver: ResolverTs
  contractOp: ClientOperation
  /** The imports of the operation type names, from the `types` provider. */
  typeImports: ReadonlyArray<ast.ImportNode>
  /**
   * The client's result type the hook names with `returnType: 'full'`.
   */
  resultTypeName: 'RequestResult' | 'RequestResultWithHeaders'
  returnType: ReturnTypeOption
}

/**
 * Resolves what every TanStack hook file shares: its file with banner and footer, and the type imports from the `types` provider.
 */
export function resolveHookFile(node: ast.OperationNode, options: ResolveHookFileOptions): ResolvedHookFile {
  const ctx = useKubb<TemplateContext>()
  const { variant = '', contractOp, keyTypeName, extraTypeNames = [], returnType = 'data' } = options
  if (returnType !== 'data' && contractOp.returnType === 'data') {
    throw new Diagnostics.Error({
      code: Diagnostics.code.invalidPluginOptions,
      severity: 'error',
      message: `Option \`returnType\` is '${returnType}' for ${node.operationId}, but the client plugin has \`returnType: 'data'\` and only returns the response body.`,
      help: "Set the client plugin's `returnType` to 'full', or set the hook plugin's `returnType` to 'data'.",
      location: { kind: 'config' },
      plugin: ctx.resolver.pluginName,
    })
  }
  const types = resolveOperationTypes()
  const tsResolver = types.resolver
  const headerTypeNames = returnType === 'data' || !contractOp.typedHeaders ? [] : getResponseHeadersTypeNames({ node, types: tsResolver })

  const file = ctx.file(node, { name: hookFileName({ resolver: ctx.resolver, node, variant }) })
  const typeSource = ctx.from('types')
  const typeRefs = [
    typeSource.resolver.response.options(node),
    typeSource.resolver.response.responses(node),
    ...[
      ...headerTypeNames,
      ...extraTypeNames,
      ...resolveOperationTypeNames(node, tsResolver, {
        // The full result only names error statuses (in ResponseErrorConfig); success statuses are unused.
        responseStatusNames: returnType === 'data' ? undefined : 'error',
        // The joined response alias is unused with the full result, and the printer keeps it as a substring of the responses record name.
        exclude: [keyTypeName, returnType !== 'data' ? tsResolver.response.response(node) : null].filter((name): name is string => Boolean(name)),
        order: 'body-response-first',
        includeParams: false,
      }),
    ].flatMap((typeName) => (typeName ? [typeSource.ref(node, typeName)] : [])),
  ]

  return {
    file,
    tsResolver,
    contractOp,
    typeImports: code.join(typeRefs).imports,
    resultTypeName: headerTypeNames.length ? 'RequestResultWithHeaders' : 'RequestResult',
    returnType,
  }
}

export type QueryHookVariant = Exclude<KeyVariant, 'mutation'>

export type ResolveQueryHookOptions = {
  /**
   * The hook to write.
   */
  variant: QueryHookVariant
  resolver: Partial<Record<QueryHookVariant, Record<'name' | 'optionsName' | 'keyName' | 'keyTypeName', (node: ast.OperationNode) => string>>>
  options: ResolveHookVariantsOptions & { client: { pluginName: string }; returnType?: ReturnTypeOption }
}

// The infinite options of an infinite hook. The suspense infinite hook skips the warning: the infinite one already emits it.
function resolveInfinite(
  node: ast.OperationNode,
  { variant, infinite }: { variant: QueryHookVariant; infinite: InfiniteConfig | false | undefined },
): InfiniteConfig | undefined {
  if (!infinite || (variant !== 'infiniteQuery' && variant !== 'suspenseInfiniteQuery')) return undefined
  const warning = variant === 'infiniteQuery' ? getDefaultPageParamsWarning(node, infinite) : null
  if (warning) useKubb<TemplateContext>().warn(warning)
  return infinite
}

/**
 * Resolves what a query template needs to write one hook: its names, its file, the client operation it calls, and the
 * infinite options of an infinite hook. Returns `null` when the operation does not get this hook.
 */
export function resolveQueryHook(node: ast.OperationNode, { variant, resolver, options }: ResolveQueryHookOptions) {
  const names = resolver[variant]
  if (!names || !options.query || !resolveHookVariants(node, options)[variant]) return null
  // The registered contract client plugin owns the `<op>` the hook imports and calls.
  const contractOp = resolveClientOperation({ node, pluginName: options.client.pluginName })
  if (!contractOp) return null

  const infinite = resolveInfinite(node, { variant, infinite: options.infinite })
  const keyTypeName = names.keyTypeName(node)
  const hook = resolveHookFile(node, {
    variant: hookFileVariants[variant],
    contractOp,
    returnType: options.returnType,
    keyTypeName,
    extraTypeNames: infinite
      ? [
          resolvePageParamType(node, {
            resolver: resolveOperationTypes().resolver,
            initialPageParam: infinite.initialPageParam,
            queryParam: infinite.queryParam,
          }).queryParamsTypeName,
        ]
      : [],
  })

  return {
    hook,
    infinite,
    name: names.name(node),
    optionsName: names.optionsName(node),
    keyName: names.keyName(node),
    keyTypeName,
    /** The module the TanStack Query imports come from. */
    importPath: options.query.importPath,
    /** Whether the file gets the hook itself next to its key and options helpers. */
    hasHook: variant !== 'query' || options.hooks,
  }
}

/**
 * Resolves what a mutation template needs to write one hook: its file with the client operation it calls, and where its
 * TanStack Query imports come from. Returns `null` when the operation does not get a mutation hook.
 */
function resolveMutationHook(
  node: ast.OperationNode,
  { variant, queryVariants, options }: Pick<ResolveQueryHookOptions, 'options'> & { variant: string; queryVariants: ReadonlySet<string> },
) {
  // The query template writes its own variants, such as `suspenseQuery`. Any other name is a variant the config adds, which gets the mutation hook too.
  if (queryVariants.has(variant) || !options.mutation || !resolveHookVariants(node, options).mutation) return null
  // The registered contract client plugin owns the `<op>` the hook imports and calls.
  const contractOp = resolveClientOperation({ node, pluginName: options.client.pluginName })
  if (!contractOp) return null

  return {
    hook: resolveHookFile(node, { variant: 'mutation', contractOp, returnType: options.returnType }),
    importPath: options.mutation.importPath,
    /** Whether the file gets the hook itself next to its key and options helpers. */
    hasHook: options.hooks,
  }
}

export type MutationPluginType = PluginType<
  string,
  object,
  ResolveHookVariantsOptions & { client: { pluginName: string }; returnType?: ReturnTypeOption },
  Resolver
>

export type DefineMutationTemplateOptions<TOptions extends MutationPluginType> = {
  /**
   * The variants the plugin's query template writes, such as `infiniteQuery`. The mutation template writes nothing for them.
   */
  queryVariants: ReadonlyArray<string>
  render: (node: ast.OperationNode, ctx: TemplateContext<TOptions>, resolved: NonNullable<ReturnType<typeof resolveMutationHook>>) => KubbReactNode
}

/**
 * Defines the mutation template of a plugin. `render` runs only for an operation that gets a mutation hook, with what
 * `resolveMutationHook` resolved for it.
 */
export function defineMutationTemplate<TOptions extends MutationPluginType>({ queryVariants, render }: DefineMutationTemplateOptions<TOptions>) {
  const queryVariantNames = new Set(queryVariants)

  return defineTemplate<TOptions>({
    kind: ast.node.kinds.operation,
    render(node, ctx) {
      const resolved = resolveMutationHook(node, { variant: ctx.variant, queryVariants: queryVariantNames, options: ctx.options })
      return resolved ? render(node, ctx, resolved) : null
    },
  })
}

export type HookFileProps = {
  hook: ResolvedHookFile
  /**
   * Framework imports rendered between the client imports and the type import.
   */
  imports?: KubbReactNode
  children?: KubbReactNode
}

/**
 * The `<File>` shell shared by the TanStack hook generators; renders `children` after the imports.
 */
export function HookFile({ hook, imports, children }: HookFileProps): KubbReactNode {
  const { file, contractOp, typeImports, resultTypeName } = hook

  return (
    <File {...file}>
      <File.Import names={[contractOp.moduleName]} root={file.path} path={contractOp.path} />
      <File.Import
        names={['RequestConfig', 'ResponseErrorConfig', resultTypeName].map((name) => ({ name, space: 'type' as const }))}
        root={contractOp.clientPathIsFile ? file.path : undefined}
        path={contractOp.clientPath}
      />

      {imports}
      {typeImports.map((imp) => (
        <File.Import key={imp.path} names={ast.imports.asType(imp)} root={file.path} path={imp.path} />
      ))}

      {children}
    </File>
  )
}
