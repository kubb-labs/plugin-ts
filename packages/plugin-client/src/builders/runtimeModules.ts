import path from 'node:path'

/** A module a generated file imports from. `root` is the importing file when `path` is made relative, else `undefined`. */
export type RuntimeModule = { path: string; root: string | undefined }

/** Resolves where a generated file imports the runtime from: `importPath`, the bundled `.kubb/`, or the spec's `spec.ts` for `securitySchemes`. */
export function resolveRuntimeModules({
  root,
  file,
  importPath,
  runtime,
  custom,
}: {
  root: string
  file: string
  importPath: string | undefined
  runtime: boolean
  custom: boolean
}): { client: RuntimeModule; standardSchema: RuntimeModule; spec: RuntimeModule; securityFrom: 'client' | 'spec' | undefined } {
  const provided = (custom || !runtime) && importPath ? importPath : undefined

  return {
    client: importPath === undefined ? { path: path.resolve(root, '.kubb/client.ts'), root: file } : { path: importPath, root: undefined },
    standardSchema: provided ? { path: provided, root: undefined } : { path: path.resolve(root, '.kubb/standardSchema.ts'), root: file },
    spec: { path: path.resolve(root, 'spec.ts'), root: file },
    securityFrom: custom ? undefined : runtime ? 'client' : 'spec',
  }
}
