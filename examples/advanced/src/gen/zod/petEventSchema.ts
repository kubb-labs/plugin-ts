import * as z from 'zod'
import { petEventTypeEnumSchema } from './petEventTypeEnumSchema'
import { petSchema } from './petSchema'

export const petEventSchema = z.object({
  /**
   * The kind of change that occurred
   */
  type: petEventTypeEnumSchema,
  get pet(): typeof petSchema {
    return petSchema
  },
  timestamp: z.iso.datetime().optional(),
})

export type PetEventSchemaType = z.infer<typeof petEventSchema>
