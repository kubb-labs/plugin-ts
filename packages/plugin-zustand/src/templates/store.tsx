import { ast } from '@internals/ast'
import { resolveClientOperation } from '@internals/client'
import { Diagnostics, defineTemplate } from '@kubb/kit'
import { Code, File } from '@kubb/renderer-jsx'
import type { PluginZustand } from '../types.ts'

/** Names the generated store declares, so a client function must not use them. */
const STORE_LOCALS = new Set(['create', 'set', 'latest', 'id', 'args', 'data', 'error'])

/**
 * Emits one zustand store per operation. The shape comes from
 * `poc/plugin-factory/extensions/zustand/examples/stores`: the examples are the source of truth.
 */
export const storeOperation = defineTemplate<PluginZustand>({
  kind: ast.node.kinds.operation,
  render(node, ctx) {
    if (!ast.http.isOperation(node)) return null

    const contractOp = resolveClientOperation({ node, pluginName: ctx.options.client.pluginName })
    if (!contractOp) return null

    // `.unwrap()` exists only on the client's full result: not on 'data', and not on 'plain'.
    if (contractOp.returnType !== 'full') {
      throw new Diagnostics.Error({
        code: Diagnostics.code.invalidPluginOptions,
        severity: 'error',
        message: `plugin-zustand needs the client's full result for ${node.operationId}, but the client plugin has \`returnType: '${contractOp.returnType}'\`.`,
        help: "Set the client plugin's `returnType` to 'full', or remove it to use the default.",
        location: { kind: 'config' },
        plugin: ctx.resolver.pluginName,
      })
    }

    // The store's own names. A client function with one of these names would be shadowed inside `run`.
    if (STORE_LOCALS.has(contractOp.name)) {
      throw new Diagnostics.Error({
        code: Diagnostics.code.invalidPluginOptions,
        severity: 'error',
        message: `plugin-zustand cannot call the client function \`${contractOp.name}\` for ${node.operationId}: the store uses that name itself.`,
        help: "Rename the client function with the client plugin's resolver, or change the operationId.",
        location: { kind: 'config' },
        plugin: ctx.resolver.pluginName,
      })
    }

    const hookName = ctx.resolver.store.name(node)
    const typeName = ctx.resolver.store.typeName(node)
    const dataName = ctx.resolver.store.dataTypeName(node)
    const op = contractOp.name
    const label = `${node.method.toUpperCase()} ${node.path}`
    const file = ctx.file(node, { name: hookName })

    return (
      <File {...file}>
        <File.Import names={[{ name: 'create', space: 'value' }]} path="zustand" />
        <File.Import names={[contractOp.moduleName]} root={file.path} path={contractOp.path} />

        <Code name={dataName} export space="type">
          {`export type ${dataName} = Awaited<ReturnType<ReturnType<typeof ${op}>['unwrap']>>`}
        </Code>
        <Code name={typeName} export space="type">
          {`/**
 * State and actions of the \`${label}\` store.
 */
export type ${typeName} = {
  data: ${dataName} | undefined
  error: unknown
  status: 'idle' | 'loading' | 'success' | 'error'
  run: (...args: Parameters<typeof ${op}>) => Promise<${dataName} | undefined>
  reset: () => void
}`}
        </Code>
        <Code name={hookName} export>
          {`/**
 * Zustand store for \`${label}\`.
 * \`run\` calls the client and keeps the result in \`data\` or the failure in \`error\`.
 * Only the latest call writes the state, and \`reset\` drops calls still in flight. Each caller still gets its own result.
 */
export const ${hookName} = create<${typeName}>()((set) => {
  // Counts calls, so a call that finished after a newer one or after \`reset\` leaves the state alone.
  let latest = 0

  return {
    data: undefined,
    error: undefined,
    status: 'idle',
    run: async (...args) => {
      const id = ++latest
      set({ status: 'loading', error: undefined })
      try {
        const data = await ${op}(...args).unwrap()
        if (id === latest) set({ data, status: 'success' })
        return data
      } catch (error) {
        if (id === latest) set({ error, status: 'error' })
        return undefined
      }
    },
    reset: () => {
      latest++
      set({ data: undefined, error: undefined, status: 'idle' })
    },
  }
})`}
        </Code>
      </File>
    )
  },
})
