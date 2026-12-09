import * as z from 'zod'

/**
 * @example 'linode/debian10'
 */
export const imageSchema = z.string().nullable()

export type ImageSchemaType = z.infer<typeof imageSchema>
