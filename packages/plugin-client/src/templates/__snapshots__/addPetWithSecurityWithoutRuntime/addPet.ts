/* eslint-disable no-alert, no-console */

import type { Options, Unwrappable, RequestResult } from '../../api/client'
import type { AddPetOptions, AddPetResponses } from './AddPet'
import { client, withUnwrap, resolveThrowOnError } from '../../api/client'
import { securitySchemes } from './spec'

/**
 * `POST /pet`
 */
export function addPet<ThrowOnError extends boolean = true>(
  options: Options<AddPetOptions, ThrowOnError>,
): Unwrappable<RequestResult<AddPetResponses, ThrowOnError>> {
  const { client: apiClient = client, ...config } = options

  return withUnwrap<RequestResult<AddPetResponses, ThrowOnError>>(
    apiClient<AddPetResponses, ThrowOnError>({
      method: 'POST',
      url: '/pet',
      security: [{ ...securitySchemes.petstore_auth, scopes: ['write:pets', 'read:pets'] }],
      contentType: { request: 'application/json' },
      ...config,
      throwOnError: resolveThrowOnError(config.throwOnError, true),
    }),
  )
}
