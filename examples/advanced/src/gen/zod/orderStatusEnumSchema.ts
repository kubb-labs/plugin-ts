import * as z from 'zod'

/**
 * Order Status
 * @example 'approved'
 */
export const orderStatusEnumSchema = z.enum(['placed', 'approved', 'delivered'])

export type OrderStatusEnumSchemaType = z.infer<typeof orderStatusEnumSchema>
