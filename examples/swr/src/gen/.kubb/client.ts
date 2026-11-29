import type * as core from './core'
import { defaultConfig } from './config'
import { createClientCore, createLazyClient, toRequestInit } from './core'
export * from './core'

/**
 * The native request and response that every result and error carries.
 */
export type NativeRequest = Request
export type NativeResponse = Response

/**
 * Extra `fetch` init for a call or client, such as `cache`, `redirect`, or Next.js's `next`.
 */
export type NativeOptions = RequestInit & { next?: Record<string, unknown> }

export const defaultTransport = async (request: core.ResolvedRequest): Promise<core.TransportResult> => {
  const nativeRequest = new Request(request.url, toRequestInit(request))
  // `Request` drops the non-standard `next` field, so Next.js reads it from the init.
  const nextInit: NativeOptions | undefined = request.options?.next ? { next: request.options.next as Record<string, unknown> } : undefined
  const response = await globalThis.fetch(nativeRequest, nextInit)

  return { webResponse: response, request: nativeRequest, response }
}

/**
 * The client every generated operation uses unless a call passes its own. It is created on first use.
 */
export const client: core.ClientInstance = createLazyClient((config) => createClientCore({ defaultTransport, ...config }))
client.setConfig(defaultConfig)

export const createClient: core.ClientInstance['createClient'] = client.createClient

/**
 * The security schemes from the spec by name. A generated call sends one of them to the `auth` resolver.
 */
export const securitySchemes = {
  petstore_auth: { type: 'oauth2', flows: { implicit: { authorizationUrl: 'https://petstore3.swagger.io/oauth/authorize' } } },
  api_key: { type: 'apiKey', name: 'api_key', in: 'header' },
} as const
