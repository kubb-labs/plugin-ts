import { ast } from '@internals/ast'
import { ensureValidVarName } from '@internals/utils'
import { casing, defineResolver, memo, operationKey, resolverOperationResponse, useKubb } from '@kubb/kit'
import type { FileTarget, TemplateContext, Group, Output, PrinterContext, Resolver, ResolverFileParams } from '@kubb/kit'
import type { VariantNameOptions } from './types.ts'

/**
 * The shared top-level `name` of the operation plugins, computed once per operation name and build.
 */
export function resolveOperationName(this: Resolver, name: string): string {
  return this.memo(`operation:${name}`, () => ensureValidVarName(casing.camel(name)))
}

/**
 * Appends a content-type suffix to a base name, keeping a trailing `Data` segment last
 * (e.g. `AddPetData` + `Json` → `AddPetJsonData`, `AddPetStatus200` + `Xml` → `AddPetStatus200Xml`).
 */
export function getPerContentTypeName(baseName: string, suffix: string): string {
  if (baseName.endsWith('Data')) {
    return suffix.endsWith('Data') ? baseName.slice(0, -4) + suffix : `${baseName.slice(0, -4)}${suffix}Data`
  }
  return baseName + suffix
}

/**
 * The naming of the handler plugins, such as `@kubb/plugin-msw`: the top-level `name` gets a `Handler` suffix, and
 * `handler.name` names the handler of one operation.
 */
export const resolverHandler = /* @__PURE__ */ defineResolver({
  name(name: string): string {
    return this.memo(`name:${name}`, () => casing.camel(name, { suffix: 'handler' }))
  },
  handler: {
    name(node: ast.OperationNode): string {
      const name = this.name(node.operationId)
      return this.resolveName({ key: operationKey(node, 'handler', 'name'), name })
    },
  },
})

/**
 * `resolverOperationResponse` whose `response.status` and `response.body` also name one variant, such as `{ variant: 'json' }`
 * for one content type. The variant is appended to the name without it, so the names match the ones before variants.
 */
export const resolverVariantResponse = /* @__PURE__ */ defineResolver({
  response: {
    ...resolverOperationResponse.response,
    status(node: ast.OperationNode, statusCode: ast.StatusCode, { variant }: VariantNameOptions = {}): string {
      const name = resolverOperationResponse.response.status.call(this, node, statusCode)
      if (variant === undefined) return name
      return this.resolveName({
        key: operationKey(node, 'response', 'status', statusCode, 'variant', variant),
        name: getPerContentTypeName(name, casing.capitalize(variant)),
      })
    },
    body(node: ast.OperationNode, { variant }: VariantNameOptions = {}): string {
      const name = resolverOperationResponse.response.body.call(this, node)
      if (variant === undefined) return name
      return this.resolveName({
        key: operationKey(node, 'response', 'body', 'variant', variant),
        name: getPerContentTypeName(name, casing.capitalize(variant)),
      })
    },
  },
})

/** `ctx.file(node)` for a file that no single node owns, such as `handlers.ts`: path, banner and footer from the current plugin. */
export function namedFile(entry: Pick<ResolverFileParams, 'name' | 'tag'> & { extname?: ResolverFileParams['extname'] }): FileTarget {
  const ctx = useKubb<TemplateContext>()
  const { output, group } = ctx.options as { output: Output; group?: Group | null }
  const file = ctx.resolver.file({ extname: '.ts', ...entry, root: ctx.root, output, group: group ?? undefined })
  const fileContext = { output, config: ctx.config, file: { path: file.path, baseName: file.baseName } }

  return {
    baseName: file.baseName,
    path: file.path,
    meta: file.meta,
    banner: ctx.resolver.default.banner(ctx.meta, fileContext),
    footer: ctx.resolver.default.footer(ctx.meta, fileContext),
  }
}

/**
 * Names of the schemas in a circular reference chain, computed once per build. Reads the current context, so call it
 * in a generator or a printer factory.
 */
export function getCircularNames(): ReadonlySet<string> {
  return memo('circularNames:set', () => ast.graph.getCircularNames(useKubb<PrinterContext>().schemas))
}

/**
 * Names of the schemas whose type is `enum`, computed once per build. Reads the current context, so call it
 * in a generator or a printer factory.
 */
export function getEnumNames(): ReadonlySet<string> {
  return memo(
    'enumNames:set',
    () => new Set(useKubb<PrinterContext>().schemas.flatMap((schema) => (schema.type === 'enum' && schema.name ? [schema.name] : []))),
  )
}

declare global {
  namespace Kubb {
    interface MemoRegistry {
      operation: string
      operationTypeNames: Array<string>
    }
  }
}
