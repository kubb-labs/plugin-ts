import ky from 'ky'
import type { KyInstance, Options as KyOptions } from 'ky'
import { createClientCore, createLazyClient, toRequestInit } from './core.ts'
import { defaultConfig } from './config.ts'
import type * as core from './core.ts'

export * from './core.ts'

/**
 * The native request and response that every result and error carries.
 */
export type NativeRequest = Request
export type NativeResponse = Response

/**
 * Extra Ky options for a call or client, such as `retry`, `timeout`, or `hooks`. The left-out options would replace
 * the body or URL the core built, or its status handling. The intersection keeps the options assignable to
 * `RequestInit` under `exactOptionalPropertyTypes`.
 */
export type NativeOptions = Omit<KyOptions, 'json' | 'prefix' | 'searchParams' | 'throwHttpErrors'> & RequestInit

/**
 * Turns a Ky instance into a transport that keeps its defaults and hooks.
 */
export function createKyTransport(instance: KyInstance): core.Transport {
  // The core splits success from error and reads the body, so Ky must resolve every status with the body unread.
  // With the client's `retry` set, Ky's own retry is off, so the two do not multiply.
  return (request) => instance(request.url, { ...toRequestInit(request), throwHttpErrors: false, ...(request.retry ? { retry: 0 } : {}) })
}

// Ky retries by default. The client sends each call once unless `options.retry` asks for more.
export const defaultTransport: core.Transport = createKyTransport(ky.create({ retry: 0 }))

/**
 * The client every generated operation uses unless a call passes its own. It is created on first use.
 */
export const client: core.ClientInstance = createLazyClient((config) => createClientCore({ defaultTransport, ...config }))
client.setConfig(defaultConfig)

export const createClient: core.ClientInstance['createClient'] = client.createClient
