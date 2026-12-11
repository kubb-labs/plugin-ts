import * as z from 'zod'
import { orderPlacedEventSchema } from './orderPlacedEventSchema'
import { orderShippedEventSchema } from './orderShippedEventSchema'
import { pingEventSchema } from './pingEventSchema'

export const orderEventSchema = z.discriminatedUnion('event', [orderPlacedEventSchema, orderShippedEventSchema, pingEventSchema])

export type OrderEventSchemaType = z.infer<typeof orderEventSchema>
