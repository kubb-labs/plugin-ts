import * as z from 'zod'

/**
 * HTTP Status
 * @example 200
 */
export const orderHttpStatusEnumSchema = z.union([z.literal(200), z.literal(400), z.literal(500)])

export type OrderHttpStatusEnumSchemaType = z.infer<typeof orderHttpStatusEnumSchema>
