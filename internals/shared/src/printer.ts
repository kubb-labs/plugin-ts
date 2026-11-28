import { Diagnostics } from '@kubb/kit'

export type RequirePrinterContext<TPrinter> = {
  printer: TPrinter | undefined
  plugin: { name: string }
}

/**
 * Returns the printer the plugin registered with `setPrinter`. Throws a diagnostic that names the plugin when it never
 * called `setPrinter`, because a template that prints schemas cannot render without a printer.
 */
export function requirePrinter<TPrinter>(ctx: RequirePrinterContext<TPrinter>): NonNullable<TPrinter> {
  if (ctx.printer) return ctx.printer

  throw new Diagnostics.Error({
    code: Diagnostics.code.pluginFailed,
    severity: 'error',
    message: `Plugin "${ctx.plugin.name}" has no printer, so its template cannot print schemas.`,
    help: `Call \`setPrinter\` in the setup of "${ctx.plugin.name}" before a template that prints schemas renders.`,
    plugin: ctx.plugin.name,
  })
}
