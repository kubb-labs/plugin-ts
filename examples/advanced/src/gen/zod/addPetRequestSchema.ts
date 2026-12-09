import * as z from 'zod'
import { addPetRequestStatusEnumSchema } from './addPetRequestStatusEnumSchema'
import { categorySchema } from './categorySchema'
import { tagTagSchema } from './tag/tagSchema'

export const addPetRequestSchema = z.object({
  /**
   * @example 10
   */
  id: z.int().optional(),
  /**
   * @example 'doggie'
   */
  name: z.string(),
  category: categorySchema.optional(),
  photoUrls: z.array(z.string()),
  tags: z.array(tagTagSchema).optional(),
  /**
   * pet status in the store
   */
  status: addPetRequestStatusEnumSchema.optional(),
})

export type AddPetRequestSchemaType = z.infer<typeof addPetRequestSchema>
