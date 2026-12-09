import * as z from 'zod'

/**
 * Order Status
 * @example 'approved'
 */
export const orderParamsStatusEnumSchema = z.enum(['placed', 'approved', 'delivered'])

export type OrderParamsStatusEnumSchemaType = z.infer<typeof orderParamsStatusEnumSchema>
