import * as z from 'zod'
import { orderHttpStatusEnumSchema } from './orderHttpStatusEnumSchema'
import { orderOrderTypeEnumSchema } from './orderOrderTypeEnumSchema'
import { orderParamsStatusEnumSchema } from './orderParamsStatusEnumSchema'
import { orderStatusEnumSchema } from './orderStatusEnumSchema'

export const orderSchema = z.object({
  /**
   * @example 10
   */
  id: z.int().optional(),
  /**
   * @example 198772
   */
  petId: z.int().optional(),
  params: z
    .object({
      /**
       * Order Status
       * @example 'approved'
       */
      status: orderParamsStatusEnumSchema,
      type: z.string(),
    })
    .optional(),
  /**
   * @example 7
   */
  quantity: z.int32().optional(),
  orderType: orderOrderTypeEnumSchema.optional(),
  /**
   * Order Status
   * @example 'approved'
   */
  type: z.string().optional(),
  shipDate: z.iso.datetime().optional(),
  /**
   * Order Status
   * @example 'approved'
   */
  status: orderStatusEnumSchema.optional(),
  /**
   * HTTP Status
   * @example 200
   */
  http_status: orderHttpStatusEnumSchema.optional(),
  complete: z.boolean().optional(),
})

export type OrderSchemaType = z.infer<typeof orderSchema>
